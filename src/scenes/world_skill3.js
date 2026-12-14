// =============================================================
// world_skill3.js — 3차 전직(Lv 100) 스킬 3종의 '움직임' (DIR-021, 2026-12-12)
//   channel (키다운) : 키를 누르고 있는 동안 tick초마다 앞쪽을 계속 공격 · 최대 maxSec초 · 손을 떼거나 MP가 없으면 끝
//                      끝난 순간부터 쿨타임 · 쓰는 동안 이동속도 slow만큼 느려짐 · 보스에게 bossMult배
//   install (설치형) : 발밑에 설치 → dur초 동안 every초마다 반경 radius 안 최대 targets마리를 스스로 공격 (스킬마다 1개)
//   hyper  (하이퍼)  : 쿨타임 20초 · 화면이 어두워지고 이름이 뜨는 연출 + hits번 연속 타격 (위·아래 층까지)
//   숫자는 전부 data/skills.js(위력 · 시간) · data/skillfx.js(tier3: 연출 크기 · 입자 수)
//   생김새는 스킬의 look 값으로 고른다 → 나중에 이펙트를 바꿀 때 look별 함수만 손보면 된다
// =============================================================
(function () {
  const U = BW.util;
  const now = () => performance.now();
  const C = () => BW.sys.char;
  const B = () => BW.data.balance;
  const SND = n => BW.sys.audio && BW.sys.audio.play(n);
  const ADD = () => Phaser.BlendModes.ADD;
  const T3 = () => ((BW.data.skillfx || {}).tier3) || {};
  const LOOK = look => Object.assign({ size: 1, n: 10 }, (T3().looks || {})[look] || {});
  const P = BW.scenes.World.prototype;
  const FORMS = { channel: 1, install: 1, hyper: 1 };

  // ---------- 설치물 그림 (한 번만 코드로 그린다) ----------
  function makeTex(scene) {
    if (scene.textures.exists('s3_sword')) return;
    const mk = (key, w, h, fn) => { const g = scene.make.graphics({ x: 0, y: 0, add: false }); fn(g, w, h); g.generateTexture(key, w, h); g.destroy(); };
    mk('s3_sword', 44, 130, (g, w, h) => {          // 땅에 꽂힌 빛의 대검
      g.fillStyle(0xffffff, 0.25); g.fillTriangle(w / 2, 0, w, h * 0.75, 0, h * 0.75);
      g.fillStyle(0xfff4c8, 1); g.fillTriangle(w / 2, h * 0.02, w * 0.68, h * 0.62, w * 0.32, h * 0.62);
      g.fillStyle(0xffffff, 1); g.fillTriangle(w / 2, h * 0.06, w * 0.56, h * 0.6, w * 0.44, h * 0.6);
      g.fillStyle(0xffd34d, 1); g.fillRect(w * 0.08, h * 0.62, w * 0.84, 7); g.fillRect(w * 0.42, h * 0.62, w * 0.16, h * 0.3);
      g.fillStyle(0xfff0a0, 1); g.fillCircle(w / 2, h * 0.94, 6);
    });
    mk('s3_crystal', 70, 120, (g, w, h) => {        // 떠 있는 성운 수정 탑
      g.fillStyle(0xb48cff, 0.3); g.fillCircle(w / 2, h * 0.4, w * 0.5);
      g.fillStyle(0x8a6aff, 1); g.fillTriangle(w / 2, 0, w * 0.86, h * 0.4, w * 0.14, h * 0.4); g.fillTriangle(w * 0.14, h * 0.4, w * 0.86, h * 0.4, w / 2, h * 0.86);
      g.fillStyle(0xd8c8ff, 1); g.fillTriangle(w / 2, h * 0.06, w * 0.62, h * 0.4, w * 0.4, h * 0.4); g.fillTriangle(w * 0.4, h * 0.4, w * 0.62, h * 0.4, w / 2, h * 0.7);
      g.fillStyle(0x4fd8ff, 1); g.fillTriangle(w * 0.14, h * 0.86, w * 0.3, h * 0.72, w * 0.36, h); g.fillTriangle(w * 0.86, h * 0.86, w * 0.7, h * 0.72, w * 0.64, h);
      g.fillStyle(0xffffff, 1); g.fillCircle(w / 2, h * 0.4, 6);
    });
    mk('s3_ballista', 96, 70, (g, w, h) => {        // 별빛 쇠뇌 포대
      g.fillStyle(0x3a4a5a, 1); g.fillRect(w * 0.2, h * 0.62, w * 0.6, h * 0.16); g.fillCircle(w * 0.28, h * 0.86, 9); g.fillCircle(w * 0.72, h * 0.86, 9);
      g.fillStyle(0x6a5a3a, 1); g.fillRect(w * 0.12, h * 0.38, w * 0.76, h * 0.16);
      g.lineStyle(5, 0x9a7a4a, 1); g.beginPath(); g.arc(w * 0.62, h * 0.46, h * 0.42, -1.3, 1.3); g.strokePath();
      g.lineStyle(2, 0xd8ffe8, 1); g.lineBetween(w * 0.62 + Math.cos(-1.3) * h * 0.42, h * 0.46 + Math.sin(-1.3) * h * 0.42, w * 0.62 + Math.cos(1.3) * h * 0.42, h * 0.46 + Math.sin(1.3) * h * 0.42);
      g.fillStyle(0x6dffb4, 1); g.fillTriangle(w * 0.86, h * 0.46, w * 0.74, h * 0.38, w * 0.74, h * 0.54); g.fillRect(w * 0.1, h * 0.44, w * 0.66, 4);
    });
    mk('s3_anchor', 80, 120, (g, w, h) => {         // 번개 닻
      g.fillStyle(0xffae42, 0.25); g.fillCircle(w / 2, h * 0.6, w * 0.5);
      g.fillStyle(0x8a9aaa, 1); g.fillRect(w * 0.44, h * 0.12, w * 0.12, h * 0.72); g.fillRect(w * 0.24, h * 0.22, w * 0.52, 7);
      g.lineStyle(9, 0x8a9aaa, 1); g.beginPath(); g.arc(w / 2, h * 0.6, w * 0.36, 0.2, Math.PI - 0.2); g.strokePath();
      g.fillStyle(0x8a9aaa, 1); g.fillTriangle(w * 0.08, h * 0.62, w * 0.2, h * 0.5, w * 0.24, h * 0.72); g.fillTriangle(w * 0.92, h * 0.62, w * 0.8, h * 0.5, w * 0.76, h * 0.72);
      g.lineStyle(4, 0xffffff, 0.9); g.strokeCircle(w / 2, h * 0.08, 8);
      g.lineStyle(2, 0xfff1a0, 1); g.lineBetween(w * 0.5, h * 0.2, w * 0.38, h * 0.4); g.lineBetween(w * 0.38, h * 0.4, w * 0.56, h * 0.5);
    });
  }

  // ---------- useSlot 가로채기: 3차 스킬(form 3종)만 여기서 처리 ----------
  const baseUse = P.useSlot;
  P.useSlot = function (slot, fresh, sk) {
    const s = sk || C().skillBySlot(slot);
    if (!s || !FORMS[s.form]) {
      if (this.ch && slot !== this.ch.slot) return;      // 키다운 중에는 다른 공격 금지
      return baseUse.call(this, slot, fresh, sk);
    }
    const st = BW.state, t = now(), rt = C().runtime, lv = st.skills[s.id] || 0;
    if (s.form === 'channel' && this.ch && this.ch.s.id === s.id) { this.ch.heldAt = t; return; }   // 누르고 있는 중
    if (lv <= 0) { if (fresh) BW.bus.emit('toast', st.adv < s.tier ? `${s.name}: ${s.tier}차 전직 후 배울 수 있습니다` : st.lv < s.unlockLv ? `${s.name}: Lv ${s.unlockLv}부터 배울 수 있습니다` : `${s.name}: K 스킬창에서 먼저 배우세요`, 'info'); return; }
    if (this.ch || t < (rt.cd[s.id] || 0) || t < this.actionUntil || this.dead) return;
    const cost = s.form === 'channel' ? (s.mpTick || 0) : (s.mp || 0);
    if (st.mp < cost) { if (fresh) BW.bus.emit('toast', `MP가 부족합니다 — ${BW.sys.input.keyName('mpPotion')} 키로 MP 포션`, 'warn'); return; }
    if (s.form === 'channel') { this.chStart(s, slot); return; }
    st.mp -= cost;
    this.s3Cd(s, t);
    if (s.form === 'install') this.instPlace(s);
    else this.hyperCast(s);
  };
  P.s3Cd = function (s, from) {
    const rt = C().runtime, cdMs = s.cd * 1000 * (1 - (this.der.atkSpeed || 0) * (B().atkSpeedCdStep || 0));
    rt.cd[s.id] = from + cdMs; (rt.cdTotal = rt.cdTotal || {})[s.id] = cdMs;
  };

  // ---------- 매 프레임 (updatePlayer 뒤에 붙인다) ----------
  const baseUpd = P.updatePlayer;
  P.updatePlayer = function (dt) {
    baseUpd.call(this, dt);
    this.s3Update(dt);
  };
  P.s3Update = function () {
    const t = now();
    if (this.ch) {
      const c = this.ch;
      if (c.player !== this.player || !this.player.active) { this.ch = null; }
      else {
        const p = this.player, st = BW.state;
        p.setVelocityX(p.body.velocity.x * (1 - (c.s.slow || 0)));
        this.actionUntil = Math.max(this.actionUntil, t + 120);
        const released = t - c.heldAt > 140;
        if (released || t >= c.end || this.dead || this.frozen || st.mp < (c.s.mpTick || 0)) this.chEnd(released ? '' : st.mp < (c.s.mpTick || 0) ? 'MP 부족' : '');
        else {
          while (this.ch && t >= c.next) { c.next += c.s.tick * 1000; this.chTick(c); }
          this.chDraw(c, t);
        }
      }
    }
    if (this.insts && this.insts.length) {
      this.insts = this.insts.filter(o => {
        if (o.player !== this.player || !o.obj.active) { o.parts.forEach(x => x.destroy && x.destroy()); return false; }
        if (t >= o.end) { this.instRemove(o, true); return false; }
        if (t >= o.next) { o.next += o.s.every * 1000; this.instFire(o); }
        o.obj.y = o.y0 + Math.sin(t / 380) * (o.float || 0);
        return true;
      });
    }
  };

  // =========================================================
  // 키다운
  // =========================================================
  P.chStart = function (s, slot) {
    const t = now(), p = this.player, col = this.fxCol(), L = LOOK(s.look);
    this.ch = { s, slot, player: p, start: t, heldAt: t, next: t + 40, end: t + s.maxSec * 1000, n: 0, col, L, parts: [] };
    this.floatText(p.x, p.y - 70, s.name + '!', '#ffe7a0', 22);
    SND('buff');
    // 발밑 마법진 (키다운 동안 계속 돈다) · 남은 시간 막대
    const rune = this.add.image(p.x, p.y + 34, 'fxg_rune').setTint(col.c1).setBlendMode(ADD()).setScale(0.55, 0.18).setDepth(8).setAlpha(0.9);
    const bar = this.add.graphics().setDepth(47);
    this.ch.parts.push(rune, bar);
    this.ch.rune = rune; this.ch.bar = bar;
    if (s.look === 'beam') {
      const beam = this.add.image(p.x, p.y, 'fxg_streak').setTint(col.c1).setBlendMode(ADD()).setDepth(46).setOrigin(0, 0.5);
      const core = this.add.image(p.x, p.y, 'fxg_streak').setTint(col.core).setBlendMode(ADD()).setDepth(46).setOrigin(0, 0.5);
      this.ch.parts.push(beam, core); this.ch.beam = beam; this.ch.core = core;
    }
  };
  P.chEnd = function (why) {
    const c = this.ch; if (!c) return;
    this.ch = null;
    c.parts.forEach(o => this.tweens.add({ targets: o, alpha: 0, duration: 160, onComplete: () => o.destroy() }));
    this.s3Cd(c.s, now());
    if (why) BW.bus.emit('toast', `${c.s.name}: ${why}`, 'warn');
  };
  P.chBox = function (s) {
    const p = this.player, f = this.facing, r = s.range;
    return new Phaser.Geom.Rectangle(f > 0 ? p.x - 20 : p.x - r, p.y - 110, r + 20, 180);
  };
  P.chTick = function (c) {
    const s = c.s, st = BW.state, p = this.player, f = this.facing;
    st.mp -= s.mpTick || 0;
    const targets = this.targetsIn(this.chBox(s), s.targets), base = C().skillDamage(s), k = c.n % 4;
    targets.forEach(m => this.damageMob(m, base * (m.D.boss ? (s.bossMult || 1) : 1), { bySkill: true, stack: k, fx: s.id }));
    c.n++;
    const col = c.col, L = c.L, sz = L.size;
    const x = p.x + f * Math.min(s.range * 0.5, 160), y = p.y - 6;
    if (s.look === 'slash') {               // 앞쪽에서 사방으로 겹치는 칼바람
      const a = U.rand(-60, 60);
      this.fxGlow(x + U.rand(-30, 30), y + U.rand(-30, 20), 'fxg_crescent', c.n % 2 ? col.c1 : col.core, 0.35 * sz, 0.75 * sz, 160, { flipX: f < 0, angle: a, spin: f * 60 });
      if (c.n % 2 === 0) this.fxGlow(x, y, 'fxg_streak', col.core, 0.6 * sz, 1.4 * sz, 140, { angle: a + 90, alpha: 0.9 });
      this.fxBurst(x, y, col.c1, Math.ceil(L.n / 3), { key: 'fxg_spark', min: 80, max: 280, life: 240, s0: 0.2 });
      if (c.n % 3 === 0) SND('blade');
    } else if (s.look === 'rapid') {        // 화살 · 표창이 빗발치듯
      for (let i = 0; i < 2; i++) {
        const yy = y + U.rand(-26, 26), ln = this.add.image(p.x + f * 20, yy, 'fxg_streak').setTint(i ? col.core : col.c1).setBlendMode(ADD()).setScale(0.7 * sz, 0.7).setDepth(46).setFlipX(f < 0);
        this.tweens.add({ targets: ln, x: p.x + f * s.range, alpha: 0.2, duration: 120, onComplete: () => ln.destroy() });
      }
      this.fxGlow(p.x + f * 26, y, 'fxg_spark', col.core, 0.25, 0.6, 100, { angle: U.rand(0, 45) });
      if (c.n % 2 === 0) SND(BW.state.job === 'thief' ? 'blade' : 'bow');
    } else if (s.look === 'beam') {         // 광선은 chDraw가 계속 그림 · 틱마다 끝에서 폭발
      targets.forEach(m => this.fxGlow(m.x, m.y, 'fxg_soft', col.c2, 0.5, 1.4 * sz, 180));
      if (c.n % 3 === 0) SND('magic');
    }
  };
  P.chDraw = function (c, t) {
    const p = this.player, f = this.facing, s = c.s, left = Math.max(0, (c.end - t) / (s.maxSec * 1000));
    c.rune.setPosition(p.x, p.y + 34).setScale(0.55 + Math.sin(t / 90) * 0.04, 0.18);   // 납작한 마법진은 돌리면 기울어 보여서 크기만 숨쉬듯
    c.bar.clear().fillStyle(0x000000, 0.55).fillRect(p.x - 36, p.y - 62, 72, 7).fillStyle(left > 0.3 ? 0x8fe8ff : 0xff6a6a, 1).fillRect(p.x - 35, p.y - 61, 70 * left, 5);
    if (c.beam) {
      const w = (s.range / 160) * c.L.size, wob = 1 + Math.sin(t / 30) * 0.15;
      c.beam.setPosition(p.x + f * 20, p.y - 6).setFlipX(f < 0).setOrigin(f > 0 ? 0 : 1, 0.5).setScale(w, 3.2 * wob).setAlpha(0.85);
      c.core.setPosition(p.x + f * 20, p.y - 6).setFlipX(f < 0).setOrigin(f > 0 ? 0 : 1, 0.5).setScale(w, 1.1 * wob);
    }
  };

  // =========================================================
  // 설치형
  // =========================================================
  P.instPlace = function (s) {
    makeTex(this);
    const p = this.player, col = this.fxCol(), t = now();
    this.insts = (this.insts || []).filter(o => { if (o.s.id === s.id) { this.instRemove(o, false); return false; } return true; });
    const x = p.x, y = p.y;
    const key = { sword: 's3_sword', crystal: 's3_crystal', ballista: 's3_ballista', anchor: 's3_anchor' }[s.look];
    let obj;
    const ox = x - (this.facing || 1) * 46;   // 내 몸에 가리지 않게 등 뒤에 설치
    if (key) obj = this.add.image(ox, s.look === 'crystal' ? y - 40 : y - (s.look === 'sword' ? 20 : 6), key).setDepth(7);
    else obj = this.add.image(ox, y, p.texture.key).setTint(0x2a1050).setAlpha(0.85).setDepth(7).setFlipX(p.flipX);   // clone: 그림자 분신
    const rune = this.add.image(ox, y + 34, 'fxg_rune').setTint(col.c1).setBlendMode(ADD()).setScale(0.5, 0.16).setDepth(6).setAlpha(0.8);
    const glow = this.add.image(obj.x, obj.y, 'fxg_soft').setTint(col.c1).setBlendMode(ADD()).setScale(2.2).setDepth(6).setAlpha(0.5);
    this.tweens.add({ targets: rune, scaleX: 0.56, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: glow, alpha: 0.25, duration: 600, yoyo: true, repeat: -1 });
    obj.setScale(0.2); this.tweens.add({ targets: obj, scale: 1, duration: 260, ease: 'Back.easeOut' });
    this.fxGlow(x, y, 'fxg_ring', col.core, 0.2, 1.2, 380); this.fxBurst(x, y, col.c1, 14, { key: 'fxg_spark', min: 80, max: 260, life: 420, s0: 0.25 });
    // 범위 표시 (잠깐)
    const rng = this.add.ellipse(x, y + 30, s.radius * 2, 60).setStrokeStyle(2, col.c1, 0.8).setDepth(6);
    this.tweens.add({ targets: rng, alpha: 0, duration: 900, onComplete: () => rng.destroy() });
    SND('buff'); this.floatText(x, y - 80, s.name + '!', '#ffe7a0', 20);
    const o = { s, player: p, obj, parts: [obj, rune, glow], x: ox, y0: obj.y, next: t + 300, end: t + s.dur * 1000, n: 0, col, float: s.look === 'crystal' ? 8 : 0 };
    this.insts.push(o);
  };
  P.instRemove = function (o, fade) {
    o.parts.forEach(x => { if (!x.active) return; if (fade) this.tweens.add({ targets: x, alpha: 0, duration: 300, onComplete: () => x.destroy() }); else x.destroy(); });
  };
  P.instFire = function (o) {
    const s = o.s, col = o.col, L = LOOK(s.look), x = o.x, y = o.obj.y;
    const box = new Phaser.Geom.Rectangle(x - s.radius, y - 220, s.radius * 2, 340);
    const ts = this.mobs.filter(m => !m.dead && Phaser.Geom.Intersects.RectangleToRectangle(box, m.getBounds())).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, s.targets);
    if (!ts.length) return;
    const mult = C().skillDamage(s), k = o.n++ % 3;
    ts.forEach((m, i) => this.time.delayedCall(i * 30, () => {
      if (!m.active) return;
      const mx = m.x, my = m.y;
      if (s.look === 'sword') {           // 하늘에서 빛의 검이 꽂힌다
        this.fxGlow(mx, my - 60, 'fxg_beam', col.c1, 0.5 * L.size, 0.7 * L.size, 220, { sy: 0.9 });
        this.fxGlow(mx, my, 'fxg_crescent', col.core, 0.3, 0.6, 180, { angle: -90 });
      } else if (s.look === 'crystal') {  // 수정에서 대상으로 번개
        const g = this.add.graphics().setDepth(46).setBlendMode(ADD());
        g.lineStyle(6, col.c2, 0.4); g.lineBetween(x, y, mx, my); g.lineStyle(2, col.core, 1); g.lineBetween(x, y, mx, my);
        this.tweens.add({ targets: g, alpha: 0, duration: 180, onComplete: () => g.destroy() });
        this.fxGlow(mx, my, 'fxg_spark', col.core, 0.3, 0.9, 180);
      } else if (s.look === 'ballista') { // 쇠뇌가 대상 쪽으로 화살
        const f = mx > x ? 1 : -1; o.obj.setFlipX(f < 0);
        const ln = this.add.image(x, y, 'fxg_streak').setTint(col.c1).setBlendMode(ADD()).setDepth(46).setScale(0.8, 1).setFlipX(f < 0).setAngle(Math.atan2(my - y, mx - x) * 180 / Math.PI + (f < 0 ? 180 : 0));
        this.tweens.add({ targets: ln, x: mx, y: my, duration: 110, onComplete: () => ln.destroy() });
      } else if (s.look === 'anchor') {   // 닻에서 퍼지는 번개 충격파
        if (i === 0) { this.fxGlow(x, y + 20, 'fxg_ring', col.c1, 0.2, s.radius / 110, 300, { sy: 0.35 }); }
        this.fxBolt(mx, my, col, 200);
      } else {                            // clone: 분신이 대상에게 순간이동해 베고 돌아온다
        if (i === 0) { o.obj.setPosition(mx - 40, my); this.time.delayedCall(140, () => o.obj.active && o.obj.setPosition(x, o.y0)); }
        this.fxGlow(mx, my, 'fxg_crescent', col.c1, 0.3, 0.6, 160, { angle: U.rand(-40, 40) });
      }
      this.damageMob(m, mult, { bySkill: true, stack: k, fx: s.id });
    }));
  };

  // =========================================================
  // 하이퍼
  // =========================================================
  P.hyperBox = function (s) {
    const p = this.player, f = this.facing, r = s.range, around = s.look === 'nova' || s.look === 'eclipse';
    return around ? new Phaser.Geom.Rectangle(p.x - r * 0.6, p.y - s.vUp, r * 1.2, s.vUp + s.vDown)
      : new Phaser.Geom.Rectangle(f > 0 ? p.x - 80 : p.x - r, p.y - s.vUp, r + 80, s.vUp + s.vDown);
  };
  P.hyperCast = function (s) {
    const p = this.player, f = this.facing, col = this.fxCol(), L = LOOK(s.look), cam = this.cameras.main, t = now();
    const H = T3().hyper || {}, delay = H.delayMs || 380, gap = H.gapMs || 70;
    this.invulnUntil = Math.max(this.invulnUntil, t + delay + s.hits * gap + 300);
    this.actionUntil = t + delay + 200;
    // ① 연출: 화면 어둡게 + 이름 + 줌 + 섬광
    const W = cam.width, Hh = cam.height;
    const dark = this.add.rectangle(W / 2, Hh / 2, W, Hh, 0x000010, 0).setScrollFactor(0).setDepth(44);
    this.tweens.add({ targets: dark, fillAlpha: H.dark || 0.55, duration: 160, yoyo: true, hold: delay + s.hits * gap - 160, onComplete: () => dark.destroy() });
    const name = this.add.text(W / 2, Hh * 0.32, s.name, { fontFamily: 'sans-serif', fontSize: '54px', fontStyle: '900', color: '#ffffff', stroke: Phaser.Display.Color.IntegerToColor(col.c2).rgba, strokeThickness: 8 }).setOrigin(0.5).setScrollFactor(0).setDepth(62).setScale(2.2).setAlpha(0);
    const tag = this.add.text(W / 2, Hh * 0.32 + 46, 'HYPER SKILL', { fontFamily: 'sans-serif', fontSize: '18px', fontStyle: 'bold', color: Phaser.Display.Color.IntegerToColor(col.c1).rgba }).setOrigin(0.5).setScrollFactor(0).setDepth(62).setAlpha(0);
    this.tweens.add({ targets: name, scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: tag, alpha: 1, duration: 260, delay: 120 });
    this.tweens.add({ targets: [name, tag], alpha: 0, delay: delay + 500, duration: 300, onComplete: () => { name.destroy(); tag.destroy(); } });
    const z0 = cam.zoom;
    this.tweens.add({ targets: cam, zoom: z0 * (H.zoom || 1.08), duration: delay, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => cam.setZoom(z0) });
    this.fxGlow(p.x, p.y, 'fxg_rune', col.c1, 0.3, 1.4, delay + 300, { spin: 180, depth: 8, sy: 0.35 });
    this.fxBurst(p.x, p.y, col.c1, 24, { min: -320, max: -160, life: delay, s0: 0.4 });          // 모이는 빛
    this.fxGlow(p.x, p.y - 10, 'fxg_soft', col.core, 0.5, 3.4, delay, { alpha: 0.9 });
    SND('buff'); SND('v_boss');
    // ② 타격
    const box = this.hyperBox(s), cx = box.centerX, cy = box.centerY;
    const mult = C().skillDamage(s);
    this.time.delayedCall(delay, () => {
      if (!this.player.active) return;
      this.cameras.main.flash(140, 255, 255, 255); this.cameras.main.shake(220, 0.012); SND('slam');
      this.hyperOpen(s, box, col, L);
      const targets = this.targetsIn(box, s.targets);
      for (let h = 0; h < s.hits; h++) this.time.delayedCall(h * gap, () => {
        if (!this.player.active) return;
        this.hyperHitFx(s, box, col, L, h, targets);
        targets.forEach(m => this.damageMob(m, mult, { bySkill: true, stack: h, fx: s.id }));
        if (h % 3 === 0) SND(h % 2 ? 'bolt' : 'blade');
        if (h === s.hits - 1) {             // 마지막 한 방: 큰 폭발
          this.cameras.main.shake(380, 0.02); this.fxFlash(0.35, col.core);
          this.fxGlow(cx, cy, 'fxg_soft', col.core, 1, 7 * L.size, 500);
          this.fxGlow(cx, cy, 'fxg_ring', col.c1, 0.3, 4 * L.size, 520);
          this.fxBurst(cx, cy, col.c1, 40, { key: 'fxg_shard', min: 200, max: 700, life: 700, s0: 0.7, rot: true });
          SND('slam');
        }
      });
    });
  };
  // 펼쳐지는 순간 (look별 큰 그림 하나)
  P.hyperOpen = function (s, box, col, L) {
    const f = this.facing, p = this.player, sz = L.size;
    if (s.look === 'slash') {            // 하늘과 땅을 가르는 세로 일섬
      this.fxGlow(box.centerX, box.centerY, 'fxg_beam', col.core, 1.2 * sz, 3 * sz, 520, { sy: 2.6 });
      this.fxGlow(box.centerX, box.centerY, 'fxg_streak', col.c1, 3 * sz, 6 * sz, 380, { alpha: 0.9 });
    } else if (s.look === 'nova') {      // 성운 폭발: 거대한 마법진
      this.fxGlow(p.x, p.y, 'fxg_rune', col.c1, 0.5, 3.2 * sz, 900, { spin: 120 });
      this.fxGlow(p.x, p.y, 'fxg_soft', col.c2, 1, 9 * sz, 600, { alpha: 0.8 });
    } else if (s.look === 'rain') {      // 하늘에 열리는 별의 문
      this.fxGlow(box.centerX, box.top, 'fxg_rune', col.c1, 0.6, 2.4 * sz, 900, { sy: 0.3, spin: 90 });
    } else if (s.look === 'cannon') {    // 맵을 꿰뚫는 포격 광선
      const beam = this.add.image(p.x + f * 20, p.y - 6, 'fxg_streak').setTint(col.c1).setBlendMode(ADD()).setDepth(46).setOrigin(f > 0 ? 0 : 1, 0.5).setFlipX(f < 0).setScale(s.range / 160, 12 * sz);
      const core = this.add.image(p.x + f * 20, p.y - 6, 'fxg_streak').setTint(col.core).setBlendMode(ADD()).setDepth(46).setOrigin(f > 0 ? 0 : 1, 0.5).setFlipX(f < 0).setScale(s.range / 160, 4 * sz);
      this.tweens.add({ targets: [beam, core], scaleY: 0.2, alpha: 0, duration: s.hits * 70 + 300, ease: 'Quad.easeIn', onComplete: () => { beam.destroy(); core.destroy(); } });
      this.fxGlow(p.x + f * 30, p.y - 6, 'fxg_soft', col.core, 1, 5, 400);
    } else if (s.look === 'eclipse') {   // 머리 위 검은 태양
      const y = p.y - 220, sun = this.add.circle(p.x, y, 70 * sz, 0x05000c, 1).setDepth(45);
      const ring = this.add.image(p.x, y, 'fxg_ring').setTint(col.c1).setBlendMode(ADD()).setScale(0.62 * sz).setDepth(46);
      const halo = this.add.image(p.x, y, 'fxg_soft').setTint(col.c2).setBlendMode(ADD()).setScale(6 * sz).setDepth(44).setAlpha(0.7);
      sun.setScale(0.1); this.tweens.add({ targets: sun, scale: 1, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: [sun, ring, halo], alpha: 0, delay: s.hits * 70, duration: 400, onComplete: () => { sun.destroy(); ring.destroy(); halo.destroy(); } });
      this.tweens.add({ targets: ring, angle: 360, duration: s.hits * 70 + 400 });
    }
  };
  // 매 타격 (look별)
  P.hyperHitFx = function (s, box, col, L, h, targets) {
    const sz = L.size, rx = () => U.rand(box.left + 30, box.right - 30), ry = () => U.rand(box.top + 40, box.bottom - 30);
    const pts = targets.length ? targets.map(m => [m.x, m.y]) : [[rx(), ry()]];
    const [tx, ty] = pts[h % pts.length];
    if (s.look === 'slash') {
      const a = U.rand(-70, 70);
      this.fxGlow(tx, ty, 'fxg_crescent', h % 2 ? col.c1 : col.core, 0.6 * sz, 1.4 * sz, 200, { angle: a, spin: 80 });
      this.fxGlow(tx, ty, 'fxg_streak', col.core, 1.6 * sz, 3.4 * sz, 160, { angle: a + 90 });
    } else if (s.look === 'nova') {
      this.fxGlow(tx, ty, 'fxg_soft', col.c2, 0.6, 2.6 * sz, 260);
      this.fxGlow(tx, ty, 'fxg_ring', h % 2 ? col.c1 : col.core, 0.1, 1.1 * sz, 300);
      this.fxBurst(tx, ty, col.core, Math.ceil(L.n / 2), { key: 'fxg_spark', min: 100, max: 360, life: 380, s0: 0.25 });
    } else if (s.look === 'rain') {
      const x = h % 2 ? tx : rx(), y = h % 2 ? ty : box.bottom - 30;
      const m = this.add.image(x + 90, box.top - 40, 'fxg_streak').setTint(col.core).setBlendMode(ADD()).setScale(1.4 * sz, 1.2).setDepth(46);
      m.setAngle(Math.atan2(y - (box.top - 40), x - (x + 90)) * 180 / Math.PI);
      this.tweens.add({ targets: m, x, y, duration: 90, onComplete: () => { m.destroy(); this.fxGlow(x, y, 'fxg_spark', col.c1, 0.4, 1.3 * sz, 220); this.fxBurst(x, y, col.c2, Math.ceil(L.n / 3), { key: 'fxg_shard', min: 100, max: 280, life: 300, s0: 0.35, rot: true, grav: 500 }); } });
    } else if (s.look === 'cannon') {
      this.fxGlow(tx, ty, 'fxg_ring', col.c1, 0.2, 1.4 * sz, 260, { sy: 1.3 });
      this.fxGlow(tx, ty, 'fxg_spark', col.core, 0.5, 1.6 * sz, 200);
      this.fxBurst(tx, ty, col.c2, Math.ceil(L.n / 3), { key: 'fxg_smoke', min: 60, max: 200, life: 500, s0: 0.6, blend: 'NORMAL' });
    } else {                              // eclipse
      this.fxGlow(tx, ty, 'fxg_crescent', col.c1, 0.4 * sz, 1.0 * sz, 180, { angle: U.rand(0, 360) });
      this.fxBurst(tx, ty, 0x140620, 3, { key: 'fxg_smoke', min: 30, max: 120, life: 500, s0: 0.7, blend: 'NORMAL' });
      this.fxGlow(tx, ty, 'fxg_spark', col.core, 0.3, 1.0, 180, { angle: 45 });
    }
  };
})();
