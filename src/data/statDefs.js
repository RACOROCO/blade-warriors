// =============================================================
// statDefs.js — 스탯창 '종합 전투력' 표의 항목 (character-stats-spec.md 6장)
// id: character.compute()가 돌려주는 값 이름 · unit: % (0.1 → 10%) / x% (1.2 → 120%) / range(공격력 범위) / 단계 / "" 숫자
// cat: combat 전투 / survival 생존 / util 유틸 · cap: 상한(표시값 기준, 걸리면 "(최대)")
// inCP: 전투력 계산에 들어가는지 (유틸은 넣지 않는다 — 이속 신발이 무기보다 세지면 이상하니까)
// =============================================================
BW.data.statDefs = {
  "tabs": { "combat": "전투", "survival": "생존", "util": "유틸" },
  "list": [
    { "id": "atk", "name": "공격력", "unit": "range", "cat": "combat", "inCP": true },
    { "id": "atkPct", "name": "공격력 %", "unit": "%", "cat": "combat", "inCP": true },
    { "id": "dmgPct", "name": "데미지 %", "unit": "%", "cat": "combat", "inCP": true },
    { "id": "bossDmg", "name": "보스 공격력", "unit": "%", "cat": "combat", "inCP": true },
    { "id": "ignoreDef", "name": "방어율 무시", "unit": "%", "cat": "combat", "cap": 90, "inCP": true },
    { "id": "crit", "name": "치명타 확률", "unit": "%", "cat": "combat", "cap": 100, "inCP": true },
    { "id": "critDmg", "name": "치명타 데미지", "unit": "%", "cat": "combat", "inCP": true },
    { "id": "finalDmg", "name": "최종 데미지", "unit": "%", "cat": "combat", "inCP": true },
    { "id": "atkSpeed", "name": "공격 속도", "unit": "단계", "cat": "combat", "cap": 8, "inCP": true },
    { "id": "maxHp", "name": "최대 HP", "unit": "", "cat": "survival", "inCP": true },
    { "id": "maxMp", "name": "최대 MP", "unit": "", "cat": "survival", "inCP": true },
    { "id": "def", "name": "방어력", "unit": "", "cat": "survival", "inCP": true },
    { "id": "dmgReduce", "name": "받는 피해 감소", "unit": "%", "cat": "survival", "inCP": false },
    { "id": "manaGuard", "name": "MP 보호막", "unit": "%", "cat": "survival", "inCP": false },
    { "id": "stance", "name": "넉백 저항", "unit": "%", "cat": "survival", "cap": 100, "inCP": false },
    { "id": "speed", "name": "이동속도", "unit": "x%", "cat": "util", "cap": 140, "inCP": false },
    { "id": "jump", "name": "점프력", "unit": "x%", "cat": "util", "cap": 123, "inCP": false },
    { "id": "expPct", "name": "경험치 획득", "unit": "%p", "cat": "util", "inCP": false },
    { "id": "dropPct", "name": "아이템 드랍률", "unit": "%p", "cat": "util", "inCP": false },
    { "id": "steelPct", "name": "스틸 획득", "unit": "%p", "cat": "util", "inCP": false },
    { "id": "potionPct", "name": "물약 회복량", "unit": "%p", "cat": "util", "inCP": false }
  ]
};
