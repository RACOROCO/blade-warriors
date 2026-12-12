// =============================================================
// world_fx2.js — 스킬 이펙트 '스타일 2' 덧칠 (DIR-021, 2026-12-12)
//   skillfx.js 의 "style": 2 일 때만 켜진다 → 리버전 1(style 없음)은 예전 그림 그대로 (개발자 페이지에서 비교)
//   레퍼런스 조사에서 가져온 '손맛' 원리 (특정 게임 그림을 따라 그리지 않음):
//     ① 히트스톱: 무거운 타격 · 치명타 순간 화면을 아주 잠깐(50~90ms) 멈춰 '박히는' 느낌
//     ② 임팩트 섬광: 1~2프레임만 하얗게 번쩍 → 바로 원래 색 (길면 기절 표시처럼 보임)
//     ③ 터지는 입자: 맞는 순간 사방으로 튀는 불꽃 줄기 + 빠르게 사라짐 (계속 흐르는 입자 X)
//     ④ 가짜 블룸: 큰 번짐 그림을 겹쳐 빛이 번지는 느낌 (화면 전체 블룸 셰이더보다 휴대폰에서 훨씬 가볍다)
//     ⑤ 예비 동작: 스킬을 쓰기 직전 빛이 몸으로 빨려 들어오고 몸이 번쩍
//   숫자는 전부 data/skillfx.js 의 "style2"
// =============================================================
(function () {
  const U = BW.util;
  const now = () => performance.now();
  const ADD = () => Phaser.BlendModes.ADD;
  const FXD = () => BW.data.skillfx || {};
  const ON = () => FXD().style === 2;
  const S2 = () => Object.assign({ hitstopMs: 55, hitstopCritMs: 85, hitstopGapMs: 180, sparks: 6, bloom: 0.35, flashMs: 50, anticipation: true }, FXD().style2 || {});
  const P = BW.scenes.World.prototype;

  // ① 히트스톱: 물리 · 트윈을 잠깐 멈췄다가 다시 (연속으로 걸리지 않게 간격 제한)
  P.fxHitstop = function (ms) {
    const s = S2(), t = now();
    if (!ms || this.hsUntil > t || t - (this.hsAt || 0) < s.hitstopGapMs) return;
    this.hsAt = t; this.hsUntil = t + ms;
    const w = this.physics.world; if (w.isPaused) return;
    w.pause(); this.tweens.timeScale = 0.08; if (this.anims) this.anims.pauseAll();
    setTimeout(() => { if (!this.sys || !this.sys.isActive()) return; w.resume(); this.tweens.timeScale = 1; if (this.anims) this.anims.resumeAll(); }, ms);
  };

  // 맞을 때 덧칠
  const baseHit = P.hitFx;
  P.hitFx = function (m, sid, crit) {
    baseHit.call(this, m, sid, crit);
    if (!ON() || !m || !m.active) return;
    const s = S2(), R = (FXD().skills || {})[sid] || {}, col = this.fxCol(), x = m.x, y = m.y - 4, k = crit ? 1.5 : 1;
    const heavy = (R.shake || 0) >= 0.004 || R.hit === 'impact';
    // ② 섬광 (아주 짧게)
    this.fxGlow(x, y, 'fxg_spark', 0xffffff, 0.9 * k, 1.3 * k, s.flashMs, { angle: U.rand(0, 90) });
    // ③ 튀는 불꽃 줄기
    const n = Math.round(s.sparks * (crit ? 1.6 : 1) * (heavy ? 1.3 : 1) * (FXD().quality || 1));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = U.rand(40, 90) * k;
      const ln = this.add.image(x, y, 'fxg_streak').setTint(i % 2 ? col.core : col.c1).setBlendMode(ADD()).setDepth(47).setScale(0.35 * k, 0.6).setRotation(a);
      this.tweens.add({ targets: ln, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, scaleX: 0.05, alpha: 0, duration: 160 + Math.random() * 80, ease: 'Cubic.easeOut', onComplete: () => ln.destroy() });
    }
    // ④ 가짜 블룸
    this.fxGlow(x, y, 'fxg_soft', col.c1, 1.2 * k, 3.2 * k, 260, { alpha: s.bloom });
    if (crit) {          // 치명타: 두 겹 고리 + 큰 섬광
      this.fxGlow(x, y, 'fxg_ring', col.c2, 0.1, 0.9, 260);
      this.fxGlow(x + 3, y - 2, 'fxg_ring', col.core, 0.1, 0.75, 220, { alpha: 0.8 });
    }
    // ① 히트스톱 (치명타 · 무거운 스킬)
    if (crit) this.fxHitstop(s.hitstopCritMs); else if (heavy) this.fxHitstop(s.hitstopMs);
  };

  // 베기 덧칠: 앞쪽 가장자리에 얇고 하얀 칼날 선 + 잔상 한 겹
  const baseSlash = P.slashFx;
  P.slashFx = function (s, slot, extra) {
    baseSlash.call(this, s, slot, extra);
    if (!ON() || !this.player) return;
    const R = this.fxRecipe(s), col = this.fxCol(), p = this.player, f = this.facing;
    const sc = ((s.range || 90) / 90) * (R.size || 1) * (slot === 'attack' ? 0.85 : 1);
    const x = p.x + f * 34 * sc, y = p.y - 6, a0 = (extra ? 35 : -35) * f;
    this.fxGlow(x, y, 'fxg_crescent', 0xffffff, 0.38 * sc, 0.62 * sc, 110, { flipX: f < 0, angle: a0, spin: 70 * f, alpha: 0.95 });
    this.fxGlow(x - f * 10, y, 'fxg_crescent', col.c2, 0.3 * sc, 0.5 * sc, 260, { flipX: f < 0, angle: a0 - 10 * f, spin: 50 * f, alpha: 0.35 });
  };

  // ⑤ 예비 동작: 쓰기 직전 빛이 몸으로 모이고, 몸이 하얗게 한 번 번쩍
  const baseCast = P.skillCast;
  P.skillCast = function (s, slot) {
    baseCast.call(this, s, slot);
    if (!ON() || !S2().anticipation || slot === 'attack' || !this.player || !this.player.active) return;
    const p = this.player, col = this.fxCol();
    this.fxBurst(p.x, p.y - 6, col.c1, 8, { min: -240, max: -120, life: 180, s0: 0.25, key: 'fxg_spark' });
    p.setTintFill(0xffffff);
    this.time.delayedCall(40, () => { if (p.active) p.clearTint(); });
  };
})();
