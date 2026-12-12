// =============================================================
// world_ext.js — World 장면 확장 (DIR-005, 2026-12-08)
//   이동기(대시·2단 점프·텔레포트) · 몬스터 추적 3초 규칙 · 마을 귀환 포털
//   펫(따라다니기·자동 줍기·패시브) · 해방 모드(게이지·맵 전체 효과·BGM) · 보스 디버프 처리 · 미니맵
// world.js가 너무 길어지지 않게 '메서드 묶음'을 World 클래스에 붙인다 (Object.assign)
// 숫자는 data/balance.js (movement · aggro · liberation · pet · homePortal), data/skills.js (type: move)
// =============================================================
(function () {
  const U = BW.util;
  const B = () => BW.data.balance;
  const C = () => BW.sys.char;
  const FX = () => BW.sys.fx;
  const now = () => performance.now();
  const GROUND = 640;
  const FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const SND = n => BW.sys.audio && BW.sys.audio.play(n);
  const FLY = /참새|까마귀|정령/;

  Object.assign(BW.scenes.World.prototype, {
    // ---------------------------------------------------------
    // 시작할 때
    // ---------------------------------------------------------
    extInit(M) {
      this.raid = null; this.frozen = false; this.confused = false; this.doomUntil = 0;
      this.airUsed = false; this.lastTap = null; this.shield = 0; this.guardCd = 0; this.foxCd = 0;
      this.mmT = 0; this.libFx = null;
      // 마을 귀환 포털 (발판은 buildHomeSteps에서 이미 만듦)
      if (this.homeDef) {
        const po = this.homeDef;
        const img = this.add.image(po.x, po.y - 68, 'portal').setDepth(3).setAlpha(0.9).setTint(0xffe08a);
        this.tweens.add({ targets: img, scaleX: 1.08, alpha: 1, duration: 900, yoyo: true, repeat: -1 });
        const label = this.add.text(po.x, po.y - 150, po.label, { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: '#ffe8a8', stroke: '#2a1a00', strokeThickness: 5 }).setOrigin(0.5).setDepth(3);
        this.portals.push({ def: po, img, label });
      }
      this.buildPet();
      BW.ui.hud.mapInfo && BW.ui.hud.mapInfo(this.mapId);
      // 이미 Q19를 지난 캐릭터도 첫 펫을 받도록 (업데이트 전 캐릭터 보상)
      const st = BW.state, qi = BW.data.quests.findIndex(q => q.id === 'Q19');
      if (!st.flags.starterPet && qi >= 0 && st.quest.idx > qi) this.time.delayedCall(1500, () => BW.sys.pets.giveStarter());
    },

    // 사냥터 왼쪽 위 '마을 귀환 포털'로 올라가는 발판 (마을 · 보스 방 제외)
    buildHomeSteps(M) {
      this.homeDef = null;
      const H = B().homePortal;
      if (!H || M.arena || this.mapId === 'village') return;
      const gcol = U.hex(M.ground), top = U.hex(M.groundTop);
      H.steps.forEach(([x, y, w]) => this.platList.push(this.makePlat(x, y, w, BW.tex.shade(gcol, 0.15), 0xffe08a, this.tiles && this.tiles.gold)));
      const last = H.steps[H.steps.length - 1];
      this.homeDef = { x: H.x, y: last[1], to: H.to, toX: H.toX, label: H.label, reqLv: 1, home: true };
    },

    // ---------------------------------------------------------
    // 이동기: 직업별 type 'move' 스킬 (1차 전직 + Lv 10에 해금, 배울 필요 없음)
    // ---------------------------------------------------------
    moveSkill() { return C().jobSkills().find(s => s.type === 'move'); },
    // kind = 'dash' | 'air' — 대시와 2단 점프는 쿨타임을 따로 센다 (대시 직후에도 2단 점프 가능)
    moveOk(s, kind) {
      const st = BW.state, t = now(), rt = C().runtime, key = s.id + ':' + kind;
      if (st.adv < s.tier || st.lv < s.unlockLv) {
        if (t > (this.moveHintT || 0)) { this.moveHintT = t + 4000; BW.bus.emit('toast', `${s.name}: 1차 전직(Lv ${s.unlockLv}) 후 해금되는 이동기입니다`, 'info'); }
        return false;
      }
      if (t < (rt.cd[key] || 0)) return false;
      if (st.mp < (s.mp || 0)) return false;
      st.mp -= s.mp || 0;
      rt.cd[key] = t + s.cd * 1000;
      return true;
    },
    moveInput(inp, t, ground) {
      const s = this.moveSkill();
      if (ground) this.airUsed = false;
      ['left', 'right'].forEach(dir => {
        if (!inp.justPressed(dir)) return;
        // 빙결 중: 방향키를 연타하면 빨리 풀린다
        if (this.frozen) { FX().shortenFreeze(160); this.burst(this.player.x, this.player.y, 0xd8f6ff, 3, 30); return; }
        const raw = dir === 'left' ? -1 : 1, d = this.confused ? -raw : raw;
        if (this.lastTap && this.lastTap.dir === dir && t - this.lastTap.t < B().movement.doubleTapMs) { this.lastTap = null; this.doDash(d, s); }
        else this.lastTap = { dir, t };
      });
      if (inp.justPressed('dash') && !this.frozen) this.doDash(this.facing, s);
      // 공중에서 점프 한 번 더 = 이동기 (2026-12-11 DIR-016: 방향 입력 쪽으로 통일)
      //   ↓ 누른 채 → 아래로 (PC · 휴대폰 공통)
      //   휴대폰(터치 버튼 켬): 이동 패드가 ← → 쪽이면 그 방향으로 대시 · 텔레포트 — 대시 버튼 없이 '점프 두 번'으로
      //   그 밖(위 · 가운데) → 위로 (2단 점프 · 법사는 위로 텔레포트)
      if (inp.justPressed('jump') && !ground && !this.frozen && !this.airUsed) {
        const touch = BW.ui.touch && BW.ui.touch.enabled();
        const L = inp.isDown('left'), R = inp.isDown('right'), D = inp.isDown('down');
        if (D) this.doDown(s);
        else if (touch && (L || R) && !inp.isDown('up')) {
          const raw = L ? -1 : 1;
          if (this.doDash(this.confused ? -raw : raw, s)) this.airUsed = true;
        } else this.doAir(s);
      }
    },
    // 아래로 이동기: 법사는 아래로 순간이동, 나머지는 빠르게 내리꽂기 (발판은 그대로 통과해 아래층으로)
    doDown(s) {
      if (!s || !this.moveOk(s, 'air')) return;
      const p = this.player, M = s.move, tint = U.hex(BW.data.jobs[BW.state.job].color);
      this.airUsed = true;
      this.dropUntil = this.time.now + (B().movement.downPassMs || 220);     // 바로 아래 발판은 뚫고 내려감
      if (M.air === 'blinkUp') {
        const floor = GROUND - p.displayHeight / 2 - 2;
        const ny = Math.min(floor, p.y + M.up);
        this.burst(p.x, p.y, tint, 8, 50);
        p.setPosition(p.x, ny); p.body.reset(p.x, ny); p.setVelocityY(120);
        this.ringFx(p.x, ny, tint, 1.1); SND('magic');
      } else {
        p.setVelocityY(B().physics.jump * this.der.jump * (B().movement.downDashPow || 1.3));
        for (let i = 0; i < 4; i++) this.time.delayedCall(i * 35, () => {
          const g = this.add.image(p.x, p.y, p.texture.key).setFlipX(p.flipX).setAlpha(0.35).setTint(tint).setDepth(9);
          this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
        });
        SND('swing');
      }
      this.invulnUntil = Math.max(this.invulnUntil, now() + B().movement.invulnMs);
    },
    doDash(dir, s) {
      if (!s || !this.moveOk(s, 'dash')) return false;
      const p = this.player, M = s.move, mv = B().movement, t = now();
      this.facing = dir; p.setFlipX(dir < 0);
      const tint = U.hex(BW.data.jobs[BW.state.job].color);
      if (M.dash === 'blink') {                      // 순간이동: 사라졌다 나타난다
        const nx = U.clamp(p.x + dir * M.dist, 30, this.M.width - 30);
        this.burst(p.x, p.y, tint, 10, 60);
        p.setPosition(nx, p.y); p.body.reset(nx, p.y);
        this.ringFx(nx, p.y, tint, 1.2);
        SND('magic');
      } else {                                       // 대시: 짧고 빠르게 미끄러진다 + 잔상
        this.dashUntil = t + mv.dashMs;
        p.setVelocityX(dir * M.dist / (mv.dashMs / 1000));
        for (let i = 0; i < 4; i++) this.time.delayedCall(i * 35, () => {
          const g = this.add.image(p.x, p.y, p.texture.key).setFlipX(p.flipX).setAlpha(0.35).setTint(tint).setDepth(9);
          this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
        });
        SND('swing');
      }
      this.invulnUntil = Math.max(this.invulnUntil, t + mv.invulnMs);
      return true;
    },
    doAir(s) {
      if (!s || !this.moveOk(s, 'air')) return;
      const p = this.player, M = s.move, P = B().physics, tint = U.hex(BW.data.jobs[BW.state.job].color);
      this.airUsed = true;
      if (M.air === 'blinkUp') {                    // 법사: 위로 순간이동
        // T43: 예전엔 'y 90보다 위로는 못 감'(720px 맵 기준)으로 고정 → 높은 맵 위층에서는 텔레포트가 아래로 떨어졌다. 맵 하늘 끝 기준으로 바꿈
        const top = (this.ceilY != null ? this.ceilY : 0) + (B().movement.teleTopMargin || 60);
        const ny = Math.min(p.y, Math.max(top, p.y - M.up));   // 어떤 경우에도 아래로는 순간이동하지 않음
        this.burst(p.x, p.y, tint, 8, 50);
        p.setPosition(p.x, ny); p.body.reset(p.x, ny); p.setVelocityY(-120);
        this.ringFx(p.x, ny, tint, 1.1); SND('magic');
      } else {                                       // 2단 점프
        p.setVelocityY(-P.jump * this.der.jump * (M.airPow || 1));
        const r = this.add.image(p.x, p.y + 34, 'fx_ring').setTint(tint).setScale(0.3, 0.1).setDepth(8);
        this.tweens.add({ targets: r, scaleX: 0.9, scaleY: 0.25, alpha: 0, duration: 260, onComplete: () => r.destroy() });
        SND('jump');
      }
    },

    // ---------------------------------------------------------
    // 몬스터 추적 규칙 (운영자 지시): 서로 피해가 없는 채 forgetSec(3초)가 지나면 추적 해제,
    //   그 뒤 calmSec 동안은 보고도 쫓아오지 않는다 → '가로 좌표를 그대로 따라오는' 문제 해결
    // ---------------------------------------------------------
    aggroCheck(m, t, adx, ady) {
      if (this.dead) return false;
      const F = B().aggro, D = m.D;
      if (D.raid || D.minion) return true;                       // 보스 원정은 항상 전투
      if (m.chasing && t > m.aggroUntil) { m.chasing = false; m.calmUntil = t + F.calmSec * 1000; }
      if (!m.chasing && D.aggressive && t > (m.calmUntil || 0) && adx < (D.boss ? 620 : F.sightX) && ady < F.sightY) {
        m.chasing = true; m.aggroUntil = t + F.forgetSec * 1000;
      }
      return !!m.chasing;
    },
    aggroOn(m) { m.chasing = true; m.aggroUntil = now() + B().aggro.forgetSec * 1000; },

    // ---------------------------------------------------------
    // 때렸을 때 · 처치했을 때
    // ---------------------------------------------------------
    onDealt(m, dmg, crit, opt) {
      const D = m.D, L = B().liberation;
      if (D.raid && this.raid) { this.raid.dealt += dmg; FX().gainLib(dmg / m.maxHp * 100 * L.bossGainPerHpPct); }   // 보스전: 타격량으로 게이지
      if (opt.noProc) return;
      const pp = BW.sys.pets.passive(); if (!pp) return;
      const t = now();
      if (pp.id === 'fox_fire' && Math.random() < pp.chance && t > this.foxCd) {
        this.foxCd = t + pp.cd * 1000;
        this.time.delayedCall(120, () => {
          if (m.dead || !m.active) return;
          if (this.pet) { const f = this.add.image(this.pet.x, this.pet.y, 'fx_dot').setTint(0xff7a3c).setScale(1.4).setDepth(45); this.tweens.add({ targets: f, x: m.x, y: m.y, duration: 160, onComplete: () => f.destroy() }); }
          this.damageMob(m, pp.mult || 2.5, { noProc: true, pet: true });   // DIR-020: 내 공격력 비례 (치명타 등 그대로)
        });
      }
      if (pp.id === 'shadow_mark' && crit) FX().shadowMark(pp.sec);
    },
    onKill(m) {
      const D = m.D, st = BW.state, L = B().liberation;
      if (D.raid) { this.raidClear(m); return; }
      if (D.minion || this.M.arena) return;
      FX().gainLib(L.gainPerKill * (st.lv - D.lv >= L.lowLvGap ? L.lowLvMult : 1) * (D.boss ? 8 : 1));
    },
    // 펫 '수호의 빛': HP가 30% 아래로 떨어지면 보호막 (쿨타임 60초)
    absorb(dmg) {
      const st = BW.state, d = this.der, pp = BW.sys.pets.passive(), t = now();
      if (pp && pp.id === 'guard_light' && t > this.guardCd && st.hp - dmg < d.maxHp * pp.hpBelow) {
        this.guardCd = t + pp.cd * 1000; this.shield = Math.round(d.maxHp * pp.shield);
        this.ringFx(this.player.x, this.player.y, 0xfff6b0, 2.2); this.floatText(this.player.x, this.player.y - 80, '수호의 빛!', '#fff6b0', 22);
      }
      if (this.shield > 0) { const a = Math.min(this.shield, dmg); this.shield -= a; dmg -= a; }
      return dmg;
    },
    // 최대 HP의 pct% 피해 (역병 · 죽음의 표식) — 방어력 무시
    pctHurt(pct, color) {
      if (this.dead) return;
      const st = BW.state, dmg = this.absorb(Math.max(1, Math.round(this.der.maxHp * pct / 100)));
      st.hp = Math.max(0, st.hp - dmg);
      this.dmgText(this.player.x, this.player.y - 50, dmg, false, true);
      if (color) this.burst(this.player.x, this.player.y, U.hex(color), 6, 40);
      if (st.hp <= 0) this.die();
    },

    // ---------------------------------------------------------
    // 펫: 캐릭터가 지나간 길을 따라오고, 등급별 범위 안의 아이템을 자동으로 줍는다
    // ---------------------------------------------------------
    buildPet() {
      if (this.pet) { this.pet.destroy(); this.petGlow.destroy(); this.pet = null; }
      const d = BW.sys.pets.equipped(); if (!d || !this.player) return;
      const p = this.player, g = BW.sys.pets.grade(d.grade);
      this.petDef = d; this.petTrail = []; this.petT = 0; this.petPickT = 0; this.petPassT = now();
      this.petGlow = this.add.image(p.x, p.y, 'fx_glow').setTint(U.hex(g.color)).setScale(0.42).setAlpha(0.4).setDepth(8);
      this.pet = this.add.image(p.x - this.facing * 50, p.y + 16, 'pet_' + d.id).setDepth(9);
    },
    updatePet(dt) {
      if (!this.pet) return;
      const p = this.player, P = B().pet, d = this.petDef, t = now();
      this.petT += dt;
      if (this.petT >= P.trailSec) { this.petT = 0; this.petTrail.push({ x: p.x, y: p.y }); if (this.petTrail.length > 40) this.petTrail.shift(); }
      // 몇 걸음 전 캐릭터 위치를 목표로 (느린 펫일수록 더 뒤처진다)
      const lag = Math.round(5 / d.moveSpeed), tr = this.petTrail;
      const tgt = tr.length > lag ? tr[tr.length - 1 - lag] : { x: p.x - this.facing * P.followGap, y: p.y };
      const fly = FLY.test(d.species);
      const tx = tgt.x - this.facing * 20, ty = fly ? tgt.y - 34 + Math.sin(t / 280) * 6 : Math.min(tgt.y + 18, GROUND - 18);
      const dist = Phaser.Math.Distance.Between(this.pet.x, this.pet.y, tx, ty);
      if (dist > P.teleportDist) { this.pet.setPosition(tx, ty); this.burst(tx, ty, 0xffffff, 6, 30); }
      else {
        const k = Math.min(1, dt * 5.5 * d.moveSpeed);
        const nx = this.pet.x + (tx - this.pet.x) * k;
        if (Math.abs(nx - this.pet.x) > 0.3) this.pet.setFlipX(nx < this.pet.x);
        this.pet.setPosition(nx, this.pet.y + (ty - this.pet.y) * k);
      }
      if (!fly) this.pet.setAngle(Math.abs(tx - this.pet.x) > 4 ? Math.sin(t / 60) * 5 : 0);
      this.petGlow.setPosition(this.pet.x, this.pet.y + 4);
      // 자동 줍기 (0.25초마다 1개)
      this.petPickT += dt;
      if (this.petPickT > 0.25 && !this.dead) { this.petPickT = 0; this.tryPickup(true); }
      // 레전더리 이상 펫의 자동 공격 (DIR-020): 내 공격력 × 등급 배율, 가까운 몬스터에게 빛 구슬
      const PA = BW.sys.pets.grade(d.grade).attack;
      if (PA && !this.dead && (this.raid || (this.M.spawns || []).length > 0)) {
        this.petAtkT = (this.petAtkT || 0) + dt;
        if (this.petAtkT >= PA.every) {
          const tg = this.mobs.filter(m => !m.dead && m.active && m.visible && Math.abs(m.x - this.pet.x) < PA.range && Math.abs(m.y - this.pet.y) < 260)
            .sort((a, b) => Math.abs(a.x - this.pet.x) - Math.abs(b.x - this.pet.x)).slice(0, PA.targets);
          if (tg.length) {
            this.petAtkT = 0;
            const col = U.hex(BW.sys.pets.grade(d.grade).color);
            tg.forEach((m, i) => {
              const f = this.add.image(this.pet.x, this.pet.y, 'fx_dot').setTint(col).setScale(1.6).setDepth(45).setBlendMode(Phaser.BlendModes.ADD);
              this.tweens.add({ targets: f, x: m.x, y: m.y, duration: 180 + i * 40, onComplete: () => { f.destroy(); if (!m.dead && m.active) { this.burst(m.x, m.y, col, 6, 40); this.damageMob(m, PA.mult, { noProc: true, pet: true }); } } });
            });
          }
        }
      }
      // 주기형 패시브
      const pp = d.passive; if (!pp || this.dead) return;
      // 광역 공격형 펫 패시브는 몬스터가 나오는 맵(사냥터 · 보스 원정)에서만 발동 — 마을에서는 발동 안 함 (2026-12-11)
      const huntMap = this.raid || (this.M.spawns || []).length > 0;
      if (huntMap && (pp.id === 'frost_step' || pp.id === 'ancient_breath') && t - this.petPassT >= pp.every * 1000) {
        this.petPassT = t;
        if (pp.id === 'frost_step') {
          this.ringFx(p.x, p.y, 0xbfe9ff, pp.range / 60);
          this.mobs.forEach(m => { if (!m.dead && Math.abs(m.x - p.x) < pp.range) { m.slowUntil = t + pp.sec * 1000; m.slowPct = pp.slow; } });
        } else {
          const cam = this.cameras.main, L = cam.scrollX, R = L + cam.width;
          const beam = this.add.rectangle(880, 360, 1760, 160, 0xff5a4e, 0.35).setScrollFactor(0).setDepth(44).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: beam, alpha: 0, scaleY: 2, duration: 600, onComplete: () => beam.destroy() });
          this.floatText(this.pet.x, this.pet.y - 40, '고대의 숨결!', '#ff8a6a', 22);
          this.mobs.forEach(m => { if (!m.dead && m.x > L && m.x < R) this.damageMob(m, pp.mult || 8, { noProc: true, pet: true }); });
        }
      }
    },

    // ---------------------------------------------------------
    // 해방 모드: 맵 전체 전용 효과 (화면 테두리 빛 + 솟구치는 빛줄기 + 오라) + 전용 BGM
    // ---------------------------------------------------------
    libStart(c, resume) {
      this.libStop(true);
      const p = this.player, col = c.paid ? 0xff4dd2 : 0xffb43d, col2 = c.paid ? 0x9a7aff : 0xffe08a;
      const fx = this.libFx = { objs: [] };
      const add = o => { fx.objs.push(o); return o; };
      const ov = add(this.add.rectangle(880, 360, 1760, 720, col, 0.06).setScrollFactor(0).setDepth(30).setBlendMode(Phaser.BlendModes.ADD));
      this.tweens.add({ targets: ov, alpha: 0.16, duration: 520, yoyo: true, repeat: -1 });
      // 화면 테두리 빛 (네 귀퉁이 큰 빛무리)
      [[0, 0], [(BW.VW || 1280), 0], [0, 720], [(BW.VW || 1280), 720]].forEach(([x, y]) => {
        const g = add(this.add.image(x, y, 'fx_glow').setScrollFactor(0).setScale(5).setTint(col).setAlpha(0.45).setDepth(30).setBlendMode(Phaser.BlendModes.ADD));
        this.tweens.add({ targets: g, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 });
      });
      fx.aura = add(this.add.image(p.x, p.y, 'fx_glow').setTint(col).setScale(1.9).setAlpha(0.5).setDepth(9).setBlendMode(Phaser.BlendModes.ADD));
      fx.timer = this.time.addEvent({ delay: 60, loop: true, callback: () => {
        const x = U.rand(0, (BW.VW || 1280)), s = this.add.image(x, 740, 'fx_dot').setScrollFactor(0).setTint(Math.random() < 0.5 ? col : col2).setScale(0.25, U.rand(2.5, 5)).setAlpha(0.8).setDepth(31).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: s, y: U.rand(-40, 200), alpha: 0, duration: U.rand(500, 900), onComplete: () => s.destroy() });
      } });
      if (!resume) {
        this.cameras.main.flash(380, c.paid ? 255 : 255, c.paid ? 120 : 200, c.paid ? 220 : 90);
        this.cameras.main.shake(260, 0.006);
        for (let i = 0; i < 3; i++) this.time.delayedCall(i * 140, () => this.ringFx(p.x, p.y, col, 2.5 + i));
        const big = this.add.text((BW.VW || 1280) / 2, 250, c.paid ? '해방 강화!' : '해 방 !', { fontFamily: FONT, fontSize: '64px', fontStyle: 'bold', color: c.paid ? '#ffd6f4' : '#fff0c0', stroke: c.paid ? '#4a0a40' : '#4a2a00', strokeThickness: 10 }).setOrigin(0.5).setScrollFactor(0).setDepth(60).setScale(0.6);
        this.tweens.add({ targets: big, scale: 1.1, duration: 220, ease: 'Back.easeOut', yoyo: false, onComplete: () => this.tweens.add({ targets: big, alpha: 0, y: 220, delay: 600, duration: 400, onComplete: () => big.destroy() }) });
        SND('v_powerup'); SND('gong');
      }
      BW.sys.audio && BW.sys.audio.bgm('liberate');
    },
    libStop(silent) {
      const fx = this.libFx; if (!fx) return;
      this.libFx = null;
      if (fx.timer) fx.timer.remove();
      fx.objs.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
      if (silent) return;
      this.floatText(this.player.x, this.player.y - 70, '해방 종료', '#ffe8a8', 20);
      if (BW.sys.audio) { if (this.raid || this.bossNear) BW.sys.audio.bgm('boss'); else BW.sys.audio.mapBgm(this.mapId); }
    },

    // ---------------------------------------------------------
    // 매 프레임: 해방 시간 · 디버프 · 펫 · 원정 · 미니맵
    // ---------------------------------------------------------
    extUpdate(dt) {
      const t = now(), fx = FX(), p = this.player;
      if (fx.rt.lib && fx.rt.lib.until <= t) fx.libEnd();
      if (this.libFx && this.libFx.aura) this.libFx.aura.setPosition(p.x, p.y).setScale(1.8 + Math.sin(t / 120) * 0.15);
      // 디버프 상태
      this.frozen = fx.hasFlag('freeze'); this.confused = fx.hasFlag('confuse');
      if (this.frozen && !this.dead) p.setTint(0xbff3ff); else if (!this.dead && p.tintTopLeft === 0xbff3ff) p.clearTint();
      fx.debuffList().forEach(([, d]) => { if (d.def.dotPct && t - d.tick >= 1000) { d.tick += 1000; this.pctHurt(d.def.dotPct, d.def.color); } });
      if (this.doomUntil && t >= this.doomUntil) {
        this.doomUntil = 0;
        const air = !this.onGround() || !!(this.inCleanse && this.inCleanse());   // 정화의 불꽃 위도 절반 (루문, world_lumun.js)
        this.cameras.main.shake(200, 0.01); this.burst(p.x, p.y, 0xff4d6d, 24, 120);
        this.floatText(p.x, p.y - 80, air ? '표식 폭발 (공중 회피 · 피해 절반)' : '표식 폭발!', '#ff8aa0', 20);
        this.pctHurt((this.doomPct || 35) * (air ? 0.5 : 1));
      }
      if (this.doomMark) { if (this.doomUntil) this.doomMark.setPosition(p.x, p.y - 70).setVisible(true); else { this.doomMark.destroy(); this.doomMark = null; } }
      this.updatePet(dt);
      if (this.raid) this.raidUpdate(t, dt);
      this.mmT += dt;
      if (this.mmT > 0.15) { this.mmT = 0; BW.ui.hud.minimap && BW.ui.hud.minimap(this); }
    }
  });
})();
