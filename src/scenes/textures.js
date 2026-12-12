// =============================================================
// textures.js — 그림 파일 없이 도형으로 캐릭터·몬스터·아이템 그림을 만든다
// 왜? 규칙 4번 "그래픽은 플레이스홀더로 기능부터". v0.5에서 무료 에셋 스프라이트로 바꿀 때
//     이 파일의 키 이름(player_warrior, mob_slime_green ...)만 같은 이름의 그림으로 교체하면 된다.
// 모든 그림은 '오른쪽'을 바라보게 그린다 (왼쪽은 setFlipX로 뒤집기)
// =============================================================
(function () {
  const hex = c => BW.util.hex(c);
  // 색을 밝게/어둡게 (amt: -1 ~ 1)
  function shade(color, amt) {
    const c = typeof color === 'number' ? color : hex(color);
    let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return (r << 16) | (g << 8) | b;
  }

  // px: 픽셀 크기 (0/생략 = 매끈한 도형 그대로, 2~3 = 도트 그림으로 변환)
  function make(scene, key, w, h, draw, px) {
    if (scene.textures.exists(key)) return;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    draw(g, w, h);
    g.generateTexture(key, w, h);
    g.destroy();
    if (px > 1) pixelate(scene, key, px);
  }

  // ---------- 도트(픽셀아트) 변환 — DIR-009 ----------
  // 왜? 매끈한 벡터 도형은 '임시 그림(플레이스홀더)'처럼 보인다. 같은 그림을 S×S 칸으로 뭉쳐
  //     ① 색을 칸마다 하나로 ② 반투명 가장자리는 잘라내고 ③ 1칸 두께의 진한 테두리를 둘러
  //     레트로 도트 게임 느낌으로 바꾼다. 그림 크기는 그대로라 충돌 판정·위치 코드는 바뀌지 않는다.
  function pixelate(scene, key, S) {
    const PX = BW.data.graphics || {};
    if (PX.pixelArt === false) return;
    const tex = scene.textures.get(key), cv = tex && tex.getSourceImage();
    if (!cv || !cv.getContext) return;
    const W = cv.width, H = cv.height, ctx = cv.getContext('2d');
    const src = ctx.getImageData(0, 0, W, H).data;
    const cw = Math.ceil(W / S), ch = Math.ceil(H / S), n = cw * ch;
    const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), A = new Float32Array(n), M = new Float32Array(n);
    const step = PX.colorStep || 12, cut = PX.alphaCut || 0.45;
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      let r = 0, gg = 0, b = 0, a = 0, mx = 0, cnt = 0;
      for (let y = cy * S; y < Math.min(H, cy * S + S); y++) for (let x = cx * S; x < Math.min(W, cx * S + S); x++) {
        const i = (y * W + x) * 4, al = src[i + 3] / 255;
        r += src[i] * al; gg += src[i + 1] * al; b += src[i + 2] * al; a += al; cnt++; if (al > mx) mx = al;
      }
      const k = cy * cw + cx, av = a / cnt;
      if (a > 0) { R[k] = r / a; G[k] = gg / a; B[k] = b / a; }
      // 꽉 찬 칸 → 불투명 / 원래 반투명한 영역(그림자·빛) → 반투명 유지 / 가장자리 찌꺼기 → 지움
      A[k] = av >= cut ? 1 : (mx < 0.75 && av > 0.12 ? Math.round(av * 4) / 4 : 0);
      M[k] = A[k] >= 1 ? 1 : 0;
    }
    const q = v => Math.max(0, Math.min(255, Math.round(v / step) * step));
    const out = ctx.createImageData(W, H), d = out.data;
    const put = (cx, cy, r, gg, b, a) => {
      for (let y = cy * S; y < Math.min(H, cy * S + S); y++) for (let x = cx * S; x < Math.min(W, cx * S + S); x++) {
        const i = (y * W + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a;
      }
    };
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      const k = cy * cw + cx;
      if (A[k] > 0) { put(cx, cy, q(R[k]), q(G[k]), q(B[k]), Math.round(A[k] * 255)); continue; }
      if (PX.outline === false) continue;
      // 빈 칸인데 상하좌우에 그림이 있으면 → 그 이웃 색을 아주 어둡게 해서 테두리로
      let nb = -1;
      if (cx > 0 && M[k - 1]) nb = k - 1; else if (cx < cw - 1 && M[k + 1]) nb = k + 1;
      else if (cy > 0 && M[k - cw]) nb = k - cw; else if (cy < ch - 1 && M[k + cw]) nb = k + cw;
      if (nb >= 0) put(cx, cy, Math.round(R[nb] * 0.22 + 6), Math.round(G[nb] * 0.22 + 6), Math.round(B[nb] * 0.22 + 12), 255);
    }
    ctx.putImageData(out, 0, 0);
    if (tex.refresh) tex.refresh();
    if (tex.setFilter && Phaser.Textures && Phaser.Textures.FilterMode) tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // ---------- 사람 모양 (플레이어 · NPC) ----------
  function humanoid(g, color, opt) {
    opt = opt || {};
    const c = hex(color), dark = shade(c, -0.55), light = shade(c, 0.35);
    // 그림자 같은 외곽
    g.fillStyle(0x000000, 0.25); g.fillEllipse(24, 70, 30, 6);
    // 다리
    g.fillStyle(dark, 1); g.fillRoundedRect(15, 52, 8, 16, 3); g.fillRoundedRect(26, 52, 8, 16, 3);
    // 망토/로브
    if (opt.robe) { g.fillStyle(shade(c, -0.3), 1); g.fillTriangle(8, 66, 40, 66, 24, 26); }
    // 몸통
    g.fillStyle(c, 1); g.fillRoundedRect(12, 26, 24, 30, 7);
    g.fillStyle(light, 1); g.fillRoundedRect(15, 29, 7, 20, 3);
    // 벨트
    g.fillStyle(dark, 1); g.fillRect(12, 46, 24, 4);
    // 머리
    g.fillStyle(0xffe2c8, 1); g.fillCircle(24, 16, 12);
    // 머리카락/모자
    g.fillStyle(opt.hair || dark, 1); g.fillEllipse(22, 8, 26, 12);
    if (opt.hat === 'wide') { g.fillStyle(shade(c, -0.2), 1); g.fillEllipse(24, 6, 40, 9); g.fillRoundedRect(14, -2, 20, 10, 4); }
    if (opt.hat === 'band') { g.fillStyle(0xffffff, 0.9); g.fillRect(12, 10, 24, 3); }
    if (opt.hat === 'hood') { g.fillStyle(shade(c, -0.25), 1); g.fillTriangle(10, 18, 38, 18, 24, -2); }
    // 눈 (오른쪽을 본다)
    g.fillStyle(0x1a1a2e, 1); g.fillRect(28, 14, 4, 5);
    // 팔
    g.fillStyle(shade(c, -0.15), 1); g.fillRoundedRect(31, 30, 8, 18, 4);
  }

  // ---------- 몬스터 모양 ----------
  const MOB = {
    slime(g, w, h, c, m) {
      const top = m.boss ? 22 : 0, bh = h - top;
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 6);
      g.fillStyle(shade(c, -0.25), 1); g.fillEllipse(w / 2, top + bh * 0.62, w, bh * 0.78);
      g.fillStyle(c, 1); g.fillEllipse(w / 2, top + bh * 0.56, w * 0.94, bh * 0.74);
      g.fillStyle(0xffffff, 0.45); g.fillEllipse(w * 0.32, top + bh * 0.36, w * 0.22, bh * 0.16);
      g.fillStyle(0x10141f, 1); g.fillCircle(w * 0.62, top + bh * 0.5, Math.max(2.5, w * 0.05)); g.fillCircle(w * 0.8, top + bh * 0.5, Math.max(2.5, w * 0.05));
      if (m.boss) { // 왕관
        g.fillStyle(0xffd34d, 1);
        g.fillRect(w * 0.3, top - 4, w * 0.4, 10);
        g.fillTriangle(w * 0.3, top - 4, w * 0.37, top - 4, w * 0.33, 0);
        g.fillTriangle(w * 0.46, top - 4, w * 0.54, top - 4, w * 0.5, -2);
        g.fillTriangle(w * 0.63, top - 4, w * 0.7, top - 4, w * 0.67, 0);
        g.fillStyle(0xff4d6d, 1); g.fillCircle(w * 0.5, top + 1, 3);
      }
    },
    snail(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 6);
      g.fillStyle(0xd9c7a8, 1); g.fillEllipse(w * 0.5, h * 0.82, w * 0.95, h * 0.32);
      g.fillStyle(c, 1); g.fillCircle(w * 0.42, h * 0.5, h * 0.4);
      g.lineStyle(3, shade(c, -0.4), 1); g.strokeCircle(w * 0.42, h * 0.5, h * 0.25); g.strokeCircle(w * 0.42, h * 0.5, h * 0.11);
      g.fillStyle(0xd9c7a8, 1); g.fillRect(w * 0.8, h * 0.3, 3, h * 0.45); g.fillCircle(w * 0.82, h * 0.3, 4);
      g.fillStyle(0x10141f, 1); g.fillCircle(w * 0.83, h * 0.3, 2);
    },
    mush(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.8, 6);
      g.fillStyle(0xe8dcc0, 1); g.fillRoundedRect(w * 0.26, h * 0.42, w * 0.48, h * 0.56, 8);
      g.fillStyle(c, 1); g.fillEllipse(w / 2, h * 0.36, w, h * 0.62);
      g.fillStyle(shade(c, -0.3), 1); g.fillRect(0, h * 0.4, w, h * 0.08);
      g.fillStyle(0xffffff, 0.7); g.fillCircle(w * 0.3, h * 0.24, 4); g.fillCircle(w * 0.62, h * 0.16, 3); g.fillCircle(w * 0.78, h * 0.3, 3);
      g.fillStyle(0x10141f, 1); g.fillCircle(w * 0.56, h * 0.66, 2.5); g.fillCircle(w * 0.68, h * 0.66, 2.5);
    },
    vine(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 6);
      for (let i = 0; i < 5; i++) {
        const y = h - 10 - i * (h - 18) / 4, x = w / 2 + (i % 2 ? 5 : -5);
        g.fillStyle(i % 2 ? c : shade(c, -0.2), 1); g.fillCircle(x, y, w * 0.32);
        g.fillStyle(0xe6ffcc, 1); g.fillTriangle(x + w * 0.28, y - 3, x + w * 0.28, y + 3, x + w * 0.48, y);
        g.fillTriangle(x - w * 0.28, y - 3, x - w * 0.28, y + 3, x - w * 0.48, y);
      }
      g.fillStyle(0xff5d5d, 1); g.fillCircle(w * 0.6, 14, 3); g.fillCircle(w * 0.74, 14, 3);
    },
    wolf(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 6);
      g.fillStyle(shade(c, -0.3), 1); g.fillRect(w * 0.2, h * 0.6, 6, h * 0.38); g.fillRect(w * 0.65, h * 0.6, 6, h * 0.38);
      g.fillStyle(c, 1); g.fillEllipse(w * 0.45, h * 0.55, w * 0.7, h * 0.55);
      g.fillTriangle(0, h * 0.3, w * 0.16, h * 0.5, w * 0.12, h * 0.62); // 꼬리
      g.fillCircle(w * 0.8, h * 0.38, h * 0.26);
      g.fillTriangle(w * 0.7, h * 0.2, w * 0.78, h * 0.2, w * 0.72, 0); g.fillTriangle(w * 0.82, h * 0.2, w * 0.9, h * 0.2, w * 0.86, 0);
      g.fillStyle(shade(c, 0.4), 1); g.fillEllipse(w * 0.94, h * 0.46, w * 0.14, h * 0.18);
      g.fillStyle(0xffd34d, 1); g.fillCircle(w * 0.86, h * 0.34, 3);
    },
    treant(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 8);
      g.fillStyle(c, 1); g.fillRoundedRect(w * 0.3, h * 0.35, w * 0.4, h * 0.63, 10);
      g.fillRect(w * 0.12, h * 0.5, w * 0.2, 10); g.fillRect(w * 0.68, h * 0.46, w * 0.22, 10);
      g.fillStyle(0x3f7a34, 1); g.fillCircle(w * 0.32, h * 0.25, w * 0.26); g.fillCircle(w * 0.66, h * 0.22, w * 0.28); g.fillCircle(w * 0.5, h * 0.12, w * 0.24);
      g.fillStyle(0x5aa848, 1); g.fillCircle(w * 0.42, h * 0.16, w * 0.12);
      g.fillStyle(0xfff27a, 1); g.fillCircle(w * 0.46, h * 0.5, 5); g.fillCircle(w * 0.6, h * 0.5, 5);
      g.fillStyle(shade(c, -0.5), 1); g.fillRect(w * 0.44, h * 0.62, w * 0.18, 6);
    },
    bat(g, w, h, c) {
      g.fillStyle(shade(c, -0.25), 1);
      g.fillTriangle(w * 0.5, h * 0.4, 0, h * 0.15, w * 0.12, h * 0.9);
      g.fillTriangle(w * 0.5, h * 0.4, w, h * 0.15, w * 0.88, h * 0.9);
      g.fillStyle(c, 1); g.fillCircle(w * 0.5, h * 0.52, h * 0.38);
      g.fillTriangle(w * 0.38, h * 0.25, w * 0.46, h * 0.25, w * 0.4, 0); g.fillTriangle(w * 0.54, h * 0.25, w * 0.62, h * 0.25, w * 0.6, 0);
      g.fillStyle(0xff4d6d, 1); g.fillCircle(w * 0.58, h * 0.48, 2.5); g.fillCircle(w * 0.68, h * 0.48, 2.5);
    },
    golem(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 8);
      g.fillStyle(shade(c, -0.3), 1); g.fillRect(w * 0.22, h * 0.72, w * 0.2, h * 0.28); g.fillRect(w * 0.58, h * 0.72, w * 0.2, h * 0.28);
      g.fillStyle(c, 1); g.fillRoundedRect(w * 0.15, h * 0.3, w * 0.7, h * 0.46, 6);
      g.fillStyle(shade(c, -0.15), 1); g.fillRect(0, h * 0.34, w * 0.16, h * 0.42); g.fillRect(w * 0.84, h * 0.34, w * 0.16, h * 0.42);
      g.fillStyle(shade(c, 0.15), 1); g.fillRoundedRect(w * 0.3, h * 0.04, w * 0.42, h * 0.28, 5);
      g.fillStyle(0x6df2ff, 1); g.fillRect(w * 0.52, h * 0.14, w * 0.14, 5);
      g.fillStyle(shade(c, -0.45), 1); g.fillCircle(w * 0.38, h * 0.5, 4); g.fillCircle(w * 0.62, h * 0.58, 3);
    },
    skel(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.8, 6);
      g.fillStyle(c, 1);
      g.fillRect(w * 0.34, h * 0.7, 5, h * 0.3); g.fillRect(w * 0.56, h * 0.7, 5, h * 0.3);
      g.fillRect(w * 0.47, h * 0.3, 5, h * 0.42);
      for (let i = 0; i < 3; i++) g.fillRect(w * 0.28, h * 0.36 + i * 8, w * 0.44, 3);
      g.fillCircle(w * 0.52, h * 0.17, h * 0.16);
      g.fillStyle(0x10141f, 1); g.fillCircle(w * 0.56, h * 0.15, 3); g.fillCircle(w * 0.68, h * 0.15, 3);
      g.lineStyle(3, 0x8a6a4a, 1); g.lineBetween(w * 0.8, h * 0.25, w * 0.86, h * 0.75); // 곡괭이 자루
      g.fillStyle(0x9aa0b4, 1); g.fillTriangle(w * 0.62, h * 0.24, w, h * 0.2, w * 0.82, h * 0.3);
    },
    mole(g, w, h, c) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 8);
      g.fillStyle(c, 1); g.fillEllipse(w * 0.46, h * 0.56, w * 0.86, h * 0.84);
      g.fillStyle(0x9aa0b4, 1); // 철갑
      g.fillRect(w * 0.18, h * 0.3, w * 0.5, 7); g.fillRect(w * 0.12, h * 0.46, w * 0.56, 7); g.fillRect(w * 0.14, h * 0.62, w * 0.5, 7);
      g.fillStyle(0xffb0c0, 1); g.fillCircle(w * 0.9, h * 0.5, h * 0.1);
      g.fillStyle(0xfff4dc, 1); // 발톱
      g.fillTriangle(w * 0.7, h * 0.78, w * 0.98, h * 0.82, w * 0.72, h * 0.92);
      g.fillTriangle(w * 0.66, h * 0.86, w * 0.92, h * 0.96, w * 0.66, h * 0.98);
      g.fillStyle(0x10141f, 1); g.fillCircle(w * 0.76, h * 0.38, 3); g.fillCircle(w * 0.84, h * 0.38, 3);
    },
    // ---- 2026-12-08 보스 원정 (DIR-005) ----
    dragon(g, w, h, c) {                    // 서리용: 몸통 + 날개 + 긴 목 + 뿔 + 얼음 가시
      const dk = shade(c, -0.45), lt = shade(c, 0.4);
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 3, w * 0.85, 10);
      g.fillStyle(dk, 1); g.fillTriangle(w * 0.3, h * 0.45, w * 0.05, h * 0.02, w * 0.58, h * 0.36);          // 뒷날개
      g.fillStyle(shade(c, -0.2), 1); g.fillTriangle(w * 0.36, h * 0.48, w * 0.2, h * 0.0, w * 0.66, h * 0.4); // 앞날개
      g.fillStyle(c, 1); g.fillEllipse(w * 0.42, h * 0.64, w * 0.62, h * 0.46);                               // 몸통
      g.fillTriangle(w * 0.12, h * 0.62, 0, h * 0.86, w * 0.26, h * 0.74);                                    // 꼬리
      g.fillStyle(dk, 1); g.fillRect(w * 0.24, h * 0.8, w * 0.1, h * 0.2); g.fillRect(w * 0.5, h * 0.8, w * 0.1, h * 0.2); // 다리
      g.fillStyle(c, 1); g.fillTriangle(w * 0.58, h * 0.58, w * 0.72, h * 0.22, w * 0.78, h * 0.5);          // 목
      g.fillRoundedRect(w * 0.66, h * 0.14, w * 0.3, h * 0.18, 8);                                           // 머리
      g.fillStyle(lt, 1); g.fillTriangle(w * 0.7, h * 0.16, w * 0.64, 0, w * 0.76, h * 0.14);               // 뿔
      g.fillStyle(0xffffff, 1); g.fillCircle(w * 0.86, h * 0.2, 4); g.fillStyle(0x0a3a6a, 1); g.fillCircle(w * 0.87, h * 0.2, 2);
      g.fillStyle(lt, 0.9); for (let i = 0; i < 5; i++) g.fillTriangle(w * (0.2 + i * 0.08), h * 0.44, w * (0.24 + i * 0.08), h * 0.32, w * (0.28 + i * 0.08), h * 0.44); // 등 얼음 가시
      g.fillStyle(lt, 0.35); g.fillEllipse(w * 0.44, h * 0.7, w * 0.36, h * 0.16);
    },
    witch(g, w, h, c) {                     // 역병의 마녀: 넓은 모자 + 너덜너덜한 로브 + 해골 지팡이
      const dk = shade(c, -0.6), robe = 0x3a2a4a;
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 3, w * 0.8, 8);
      g.fillStyle(robe, 1); g.fillTriangle(w * 0.1, h, w * 0.9, h, w * 0.5, h * 0.3);
      for (let i = 0; i < 5; i++) g.fillTriangle(w * (0.1 + i * 0.16), h, w * (0.18 + i * 0.16), h * 0.9, w * (0.26 + i * 0.16), h);
      g.fillStyle(c, 0.5); g.fillRect(w * 0.3, h * 0.6, w * 0.4, 4); g.fillRect(w * 0.26, h * 0.75, w * 0.48, 4);
      g.fillStyle(0xb8d8a0, 1); g.fillCircle(w * 0.5, h * 0.28, w * 0.13);                                  // 얼굴
      g.fillStyle(c, 1); g.fillCircle(w * 0.56, h * 0.27, 3); g.fillCircle(w * 0.46, h * 0.27, 3);          // 눈
      g.fillStyle(robe, 1); g.fillEllipse(w * 0.5, h * 0.2, w * 0.9, h * 0.05); g.fillTriangle(w * 0.3, h * 0.2, w * 0.7, h * 0.2, w * 0.62, 0); // 모자
      g.fillStyle(c, 0.9); g.fillRect(w * 0.32, h * 0.17, w * 0.36, 4);
      g.lineStyle(4, 0x6a4a2a, 1); g.lineBetween(w * 0.88, h * 0.98, w * 0.88, h * 0.22);                     // 지팡이
      g.fillStyle(0xe8e0d0, 1); g.fillCircle(w * 0.88, h * 0.2, 9); g.fillStyle(dk, 1); g.fillCircle(w * 0.86, h * 0.19, 2); g.fillCircle(w * 0.91, h * 0.19, 2);
      g.fillStyle(c, 0.35); g.fillCircle(w * 0.88, h * 0.2, 16);
    },
    // ---- 2026-12-12 심연 세계 (DIR-017) — 기존 '동물·사람' 모양과 확 다르게: 수정·벌레·눈·정령·빈 갑옷 ----
    crystal(g, w, h, c, m) {                // 수정 파수꾼/수호자: 떠 있는 결정 다발 + 빛나는 핵
      const dk = shade(c, -0.45), lt = shade(c, 0.5);
      g.fillStyle(c, 0.18); g.fillEllipse(w / 2, h * 0.55, w, h * 0.9);
      g.fillStyle(dk, 1); g.fillTriangle(w * 0.08, h * 0.62, w * 0.3, h * 0.2, w * 0.4, h * 0.8);
      g.fillTriangle(w * 0.92, h * 0.62, w * 0.7, h * 0.2, w * 0.6, h * 0.8);
      g.fillStyle(c, 1); g.fillTriangle(w * 0.5, 0, w * 0.78, h * 0.5, w * 0.22, h * 0.5);
      g.fillTriangle(w * 0.22, h * 0.5, w * 0.78, h * 0.5, w * 0.5, h * 0.98);
      g.fillStyle(lt, 1); g.fillTriangle(w * 0.5, h * 0.04, w * 0.6, h * 0.5, w * 0.4, h * 0.5);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(w * 0.5, h * 0.5, Math.max(4, w * 0.1));
      g.fillStyle(m.special ? 0xffe14d : 0x1a2a4a, 1); g.fillCircle(w * 0.5, h * 0.5, Math.max(2, w * 0.05));
      if (m.special) { g.lineStyle(3, 0xffffff, 0.8); g.strokeEllipse(w / 2, h * 0.55, w * 0.98, h * 0.4); }
    },
    spider(g, w, h, c) {                    // 균열 거미: 넓게 벌린 다리 8개 + 붉은 눈 무리
      const dk = shade(c, -0.55);
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.9, 6);
      g.lineStyle(4, dk, 1);
      for (let i = 0; i < 4; i++) {
        const y0 = h * (0.45 + i * 0.06), xs = w * (0.08 + i * 0.05);
        g.lineBetween(w * 0.42, y0, xs, h * 0.2 + i * 4); g.lineBetween(xs, h * 0.2 + i * 4, xs - 4, h - 2);
        g.lineBetween(w * 0.58, y0, w - xs, h * 0.2 + i * 4); g.lineBetween(w - xs, h * 0.2 + i * 4, w - xs + 4, h - 2);
      }
      g.fillStyle(dk, 1); g.fillEllipse(w * 0.36, h * 0.52, w * 0.4, h * 0.6);
      g.fillStyle(c, 1); g.fillEllipse(w * 0.64, h * 0.52, w * 0.3, h * 0.46);
      g.fillStyle(shade(c, 0.4), 1); g.fillRect(w * 0.26, h * 0.4, w * 0.2, 3); g.fillRect(w * 0.3, h * 0.56, w * 0.12, 3);
      g.fillStyle(0xff3a5a, 1); [[0.7, 0.42], [0.78, 0.44], [0.74, 0.52], [0.82, 0.54]].forEach(p => g.fillCircle(w * p[0], h * p[1], 2.5));
    },
    worm(g, w, h, c) {                      // 굴착 벌레/심연 웜: 마디 몸통 + 둥근 이빨 입
      const dk = shade(c, -0.45), lt = shade(c, 0.35), n = 5;
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.95, 6);
      for (let i = 0; i < n; i++) {
        const x = w * (0.1 + i * 0.16), r = h * (0.26 + i * 0.03), y = h - r - 2 - Math.sin(i * 1.3) * h * 0.08;
        g.fillStyle(dk, 1); g.fillCircle(x, y, r + 2); g.fillStyle(i % 2 ? c : lt, 1); g.fillCircle(x, y, r);
      }
      const hx = w * 0.86, hy = h * 0.42, hr = h * 0.4;
      g.fillStyle(dk, 1); g.fillCircle(hx, hy, hr + 2); g.fillStyle(c, 1); g.fillCircle(hx, hy, hr);
      g.fillStyle(0x2a0a1a, 1); g.fillCircle(hx + hr * 0.3, hy, hr * 0.55);
      g.fillStyle(0xfff4dc, 1); for (let a = 0; a < 6; a++) { const t = a / 6 * Math.PI * 2; g.fillCircle(hx + hr * 0.3 + Math.cos(t) * hr * 0.42, hy + Math.sin(t) * hr * 0.42, 2.2); }
    },
    ooze(g, w, h, c) {                      // 분열 점액: 흘러내리는 형태 + 속에 비치는 핵 여러 개
      const dk = shade(c, -0.35);
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 2, w * 0.95, 6);
      g.fillStyle(dk, 1); g.fillEllipse(w / 2, h * 0.72, w, h * 0.56);
      g.fillStyle(c, 0.92); g.fillEllipse(w / 2, h * 0.58, w * 0.86, h * 0.8); g.fillEllipse(w * 0.3, h * 0.8, w * 0.4, h * 0.36); g.fillEllipse(w * 0.72, h * 0.82, w * 0.38, h * 0.32);
      g.fillStyle(0xffffff, 0.5); g.fillEllipse(w * 0.36, h * 0.34, w * 0.2, h * 0.12);
      g.fillStyle(0xffe14d, 0.9); g.fillCircle(w * 0.44, h * 0.6, Math.max(2, w * 0.06)); g.fillCircle(w * 0.6, h * 0.66, Math.max(2, w * 0.05)); g.fillCircle(w * 0.52, h * 0.48, Math.max(2, w * 0.04));
    },
    eye(g, w, h, c) {                       // 공허의 눈: 떠다니는 거대 눈알 + 촉수
      const dk = shade(c, -0.55);
      g.lineStyle(4, dk, 1); for (let i = 0; i < 5; i++) { const x = w * (0.25 + i * 0.12); g.lineBetween(x, h * 0.7, x + (i - 2) * 4, h - 2); }
      g.fillStyle(dk, 1); g.fillCircle(w / 2, h * 0.44, w * 0.44);
      g.fillStyle(0xf4eaff, 1); g.fillCircle(w / 2, h * 0.44, w * 0.38);
      g.fillStyle(c, 1); g.fillCircle(w * 0.56, h * 0.44, w * 0.2);
      g.fillStyle(0x0a0a14, 1); g.fillEllipse(w * 0.58, h * 0.44, w * 0.08, w * 0.26);
      g.fillStyle(0xffffff, 0.9); g.fillCircle(w * 0.48, h * 0.34, w * 0.05);
      g.lineStyle(2, 0xff4d6d, 0.7); g.lineBetween(w * 0.2, h * 0.36, w * 0.34, h * 0.42); g.lineBetween(w * 0.22, h * 0.54, w * 0.36, h * 0.5);
    },
    wisp(g, w, h, c) {                      // 공허 위습: 불꽃 꼬리 + 빈 눈구멍
      const lt = shade(c, 0.5);
      g.fillStyle(c, 0.25); g.fillCircle(w / 2, h * 0.4, w * 0.5);
      g.fillStyle(c, 1); g.fillCircle(w / 2, h * 0.4, w * 0.36); g.fillTriangle(w * 0.16, h * 0.42, w * 0.84, h * 0.42, w * 0.5, h);
      g.fillTriangle(w * 0.2, h * 0.4, w * 0.36, h * 0.4, w * 0.18, h * 0.84); g.fillTriangle(w * 0.64, h * 0.4, w * 0.8, h * 0.4, w * 0.84, h * 0.86);
      g.fillStyle(lt, 1); g.fillCircle(w / 2, h * 0.42, w * 0.22); g.fillTriangle(w * 0.32, h * 0.46, w * 0.68, h * 0.46, w * 0.5, h * 0.8);
      g.fillStyle(0x0a0a1a, 1); g.fillEllipse(w * 0.4, h * 0.36, w * 0.12, h * 0.1); g.fillEllipse(w * 0.6, h * 0.36, w * 0.12, h * 0.1);
    },
    vknight(g, w, h, c, m) {                // 공허 기사: 속이 빈 갑옷 + 보랏빛 눈 + 대형 창
      const dk = shade(c, -0.4), lt = shade(c, 0.45), glow = m.boss ? 0xff4dd2 : 0xb48cff;
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 3, w * 0.8, 8);
      g.lineStyle(Math.max(4, w * 0.06), 0x9aa4c0, 1); g.lineBetween(w * 0.86, h, w * 0.86, h * 0.04);
      g.fillStyle(0xd8e0ff, 1); g.fillTriangle(w * 0.86, 0, w * 0.94, h * 0.12, w * 0.78, h * 0.12);
      g.fillStyle(dk, 1); g.fillRect(w * 0.28, h * 0.66, w * 0.14, h * 0.34); g.fillRect(w * 0.52, h * 0.66, w * 0.14, h * 0.34);
      g.fillStyle(c, 1); g.fillRoundedRect(w * 0.2, h * 0.28, w * 0.54, h * 0.42, 6);
      g.fillStyle(lt, 1); g.fillRect(w * 0.12, h * 0.26, w * 0.2, h * 0.1); g.fillRect(w * 0.62, h * 0.26, w * 0.2, h * 0.1);
      g.fillStyle(0x0a0614, 1); g.fillRect(w * 0.36, h * 0.38, w * 0.22, h * 0.2);           // 빈 가슴
      g.fillStyle(glow, 0.7); g.fillCircle(w * 0.47, h * 0.48, w * 0.06);
      g.fillStyle(c, 1); g.fillRoundedRect(w * 0.3, h * 0.06, w * 0.34, h * 0.22, 6);
      g.fillStyle(0x0a0614, 1); g.fillRect(w * 0.34, h * 0.14, w * 0.26, h * 0.05);
      g.fillStyle(glow, 1); g.fillRect(w * 0.38, h * 0.15, w * 0.06, h * 0.03); g.fillRect(w * 0.5, h * 0.15, w * 0.06, h * 0.03);
      g.fillStyle(lt, 1); g.fillTriangle(w * 0.46, 0, w * 0.52, h * 0.08, w * 0.4, h * 0.08);
      if (m.boss) { g.fillStyle(0xffd34d, 1); for (let i = 0; i < 3; i++) g.fillTriangle(w * (0.32 + i * 0.11), h * 0.06, w * (0.38 + i * 0.11), h * 0.06, w * (0.35 + i * 0.11), 0); }
    },
    titan(g, w, h, c) {                     // 시련 보스 '심연의 거신': 화면 1/3 크기 · 균열 몸통 + 수정 어깨 + 세 개의 눈
      const dk = shade(c, -0.5), lt = shade(c, 0.4), cr = 0x6ff0ff, mg = 0xff5ad2;
      g.fillStyle(0x000000, 0.3); g.fillEllipse(w / 2, h - 4, w * 0.9, 18);
      g.fillStyle(dk, 1); g.fillRoundedRect(w * 0.26, h * 0.7, w * 0.16, h * 0.3, 12); g.fillRoundedRect(w * 0.58, h * 0.7, w * 0.16, h * 0.3, 12);      // 다리
      g.fillStyle(dk, 1); g.fillRoundedRect(w * 0.02, h * 0.3, w * 0.16, h * 0.56, 20); g.fillRoundedRect(w * 0.82, h * 0.3, w * 0.16, h * 0.56, 20);   // 팔
      g.fillStyle(c, 1); g.fillEllipse(w * 0.1, h * 0.86, w * 0.2, h * 0.16); g.fillEllipse(w * 0.9, h * 0.86, w * 0.2, h * 0.16);                      // 주먹
      g.fillStyle(c, 1); g.fillRoundedRect(w * 0.16, h * 0.22, w * 0.68, h * 0.56, 40);                                                                 // 몸통
      g.fillStyle(lt, 0.5); g.fillRoundedRect(w * 0.22, h * 0.26, w * 0.56, h * 0.08, 16);
      g.lineStyle(6, mg, 0.9); g.lineBetween(w * 0.5, h * 0.3, w * 0.44, h * 0.46); g.lineBetween(w * 0.44, h * 0.46, w * 0.54, h * 0.58); g.lineBetween(w * 0.54, h * 0.58, w * 0.48, h * 0.76);  // 균열
      g.fillStyle(mg, 0.85); g.fillCircle(w * 0.5, h * 0.52, w * 0.05); g.fillStyle(0xffffff, 0.9); g.fillCircle(w * 0.5, h * 0.52, w * 0.02);         // 심장
      g.fillStyle(cr, 1);                                                                                                                                // 수정 어깨
      for (let i = 0; i < 4; i++) {
        g.fillTriangle(w * (0.14 + i * 0.04), h * 0.3, w * (0.18 + i * 0.04), h * (0.04 + (i % 2) * 0.06), w * (0.22 + i * 0.04), h * 0.3);
        g.fillTriangle(w * (0.78 - i * 0.04), h * 0.3, w * (0.82 - i * 0.04), h * (0.04 + (i % 2) * 0.06), w * (0.86 - i * 0.04), h * 0.3);
      }
      g.fillStyle(dk, 1); g.fillRoundedRect(w * 0.36, h * 0.02, w * 0.28, h * 0.24, 24);                                                                 // 머리
      g.fillStyle(0x0a0614, 1); g.fillRoundedRect(w * 0.39, h * 0.09, w * 0.22, h * 0.1, 10);
      g.fillStyle(0xffe14d, 1); g.fillCircle(w * 0.43, h * 0.14, w * 0.018); g.fillCircle(w * 0.57, h * 0.14, w * 0.018); g.fillStyle(mg, 1); g.fillCircle(w * 0.5, h * 0.12, w * 0.022);
      g.fillStyle(cr, 1); g.fillTriangle(w * 0.4, h * 0.04, w * 0.44, 0, w * 0.46, h * 0.04); g.fillTriangle(w * 0.54, h * 0.04, w * 0.56, 0, w * 0.6, h * 0.04);
    },
    // ---- 2026-12-12 Lv 80 전용 보스 (DIR-020) — 마계의 대사관: 뿔 + 박쥐 날개 + 금장 연미복 + 곡선 마검 ----
    envoy(g, w, h, c) {
      const dk = shade(c, -0.6), coat = 0x1a0a1e, gold = 0xffd34d, skin = 0xc8b8d8;
      g.fillStyle(0x000000, 0.28); g.fillEllipse(w / 2, h - 3, w * 0.7, 10);
      // 박쥐 날개 (뒤)
      g.fillStyle(dk, 1);
      g.fillTriangle(w * 0.5, h * 0.32, 0, h * 0.06, w * 0.08, h * 0.52); g.fillTriangle(w * 0.5, h * 0.32, w * 0.08, h * 0.52, w * 0.2, h * 0.6);
      g.fillTriangle(w * 0.5, h * 0.32, w, h * 0.06, w * 0.92, h * 0.52); g.fillTriangle(w * 0.5, h * 0.32, w * 0.92, h * 0.52, w * 0.8, h * 0.6);
      g.fillStyle(c, 0.55); g.fillTriangle(w * 0.46, h * 0.34, w * 0.06, h * 0.12, w * 0.12, h * 0.46); g.fillTriangle(w * 0.54, h * 0.34, w * 0.94, h * 0.12, w * 0.88, h * 0.46);
      // 다리 · 연미복
      g.fillStyle(coat, 1); g.fillRect(w * 0.38, h * 0.72, w * 0.09, h * 0.28); g.fillRect(w * 0.53, h * 0.72, w * 0.09, h * 0.28);
      g.fillTriangle(w * 0.3, h * 0.36, w * 0.7, h * 0.36, w * 0.76, h * 0.86); g.fillTriangle(w * 0.3, h * 0.36, w * 0.24, h * 0.86, w * 0.7, h * 0.36);
      g.fillRoundedRect(w * 0.32, h * 0.3, w * 0.36, h * 0.38, 8);
      g.fillStyle(gold, 1); g.fillRect(w * 0.49, h * 0.32, w * 0.02, h * 0.36);                          // 금장 단추줄
      for (let i = 0; i < 4; i++) g.fillCircle(w * 0.5, h * (0.36 + i * 0.08), 2.5);
      g.fillRect(w * 0.32, h * 0.3, w * 0.36, 3); g.fillStyle(c, 1); g.fillTriangle(w * 0.44, h * 0.3, w * 0.56, h * 0.3, w * 0.5, h * 0.4);   // 붉은 넥타이
      // 견장
      g.fillStyle(gold, 1); g.fillRoundedRect(w * 0.26, h * 0.29, w * 0.12, h * 0.04, 3); g.fillRoundedRect(w * 0.62, h * 0.29, w * 0.12, h * 0.04, 3);
      // 머리 · 뿔 · 눈
      g.fillStyle(skin, 1); g.fillRoundedRect(w * 0.38, h * 0.1, w * 0.24, h * 0.18, 10);
      g.fillStyle(0x0a0010, 1); g.fillRect(w * 0.38, h * 0.08, w * 0.24, h * 0.05);                       // 머리카락
      g.fillStyle(0x2a1a30, 1); g.fillTriangle(w * 0.4, h * 0.11, w * 0.3, 0, w * 0.45, h * 0.09); g.fillTriangle(w * 0.6, h * 0.11, w * 0.7, 0, w * 0.55, h * 0.09);
      g.fillStyle(c, 1); g.fillRect(w * 0.42, h * 0.17, w * 0.06, h * 0.02); g.fillRect(w * 0.53, h * 0.17, w * 0.06, h * 0.02);
      g.fillStyle(c, 0.3); g.fillCircle(w * 0.45, h * 0.18, 7); g.fillCircle(w * 0.56, h * 0.18, 7);
      // 곡선 마검 (오른손)
      g.lineStyle(Math.max(4, w * 0.035), 0xe8d8ff, 1);
      g.beginPath(); g.moveTo(w * 0.74, h * 0.56); g.lineTo(w * 0.86, h * 0.36); g.lineTo(w * 0.9, h * 0.16); g.strokePath();
      g.lineStyle(2, c, 0.9); g.beginPath(); g.moveTo(w * 0.76, h * 0.54); g.lineTo(w * 0.87, h * 0.36); g.strokePath();
      g.fillStyle(gold, 1); g.fillRect(w * 0.68, h * 0.56, w * 0.14, 5);
      g.fillStyle(coat, 1); g.fillCircle(w * 0.73, h * 0.6, w * 0.05);
    },
    // ---- 2026-12-12 Lv 100 전용 보스 (DIR-021) — 성운의 집행자: 여섯 날개 + 별빛 후광 + 흰 갑옷 + 심판의 창 ----
    seraph(g, w, h, c) {
      const dk = shade(c, -0.55), lt = shade(c, 0.5), white = 0xeef6ff, gold = 0xffe07a;
      g.fillStyle(0x000000, 0.25); g.fillEllipse(w / 2, h - 3, w * 0.6, 10);
      // 후광 (머리 뒤 빛 고리)
      g.fillStyle(c, 0.18); g.fillCircle(w / 2, h * 0.14, w * 0.3);
      g.lineStyle(4, gold, 0.95); g.strokeCircle(w / 2, h * 0.13, w * 0.17);
      // 여섯 날개: 위 · 가운데 · 아래 세 쌍 (바깥 = 짙은 색, 안쪽 = 밝은 깃)
      [[0.12, 0.02, 0.36], [0.3, 0.0, 0.5], [0.46, 0.06, 0.62]].forEach(([y0, tipX, y1], i) => {
        const a = 1 - i * 0.12;
        g.fillStyle(dk, a);
        g.fillTriangle(w * 0.5, h * (y0 + 0.14), w * tipX, h * y0, w * 0.2, h * y1);
        g.fillTriangle(w * 0.5, h * (y0 + 0.14), w * (1 - tipX), h * y0, w * 0.8, h * y1);
        g.fillStyle(lt, 0.7 * a);
        g.fillTriangle(w * 0.48, h * (y0 + 0.15), w * (tipX + 0.08), h * (y0 + 0.03), w * 0.24, h * (y1 - 0.04));
        g.fillTriangle(w * 0.52, h * (y0 + 0.15), w * (0.92 - tipX), h * (y0 + 0.03), w * 0.76, h * (y1 - 0.04));
      });
      // 흰 로브 (아래로 퍼짐) · 금 테두리
      g.fillStyle(white, 1); g.fillTriangle(w * 0.36, h * 0.42, w * 0.64, h * 0.42, w * 0.74, h * 0.98); g.fillTriangle(w * 0.36, h * 0.42, w * 0.26, h * 0.98, w * 0.74, h * 0.98);
      g.fillStyle(gold, 1); g.fillRect(w * 0.27, h * 0.95, w * 0.46, 4); g.fillRect(w * 0.49, h * 0.44, w * 0.02, h * 0.52);
      g.fillStyle(c, 0.45); g.fillTriangle(w * 0.42, h * 0.6, w * 0.58, h * 0.6, w * 0.5, h * 0.9);
      // 가슴 갑옷 · 별 보석
      g.fillStyle(0xc8d8f0, 1); g.fillRoundedRect(w * 0.36, h * 0.26, w * 0.28, h * 0.18, 8);
      g.fillStyle(gold, 1); g.fillRoundedRect(w * 0.3, h * 0.26, w * 0.12, h * 0.04, 3); g.fillRoundedRect(w * 0.58, h * 0.26, w * 0.12, h * 0.04, 3);
      g.fillStyle(c, 1); g.fillTriangle(w * 0.5, h * 0.29, w * 0.535, h * 0.35, w * 0.465, h * 0.35); g.fillTriangle(w * 0.5, h * 0.4, w * 0.535, h * 0.34, w * 0.465, h * 0.34);
      g.fillStyle(0xffffff, 1); g.fillCircle(w * 0.5, h * 0.345, 3);
      // 얼굴 (가면처럼 매끈) · 빛나는 눈
      g.fillStyle(0xf4f0ff, 1); g.fillRoundedRect(w * 0.41, h * 0.12, w * 0.18, h * 0.13, 12);
      g.fillStyle(0xd8e4ff, 1); g.fillTriangle(w * 0.41, h * 0.14, w * 0.5, h * 0.08, w * 0.59, h * 0.14);
      g.fillStyle(c, 1); g.fillRect(w * 0.44, h * 0.17, w * 0.04, h * 0.015); g.fillRect(w * 0.52, h * 0.17, w * 0.04, h * 0.015);
      g.fillStyle(c, 0.35); g.fillCircle(w * 0.46, h * 0.177, 6); g.fillCircle(w * 0.54, h * 0.177, 6);
      // 심판의 창 (오른손, 위로)
      g.lineStyle(Math.max(4, w * 0.03), gold, 1); g.lineBetween(w * 0.76, h * 0.9, w * 0.84, h * 0.08);
      g.fillStyle(lt, 1); g.fillTriangle(w * 0.84, h * 0.0, w * 0.8, h * 0.1, w * 0.88, h * 0.1);
      g.fillStyle(0xffffff, 1); g.fillTriangle(w * 0.84, h * 0.02, w * 0.825, h * 0.08, w * 0.855, h * 0.08);
      g.fillStyle(white, 1); g.fillCircle(w * 0.75, h * 0.48, w * 0.04);
    },
    imp(g, w, h, c) {                       // 마계 사도: 작은 날개 달린 마족
      const dk = shade(c, -0.5);
      g.fillStyle(dk, 1); g.fillTriangle(w * 0.5, h * 0.4, 0, h * 0.1, w * 0.18, h * 0.6); g.fillTriangle(w * 0.5, h * 0.4, w, h * 0.1, w * 0.82, h * 0.6);
      g.fillStyle(c, 1); g.fillEllipse(w / 2, h * 0.58, w * 0.5, h * 0.56);
      g.fillStyle(dk, 1); g.fillTriangle(w * 0.36, h * 0.36, w * 0.3, h * 0.12, w * 0.44, h * 0.32); g.fillTriangle(w * 0.64, h * 0.36, w * 0.7, h * 0.12, w * 0.56, h * 0.32);
      g.fillStyle(0xfff0a0, 1); g.fillCircle(w * 0.43, h * 0.5, 3); g.fillCircle(w * 0.57, h * 0.5, 3);
      g.lineStyle(2, dk, 1); g.beginPath(); g.moveTo(w * 0.5, h * 0.84); g.lineTo(w * 0.62, h * 0.98); g.lineTo(w * 0.7, h * 0.92); g.strokePath();
    },
    seed(g, w, h, c) {                      // 심연의 알갱이(추적형 공격): 가시 달린 빛 구슬
      const lt = shade(c, 0.5);
      g.fillStyle(c, 0.3); g.fillCircle(w / 2, h / 2, w / 2);
      g.fillStyle(c, 1); for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2, r = w * 0.48, r2 = w * 0.22; g.fillTriangle(w / 2 + Math.cos(t) * r, h / 2 + Math.sin(t) * r, w / 2 + Math.cos(t + 0.4) * r2, h / 2 + Math.sin(t + 0.4) * r2, w / 2 + Math.cos(t - 0.4) * r2, h / 2 + Math.sin(t - 0.4) * r2); }
      g.fillStyle(lt, 1); g.fillCircle(w / 2, h / 2, w * 0.26); g.fillStyle(0xffffff, 1); g.fillCircle(w * 0.44, h * 0.44, w * 0.1);
    }
  };

  // ---------- 펫 (species별 작은 도형, 40×40) ----------
  function petShape(g, p) {
    const c = hex(p.body), dk = shade(c, -0.5), lt = shade(c, 0.4), sp = p.species;
    g.fillStyle(0x000000, 0.22); g.fillEllipse(20, 37, 24, 5);
    if (/참새|까마귀|정령/.test(sp)) {                      // 나는 펫
      g.fillStyle(c, 1); g.fillEllipse(20, 20, 22, 18);
      g.fillStyle(dk, 1); g.fillTriangle(8, 18, 2, 10, 14, 14); g.fillTriangle(32, 18, 38, 10, 26, 14);
      if (/정령/.test(sp)) { g.fillStyle(0xffffff, 0.35); g.fillCircle(20, 20, 18); }
    } else if (/용/.test(sp)) {
      g.fillStyle(c, 1); g.fillEllipse(18, 26, 24, 16); g.fillCircle(29, 16, 8);
      g.fillStyle(dk, 1); g.fillTriangle(12, 22, 4, 8, 20, 18); g.fillStyle(lt, 1); g.fillTriangle(30, 9, 28, 2, 33, 8);
      g.fillTriangle(6, 28, 0, 34, 10, 32);
    } else if (/거북/.test(sp)) {
      g.fillStyle(lt, 1); g.fillCircle(31, 26, 5); g.fillStyle(c, 1); g.fillEllipse(19, 26, 26, 16); g.fillStyle(dk, 0.6); g.fillCircle(15, 24, 3); g.fillCircle(22, 22, 3);
    } else {                                                 // 네발 · 동글이
      g.fillStyle(c, 1); g.fillEllipse(19, 26, 26, 18); g.fillCircle(28, 18, 9);
      if (/토끼/.test(sp)) { g.fillRoundedRect(24, 2, 4, 12, 2); g.fillRoundedRect(29, 2, 4, 12, 2); }
      else if (/여우|사슴/.test(sp)) { g.fillTriangle(23, 12, 25, 3, 29, 11); g.fillTriangle(29, 11, 33, 3, 34, 13); g.fillStyle(lt, 1); g.fillEllipse(8, 22, 12, 8); }
      else if (/양/.test(sp)) { g.fillStyle(0xffffff, 1); g.fillCircle(12, 22, 7); g.fillCircle(19, 19, 7); g.fillCircle(24, 26, 6); }
      else if (/다람쥐/.test(sp)) { g.fillStyle(dk, 1); g.fillEllipse(6, 16, 10, 18); }
      else if (/오리/.test(sp)) { g.fillStyle(0xff9b3d, 1); g.fillTriangle(35, 18, 40, 20, 35, 22); }
    }
    g.fillStyle(0x1a1a2e, 1); g.fillCircle(31, 17, 2);
    if (/여우/.test(sp) && p.passive) { g.fillStyle(0xffd34d, 1); g.fillTriangle(2, 20, 6, 10, 10, 20); }
    if (/사슴/.test(sp)) { g.lineStyle(2, 0xd8f6ff, 1); g.lineBetween(27, 10, 24, 2); g.lineBetween(31, 10, 34, 2); }
  }

  // ---------- 아이템 아이콘 (땅에 떨어진 모양) ----------
  const DROP = {
    steel(g) { g.fillStyle(0x6fe3ff, 0.35); g.fillCircle(14, 14, 13); g.fillStyle(0xd8f6ff, 1); g.fillTriangle(14, 2, 24, 14, 4, 14); g.fillStyle(0x7fd4ff, 1); g.fillTriangle(4, 14, 24, 14, 14, 26); g.lineStyle(2, 0xffffff, 1); g.strokeTriangle(14, 2, 24, 14, 4, 14); },
    weapon(g) { g.fillStyle(0x7fdcff, 0.35); g.fillCircle(14, 14, 13); g.lineStyle(4, 0xe8f4ff, 1); g.lineBetween(6, 22, 22, 6); g.lineStyle(4, 0xffc14d, 1); g.lineBetween(5, 15, 13, 23); g.fillStyle(0x8a5a2a, 1); g.fillCircle(5, 23, 3); },
    armor(g) { g.fillStyle(0x7fdcff, 0.35); g.fillCircle(14, 14, 13); g.fillStyle(0x9ad8ff, 1); g.fillRect(8, 8, 12, 14); g.fillTriangle(8, 8, 3, 14, 8, 15); g.fillTriangle(20, 8, 25, 14, 20, 15); g.fillStyle(0x2a4a7a, 1); g.fillRect(12, 8, 4, 4); },
    acc(g) { g.fillStyle(0x7fdcff, 0.35); g.fillCircle(14, 14, 13); g.lineStyle(3, 0xffd34d, 1); g.strokeCircle(14, 16, 7); g.fillStyle(0xff7ad9, 1); g.fillCircle(14, 8, 4); },
    pot_red(g) { flask(g, 0xff4d5e); }, pot_blue(g) { flask(g, 0x4d7bff); }, pot_orange(g) { flask(g, 0xff9b3d); }, pot_sky(g) { flask(g, 0x6fdcff); },
    scroll(g) { g.fillStyle(0xf3e3b8, 1); g.fillRect(6, 7, 16, 15); g.fillStyle(0xc9a86a, 1); g.fillRect(4, 5, 20, 4); g.fillRect(4, 20, 20, 4); g.fillStyle(0x5a8cff, 1); g.fillRect(9, 12, 10, 2); g.fillRect(9, 16, 7, 2); },
    etc(g) { g.fillStyle(0xb48a5a, 1); g.fillEllipse(14, 17, 18, 15); g.fillStyle(0x8a643c, 1); g.fillRect(10, 6, 8, 5); g.fillStyle(0xffffff, 0.4); g.fillCircle(10, 14, 3); }
  };
  function flask(g, col) {
    g.fillStyle(col, 0.3); g.fillCircle(14, 15, 13);
    g.fillStyle(0xe8f4ff, 1); g.fillRect(11, 3, 6, 6);
    g.fillStyle(col, 1); g.fillCircle(14, 17, 8);
    g.fillStyle(0xffffff, 0.6); g.fillCircle(11, 14, 2.5);
  }

  // 아이템 → 떨어진 모양 키
  function dropKey(id) {
    const it = BW.data.items.list[id]; if (!it) return 'drop_etc';
    if (it.type === 'equip') return it.slot === 'weapon' ? 'drop_weapon' : (it.slot === 'necklace' || it.slot === 'ring') ? 'drop_acc' : 'drop_armor';
    if (it.type === 'use') {
      if (it.effect.warp || it.effect.timed || it.effect.petSummon) return 'drop_scroll';
      if (it.effect.hp) return it.effect.hp > 100 ? 'drop_pot_orange' : 'drop_pot_red';
      return it.effect.mp > 100 ? 'drop_pot_sky' : 'drop_pot_blue';
    }
    return 'drop_etc';
  }

  function build(scene) {
    const PX = BW.data.graphics || {}, J = BW.data.jobs, PU = PX.unit || 3, PS = PX.small || 2;   // 도트 크기: 사람·몬스터 3px, 펫·아이템 2px (큰 보스 4px)
    Object.keys(J).forEach(job => make(scene, 'player_' + job, 48, 74, g => humanoid(g, J[job].color), PU));
    // NPC
    make(scene, 'npc_tutor', 48, 74, g => humanoid(g, '#3aa0d8', { hat: 'band', hair: 0x2a2a3a }), PU);
    make(scene, 'npc_shop', 48, 74, g => humanoid(g, '#e0a030', { hat: 'wide', hair: 0x7a3a2a }), PU);
    make(scene, 'npc_advance', 48, 74, g => humanoid(g, '#8a5ad8', { hat: 'hood', robe: true }), PU);
    make(scene, 'npc_pet', 48, 74, g => humanoid(g, '#ff9bd2', { hat: 'band', hair: 0xffd38a }), PU);
    make(scene, 'npc_raid', 48, 74, g => humanoid(g, '#c0392b', { hat: 'hood', hair: 0x3a2a2a }), PU);
    // 펫
    (BW.data.pets ? BW.data.pets.list : []).forEach(p => make(scene, 'pet_' + p.id, 40, 40, g => petShape(g, p), PS));
    // 몬스터
    Object.entries(BW.data.monsters).forEach(([id, m]) => {
      const fn = MOB[m.shape] || MOB.slime;
      const extraTop = (m.shape === 'slime' && m.boss) ? 22 : 0;
      make(scene, 'mob_' + id, m.w, m.h + extraTop, (g, w, h) => fn(g, w, h, hex(m.color), m), m.w >= 150 ? PU + 1 : PU);
    });
    // 떨어진 아이템
    Object.keys(DROP).forEach(k => make(scene, 'drop_' + k, 28, 28, DROP[k], PS));
    // 투사체
    make(scene, 'proj_orb', 26, 26, g => { g.fillStyle(0xb48cff, 0.35); g.fillCircle(13, 13, 13); g.fillStyle(0xd8c4ff, 1); g.fillCircle(13, 13, 7); g.fillStyle(0xffffff, 1); g.fillCircle(11, 11, 3); });
    make(scene, 'proj_arrow', 40, 10, g => { g.fillStyle(0xe8f4ff, 1); g.fillRect(4, 4, 28, 2); g.fillStyle(0xbfffd0, 1); g.fillTriangle(30, 0, 40, 5, 30, 10); g.fillStyle(0x7ae0a0, 1); g.fillTriangle(0, 1, 8, 5, 0, 9); });
    make(scene, 'proj_wave', 30, 46, g => { g.fillStyle(0xffd34d, 0.35); g.fillEllipse(15, 23, 30, 46); g.fillStyle(0xfff0b0, 1); g.fillEllipse(18, 23, 12, 40); g.fillStyle(0xffd34d, 0.0); });
    make(scene, 'proj_star', 26, 26, g => { g.fillStyle(0xff8fd0, 1); g.fillTriangle(13, 0, 17, 13, 9, 13); g.fillTriangle(13, 26, 17, 13, 9, 13); g.fillTriangle(0, 13, 13, 9, 13, 17); g.fillTriangle(26, 13, 13, 9, 13, 17); g.fillStyle(0xffffff, 1); g.fillCircle(13, 13, 3); });
    // 효과
    make(scene, 'fx_dot', 10, 10, g => { g.fillStyle(0xffffff, 1); g.fillCircle(5, 5, 5); });
    make(scene, 'fx_ring', 128, 128, g => { g.lineStyle(6, 0xffffff, 1); g.strokeCircle(64, 64, 58); });
    make(scene, 'fx_glow', 128, 128, g => { for (let i = 10; i >= 1; i--) { g.fillStyle(0xffffff, 0.06 * (11 - i) / 10 + 0.02); g.fillCircle(64, 64, i * 6.4); } });
    make(scene, 'fx_slash', 140, 140, g => {
      g.lineStyle(10, 0xffffff, 0.95); g.beginPath(); g.arc(40, 70, 62, -1.1, 1.1, false); g.strokePath();
      g.lineStyle(4, 0xffffff, 0.5); g.beginPath(); g.arc(30, 70, 70, -1.0, 1.0, false); g.strokePath();
    });
    make(scene, 'fx_ice', 40, 90, g => { g.fillStyle(0xd8f6ff, 1); g.fillTriangle(0, 0, 40, 0, 20, 90); g.fillStyle(0x7af7ff, 0.6); g.fillTriangle(8, 0, 20, 0, 20, 70); });
    make(scene, 'fx_orb_g', 34, 34, g => { g.fillStyle(0x9cff6b, 0.3); g.fillCircle(17, 17, 17); g.fillStyle(0x6ad04a, 1); g.fillCircle(17, 17, 10); g.fillStyle(0xe8ffd0, 1); g.fillCircle(13, 13, 3); });
    make(scene, 'portal', 96, 140, g => {
      for (let i = 0; i < 6; i++) { g.fillStyle(0x7fe3ff, 0.08 + i * 0.03); g.fillEllipse(48, 76, 92 - i * 12, 128 - i * 16); }
      g.lineStyle(3, 0xd8f6ff, 0.9); g.strokeEllipse(48, 76, 70, 110);
    });
  }

  // ---------- 땅·발판 도트 타일 — DIR-009 ----------
  // 맵 색(ground / groundTop)마다 한 번만 만들어 두고 tileSprite로 가로로 반복해 깐다
  // 반환: { dirt: 땅 속 32×32, grass: 땅 윗면 32×16, plat: 발판 32×16, gold: 귀환 발판 32×16 } (텍스처 키)
  function terrain(scene, gcol, top) {
    const T = (BW.data.graphics || {}).terrain || {};
    if (T.on === false) return null;
    const P = T.tile || 4, id = gcol.toString(16) + '_' + top.toString(16);
    const keys = { dirt: 'tile_dirt_' + id, grass: 'tile_grass_' + id, plat: 'tile_plat_' + id, gold: 'tile_gold_' + id };
    if (scene.textures.exists(keys.dirt)) return keys;
    let seed = (T.seed || 7) * 9301 + gcol % 977;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const css = c => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
    const canvas = (key, w, h, fn) => {
      const t = scene.textures.createCanvas(key, w, h), c = t.getContext();
      c.imageSmoothingEnabled = false; fn(c, (x, y, col, pw, ph) => { c.fillStyle = css(col); c.fillRect(x, y, pw || P, ph || P); });
      t.refresh(); if (t.setFilter) t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    };
    // 땅 속: 기본색 + 어두운 흙 알갱이 + 밝은 돌 조각 (8×8칸)
    canvas(keys.dirt, 32, 32, (c, px) => {
      px(0, 0, gcol, 32, 32);
      for (let y = 0; y < 32; y += P) for (let x = 0; x < 32; x += P) {
        const r = rnd();
        if (r < 0.16) px(x, y, shade(gcol, -0.22)); else if (r < 0.22) px(x, y, shade(gcol, -0.38));
        else if (r < 0.26) px(x, y, shade(gcol, 0.14));
      }
      px(8, 12, shade(gcol, 0.28), 8, 4); px(8, 16, shade(gcol, -0.3), 8, 2); px(22, 26, shade(gcol, 0.22), 4, 4);
    });
    // 땅 윗면: 풀(윗색) 층 + 아래로 삐져나온 풀뿌리 + 위로 솟은 풀잎
    canvas(keys.grass, 32, 16, (c, px) => {
      px(0, 4, top, 32, 6); px(0, 10, shade(top, -0.35), 32, 2); px(0, 4, shade(top, 0.3), 32, 2);
      for (let x = 0; x < 32; x += 2) {
        if (rnd() < 0.45) px(x, 2, top, 2, 2);
        if (rnd() < 0.18) px(x, 0, shade(top, 0.15), 2, 2);
        if (rnd() < 0.35) px(x, 12, shade(top, -0.3), 2, 2);
      }
      px(0, 14, gcol, 32, 2);
    });
    // 발판: 위 풀 줄 + 벽돌 몸통 + 아래 진한 테두리
    const plank = (key, edge) => canvas(key, 32, 16, (c, px) => {
      const body = shade(gcol, 0.1);
      px(0, 0, shade(edge, -0.55), 32, 2); px(0, 2, edge, 32, 2); px(0, 4, shade(edge, -0.25), 32, 2);
      px(0, 6, body, 32, 8); px(0, 14, shade(gcol, -0.55), 32, 2);
      px(0, 9, shade(body, -0.22), 32, 1); px(15, 6, shade(body, -0.25), 2, 3); px(0, 10, shade(body, -0.25), 2, 4); px(30, 10, shade(body, -0.25), 2, 4);
      px(4, 7, shade(body, 0.2), 4, 1); px(20, 11, shade(body, 0.18), 4, 1);
    });
    plank(keys.plat, top); plank(keys.gold, 0xffe08a);
    return keys;
  }

  BW.tex = { build, dropKey, shade, terrain };
})();
