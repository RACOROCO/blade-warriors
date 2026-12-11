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
  const curSkin = () => {
    const D = BW.data.dmgskins || {}, k = BW.state && BW.state.settings && BW.state.settings.dmgSkin;
    return skins()[k] ? k : (D.default || 'basic');
  };

  function glyphTex(scene, skin, kind, ch) {
    const key = `dg_${skin}_${kind}_${ch === ',' ? 'c' : ch}`;
    if (scene.textures.exists(key)) return key;
    const S = skins()[skin][kind], g = GLYPH[ch], c = S.cell, o = Math.max(2, Math.round(c * 0.7));
    const gw = g[0].length * c, gh = g.length * c, pad = o + (S.glow ? 6 : 1), sk = Math.ceil(gh * SKEW);
    const W = gw + pad * 2 + sk, H = gh + pad * 2;
    const t = scene.textures.createCanvas(key, W, H), x = t.getContext();
    x.setTransform(1, 0, -SKEW, 1, pad + sk, pad);
    const cells = (fn) => g.forEach((row, r) => [...row].forEach((v, q) => { if (v === '#') fn(q * c, r * c); }));
    // 1) 바깥 번짐 + 진한 테두리 (칸을 테두리 두께만큼 키워서 칠함)
    if (S.glow) { x.shadowColor = S.glow; x.shadowBlur = 8; }
    x.fillStyle = S.edge; cells((px, py) => x.fillRect(px - o, py - o, c + o * 2, c + o * 2));
    x.shadowBlur = 0;
    // 2) 본색: 위→아래 그라데이션
    const gr = x.createLinearGradient(0, 0, 0, gh); gr.addColorStop(0, S.fill[0]); gr.addColorStop(1, S.fill[1]);
    x.fillStyle = gr; cells((px, py) => x.fillRect(px, py, c, c));
    // 3) 윗부분 광택 (위 40%만 흰빛 살짝)
    x.fillStyle = 'rgba(255,255,255,.38)'; cells((px, py) => { if (py < gh * 0.4) x.fillRect(px, py, c, Math.max(1, c * 0.5)); });
    t.refresh();
    return key;
  }

  // 숫자 한 묶음(컨테이너) 만들기
  function make(scene, x, y, str, kind, skin) {
    skin = skin || curSkin();
    const S = skins()[skin][kind], c = S.cell, imgs = [];
    let cx = 0;
    for (const ch of str) {
      if (!GLYPH[ch]) continue;
      const key = glyphTex(scene, skin, kind, ch), w = GLYPH[ch][0].length * c;
      imgs.push(scene.add.image(cx + w / 2, 0, key).setOrigin(0.5));
      cx += w + c * 0.9;   // 글자 사이 간격
    }
    const total = cx - c * 0.9;
    imgs.forEach(im => { im.x -= total / 2; });
    return scene.add.container(x, y, imgs).setDepth(50);
  }

  Object.assign(BW.scenes.World.prototype, {
    // world.js dmgText 교체 (치명타 = 다홍빛 · 별 표시 없음)
    dmgText(x, y, n, crit, mine) {
      const kind = mine ? 'mine' : crit ? 'crit' : 'normal';
      const box = make(this, x + U.rand(-8, 8), y, U.fmt(n), kind);
      if (crit) {
        // 뒤에서 터지는 다홍 폭발빛 + 크게 튀어나왔다가 줄어듦 + 좌우 떨림
        if (this.textures.exists('fxg_spark')) {
          const b = this.add.image(box.x, y, 'fxg_spark').setTint(0xff4a1a).setBlendMode(Phaser.BlendModes.ADD).setDepth(49).setScale(0.5).setAngle(U.rand(0, 45));
          this.tweens.add({ targets: b, scale: 1.6, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => b.destroy() });
        }
        box.setScale(1.9);
        this.tweens.add({ targets: box, scale: 1.15, duration: 120, ease: 'Back.easeOut' });
        this.tweens.add({ targets: box, x: box.x + 3, duration: 40, yoyo: true, repeat: 2 });
        this.tweens.add({ targets: box, y: y - 64, alpha: 0, delay: 260, duration: 820, ease: 'Cubic.easeIn', onComplete: () => box.destroy() });
      } else {
        box.setScale(1.15);
        this.tweens.add({ targets: box, scale: 1, duration: 90 });
        this.tweens.add({ targets: box, y: y - 52, alpha: 0, delay: 120, duration: 760, ease: 'Cubic.easeIn', onComplete: () => box.destroy() });
      }
    }
  });

  // 설정 창 미리보기용 (캔버스 → 그림 주소)
  BW.dmgFont = {
    skins, curSkin,
    preview(skin) {
      const sc = BW.world; if (!sc || !sc.textures) return '';
      const out = [];
      ['normal', 'crit'].forEach(kind => ['1', '2', '3'].forEach(ch => { try { out.push(sc.textures.getBase64(glyphTex(sc, skin, kind, ch))); } catch (e) {} }));
      return out;
    }
  };
})();
