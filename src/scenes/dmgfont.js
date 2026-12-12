// =============================================================
// dmgfont.js — 직접 디자인한 데미지 숫자 (2026-12-11 운영자 지시)
//   ① 0~9 · 쉼표를 6×8 칸 도트로 직접 그린 글꼴 (아래 GLYPH) — 획을 2칸 두께로 굵게, 이 게임만의 모양
//   ② 스킨(data/dmgskins.js)마다 그라데이션 · 진한 테두리 · 번짐 · 윗부분 광택 · 살짝 기울임(속도감)으로 텍스처를 만든다
//   ③ world.js dmgText를 이 숫자로 교체 — 치명타는 다홍빛 + 크게 튀어나왔다 줄어들며 뒤에 폭발 빛
// =============================================================
(function () {
  const U = BW.util;
  const GLYPH = {
    '0': ['.####.', '##..##', '##..##', '##.###', '###.##', '##..##', '##..##', '.####.'],
    '1': ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '######'],
    '2': ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'],
    '3': ['.####.', '##..##', '....##', '..###.', '....##', '....##', '##..##', '.####.'],
    '4': ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.', '...##.'],
    '5': ['######', '##....', '#####.', '....##', '....##', '....##', '##..##', '.####.'],
    '6': ['.####.', '##....', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'],
    '7': ['######', '....##', '...##.', '...##.', '..##..', '..##..', '.##...', '.##...'],
    '8': ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '##..##', '.####.'],
    '9': ['.####.', '##..##', '##..##', '##..##', '.#####', '....##', '....##', '.####.'],
    ',': ['..', '..', '..', '..', '..', '##', '##', '#.']
  };
  const SKEW = 0.16;   // 오른쪽으로 기울임 (속도감)

  const skins = () => (BW.data.dmgskins || { list: {} }).list;
  // 스킨 찾기: 'LIB' = 해방 스킨 (data/dmgskins.js liberation)
  const skinDef = k => k === 'LIB' ? (BW.data.dmgskins || {}).liberation : skins()[k];
  const curSkin = () => {
    const D = BW.data.dmgskins || {}, k = BW.state && BW.state.settings && BW.state.settings.dmgSkin;
    return skins()[k] ? k : (D.default || 'basic');
  };

  function glyphTex(scene, skin, kind, ch) {
    const key = `dg_${skin}_${kind}_${ch === ',' ? 'c' : ch}`;
    if (scene.textures.exists(key)) return key;
    const S = skinDef(skin)[kind], g = GLYPH[ch], c = S.cell, o = Math.max(2, Math.round(c * 0.7)), o2 = S.edge2 ? Math.max(2, Math.round(c * 0.5)) : 0;
    const gw = g[0].length * c, gh = g.length * c, pad = o + o2 + (S.glow ? 6 : 1), sk = Math.ceil(gh * SKEW);
    const W = gw + pad * 2 + sk, H = gh + pad * 2;
    const t = scene.textures.createCanvas(key, W, H), x = t.getContext();
    x.setTransform(1, 0, -SKEW, 1, pad + sk, pad);
    const cells = (fn) => g.forEach((row, r) => [...row].forEach((v, q) => { if (v === '#') fn(q * c, r * c); }));
    // 1) 바깥 번짐 + 진한 테두리 (칸을 테두리 두께만큼 키워서 칠함)
    if (S.glow) { x.shadowColor = S.glow; x.shadowBlur = S.edge2 ? 12 : 8; }
    // (해방 스킨) 바깥 두 번째 테두리 — 밝은 금빛 띠를 한 번 더 둘러 '이중 테두리'
    if (o2) { x.fillStyle = S.edge2; cells((px, py) => x.fillRect(px - o - o2, py - o - o2, c + (o + o2) * 2, c + (o + o2) * 2)); x.shadowBlur = 0; }
    x.fillStyle = S.edge; cells((px, py) => x.fillRect(px - o, py - o, c + o * 2, c + o * 2));
    x.shadowBlur = 0;
    // 2) 본색: 위→아래 그라데이션 (색 3개면 가운데 색까지)
    const gr = x.createLinearGradient(0, 0, 0, gh); S.fill.forEach((col, i) => gr.addColorStop(i / (S.fill.length - 1), col));
    x.fillStyle = gr; cells((px, py) => x.fillRect(px, py, c, c));
    // 3) 윗부분 광택 (위 40%만 흰빛 살짝)
    x.fillStyle = 'rgba(255,255,255,.38)'; cells((px, py) => { if (py < gh * 0.4) x.fillRect(px, py, c, Math.max(1, c * 0.5)); });
    t.refresh();
    return key;
  }

  // 숫자 한 묶음(컨테이너) 만들기
  function make(scene, x, y, str, kind, skin) {
    skin = skin || curSkin();
    const S = skinDef(skin)[kind], c = S.cell, imgs = [];
    let cx = 0;
    for (const ch of str) {
      if (!GLYPH[ch]) continue;
      const key = glyphTex(scene, skin, kind, ch), w = GLYPH[ch][0].length * c;
      imgs.push(scene.add.image(cx + w / 2, 0, key).setOrigin(0.5));
      cx += w + c * 0.9;   // 글자 사이 간격
    }
    const total = cx - c * 0.9;
    // 2026-12-11 (DIR-016): 숫자 '아랫변'이 기준점에 오도록 → 머리 위에 띄우면 몬스터 몸을 가리지 않는다 (커질 때도 위로만 커짐)
    imgs.forEach(im => { im.x -= total / 2; im.y = -im.height / 2; });
    return scene.add.container(x, y, imgs).setDepth(50);
  }

  Object.assign(BW.scenes.World.prototype, {
    // world.js dmgText 교체 (치명타 = 다홍빛 · 별 표시 없음)
    dmgText(x, y, n, crit, mine) {
      const kind = mine ? 'mine' : crit ? 'crit' : 'normal', k = BW.dmgFont.size();
      // 해방 중 (DIR-020): 내가 준 피해는 해방 스킨 — 일반 · 치명타 모두 평소와 다른 특별한 모양
      const L = (BW.data.dmgskins || {}).liberation;
      if (!mine && L && BW.sys.fx && BW.sys.fx.libActive && BW.sys.fx.libActive()) return this.dmgTextLib(x, y, n, crit, k, L);
      const box = make(this, x + U.rand(-8, 8), y, U.fmt(n), kind);
      if (crit) {
        // 뒤에서 터지는 다홍 폭발빛 + 크게 튀어나왔다가 줄어듦 + 좌우 떨림
        if (this.textures.exists('fxg_spark')) {
          const b = this.add.image(box.x, y - 22 * k, 'fxg_spark').setTint(0xff4a1a).setBlendMode(Phaser.BlendModes.ADD).setDepth(49).setScale(0.5).setAngle(U.rand(0, 45));
          this.tweens.add({ targets: b, scale: 1.6, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => b.destroy() });
        }
        box.setScale(1.9 * k);
        this.tweens.add({ targets: box, scale: 1.15 * k, duration: 120, ease: 'Back.easeOut' });
        this.tweens.add({ targets: box, x: box.x + 3, duration: 40, yoyo: true, repeat: 2 });
        this.tweens.add({ targets: box, y: y - 64, alpha: 0, delay: 260, duration: 820, ease: 'Cubic.easeIn', onComplete: () => box.destroy() });
      } else {
        box.setScale(1.15 * k);
        this.tweens.add({ targets: box, scale: k, duration: 90 });
        this.tweens.add({ targets: box, y: y - 52, alpha: 0, delay: 120, duration: 760, ease: 'Cubic.easeIn', onComplete: () => box.destroy() });
      }
    }
  });

  Object.assign(BW.scenes.World.prototype, {
    // 해방 숫자: 일반 = 금빛 이중 테두리 + 금빛 반짝임 / 치명타 = 보랏빛 + 금·보라 2겹 폭발 + 고리 + 왕관 모양 반짝이
    dmgTextLib(x, y, n, crit, k, L) {
      const kind = crit ? 'crit' : 'normal', S = L[kind];
      const box = make(this, x + U.rand(-8, 8), y, U.fmt(n), kind, 'LIB');
      const tint = c => Phaser.Display.Color.HexStringToColor(c).color;
      if (crit) {
        (S.burst || []).forEach((col, i) => {
          if (!this.textures.exists('fxg_spark')) return;
          const b = this.add.image(box.x, y - 26 * k, 'fxg_spark').setTint(tint(col)).setBlendMode(Phaser.BlendModes.ADD).setDepth(49).setScale(0.4 + i * 0.2).setAngle(i * 22);
          this.tweens.add({ targets: b, scale: 2.2 - i * 0.4, angle: b.angle + 40, alpha: 0, duration: 340 + i * 80, ease: 'Cubic.easeOut', onComplete: () => b.destroy() });
        });
        if (this.textures.exists('fx_ring')) {
          const r = this.add.image(box.x, y - 26 * k, 'fx_ring').setTint(tint(S.edge2 || '#ffd34d')).setBlendMode(Phaser.BlendModes.ADD).setDepth(49).setScale(0.3);
          this.tweens.add({ targets: r, scale: 1.4, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => r.destroy() });
        }
        // 왕관 모양 반짝이 3개 (숫자 위로 튀어 오름)
        for (let i = -1; i <= 1; i++) {
          const p = this.add.star(box.x + i * 20 * k, y - 40 * k, 4, 2, 7 - Math.abs(i) * 2, tint(i ? '#ff9cf2' : '#ffd34d')).setDepth(51).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: p, y: p.y - 26 - (i ? 0 : 10), alpha: 0, angle: 90, duration: 620, ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
        }
        box.setScale((S.pop || 2.4) * k);
        this.tweens.add({ targets: box, scale: 1.25 * k, duration: 140, ease: 'Back.easeOut' });
        this.tweens.add({ targets: box, x: box.x + 4, duration: 36, yoyo: true, repeat: 3 });
        this.tweens.add({ targets: box, y: y - 72, alpha: 0, delay: 320, duration: 860, ease: 'Cubic.easeIn', onComplete: () => box.destroy() });
      } else {
        if (this.textures.exists('fxg_spark') && Math.random() < 0.5) {
          const b = this.add.image(box.x, y - 18 * k, 'fxg_spark').setTint(tint(S.glow || '#ffb020')).setBlendMode(Phaser.BlendModes.ADD).setDepth(49).setScale(0.3);
          this.tweens.add({ targets: b, scale: 0.9, alpha: 0, duration: 220, onComplete: () => b.destroy() });
        }
        box.setScale((S.pop || 1.35) * k);
        this.tweens.add({ targets: box, scale: 1.05 * k, duration: 110, ease: 'Back.easeOut' });
        this.tweens.add({ targets: box, y: y - 58, alpha: 0, delay: 160, duration: 780, ease: 'Cubic.easeIn', onComplete: () => box.destroy() });
      }
    }
  });

  // 설정 창 미리보기용 (캔버스 → 그림 주소)
  BW.dmgFont = {
    skins, curSkin,
    // 숫자 크기 배율 (설정 80~120%)
    size() { const st = BW.state, Z = BW.data.dmgskins.size; const v = st && st.settings && st.settings.dmgScale; return v ? U.clamp(v, Z.min, Z.max) : Z.default; },
    preview(skin) {
      const sc = BW.world; if (!sc || !sc.textures) return '';
      const out = [];
      ['normal', 'crit'].forEach(kind => ['1', '2', '3'].forEach(ch => { try { out.push(sc.textures.getBase64(glyphTex(sc, skin, kind, ch))); } catch (e) {} }));
      return out;
    }
  };
})();
