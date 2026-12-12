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
    t_vital: () => glow('#ff5fb0') + `<path d="M24 41 L9 26 Q3 18 10 12 Q17 7 24 15 Q31 7 38 12 Q45 18 39 26 Z" fill="#ff5c7a"/>` + `<path d="M36 6 L18 32" stroke="#eaf6ff" stroke-width="3"/><path d="M15 36 L18 32 L21 34 Z" fill="#8a5a2a"/>`,

    // ==================== 2차 전직 스킬 (2026-12-12 DIR-018) ====================
    // 공통: 금빛 테두리 + 오른쪽 위 'Ⅱ' 문장 → 한눈에 2차 스킬로 보이게 · 위·아래 층 공격은 세로 기둥 모양으로 그림
    // ---------- 검사 ----------
    w_skyrend: () => glow('#ffc94a') + `<path d="M24 2 V46" stroke="#fff3b0" stroke-width="7" opacity=".3"/>` + sword(24, 24, 0, '#fff8e0') + `<path d="M8 10 Q24 18 40 10 M8 38 Q24 30 40 38" stroke="#ffc94a" stroke-width="2.5" fill="none"/>` + T2(),
    w_quake: () => glow('#ff6a2a') + `<rect x="4" y="34" width="40" height="8" fill="#6a3a1a"/><path d="M10 34 L14 22 L18 34 M22 34 L26 14 L30 34 M33 34 L37 24 L41 34" fill="#ffae42" stroke="#fff1d6" stroke-width="1"/><path d="M24 4 V12" stroke="#fff1d6" stroke-width="3"/>` + T2(),
    w_lord: () => glow('#ffc94a') + `<path d="M10 30 L10 16 L17 23 L24 12 L31 23 L38 16 L38 30 Z" fill="#ffd34d" stroke="#fff3b0" stroke-width="1.5"/><rect x="10" y="30" width="28" height="6" fill="#c8901a"/>` + sword(24, 32, 0, '#eaf6ff') + T2(),
    // ---------- 법사 ----------
    m_starfall: () => glow('#a98bff') + [[12, 10], [26, 6], [36, 16]].map(([x, y]) => `<path d="M${x} ${y} L${x - 6} ${y + 22}" stroke="#c9b6ff" stroke-width="2.5" opacity=".7"/>` + star(x, y, 0.55, '#fff4ff')).join('') + `<ellipse cx="22" cy="40" rx="14" ry="3" fill="#4fd8ff" opacity=".6"/>` + T2(),
    m_vortex: () => glow('#6a3aff') + `<circle cx="24" cy="24" r="16" fill="none" stroke="#a98bff" stroke-width="2.5" stroke-dasharray="14 6"/><circle cx="24" cy="24" r="10" fill="none" stroke="#4fd8ff" stroke-width="2.5" stroke-dasharray="9 5"/><circle cx="24" cy="24" r="4.5" fill="#05030c" stroke="#f4eeff" stroke-width="1.5"/>` + T2(),
    m_astral: () => glow('#4fd8ff') + `<path d="M10 34 L18 14 L30 20 L38 10 M18 14 L22 38 L30 20" stroke="#bff3ff" stroke-width="1.5" fill="none"/>` + [[10, 34], [18, 14], [30, 20], [38, 10], [22, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" fill="#fff"/>`).join('') + T2(),
    // ---------- 궁수 ----------
    a_rain: () => glow('#6dffb4') + arrow(12, 22, 90, '#effff6') + arrow(24, 18, 90, '#effff6') + arrow(36, 24, 90, '#effff6') + `<path d="M6 42 H42" stroke="#2fc8ff" stroke-width="2.5"/>` + T2(),
    a_skypierce: () => glow('#2fc8ff') + `<rect x="19" y="2" width="10" height="44" fill="#bff3ff" opacity=".35"/>` + arrow(24, 24, -90, '#ffffff') + `<circle cx="24" cy="24" r="8" fill="none" stroke="#6dffb4" stroke-width="2"/>` + T2(),
    a_hawk: () => glow('#6dffb4') + `<path d="M4 22 Q14 12 24 20 Q34 12 44 22 Q34 18 28 26 L24 34 L20 26 Q14 18 4 22 Z" fill="#c9a87a" stroke="#fff3d6" stroke-width="1"/><circle cx="24" cy="22" r="2.4" fill="#ffd34d"/>` + T2(),
    // ---------- 해적 ----------
    p_surge: () => glow('#ffae42') + `<path d="M4 38 Q12 30 20 38 T36 38 T52 38" stroke="#2fc8ff" stroke-width="3" fill="none"/>` + bolt('#ffd34d') + T2(),
    p_depth: () => glow('#2a6aff') + `<rect x="4" y="30" width="40" height="14" fill="#123a6a"/><circle cx="24" cy="36" r="7" fill="#1a1a1a" stroke="#ffae42" stroke-width="2"/><path d="M24 29 V22 M24 22 L28 18" stroke="#ff4a2a" stroke-width="2.5"/><path d="M14 18 V8 M34 18 V8 M24 14 V4" stroke="#bff3ff" stroke-width="2" opacity=".7"/>` + T2(),
    p_captain: () => glow('#ff4a2a') + `<path d="M8 26 Q24 10 40 26 Z" fill="#2a1a10" stroke="#ffae42" stroke-width="1.5"/><rect x="8" y="26" width="32" height="5" rx="2" fill="#ffae42"/><circle cx="24" cy="20" r="3.5" fill="#fff1d6"/><path d="M21 34 L27 40 M27 34 L21 40" stroke="#fff1d6" stroke-width="2.5"/>` + T2(),
    // ---------- 도적 ----------
    t_brand: () => glow('#6a3aff') + `<circle cx="24" cy="24" r="15" fill="none" stroke="#d27bff" stroke-width="2"/><path d="M24 11 L27 21 L37 24 L27 27 L24 37 L21 27 L11 24 L21 21 Z" fill="#2a1440" stroke="#fbefff" stroke-width="1.5"/><circle cx="24" cy="24" r="3" fill="#ff4dd2"/>` + T2(),
    t_bladerain: () => glow('#d27bff') + [10, 20, 30, 38].map((x, i) => `<g transform="translate(${x} ${14 + (i % 2) * 10}) rotate(180)"><path d="M0 -9 L2.5 -5 L2.5 6 L-2.5 6 L-2.5 -5 Z" fill="#fbefff"/><rect x="-4" y="6" width="8" height="2" fill="#6a3aff"/></g>`).join('') + `<path d="M4 42 H44" stroke="#d27bff" stroke-width="2"/>` + T2(),
    t_night: () => glow('#2a1440') + `<path d="M30 8 A16 16 0 1 0 40 32 A12 12 0 1 1 30 8 Z" fill="#fbefff"/>` + star(16, 34, 0.5, '#d27bff') + star(12, 14, 0.35, '#ffffff') + T2(),
    // ---------- 3차 스킬 (DIR-021): 하늘색 테두리 + 'Ⅲ' 배지 · 하이퍼는 붉은 테두리 ----------
    w_chain: () => glow('#ffc94a') + [-40, 0, 40].map(r => sword(24, 25, r, '#fff8e0')).join('') + `<path d="M6 40 Q24 30 42 40" stroke="#ffc94a" stroke-width="2" fill="none"/>` + T3(),
    w_ward: () => glow('#ffd34d') + `<ellipse cx="24" cy="40" rx="17" ry="4" fill="none" stroke="#ffd34d" stroke-width="2"/>` + sword(24, 22, 180, '#fff8e0') + `<path d="M24 4 V10" stroke="#fff" stroke-width="2"/>` + T3(),
    w_awaken: () => glow('#ff9a3a') + `<circle cx="24" cy="24" r="14" fill="none" stroke="#ffe07a" stroke-width="2.5"/>` + sword(24, 24, 0, '#ffffff') + `<path d="M24 4 L26 9 L22 9 Z M24 44 L26 39 L22 39 Z M4 24 L9 22 L9 26 Z M44 24 L39 22 L39 26 Z" fill="#ffe07a"/>` + T3(),
    w_ender: () => glow('#ff6a2a') + `<path d="M24 2 V46" stroke="#fff3b0" stroke-width="9" opacity=".35"/><path d="M24 2 V46" stroke="#ffffff" stroke-width="3"/><path d="M6 14 L42 34 M6 34 L42 14" stroke="#ffc94a" stroke-width="2" opacity=".7"/>` + T3(true),
    w_saint: () => glow('#ffd34d') + sword(17, 26, -20, '#fff8e0') + sword(31, 26, 20, '#fff8e0') + `<circle cx="24" cy="9" r="6" fill="none" stroke="#ffe07a" stroke-width="2.5"/>` + T3(),
    m_beam: () => glow('#4fd8ff') + `<path d="M4 24 H44" stroke="#4fd8ff" stroke-width="10" opacity=".35"/><path d="M4 24 H44" stroke="#ffffff" stroke-width="3.5"/><circle cx="8" cy="24" r="6" fill="#c9b6ff"/>` + T3(),
    m_tower: () => glow('#8a6aff') + `<path d="M24 4 L33 20 L24 40 L15 20 Z" fill="#b48cff" stroke="#f4eeff" stroke-width="1.5"/><path d="M24 8 L28 20 L24 32 L20 20 Z" fill="#e8dcff"/><ellipse cx="24" cy="43" rx="12" ry="3" fill="#4fd8ff" opacity=".7"/>` + T3(),
    m_nebula: () => glow('#5a6aff') + `<circle cx="24" cy="24" r="16" fill="#b070ff" opacity=".3"/><path d="M24 8 Q34 24 24 40 Q14 24 24 8 Z" fill="#cfe8ff"/><path d="M8 24 Q24 34 40 24 Q24 14 8 24 Z" fill="#9ad8ff" opacity=".8"/><circle cx="24" cy="24" r="4" fill="#fff"/>` + T3(),
    m_bigbang: () => glow('#ff70c0') + `<circle cx="24" cy="24" r="16" fill="#ff9ad8" opacity=".35"/><circle cx="24" cy="24" r="9" fill="#ffffff"/>` + [0, 45, 90, 135].map(r => `<path d="M24 2 L26 18 L22 18 Z" fill="#cfe8ff" transform="rotate(${r} 24 24)"/><path d="M24 46 L26 30 L22 30 Z" fill="#cfe8ff" transform="rotate(${r} 24 24)"/>`).join('') + T3(true),
    m_sage: () => glow('#4fd8ff') + `<circle cx="24" cy="24" r="15" fill="none" stroke="#9ad8ff" stroke-width="2"/><circle cx="24" cy="24" r="8" fill="none" stroke="#c9b6ff" stroke-width="2"/>` + star(24, 24, 0.6, '#ffffff') + T3(),
    a_storm: () => glow('#6dffb4') + [14, 22, 30].map((y, i) => arrow(22 + i * 3, y, 0, '#effff6')).join('') + `<path d="M4 38 H44" stroke="#6dffb4" stroke-width="2"/>` + T3(),
    a_ballista: () => glow('#2fc8ff') + `<rect x="8" y="30" width="30" height="5" fill="#6a5a3a"/><path d="M30 14 Q40 24 30 34" stroke="#c9a87a" stroke-width="3" fill="none"/>` + arrow(22, 24, 0, '#6dffb4') + `<circle cx="13" cy="38" r="3" fill="#3a4a5a"/><circle cx="33" cy="38" r="3" fill="#3a4a5a"/>` + T3(),
    a_stareye: () => glow('#6dffb4') + `<path d="M4 24 Q24 6 44 24 Q24 42 4 24 Z" fill="#0a2a1a" stroke="#6dffb4" stroke-width="2"/><circle cx="24" cy="24" r="7" fill="#6dffb4"/><circle cx="24" cy="24" r="3" fill="#ffffff"/>` + T3(),
    a_meteor: () => glow('#ffd34d') + [[14, 10], [26, 6], [36, 14]].map(([x, y]) => `<path d="M${x + 8} ${y - 6} L${x - 6} ${y + 22}" stroke="#fff3b0" stroke-width="3"/><circle cx="${x - 6}" cy="${y + 22}" r="3.5" fill="#ffffff"/>`).join('') + T3(true),
    a_ace: () => glow('#2fc8ff') + `<circle cx="24" cy="24" r="15" fill="none" stroke="#6dffb4" stroke-width="2"/><circle cx="24" cy="24" r="8" fill="none" stroke="#6dffb4" stroke-width="2"/>` + arrow(24, 24, -45, '#ffffff') + T3(),
    p_rush: () => glow('#ffae42') + fist(18, 20, 0.8) + fist(30, 30, 0.8) + `<path d="M6 12 L14 16 M4 26 L12 26 M40 18 L46 14" stroke="#fff1a0" stroke-width="2.5"/>` + T3(),
    p_anchor: () => glow('#ffae42') + `<path d="M24 6 V38 M14 14 H34" stroke="#cfd8e0" stroke-width="4"/><path d="M10 28 Q24 46 38 28" stroke="#cfd8e0" stroke-width="4" fill="none"/><path d="M30 6 L22 18 L28 18 L22 28" stroke="#fff1a0" stroke-width="2" fill="none"/>` + T3(),
    p_admiral: () => glow('#ff4a2a') + `<path d="M10 30 L38 30 L34 38 L14 38 Z" fill="#8a5a2a"/><path d="M24 8 V30" stroke="#cfd8e0" stroke-width="2.5"/><path d="M24 8 L38 16 L24 24 Z" fill="#ff4a2a"/><circle cx="24" cy="8" r="2.5" fill="#ffd34d"/>` + T3(),
    p_cannon: () => glow('#ff4a2a') + `<rect x="6" y="18" width="24" height="12" rx="4" fill="#3a3a4a" stroke="#cfd8e0" stroke-width="1.5"/><path d="M30 24 H46" stroke="#ffd34d" stroke-width="9" opacity=".4"/><path d="M30 24 H46" stroke="#ffffff" stroke-width="3"/><circle cx="12" cy="34" r="4" fill="#5a3a20"/>` + T3(true),
    p_will: () => glow('#ffae42') + fist(24, 22, 1.1, '#ffd34d') + `<circle cx="24" cy="22" r="17" fill="none" stroke="#ff4a2a" stroke-width="2"/>` + T3(),
    t_flurry: () => glow('#d27bff') + [0, 60, 120, 180, 240, 300].map(r => `<g transform="rotate(${r} 24 24)">` + star(24, 10, 0.32, '#fbefff') + `</g>`).join('') + `<circle cx="24" cy="24" r="4" fill="#6a3aff"/>` + T3(),
    t_clone: () => glow('#6a3aff') + `<circle cx="18" cy="16" r="5" fill="#2a1440" stroke="#d27bff"/><rect x="13" y="22" width="10" height="16" rx="3" fill="#2a1440" stroke="#d27bff"/><circle cx="31" cy="16" r="5" fill="#fbefff"/><rect x="26" y="22" width="10" height="16" rx="3" fill="#d27bff"/>` + T3(),
    t_eclipse: () => glow('#2a1440') + `<circle cx="24" cy="24" r="13" fill="#d27bff"/><circle cx="29" cy="20" r="12" fill="#0a0414"/>` + T3(),
    t_umbra: () => glow('#2a1440') + `<circle cx="24" cy="22" r="17" fill="#d27bff" opacity=".35"/><circle cx="24" cy="22" r="12" fill="#05000c" stroke="#fbefff" stroke-width="2"/>` + [-30, 30].map(r => `<path d="M24 34 L28 46 L20 46 Z" fill="#d27bff" transform="rotate(${r} 24 22)"/>`).join('') + T3(true),
    t_assassin: () => glow('#6a3aff') + `<path d="M10 38 L34 10" stroke="#fbefff" stroke-width="3"/><path d="M38 38 L14 10" stroke="#d27bff" stroke-width="3"/><circle cx="24" cy="24" r="4" fill="#ff4dd2"/>` + T3()
  };
  // 2차 스킬 문장: 금빛 테두리 + 'Ⅱ' 배지 (function 선언이라 위 표에서 먼저 써도 된다)
  function T2() {
    return `<rect x="1.5" y="1.5" width="45" height="45" rx="7" fill="none" stroke="#ffd34d" stroke-width="2" opacity=".9"/>` +
      `<path d="M38 2 L46 2 L46 10 Z" fill="#ffd34d"/><text x="44.6" y="7.6" font-size="5.6" font-weight="900" fill="#3a2600" text-anchor="end" font-family="sans-serif">Ⅱ</text>`;
  }

  // 3차 스킬 문장: 하늘색 테두리 + 'Ⅲ' 배지 · 하이퍼(hyper=true)는 붉은 테두리
  function T3(hyper) {
    const c = hyper ? '#ff5a6a' : '#7fe3ff';
    return `<rect x="1.5" y="1.5" width="45" height="45" rx="7" fill="none" stroke="${c}" stroke-width="2.2" opacity=".95"/>` +
      `<path d="M36 2 L46 2 L46 12 Z" fill="${c}"/><text x="44.8" y="8" font-size="5.6" font-weight="900" fill="#02101f" text-anchor="end" font-family="sans-serif">Ⅲ</text>`;
  }

  // 스킬 ID → <svg> 문자열. 없는 ID면 이름 두 글자를 보여 준다
  BW.ui.skillIcon = (id, fallbackText) => {
    const f = ICONS[id];
    if (!f) return `<span class="ico-txt">${BW.util.esc(fallbackText || '?')}</span>`;
    // 같은 페이지에 그라데이션 id가 겹치지 않게 아이콘마다 고유 id를 붙인다
    const uid = 'g' + Math.random().toString(36).slice(2, 8);
    return `<svg class="skico" viewBox="0 0 48 48">${f().replace(/id="g"/g, `id="${uid}"`).replace(/url\(#g\)/g, `url(#${uid})`)}</svg>`;
  };
})();
