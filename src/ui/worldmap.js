// =============================================================
// worldmap.js — 월드 지도 (M) 리뉴얼 · 2026-12-09 DIR-006 · 전경 일러스트 리디자인 2026-12-10 DIR-011
//   ① 맵마다 이름 + 분위기에 맞는 썸네일 그림 (SVG로 직접 그려서 생성 — 외부 이미지 파일 없이 단일 파일 빌드에도 그대로 들어감)
//   ② 세계관 페이지: '가티즈 월드'(Lv 1~60) · 다음 세계관(개발 예정)은 ◀ 이전 / 다음 ▶ 로 넘김 (data/worlds.js)
//   ③ 뒷배경 = 가티즈 월드 전경 일러스트 + 맵 위치 핀
//   ④ 출현 몬스터 = 실제 게임 그림, 실제 크기 비율(축척) 그대로 · 캐릭터 키를 기준 막대로 함께 표시
//   ⑤ 맵을 고르면 보스 그림 + 체력(HP) · 방어 · 패턴 카드 (마을은 보스 원정 2종의 난이도별 HP)
// 그래픽은 v0.5 무료 에셋 적용 전까지의 일러스트 플레이스홀더 (규칙 4)
// =============================================================
(function () {
  const U = BW.util, esc = U.esc, ui = BW.ui;
  const S = () => BW.state;

  // ---------- 그림 도구 ----------
  const rng = seed => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const shade = (hex, f) => {   // f < 0 어둡게, > 0 밝게
    const n = parseInt(String(hex).replace('#', ''), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = f < 0 ? 0 : 255, p = Math.abs(f);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };
  const ridge = (r, y, amp, n, w) => { let d = `M0 ${y}`; for (let i = 0; i <= n; i++) d += ` L${(i / n * w).toFixed(1)} ${(y - r() * amp).toFixed(1)}`; return d + ` L${w} 120 L0 120 Z`; };
  const tree = (x, y, s, c, c2) => `<rect x="${x - s * 0.08}" y="${y - s * 0.5}" width="${s * 0.16}" height="${s * 0.5}" fill="${c2}"/><circle cx="${x}" cy="${y - s * 0.62}" r="${s * 0.34}" fill="${c}"/><circle cx="${x - s * 0.2}" cy="${y - s * 0.45}" r="${s * 0.24}" fill="${c}"/><circle cx="${x + s * 0.2}" cy="${y - s * 0.47}" r="${s * 0.24}" fill="${c}"/>`;
  const pine = (x, y, s, c) => `<path d="M${x} ${y - s} L${x + s * 0.32} ${y - s * 0.35} L${x + s * 0.18} ${y - s * 0.35} L${x + s * 0.4} ${y} L${x - s * 0.4} ${y} L${x - s * 0.18} ${y - s * 0.35} L${x - s * 0.32} ${y - s * 0.35} Z" fill="${c}"/>`;
  const stars = (r, n, h) => Array.from({ length: n }, () => `<circle cx="${(r() * 200).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(r() * 0.8 + 0.3).toFixed(2)}" fill="#fff" opacity="${(r() * 0.6 + 0.3).toFixed(2)}"/>`).join('');

  // 테마별 전경 (지면 y = 86 기준)
  const THEME = {
    village: (M, r) => {
      const house = (x, w, h, c, roof) => `<rect x="${x}" y="${86 - h}" width="${w}" height="${h}" fill="${c}"/><path d="M${x - 4} ${86 - h} L${x + w / 2} ${86 - h - w * 0.45} L${x + w + 4} ${86 - h} Z" fill="${roof}"/><rect x="${x + w * 0.2}" y="${86 - h * 0.7}" width="${w * 0.22}" height="${h * 0.25}" fill="#ffd77a"/><rect x="${x + w * 0.58}" y="${86 - h * 0.7}" width="${w * 0.22}" height="${h * 0.25}" fill="#ffd77a"/><rect x="${x + w * 0.4}" y="${86 - h * 0.38}" width="${w * 0.2}" height="${h * 0.38}" fill="#3a2a1e"/>`;
      return stars(r, 22, 45) + `<circle cx="160" cy="20" r="9" fill="#fff6c8" opacity=".9"/>` +
        `<path d="${ridge(r, 70, 18, 8, 200)}" fill="${shade(M.sky[1], -0.35)}"/>` +
        house(18, 34, 26, '#c9b48a', '#a0432f') + house(62, 40, 32, '#d8c8a0', '#3f6fb0') + house(112, 30, 22, '#bfa87e', '#5a8a3a') + house(150, 36, 28, '#d0bc90', '#8a3a6a') +
        `<rect x="104" y="66" width="2" height="20" fill="#333"/><circle cx="105" cy="65" r="3.2" fill="#ffe08a"/><circle cx="105" cy="65" r="8" fill="#ffe08a" opacity=".2"/>`;
    },
    field1: (M, r) => `<circle cx="150" cy="24" r="12" fill="#fff3b0" opacity=".85"/>` +
      `<path d="M0 70 Q40 52 80 66 T160 62 T200 66 V120 H0Z" fill="${shade(M.groundTop, -0.45)}"/><path d="M0 78 Q50 64 100 76 T200 74 V120 H0Z" fill="${shade(M.groundTop, -0.25)}"/>` +
      tree(30, 80, 26, '#3fa35a', '#5a3a1e') + tree(172, 78, 22, '#46b066', '#5a3a1e') +
      Array.from({ length: 26 }, () => `<circle cx="${(r() * 200).toFixed(1)}" cy="${(80 + r() * 8).toFixed(1)}" r="1.4" fill="${['#ffd1e8', '#fff6a8', '#ffffff'][Math.floor(r() * 3)]}"/>`).join('') +
      `<path d="M92 86 Q92 74 100 74 Q108 74 108 86 Z" fill="#7fe39a"/><circle cx="97" cy="80" r="1.2" fill="#0b2a14"/><circle cx="103" cy="80" r="1.2" fill="#0b2a14"/>`,
    field2: (M, r) => Array.from({ length: 7 }, (_, i) => tree(10 + i * 31 + r() * 8, 86, 40 + r() * 16, shade('#2f7a3a', -0.1 - r() * 0.3), '#2a1c10')).join('') +
      `<rect x="0" y="40" width="200" height="50" fill="${M.sky[1]}" opacity=".25"/>` +
      Array.from({ length: 14 }, () => `<circle cx="${(r() * 200).toFixed(1)}" cy="${(30 + r() * 50).toFixed(1)}" r="1.3" fill="#d8ff8a" opacity=".9"/>`).join('') +
      `<rect x="44" y="78" width="6" height="8" fill="#eadfc4"/><path d="M38 79 Q47 66 56 79 Z" fill="#c64a4a"/><rect x="132" y="80" width="5" height="6" fill="#eadfc4"/><path d="M127 81 Q134.5 71 142 81 Z" fill="#d88a3a"/>`,
    field3: (M, r) => `<path d="${ridge(r, 60, 26, 6, 200)}" fill="${shade(M.ground, -0.25)}"/>` +
      `<path d="M70 86 V56 Q100 32 130 56 V86 Z" fill="#120c08"/><path d="M66 86 V54 H74 V86 Z M126 86 V54 H134 V86 Z M64 50 H136 V57 H64 Z" fill="#6a4a2a"/>` +
      `<rect x="60" y="86" width="80" height="2" fill="#8a8a8a"/><path d="M70 92 L130 92" stroke="#8a8a8a" stroke-width="1.5"/>` +
      Array.from({ length: 6 }, (_, i) => `<rect x="${72 + i * 10}" y="86" width="2" height="7" fill="#5a3a1e"/>`).join('') +
      `<circle cx="100" cy="62" r="3" fill="#ffb070"/><circle cx="100" cy="62" r="10" fill="#ffb070" opacity=".25"/>` +
      `<path d="M10 86 L22 70 L34 86Z M160 86 L170 74 L184 86Z" fill="${shade(M.ground, 0.1)}"/><path d="M24 78 l3 -4 l3 4z" fill="#7fe3ff" opacity=".8"/>`,
    field4: (M, r) => `<circle cx="100" cy="64" r="22" fill="#ffcf8a" opacity=".85"/>` +
      `<path d="M0 86 V48 H30 V58 H52 V40 H70 V86Z" fill="${shade(M.ground, -0.1)}"/><path d="M130 86 V44 H150 V36 H172 V52 H200 V86Z" fill="${shade(M.ground, -0.2)}"/>` +
      `<path d="M0 54 H30 M52 46 H70 M150 42 H172" stroke="${M.groundTop}" stroke-width="1.2" opacity=".7"/>` +
      Array.from({ length: 5 }, () => { const y = 20 + r() * 30, x = r() * 140; return `<path d="M${x} ${y} q12 -3 24 0 t24 0" stroke="#ffe4c4" stroke-width=".8" fill="none" opacity=".55"/>`; }).join(''),
    field5: (M, r) => `<path d="${ridge(r, 66, 10, 6, 200)}" fill="${shade(M.ground, -0.2)}"/>` +
      [24, 70, 150, 182].map((x, i) => `<path d="M${x} 86 L${x + 1} 52 M${x + 1} 62 L${x - 8} 54 M${x + 1} 58 L${x + 9} 48" stroke="#2a2a22" stroke-width="${2.4 - i * 0.2}" fill="none"/>`).join('') +
      `<ellipse cx="110" cy="92" rx="70" ry="6" fill="#2e5a4a" opacity=".85"/><ellipse cx="110" cy="91" rx="50" ry="3" fill="#7ac0a0" opacity=".35"/>` +
      `<rect x="0" y="56" width="200" height="12" fill="#cfe8dc" opacity=".18"/><rect x="0" y="72" width="200" height="10" fill="#cfe8dc" opacity=".22"/>`,
    field6: (M, r) => `<path d="M0 0 H200 V14 L190 30 L180 14 L168 38 L156 14 L140 26 L126 14 L110 34 L96 14 L80 28 L66 14 L52 40 L40 14 L26 26 L12 14 L0 22 Z" fill="${shade(M.ground, -0.3)}"/>` +
      [30, 90, 150].map(x => `<path d="M${x} 86 L${x + 8} 50 L${x + 16} 86 Z" fill="#bfe8ff" opacity=".8"/><path d="M${x + 8} 50 L${x + 12} 86 L${x + 16} 86 Z" fill="#7ac8ff" opacity=".8"/>`).join('') +
      `<circle cx="100" cy="60" r="26" fill="#7fe3ff" opacity=".12"/>` +
      Array.from({ length: 24 }, () => `<circle cx="${(r() * 200).toFixed(1)}" cy="${(20 + r() * 64).toFixed(1)}" r="${(r() * 1.1 + 0.4).toFixed(2)}" fill="#fff" opacity=".8"/>`).join(''),
    field7: (M, r) => stars(r, 18, 40) + `<circle cx="40" cy="22" r="11" fill="#e8dcff" opacity=".85"/>` +
      `<path d="M80 86 V40 H88 V32 H92 V40 H100 V30 L106 20 L112 30 V40 H120 V32 H124 V40 H132 V86 Z" fill="#141020"/><rect x="102" y="50" width="8" height="12" fill="#c8a8ff" opacity=".8"/><rect x="88" y="56" width="4" height="6" fill="#c8a8ff" opacity=".6"/>` +
      `<rect x="0" y="66" width="200" height="22" fill="#5a3a8a" opacity=".2"/>` +
      [20, 46, 160, 182].map(x => `<path d="M${x} 86 V77 Q${x + 4} 72 ${x + 8} 77 V86Z" fill="#4a4258"/>`).join(''),
    field8: (M, r) => `<path d="M40 86 L90 30 L104 30 L160 86 Z" fill="${shade(M.ground, -0.15)}"/><path d="M90 30 L97 22 L104 30 Z" fill="#ff7a3a"/>` +
      `<path d="M97 30 C94 46 108 56 98 70 C92 78 104 82 100 86" stroke="#ff7a3a" stroke-width="3.2" fill="none"/><path d="M97 30 C94 46 108 56 98 70 C92 78 104 82 100 86" stroke="#ffd06a" stroke-width="1.2" fill="none"/>` +
      `<circle cx="97" cy="14" r="10" fill="#5a3a3a" opacity=".6"/><circle cx="108" cy="6" r="8" fill="#5a3a3a" opacity=".5"/>` +
      Array.from({ length: 16 }, () => `<circle cx="${(60 + r() * 80).toFixed(1)}" cy="${(r() * 40).toFixed(1)}" r="1" fill="#ffb06a"/>`).join('') +
      `<rect x="0" y="86" width="200" height="4" fill="#ff7a3a" opacity=".55"/>`,
    field9: (M, r) => `<path d="M60 0 L80 90 M100 0 L102 90 M140 0 L120 90" stroke="#fff6c8" stroke-width="10" opacity=".12"/>` +
      `<ellipse cx="100" cy="70" rx="58" ry="9" fill="#ffffff" opacity=".85"/><ellipse cx="60" cy="76" rx="40" ry="8" fill="#e8f2ff" opacity=".9"/><ellipse cx="150" cy="78" rx="44" ry="8" fill="#e8f2ff" opacity=".9"/>` +
      `<path d="M66 62 L100 40 L134 62 Z" fill="#fff0b0"/><rect x="70" y="62" width="60" height="4" fill="#f4e4a0"/>` +
      [74, 88, 102, 116].map(x => `<rect x="${x}" y="66" width="6" height="16" fill="#fffbe8"/>`).join('') + `<rect x="68" y="82" width="64" height="4" fill="#f4e4a0"/>` +
      `<circle cx="100" cy="50" r="3" fill="#fff" /><circle cx="100" cy="50" r="9" fill="#fff6c8" opacity=".4"/>`,
    // ---- 2026-12-12 심연 세계 (DIR-017) ----
    field10: (M, r) => `<rect y="0" width="200" height="30" fill="#123a4a"/><rect y="30" width="200" height="6" fill="#2a4a5a"/><rect x="70" y="30" width="22" height="6" fill="#020a14"/><rect x="140" y="30" width="22" height="6" fill="#020a14"/>` +
      `<rect y="36" width="200" height="50" fill="#04121c" opacity=".85"/>` + [20, 50, 110, 170].map(x => `<path d="M${x} 36 L${x + 5} ${48 + (x % 7)} L${x + 10} 36 Z" fill="#2a4a5a"/>`).join('') +
      [30, 96, 150].map(x => `<path d="M${x} 86 L${x + 7} ${62 + (x % 9)} L${x + 14} 86 Z" fill="#6ff0ff" opacity=".8"/><circle cx="${x + 7}" cy="74" r="12" fill="#6ff0ff" opacity=".15"/>`).join('') +
      `<path d="M81 30 L81 70" stroke="#6ff0ff" stroke-dasharray="3 3" opacity=".6"/>`,
    field11: (M, r) => `<path d="M0 0 L200 0 L200 18 Q150 30 100 16 Q50 30 0 18 Z" fill="#1c1028"/>` +
      `<path d="M96 0 L104 30 L92 52 L108 86" stroke="#b45aff" stroke-width="4" fill="none" opacity=".8"/><path d="M96 0 L104 30 L92 52 L108 86" stroke="#ff5ad2" stroke-width="10" fill="none" opacity=".15"/>` +
      `<circle cx="40" cy="56" r="10" fill="#f4eaff"/><circle cx="43" cy="56" r="5" fill="#ff4d8a"/><circle cx="44" cy="56" r="2" fill="#000"/>` +
      `<ellipse cx="150" cy="80" rx="18" ry="8" fill="#b45aff" opacity=".85"/><ellipse cx="170" cy="83" rx="9" ry="4" fill="#d28aff"/>`,
    field12: (M, r) => stars(r, 26, 60) + `<rect x="84" y="40" width="32" height="46" fill="#2a2440"/><rect x="80" y="36" width="40" height="6" fill="#ffd24d"/><path d="M84 40 L100 18 L116 40 Z" fill="#3a2a6a"/>` +
      `<rect x="92" y="54" width="16" height="22" fill="#0a0614"/><circle cx="100" cy="62" r="3" fill="#ff4dd2"/>` +
      [30, 160].map(x => `<rect x="${x}" y="50" width="12" height="36" fill="#3a2a6a"/><rect x="${x + 2}" y="56" width="8" height="3" fill="#b48cff"/>`).join(''),
    // ---- 성운 회랑 (DIR-021, Lv 100~150) ----
    field13: (M, r) => stars(r, 30, 70) + [[40, 60, 34], [110, 46, 44], [166, 64, 28]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="7" fill="#2a3a7a"/><path d="M${x - w} ${y} Q${x} ${y + 26} ${x + w} ${y} Z" fill="#1a2250"/><ellipse cx="${x}" cy="${y - 2}" rx="${w - 4}" ry="3" fill="#9ad8ff" opacity=".6"/>`).join('') +
      `<circle cx="150" cy="22" r="10" fill="#cfe8ff" opacity=".25"/><circle cx="150" cy="22" r="4" fill="#ffffff"/>`,
    field14: (M, r) => stars(r, 30, 70) + `<path d="M20 30 L60 46 L96 26 L140 40 L180 22" stroke="#cfe8ff" stroke-width="1" fill="none" opacity=".6"/>` +
      [[20, 30], [60, 46], [96, 26], [140, 40], [180, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`).join('') +
      [40, 100, 160].map((x, i) => `<rect x="${x - 6}" y="${54 + i % 2 * 8}" width="12" height="${32 - i % 2 * 8}" fill="#2a3a6a"/><path d="M${x - 9} ${54 + i % 2 * 8} L${x} ${44 + i % 2 * 8} L${x + 9} ${54 + i % 2 * 8} Z" fill="#3a4a8a"/>`).join(''),
    field15: (M, r) => stars(r, 26, 70) + `<circle cx="100" cy="48" r="34" fill="#b070ff" opacity=".18"/><circle cx="100" cy="48" r="22" fill="#5a6aff" opacity=".35"/><circle cx="100" cy="48" r="10" fill="#cfe8ff"/>` +
      `<ellipse cx="100" cy="48" rx="46" ry="8" fill="none" stroke="#ff9ad8" stroke-width="1.4" opacity=".7"/>` + [[36, 70], [166, 66]].map(([x, y]) => `<path d="M${x} ${y - 22} L${x + 10} ${y} L${x} ${y + 14} L${x - 10} ${y} Z" fill="#8a6aff" opacity=".85"/>`).join('')
  };
  // 맵 썸네일 SVG (가로 200 × 세로 110). grey = 잠긴 맵이면 회색조
  const artCache = {};
  ui.mapArt = (id, grey) => {
    const k = id + (grey ? '_g' : ''); if (artCache[k]) return artCache[k];
    const M = BW.data.maps[id]; if (!M) return '';
    const r = rng(id.split('').reduce((a, c) => a + c.charCodeAt(0), 7));
    const sky = M.sky || ['#0b1d3a', '#1d4a7a'], gid = 'wa_' + id;
    const fg = (THEME[id] || THEME.field1)(M, r);
    const svg = `<svg class="wm-art" viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true"${grey ? ' style="filter:grayscale(1) brightness(.7)"' : ''}>
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
      <rect width="200" height="110" fill="url(#${gid})"/>${fg}
      <rect y="86" width="200" height="24" fill="${M.ground || '#2a3f5c'}"/><rect y="86" width="200" height="2.5" fill="${M.groundTop || '#7fe3ff'}"/></svg>`;
    return (artCache[k] = svg);
  };

  // 가티즈 월드 전경 (지도 뒷배경 1000 × 300) — DIR-011 리디자인
  //   양피지 테두리 + 구름 바다 위 떠 있는 대륙 + 지역마다 빽빽한 손그림 풍경 + 점선 길 + 나침반 · 제목 두루마리
  //   레퍼런스(MAP_Design)에서 가져온 것은 '구성 원리'뿐: 지역을 한 덩어리로 묶어 보이게, 길로 잇기, 가장자리 구름, 양피지 틀
  //   그림은 전부 이 게임만의 것 (코드로 그린 SVG — 외부 이미지 없이 단일 파일 빌드에 그대로 들어감)
  //   핀 위치(data/worlds.js pins)와 지역 중심 좌표를 맞춰 둠 → 핀 % × (1000, 300) = 아래 R 좌표
  let worldArtCache = null, abyssArtCache = null;
  // 심연 세계 전경 (DIR-017): 위는 갈라진 지각, 아래로 내려갈수록 어두워지는 세 개의 동굴방을 굴로 잇는다
  function abyssArt() {
    if (abyssArtCache) return abyssArtCache;
    const r = rng(77), cham = [[220, 108, '#6ff0ff', '수정 지하 동굴'], [520, 180, '#b45aff', '균열의 심연'], [800, 234, '#ffd24d', '공허의 왕좌']];
    const stal = Array.from({ length: 40 }, (_, i) => { const x = i * 25 + r() * 10, h = 10 + r() * 26; return `<path d="M${x} 56 L${x + 6} ${56 + h} L${x + 12} 56 Z" fill="#1a2a3a"/>`; }).join('');
    const glow = cham.map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="120" ry="48" fill="${c}" opacity=".12"/><ellipse cx="${x}" cy="${y}" rx="96" ry="34" fill="#05030c" stroke="${c}" stroke-width="2" opacity=".95"/>` +
      Array.from({ length: 6 }, () => { const cx = x - 80 + r() * 160; return `<path d="M${cx} ${y + 30} L${cx + 5} ${y + 10 - r() * 14} L${cx + 10} ${y + 30} Z" fill="${c}" opacity=".7"/>`; }).join('')).join('');
    const tunnel = `<path d="M60 40 Q140 70 220 108 Q370 150 520 180 Q660 210 800 234" stroke="#4dffd8" stroke-width="3" stroke-dasharray="8 7" fill="none" opacity=".6"/>`;
    abyssArtCache = `<svg class="wm-world" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><linearGradient id="abg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2a4a"/><stop offset=".2" stop-color="#0a1020"/><stop offset="1" stop-color="#000"/></linearGradient></defs>
      <rect width="1000" height="300" fill="url(#abg)"/><rect width="1000" height="56" fill="#2a3a5a"/><rect y="50" width="1000" height="8" fill="#3a4a6a"/>
      <rect x="40" y="48" width="44" height="12" fill="#000"/>${stal}${glow}${tunnel}
      <text x="500" y="28" text-anchor="middle" font-size="22" font-weight="800" fill="#bff3ff" letter-spacing="6">THE ABYSS · 심연 세계</text></svg>`;
    return abyssArtCache;
  }
  // 성운 회랑 전경 (DIR-021): 별바다 위 떠 있는 세 개의 섬을 별자리 선으로 잇는다
  let nebulaArtCache = null;
  function nebulaArt() {
    if (nebulaArtCache) return nebulaArtCache;
    const r = rng(113), isl = [[200, 192, '#9ad8ff', 120], [500, 120, '#cfe8ff', 130], [800, 174, '#ff9ad8', 120]];
    const st = Array.from({ length: 160 }, () => `<circle cx="${(r() * 1000).toFixed(0)}" cy="${(r() * 300).toFixed(0)}" r="${(0.4 + r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`).join('');
    const neb = [[180, 90, '#5a6aff'], [520, 230, '#b070ff'], [860, 80, '#50d0ff']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="220" ry="90" fill="${c}" opacity=".13"/>`).join('');
    const land = isl.map(([x, y, c, w]) => `<ellipse cx="${x}" cy="${y + 26}" rx="${w + 30}" ry="34" fill="${c}" opacity=".12"/><path d="M${x - w} ${y} Q${x} ${y + 90} ${x + w} ${y} Z" fill="#141c40" stroke="${c}" stroke-opacity=".5"/>` +
      `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="16" fill="#26306a" stroke="${c}" stroke-width="2"/>` +
      Array.from({ length: 5 }, () => { const cx = x - w * 0.7 + r() * w * 1.4, h = 14 + r() * 24; return `<path d="M${cx.toFixed(0)} ${y - 4} L${(cx + 6).toFixed(0)} ${(y - 4 - h).toFixed(0)} L${(cx + 12).toFixed(0)} ${y - 4} Z" fill="${c}" opacity=".8"/>`; }).join('')).join('');
    const path = `<path d="M200 192 Q350 120 500 120 Q650 120 800 174" stroke="#cfe8ff" stroke-width="2" stroke-dasharray="3 8" fill="none" opacity=".8"/>`;
    nebulaArtCache = `<svg class="wm-world" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><linearGradient id="nbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#01020c"/><stop offset="1" stop-color="#1a2a6a"/></linearGradient></defs>
      <rect width="1000" height="300" fill="url(#nbg)"/>${neb}${st}${path}${land}
      <text x="500" y="34" text-anchor="middle" font-size="22" font-weight="800" fill="#cfe8ff" letter-spacing="6">NEBULA CORRIDOR · 성운 회랑</text></svg>`;
    return nebulaArtCache;
  }
  ui.worldArt = (art) => {
    if (art === 'abyss') return abyssArt();
    if (art === 'nebula') return nebulaArt();
    if (worldArtCache) return worldArtCache;
    const r = rng(42), INK = '#2b1d12';
    const f1 = v => v.toFixed(1);
    // 울퉁불퉁한 덩어리 (지역 바닥)
    const blobP = (cx, cy, rx, ry, n, j) => {
      const P = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 - j / 2 + r() * j; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
      let d = `M${f1((P[0][0] + P[n - 1][0]) / 2)} ${f1((P[0][1] + P[n - 1][1]) / 2)}`;
      P.forEach((p, i) => { const q = P[(i + 1) % n]; d += ` Q${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}`; });
      return d + 'Z';
    };
    const blob = (cx, cy, rx, ry, fill, o) => `<path d="${blobP(cx, cy, rx, ry, 14, 0.28)}" fill="${fill}" stroke="${INK}" stroke-opacity=".35" stroke-width="1.2"${o ? ` opacity="${o}"` : ''}/>`;
    // 부드러운 곡선 길 (Catmull-Rom → 베지어)
    const curve = P => { let d = `M${P[0][0]} ${P[0][1]}`; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
      d += ` C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}`; } return d; };
    // 작은 그림 도구 (잉크 외곽선 + 그늘 + 하이라이트)
    const tr = (x, y, s, c) => `<g><rect x="${f1(x - s * .1)}" y="${f1(y - s * .45)}" width="${f1(s * .2)}" height="${f1(s * .45)}" fill="#5a3a1e" stroke="${INK}" stroke-width=".6"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y - s * .7)}" r="${f1(s * .42)}" fill="${shade(c, -.25)}" stroke="${INK}" stroke-width=".8"/><circle cx="${f1(x - s * .08)}" cy="${f1(y - s * .76)}" r="${f1(s * .32)}" fill="${c}"/><circle cx="${f1(x - s * .16)}" cy="${f1(y - s * .86)}" r="${f1(s * .12)}" fill="${shade(c, .35)}"/></g>`;
    const pn = (x, y, s, c) => `<path d="M${f1(x)} ${f1(y - s)} L${f1(x + s * .38)} ${f1(y - s * .1)} L${f1(x - s * .38)} ${f1(y - s * .1)} Z" fill="${c}" stroke="${INK}" stroke-width=".7"/><path d="M${f1(x)} ${f1(y - s)} L${f1(x + s * .38)} ${f1(y - s * .1)} L${f1(x)} ${f1(y - s * .1)} Z" fill="${shade(c, -.3)}"/><rect x="${f1(x - 1)}" y="${f1(y - s * .1)}" width="2" height="${f1(s * .16)}" fill="#4a2e18"/>`;
    const mt = (x, y, w, h, c, snow) => `<path d="M${f1(x - w / 2)} ${y} L${x} ${f1(y - h)} L${f1(x + w / 2)} ${y} Z" fill="${c}" stroke="${INK}" stroke-width=".9"/><path d="M${x} ${f1(y - h)} L${f1(x + w / 2)} ${y} L${f1(x + w * .08)} ${y} Z" fill="${shade(c, -.32)}"/>` +
      (snow ? `<path d="M${f1(x - w * .14)} ${f1(y - h * .72)} L${x} ${f1(y - h)} L${f1(x + w * .14)} ${f1(y - h * .72)} L${f1(x + w * .05)} ${f1(y - h * .64)} L${f1(x - w * .03)} ${f1(y - h * .74)} Z" fill="${snow}"/>` : '');
    const hs = (x, y, w, h, wall, roof) => `<rect x="${f1(x - w / 2)}" y="${f1(y - h)}" width="${w}" height="${h}" fill="${wall}" stroke="${INK}" stroke-width=".8"/><path d="M${f1(x - w / 2 - 3)} ${f1(y - h)} L${x} ${f1(y - h - w * .55)} L${f1(x + w / 2 + 3)} ${f1(y - h)} Z" fill="${roof}" stroke="${INK}" stroke-width=".8"/>` +
      `<rect x="${f1(x - w * .15)}" y="${f1(y - h * .55)}" width="${f1(w * .3)}" height="${f1(h * .55)}" fill="#4a2e18"/><rect x="${f1(x - w * .42)}" y="${f1(y - h * .78)}" width="${f1(w * .2)}" height="${f1(h * .22)}" fill="#ffe08a"/>`;
    const cl = (x, y, s, o) => `<g opacity="${o || 1}"><ellipse cx="${x}" cy="${f1(y + s * .28)}" rx="${f1(s * 1.25)}" ry="${f1(s * .3)}" fill="#b9d4ea"/>${[[-.7, .05, .45], [-.25, -.2, .6], [.3, -.1, .55], [.8, .08, .4]].map(([dx, dy, k]) => `<circle cx="${f1(x + dx * s)}" cy="${f1(y + dy * s)}" r="${f1(k * s)}" fill="#fff" stroke="#9cbad6" stroke-width="1"/>`).join('')}<ellipse cx="${x}" cy="${f1(y + s * .14)}" rx="${f1(s * 1.15)}" ry="${f1(s * .26)}" fill="#fff"/></g>`;
    const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    const sc = (cx, cy, rx, ry) => { const a = r() * Math.PI * 2, k = Math.sqrt(r()); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; };   // 영역 안 임의 점
    const byY = arr => arr.sort((a, b) => a[0] - b[0]).map(a => a[1]).join('');   // 뒤(위)부터 그려 앞이 덮게

    // 지역 중심 (pins와 같은 자리)
    const R = { village: [470, 186], field1: [600, 222], field2: [745, 188], field3: [862, 118], field4: [335, 146], field5: [196, 214], field6: [112, 104], field7: [272, 64], field8: [470, 70], field9: [700, 46] };
    const LAND = 'M58 128 C70 66 180 40 300 42 C400 30 520 34 620 34 C760 30 900 46 948 112 C976 168 944 238 842 254 C700 274 520 266 380 264 C240 270 92 258 62 204 C48 176 50 150 58 128 Z';

    const g = [];
    // 바다 · 하늘
    g.push(`<defs><linearGradient id="wa_sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4ec"/><stop offset="1" stop-color="#bfe4f6"/></linearGradient>
      <linearGradient id="wa_parch" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3e2b4"/><stop offset=".5" stop-color="#e6cc92"/><stop offset="1" stop-color="#d8b878"/></linearGradient>
      <linearGradient id="wa_cliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5e38"/><stop offset="1" stop-color="#4a2e18"/></linearGradient>
      <radialGradient id="wa_lava" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff9a3a" stop-opacity=".55"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="wa_holy" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>
      <radialGradient id="wa_dark" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#b48cff" stop-opacity=".4"/><stop offset="1" stop-color="#b48cff" stop-opacity="0"/></radialGradient></defs>`);
    g.push(`<rect width="1000" height="300" fill="url(#wa_sea)"/>`);
    g.push(many(16, i => `<path d="M${f1(r() * 1000)} ${f1(20 + r() * 270)} q8 -3 16 0 t16 0" stroke="#fff" stroke-width="1" fill="none" opacity=".45"/>`));
    // 대륙 아래 절벽 (떠 있는 느낌) + 매달린 바위
    g.push(`<path d="${LAND}" transform="translate(0,20)" fill="url(#wa_cliff)" stroke="${INK}" stroke-width="1.4"/>`);
    g.push(many(14, i => { const x = 110 + i * 60 + r() * 20, y = 262 + Math.sin(i) * 6; return `<path d="M${f1(x - 12)} ${f1(y)} L${f1(x)} ${f1(y + 14 + r() * 14)} L${f1(x + 12)} ${f1(y)} Z" fill="#5a3a20" stroke="${INK}" stroke-width=".8"/>`; }));
    // 대륙 윗면 (풀밭)
    g.push(`<path d="${LAND}" fill="#8fcf62" stroke="${INK}" stroke-width="1.8"/>`);
    g.push(`<path d="${LAND}" fill="none" stroke="#c8ef8a" stroke-width="3" stroke-opacity=".6" transform="translate(0,-2) scale(1,1)"/>`);
    // 지역 바닥색
    g.push(blob(...R.field6, 100, 64, '#e4f4ff'), blob(...R.field7, 98, 40, '#5c4f72'), blob(...R.field8, 92, 44, '#7a4430'),
      blob(...R.field3, 92, 62, '#9a8466'), blob(...R.field2, 110, 56, '#3f8a46'), blob(...R.field1, 96, 40, '#b4e07a'),
      blob(...R.village, 72, 40, '#e8d6a6'), blob(...R.field4, 96, 52, '#e6a45e'), blob(...R.field5, 92, 46, '#4a6e5c'));

    // ---- 지역별 풍경 ----
    // 얼음 동굴 (field6): 눈 덮인 산 + 크리스털
    g.push(byY([...Array.from({ length: 6 }, (_, i) => { const x = 50 + i * 28 + r() * 10, y = 82 + r() * 26; return [y, mt(x, y, 44, 40 + r() * 16, '#cfe6f6', '#ffffff')]; }),
      ...Array.from({ length: 7 }, () => { const [x, y] = sc(124, 126, 60, 22); return [y, `<path d="M${f1(x)} ${f1(y - 16)} L${f1(x + 5)} ${f1(y)} L${f1(x - 5)} ${f1(y)} Z" fill="#7fd4ff" stroke="${INK}" stroke-width=".6"/><path d="M${f1(x)} ${f1(y - 16)} L${f1(x + 5)} ${f1(y)} L${f1(x)} ${f1(y)} Z" fill="#3aa8e8"/>`]; })]));
    g.push(`<path d="M92 118 Q112 98 132 118 Z" fill="#1a3048" stroke="${INK}" stroke-width="1"/>`);   // 동굴 입구
    // 망자의 성채 (field7): 성 + 보라 빛 + 비석 + 죽은 나무
    g.push(`<ellipse cx="${R.field7[0]}" cy="${R.field7[1] - 6}" rx="70" ry="34" fill="url(#wa_dark)"/>`);
    g.push(`<g stroke="${INK}" stroke-width=".9"><path d="M238 76 V44 H246 V36 L251 28 L256 36 V44 H264 V52 H280 V40 L286 30 L292 40 V52 H300 V76 Z" fill="#2e2440"/>` +
      `<path d="M286 30 L292 40 H280 Z M251 28 L256 36 H246 Z" fill="#6a3a9a"/></g><rect x="268" y="60" width="6" height="16" fill="#120c1c"/>${[[248, 50], [286, 48], [258, 62]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3" height="4" fill="#d8b8ff"/>`).join('')}`);
    g.push(many(6, i => { const [x, y] = sc(i < 3 ? 214 : 326, 72, 26, 12); return `<path d="M${f1(x - 3)} ${f1(y)} V${f1(y - 6)} Q${f1(x)} ${f1(y - 10)} ${f1(x + 3)} ${f1(y - 6)} V${f1(y)} Z" fill="#8a8298" stroke="${INK}" stroke-width=".6"/>`; }));
    g.push([[208, 58], [330, 56]].map(([x, y]) => `<path d="M${x} ${y + 14} V${y} M${x} ${y + 6} L${x - 7} ${y - 1} M${x} ${y + 3} L${x + 6} ${y - 3}" stroke="#2a2030" stroke-width="2" fill="none"/>`).join(''));
    // 용암 지대 (field8): 화산 + 용암 줄기 + 불티
    g.push(`<ellipse cx="${R.field8[0]}" cy="${R.field8[1] + 6}" rx="80" ry="34" fill="url(#wa_lava)"/>`);
    g.push(mt(430, 84, 50, 30, '#5a2e20') + mt(512, 86, 46, 26, '#5a2e20'));
    g.push(`<path d="M432 90 L462 40 L478 40 L510 90 Z" fill="#6a3424" stroke="${INK}" stroke-width="1.1"/><path d="M470 40 L478 40 L510 90 L486 90 Z" fill="#3e1c12"/>` +
      `<ellipse cx="470" cy="40" rx="9" ry="3" fill="#ffb03a" stroke="${INK}" stroke-width=".8"/>` +
      `<path d="M468 42 C462 56 476 64 466 78 C462 84 470 88 468 92" stroke="#ff6a1a" stroke-width="4" fill="none"/><path d="M468 42 C462 56 476 64 466 78 C462 84 470 88 468 92" stroke="#ffd06a" stroke-width="1.4" fill="none"/>` +
      `<circle cx="466" cy="26" r="8" fill="#5a4a4a" opacity=".55"/><circle cx="476" cy="16" r="6" fill="#6a5a5a" opacity=".45"/>` + many(10, () => `<circle cx="${f1(440 + r() * 60)}" cy="${f1(14 + r() * 30)}" r="1" fill="#ffb06a"/>`));
    // 하늘 신전 (field9): 구름 받침 + 빛 + 신전
    g.push(`<ellipse cx="700" cy="40" rx="80" ry="34" fill="url(#wa_holy)"/>` + cl(660, 56, 22) + cl(742, 58, 20) + cl(700, 62, 28));
    g.push(`<g stroke="${INK}" stroke-width=".8"><path d="M672 36 L700 20 L728 36 Z" fill="#ffe08a"/><rect x="674" y="36" width="52" height="4" fill="#f4e4a0"/>` +
      [678, 690, 702, 714].map(x => `<rect x="${x}" y="40" width="6" height="14" fill="#fffbe8"/>`).join('') + `<rect x="670" y="54" width="60" height="4" fill="#f4e4a0"/></g>` +
      `<path d="M690 58 L676 96 M710 58 L724 96" stroke="#fff6c8" stroke-width="3" opacity=".35"/>`);
    // 광산 (field3): 바위산 + 갱도 입구 + 레일 + 광석
    g.push(byY(Array.from({ length: 7 }, (_, i) => { const x = 806 + i * 20 + r() * 8, y = 92 + (i % 2) * 10 + r() * 8; return [y, mt(x, y, 46, 34 + r() * 18, '#a08868', i % 3 === 0 ? '#e8e0d0' : null)]; })));
    g.push(`<path d="M848 140 V124 Q862 110 876 124 V140 Z" fill="#1a120a" stroke="${INK}" stroke-width="1"/><path d="M846 140 V122 H850 V140 Z M874 140 V122 H878 V140 Z M844 120 H880 V124 H844 Z" fill="#7a5a32" stroke="${INK}" stroke-width=".6"/>` +
      `<path d="M862 140 L890 168 M870 140 L898 166" stroke="#5a4a3a" stroke-width="1.2"/>${many(5, i => `<path d="M${866 + i * 6} ${148 + i * 5} l6 -1" stroke="#7a5a32" stroke-width="1.6"/>`)}` +
      `<circle cx="862" cy="128" r="2.4" fill="#ffb070"/><path d="M900 132 l4 -8 l4 8 z M820 134 l3 -7 l3 7 z" fill="#7fe3ff" stroke="${INK}" stroke-width=".5"/>`);
    // 깊은 숲 (field2): 빽빽한 나무 (뒤에서 앞으로)
    g.push(byY(Array.from({ length: 26 }, () => { const [x, y] = sc(745, 192, 100, 46); return [y, r() < 0.4 ? pn(x, y, 20 + r() * 8, '#2f7a3a') : tr(x, y, 18 + r() * 8, ['#3f9a46', '#4aa84e', '#2f8a3e'][Math.floor(r() * 3)])]; })));
    // 들판 (field1): 꽃 + 작은 나무 + 풍차
    g.push(many(30, () => { const [x, y] = sc(600, 224, 84, 32); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.6" fill="${['#ff8ac0', '#fff36a', '#ffffff', '#ffb04a'][Math.floor(r() * 4)]}"/>`; }));
    g.push(byY([[214, tr(556, 214, 16, '#5ab85a')], [236, tr(648, 236, 14, '#5ab85a')], [206, tr(640, 206, 12, '#6ac86a')],
      [226, `<rect x="586" y="206" width="10" height="20" fill="#e8d6b0" stroke="${INK}" stroke-width=".8"/><path d="M584 206 L591 196 L598 206 Z" fill="#c0503a" stroke="${INK}" stroke-width=".8"/><path d="M591 202 l-12 -8 M591 202 l12 -8 M591 202 l-8 12 M591 202 l8 12" stroke="#5a3a1e" stroke-width="2"/>`]]));
    // 교관의 마을 (village): 광장 + 분수 + 집들
    g.push(`<ellipse cx="470" cy="190" rx="24" ry="10" fill="#d4bc88" stroke="${INK}" stroke-width=".8"/><ellipse cx="470" cy="188" rx="8" ry="3.4" fill="#7fd4ff" stroke="${INK}" stroke-width=".7"/><rect x="468.5" y="178" width="3" height="10" fill="#cfd8e0"/>`);
    g.push(byY([[170, hs(432, 170, 18, 14, '#f0e0b8', '#3f6fb0')], [168, hs(508, 168, 20, 15, '#efe2c4', '#a0432f')], [176, hs(456, 176, 14, 11, '#e8d6b0', '#5a8a3a')],
      [178, hs(488, 178, 14, 11, '#efe2c4', '#8a3a6a')], [208, hs(438, 208, 16, 12, '#efe2c4', '#c0703a')], [212, hs(504, 212, 18, 13, '#f0e0b8', '#3f6fb0')],
      [160, `<rect x="466" y="140" width="8" height="20" fill="#cfc0a0" stroke="${INK}" stroke-width=".8"/><path d="M464 140 L470 130 L476 140 Z" fill="#3f6fb0" stroke="${INK}" stroke-width=".8"/>`]]));
    // 협곡 (field4): 층층 바위 언덕 (메사)
    g.push(byY(Array.from({ length: 6 }, (_, i) => { const x = 280 + i * 22 + r() * 10, y = 136 + (i % 2) * 22 + r() * 6, w = 22 + r() * 12, h = 16 + r() * 12;
      return [y, `<path d="M${f1(x - w / 2)} ${f1(y)} L${f1(x - w / 2 + 3)} ${f1(y - h)} H${f1(x + w / 2 - 3)} L${f1(x + w / 2)} ${f1(y)} Z" fill="#d0844a" stroke="${INK}" stroke-width=".9"/><path d="M${f1(x - w / 2 + 1)} ${f1(y - h * .5)} H${f1(x + w / 2 - 1)}" stroke="#a8582e" stroke-width="2"/><path d="M${f1(x - w / 2 + 3)} ${f1(y - h)} H${f1(x + w / 2 - 3)}" stroke="#f2c08a" stroke-width="2"/>`]; })));
    g.push(`<path d="M300 176 Q330 160 372 172" stroke="#8a4a24" stroke-width="2.2" fill="none"/>`);
    // 늪 (field5): 물웅덩이 + 죽은 나무 + 안개
    g.push(blob(186, 218, 36, 12, '#2e5a4a') + blob(232, 206, 22, 8, '#2e5a4a') + `<ellipse cx="186" cy="216" rx="20" ry="4" fill="#7ac0a0" opacity=".5"/>`);
    g.push([[150, 210], [214, 230], [252, 222], [170, 196]].map(([x, y], i) => `<path d="M${x} ${y} V${y - 18} M${x} ${y - 10} L${x - 7} ${y - 16} M${x} ${y - 14} L${x + 6} ${y - 22}" stroke="#2a2a22" stroke-width="${2.2 - i * .2}" fill="none"/>`).join(''));
    g.push(`<rect x="120" y="200" width="150" height="8" rx="4" fill="#e0f0e8" opacity=".25"/><rect x="140" y="226" width="120" height="6" rx="3" fill="#e0f0e8" opacity=".22"/>`);

    // ---- 길 (점선) : 레벨 순서대로 마을 → 들판 → … → 하늘 신전 ----
    const route = [R.village, [540, 214], R.field1, [676, 214], R.field2, [820, 160], R.field3, [740, 128], [580, 134], R.field4, [262, 186], R.field5, [140, 160], R.field6, [190, 70], R.field7, [380, 82], R.field8, [590, 64], R.field9];
    const rd = curve(route);
    g.push(`<path d="${rd}" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="${rd}" fill="none" stroke="#f6e7bc" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${rd}" fill="none" stroke="#e0a83a" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 13"/>`);

    // ---- 가장자리 구름 · 나침반 · 제목 두루마리 · 양피지 틀 ----
    g.push(cl(40, 280, 46) + cl(130, 292, 34) + cl(960, 270, 44) + cl(880, 292, 30) + cl(980, 30, 34) + cl(30, 22, 28) + cl(560, 292, 30, .9) + cl(330, 290, 26, .9));
    g.push(`<g transform="translate(948 196)" stroke="${INK}" stroke-width=".8"><circle r="17" fill="#f3e2b4"/><circle r="13" fill="none" stroke-dasharray="2 2"/>` +
      `<path d="M0 -16 L4 0 L0 16 L-4 0 Z" fill="#c0503a"/><path d="M-16 0 L0 4 L16 0 L0 -4 Z" fill="#3a5a8a"/><path d="M0 -16 L4 0 L0 0 Z" fill="#7a2a1a"/>` +
      `<text y="-19" text-anchor="middle" font-size="8" font-weight="900" fill="${INK}" stroke="none">N</text></g>`);
    g.push(`<g transform="translate(22 250)"><path d="M0 6 Q-8 18 4 30 H14 V6 Z" fill="#c9a86a" stroke="${INK}" stroke-width="1"/><path d="M194 6 Q202 18 190 30 H180 V6 Z" fill="#c9a86a" stroke="${INK}" stroke-width="1"/>` +
      `<rect x="10" y="0" width="174" height="36" rx="3" fill="url(#wa_parch)" stroke="${INK}" stroke-width="1.4"/><rect x="15" y="4" width="164" height="28" rx="2" fill="none" stroke="#8a6a3a" stroke-width=".8"/>` +
      `<text x="97" y="20" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="17" font-weight="700" fill="#3a2410">Gatiz World</text>` +
      `<text x="97" y="30" text-anchor="middle" font-size="8.5" font-weight="700" fill="#6a4a22">가티즈 월드 · Lv 1 ~ 60</text></g>`);
    // 찢어진 양피지 틀 (바깥 사각형 − 안쪽 울퉁불퉁 사각형, evenodd)
    const tear = (x0, y0, x1, y1) => { let d = `M${x0} ${y0}`; const step = 14, J = () => f1(r() * 5);
      for (let x = x0 + step; x < x1; x += step) d += ` L${x} ${f1(y0 + +J())}`; d += ` L${x1} ${y0}`;
      for (let y = y0 + step; y < y1; y += step) d += ` L${f1(x1 - +J())} ${y}`; d += ` L${x1} ${y1}`;
      for (let x = x1 - step; x > x0; x -= step) d += ` L${x} ${f1(y1 - +J())}`; d += ` L${x0} ${y1}`;
      for (let y = y1 - step; y > y0; y -= step) d += ` L${f1(x0 + +J())} ${y}`; return d + 'Z'; };
    const inner = tear(9, 9, 991, 291);
    g.push(`<path d="M0 0 H1000 V300 H0 Z ${inner}" fill-rule="evenodd" fill="url(#wa_parch)"/><path d="${inner}" fill="none" stroke="#6a4a22" stroke-width="2"/><path d="${inner}" fill="none" stroke="#3a2410" stroke-width="5" stroke-opacity=".18" transform="translate(1.5,1.5)"/>`);
    g.push(`<rect x=".75" y=".75" width="998.5" height="298.5" fill="none" stroke="#6a4a22" stroke-width="1.5"/>`);

    worldArtCache = `<svg class="wm-world" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${g.join('')}</svg>`;
    return worldArtCache;
  };

  // ---------- 몬스터 그림 (게임 텍스처 그대로) ----------
  const imgCache = {};
  function mobImg(mid) {
    const k = 'mob_' + mid;
    if (imgCache[k] === undefined) { try { imgCache[k] = BW.game && BW.game.textures.exists(k) ? BW.game.textures.getBase64(k) : ''; } catch (e) { imgCache[k] = ''; } }
    return imgCache[k];
  }
  function playerImg() {
    const k = 'player_' + (S() ? S().job : 'warrior');
    if (imgCache[k] === undefined) { try { imgCache[k] = BW.game && BW.game.textures.exists(k) ? BW.game.textures.getBase64(k) : ''; } catch (e) { imgCache[k] = ''; } }
    return imgCache[k];
  }
  // 축척 그림: 실제 픽셀 크기 × k (모든 몬스터·캐릭터가 같은 k → 크기 비교가 정확)
  const SCALE = 0.5;
  function scaled(mid, k) {
    const D = BW.data.monsters[mid], src = mobImg(mid), w = Math.round((D.w || 48) * k);
    return src ? `<img src="${src}" style="width:${w}px" alt="">` : `<i class="mdot" style="background:${D.color};width:${w}px;height:${w}px"></i>`;
  }

  // ---------- 지도 창 ----------
  let mapSel = null, page = null;
  const W = () => BW.data.worlds.list;
  function entryLv(id) {
    let lv = 1;
    Object.values(BW.data.maps).forEach(m => m.portals.forEach(p => { if (p.to === id) lv = Math.max(lv, p.reqLv); }));
    return lv;
  }
  function danger(mobLv, myLv) {
    const g = mobLv - myLv;
    if (g <= -BW.data.balance.expPenaltyGap) return ['easy', '쉬움 (EXP 감소)'];
    if (g <= 0) return ['ok', '적정'];
    if (g <= 3) return ['hard', '도전'];
    return ['risk', '위험'];
  }
  // 바로가기 (DIR-020): 지도에서 고른 사냥터로 즉시 이동 — 도착 위치는 그 맵으로 들어가는 포털의 도착점
  function entryPoint(id) {
    if (id === 'village') return { x: 1100 };
    let best = null;
    Object.values(BW.data.maps).forEach(m => m.portals.forEach(p => { if (p.to === id && (!best || p.reqLv > best.reqLv)) best = p; }));
    return best ? { x: best.toX, y: best.toY } : { x: 140 };
  }
  function goBlock(id) {
    const st = S(), w = BW.world;
    if (!w) return '게임 화면에서만 이동할 수 있어요';
    if (w.M.arena || (BW.sys.raid && BW.sys.raid.current())) return '보스 원정 중에는 이동할 수 없어요';
    if (id === st.map) return '지금 있는 곳이에요';
    if (st.lv < entryLv(id)) return `Lv ${entryLv(id)}부터 갈 수 있어요`;
    const cost = (BW.data.balance.mapWarp || {}).steel || 0;
    if (st.steel < cost) return `${BW.data.items.currency.name}이 부족해요 (${U.fmt(cost)})`;
    return '';
  }
  const stars5 = n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
  const worldOf = id => Math.max(0, W().findIndex(w => w.maps.includes(id)));

  function bossCard(m) {
    const st = S();
    if (m === BW.data.maps.village) {   // 마을: 보스 원정 2종 (원정대장 바르크)
      const B = BW.data.bosses, DF = B.difficulties;
      return `<div class="wm-boss"><h5>👑 보스 원정 <small>마을 원정대장 바르크 · 하루 3회</small></h5>${Object.entries(B.list).map(([bid, b]) => {
        const src = mobImg(b.mob);
        return `<div class="wb-r">${src ? `<img src="${src}" style="width:72px" alt="">` : ''}<div><b>${esc(b.name)}</b><small>${esc(b.title)}</small>
          <table class="wb-t"><tr>${Object.entries(b.modes).map(([k, md]) => `<td><em style="color:${DF[k].color}">${esc(DF[k].name)}</em><br>Lv ${md.minLv}+<br><b>HP ${U.fmt(md.hp)}</b></td>`).join('')}</tr></table></div></div>`;
      }).join('')}</div>`;
    }
    const bid = m.spawns.map(s => s.mob).find(id => BW.data.monsters[id].boss); if (!bid) return '';
    const D = BW.data.monsters[bid], [cls, txt] = danger(D.lv, st.lv);
    const PAT = { slam: '내려찍기 — 착지 충격파 (점프로 회피)', charge: '돌진 — 웅크린 뒤 대시' };
    return `<div class="wm-boss"><h5>👑 BOSS <small>이 사냥터의 주인</small></h5>
      <div class="wb-main"><div class="wb-pic">${scaled(bid, 0.62)}</div>
        <div class="wb-info"><b>${esc(D.name)}</b> <small>Lv ${D.lv}</small> <span class="dg ${cls}">${txt}</span>
          <div class="wb-hp"><span>HP</span><b>${U.fmt(D.hp)}</b></div><div class="wb-bar"><i></i></div>
          <div class="wb-s">공격 ${U.fmt(D.atk)} · 방어 ${D.def}${D.defRate ? ` · 방어율 ${Math.round(D.defRate * 100)}%` : ''} · EXP ${U.fmt(D.exp)}${D.respawn ? ` · 재등장 ${D.respawn}초` : ''}</div>
          ${D.pattern ? `<div class="wb-s pat">패턴: ${esc(PAT[D.pattern] || D.pattern)}</div>` : ''}</div></div></div>`;
  }

  ui.registerWindow('map', {
    title: '월드 지도', key: 'map', cls: 'w-map',
    render() {
      const st = S(), maps = BW.data.maps, here = st.map;
      if (page == null) page = worldOf(here);
      const WD = W()[page] || W()[0];
      const nav = `<div class="wm-nav"><button data-a="wpg" data-d="-1" ${page > 0 ? '' : 'disabled'}>◀ 이전 세계</button>
        <div class="wm-wt"><small>${esc(WD.en)} · ${page + 1} / ${W().length}</small><b>${esc(WD.name)}</b><span>Lv ${WD.lv[0]} ~ ${WD.lv[1]}</span></div>
        <button data-a="wpg" data-d="1" ${page < W().length - 1 ? '' : 'disabled'}>다음 세계 ▶</button></div>`;
      if (WD.status !== 'open') {
        return `<div class="wm">${nav}<div class="wm-stage soon"><div class="wm-bg">${ui.worldArt(WD.art)}</div>
          <div class="wm-soon"><b>🛠 개발 예정</b><p>${esc(WD.desc)}</p><p class="tip">Lv 60을 넘는 신규 세계관은 업데이트로 계속 추가됩니다 · 지금은 가티즈 월드 · 심연 세계에서 모험하세요</p></div></div></div>`;
      }
      const ids = WD.maps.filter(id => maps[id]);
      const sel = mapSel && maps[mapSel] && ids.includes(mapSel) ? mapSel : (ids.includes(here) ? here : ids[0]);
      const pins = ids.map(id => { const p = WD.pins[id]; if (!p) return ''; const lock = st.lv < entryLv(id);
        return `<button class="wm-pin${id === sel ? ' sel' : ''}${id === here ? ' here' : ''}${lock ? ' lock' : ''}" style="left:${p[0]}%;top:${p[1]}%" data-a="msel" data-id="${id}" title="${esc(maps[id].name)}"><i></i><span>${esc(maps[id].name)}</span></button>`; }).join('');
      const cards = ids.map(id => {
        const m = maps[id], lock = st.lv < entryLv(id), rec = id !== 'village' && st.lv >= m.lv[0] && st.lv <= m.lv[1];
        return `<div class="wm-node${id === sel ? ' sel' : ''}${lock ? ' lock' : ''}" data-a="msel" data-id="${id}">
          <div class="wm-pic">${ui.mapArt(id, lock)}${id === here ? '<i class="wm-here">● 현재 위치</i>' : ''}${rec ? '<i class="wm-rec">추천</i>' : ''}${lock ? `<i class="wm-lock">🔒 Lv ${entryLv(id)}</i>` : ''}</div>
          <b>${esc(m.name)}</b><small>Lv ${m.lv[0]}~${m.lv[1]} · <span class="st">${id === 'village' ? '안전 지대' : stars5(m.stars || 0)}</span></small></div>`;
      }).join('');
      const m = maps[sel];
      const cnt = {}; m.spawns.forEach(sp => { cnt[sp.mob] = (cnt[sp.mob] || 0) + sp.n; });
      const mids = Object.keys(cnt).sort((a, b) => BW.data.monsters[a].lv - BW.data.monsters[b].lv);
      const pImg = playerImg();
      const lineup = mids.length ? `<div class="wm-scale"><div class="ws-row">${pImg ? `<div class="ws-m me"><img src="${pImg}" style="width:${Math.round(48 * SCALE)}px" alt=""><small>나</small></div>` : ''}${mids.map(mid => `<div class="ws-m${BW.data.monsters[mid].boss ? ' boss' : ''}">${scaled(mid, SCALE)}<small>${esc(BW.data.monsters[mid].name)}</small></div>`).join('')}</div>
        <div class="ws-cap">실제 크기 비율 (축척 1:${Math.round(1 / SCALE)}) · 맨 왼쪽 = 내 캐릭터 키</div></div>` : '';
      const mobRows = mids.map(mid => {
        const D = BW.data.monsters[mid], [cls, txt] = danger(D.lv, st.lv), src = mobImg(mid);
        return `<tr><td class="wm-mn">${src ? `<span class="tm"><img src="${src}" alt=""></span>` : `<i class="mdot" style="background:${D.color}"></i>`}${esc(D.name)}${D.boss ? ' <em class="boss">BOSS</em>' : ''}</td><td>Lv ${D.lv}</td><td>${U.fmt(D.hp)}</td><td>${D.atk}</td><td>${D.boss ? '1' : cnt[mid]}</td><td class="dg ${cls}">${txt}</td></tr>`;
      }).join('');
      const recRows = ids.filter(id => id !== 'village').map(id => {
        const mm = maps[id], on = st.lv >= mm.lv[0] && st.lv <= mm.lv[1];
        return `<tr class="${on ? 'on' : ''}"><td>Lv ${mm.lv[0]} ~ ${mm.lv[1]}</td><td>${esc(mm.name)}</td><td>${stars5(mm.stars || 0)}</td><td>${on ? '◀ 지금 내 레벨' : ''}</td></tr>`;
      }).join('');
      const bgm = (BW.data.audio.mapBgm[sel] || '').toUpperCase();
      return `<div class="wm">${nav}
        <div class="wm-stage full"><div class="wm-bg">${ui.worldArt(WD.art)}</div><div class="wm-pins">${pins}</div></div>
        <div class="wm-route">${cards}</div>
        <div class="wm-body">
          <div class="wm-det"><div class="wm-dh"><div class="wm-big">${ui.mapArt(sel)}</div><div><h4>${esc(m.name)}</h4><small class="wm-lv">권장 Lv ${m.lv[0]}~${m.lv[1]} · 입장 Lv ${entryLv(sel)}</small>
            ${(() => { const why = goBlock(sel), cost = (BW.data.balance.mapWarp || {}).steel || 0; return `<div class="wm-go"><button class="pri" data-a="mgo" data-id="${sel}" ${why ? 'disabled' : ''}>🚀 바로가기${cost ? ` · ◆${U.fmt(cost)}` : ''}</button>${why ? `<small>${esc(why)}</small>` : '<small>누르면 이 맵으로 바로 이동</small>'}</div>`; })()}
            <p>${esc(m.desc || '')}</p><p class="mood">분위기: ${esc(m.mood || '')}${bgm ? ` · BGM ${esc(bgm)}` : ''}</p></div></div>
            ${lineup}
            ${mobRows ? `<table class="wm-t"><thead><tr><th>출현 몬스터</th><th>레벨</th><th>HP</th><th>공격</th><th>수</th><th>내 기준 난이도</th></tr></thead><tbody>${mobRows}</tbody></table>` : '<div class="empty">몬스터가 없는 안전 지대입니다 · 상점 · 전직 · 퀘스트 · 펫 · 보스 원정</div>'}
          </div>
          <div class="wm-side">${bossCard(m)}
            <div class="wm-recbox"><h4>Lv별 권장 사냥터 <small>내 레벨 ${st.lv}</small></h4><table class="wm-t"><tbody>${recRows}</tbody></table>
            <p class="tip">난이도: 쉬움(EXP 감소) · 적정 · 도전(+1~3) · 위험(+4 이상)</p></div></div>
        </div></div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      if (b.dataset.a === 'mgo') {
        const id = b.dataset.id, why = goBlock(id);
        if (why) { BW.bus.emit('toast', why, 'warn'); return; }
        const cost = (BW.data.balance.mapWarp || {}).steel || 0;
        if (cost) { S().steel -= cost; BW.bus.emit('stats'); }
        const p = entryPoint(id);
        ui.closeAll(); ui.sfx('portal');
        BW.world.leaving = false; BW.world.changeMap(id, p.x, p.y);
        BW.bus.emit('toast', `${BW.data.maps[id].name}(으)로 이동`, 'ok');
        return;
      }
      if (b.dataset.a === 'msel') { mapSel = b.dataset.id; ui.sfx('ui'); ui.rerender(['map']); }
      if (b.dataset.a === 'wpg') { page = Math.max(0, Math.min(W().length - 1, page + +b.dataset.d)); mapSel = null; ui.sfx('ui'); ui.rerender(['map']); }
    },
    onOpen() { mapSel = null; page = null; }
  });
})();
