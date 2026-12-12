// =============================================================
// jobs.js — 직업 5종의 정체성과 성장치, 전직 정보
// stats: 시작 스탯 (주 10 · 부 6 · 나머지 4)
// grow: 레벨업마다 오르는 최대 HP/MP
// adv: 전직 단계. tier 1 = 1차 전직 (Lv 10) · tier 2 = 2차 전직 (Lv 60) · 3차(Lv 100)·4차(Lv 120)는 자리만
// 1차 직업명은 DEC-03 결정 전 임시 이름
// 2026-12-12 (DIR-017 → DIR-018 명칭 정정): 2차 전직(Lv 60) — reqQuest: 이 퀘스트(Q22 직업별 전용 퀘스트)를 끝내야 전직관 카엘이 전직시켜 준다
//   순서: Lv 60 → 시련의 보스 '심연의 거신 바르노스' 첫 처치 → 직업별 전용 퀘스트 도착 → 카엘에게서 2차 전직
// =============================================================
BW.data.jobs = {
  "warrior": {
    "name": "검사", "color": "#ff7a59", "weapon": "검",
    "main": "str", "sub": "dex",
    "stats": { "str": 10, "dex": 6, "int": 4, "luk": 4 },
    "hp": 60, "mp": 15, "grow": { "hp": 14, "mp": 3 },
    "desc": "튼튼한 근접 전사. 초보자에게 가장 쉽다.",
    "adv": [
      { "tier": 1, "lv": 10, "name": "블레이드 나이트", "bonus": { "hp": 120, "mp": 20 } },
      { "tier": 2, "lv": 60, "name": "블레이드 로드", "bonus": {"hp": 900, "mp": 120}, "reqQuest": "Q22" },
      { "tier": 3, "lv": 100, "name": "(3차 미정)", "bonus": {} },
      { "tier": 4, "lv": 120, "name": "(4차 미정)", "bonus": {} }
    ]
  },
  "mage": {
    "name": "법사", "color": "#9b7bff", "weapon": "지팡이",
    "main": "int", "sub": "luk",
    "stats": { "str": 4, "dex": 4, "int": 10, "luk": 6 },
    "hp": 35, "mp": 50, "grow": { "hp": 7, "mp": 12 },
    "desc": "관통 마법으로 여러 마리를 한 번에. 몸이 약하다.",
    "adv": [
      { "tier": 1, "lv": 10, "name": "스펠 위버", "bonus": { "hp": 40, "mp": 120 } },
      { "tier": 2, "lv": 60, "name": "스타 소서러", "bonus": {"hp": 300, "mp": 900}, "reqQuest": "Q22" },
      { "tier": 3, "lv": 100, "name": "(3차 미정)", "bonus": {} },
      { "tier": 4, "lv": 120, "name": "(4차 미정)", "bonus": {} }
    ]
  },
  "archer": {
    "name": "궁수", "color": "#5fe08a", "weapon": "활",
    "main": "dex", "sub": "str",
    "stats": { "str": 6, "dex": 10, "int": 4, "luk": 4 },
    "hp": 45, "mp": 25, "grow": { "hp": 10, "mp": 5 },
    "desc": "가장 긴 사거리. 멀리서 안전하게.",
    "adv": [
      { "tier": 1, "lv": 10, "name": "레인저", "bonus": { "hp": 80, "mp": 40 } },
      { "tier": 2, "lv": 60, "name": "스카이 헌터", "bonus": {"hp": 600, "mp": 300}, "reqQuest": "Q22" },
      { "tier": 3, "lv": 100, "name": "(3차 미정)", "bonus": {} },
      { "tier": 4, "lv": 120, "name": "(4차 미정)", "bonus": {} }
    ]
  },
  "pirate": {
    "name": "해적", "color": "#ffc14d", "weapon": "너클",
    "main": "str", "sub": "dex",
    "stats": { "str": 10, "dex": 6, "int": 4, "luk": 4 },
    "hp": 50, "mp": 25, "grow": { "hp": 12, "mp": 5 },
    "desc": "주먹 충격파로 중거리 공격. 돌진기가 강하다.",
    "adv": [
      { "tier": 1, "lv": 10, "name": "스톰 라이더", "bonus": { "hp": 100, "mp": 40 } },
      { "tier": 2, "lv": 60, "name": "썬더 캡틴", "bonus": {"hp": 750, "mp": 300}, "reqQuest": "Q22" },
      { "tier": 3, "lv": 100, "name": "(3차 미정)", "bonus": {} },
      { "tier": 4, "lv": 120, "name": "(4차 미정)", "bonus": {} }
    ]
  },
  "thief": {
    "name": "도적", "color": "#ff5fb0", "weapon": "표창",
    "main": "luk", "sub": "dex",
    "stats": { "str": 4, "dex": 6, "int": 4, "luk": 10 },
    "hp": 42, "mp": 25, "grow": { "hp": 10, "mp": 5 },
    "desc": "빠른 표창과 높은 치명타.",
    "adv": [
      { "tier": 1, "lv": 10, "name": "섀도우 워커", "bonus": { "hp": 80, "mp": 40 } },
      { "tier": 2, "lv": 60, "name": "나이트 리퍼", "bonus": {"hp": 600, "mp": 300}, "reqQuest": "Q22" },
      { "tier": 3, "lv": 100, "name": "(3차 미정)", "bonus": {} },
      { "tier": 4, "lv": 120, "name": "(4차 미정)", "bonus": {} }
    ]
  }
};
