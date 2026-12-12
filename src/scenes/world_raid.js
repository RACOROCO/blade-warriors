// =============================================================
// world_raid.js — 보스 원정 전투 (DIR-005, 2026-12-08)
//   서리용 크리오반: 서리 숨결 · 고드름 낙하 · 빙결 감옥 · 눈보라 · 영구 동토(저주)
//   역병의 마녀 모르테아: 역병 구체 · 쇠약의 저주 · 하수인 소환 · 혼돈의 노래 · 죽음의 표식
// 기믹 이름·간격·피해 배율·디버프는 data/bosses.js (여기에는 '어떻게 보여 주고 판정하나'만)
// 공통 규칙: 붉은/보라 표식 = 곧 공격이 온다 → 표식 밖으로 / 점프로 피하기
// =============================================================
(function () {
  const U = BW.util;
  const B = () => BW.data.balance;
  const now = () => performance.now();
  const GROUND = 640;
  const FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const SND = n => BW.sys.audio && BW.sys.audio.play(n);

  Object.assign(BW.scenes.World.prototype, {
    raidStart() {
      const cur = BW.sys.raid.current(), M = this.M;
      if (!cur || BW.data.bosses.list[cur.bid].map !== this.mapId) {   // 원정 없이 들어온 경우 (새로고침 등) → 마을로
        this.time.delayedCall(300, () => { BW.bus.emit('toast', '원정 정보가 없어 마을로 돌아갑니다', 'warn'); this.leaving = false; this.changeMap('village', 1640); });
        return;
      }
      const BD = BW.data.bosses, BB = BD.list[cur.bid], Mo = BB.modes[cur.mode], DF = BD.difficulties[cur.mode];
      cur.start = now();
      const over = {
        lv: Mo.lv, hp: Mo.hp, atk: Mo.atk, def: Mo.def, defRate: Mo.defRate, exp: Mo.exp, steel: Mo.steel, drops: Mo.drops,
        tagPrefix: `[${DF.name}] `, modeColor: DF.color
      };
      const boss = this.spawnMob(BB.mob, { x: [M.width - 420, M.width - 380] }, over);
      boss.setFlipX(true);
      const t = now(), next = {};
      BB.gimmicks.forEach((g, i) => { next[g.id] = t + 4000 + i * 2300; });
      const limSec = Mo.timeLimitSec || BD.timeLimitSec;      // DIR-020: 난이도별 제한 시간 (거신 시련 10분)
      this.raid = { bid: cur.bid, mode: cur.mode, BB, Mo, DF, boss, start: t, limit: limSec * 1000, next, enraged: false, ended: false, dealt: 0, hazards: [], blizzardUntil: 0, songAt: 0 };
      BW.bus.emit('banner', `${BB.name}`, `[${DF.name}] ${BB.title} · 제한 ${Math.round(limSec / 60)}분`, 'boss', [BB.lore, '붉은 표식 = 곧 공격 · 점프와 발판으로 피하세요']);
      if (BB.aura && this.auraStart) this.auraStart(this.raid);   // 방 전체 디버프 (world_lumun.js)
      SND('v_boss'); SND('roar');
      BW.sys.audio && !BW.sys.fx.libActive() && BW.sys.audio.bgm('boss');
      this.bossNear = true;
    },

    // 보스 이동: 천천히 다가오고, 분노하면 빨라진다 (공격은 기믹으로)
    raidAI(m, t, dx, adx, ground) {
      const sp = m.D.speed * (this.raid && this.raid.enraged ? this.raid.BB.enrage.speedMult : 1);
      if (m.D.minion) { m.setVelocityX(adx > 14 ? Math.sign(dx) * sp : 0); return; }
      if (m.D.ai && this['ai_' + m.D.ai]) { this['ai_' + m.D.ai](m, t, dx, adx, ground, sp); return; }   // 보스 전용 움직임 (루문: world_lumun.js)
      if (t < (m.castUntil || 0)) { m.setVelocityX(0); return; }
      // 거대 보스(폭 400+, 시련의 거신): 몸 절반 + 60px 앞에서 멈춘다 — 플레이어를 몸으로 덮어 버리지 않게 · 몸에 닿는 피해는 35%
      const big = m.D.w >= 400;
      if (big && m.atkMult == null) m.atkMult = 0.35;
      m.setVelocityX(adx > (big ? m.D.w / 2 + 60 : 160) ? Math.sign(dx) * sp : 0);
    },

    raidDebuff(id) {
      const r = this.raid; if (!r || this.dead) return;
      const def = r.BB.debuffs[id]; if (!def) return;
      BW.sys.fx.addDebuff(id, def, r.Mo.debuffMult);
      this.floatText(this.player.x, this.player.y - 92, `${def.icon} ${def.name}`, def.color, 20);
      if (def.doom) {
        this.doomUntil = now() + def.sec * r.Mo.debuffMult * 1000; this.doomPct = def.doom;
        if (!this.doomMark) this.doomMark = this.add.text(0, 0, '💀', { fontFamily: FONT, fontSize: '30px' }).setOrigin(0.5).setDepth(46);
      }
    },
    raidHit(mult, fromX, debuff) {
      if (this.dead || now() < this.invulnUntil) return;
      const r = this.raid;
      this.hurt(r.boss.D.atk * (r.enraged ? r.BB.enrage.atkMult : 1) * mult, fromX);
      if (debuff) this.raidDebuff(debuff);
    },
    warnRect(x, y, w, h, color, sec) {
      const g = this.add.rectangle(x, y, w, h, color, 0.22).setStrokeStyle(3, color, 0.9).setDepth(2);
      this.tweens.add({ targets: g, alpha: 0.5, duration: 180, yoyo: true, repeat: Math.max(1, Math.floor(sec * 1000 / 360) - 1), onComplete: () => g.destroy() });
      return g;
    },
    castText(name, color) {
      const b = this.raid.boss;
      this.floatText(b.x, b.y - b.displayHeight / 2 - 30, name, color || '#ffd1dc', 24);
      b.castUntil = now() + 700;
    },

    // ---------------------------------------------------------
    // 매 프레임: 시간 제한 · 분노 · 기믹 순서 · 위험 지역 판정
    // ---------------------------------------------------------
    raidUpdate(t, dt) {
      const r = this.raid; if (r.ended) return;
      const b = r.boss, left = r.limit - (t - r.start);
      BW.ui.hud.raidTimer && BW.ui.hud.raidTimer(Math.max(0, left), r);
      if (left <= 0) { this.raidFail('time'); return; }
      if (b.dead) return;
      const hpPct = 100 * b.hp / b.maxHp;
      if (!r.enraged && hpPct <= r.BB.enrage.hpPct) {
        r.enraged = true; b.setTint(0xff8080);
        this.cameras.main.shake(400, 0.012); SND('roar');
        BW.bus.emit('banner', '분노!', r.BB.enrage.msg, 'boss');
      }
      r.BB.gimmicks.forEach(g => {
        if (g.modes && !g.modes.includes(r.mode)) return;
        if (g.minHpPct && hpPct > g.minHpPct) return;
        if (t < r.next[g.id]) return;
        r.next[g.id] = t + g.cd * 1000 * r.Mo.gimmickCd * (r.enraged ? 0.8 : 1);
        if (this.dead) return;
        const fn = this['g_' + g.id]; if (fn) fn.call(this, g, r);
      });
      if (r.BB.aura && this.auraUpdate) this.auraUpdate(t, dt, r);
      // 위험 지역 (매 프레임 판정)
      r.hazards = r.hazards.filter(h => { if (t > h.until) { h.end && h.end(); return false; } h.tick(t, dt); return true; });
    },

    // ---------- 서리용 크리오반 ----------
    g_breath(g, r) {          // 보스 앞쪽 땅을 휩쓰는 냉기 파도 — 점프/발판으로 회피
      const b = r.boss, dir = Math.sign(this.player.x - b.x) || -1, len = 760;
      const x0 = b.x + dir * 60, cx = x0 + dir * len / 2;
      this.castText(g.name, '#bff3ff');
      this.warnRect(cx, GROUND - 45, len, 90, 0x7af7ff, g.warnSec);
      this.time.delayedCall(g.warnSec * 1000, () => {
        if (!this.raid || this.raid.ended || b.dead) return;
        SND('slam');
        const wave = this.add.rectangle(x0, GROUND - 45, 40, 90, 0xd8f6ff, 0.7).setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
        const start = now(), hit = { done: false };
        this.raid.hazards.push({ until: start + 700, tick: (t) => {
          const front = x0 + dir * len * Math.min(1, (t - start) / 600);
          wave.setPosition((x0 + front) / 2, GROUND - 45).setSize(Math.abs(front - x0), 90);
          const p = this.player, inX = dir > 0 ? p.x >= x0 && p.x <= front : p.x <= x0 && p.x >= front;
          if (!hit.done && inX && p.y > GROUND - 115) { hit.done = true; this.raidHit(g.dmgMult, b.x, g.debuff); }
        }, end: () => wave.destroy() });
      });
    },
    g_icicle(g, r) {          // 표식 자리에 고드름 낙하
      this.castText(g.name, '#bff3ff');
      const px = this.player.x, xs = [px];
      for (let i = 1; i < g.count; i++) xs.push(U.clamp(px + U.rand(-420, 420), 60, this.M.width - 60));
      xs.forEach((x, i) => {
        const w = this.add.ellipse(x, GROUND - 4, 90, 16, 0xff3355, 0.55).setDepth(2);
        this.tweens.add({ targets: w, alpha: 0.9, duration: 200, yoyo: true, repeat: 2 });
        this.time.delayedCall(g.warnSec * 1000 + i * 90, () => {
          w.destroy();
          if (!this.raid || this.raid.ended) return;
          const ice = this.add.image(x, 0, 'fx_ice').setDepth(12);
          this.tweens.add({ targets: ice, y: GROUND - 45, duration: 220, ease: 'Quad.easeIn', onComplete: () => {
            this.burst(x, GROUND - 10, 0xd8f6ff, 10, 60); ice.destroy();
            if (Math.abs(this.player.x - x) < 48 && this.player.y > GROUND - 200) this.raidHit(g.dmgMult, x, g.debuff);
          } });
        });
      });
    },
    g_prison(g, r) {          // 발밑 얼음 문양 → 2초 뒤 그 자리에 있으면 빙결
      this.castText(g.name, '#d8f6ff');
      const mx = this.player.x, my = this.player.y;
      const c = this.add.ellipse(mx, my + 30, g.range * 2, 30, 0x9ad8ff, 0.3).setStrokeStyle(3, 0xd8f6ff, 1).setDepth(2);
      this.tweens.add({ targets: c, scaleX: 0.85, duration: g.warnSec * 500, yoyo: true });
      this.time.delayedCall(g.warnSec * 1000, () => {
        c.destroy();
        if (!this.raid || this.raid.ended) return;
        const p = this.player;
        this.burst(mx, my, 0xd8f6ff, 14, 80);
        if (Math.abs(p.x - mx) < g.range && Math.abs(p.y - my) < 110) this.raidDebuff(g.debuff);
      });
    },
    g_blizzard(g, r) {        // 맵 전체 눈보라 — 발판 위면 피해 절반
      this.castText(g.name, '#ffffff');
      const start = now(), until = start + g.durSec * 1000, snow = this.add.rectangle(880, 360, 1760, 720, 0xd8f6ff, 0.12).setScrollFactor(0).setDepth(29);
      const tm = this.time.addEvent({ delay: 40, loop: true, callback: () => {
        const s = this.add.image(U.rand(0, (BW.VW || 1280) + 120), -10, 'fx_dot').setScrollFactor(0).setScale(U.rand(0.2, 0.5)).setAlpha(0.8).setDepth(29);
        this.tweens.add({ targets: s, x: s.x - 260, y: 740, duration: U.rand(700, 1100), onComplete: () => s.destroy() });
      } });
      let tickAt = start + 1000, first = true;
      r.hazards.push({ until, tick: (t) => {
        if (t < tickAt || this.dead) return;
        tickAt += 1000;
        this.raidHit(g.dmgMult * (this.onPlatform() ? 0.5 : 1), this.player.x, first ? g.debuff : null);
        this.invulnUntil = 0; first = false;
      }, end: () => { tm.remove(); snow.destroy(); } });
    },
    g_curseFrost(g, r) {      // 저주 모드: 맵 전체 저주 — 그 순간 공중이면 회피
      this.castText(g.name, '#c58bff');
      const txt = this.add.text((BW.VW || 1280) / 2, 300, '↑ 점프!', { fontFamily: FONT, fontSize: '42px', fontStyle: 'bold', color: '#e8d8ff', stroke: '#2a0040', strokeThickness: 8 }).setOrigin(0.5).setScrollFactor(0).setDepth(60);
      this.tweens.add({ targets: txt, scale: 1.2, duration: 250, yoyo: true, repeat: 2 });
      this.time.delayedCall(g.warnSec * 1000, () => {
        txt.destroy();
        if (!this.raid || this.raid.ended) return;
        this.cameras.main.flash(250, 160, 100, 255);
        if (this.onGround()) this.raidDebuff(g.debuff);
        else this.floatText(this.player.x, this.player.y - 80, '회피!', '#e8d8ff', 22);
      });
    },

    // ---------- 역병의 마녀 모르테아 ----------
    g_orb(g, r) {             // 천천히 따라오는 독 구체 — 5초 동안 피하면 사라진다
      this.castText(g.name, '#9cff6b');
      const b = r.boss, n = g.count + (r.enraged ? 2 : 0);
      for (let i = 0; i < n; i++) {
        const o = this.add.image(b.x, b.y - 40 - i * 14, 'fx_orb_g').setDepth(12);
        const st = { vx: U.rand(-120, 120), vy: U.rand(-160, -60), hit: false };
        r.hazards.push({ until: now() + 5000 + i * 200, tick: (t, dt) => {
          if (st.hit) return;
          const p = this.player, ax = p.x - o.x, ay = (p.y - 10) - o.y, d = Math.hypot(ax, ay) || 1;
          st.vx += ax / d * g.speed * 1.6 * dt; st.vy += ay / d * g.speed * 1.6 * dt;
          const v = Math.hypot(st.vx, st.vy); if (v > g.speed) { st.vx *= g.speed / v; st.vy *= g.speed / v; }
          o.x += st.vx * dt; o.y += st.vy * dt; o.angle += 4;
          if (d < 32) { st.hit = true; this.burst(o.x, o.y, 0x9cff6b, 10, 50); o.setVisible(false); this.raidHit(g.dmgMult, o.x, g.debuff); }
        }, end: () => o.destroy() });
      }
    },
    g_beam(g, r) {            // 보라 기둥 표식 → 저주 낙뢰
      this.castText(g.name, '#c9a8ff');
      const x = this.player.x;
      this.warnRect(x, GROUND - 260, g.width, 520, 0xb48cff, g.warnSec);
      this.time.delayedCall(g.warnSec * 1000, () => {
        if (!this.raid || this.raid.ended) return;
        const col = this.add.rectangle(x, GROUND - 260, g.width, 520, 0xe8d8ff, 0.8).setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: col, alpha: 0, scaleX: 0.2, duration: 300, onComplete: () => col.destroy() });
        this.boltFx(x, GROUND - 20, { c1: 0xb48cff, c2: 0x6a3aff, core: 0xf4eeff }); SND('bolt');
        if (Math.abs(this.player.x - x) < g.width / 2) this.raidHit(g.dmgMult, x, g.debuff);
      });
    },
    g_summon(g, r) {          // 역병 구울 소환 (구울에게 맞으면 썩은 물약)
      this.castText(g.name, '#9cff6b');
      const b = r.boss, Mo = r.Mo, live = this.mobs.filter(m => m.D.minion && !m.dead).length;
      for (let i = 0; i < Math.min(g.count, 6 - live); i++) {
        const x = U.clamp(b.x + U.rand(-260, 120), 80, this.M.width - 80);
        const m = this.spawnMob(g.mob, { x: [x, x] }, { hp: Math.round(Mo.hp * 0.025), atk: Math.round(Mo.atk * 0.6), def: Math.round(Mo.def * 0.7), lv: Mo.lv });
        this.ringFx(m.x, m.y, 0x9cff6b, 1.2);
      }
    },
    g_song(g, r) {            // 노래가 끝나는 순간 땅에 있으면 혼돈
      this.castText(g.name, '#ff7ad9');
      const b = r.boss, notes = [];
      for (let i = 0; i < 5; i++) {
        const n = this.add.text(b.x + U.rand(-60, 60), b.y - 60, '♪', { fontFamily: FONT, fontSize: '28px', color: '#ff9bd2' }).setDepth(46);
        this.tweens.add({ targets: n, y: n.y - 120, x: n.x + U.rand(-120, 120), alpha: 0, duration: g.warnSec * 1000, onComplete: () => n.destroy() });
        notes.push(n);
      }
      const txt = this.add.text((BW.VW || 1280) / 2, 300, '노래가 끝나면 ↑ 점프!', { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#ffd6f4', stroke: '#40002a', strokeThickness: 8 }).setOrigin(0.5).setScrollFactor(0).setDepth(60);
      this.time.delayedCall(g.warnSec * 1000, () => {
        txt.destroy();
        if (!this.raid || this.raid.ended) return;
        if (this.onGround()) this.raidDebuff(g.debuff); else this.floatText(this.player.x, this.player.y - 80, '회피!', '#ffd6f4', 22);
      });
    },
    g_doomMark(g, r) {        // 죽음의 표식: 6초 뒤 폭발 (그 순간 점프하면 절반)
      this.castText(g.name, '#ff4d6d');
      this.raidDebuff(g.debuff);
    },

    // ---------------------------------------------------------
    // 끝: 클리어 · 실패
    // ---------------------------------------------------------
    raidClear(m) {
      const r = this.raid; if (!r || r.ended) return;
      r.ended = true;
      const sec = (now() - r.start) / 1000;
      this.mobs.forEach(x => { if (x.D.minion && !x.dead) { x.dead = true; x.body.enable = false; this.tweens.add({ targets: x, alpha: 0, duration: 300, onComplete: () => x.setVisible(false) }); } });
      r.hazards.forEach(h => h.end && h.end()); r.hazards = [];
      BW.sys.fx.clearDebuffs(); this.doomUntil = 0;
      if (this.auraEnd) this.auraEnd(r);
      const got = BW.sys.raid.clear(sec);
      BW.bus.emit('banner', '원정 성공!', `[${r.DF.name}] ${r.BB.name} 처치 · ${Math.floor(sec / 60)}분 ${Math.round(sec % 60)}초`, 'boss', got.length ? got : ['드랍된 장비를 줍고 왼쪽 포털로 귀환하세요']);
      BW.ui.hud.raidTimer && BW.ui.hud.raidTimer(null);
      BW.sys.save.persist();
      this.time.delayedCall(60000, () => { if (this.sys.isActive() && this.raid === r) { this.leaving = false; this.changeMap('village', 1640); } });
    },
    raidFail(reason, silent) {
      const r = this.raid; if (!r || r.ended) return;
      r.ended = true;
      r.hazards.forEach(h => h.end && h.end()); r.hazards = [];
      if (this.auraEnd) this.auraEnd(r);
      BW.ui.hud.raidTimer && BW.ui.hud.raidTimer(null);
      BW.sys.raid.leave();
      if (silent) return;
      const why = { time: '시간 초과', death: '전투 불능', leave: '원정 포기' }[reason] || reason;
      BW.bus.emit('banner', '원정 실패', `${why} — 장비와 레벨을 올려 다시 도전하세요`, 'boss');
      if (reason === 'time') this.time.delayedCall(B().raid.returnDelaySec * 1000, () => { if (this.sys.isActive() && !this.dead) { this.leaving = false; this.changeMap('village', 1640); } });
    }
  });
})();
