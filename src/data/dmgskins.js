// =============================================================
// dmgskins.js — 데미지 숫자 스킨 (2026-12-11 운영자 지시)
// 규칙: { } 안은 JSON 형식 · 주석은 줄 맨 앞 // 만 (대시보드가 읽음)
// 숫자 모양은 직접 디자인한 6×8 칸 도트 글꼴 (src/scenes/dmgfont.js) — 여기서는 색 · 크기만 정한다
// 스킨마다 normal(일반) · crit(치명타) · mine(내가 받은 피해)
//   fill: [위 색, 아래 색] 세로 그라데이션 · edge: 테두리 색 · glow: 테두리 바깥 번짐(치명타는 다홍빛) · cell: 칸 1개 크기(px)
// default: 처음 고르는 스킨 · 설정(Esc 메뉴)에서 바꾼다 (캐릭터마다 저장: settings.dmgSkin)
// =============================================================
BW.data.dmgskins = {
  "default": "basic",
  // 데미지 숫자 크기 (2026-12-11 DIR-016): 설정에서 80% ~ 120%, 10% 단위 (캐릭터마다 저장: settings.dmgScale)
  "size": { "min": 0.8, "max": 1.2, "step": 0.1, "default": 1 },
  // 몬스터 머리 위 여백(px)과, 연타로 숫자가 쌓일 때 한 줄 높이(px, 크기 100% 기준)
  "headGap": 10, "stackGap": 40,
  // 해방 스킨 (DIR-020): 해방 게이지를 터뜨린 동안에는 고른 스킨 대신 이 모양 — 평소보다 특별하게
  //   fill 3색(위·가운데·아래) · edge2 = 바깥 두 번째 테두리(이중 테두리) · burst = 치명타 때 뒤에서 터지는 빛 2색 · pop = 튀어나오는 크기
  "liberation": {
    "name": "해방", "desc": "해방 중에만 — 금빛 이중 테두리 숫자 · 치명타는 보랏빛 왕관 폭발",
    "normal": { "fill": ["#ffffff", "#ffe27a", "#ff9a1a"], "edge": "#4a1400", "edge2": "#ffe9a0", "glow": "#ffb020", "cell": 5, "pop": 1.35 },
    "crit": { "fill": ["#ffffff", "#ff9cf2", "#a020ff"], "edge": "#22003a", "edge2": "#ffd34d", "glow": "#ff3ad8", "cell": 6, "pop": 2.4, "burst": ["#ffd34d", "#ff3ad8"] }
  },
  "list": {
    "basic": {
      "name": "기본", "desc": "흰 숫자 · 다홍 치명타",
      "normal": { "fill": ["#ffffff", "#bfe6ff"], "edge": "#13284a", "glow": null, "cell": 4 },
      "crit": { "fill": ["#ffe2b0", "#ff4a1a"], "edge": "#4a0800", "glow": "#ff3a10", "cell": 5 },
      "mine": { "fill": ["#f4dcff", "#b46bff"], "edge": "#2a0040", "glow": null, "cell": 4 }
    },
    "blaze": {
      "name": "불꽃", "desc": "금빛 숫자 · 붉은 화염 치명타",
      "normal": { "fill": ["#fff6c0", "#ffaa22"], "edge": "#4a1800", "glow": null, "cell": 4 },
      "crit": { "fill": ["#fff0d0", "#ff2a0a"], "edge": "#3a0000", "glow": "#ff1a00", "cell": 5 },
      "mine": { "fill": ["#ffd0d0", "#ff5a6a"], "edge": "#3a0010", "glow": null, "cell": 4 }
    },
    "frost": {
      "name": "서리", "desc": "얼음빛 숫자 · 다홍 폭발 치명타",
      "normal": { "fill": ["#f0feff", "#4fd2ff"], "edge": "#04223e", "glow": "#2aa8ff", "cell": 4 },
      "crit": { "fill": ["#ffe8d8", "#ff5530"], "edge": "#3a0a00", "glow": "#ff6a3a", "cell": 5 },
      "mine": { "fill": ["#e8e0ff", "#8a7aff"], "edge": "#140a40", "glow": null, "cell": 4 }
    }
  }
};
