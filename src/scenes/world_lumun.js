// =============================================================
// world_lumun.js — Lv 80 전용 보스 '마계의 대사관 루문' (DIR-020, 2026-12-12)
//   루문은 '한 명의 전사'처럼 움직인다: 걸어서 거리 유지 · 순간이동 · 돌진 · 비상 강하 · 마탄 · 지옥불 · 소환 · 계약
//   방 전체 디버프 '마계의 공기' + 7초마다 쌓이는 '타락' + 16초마다 나타나는 '정화의 불꽃'(닿으면 타락 해제)
//   숫자 · 이름 · 설명은 전부 data/bosses.js (lumun) — 여기에는 '어떻게 보여 주고 판정하나'만
// =============================================================
(function () {
  const U = BW.util;
  const now = () => performance.now();
  const GROUND = 640;
  const SND = n => BW.sys.audio && BW.sys.audio.play(n);
  const ADD = () => Phaser.BlendModes.ADD;
  const RED = 0xff3a5a, GOLD = 0xffd34d, VIOLET = 0xb050ff;

  Object.assign(BW.scenes.World.prototype, {
    // ---------------------------------------------------------
    // 움직임: 플레이어와 180~260px 거리를 유지하며 걷는다 · 기술 중(castUntil · lmBusy)에는 멈춤
    // ---------------------------------------------------------
    ai_envoy(m, t, dx, adx, ground, sp) {
      if (m.lmBusy) return;                                   // 돌진 · 비상 중에는 기술이 직접 움직인다
      if (t < (m.castUntil || 0)) { m.setVelocityX(0); return; }
      m.setFlipX(dx < 0);
      if (adx > 260) m.setVelocityX(Math.sign(dx) * sp);
      else if (adx < 120) m.setVelocityX(-Math.sign(dx) * sp * 0.6);   // 너무 붙으면 한 걸음 물러섬 (검을 휘두를 거리)
      else m.setVelocityX(0);
      // 내가 위층에 있으면 가끔 뛰어오른다
      if (ground && this.player.y < m.y - 150 && t > (m.lmJumpAt || 0)) { m.lmJumpAt = t + 2600; m.setVelocityY(-720); }
    },
    lmBoss() { const r = this.raid; return r && !r.ended && r.boss && !r.boss.dead ? r.boss : null; },
    lmPlace(b, x, y) { b.x = x; b.y = y; b.body.reset(x, y); },
    // 루문의 발이 플레이어 발 높이에 오도록 (키 큰 보스를 플레이어 y에 그대로 두면 땅에 파묻힌다)
    lmStandY(b) { return this.player.body.bottom - b.displayHeight / 2 - 2; },

    // 그림자 도약: 사라졌다가 내 등 뒤에 나타나 칼자국 → 베기
    g_lmBlink(g, r) {
      const b = r.boss, p = this.player;
      this.castText(g.name, '#ff9ab0');
      b.castUntil = now() + (g.warnSec + 0.5) * 1000;
      this.tweens.add({ targets: b, alpha: 0, duration: 180, onComplete: () => {
        if (!this.lmBoss()) return;
        const side = -(this.facing || 1), x = U.clamp(p.x + side * 120, 80, this.M.width - 80);
        this.lmPlace(b, x, this.lmStandY(b)); b.setFlipX(side > 0);
        this.burst(x, p.y, VIOLET, 14, 80);
        this.tweens.add({ targets: b, alpha: 1, duration: 120 });
        const cx = x - side * g.range / 2, y0 = p.y;
        this.warnRect(cx, y0, g.range, 130, RED, g.warnSec);
        this.time.delayedCall(g.warnSec * 1000, () => {
          if (!this.lmBoss()) return;
          SND('blade');
          const s = this.add.rectangle(cx, y0, g.range, 26, 0xffd0e0, 0.9).setDepth(12).setBlendMode(ADD()).setAngle(side * -8);
          this.tweens.add({ targets: s, scaleY: 0.1, alpha: 0, duration: 220, onComplete: () => s.destroy() });
          if (Math.abs(p.x - cx) < g.range / 2 && Math.abs(p.y - y0) < 80) this.raidHit(g.dmgMult, b.x, g.debuff);
        });
      } });
    },

    // 마검 돌진: 내 높이의 반대쪽 끝으로 순간이동 → 띠 표식 → 맵 끝까지 돌진
    g_lmDash(g, r) {
      const b = r.boss, p = this.player, y0 = p.y, by = this.lmStandY(b), W = this.M.width;
      this.castText(g.name, '#ffb0c0');
      const fromLeft = p.x > W / 2, x0 = fromLeft ? 70 : W - 70, x1 = fromLeft ? W - 70 : 70;
      b.lmBusy = true; b.body.setAllowGravity(false); b.setVelocity(0, 0);
      this.burst(b.x, b.y, VIOLET, 10, 60);
      this.lmPlace(b, x0, by); b.setFlipX(!fromLeft);
      this.warnRect(W / 2, y0, W, g.band, RED, g.warnSec);
      this.time.delayedCall(g.warnSec * 1000, () => {
        if (!this.lmBoss()) { b.lmBusy = false; return; }
        SND('slam'); let hit = false;
        this.tweens.add({ targets: b, x: x1, duration: 520, ease: 'Cubic.easeIn',
          onUpdate: () => {
            b.body.reset(b.x, by);
            if (Math.random() < 0.5) this.burst(b.x, y0, RED, 2, 40);
            if (!hit && Math.abs(p.x - b.x) < 80 && Math.abs(p.y - y0) < g.band / 2) { hit = true; this.raidHit(g.dmgMult, b.x, g.debuff); }
          },
          onComplete: () => { b.lmBusy = false; b.body.setAllowGravity(true); this.cameras.main.shake(160, 0.008); } });
      });
    },

    // 마탄 사격: 부채꼴 마탄 — 날아가는 동안 매 프레임 판정
    g_lmVolley(g, r) {
      const b = r.boss, p = this.player;
      this.castText(g.name, '#ff7a9a');
      const ox = b.x, oy = b.y - b.displayHeight * 0.25, base = Math.atan2(p.y - oy, p.x - ox);
      const n = g.count + (r.enraged ? 2 : 0), spread = 0.22;
      SND('magic');
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * spread;
        const o = this.add.image(ox, oy, 'fx_dot').setTint(RED).setScale(1.8).setDepth(12).setBlendMode(ADD());
        const h = { x: ox, y: oy, vx: Math.cos(a) * g.speed, vy: Math.sin(a) * g.speed, until: now() + 3200, done: false };
        h.tick = (t, dt) => {
          if (h.done) return;
          h.x += h.vx * dt; h.y += h.vy * dt; o.setPosition(h.x, h.y);
          if (Math.hypot(p.x - h.x, p.y - h.y) < 30) { h.done = true; o.setVisible(false); this.burst(h.x, h.y, RED, 8, 50); this.raidHit(g.dmgMult, h.x, g.debuff); }
        };
        h.end = () => o.destroy();
        r.hazards.push(h);
      }
    },

    // 지옥불 기둥: 바닥 표식 → 화면 위까지 솟는 불기둥 (높이 상관없이 맞음)
    g_lmPillar(g, r) {
      this.castText(g.name, '#ff8a3a');
      const p = this.player, W = this.M.width, xs = [p.x];
      for (let i = 1; i < g.count + (r.enraged ? 1 : 0); i++) xs.push(U.clamp(p.x + U.rand(-640, 640), 60, W - 60));
      const top = this.cameras.main.worldView.y, h = GROUND - top;
      xs.forEach((x, i) => {
        this.warnRect(x, GROUND - h / 2, g.width, h, 0xff6a2a, g.warnSec);
        this.time.delayedCall(g.warnSec * 1000 + i * 90, () => {
          if (!this.lmBoss()) return;
          const f = this.add.rectangle(x, GROUND - h / 2, g.width, h, 0xff8a3a, 0.75).setDepth(12).setBlendMode(ADD());
          const c = this.add.rectangle(x, GROUND - h / 2, g.width * 0.4, h, 0xfff0b0, 0.9).setDepth(12).setBlendMode(ADD());
          this.tweens.add({ targets: [f, c], alpha: 0, scaleX: 1.4, duration: 420, onComplete: () => { f.destroy(); c.destroy(); } });
          this.burst(x, GROUND - 10, 0xff6a2a, 10, 90); SND('slam');
          if (Math.abs(p.x - x) < g.width / 2) this.raidHit(g.dmgMult, x, g.debuff);
        });
      });
    },

    // 비상 · 강하: 하늘로 → 그림자가 나를 쫓다가 멈춤 → 그 자리에 내리꽂기 (충격파)
    g_lmDive(g, r) {
      const b = r.boss, p = this.player, top = this.cameras.main.worldView.y - 260;
      this.castText(g.name, '#ffd0a0');
      b.lmBusy = true; b.body.setAllowGravity(false); b.setVelocity(0, 0);
      this.tweens.add({ targets: b, y: top, duration: 420, ease: 'Cubic.easeIn' });
      const sh = this.add.ellipse(p.x, GROUND - 4, g.radius * 2, 30, RED, 0.35).setDepth(2).setStrokeStyle(3, RED, 0.9);
      const lockAt = now() + g.warnSec * 750;
      const h = { until: now() + g.warnSec * 1000, tick: () => { if (now() < lockAt) sh.x += (p.x - sh.x) * 0.12; else sh.setFillStyle(0xff2a4a, 0.6); }, end: () => {} };
      r.hazards.push(h);
      this.time.delayedCall(g.warnSec * 1000, () => {
        const x = sh.x; sh.destroy();
        if (!this.lmBoss()) { b.lmBusy = false; b.body.setAllowGravity(true); return; }
        this.lmPlace(b, x, top);
        this.tweens.add({ targets: b, y: GROUND - b.displayHeight / 2, duration: 220, ease: 'Quad.easeIn', onComplete: () => {
          b.body.reset(b.x, b.y); b.body.setAllowGravity(true); b.lmBusy = false;
          SND('slam'); this.cameras.main.shake(380, 0.016);
          this.ringFx(x, GROUND - 40, RED, 4); this.ringFx(x, GROUND - 40, GOLD, 2.5); this.burst(x, GROUND - 20, RED, 26, 160);
          if (Math.hypot(p.x - x, (p.y - (GROUND - 60)) * 0.6) < g.radius) this.raidHit(g.dmgMult, x, g.debuff);
          else this.floatText(p.x, p.y - 80, '회피!', '#ffd0d8', 22);
        } });
      });
    },

    // 마계 사도 소환 (맞으면 마기 침식)
    g_lmSummon(g, r) {
      this.castText(g.name, '#ff5a7a');
      const b = r.boss, Mo = r.Mo, live = this.mobs.filter(m => m.D.minion && !m.dead).length;
      for (let i = 0; i < Math.min(g.count + (r.enraged ? 1 : 0), 7 - live); i++) {
        const x = U.clamp(b.x + U.rand(-220, 220), 80, this.M.width - 80);
        const m = this.spawnMob(g.mob, { x: [x, x] }, { hp: Math.round(Mo.hp * 0.004), atk: Math.round(Mo.atk * 0.55), def: Math.round(Mo.def * 0.7), lv: Mo.lv });
        m.y = b.y - 60; m.body.reset(m.x, m.y);
        this.ringFx(m.x, m.y, RED, 1.2);
      }
    },

    // 대사의 계약: 7초 뒤 폭발 (공중 · 정화의 불꽃 위면 절반 — world_ext.js)
    g_lmContract(g, r) {
      this.castText(g.name, '#ffe08a');
      const b = r.boss, scroll = this.add.text(b.x, b.y - b.displayHeight / 2 - 60, '📜', { fontSize: '40px' }).setOrigin(0.5).setDepth(46);
      this.tweens.add({ targets: scroll, x: this.player.x, y: this.player.y - 70, duration: 500, ease: 'Cubic.easeOut', onComplete: () => { scroll.destroy(); this.raidDebuff(g.debuff); } });
    },

    // ---------------------------------------------------------
    // 방 전체 디버프: 마계의 공기 · 타락 단계 · 정화의 불꽃
    // ---------------------------------------------------------
    auraStart(r) {
      const A = r.BB.aura, t = now();
      BW.sys.fx.addDebuff(A.id, { name: A.name, icon: A.icon, color: A.color, sec: 99999, stats: A.stats, desc: A.desc }, 1);
      r.aura = { stacks: 0, corruptNext: t + A.corrupt.every * 1000, cleanseNext: t + 6000, flame: null };
      // 화면 가장자리 붉은 기운 (맥박)
      const cam = this.cameras.main;
      this.auraFx = this.add.rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, A.screenTint ? U.hex(A.screenTint) : RED, 0.06).setScrollFactor(0).setDepth(43).setBlendMode(ADD());
      this.tweens.add({ targets: this.auraFx, alpha: 0.14, duration: 1400, yoyo: true, repeat: -1 });
      this.time.delayedCall(1800, () => BW.bus.emit('banner', `${A.icon} ${A.name}`, A.desc, 'boss', [A.corrupt.desc, A.cleanse.desc]));
    },
    auraCorrupt(r) {
      const C = r.BB.aura.corrupt, n = r.aura.stacks;
      if (n <= 0) { BW.sys.fx.removeDebuff('corrupt'); return; }
      const stats = {}; Object.entries(C.perStack).forEach(([k, v]) => { stats[k] = v * n; });
      BW.sys.fx.addDebuff('corrupt', { name: `${C.name} ${n}단계`, icon: C.icon, color: C.color, sec: 99999, stats, desc: C.desc }, 1);
    },
    auraUpdate(t, dt, r) {
      const A = r.BB.aura, s = r.aura; if (!s || this.dead) return;
      if (t >= s.corruptNext) {
        s.corruptNext = t + A.corrupt.every * 1000;
        if (s.stacks < A.corrupt.max) { s.stacks++; this.auraCorrupt(r); this.floatText(this.player.x, this.player.y - 96, `${A.corrupt.icon} ${A.corrupt.name} ${s.stacks}`, A.corrupt.color, 18); }
      }
      // 정화의 불꽃: 땅이나 발판 위 아무 곳
      if (!s.flame && t >= s.cleanseNext) {
        const spots = [[U.rand(120, this.M.width - 120), GROUND - 34]].concat((this.M.platforms || []).map(([x, y, w]) => [x + w / 2, y - 34]));
        const [fx, fy] = spots[Math.floor(Math.random() * spots.length)];
        const fl = this.add.image(fx, fy, 'fx_glow').setTint(0xffffff).setScale(0.9).setDepth(9).setBlendMode(ADD());
        const core = this.add.image(fx, fy, 'fx_dot').setTint(0xfff6d0).setScale(2.2).setDepth(9).setBlendMode(ADD());
        this.tweens.add({ targets: [fl, core], scale: '+=0.25', duration: 420, yoyo: true, repeat: -1 });
        s.flame = { x: fx, y: fy, until: t + A.cleanse.sec * 1000, objs: [fl, core] };
        this.floatText(fx, fy - 50, `${A.cleanse.icon || '🔥'} ${A.cleanse.name}`, '#fff6d0', 18);
      }
      if (s.flame) {
        const f = s.flame, p = this.player;
        if (this.inCleanse()) {
          if (s.stacks > 0) { s.stacks = 0; this.auraCorrupt(r); this.ringFx(p.x, p.y, 0xffffff, 2); this.floatText(p.x, p.y - 90, '정화!', '#ffffff', 22); SND('buff'); }
        }
        if (t > f.until) { f.objs.forEach(o => o.destroy()); s.flame = null; s.cleanseNext = t + A.cleanse.every * 1000; }
      }
    },
    inCleanse() {
      const r = this.raid, s = r && r.aura, f = s && s.flame; if (!f) return false;
      const p = this.player;
      return Math.abs(p.x - f.x) < (r.BB.aura.cleanse.range || 56) && Math.abs(p.y - f.y) < 70;
    },
    auraEnd(r) {
      const s = r && r.aura; if (!s) return;
      if (s.flame) { s.flame.objs.forEach(o => o.destroy()); s.flame = null; }
      BW.sys.fx.removeDebuff(r.BB.aura.id); BW.sys.fx.removeDebuff('corrupt');
      if (this.auraFx) { this.auraFx.destroy(); this.auraFx = null; }
      r.aura = null;
    },

    // ---------------------------------------------------------
    // 마계 대사관 배경 (maps.js deco: demon) — 고딕 아치 + 붉은 깃발 + 떠오르는 불씨
    // ---------------------------------------------------------
    deco_demon(g, W, rnd, col, lit) {
      for (let x = 40; x < W; x += rnd.between(220, 300)) {
        const h = rnd.between(300, 420);
        g.fillStyle(col, 1); g.fillRect(x, GROUND - h, 34, h); g.fillRect(x + 150, GROUND - h, 34, h);
        g.fillTriangle(x - 6, GROUND - h, x + 92, GROUND - h - 120, x + 190, GROUND - h);          // 뾰족 아치
        g.fillStyle(0x000000, 0.35); g.fillTriangle(x + 34, GROUND - h, x + 92, GROUND - h - 80, x + 150, GROUND - h);
        g.fillStyle(0x8a0a24, 0.9); g.fillRect(x + 70, GROUND - h + 20, 44, 150); g.fillTriangle(x + 70, GROUND - h + 170, x + 114, GROUND - h + 170, x + 92, GROUND - h + 200);   // 깃발
        g.fillStyle(0xffd34d, 0.8); g.fillCircle(x + 92, GROUND - h + 70, 9);
        g.fillStyle(lit, 0.08); g.fillCircle(x + 92, GROUND - h - 30, 90);
        for (let k = 0; k < 4; k++) { g.fillStyle(0xff6a3a, rnd.between(30, 80) / 100); g.fillCircle(x + rnd.between(0, 200), GROUND - rnd.between(80, 500), rnd.between(2, 4)); }
      }
    }
  });
})();
