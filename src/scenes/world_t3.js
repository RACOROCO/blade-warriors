// =============================================================
// world_t3.js — 2차 전직 · 심연 세계 (DIR-017, 2026-12-12 · 파일 이름의 t3은 처음 '3차'로 만들 때 이름 그대로)
//   1) 2차 스킬 'pillar' 공격: 앞(또는 둘레) + 내 위·아래 층까지 덮는 세로로 긴 범위
//   2) 지하 맵: 뚫고 지나갈 수 없는 지각(solids) · 지하 어둠 배경(cave) · '↓ 지하로' 안내
//   3) 스페셜 몬스터: shield(주변 보호막) · split(죽으면 분열) · blink(순간이동 + 시선 레이저)
//   4) 시련 보스 '심연의 거신 바르노스': 끝까지 따라오는 알갱이(체력 있음) · 대지 분쇄 · 공허의 시선 · 심연 낙하 · 낙인
// 숫자(피해 배율·간격·디버프)는 data/skills.js · monsters.js · bosses.js — 여기는 '어떻게 보이고 어떻게 판정하나'만
// =============================================================
(function () {
  const U = BW.util;
  const C = () => BW.sys.char;
  const now = () => performance.now();
  const GROUND = 640;
  const FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const SND = n => BW.sys.audio && BW.sys.audio.play(n);
  const ADD = () => Phaser.BlendModes.ADD;

  // 2차 스킬 연출 종류: fall(위에서 쏟아짐) · rise(아래에서 솟음) · ring(맞은 자리에 원) · beam(굵은 세로 광선)
  const PFX = {
    blades: 'fall', stars: 'fall', arrows: 'fall', bladerain: 'fall',
    quake: 'rise', depth: 'rise', thunder: 'ring', vortex: 'ring', shadowmark: 'ring', skybeam: 'beam'
  };

  Object.assign(BW.scenes.World.prototype, {
    // ---------------------------------------------------------
    // 맵 준비 (create에서 몬스터·드랍 그룹을 만든 직후 호출)
    // ---------------------------------------------------------
    t3Init(M) {
      this.solidList = [];
      this.holeHints = [];
      const gcol = U.hex(M.ground), top = U.hex(M.groundTop), sh = BW.tex.shade;
      // 지하 어둠: cave.from 높이부터 땅까지 (지상 부분은 하늘 그대로 → '아래로 내려간다'는 느낌)
      if (M.cave) {
        const cv = M.cave, y0 = cv.from, MH = M.height || 720;
        const yTop = Math.max(y0, this.ceilY != null ? this.ceilY : 720 - MH);
        this.add.rectangle(M.width / 2, (yTop + GROUND) / 2, M.width, GROUND - yTop, U.hex(cv.color || '#04121c'), cv.alpha == null ? 0.8 : cv.alpha).setDepth(-70);
        const g = this.add.graphics().setDepth(-69), rnd = new Phaser.Math.RandomDataGenerator([this.mapId + 'cave']);
        const sy = M.solids ? y0 : (this.topY != null ? this.topY : y0);
        for (let x = 0; x < M.width; x += rnd.between(36, 90)) {           // 종유석
          const h = rnd.between(24, 90);
          g.fillStyle(sh(gcol, -0.2), 1); g.fillTriangle(x, sy, x + 10, sy + h, x + 20, sy);
          if (rnd.frac() < 0.25) { g.fillStyle(top, 0.5); g.fillCircle(x + 10, sy + h - 4, 3); g.fillStyle(top, 0.12); g.fillCircle(x + 10, sy + h - 4, 14); }
        }
      }
      // 단단한 지각: 위·아래·옆 모두 막힌다 (발판처럼 아래에서 뚫고 올라갈 수 없음) → 구멍으로만 지하에 들어간다
      (M.solids || []).forEach(([x, y, w, h]) => {
        const r = this.add.rectangle(x + w / 2, y + h / 2, w, h, sh(gcol, 0.05)).setDepth(-7);
        if (this.tiles && this.tiles.dirt) { r.setVisible(false); this.add.tileSprite(x + w / 2, y + h / 2, w, h, this.tiles.dirt).setDepth(-7); }
        this.add.rectangle(x + w / 2, y + 3, w, 6, top, 0.9).setDepth(-6);
        const g = this.add.graphics().setDepth(-6);
        g.fillStyle(sh(gcol, -0.3), 1); for (let k = x + 12; k < x + w - 12; k += 46) g.fillTriangle(k, y + h, k + 9, y + h + 16, k + 18, y + h);   // 아래쪽 바위 끝
        this.physics.add.existing(r, true);
        this.solidList.push(r);
      });
      if (this.solidList.length) {
        this.physics.add.collider(this.player, this.solidList);
        this.physics.add.collider(this.mobGroup, this.solidList);
        this.physics.add.collider(this.dropGroup, this.solidList);
        // 지각 사이 구멍마다 '↓ 지하로' 안내 (지상에 있을 때만 보임)
        const segs = M.solids.slice().sort((a, b) => a[0] - b[0]);
        for (let i = 0; i < segs.length - 1; i++) {
          const x0 = segs[i][0] + segs[i][2], x1 = segs[i + 1][0];
          if (x1 - x0 < 60) continue;
          const t = this.add.text((x0 + x1) / 2, segs[i][1] - 60, '↓ 지하로', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#bff3ff', stroke: '#04121c', strokeThickness: 5 }).setOrigin(0.5).setDepth(3);
          this.tweens.add({ targets: t, y: t.y + 10, duration: 600, yoyo: true, repeat: -1 });
          this.holeHints.push({ t, y: segs[i][1] });
        }
      }
    },

    // 매 프레임: 보호막 표시 위치 · 지하 안내 숨기기
    t3Update() {
      const t = now(), p = this.player;
      for (const m of this.mobs) {
        if (!m.shieldImg) continue;
        const on = !m.dead && (m.shieldUntil || 0) > t;
        m.shieldImg.setVisible(on);
        if (on) m.shieldImg.setPosition(m.x, m.y).setAlpha(0.45 + Math.sin(t / 160) * 0.15);
      }
      if (p && this.holeHints.length) this.holeHints.forEach(h => h.t.setVisible(p.y < h.y + 10));
    },

    // ---------------------------------------------------------
    // 2차 스킬: pillar — 앞쪽 range(around면 양옆) × 위로 vUp · 아래로 vDown
    //   1차까지의 스킬은 내 높이 ±100px 정도만 맞지만, 2차는 위·아래 층(220px 간격)까지 닿는다
    // ---------------------------------------------------------
    pillarBox(s) {
      const p = this.player, f = this.facing, r = s.range;
      const y0 = p.y - 60 - (s.vUp || 0), y1 = p.y + 40 + (s.vDown || 0);
      const x0 = s.around ? p.x - r : (f > 0 ? p.x - 30 : p.x - r), w = s.around ? r * 2 : r + 30;
      return new Phaser.Geom.Rectangle(x0, y0, w, y1 - y0);
    },
    pillarHit(s, bySkill) {
      const box = this.pillarBox(s);
      const targets = this.targetsIn(box, s.targets);
      const mult = C().skillDamage(s);
      this.pillarFx(s, box, targets);
      SND(PFX[s.fx] === 'rise' ? 'slam' : PFX[s.fx] === 'ring' ? 'bolt' : 'blade');
      for (let h = 0; h < (s.hits || 1); h++) {
        this.time.delayedCall(140 + h * 150, () => targets.forEach(m => this.damageMob(m, mult, { bySkill, stack: h, fx: s.id })));
      }
    },
    pillarFx(s, box, targets) {
      const col = this.fxCol ? this.fxCol() : { c1: 0x7fe3ff, c2: 0x4fd8ff, core: 0xffffff };
      const kind = PFX[s.fx] || 'fall', cx = box.centerX, cy = box.centerY;
      // 범위 표시: 옅은 세로 기둥 (위·아래 층까지 닿는다는 걸 눈으로)
      const area = this.add.rectangle(cx, cy, box.width, box.height, col.c1, 0.1).setStrokeStyle(2, col.c1, 0.5).setDepth(44).setBlendMode(ADD());
      this.tweens.add({ targets: area, alpha: 0, duration: 520, onComplete: () => area.destroy() });
      if (!this.fxGlow) { this.ringFx(this.player.x, this.player.y, col.c1, 2.6); return; }
      const n = Math.max(3, Math.round(box.width / 90));
      if (kind === 'fall') {
        for (let i = 0; i < n * 2; i++) {
          const x = box.x + Math.random() * box.width, d = i * 30;
          const im = this.add.image(x, box.y - 40, s.fx === 'stars' ? 'fxg_spark' : 'fxg_streak').setTint(i % 2 ? col.c1 : col.c2).setBlendMode(ADD()).setDepth(46).setAngle(90).setScale(s.fx === 'stars' ? 0.7 : 1.1, 0.5).setAlpha(0);
          this.tweens.add({ targets: im, y: box.bottom - 20, alpha: { from: 1, to: 0.2 }, duration: 260, delay: d, ease: 'Quad.easeIn', onComplete: () => { this.fxBurst(x, box.bottom - 20, col.c1, 4, { min: 40, max: 140, life: 260, key: 'fxg_spark', s0: 0.25 }); im.destroy(); } });
        }
        this.fxGlow(cx, box.y + 30, 'fxg_soft', col.c1, 1.2, 3.2, 500, { alpha: 0.6, sy: 0.4 });
      } else if (kind === 'rise') {
        for (let i = 0; i < n; i++) {
          const x = box.x + (i + 0.5) * box.width / n;
          this.fxGlow(x, cy, 'fxg_beam', i % 2 ? col.c1 : col.c2, 0.6, 1.4, 420, { sy: box.height / 120, alpha: 0.8, delay: i * 40 });
          this.fxBurst(x, box.bottom - 10, col.c1, 6, { key: 'fxg_shard', angle: { min: 250, max: 290 }, min: 200, max: 420, life: 520, s0: 0.5, rot: true });
        }
      } else if (kind === 'beam') {
        this.fxGlow(cx, cy, 'fxg_beam', col.c1, 1.6, 2.6, 520, { sy: box.height / 110, alpha: 0.95 });
        this.fxGlow(cx, cy, 'fxg_beam', col.core, 0.6, 1.2, 420, { sy: box.height / 110 });
        this.fxBurst(cx, cy, col.c2, 18, { key: 'fxg_spark', min: 120, max: 380, life: 420, s0: 0.3 });
      } else {   // ring: 둘레 회오리 + 맞은 몬스터마다 원
        this.fxGlow(this.player.x, this.player.y, 'fxg_rune', col.c1, 0.4, 1.6, 600, { spin: 180, alpha: 0.8 });
        this.fxGlow(cx, cy, 'fxg_soft', col.c2, 1.4, 4.2, 520, { alpha: 0.4, sy: box.height / box.width });
        (targets.length ? targets : [{ x: cx, y: cy }]).forEach((m, i) => {
          this.fxGlow(m.x, m.y, 'fxg_ring', i % 2 ? col.c1 : col.c2, 0.2, 1.1, 380, { delay: i * 30 });
          if (s.fx === 'thunder' && this.fxBolt) this.fxBolt(m.x, m.y, col, 220);
        });
      }
      this.fxShake && this.fxShake(0.005);
    },

    // ---------------------------------------------------------
    // 스페셜 몬스터
    // ---------------------------------------------------------
    specialAI(m, t, dx, adx) {
      const S = m.D.special;
      if (S.type === 'shield') {                     // 주변 몬스터에게 보호막 (자기 자신은 제외)
        if (t < (m.nextShield || 0)) return;
        m.nextShield = t + 400;
        this.mobs.forEach(o => {
          if (o === m || o.dead || o.D.boss || Math.abs(o.x - m.x) > S.range || Math.abs(o.y - m.y) > 260) return;
          o.shieldUntil = t + 700; o.shieldReduce = S.reduce;
          if (!o.shieldImg) o.shieldImg = this.add.image(o.x, o.y, 'fx_ring').setTint(0x9af7ff).setScale(Math.max(o.displayWidth, o.displayHeight) / 100).setDepth(6).setBlendMode(ADD());
        });
        if (!m.auraImg) { m.auraImg = this.add.image(m.x, m.y, 'fx_glow').setTint(0x6ff0ff).setScale(S.range / 60, 0.6).setAlpha(0.18).setDepth(2); }
        m.auraImg.setPosition(m.x, m.y + m.displayHeight / 2 - 6).setVisible(!m.dead);
      } else if (S.type === 'blink') {               // 순간이동 → 붉은 시선 레이저
        if (adx > 820 || t < (m.nextBlink || t + 1)) { if (!m.nextBlink) m.nextBlink = t + S.cd * 1000; return; }
        m.nextBlink = t + S.cd * 1000;
        this.eyeBlink(m, S);
      }
    },
    eyeBlink(m, S) {
      const p = this.player;
      this.ringFx(m.x, m.y, 0xff4d8a, 1.2);
      const side = Math.random() < 0.5 ? -1 : 1;
      const lo = m.sp.x[0] - 60, hi = m.sp.x[1] + 60;
      const nx = U.clamp(p.x + side * U.rand(200, 300), Math.max(40, lo), Math.min(this.M.width - 40, hi));
      const ny = U.clamp(p.y - 20, m.flyLo, m.flyHi);
      m.x = nx; m.y = ny; m.baseY = ny; m.body.reset(nx, ny);
      m.setAlpha(0); this.tweens.add({ targets: m, alpha: 1, duration: 200 });
      if (!S.beam) return;
      const dir = Math.sign(p.x - nx) || 1, len = 620, by = ny, bx = nx + dir * len / 2;
      const thick = m.D.w >= 80 ? 56 : 38;
      const w = this.add.rectangle(bx, by, len, thick, 0xff3355, 0.18).setStrokeStyle(2, 0xff3355, 0.9).setDepth(2);
      this.tweens.add({ targets: w, alpha: 0.5, duration: 150, yoyo: true, repeat: 2 });
      m.stunUntil = now() + 950;                     // 쏘는 동안 멈춤
      this.time.delayedCall(900, () => {
        w.destroy();
        if (m.dead || !m.active || this.dead) return;
        const beam = this.add.rectangle(bx, by, len, thick, 0xffb0c0, 0.85).setDepth(12).setBlendMode(ADD());
        this.tweens.add({ targets: beam, alpha: 0, scaleY: 0.2, duration: 260, onComplete: () => beam.destroy() });
        SND('bolt');
        const pp = this.player, inX = dir > 0 ? pp.x >= nx && pp.x <= nx + len : pp.x <= nx && pp.x >= nx - len;
        if (inX && Math.abs(pp.y - by) < thick / 2 + 26) this.hurt(m.D.atk * 1.6, nx);
      });
    },
    specialDeath(m) {
      const S = m.D.special;
      if (S.type === 'split') {                      // 작은 점액으로 분열
        for (let i = 0; i < S.n; i++) {
          const x = U.clamp(m.x + (i - (S.n - 1) / 2) * 40, 40, this.M.width - 40);
          const sp = { x: [Math.max(m.sp.x[0], x - 80), Math.min(m.sp.x[1], x + 80)] };
          if (m.sp.y != null) sp.y = m.sp.y;
          const c = this.spawnMob(S.into, sp);
          c.x = x; c.body.reset(x, m.y);
          c.setVelocity((i - 1) * 140, -260); c.aggroUntil = now() + 3000; c.chasing = true;
        }
        this.floatText(m.x, m.y - 50, '분열!', '#d28aff', 22);
      }
      if (S.type === 'shield' && m.auraImg) m.auraImg.setVisible(false);
    },

    // ---------------------------------------------------------
    // 끝까지 따라오는 알갱이 (시련 보스) — 닿으면 터진다. 체력이 있어 부술 수 있다
    // ---------------------------------------------------------
    seekerAI(m, t) {
      const p = this.player, r = this.raid;
      const sp = (m.D.speed || 150) * (r && r.enraged ? 1.3 : 1);
      const ax = p.x - m.x, ay = (p.y - 10) - m.y, d = Math.hypot(ax, ay) || 1;
      // 살짝 관성을 줘서 '쫓아오는' 느낌 (급회전은 못 한다 → 옆으로 돌면 피할 수 있음)
      const vx = m.body.velocity.x * 0.92 + ax / d * sp * 0.08 * 1.0, vy = m.body.velocity.y * 0.92 + ay / d * sp * 0.08;
      const v = Math.hypot(vx, vy) || 1, k = v > sp ? sp / v : 1;
      m.setVelocity(vx * k, vy * k);
      m.angle += 6;
      if (!m.trailT || t > m.trailT) { m.trailT = t + 90; this.burst(m.x, m.y, U.hex(m.D.color), 1, 8); }
    },
    seedPop(m) {
      if (m.dead) return;
      m.dead = true; m.body.enable = false;
      this.burst(m.x, m.y, U.hex(m.D.color), 14, 70);
      this.tweens.add({ targets: m, alpha: 0, scale: 1.8, duration: 200, onComplete: () => m.setVisible(false) });
      SND('slam');
      const g = m.gdef;
      if (this.raid && g) this.raidHit(g.dmgMult, m.x, g.debuff);
      else this.hurt(m.D.atk, m.x);
    },

    // ---------------------------------------------------------
    // 시련 보스 '심연의 거신 바르노스' 기믹 (bosses.js titan.gimmicks)
    // ---------------------------------------------------------
    g_seeker(g, r) {
      this.castText(g.name, '#ff9be8');
      const b = r.boss, live = this.mobs.filter(m => m.D.seeker && !m.dead).length;
      const n = Math.min(g.count + (r.enraged ? 1 : 0), g.max - live);
      for (let i = 0; i < n; i++) {
        const x = b.x - b.displayWidth * 0.3 + U.rand(-40, 40), y = b.y - b.displayHeight * 0.1 + U.rand(-60, 60);
        const m = this.spawnMob('abyss_seed', { x: [x, x] }, { hp: Math.round(r.Mo.hp * g.hpPct), atk: r.Mo.atk, lv: r.Mo.lv, speed: g.speed });
        m.x = x; m.y = y; m.body.reset(x, y); m.gdef = g;
        m.setVelocity(-U.rand(120, 260), U.rand(-200, 100));
        this.ringFx(x, y, 0xff5ad2, 0.8);
      }
    },
    g_quake(g, r) {            // 땅 전체 충격 — 발판 위 · 공중이면 피한다
      this.castText(g.name, '#c9a8ff');
      const b = r.boss, w = b.x - b.displayWidth / 2;
      this.warnRect(w / 2, GROUND - 30, w, 60, 0x8a7aff, g.warnSec);
      this.time.delayedCall(g.warnSec * 1000, () => {
        if (!this.raid || this.raid.ended || b.dead) return;
        SND('slam'); this.cameras.main.shake(380, 0.014);
        for (let x = 40; x < w; x += 90) this.burst(x, GROUND - 6, 0x8a7aff, 3, 60);
        const p = this.player;
        if (this.onGround() && !this.onPlatform() && p.y > GROUND - 120) this.raidHit(g.dmgMult, b.x, g.debuff);
        else this.floatText(p.x, p.y - 80, '회피!', '#d8d0ff', 22);
      });
    },
    g_gaze(g, r) {             // 내가 있는 높이를 가로로 쓸어 버리는 광선 — 다른 층으로
      this.castText(g.name, '#ffe14d');
      const b = r.boss, y0 = this.player.y, x1 = b.x - b.displayWidth * 0.2;
      const eye = this.add.image(b.x, b.y - b.displayHeight * 0.38, 'fx_glow').setTint(0xffe14d).setScale(2.4).setDepth(8).setBlendMode(ADD());
      this.tweens.add({ targets: eye, alpha: 0.4, duration: 160, yoyo: true, repeat: Math.floor(g.warnSec * 1000 / 320), onComplete: () => eye.destroy() });
      this.warnRect(x1 / 2, y0, x1, g.band, 0xffe14d, g.warnSec);
      this.time.delayedCall(g.warnSec * 1000, () => {
        if (!this.raid || this.raid.ended || b.dead) return;
        const beam = this.add.rectangle(x1 / 2, y0, x1, g.band, 0xfff4b0, 0.85).setDepth(12).setBlendMode(ADD());
        this.tweens.add({ targets: beam, alpha: 0, scaleY: 0.1, duration: 320, onComplete: () => beam.destroy() });
        SND('bolt');
        if (Math.abs(this.player.y - y0) < g.band / 2 && this.player.x < x1) this.raidHit(g.dmgMult, b.x, g.debuff);
      });
    },
    g_meteor(g, r) {           // 붉은 표식 자리에 수정 덩어리 낙하 — 맞으면 석화
      this.castText(g.name, '#6ff0ff');
      const b = r.boss, px = this.player.x, xs = [px], right = b.x - b.displayWidth / 2;
      for (let i = 1; i < g.count; i++) xs.push(U.clamp(px + U.rand(-460, 460), 60, right));
      xs.forEach((x, i) => {
        const mark = this.add.ellipse(x, GROUND - 4, 100, 18, 0xff3355, 0.55).setDepth(2);
        this.tweens.add({ targets: mark, alpha: 0.9, duration: 200, yoyo: true, repeat: 2 });
        this.time.delayedCall(g.warnSec * 1000 + i * 80, () => {
          mark.destroy();
          if (!this.raid || this.raid.ended) return;
          const rock = this.add.image(x, this.cameras.main.scrollY - 20, this.textures.exists('fxg_shard') ? 'fxg_shard' : 'fx_dot').setTint(0x6ff0ff).setScale(1.6).setDepth(12);
          this.tweens.add({ targets: rock, y: GROUND - 30, duration: 240, ease: 'Quad.easeIn', onComplete: () => {
            this.burst(x, GROUND - 10, 0x6ff0ff, 12, 70); rock.destroy();
            if (Math.abs(this.player.x - x) < 54 && this.player.y > GROUND - 200) this.raidHit(g.dmgMult, x, g.debuff);
          } });
        });
      });
    },
    g_brandMark(g, r) {        // 6초 뒤 폭발하는 낙인 (폭발 순간 공중이면 절반)
      this.castText(g.name, '#ff4d6d');
      this.raidDebuff(g.debuff);
    },

    // ---------------------------------------------------------
    // 심연 맵 배경 장식 (maps.js deco: crystal / abyss / void)
    // ---------------------------------------------------------
    deco_crystal(g, W, rnd, col, lit) {      // 수정 동굴: 크고 작은 수정 기둥 + 빛 번짐
      for (let x = 0; x < W; x += rnd.between(120, 220)) {
        const h = rnd.between(90, 260);
        g.fillStyle(col, 1); g.fillTriangle(x, GROUND, x + 22, GROUND - h, x + 44, GROUND); g.fillTriangle(x + 30, GROUND, x + 48, GROUND - h * 0.55, x + 66, GROUND);
        g.fillStyle(lit, 0.3); g.fillTriangle(x + 16, GROUND - 6, x + 22, GROUND - h + 14, x + 28, GROUND - 6);
        g.fillStyle(lit, 0.08); g.fillCircle(x + 26, GROUND - h * 0.5, 60);
      }
    },
    deco_abyss(g, W, rnd, col, lit) {        // 균열: 갈라진 보랏빛 금 + 떠다니는 바위
      for (let x = 0; x < W; x += rnd.between(180, 300)) {
        let y = GROUND - rnd.between(320, 460), cx = x;
        g.lineStyle(4, lit, 0.35);
        for (let k = 0; k < 5; k++) { const nx = cx + rnd.between(-26, 26), ny = y + rnd.between(50, 80); g.lineBetween(cx, y, nx, ny); cx = nx; y = ny; }
        g.fillStyle(col, 1); g.fillEllipse(x + 120, GROUND - rnd.between(200, 340), rnd.between(60, 110), rnd.between(26, 40));
        g.fillStyle(lit, 0.08); g.fillCircle(x + 20, GROUND - 160, 70);
      }
    },
    deco_void(g, W, rnd, col, lit) {         // 공허의 왕좌: 부서진 기둥 + 금빛 깃발 + 빈 갑옷 실루엣
      for (let x = 0; x < W; x += rnd.between(200, 300)) {
        const h = rnd.between(200, 340);
        g.fillStyle(col, 1); g.fillRect(x, GROUND - h, 34, h); g.fillTriangle(x, GROUND - h, x + 34, GROUND - h, x + 20, GROUND - h - 30);
        g.fillStyle(lit, 0.5); g.fillRect(x + 50, GROUND - h + 20, 4, 90); g.fillTriangle(x + 54, GROUND - h + 20, x + 90, GROUND - h + 36, x + 54, GROUND - h + 52);
        g.fillStyle(col, 1); g.fillRoundedRect(x + 120, GROUND - 90, 30, 60, 6); g.fillRect(x + 124, GROUND - 30, 8, 30); g.fillRect(x + 138, GROUND - 30, 8, 30);
        g.fillStyle(0xb48cff, 0.6); g.fillRect(x + 128, GROUND - 80, 14, 3);
      }
    }
  });
})();
