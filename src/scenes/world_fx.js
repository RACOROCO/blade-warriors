// =============================================================
// world_fx.js — 스킬 이펙트 엔진 (DIR-011, 2026-12-10)
//   '도형을 이어 붙인' 느낌을 없애려고 빛 텍스처 + 겹치기(ADD 합성) + 입자 + 잔상 + 화면 흔들림을 쓴다
//   ① 빛 텍스처를 코드로 한 번 그린다: 번짐 · 별빛 · 속도선 · 초승달 베기 · 마법진 · 고리 · 광선 · 파편 · 연기
//   ② 스킬마다 연출 조합은 data/skillfx.js (숫자·색만 바꿔서 조정)
//   ③ world.js의 slashFx · boltFx를 화려한 버전으로 바꾸고, 쓸 때(skillCast) · 날아갈 때(projFx) · 맞을 때(hitFx)를 더한다
// 그림은 전부 이 게임만의 것 (특정 게임 그림을 따라 그리지 않는다)
// =============================================================
(function () {
  const U = BW.util;
  const now = () => performance.now();
  const FXD = () => BW.data.skillfx || { jobs: {}, skills: {} };
  const ADD = () => Phaser.BlendModes.ADD;

  // ---------- ① 빛 텍스처 (한 번만) ----------
  function makeTextures(scene) {
    const T = scene.textures; if (T.exists('fxg_soft')) return;
    const cv = (key, w, h, fn) => { const t = T.createCanvas(key, w, h), c = t.getContext(); fn(c, w, h); t.refresh(); };
    const rad = (c, x, y, r, stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`)); return g; };
    // 번짐 (부드러운 빛 알갱이)
    cv('fxg_soft', 64, 64, c => { c.fillStyle = rad(c, 32, 32, 32, [[0, 1], [0.3, 0.6], [0.65, 0.15], [1, 0]]); c.fillRect(0, 0, 64, 64); });
    // 별빛 (가운데 빛 + 4갈래 빛살)
    cv('fxg_spark', 96, 96, c => {
      c.fillStyle = rad(c, 48, 48, 24, [[0, 1], [0.5, 0.4], [1, 0]]); c.fillRect(0, 0, 96, 96);
      c.translate(48, 48);
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        const g = c.createLinearGradient(0, 0, 46, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(0, -4); c.lineTo(46, 0); c.lineTo(0, 4); c.closePath(); c.fill();
      }
      c.rotate(Math.PI / 4);
      for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, -2); c.lineTo(22, 0); c.lineTo(0, 2); c.closePath(); c.fill(); }
    });
    // 속도선 (가운데가 밝고 양끝이 사라지는 가는 선)
    cv('fxg_streak', 160, 14, c => {
      const g = c.createLinearGradient(0, 0, 160, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(80, 7, 80, 4, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(90, 7, 60, 7, 0, 0, Math.PI * 2); c.fill();
    });
    // 초승달 베기 (오른쪽으로 휘는 칼바람 — 가운데 두껍고 양끝 가늘다)
    cv('fxg_crescent', 220, 220, c => {
      c.save(); c.shadowColor = '#fff'; c.shadowBlur = 14;
      c.beginPath(); c.arc(110, 110, 100, -Math.PI * 0.44, Math.PI * 0.44, false); c.arc(80, 110, 86, Math.PI * 0.38, -Math.PI * 0.38, true); c.closePath();
      c.fillStyle = rad(c, 110, 110, 104, [[0, 0], [0.6, 0.05], [0.82, 0.55], [0.96, 1], [1, 1]]); c.fill(); c.restore();
      c.beginPath(); c.arc(110, 110, 99, -Math.PI * 0.36, Math.PI * 0.36, false); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.stroke();
    });
    // 마법진 (겹 원 · 육각별 · 눈금 · 문양 — 이 게임 고유 디자인)
    cv('fxg_rune', 256, 256, c => {
      c.translate(128, 128); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 8;
      const ring = (r, w) => { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); };
      ring(120, 4); ring(108, 1.5); ring(72, 2.5); ring(22, 2);
      for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + k * Math.PI / 3 * 3 + i * Math.PI * 2 / 3; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 104, Math.sin(a) * 104); } c.lineWidth = 2; c.stroke(); }
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12; c.save(); c.rotate(a); c.translate(0, -114);
        if (i % 3 === 0) { c.beginPath(); c.arc(0, 0, 3.4, 0, Math.PI * 2); c.fill(); }
        else if (i % 3 === 1) { c.fillRect(-1, -5, 2, 10); c.fillRect(-4, -1, 8, 2); }
        else { c.beginPath(); c.moveTo(-4, 4); c.lineTo(0, -5); c.lineTo(4, 4); c.lineWidth = 1.6; c.stroke(); }
        c.restore();
      }
      c.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); c.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); c.stroke(); }
    });
    // 빛 고리
    cv('fxg_ring', 256, 256, c => { c.shadowColor = '#fff'; c.shadowBlur = 18; c.strokeStyle = 'rgba(255,255,255,1)'; c.lineWidth = 7; c.beginPath(); c.arc(128, 128, 112, 0, Math.PI * 2); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(128, 128, 98, 0, Math.PI * 2); c.stroke(); });
    // 광선 기둥 (세로)
    cv('fxg_beam', 64, 256, c => {
      const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 256);
      c.globalCompositeOperation = 'destination-in';
      const v = c.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.35, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = v; c.fillRect(0, 0, 64, 256);
    });
    // 파편 (마름모 조각)
    cv('fxg_shard', 20, 44, c => { const g = c.createLinearGradient(0, 0, 0, 44); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,.35)'); c.fillStyle = g; c.beginPath(); c.moveTo(10, 0); c.lineTo(20, 22); c.lineTo(10, 44); c.lineTo(0, 22); c.closePath(); c.fill(); });
    // 연기 (뭉게 덩어리)
    cv('fxg_smoke', 96, 96, c => { [[48, 48, 40], [34, 54, 26], [62, 40, 28], [56, 62, 24]].forEach(([x, y, r]) => { c.fillStyle = rad(c, x, y, r, [[0, 0.55], [0.6, 0.25], [1, 0]]); c.fillRect(0, 0, 96, 96); }); });
  }

  Object.assign(BW.scenes.World.prototype, {
    // ---------- 공통 도구 ----------
    fxInit() { makeTextures(this); this.fxShakeT = 0; },
    fxRecipe(s) { return (s && FXD().skills[s.id]) || {}; },
    fxCol() {
      const J = FXD().jobs[BW.state.job] || {}, base = BW.data.jobs[BW.state.job].color;
      return { c1: U.hex(J.c1 || base), c2: U.hex(J.c2 || base), core: U.hex(J.core || '#ffffff') };
    },
    fxN(n) { return Math.max(1, Math.round(n * (FXD().quality || 1))); },
    // 빛 하나: 커지면서 사라짐
    fxGlow(x, y, key, tint, s0, s1, dur, opt) {
      opt = opt || {};
      const im = this.add.image(x, y, key).setTint(tint).setBlendMode(ADD()).setScale(s0).setDepth(opt.depth || 46).setAlpha(opt.alpha == null ? 1 : opt.alpha);
      if (opt.angle != null) im.setAngle(opt.angle);
      if (opt.flipX) im.setFlipX(true);
      if (opt.sy) im.setScale(s0, s0 * opt.sy);
      const tw = { targets: im, scaleX: s1, scaleY: opt.sy ? s1 * opt.sy : s1, alpha: 0, duration: dur, delay: opt.delay || 0, ease: opt.ease || 'Cubic.easeOut', onComplete: () => im.destroy() };
      if (opt.spin != null && !opt.sy) tw.angle = (opt.angle || 0) + opt.spin;   // 납작하게 눌린 그림(sy)은 돌리면 비스듬히 기울어 보여서 돌리지 않는다 · undefined를 넣으면 Phaser 오류
      this.tweens.add(tw);
      return im;
    },
    // 입자 폭발
    fxBurst(x, y, tint, n, cfg) {
      cfg = cfg || {};
      const life = cfg.life || 420;
      const e = this.add.particles(x, y, cfg.key || 'fxg_soft', {
        speed: { min: cfg.min || 60, max: cfg.max || 260 }, angle: cfg.angle || { min: 0, max: 360 },
        scale: { start: cfg.s0 || 0.45, end: 0 }, alpha: { start: 1, end: 0 }, lifespan: { min: life * 0.6, max: life },
        blendMode: cfg.blend || 'ADD', tint, gravityY: cfg.grav || 0, rotate: cfg.rot ? { min: 0, max: 360 } : 0, emitting: false
      }).setDepth(cfg.depth || 47);
      e.explode(this.fxN(n));
      this.time.delayedCall(life + 80, () => e.destroy());
      return e;
    },
    fxShake(i) {
      if (!i || !FXD().shake) return;
      const t = now(); if (t - this.fxShakeT < 140) return; this.fxShakeT = t;
      this.cameras.main.shake(140, i);
    },
    fxFlash(a, col) {
      if (!a || !FXD().flash) return;
      const c = Phaser.Display.Color.IntegerToColor(col || 0xffffff);
      const r = this.add.rectangle(880, 360, 1760, 720, c.color, a).setScrollFactor(0).setDepth(60).setBlendMode(ADD());
      this.tweens.add({ targets: r, alpha: 0, duration: 220, onComplete: () => r.destroy() });
    },
    // 번개 한 줄기 (위에서 x,y로) — 바깥 번짐 + 색 + 흰 중심 3겹, 곁가지 2개
    fxBolt(x, y, col, len) {
      len = len || 300;
      const g = this.add.graphics().setDepth(48).setBlendMode(ADD());
      const pts = []; let yy = y - len, xx = x + U.rand(-40, 40);
      pts.push([xx, yy]);
      while (yy < y) { yy = Math.min(y, yy + U.rand(26, 48)); xx = yy >= y ? x : x + U.rand(-26, 26); pts.push([xx, yy]); }
      const line = (w, c, a, P) => { g.lineStyle(w, c, a); g.beginPath(); g.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(p => g.lineTo(p[0], p[1])); g.strokePath(); };
      line(16, col.c2, 0.18, pts); line(8, col.c1, 0.55, pts); line(3, col.core, 1, pts);
      for (let b = 0; b < 2; b++) {
        const k = 1 + Math.floor(Math.random() * (pts.length - 2)), [bx, by] = pts[k], br = [[bx, by]];
        let cx = bx, cy = by; for (let j = 0; j < 3; j++) { cx += U.rand(-34, 34); cy += U.rand(14, 30); br.push([cx, cy]); }
        line(5, col.c1, 0.4, br); line(1.5, col.core, 0.9, br);
      }
      this.tweens.add({ targets: g, alpha: 0, duration: 280, ease: 'Quad.easeIn', onComplete: () => g.destroy() });
      this.fxGlow(x, y, 'fxg_soft', col.c1, 0.8, 2.4, 300);
      this.fxGlow(x, y, 'fxg_spark', col.core, 0.5, 1.3, 220, { angle: U.rand(0, 90) });
      this.fxBurst(x, y, col.c2, 10, { min: 80, max: 300, life: 360, key: 'fxg_spark', s0: 0.25 });
    },

    // ---------- ② 쓸 때 ----------
    skillCast(s, slot) {
      if (!this.player || !this.player.active) return;
      const R = this.fxRecipe(s), col = this.fxCol(), p = this.player, f = this.facing, sz = R.size || 1;
      const hx = p.x + f * 22, hy = p.y - 6;
      if (s.type !== 'buff' && slot !== 'attack') this.fxGlow(hx, hy, 'fxg_soft', col.c1, 0.4, 1.1 * sz, 200, { alpha: 0.8 });
      switch (R.cast) {
        case 'muzzle':
          this.fxGlow(hx + f * 8, hy, 'fxg_spark', col.core, 0.25 * sz, 0.7 * sz, 160, { angle: U.rand(0, 45) });
          if (R.charge) {     // 모으는 빛: 둘레에서 안으로 빨려 들어오는 입자
            this.fxGlow(hx, hy, 'fxg_ring', col.c1, 0.6, 0.12, 220, { alpha: 0.9 });
            this.fxBurst(hx, hy, col.c1, 10, { min: -260, max: -120, life: 220, s0: 0.3 });
          }
          break;
        case 'punch':
          this.fxGlow(hx + f * 16, hy, 'fxg_ring', col.c1, 0.08, 0.45, 220, { sy: 1.4 });
          this.fxGlow(hx + f * 10, hy, 'fxg_spark', col.core, 0.3, 0.8, 180);
          break;
        case 'smoke':
          this.fxBurst(p.x, p.y + 20, 0x2a1440, 8, { key: 'fxg_smoke', min: 30, max: 120, life: 600, s0: 0.8, blend: 'NORMAL' });
          this.fxBurst(p.x, p.y, col.c1, 8, { key: 'fxg_spark', min: 60, max: 200, life: 380, s0: 0.2 });
          break;
        case 'buffShield': {   // 발밑 마법진 + 금빛 기둥 + 솟는 파편
          const rune = this.fxGlow(p.x, p.y + 34, 'fxg_rune', col.c1, 0.2, 0.75, 900, { sy: 0.32, spin: 90, ease: 'Sine.easeOut', depth: 8 });
          this.fxGlow(p.x, p.y - 50, 'fxg_beam', col.c1, 1.2, 1.9, 700, { sy: 0.9, alpha: 0.85 });
          this.fxBurst(p.x, p.y + 30, col.c1, 14, { key: 'fxg_shard', angle: { min: 250, max: 290 }, min: 160, max: 340, life: 650, s0: 0.6, rot: true });
          this.fxGlow(p.x, p.y, 'fxg_ring', col.core, 0.15, 0.9, 420);
          this.fxShake(0.003); void rune;
          break; }
        case 'buffRune':        // 몸 뒤 세로 마법진 회전 + 마력 구체
          this.fxGlow(p.x, p.y - 4, 'fxg_rune', col.c1, 0.35, 0.62, 1000, { spin: -120, depth: 9, ease: 'Sine.easeOut' });
          this.fxGlow(p.x, p.y - 4, 'fxg_soft', col.c2, 1.6, 2.6, 800, { alpha: 0.6 });
          this.fxBurst(p.x, p.y, col.core, 18, { key: 'fxg_spark', min: 40, max: 180, life: 700, s0: 0.22 });
          break;
        case 'buffReticle':     // 조준 고리가 몸으로 좁혀짐 + 네 방향 속도선
          this.fxGlow(p.x, p.y - 4, 'fxg_ring', col.c1, 1.2, 0.25, 360, { ease: 'Quad.easeIn' });
          [0, 90, 180, 270].forEach(a => { const r = a * Math.PI / 180; this.fxGlow(p.x + Math.cos(r) * 70, p.y - 4 + Math.sin(r) * 70, 'fxg_streak', col.core, 0.7, 0.2, 300, { angle: a + 180 }); });
          this.fxBurst(p.x, p.y, col.c1, 12, { key: 'fxg_spark', min: 50, max: 160, life: 500, s0: 0.18 });
          break;
        case 'buffFlame':       // 불꽃 기둥 (위로 솟는 입자) + 고리
          this.fxBurst(p.x, p.y + 30, col.c2, 26, { angle: { min: 255, max: 285 }, min: 140, max: 380, life: 700, s0: 0.6, grav: -200 });
          this.fxBurst(p.x, p.y + 30, col.c1, 16, { angle: { min: 245, max: 295 }, min: 80, max: 260, life: 600, s0: 0.4 });
          this.fxGlow(p.x, p.y + 30, 'fxg_ring', col.c1, 0.2, 1.1, 420, { sy: 0.35 });
          this.fxShake(0.003);
          break;
        case 'buffWind':        // 몸을 스쳐 가는 바람 줄기
          for (let i = 0; i < 7; i++) this.time.delayedCall(i * 40, () => {
            const y = p.y - 40 + Math.random() * 80, dir = i % 2 ? 1 : -1, ln = this.add.image(p.x - dir * 90, y, 'fxg_streak').setTint(i % 2 ? col.c1 : col.core).setBlendMode(ADD()).setScale(0.8, 0.8).setDepth(46).setFlipX(dir < 0);
            this.tweens.add({ targets: ln, x: p.x + dir * 110, alpha: 0, duration: 260, onComplete: () => ln.destroy() });
          });
          this.fxBurst(p.x, p.y, col.c1, 12, { key: 'fxg_spark', min: 60, max: 200, life: 450, s0: 0.18 });
          break;
        case 'lightning':       // 발밑 마법진 + 하늘에서 빛이 모임 (번개는 boltFx가 대상마다)
          this.fxGlow(p.x, p.y + 34, 'fxg_rune', col.c1, 0.3, 0.8, 700, { sy: 0.3, spin: 60, depth: 8 });
          this.fxGlow(p.x + f * 30, p.y - 70, 'fxg_soft', col.c2, 0.6, 1.8, 260);
          this.fxFlash(R.flash, col.c2);
          break;
        case 'tornado': {       // 몸 둘레를 도는 칼바람 3개 + 흙먼지
          const dur = (s.hits || 1) * 140 + 260;
          for (let k = 0; k < 3; k++) {
            const im = this.add.image(p.x, p.y, 'fxg_crescent').setTint(k ? col.c1 : col.core).setBlendMode(ADD()).setScale(0.75 * sz, 0.45 * sz).setDepth(46).setAngle(k * 120).setAlpha(0.95);
            this.tweens.add({ targets: im, angle: k * 120 + 720, scaleX: 1.05 * sz, alpha: 0, duration: dur, ease: 'Sine.easeIn', onUpdate: () => im.setPosition(p.x, p.y), onComplete: () => im.destroy() });
          }
          this.fxBurst(p.x, p.y + 30, 0xc8b090, 10, { key: 'fxg_smoke', angle: { min: 180, max: 360 }, min: 80, max: 240, life: 500, s0: 0.5, blend: 'NORMAL' });
          this.fxGlow(p.x, p.y + 28, 'fxg_ring', col.c1, 0.3, 1.6, 450, { sy: 0.35 });
          break; }
        case 'uppercut':        // 돌진이 끝날 때 위로 솟는 화염 칼바람
          this.time.delayedCall(140, () => {
            const x = p.x + f * 30;
            this.fxGlow(x, p.y - 30, 'fxg_crescent', col.c2, 0.45, 0.9, 260, { angle: -90 + f * 10 });
            this.fxGlow(x, p.y - 30, 'fxg_crescent', col.core, 0.3, 0.65, 200, { angle: -90 + f * 10 });
            this.fxGlow(x, p.y - 60, 'fxg_beam', col.c1, 0.6, 1.0, 320, { sy: 0.7 });
            this.fxBurst(x, p.y, col.c1, 16, { angle: { min: 240, max: 300 }, min: 180, max: 420, life: 450, s0: 0.4 });
          });
          break;
      }
      if (R.streak && s.form === 'melee') for (let i = 0; i < 3; i++) this.fxGlow(p.x + f * (30 + i * 18), p.y - 30 + i * 22, 'fxg_streak', col.c1, 0.5, 1.1, 200 + i * 40, { flipX: f < 0, alpha: 0.8 });
    },

    // 베기 (world.js slashFx를 대신함) — 초승달 두세 겹 + 칼끝 불꽃
    slashFx(s, slot, extra) {
      const p = this.player; if (!p) return;
      const R = this.fxRecipe(s), col = this.fxCol(), f = this.facing;
      const sc = ((s.range || 90) / 90) * (R.size || 1) * (slot === 'attack' ? 0.85 : 1);
      const x = p.x + f * 30 * sc, y = p.y - 6;
      const whirl = R.cast === 'whirl';
      const a0 = (extra ? (whirl ? 160 : 35) : (whirl ? -20 : -35)) * f, sweep = (whirl ? 150 : 70) * f;
      const base = { flipX: f < 0, angle: a0, spin: sweep, ease: 'Cubic.easeOut' };
      this.fxGlow(x, y, 'fxg_crescent', col.c2, 0.45 * sc, 0.78 * sc, 240, Object.assign({ alpha: 0.75 }, base));
      this.fxGlow(x, y, 'fxg_crescent', col.c1, 0.4 * sc, 0.7 * sc, 210, base);
      this.fxGlow(x, y, 'fxg_crescent', col.core, 0.33 * sc, 0.58 * sc, 170, Object.assign({ alpha: 0.8 }, base));
      if (R.double) this.time.delayedCall(70, () => this.fxGlow(x + f * 10, y + 6, 'fxg_crescent', col.c1, 0.42 * sc, 0.8 * sc, 220, { flipX: f < 0, angle: (a0 + 60 * f), spin: -sweep * 0.8 }));
      this.fxBurst(x + f * 40 * sc, y, col.c1, slot === 'attack' ? 4 : 8, { key: 'fxg_spark', min: 60, max: 220, life: 260, s0: 0.18 });
    },

    // 번개 (world.js boltFx를 대신함)
    boltFx(x, y, col) { this.fxBolt(x, y, col || this.fxCol(), 320); },

    // ---------- 날아갈 때 ----------
    projFx(pr, s) {
      const R = this.fxRecipe(s), col = this.fxCol(), sz = R.size || 1, lv = R.trail || 0;
      if (sz !== 1) pr.setScale(pr.scaleX * sz);
      if (R.spin && pr.body) pr.body.setAngularVelocity(pr.body.velocity.x > 0 ? 1100 : -1100);
      const ems = [];
      if (lv >= 1) ems.push(this.add.particles(0, 0, 'fxg_soft', { follow: pr, frequency: 16, lifespan: 140 + lv * 60, scale: { start: 0.55 * sz, end: 0 }, alpha: { start: 0.85, end: 0 }, tint: col.c1, blendMode: 'ADD', speed: 10 }).setDepth(8));
      if (lv >= 2) ems.push(this.add.particles(0, 0, 'fxg_spark', { follow: pr, frequency: 45, lifespan: 380, scale: { start: 0.22, end: 0 }, alpha: { start: 1, end: 0 }, tint: col.core, blendMode: 'ADD', speed: { min: 20, max: 70 } }).setDepth(8));
      if (R.shadow) ems.push(this.add.particles(0, 0, pr.texture.key, { follow: pr, frequency: 30, lifespan: 220, scale: { start: pr.scaleX, end: pr.scaleX * 0.6 }, alpha: { start: 0.45, end: 0 }, tint: col.c2, rotate: { min: 0, max: 360 } }).setDepth(8));
      if (lv >= 3 && !R.shadow) ems.push(this.add.particles(0, 0, 'fxg_streak', { follow: pr, frequency: 30, lifespan: 160, scale: { start: 0.5, end: 0.1 }, alpha: { start: 0.8, end: 0 }, tint: col.c2, blendMode: 'ADD', rotate: 0 }).setDepth(8));
      const glow = this.add.image(pr.x, pr.y, 'fxg_soft').setTint(col.c1).setBlendMode(ADD()).setScale(0.9 * sz).setDepth(8).setAlpha(0.8);
      pr.fxGlow = glow;
      if (R.beam) {              // 사거리 전체에 순간 빛줄기
        const f = pr.body.velocity.x > 0 ? 1 : -1, len = s.range || 400;
        const b = this.add.image(pr.x + f * len / 2, pr.y, 'fxg_streak').setTint(col.c1).setBlendMode(ADD()).setDepth(46).setScale(len / 160, 1.6).setFlipX(f < 0);
        this.tweens.add({ targets: b, scaleY: 0.2, alpha: 0, duration: 320, onComplete: () => b.destroy() });
        this.fxShake(R.shake);
      }
      pr.once('destroy', () => {
        glow.destroy();
        ems.forEach(e => { e.stopFollow(); e.stop(); this.time.delayedCall(450, () => e.destroy()); });
      });
    },
    fxProjTick() {
      this.projGroup && this.projGroup.getChildren().forEach(pr => { if (pr.fxGlow) pr.fxGlow.setPosition(pr.x, pr.y); });
    },

    // ---------- 맞을 때 ----------
    hitFx(m, sid, crit) {
      const R = (FXD().skills[sid]) || {}, col = this.fxCol();
      const x = m.x + U.rand(-8, 8), y = m.y + U.rand(-10, 6), k = crit ? 1.4 : 1;
      switch (R.hit) {
        case 'impact':
          this.fxGlow(x, y, 'fxg_spark', col.core, 0.4 * k, 1.2 * k, 200, { angle: U.rand(0, 45) });
          this.fxGlow(x, y, 'fxg_ring', col.c1, 0.1, 0.55 * k, 260);
          this.fxBurst(x, y, col.c1, 10, { key: 'fxg_shard', min: 120, max: 360, life: 360, s0: 0.45, rot: true });
          this.fxShake(R.shake);
          break;
        case 'nova':
          this.fxGlow(x, y, 'fxg_soft', col.c1, 0.6, 2.0 * k, 300);
          this.fxGlow(x, y, 'fxg_ring', col.c2, 0.1, 0.5 * k, 280);
          this.fxBurst(x, y, col.core, 10, { key: 'fxg_spark', min: 60, max: 220, life: 380, s0: 0.2 });
          this.fxShake(R.shake);
          break;
        case 'shock':
          this.fxGlow(x, y, 'fxg_spark', col.core, 0.5, 1.3 * k, 220);
          for (let i = 0; i < 3; i++) { const g = this.add.graphics().setDepth(48).setBlendMode(ADD()); g.lineStyle(2, col.c2, 1); let px = x, py = y; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 4; j++) { px += U.rand(-22, 22); py += U.rand(-22, 22); g.lineTo(px, py); } g.strokePath(); this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() }); }
          this.fxShake(R.shake);
          break;
        case 'sparkGold':
          this.fxGlow(x, y, 'fxg_spark', 0xffe14d, 0.4 * k, 1.0 * k, 220, { angle: U.rand(0, 45) });
          this.fxBurst(x, y, 0xffd34d, 8, { key: 'fxg_spark', min: 60, max: 200, life: 420, s0: 0.2, grav: 300 });
          break;
        case 'shadow':
          this.fxBurst(x, y, 0x1a0a2a, 5, { key: 'fxg_smoke', min: 20, max: 90, life: 500, s0: 0.6, blend: 'NORMAL' });
          this.fxGlow(x, y, 'fxg_spark', col.c1, 0.4 * k, 1.1 * k, 220, { angle: 45 });
          this.fxBurst(x, y, col.c1, 8, { key: 'fxg_spark', min: 80, max: 240, life: 320, s0: 0.18 });
          this.fxShake(R.shake);
          break;
        default:   // spark
          this.fxGlow(x, y, 'fxg_spark', col.core, 0.3 * k, 0.85 * k, 170, { angle: U.rand(0, 45) });
          this.fxBurst(x, y, col.c1, 5, { min: 60, max: 200, life: 260, s0: 0.25 });
      }
      if (crit) this.fxGlow(x, y, 'fxg_soft', 0xfff1a0, 0.8, 2.2, 240, { alpha: 0.9 });
    }
  });
})();
