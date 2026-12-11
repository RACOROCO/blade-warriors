// =============================================================
// icons.js — 스킬 대표 일러스트 (SVG 도형 그림, 48×48)
// 왜 SVG? 그림 파일 없이 코드만으로 선명하고, 휴대폰 단일 파일 빌드에도 그대로 들어간다.
// v0.5에서 픽셀아트 아이콘으로 바꿀 때는 이 표의 값만 <image>로 바꾸면 된다.
// =============================================================
(function () {
  // 공통 조각
  const glow = c => `<defs><radialGradient id="g" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="#02101f" stop-opacity="1"/></radialGradient></defs><rect width="48" height="48" rx="8" fill="url(#g)"/>`;
  const sword = (x, y, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -18 L3 -14 L3 8 L-3 8 L-3 -14 Z" fill="${c || '#eaf6ff'}" stroke="#7fa8c8" stroke-width=".8"/><rect x="-7" y="8" width="14" height="3" rx="1.5" fill="#ffc14d"/><rect x="-1.6" y="11" width="3.2" height="7" fill="#8a5a2a"/></g>`;
  const arrow = (x, y, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-17" y="-1.2" width="28" height="2.4" fill="#d9b98a"/><path d="M11 -5 L19 0 L11 5 Z" fill="${c || '#eaf6ff'}"/><path d="M-17 -1 L-21 -5 L-14 -1 Z M-17 1 L-21 5 L-14 1 Z" fill="#ff7a59"/></g>`;
  const star = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="${c || '#dfe8f5'}" stroke="#4a5a78" stroke-width="1"/><circle r="2.2" fill="#2a3448"/></g>`;
  const fist = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-8" width="18" height="15" rx="5" fill="${c || '#ffc14d'}" stroke="#7a5000" stroke-width="1.2"/><path d="M-9 -2 H9 M-3 -8 V-2 M3 -8 V-2" stroke="#7a5000" stroke-width="1.2"/><rect x="-6" y="7" width="12" height="6" rx="2" fill="#8a643c"/></g>`;
  const bolt = (c) => `<path d="M27 4 L13 26 L22 26 L17 44 L35 18 L25 18 L31 4 Z" fill="${c || '#ffe14d'}" stroke="#fff6b0" stroke-width="1.2" stroke-linejoin="round"/>`;

  const ICONS = {
    // ---------- 검사 ----------
    w_basic: () => glow('#ff7a59') + sword(24, 25, 35) + `<path d="M8 36 Q22 30 38 10" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`,
    w_power: () => glow('#ffd34d') + sword(24, 22, 0) + `<path d="M10 40 L38 40" stroke="#ffd34d" stroke-width="3"/><path d="M14 40 L10 33 M34 40 L38 33 M24 40 L24 31" stroke="#fff3b0" stroke-width="2"/>`,
    w_iron: () => glow('#7fe3ff') + `<path d="M24 6 L39 12 L37 28 Q34 38 24 43 Q14 38 11 28 L9 12 Z" fill="#9ad8ff" stroke="#e8fbff" stroke-width="2"/><path d="M24 12 L33 16 L31 28 Q29 34 24 37 Q19 34 17 28 L15 16 Z" fill="#3a78b8"/><path d="M24 16 V33 M18 23 H30" stroke="#d8f6ff" stroke-width="2.5"/>`,
    w_storm: () => glow('#7fe3ff') + `<path d="M8 30 Q24 2 40 22" stroke="#bff3ff" stroke-width="3" fill="none"/><path d="M8 38 Q26 14 42 32" stroke="#7fe3ff" stroke-width="2.5" fill="none"/>` + sword(28, 26, 55, '#d8f6ff'),
    w_mastery: () => glow('#ff7a59') + sword(19, 25, -25) + sword(29, 25, 25) + `<circle cx="24" cy="9" r="4" fill="#ffd34d"/>`,
    // ---------- 법사 ----------
    m_basic: () => glow('#9b7bff') + `<circle cx="24" cy="24" r="9" fill="#c9b6ff"/><circle cx="24" cy="24" r="14" fill="none" stroke="#9b7bff" stroke-width="2" opacity=".7"/><circle cx="21" cy="21" r="3" fill="#fff"/>`,
    m_energy: () => glow('#7fe3ff') + `<path d="M6 28 L28 28" stroke="#7fe3ff" stroke-width="4" opacity=".5"/><circle cx="32" cy="26" r="9" fill="#bff3ff"/><circle cx="32" cy="26" r="5" fill="#fff"/><path d="M10 20 L22 20 M12 34 L24 34" stroke="#d8f6ff" stroke-width="2"/>`,
    m_guard: () => glow('#4d8bff') + `<circle cx="24" cy="24" r="15" fill="none" stroke="#a8c4ff" stroke-width="3"/><circle cx="24" cy="24" r="10" fill="#4d8bff" opacity=".55"/><path d="M24 15 L27 22 L34 22 L28 27 L30 34 L24 30 L18 34 L20 27 L14 22 L21 22 Z" fill="#e8f0ff"/>`,
    m_arc: () => glow('#ffe14d') + bolt() + `<circle cx="10" cy="40" r="3" fill="#fff6b0"/><circle cx="40" cy="38" r="2.5" fill="#fff6b0"/>`,
    m_amp: () => glow('#9b7bff') + `<path d="M24 6 L24 42" stroke="#8a5a2a" stroke-width="4"/><circle cx="24" cy="10" r="7" fill="#c9b6ff" stroke="#fff" stroke-width="1.5"/><path d="M10 30 L16 24 L16 28 L22 28 L22 32 L16 32 L16 36 Z M38 30 L32 24 L32 28 L26 28 L26 32 L32 32 L32 36 Z" fill="#ffd34d"/>`,
    // ---------- 궁수 ----------
    a_basic: () => glow('#5fe08a') + `<path d="M14 6 Q34 24 14 42" stroke="#c9a87a" stroke-width="3.5" fill="none"/><path d="M14 6 L14 42" stroke="#eaf6ff" stroke-width="1"/>` + arrow(26, 24, 0),
    a_double: () => glow('#5fe08a') + arrow(25, 17, -8) + arrow(25, 31, 8),
    a_focus: () => glow('#ffd34d') + `<circle cx="24" cy="24" r="15" fill="none" stroke="#ffd34d" stroke-width="2.5"/><circle cx="24" cy="24" r="8" fill="none" stroke="#fff3b0" stroke-width="2"/><circle cx="24" cy="24" r="3" fill="#ff5c7a"/><path d="M24 4 V12 M24 36 V44 M4 24 H12 M36 24 H44" stroke="#ffd34d" stroke-width="2.5"/>`,
    a_pierce: () => glow('#7fe3ff') + `<path d="M4 24 H44" stroke="#7fe3ff" stroke-width="5" opacity=".35"/>` + arrow(26, 24, 0, '#bff3ff') + `<circle cx="16" cy="24" r="5" fill="none" stroke="#d8f6ff" stroke-width="1.5"/><circle cx="30" cy="24" r="7" fill="none" stroke="#d8f6ff" stroke-width="1.2" opacity=".7"/>`,
    a_eye: () => glow('#5fe08a') + `<path d="M5 24 Q24 6 43 24 Q24 42 5 24 Z" fill="#eaf6ff"/><circle cx="24" cy="24" r="8" fill="#2f8f5a"/><circle cx="24" cy="24" r="3.5" fill="#02101f"/><circle cx="21.5" cy="21.5" r="2" fill="#fff"/>`,
    // ---------- 해적 ----------
    p_basic: () => glow('#ffc14d') + fist(18, 24, 1) + `<path d="M30 14 Q38 24 30 34 M35 10 Q45 24 35 38" stroke="#fff3b0" stroke-width="2.5" fill="none"/>`,
    p_dash: () => glow('#ffd34d') + fist(28, 18, 1, '#ffd34d') + `<path d="M6 34 H22 M4 28 H18 M8 40 H24" stroke="#fff3b0" stroke-width="2.5"/><path d="M28 30 L28 44" stroke="#ffd34d" stroke-width="3"/>`,
    p_buff: () => glow('#ff7a59') + fist(24, 26, 1.15, '#ff9b5d') + `<path d="M24 4 L27 11 L21 11 Z M8 14 L14 17 L9 20 Z M40 14 L34 17 L39 20 Z" fill="#ffd34d"/>`,
    p_tornado: () => glow('#7fe3ff') + `<path d="M8 10 H40 M11 18 H37 M15 26 H33 M19 34 H29 M22 41 H26" stroke="#bff3ff" stroke-width="3.5" stroke-linecap="round"/><path d="M8 10 Q2 22 15 26" stroke="#7fe3ff" stroke-width="2" fill="none"/>`,
    p_iron: () => glow('#9ad8ff') + fist(24, 24, 1.2, '#c8d4e0') + `<path d="M13 16 H35" stroke="#fff" stroke-width="1.5" opacity=".7"/>`,
    // ---------- 도적 ----------
    t_basic: () => glow('#ff5fb0') + star(24, 24, 1.3),
    t_lucky: () => glow('#ffd34d') + star(16, 18, 0.9, '#ffe9a8') + star(31, 30, 0.9, '#ffe9a8') + `<text x="36" y="16" font-size="12" font-weight="900" fill="#ffd34d" font-family="sans-serif">7</text>`,
    t_haste: () => glow('#5cf2c0') + `<path d="M14 34 L14 20 Q14 14 20 14 L26 14 L26 30 L36 32 Q38 38 34 38 L14 38 Z" fill="#c9a87a"/><path d="M26 16 Q38 8 44 14 Q36 16 30 22 Z M26 22 Q36 18 42 24 Q34 25 28 28 Z" fill="#d8fff0"/><path d="M2 24 H10 M4 30 H11" stroke="#5cf2c0" stroke-width="2"/>`,
    t_shadow: () => glow('#5d3a8a') + star(28, 26, 1.1, '#8a6ac8') + star(20, 22, 1.1, '#5d4a88') + `<path d="M4 34 H14 M6 40 H18" stroke="#c9b6ff" stroke-width="2" opacity=".7"/>`,
    t_vital: () => glow('#ff5fb0') + `<path d="M24 41 L9 26 Q3 18 10 12 Q17 7 24 15 Q31 7 38 12 Q45 18 39 26 Z" fill="#ff5c7a"/>` + `<path d="M36 6 L18 32" stroke="#eaf6ff" stroke-width="3"/><path d="M15 36 L18 32 L21 34 Z" fill="#8a5a2a"/>`
  };

  // 스킬 ID → <svg> 문자열. 없는 ID면 이름 두 글자를 보여 준다
  BW.ui.skillIcon = (id, fallbackText) => {
    const f = ICONS[id];
    if (!f) return `<span class="ico-txt">${BW.util.esc(fallbackText || '?')}</span>`;
    // 같은 페이지에 그라데이션 id가 겹치지 않게 아이콘마다 고유 id를 붙인다
    const uid = 'g' + Math.random().toString(36).slice(2, 8);
    return `<svg class="skico" viewBox="0 0 48 48">${f().replace(/id="g"/g, `id="${uid}"`).replace(/url\(#g\)/g, `url(#${uid})`)}</svg>`;
  };
})();
