// =============================================================
// medals.js — 훈장 (2026-12-09 DIR-006 운영자 지시: 훈장 제도 신설)
// 규칙: { } 안은 JSON 형식 · 주석은 줄 맨 앞 // 만 (대시보드가 읽음)
// grades: 훈장 등급 5단계 (동 → 은 → 금 → 백금 → 전설). 등급이 높을수록 조건이 어렵고 능력치가 크다
// list: 훈장마다 획득 조건(cond)과 착용 시 능력치(stats)
//   cond.type 종류
//     tutorial  : 튜토리얼 퀘스트 전부 완료
//     lv        : 레벨 n 달성            adv  : n차 전직 완료
//     kills     : 몬스터 누적 처치 n     fieldBoss : 필드 보스 누적 처치 n
//     petDex    : 펫 도감 n종            petGrade  : 해당 등급 이상 펫을 한 번이라도 획득
//     raid      : 보스 원정 클리어 (boss = 보스 id 또는 "any", mode = 이 난이도 이상, all = true면 모든 보스 · bosses = "any"일 때 대상 보스 목록)
// 착용: 한 번에 1개만 (메이플류 훈장처럼). 능력치는 전투력 도넛의 '장비' 칸에 포함된다
// 능력치 키는 statDefs·장비와 같음: atk hp def atkPct hpPct critRate critDmgPct bossDmgPct ignoreDefPct finalDmgPct expPct dropPct steelPct
// =============================================================
BW.data.medals = {
  "grades": {
    "bronze": { "name": "동", "color": "#d08b52", "order": 1 },
    "silver": { "name": "은", "color": "#cfd8e3", "order": 2 },
    "gold": { "name": "금", "color": "#ffd34d", "order": 3 },
    "platinum": { "name": "백금", "color": "#9ff3ff", "order": 4 },
    "legend": { "name": "전설", "color": "#ff7eb6", "order": 5 }
  },
  "list": [
    { "id": "m_first", "name": "첫 걸음", "grade": "bronze", "cond": { "type": "tutorial" }, "stats": { "atk": 3, "hp": 50 }, "desc": "교관 렌의 튜토리얼을 모두 마친 모험가" },
    { "id": "m_hunt100", "name": "사냥 입문", "grade": "bronze", "cond": { "type": "kills", "n": 100 }, "stats": { "atk": 5 }, "desc": "몬스터 100마리 처치" },
    { "id": "m_adv1", "name": "전직의 증표", "grade": "bronze", "cond": { "type": "adv", "n": 1 }, "stats": { "atkPct": 2, "hp": 100 }, "desc": "1차 전직 완료" },
    { "id": "m_pet3", "name": "펫 친구", "grade": "bronze", "cond": { "type": "petDex", "n": 3 }, "stats": { "dropPct": 5, "steelPct": 5 }, "desc": "펫 도감 3종 등록" },
    { "id": "m_hunt1k", "name": "숙련 사냥꾼", "grade": "silver", "cond": { "type": "kills", "n": 1000 }, "stats": { "atkPct": 4, "critRate": 2 }, "desc": "몬스터 1,000마리 처치" },
    { "id": "m_lv30", "name": "협곡을 넘은 자", "grade": "silver", "cond": { "type": "lv", "n": 30 }, "stats": { "atkPct": 4, "hpPct": 4 }, "desc": "Lv 30 달성" },
    { "id": "m_fboss10", "name": "보스 사냥꾼", "grade": "silver", "cond": { "type": "fieldBoss", "n": 10 }, "stats": { "bossDmgPct": 6, "atkPct": 3 }, "desc": "필드 보스 10회 처치" },
    { "id": "m_pet8", "name": "펫 수집가", "grade": "silver", "cond": { "type": "petDex", "n": 8 }, "stats": { "expPct": 5, "dropPct": 8 }, "desc": "펫 도감 8종 등록" },
    { "id": "m_cryo", "name": "서리용 토벌", "grade": "gold", "cond": { "type": "raid", "boss": "cryovan", "mode": "easy" }, "stats": { "bossDmgPct": 10, "atkPct": 6, "critDmgPct": 5 }, "desc": "서리용 크리오반 원정 클리어 (이지 이상)" },
    { "id": "m_mortea", "name": "역병 토벌", "grade": "gold", "cond": { "type": "raid", "boss": "mortea", "mode": "easy" }, "stats": { "bossDmgPct": 10, "atkPct": 6, "ignoreDefPct": 5 }, "desc": "역병의 마녀 모르테아 원정 클리어 (이지 이상)" },
    { "id": "m_hunt10k", "name": "백전노장", "grade": "gold", "cond": { "type": "kills", "n": 10000 }, "stats": { "atkPct": 8, "critRate": 4 }, "desc": "몬스터 10,000마리 처치" },
    { "id": "m_lv50", "name": "화염을 건넌 자", "grade": "gold", "cond": { "type": "lv", "n": 50 }, "stats": { "atkPct": 7, "hpPct": 7, "def": 30 }, "desc": "Lv 50 달성" },
    { "id": "m_hard", "name": "하드 정복자", "grade": "platinum", "cond": { "type": "raid", "boss": "any", "bosses": ["cryovan", "mortea"], "mode": "hard", "all": true }, "stats": { "bossDmgPct": 15, "ignoreDefPct": 8, "atkPct": 8 }, "desc": "보스 원정 2종 모두 하드 이상 클리어" },
    { "id": "m_lv60", "name": "가티즈의 영웅", "grade": "platinum", "cond": { "type": "lv", "n": 60 }, "stats": { "atkPct": 10, "hpPct": 10, "critDmgPct": 8 }, "desc": "가티즈 월드의 끝, Lv 60 달성" },
    { "id": "m_curse", "name": "저주를 이긴 자", "grade": "legend", "cond": { "type": "raid", "boss": "any", "mode": "curse" }, "stats": { "bossDmgPct": 20, "ignoreDefPct": 10, "finalDmgPct": 5, "atkPct": 12 }, "desc": "보스 원정 '저주' 난이도 클리어" },
    { "id": "m_lumun", "name": "마계 대사의 인장", "grade": "legend", "cond": { "type": "raid", "boss": "lumun", "mode": "extreme" }, "stats": { "critRate": 10, "critDmgPct": 25, "bossDmgPct": 20, "atkPct": 12, "finalDmgPct": 5 }, "desc": "Lv 80 전용 보스 '마계의 대사관 루문' 처치" },
    { "id": "m_seraph", "name": "별의 심판자", "grade": "legend", "cond": { "type": "raid", "boss": "seraph", "mode": "extreme" }, "stats": { "critRate": 12, "critDmgPct": 35, "bossDmgPct": 30, "ignoreDefPct": 15, "finalDmgPct": 8 }, "desc": "Lv 100 전용 보스 '성운의 집행자 세라핀' [익스트림] 처치" },
    { "id": "m_ancient", "name": "고대의 계약", "grade": "legend", "cond": { "type": "petGrade", "grade": "ancient" }, "stats": { "finalDmgPct": 5, "expPct": 10, "critRate": 6 }, "desc": "고대종 펫 획득" }
  ]
};
