// =============================================================
// world_seraph.js — Lv 100 전용 보스 '성운의 집행자 세라핀' (DIR-021, 2026-12-12)
//   움직임은 루문의 'envoy'(거리 유지 · 순간이동)를 그대로 쓰고, 새 기믹 4개를 더한다:
//   거울 분신 · 중력 붕괴 · 유성우(맵 전체) · 심판의 광선(맵 끝까지)
//   숫자 · 이름 · 설명은 전부 data/bosses.js (seraph) — 여기에는 '어떻게 보여 주고 판정하나'만
//   + 성운 맵 배경(deco: nebula) — 별무리 부유섬 · 부서진 성좌 · 성운의 핵 · 심판대
// =============================================================
(function () {
  const U = BW.util;
  const now = () => performance.now();
  const GROUND = 640;
  const SND = n => BW.sys.audio && BW.sys.audio.play(n);
  const ADD = () => Phaser.BlendModes.ADD;
  const SKY = 0x9ad8ff, GOLD = 0xffe07a, DEEP = 0x5a6aff;

  Object.assign(BW.scenes.World.prototype, {
    srAlive(r) { return r && !r.ended && r.boss && !r.boss.dead && this.raid === r; },

    // 거울 분신: 세라핀 셋이 나란히 선다 → 진짜(빛나는 눈)를 때리면 분신이 깨진다
    //            시간 안에 진짜를 못 때리면 분신이 터지며 근처에 정지장
    g_srClone(g, r) {
      const b = r.boss, p = this.player, W = this.M.width;
      this.castText(g.name, '#cfe8ff');
      const n = g.count || 3, gap = 360;
      const xs = []; for (let i = 0; i < n; i++) xs.push(U.clamp(p.x + (i - (n - 1) / 2) * gap + (p.x > W / 2 ? -180 : 180), 120, W - 120));
      const real = Math.floor(Math.random() * n), by = this.lmStandY(b);
      this.burst(b.x, b.y, SKY, 16, 90);
      this.lmPlace(b, xs[real], by); b.setFlipX(p.x < xs[real]);
      b.castUntil = now() + (g.warnSec + 3) * 1000;
      const hp0 = b.hp, fakes = [];
      xs.forEach((x, i) => {
        if (i === real) return;
        const f = this.add.image(x, by, b.texture.key).setFlipX(p.x < x).setAlpha(0).setDepth(b.depth);
        this.tweens.add({ targets: f, alpha: 0.92, duration: 220 });
        fakes.push(f);
      });
      // 진짜만 눈이 빛난다 (작은 빛 두 점)
      const eye = this.add.image(b.x, b.y - b.displayHeight * 0.32, 'fx_glow').setTint(SKY).setScale(0.6).setDepth(b.depth + 1).setBlendMode(ADD());
      this.tweens.add({ targets: eye, alpha: 0.35, duration: 200, yoyo: true, repeat: -1 });
      const end = now() + (g.warnSec + 3) * 1000;
      let done = false;
      const clear = ok => {
        if (done) return; done = true;
        eye.destroy();
        fakes.forEach(f => {
          if (ok) { this.burst(f.x, f.y, SKY, 12, 90); this.tweens.add({ targets: f, alpha: 0, scale: 1.2, duration: 200, onComplete: () => f.destroy() }); }
          else {
            this.ringFx(f.x, f.y, SKY, 2.6); this.burst(f.x, f.y, 0xffffff, 18, 140); SND('bolt');
            if (Math.abs(p.x - f.x) < 220 && Math.abs(p.y - f.y) < 180) this.raidHit(g.dmgMult, f.x, g.debuff);
            f.destroy();
          }
        });
        if (ok) this.floatText(b.x, b.y - b.displayHeight / 2 - 40, '분신 파괴!', '#cfe8ff', 22);
      };
      r.hazards.push({ until: end + 50, tick: () => {
        if (done) return;
        eye.setPosition(b.x, b.y - b.displayHeight * 0.32);
        if (!this.srAlive(r)) { clear(true); return; }
        if (b.hp < hp0) clear(true);          // 진짜를 때렸다
        else if (now() >= end) clear(false);  // 시간 초과 → 분신 폭발
      }, end: () => clear(true) });
    },

    // 중력 붕괴: 검은 구체가 나를 끌어당기다 터진다 — 반대쪽으로 달려 반경 밖에서 버티기
    g_srGravity(g, r) {
      const p = this.player, W = this.M.width;
      this.castText(g.name, '#9aa8ff');
      const x = U.clamp(p.x + U.rand(-120, 120), 120, W - 120), y = Math.min(p.y, GROUND - 60);
      const core = this.add.image(x, y, 'fx_glow').setTint(0x101030).setScale(0.6).setDepth(11);
      const rim = this.add.image(x, y, 'fx_ring').setTint(DEEP).setScale(g.radius / 58).setDepth(11).setBlendMode(ADD()).setAlpha(0.8);
      const halo = this.add.image(x, y, 'fx_glow').setTint(DEEP).setScale(g.radius / 40).setDepth(2).setBlendMode(ADD()).setAlpha(0.35);
      this.tweens.add({ targets: core, scale: 1.6, duration: g.warnSec * 1000 });
      this.tweens.add({ targets: rim, scale: 0.2, duration: 600, repeat: -1 });
      const until = now() + g.warnSec * 1000;
      r.hazards.push({ until, tick: (t, dt) => {
        if (this.dead || this.frozen) return;
        const dx = x - p.x, d = Math.abs(dx);
        if (d > 8 && d < g.radius * 2.6) p.x += Math.sign(dx) * g.pull * dt * (1 - d / (g.radius * 2.8));   // 끌림 (가까울수록 세다)
        if (Math.random() < 0.4) this.burst(x + U.rand(-g.radius, g.radius), y + U.rand(-60, 60), DEEP, 1, 20);
      }, end: () => {
        core.destroy(); rim.destroy(); halo.destroy();
        if (!this.srAlive(r)) return;
        SND('slam'); this.cameras.main.shake(260, 0.012);
        this.ringFx(x, y, DEEP, 3.2); this.ringFx(x, y, 0xffffff, 1.8); this.burst(x, y, SKY, 24, 160);
        if (Math.hypot(p.x - x, (p.y - y) * 0.8) < g.radius) this.raidHit(g.dmgMult, x, g.debuff);
        else this.floatText(p.x, p.y - 80, '회피!', '#cfe8ff', 22);
      } });
    },

    // 유성우: 맵 전체에 표식 (하나는 내 자리) → 하늘에서 유성 낙하 · 높이 상관없이 그 x 줄 전체
    g_srMeteor(g, r) {
      this.castText(g.name, '#ffe07a');
      const p = this.player, W = this.M.width, xs = [p.x], n = g.count + (r.enraged ? 2 : 0), w = g.width || 120;
      for (let i = 1; i < n; i++) xs.push(U.clamp(U.rand(80, W - 80), 60, W - 60));
      const top = this.cameras.main.worldView.y;
      xs.forEach((x, i) => {
        this.warnRect(x, (GROUND + top) / 2, w, GROUND - top, 0xffc04d, g.warnSec);
        this.time.delayedCall(g.warnSec * 1000 + i * 70, () => {
          if (!this.srAlive(r)) return;
          const m = this.add.image(x + 140, top - 40, 'fx_glow').setTint(GOLD).setScale(0.9).setDepth(12).setBlendMode(ADD());
          const tail = this.add.rectangle(x + 70, top + 40, 10, 180, 0xfff0c0, 0.7).setAngle(-38).setDepth(12).setBlendMode(ADD());
          this.tweens.add({ targets: m, x, y: GROUND - 20, duration: 180, ease: 'Quad.easeIn' });
          this.tweens.add({ targets: tail, x, y: GROUND - 100, alpha: 0, duration: 200, onComplete: () => tail.destroy() });
          this.time.delayedCall(180, () => {
            m.destroy();
            const col = this.add.rectangle(x, (GROUND + top) / 2, w, GROUND - top, 0xffe7a0, 0.6).setDepth(12).setBlendMode(ADD());
            this.tweens.add({ targets: col, alpha: 0, scaleX: 1.5, duration: 300, onComplete: () => col.destroy() });
            this.burst(x, GROUND - 12, GOLD, 12, 120); SND('slam');
            if (Math.abs(p.x - x) < w / 2) this.raidHit(g.dmgMult, x, g.debuff);
          });
        });
      });
    },

    // 심판의 광선: 내가 있는 높이를 맵 왼쪽 끝부터 오른쪽 끝까지 — 다른 층으로
    g_srBeam(g, r) {
      this.castText(g.name, '#ffffff');
      const b = r.boss, W = this.M.width, y0 = this.player.y;
      const orb = this.add.image(b.x, b.y - b.displayHeight * 0.4, 'fx_glow').setTint(0xffffff).setScale(1.2).setDepth(12).setBlendMode(ADD());
      this.tweens.add({ targets: orb, scale: 3, alpha: 0.6, duration: g.warnSec * 1000, onComplete: () => orb.destroy() });
      this.warnRect(W / 2, y0, W, g.band, 0xffffff, g.warnSec);
      b.castUntil = now() + (g.warnSec + 0.4) * 1000;
      this.time.delayedCall(g.warnSec * 1000, () => {
        if (!this.srAlive(r)) return;
        const beam = this.add.rectangle(W / 2, y0, W, g.band, 0xcfe8ff, 0.8).setDepth(12).setBlendMode(ADD());
        const core = this.add.rectangle(W / 2, y0, W, g.band * 0.3, 0xffffff, 1).setDepth(12).setBlendMode(ADD());
        this.tweens.add({ targets: [beam, core], alpha: 0, scaleY: 0.05, duration: 420, onComplete: () => { beam.destroy(); core.destroy(); } });
        this.cameras.main.flash(120, 220, 235, 255); SND('bolt');
        if (Math.abs(this.player.y - y0) < g.band / 2) this.raidHit(g.dmgMult, b.x, g.debuff);
      });
    },

    // ---------------------------------------------------------
    // 성운 배경 (maps.js deco: nebula) — 성운 구름 + 별 + 떠 있는 부서진 별자리 기둥
    // ---------------------------------------------------------
    deco_nebula(g, W, rnd, col, lit) {
      const H = this.M.height || 720, top = GROUND - Math.max(720, H);
      // 성운 구름: 미리 만든 번짐 그림(fx_glow)을 크게 · 색만 입힌다
      //   (Graphics 원을 수백 개 그리면 매 프레임 다시 그려서 휴대폰이 느려진다 → 그림 몇 장으로)
      [0x5a6aff, 0xb070ff, 0x50d0ff, 0xff70c0].forEach(c => {
        for (let i = 0; i < Math.ceil(W / 1400); i++) {
          this.add.image(rnd.between(0, W), rnd.between(top + 60, GROUND - 260), 'fx_glow').setTint(c).setBlendMode(ADD())
            .setScale(rnd.between(30, 50) / 10, rnd.between(16, 26) / 10).setAlpha(0.22).setScrollFactor(g.scrollFactorX, g.scrollFactorY).setDepth(g.depth - 1);
        }
      });
      // 별 (작은 네모 점 + 가끔 십자 반짝임)
      for (let i = 0; i < W / 12; i++) {
        const x = rnd.between(0, W), y = rnd.between(top, GROUND - 120), s = rnd.between(1, 3);
        g.fillStyle(0xffffff, rnd.between(35, 95) / 100); g.fillRect(x, y, s, s);
        if (s === 3 && rnd.between(0, 3) === 0) { g.fillStyle(0xcfe8ff, 0.7); g.fillRect(x - 5, y + 1, 13, 1); g.fillRect(x + 1, y - 5, 1, 13); }
      }
      // 별자리 선 (점 몇 개를 잇는 가는 선)
      for (let k = 0; k < Math.ceil(W / 700); k++) {
        let x = rnd.between(0, W), y = rnd.between(top + 80, GROUND - 320);
        g.lineStyle(1, 0xcfe8ff, 0.35);
        for (let s = 0; s < 4; s++) {
          const nx = x + rnd.between(40, 110), ny = y + rnd.between(-60, 60);
          g.lineBetween(x, y, nx, ny); g.fillStyle(0xffffff, 0.9); g.fillRect(nx - 2, ny - 2, 4, 4);
          x = nx; y = ny;
        }
      }
      // 부서진 별의 기둥 (떠 있는 조각)
      for (let x = 80; x < W; x += rnd.between(320, 480)) {
        const h = rnd.between(160, 300), y = GROUND - h;
        g.fillStyle(col, 1); g.fillRect(x, y, 30, h);
        g.fillStyle(lit, 0.18); g.fillRect(x + 4, y, 6, h);
        g.fillStyle(col, 1); g.fillTriangle(x - 8, y, x + 15, y - 40, x + 38, y);
        g.fillStyle(col, 0.9); g.fillRect(x + rnd.between(-20, 20), y - rnd.between(80, 140), 22, 26);   // 떠 있는 조각
        g.fillStyle(SKY, 0.5); g.fillRect(x + 12, y - 21, 6, 6);
      }
    }
  });
})();
