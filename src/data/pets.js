// =============================================================
// pets.js — 펫 (pet-spec.md v0.1 그대로) + 획득 방식(소환·합성) 기획 수치
// 규칙: { } 안은 JSON 형식 · 주석은 줄 맨 앞 // 만 (대시보드 도감이 읽음)
// grades: 등급 색 · 줍기 범위(px) · 소환 확률(%) — 확률은 게임 안 펫 조련사 창에 그대로 공개 (한국 확률형 아이템 표시 의무)
// list: 펫 15종. moveSpeed = 캐릭터 이동속도 대비 배율, stats = 펫 레이어 능력치(전투력에 포함), passive = 펫 패시브(전투력 제외)
//   능력치 키: atkPct bossDmgPct critRate critDmgPct hpPct stance ignoreDefPct dmgPct finalDmgPct expPct steelPct(스틸 획득) dropPct(드랍률)
// summon: 1회 / 10+1회 비용(스틸 또는 펫 소환권), pity = 이 횟수 안에 레전더리 이상이 없으면 다음 소환에서 확정 (천장)
// attack (DIR-020): 레전더리 이상 펫의 자동 공격 — 캐릭터 공격력 × mult (치명타 · 보스 피해 · 최종 데미지 등 내 능력치 그대로 적용), every초마다 가까운 몬스터 targets마리 (펫 기준 range px)
//   passive의 mult도 캐릭터 공격력 배율 (예전 dmg = 스탯 공격력 고정 피해는 약해서 교체)
// fuse: 같은 등급 3마리 → 다음 등급 1마리. rate = 성공 확률(%), 실패하면 첫 번째로 고른 재료 펫만 남음, cost = 스틸
// =============================================================
BW.data.pets = {
  "grades": {
    "rare": { "name": "레어", "color": "#4FA3FF", "pickupRange": 150, "rate": 60, "order": 1 },
    "epic": { "name": "에픽", "color": "#A970FF", "pickupRange": 150, "rate": 28, "order": 2 },
    "unique": { "name": "유니크", "color": "#FFC83D", "pickupRange": 180, "rate": 9, "order": 3 },
    "legendary": { "name": "레전더리", "color": "#5FD38A", "pickupRange": 210, "rate": 2.5, "order": 4, "attack": { "mult": 1.2, "every": 1.6, "targets": 1, "range": 420 } },
    "mystic": { "name": "미스틱", "color": "#FF7EB6", "pickupRange": 240, "rate": 0.45, "order": 5, "attack": { "mult": 1.8, "every": 1.4, "targets": 2, "range": 460 } },
    "ancient": { "name": "고대종", "color": "#FF5A4E", "pickupRange": 300, "rate": 0.05, "order": 6, "attack": { "mult": 2.6, "every": 1.2, "targets": 3, "range": 520 } }
  },
  "list": [
    { "id": 1, "name": "기니피그", "species": "기니피그", "grade": "rare", "moveSpeed": 0.75, "body": "#e8c39a", "stats": {}, "desc": "볼이 빵빵한 기니피그. 느리지만 성실하게 줍는다" },
    { "id": 2, "name": "토끼", "species": "토끼", "grade": "rare", "moveSpeed": 0.85, "body": "#f4f0ff", "stats": {}, "desc": "귀가 쫑긋한 하얀 토끼" },
    { "id": 3, "name": "타쿠타쿠", "species": "알 수 없음", "grade": "rare", "moveSpeed": 1.0, "body": "#9fd3ff", "stats": {}, "desc": "정체를 알 수 없는 동글동글한 생물" },
    { "id": 4, "name": "레쿠쿠", "species": "아기 오리", "grade": "epic", "moveSpeed": 1.0, "body": "#ffe07a", "stats": { "atkPct": 5 }, "desc": "용감한 척하는 아기 오리" },
    { "id": 5, "name": "도쿠타쿠", "species": "두더지", "grade": "epic", "moveSpeed": 1.0, "body": "#a07858", "stats": { "atkPct": 7, "critRate": 3 }, "desc": "땅속 지름길을 아는 두더지" },
    { "id": 6, "name": "유우쿠", "species": "솜뭉치 여우", "grade": "epic", "moveSpeed": 1.0, "body": "#ffb38a", "stats": { "atkPct": 10, "critRate": 5, "critDmgPct": 5 }, "desc": "꼬리가 솜사탕 같은 아기 여우" },
    { "id": 7, "name": "모쿠모쿠", "species": "구름 양", "grade": "unique", "style": "보스 사냥", "moveSpeed": 1.05, "body": "#eef6ff", "stats": { "atkPct": 12, "bossDmgPct": 10, "critRate": 5 }, "desc": "폭신한 구름으로 된 양. 보스 앞에서만 털이 번개처럼 곤두선다" },
    { "id": 8, "name": "피코쿠", "species": "번개 참새", "grade": "unique", "style": "치명타", "moveSpeed": 1.05, "body": "#ffd84d", "stats": { "atkPct": 12, "critRate": 8, "critDmgPct": 10 }, "desc": "날개 끝에서 작은 번개가 튀는 참새. 급소를 먼저 알아챈다" },
    { "id": 9, "name": "코로쿠", "species": "이끼 거북", "grade": "unique", "style": "생존", "moveSpeed": 1.05, "body": "#6fbf73", "stats": { "atkPct": 10, "hpPct": 10, "stance": 20, "critRate": 5 }, "desc": "등껍질에 이끼와 작은 꽃이 자라는 거북. 절대 밀리지 않는다" },
    { "id": 10, "name": "미미쿠", "species": "금화 다람쥐", "grade": "unique", "style": "파밍", "moveSpeed": 1.05, "body": "#d99a4e", "stats": { "atkPct": 10, "critRate": 5, "steelPct": 10, "dropPct": 10 }, "desc": "볼주머니에 금화를 모으는 다람쥐. 반짝이는 건 그냥 못 지나친다" },
    { "id": 11, "name": "카루쿠", "species": "불꽃 여우", "grade": "legendary", "moveSpeed": 1.1, "body": "#ff7a3c", "stats": { "atkPct": 15, "bossDmgPct": 15, "critRate": 8, "critDmgPct": 10 }, "passive": { "id": "fox_fire", "name": "여우불", "chance": 0.25, "mult": 2.5, "cd": 1, "desc": "공격 시 25% 확률로 대상에게 내 공격력 250% 여우불 (쿨타임 1초)" }, "desc": "꼬리 아홉 개 중 하나에만 불이 붙어 있는 어린 여우" },
    { "id": 12, "name": "세레쿠", "species": "서리 사슴", "grade": "legendary", "moveSpeed": 1.1, "body": "#bfe9ff", "stats": { "atkPct": 15, "ignoreDefPct": 10, "critRate": 8, "critDmgPct": 10 }, "passive": { "id": "frost_step", "name": "서리 걸음", "every": 10, "slow": 0.3, "sec": 2, "range": 320, "desc": "10초마다 주변 몬스터의 이동속도를 2초간 30% 감소" }, "desc": "발자국마다 서리꽃이 피는 사슴. 뿔에 별빛이 얼어붙어 있다" },
    { "id": 13, "name": "루미나쿠", "species": "빛의 정령", "grade": "mystic", "moveSpeed": 1.15, "body": "#fff6b0", "stats": { "atkPct": 18, "bossDmgPct": 20, "ignoreDefPct": 10, "critRate": 10, "critDmgPct": 15, "expPct": 5 }, "passive": { "id": "guard_light", "name": "수호의 빛", "hpBelow": 0.3, "shield": 0.2, "cd": 60, "desc": "HP가 30% 이하로 떨어지면 최대 HP의 20%만큼 보호막 (쿨타임 60초)" }, "desc": "작은 등불처럼 떠다니는 빛 덩어리. 주인이 위험하면 가장 밝게 빛난다" },
    { "id": 14, "name": "녹타쿠", "species": "그림자 까마귀", "grade": "mystic", "moveSpeed": 1.15, "body": "#3a3550", "stats": { "atkPct": 18, "dmgPct": 15, "ignoreDefPct": 15, "critRate": 12, "critDmgPct": 15 }, "passive": { "id": "shadow_mark", "name": "그림자 표식", "sec": 3, "finalDmgPct": 5, "desc": "치명타가 터지면 3초간 최종 데미지 +5% (중첩 안 됨)" }, "desc": "달이 없는 밤에만 모습을 드러내는 까마귀. 그림자가 몸보다 두 배 크다" },
    { "id": 15, "name": "태고룡 아르카쿠", "species": "고대 용", "grade": "ancient", "moveSpeed": 1.2, "body": "#c0392b", "stats": { "atkPct": 22, "bossDmgPct": 25, "ignoreDefPct": 20, "critRate": 12, "critDmgPct": 20, "finalDmgPct": 5, "expPct": 10 }, "passive": { "id": "ancient_breath", "name": "고대의 숨결", "every": 15, "mult": 8.0, "desc": "15초마다 화면 안의 모든 몬스터에게 내 공격력 800% 브레스" }, "desc": "세계가 생기기 전부터 잠들어 있던 용. 손바닥만 한 크기로 깨어났지만, 숨결만은 그때 그대로다" }
  ],
  "summon": {
    "single": { "steel": 5000, "ticket": 1 },
    "ten": { "steel": 50000, "ticket": 10, "count": 11, "guaranteeGrade": "epic" },
    "pity": 50,
    "pityRates": { "legendary": 85, "mystic": 13, "ancient": 2 },
    "note": "10+1 소환은 마지막 1회가 에픽 이상 확정 · 50회 안에 레전더리 이상이 없으면 다음 소환 확정"
  },
  "fuse": {
    "need": 3,
    "steps": {
      "rare": { "to": "epic", "rate": 100, "cost": 1000 },
      "epic": { "to": "unique", "rate": 60, "cost": 5000 },
      "unique": { "to": "legendary", "rate": 30, "cost": 20000 },
      "legendary": { "to": "mystic", "rate": 15, "cost": 50000 },
      "mystic": { "to": "ancient", "rate": 5, "cost": 100000 }
    }
  },
// 펫 소환권 획득처: 보스 원정 드랍 · 보스 퀘스트 보상 · 튜토리얼 완료 보상(레어 기니피그 1마리는 Q19 완료 시)
  "starterPet": 1,
// 과금 설계 메모 (지금은 인게임 재화만): 유료 화폐 '크리스탈'이 생기면 ticketCrystal 가격으로 소환권 판매 · 펫 스킨이 1순위 상품
  "monetize": { "ticketCrystal": 100, "tenTicketCrystal": 900, "skinFirst": true }
};
