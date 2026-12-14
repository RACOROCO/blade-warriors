// =============================================================
// keys.js — 기본 키 설정과 '커맨드 키 알리미' 표시 목록
// 값은 브라우저 KeyboardEvent.code (예: KeyZ, ArrowUp, ArrowLeft)
// 2026-12-08: 점프 = ↑ (Space 기능 삭제). ↑는 포털·NPC 앞에서는 입장·대화, 그 외에는 점프
// 같은 키에 행동 2개(jump, up)를 붙일 수 있다 → input.js가 둘 다 보낸다
// 세이브 데이터에 복사되므로, v0.2 키 설정 UI는 이 값만 바꾸면 된다
// 2026-12-08 (DIR-005): 스탯창 = S, 물약 = 1·2번, 버프 스킬 = W (S를 스탯창이 쓰게 되어 이동), 펫 = P, 해방 = Space
// 2026-12-09 (DIR-006): 맵 요약 접기/펴기 = 8 · NPC 대화 진행(주 버튼) = Tab · 훈장 창 = O
// 2026-12-12 (DIR-017): 스킬 칸 6개 (A W D Q E R) → DIR-021: 8개 (+ F G) — 어떤 스킬을 어느 칸에 둘지는 스킬창(K)에서 고르고, 칸의 키도 바꿀 수 있다
// 2026-12-14 (T11): 자동사냥 = T (누를 때마다 풀오토 → 세미오토 → 매뉴얼)
// 이동기(1차 전직 후): 공중에서 ↑ 한 번 더 = 2단 점프(법사는 위로 텔레포트) · ←← / →→ 빠르게 두 번 또는 Shift = 대시(법사·도적은 순간이동)
// =============================================================
BW.data.keys = {
  "defaults": {
    "left": "ArrowLeft", "right": "ArrowRight", "up": "ArrowUp", "down": "ArrowDown",
    "jump": "ArrowUp", "attack": "KeyZ", "pickup": "KeyX",
    "skill1": "KeyA", "skill2": "KeyW", "skill3": "KeyD", "skill4": "KeyQ", "skill5": "KeyE", "skill6": "KeyR", "skill7": "KeyF", "skill8": "KeyG",
    "hpPotion": "Digit1", "mpPotion": "Digit2",
    "inven": "KeyI", "stat": "KeyS", "skill": "KeyK", "quest": "KeyL",
    "guide": "KeyH", "map": "KeyM", "pet": "KeyP", "liberate": "Space", "dash": "ShiftLeft", "close": "Escape",
    "mapsum": "Digit8", "talk": "Tab", "medal": "KeyO", "auto": "KeyT"
  },
// 알리미에 보여 줄 순서와 설명 (group으로 묶어 표시)
  "guide": [
    { "act": "left", "label": "왼쪽 이동", "group": "이동" },
    { "act": "right", "label": "오른쪽 이동", "group": "이동" },
    { "act": "jump", "label": "점프 · 포털 · NPC 대화", "group": "이동" },
    { "act": "down", "label": "발판 아래로 내려가기", "group": "이동" },
    { "act": "dash", "label": "대시 (←← →→ 두 번도 OK · 1차 전직)", "group": "이동" },
    { "act": "attack", "label": "기본 공격", "group": "전투" },
    { "act": "pickup", "label": "아이템 줍기", "group": "전투" },
    { "act": "skill1", "label": "스킬 1 (액티브)", "group": "전투" },
    { "act": "skill2", "label": "스킬 2 (버프)", "group": "전투" },
    { "act": "skill3", "label": "스킬 3 (1차 전직)", "group": "전투" },
    { "act": "skill4", "label": "스킬 4 (2차 전직)", "group": "전투" },
    { "act": "skill5", "label": "스킬 5 (2차 전직)", "group": "전투" },
    { "act": "skill6", "label": "스킬 6 (3차 키다운 · 누르고 있기)", "group": "전투" },
    { "act": "skill7", "label": "스킬 7 (3차 설치형)", "group": "전투" },
    { "act": "skill8", "label": "스킬 8 (3차 하이퍼 · 쿨 20초)", "group": "전투" },
    { "act": "liberate", "label": "해방 (게이지 100%)", "group": "전투" },
    { "act": "auto", "label": "자동사냥 (풀 → 세미 → 끔)", "group": "전투" },
    { "act": "hpPotion", "label": "HP 포션", "group": "물약" },
    { "act": "mpPotion", "label": "MP 포션", "group": "물약" },
    { "act": "inven", "label": "가방 · 장비", "group": "창" },
    { "act": "stat", "label": "스탯", "group": "창" },
    { "act": "skill", "label": "스킬", "group": "창" },
    { "act": "quest", "label": "퀘스트", "group": "창" },
    { "act": "map", "label": "월드 지도", "group": "창" },
    { "act": "pet", "label": "펫", "group": "창" },
    { "act": "medal", "label": "훈장", "group": "창" },
    { "act": "mapsum", "label": "맵 요약 접기/펴기", "group": "창" },
    { "act": "talk", "label": "NPC 대화 진행", "group": "창" },
    { "act": "guide", "label": "이 알리미 접기/펴기", "group": "창" }
  ],
// 화면에 표시할 키 이름
  "names": {
    "ArrowLeft": "←", "ArrowRight": "→", "ArrowUp": "↑", "ArrowDown": "↓",
    "Space": "Space", "Digit1": "1", "Digit2": "2", "Digit3": "3", "Escape": "Esc", "Enter": "Enter", "ShiftLeft": "Shift", "Tab": "Tab", "Digit8": "8", "ControlLeft": "Ctrl", "AltLeft": "Alt"
  }
};
