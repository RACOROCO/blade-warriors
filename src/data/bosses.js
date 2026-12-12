// =============================================================
// bosses.js — 보스 레이드 (원정대장 바르크 NPC에서 입장) · DIR-005 (2026-12-08)
// difficulties: 난이도 이름·색 · order: 앞 난이도를 1번 깨야 다음 난이도 입장 가능
// bosses.<id>.modes.<난이도>:
//   minLv(최소 입장 레벨) lv(보스 레벨) hp def defRate atk · exp steel(처치 보상)
//   gimmickCd(기믹 간격 배수, 작을수록 자주) debuffMult(디버프 지속시간 배수)
//   drops: 부위별 드랍률 (운영자 지시: 부위별 30% 미만) · group = 직업 무기 그룹
// debuffs: 보스당 5개 이내 · stats는 캐릭터 능력치에 '음수'로 더해진다
//   특수 키: dotPct(초당 최대 HP %) · confuse(좌우 반전) · freeze(이동 불가) · doom(만료 시 폭발 피해, 최대 HP %)
// gimmicks: 보스 공격 패턴 (world_raid.js가 이름으로 실행) · minHpPct 이하에서만 / modes에 있는 난이도에서만
// hp·def는 /시뮬레이션_밸런스랩 (tools/balance_lab.py)이 '각 레벨 유저가 힘겹게 깨는' 값으로 맞춘다
// =============================================================
BW.data.bosses = {
  "dailyEntries": 3,
  "timeLimitSec": 300,
  "reviveInRaid": false,
  "difficulties": {
    "easy": { "name": "이지", "color": "#8ff0a4", "order": 1 },
    "hard": { "name": "하드", "color": "#ffd166", "order": 2 },
    "extreme": { "name": "익스트림", "color": "#ff6b6b", "order": 3 },
    "curse": { "name": "저주", "color": "#c58bff", "order": 4 },
    "trial": { "name": "시련", "color": "#4dffd8", "order": 10, "note": "3차 전직 시련 전용 (다른 난이도와 순서가 이어지지 않음)" }
  },
  "simTarget": {
    "note": "최소 입장 레벨 · 그 레벨 사냥터 최고 장비(보스 장비 제외) · 버프 유지 · 딜 가동률 65% 기준",
    "ttkSec": { "easy": 120, "hard": 150, "extreme": 180, "curse": 210, "trial": 240 },
    "uptime": 0.65,
    "takenMaxHp": { "easy": 2.5, "hard": 3.0, "extreme": 3.5, "curse": 4.0, "trial": 4.0 }
  },
  "list": {
    "cryovan": {
      "name": "서리용 크리오반", "title": "얼어붙은 하늘의 군주", "map": "boss_cryo", "mob": "cryovan",
      "color": "#7af7ff", "set": "cryo",
      "lore": "만년설 둥지에 잠든 고대 서리용. 숨결 한 번에 협곡이 얼어붙는다.",
      "modes": {
        "easy":    { "minLv": 30, "lv": 32, "hp": 155000, "def": 40,  "defRate": 0.40, "atk": 150, "exp": 6000,  "steel": [3000, 4500],   "gimmickCd": 1.25, "debuffMult": 0.8,
          "drops": [ { "group": "wpn_cryo", "chance": 0.10 }, { "item": "cryo_hat", "chance": 0.12 }, { "item": "cryo_top", "chance": 0.10 }, { "item": "cryo_gloves", "chance": 0.12 }, { "item": "cryo_shoes", "chance": 0.12 }, { "item": "cryo_necklace", "chance": 0.08 }, { "item": "pot_hp_l", "chance": 1, "n": 5 } ] },
        "hard":    { "minLv": 40, "lv": 42, "hp": 290000, "def": 55,  "defRate": 0.48, "atk": 230, "exp": 14000, "steel": [7000, 10000],  "gimmickCd": 1.0,  "debuffMult": 1.0,
          "drops": [ { "group": "wpn_cryo", "chance": 0.16 }, { "item": "cryo_hat", "chance": 0.18 }, { "item": "cryo_top", "chance": 0.16 }, { "item": "cryo_gloves", "chance": 0.18 }, { "item": "cryo_shoes", "chance": 0.18 }, { "item": "cryo_necklace", "chance": 0.14 }, { "item": "pet_ticket", "chance": 0.2 } ] },
        "extreme": { "minLv": 50, "lv": 52, "hp": 580000, "def": 72,  "defRate": 0.55, "atk": 320, "exp": 26000, "steel": [14000, 20000], "gimmickCd": 0.85, "debuffMult": 1.15,
          "drops": [ { "group": "wpn_cryo", "chance": 0.22 }, { "item": "cryo_hat", "chance": 0.24 }, { "item": "cryo_top", "chance": 0.22 }, { "item": "cryo_gloves", "chance": 0.24 }, { "item": "cryo_shoes", "chance": 0.24 }, { "item": "cryo_necklace", "chance": 0.2 }, { "item": "pet_ticket", "chance": 0.29 } ] },
        "curse":   { "minLv": 60, "lv": 62, "hp": 1020000, "def": 90,  "defRate": 0.62, "atk": 420, "exp": 45000, "steel": [25000, 36000], "gimmickCd": 0.7,  "debuffMult": 1.3,
          "drops": [ { "group": "wpn_cryo", "chance": 0.28 }, { "item": "cryo_hat", "chance": 0.29 }, { "item": "cryo_top", "chance": 0.28 }, { "item": "cryo_gloves", "chance": 0.29 }, { "item": "cryo_shoes", "chance": 0.29 }, { "item": "cryo_necklace", "chance": 0.26 }, { "item": "cryo_heart", "chance": 0.08 }, { "item": "pet_ticket", "chance": 0.29 } ] }
      },
      "debuffs": {
        "frostbite": { "name": "서리 침식", "icon": "❄", "color": "#7af7ff", "sec": 10, "stats": { "critRate": -10 }, "desc": "치명타 확률 −10%p (10초)" },
        "chill":     { "name": "한기",      "icon": "🥶", "color": "#9ad8ff", "sec": 8,  "stats": { "speed": -30, "jumpPct": -15 }, "desc": "이동속도 −30% · 점프력 −15% (8초)" },
        "frozenBlood": { "name": "얼어붙은 피", "icon": "🩸", "color": "#6b9bff", "sec": 15, "stats": { "potionPct": -15 }, "desc": "물약 회복량 −15% (15초)" },
        "freeze":    { "name": "빙결",      "icon": "🧊", "color": "#d8f6ff", "sec": 1.6, "stats": {}, "freeze": true, "desc": "1.6초 동안 움직일 수 없음 (방향키 연타로 단축)" },
        "permafrost": { "name": "영구 동토", "icon": "☠", "color": "#c58bff", "sec": 20, "stats": { "hpPct": -20, "dmgReduce": -10 }, "desc": "최대 HP −20% · 받는 피해 +10% (20초, 저주 모드)" }
      },
      "gimmicks": [
        { "id": "breath",  "name": "서리 숨결",   "cd": 9,  "warnSec": 1.0, "dmgMult": 1.4, "debuff": "frostbite", "desc": "보스 앞쪽 땅을 휩쓰는 냉기 파도 — 점프나 발판으로 피한다" },
        { "id": "icicle",  "name": "고드름 낙하", "cd": 7,  "warnSec": 1.2, "dmgMult": 1.2, "count": 5, "debuff": "chill", "desc": "붉은 표식 자리에 고드름이 떨어진다 — 표식 밖으로" },
        { "id": "prison",  "name": "빙결 감옥",   "cd": 14, "warnSec": 2.0, "range": 130, "debuff": "freeze", "minHpPct": 80, "desc": "발밑에 얼음 문양 → 2초 뒤 그 자리에 있으면 빙결" },
        { "id": "blizzard","name": "눈보라",      "cd": 22, "durSec": 6, "dmgMult": 0.25, "debuff": "frozenBlood", "minHpPct": 50, "desc": "맵 전체 눈보라 6초 — 발판 위에 있으면 피해 절반" },
        { "id": "curseFrost","name": "영구 동토", "cd": 30, "warnSec": 1.5, "debuff": "permafrost", "modes": ["curse"], "minHpPct": 60, "desc": "저주 모드 전용: 맵 전체에 영구 동토 저주 (점프 중이면 회피)" }
      ],
      "enrage": { "hpPct": 30, "atkMult": 1.3, "speedMult": 1.4, "msg": "크리오반이 분노했다! 숨결이 더 거세진다" },
      "quests": [
        { "id": "BQ_C1", "mode": "easy", "title": "서리의 둥지", "desc": "서리용 크리오반 [이지] 처치", "reward": { "steel": 5000, "items": [ { "id": "pet_ticket", "n": 1 } ] } },
        { "id": "BQ_C2", "mode": "hard", "title": "얼음을 깨는 자", "desc": "서리용 크리오반 [하드] 처치", "reward": { "steel": 15000, "items": [ { "id": "pet_ticket", "n": 2 } ] } },
        { "id": "BQ_C3", "mode": "extreme", "title": "만년설의 끝", "desc": "서리용 크리오반 [익스트림] 처치", "reward": { "steel": 40000, "items": [ { "id": "pet_ticket", "n": 3 } ] } },
        { "id": "BQ_C4", "mode": "curse", "title": "저주받은 겨울", "desc": "서리용 크리오반 [저주] 처치", "reward": { "steel": 100000, "items": [ { "id": "pet_ticket", "n": 5 }, { "id": "cryo_heart", "n": 1 } ] } }
      ]
    },
    "mortea": {
      "name": "역병의 마녀 모르테아", "title": "썩은 탑의 주인", "map": "boss_mortea", "mob": "mortea",
      "color": "#9cff6b", "set": "plague",
      "lore": "버려진 탑 꼭대기에서 역병을 빚는 마녀. 쓰러진 모험가들이 그녀의 하수인이 된다.",
      "modes": {
        "easy":    { "minLv": 45, "lv": 46, "hp": 295000, "def": 62,  "defRate": 0.45, "atk": 200, "exp": 12000, "steel": [6000, 9000],   "gimmickCd": 1.25, "debuffMult": 0.8,
          "drops": [ { "group": "wpn_plague", "chance": 0.10 }, { "item": "plague_bottom", "chance": 0.12 }, { "item": "plague_gloves", "chance": 0.12 }, { "item": "plague_shoes", "chance": 0.12 }, { "item": "plague_ring", "chance": 0.08 }, { "item": "plague_necklace", "chance": 0.08 }, { "item": "pot_hp_xl", "chance": 1, "n": 5 } ] },
        "hard":    { "minLv": 50, "lv": 52, "hp": 520000, "def": 74,  "defRate": 0.52, "atk": 270, "exp": 22000, "steel": [11000, 16000], "gimmickCd": 1.0,  "debuffMult": 1.0,
          "drops": [ { "group": "wpn_plague", "chance": 0.16 }, { "item": "plague_bottom", "chance": 0.18 }, { "item": "plague_gloves", "chance": 0.18 }, { "item": "plague_shoes", "chance": 0.18 }, { "item": "plague_ring", "chance": 0.14 }, { "item": "plague_necklace", "chance": 0.14 }, { "item": "pet_ticket", "chance": 0.2 } ] },
        "extreme": { "minLv": 55, "lv": 57, "hp": 670000, "def": 84,  "defRate": 0.58, "atk": 340, "exp": 34000, "steel": [18000, 26000], "gimmickCd": 0.85, "debuffMult": 1.15,
          "drops": [ { "group": "wpn_plague", "chance": 0.22 }, { "item": "plague_bottom", "chance": 0.24 }, { "item": "plague_gloves", "chance": 0.24 }, { "item": "plague_shoes", "chance": 0.24 }, { "item": "plague_ring", "chance": 0.2 }, { "item": "plague_necklace", "chance": 0.2 }, { "item": "pet_ticket", "chance": 0.29 } ] },
        "curse":   { "minLv": 60, "lv": 63, "hp": 975000, "def": 96,  "defRate": 0.64, "atk": 400, "exp": 52000, "steel": [30000, 42000], "gimmickCd": 0.75, "debuffMult": 1.15,
          "drops": [ { "group": "wpn_plague", "chance": 0.28 }, { "item": "plague_bottom", "chance": 0.29 }, { "item": "plague_gloves", "chance": 0.29 }, { "item": "plague_shoes", "chance": 0.29 }, { "item": "plague_ring", "chance": 0.26 }, { "item": "plague_necklace", "chance": 0.26 }, { "item": "mortea_eye", "chance": 0.08 }, { "item": "pet_ticket", "chance": 0.29 } ] }
      },
      "debuffs": {
        "plague":   { "name": "역병",       "icon": "☣", "color": "#9cff6b", "sec": 8,  "stats": {}, "dotPct": 1.0, "desc": "8초 동안 매초 최대 HP 1% 피해" },
        "weaken":   { "name": "쇠약",       "icon": "↓", "color": "#c9a8ff", "sec": 12, "stats": { "atkPct": -15, "finalDmgPct": -10 }, "desc": "공격력 −15% · 최종 데미지 −10% (12초)" },
        "cursedPotion": { "name": "썩은 물약", "icon": "⚗", "color": "#7a9a3a", "sec": 10, "stats": { "potionPct": -30 }, "desc": "물약 회복량 −30% (10초)" },
        "confuse":  { "name": "혼돈",       "icon": "❓", "color": "#ff7ad9", "sec": 4,  "stats": {}, "confuse": true, "desc": "4초 동안 ← → 방향이 반대로" },
        "doom":     { "name": "죽음의 표식", "icon": "💀", "color": "#ff4d6d", "sec": 6, "stats": {}, "doom": 35, "desc": "6초 뒤 폭발: 최대 HP 35% 피해 (폭발 순간 공중이면 절반)" }
      },
      "gimmicks": [
        { "id": "orb",     "name": "역병 구체",   "cd": 8,  "count": 3, "speed": 210, "dmgMult": 1.0, "debuff": "plague", "desc": "천천히 따라오는 독 구체 3발 — 5초 동안 피하면 사라진다" },
        { "id": "beam",    "name": "쇠약의 저주", "cd": 10, "warnSec": 1.0, "width": 120, "dmgMult": 1.3, "debuff": "weaken", "desc": "보라 기둥 표식 → 1초 뒤 저주 낙뢰" },
        { "id": "summon",  "name": "하수인 소환", "cd": 24, "count": 3, "mob": "plague_ghoul", "debuff": "cursedPotion", "desc": "역병 구울 3마리 소환 — 구울에게 맞으면 썩은 물약" },
        { "id": "song",    "name": "혼돈의 노래", "cd": 18, "warnSec": 1.5, "debuff": "confuse", "minHpPct": 60, "desc": "노래가 끝나는 순간 땅에 있으면 혼돈 (점프로 회피)" },
        { "id": "doomMark","name": "죽음의 표식", "cd": 26, "debuff": "doom", "minHpPct": 40, "desc": "6초 뒤 폭발하는 표식 — 폭발 순간 점프!" }
      ],
      "enrage": { "hpPct": 25, "atkMult": 1.35, "speedMult": 1.2, "msg": "모르테아가 광기에 휩싸였다! 구체가 더 많아진다" },
      "quests": [
        { "id": "BQ_M1", "mode": "easy", "title": "탑의 초대장", "desc": "역병의 마녀 모르테아 [이지] 처치", "reward": { "steel": 9000, "items": [ { "id": "pet_ticket", "n": 1 } ] } },
        { "id": "BQ_M2", "mode": "hard", "title": "정화의 불꽃", "desc": "역병의 마녀 모르테아 [하드] 처치", "reward": { "steel": 25000, "items": [ { "id": "pet_ticket", "n": 2 } ] } },
        { "id": "BQ_M3", "mode": "extreme", "title": "마녀의 몰락", "desc": "역병의 마녀 모르테아 [익스트림] 처치", "reward": { "steel": 60000, "items": [ { "id": "pet_ticket", "n": 3 } ] } },
        { "id": "BQ_M4", "mode": "curse", "title": "역병의 끝", "desc": "역병의 마녀 모르테아 [저주] 처치", "reward": { "steel": 140000, "items": [ { "id": "pet_ticket", "n": 5 }, { "id": "mortea_eye", "n": 1 } ] } }
      ]
    },
    // ---- 2026-12-12 (DIR-017) 3차 전직 시련 보스 · trial: 첫 처치 시 켜지는 플래그(st.flags) → 퀘스트 Q21 ----
    "titan": {"name": "심연의 거신 바르노스", "title": "3차 전직의 시련", "map": "boss_titan", "mob": "abyss_titan", "color": "#4dffd8", "set": null, "trial": "trial3", "lore": "심연 세계로 가는 길을 막아선 거신. 맵의 3분의 1을 덮는 몸집, 끝까지 따라오는 알갱이. Lv 60에 이른 자만 도전할 수 있다.", "modes": {"trial": {"minLv": 60, "lv": 65, "hp": 1060000, "def": 100, "defRate": 0.66, "atk": 420, "exp": 60000, "steel": [30000, 45000], "gimmickCd": 0.8, "debuffMult": 1.2, "drops": [{"group": "wpn85", "chance": 0.08}, {"item": "hat70", "chance": 0.2}, {"item": "top70", "chance": 0.2}, {"item": "titan_core", "chance": 0.25}, {"item": "pet_ticket", "chance": 0.29}, {"item": "pot_hp_xl", "chance": 1, "n": 10}]}}, "debuffs": {"corrode": {"name": "심연 부식", "icon": "🜏", "color": "#ff5ad2", "sec": 12, "stats": {"dmgReduce": -20, "potionPct": -30}, "desc": "받는 피해 +20% · 물약 회복량 −30% (12초)"}, "gravity": {"name": "중력 붕괴", "icon": "⇩", "color": "#8a7aff", "sec": 8, "stats": {"speed": -45, "jumpPct": -35}, "desc": "이동속도 −45% · 점프력 −35% (8초)"}, "blind": {"name": "공허의 시선", "icon": "👁", "color": "#ffe14d", "sec": 10, "stats": {"critRate": -20, "atkPct": -20}, "desc": "치명타 확률 −20%p · 공격력 −20% (10초)"}, "petrify": {"name": "석화", "icon": "🗿", "color": "#9aa4c0", "sec": 2.2, "stats": {}, "freeze": true, "desc": "2.2초 동안 움직일 수 없음 (방향키 연타로 단축)"}, "brand": {"name": "심연의 낙인", "icon": "💀", "color": "#ff4d6d", "sec": 6, "stats": {}, "doom": 45, "desc": "6초 뒤 폭발: 최대 HP 45% 피해 (폭발 순간 공중이면 절반)"}}, "gimmicks": [{"id": "seeker", "name": "심연의 알갱이", "cd": 9, "count": 3, "max": 8, "hpPct": 0.006, "speed": 150, "dmgMult": 0.9, "debuff": "corrode", "desc": "끝까지 따라오는 알갱이 3개 (최대 8개) — 체력이 있어 부숴야 사라진다. 닿으면 터지며 심연 부식"}, {"id": "quake", "name": "대지 분쇄", "cd": 11, "warnSec": 1.2, "dmgMult": 1.6, "debuff": "gravity", "desc": "두 주먹으로 땅을 내리친다 — 표식이 뜨면 발판 위로 올라가거나 점프"}, {"id": "gaze", "name": "공허의 시선", "cd": 13, "warnSec": 1.3, "band": 120, "dmgMult": 1.5, "debuff": "blind", "minHpPct": 85, "desc": "내가 있는 높이를 가로로 쓸어 버리는 광선 — 다른 층으로 피한다"}, {"id": "meteor", "name": "심연 낙하", "cd": 15, "warnSec": 1.3, "count": 6, "dmgMult": 1.3, "debuff": "petrify", "minHpPct": 70, "desc": "붉은 표식 자리에 수정 덩어리 낙하 — 맞으면 석화"}, {"id": "brandMark", "name": "심연의 낙인", "cd": 28, "debuff": "brand", "minHpPct": 40, "desc": "6초 뒤 폭발하는 낙인 — 폭발 순간 점프!"}], "enrage": {"hpPct": 30, "atkMult": 1.35, "speedMult": 1.3, "msg": "바르노스가 분노했다! 알갱이가 더 빨라진다"}, "quests": [{"id": "BQ_T1", "mode": "trial", "title": "거신을 넘어서", "desc": "심연의 거신 바르노스 [시련] 첫 처치 → 3차 전직 퀘스트 도착", "reward": {"steel": 30000, "items": [{"id": "pet_ticket", "n": 3}, {"id": "titan_core", "n": 1}]}}]}
  },
  "dailyQuest": { "id": "BQ_DAY", "title": "오늘의 토벌", "desc": "아무 보스나 아무 난이도로 1회 처치 (매일 초기화)", "reward": { "steel": 3000, "items": [ { "id": "pet_ticket", "n": 1 } ] } }
};
