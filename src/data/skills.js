// =============================================================
// skills.js — 직업별 스킬 (기본공격 · 액티브 · 버프 · 1차 액티브 · 1차 패시브)
// slot: 어떤 키로 쓰는지 (attack=Z, skill1=A, skill2=S, skill3=D, 패시브는 null)
// form: melee(앞쪽 근접) / projectile(투사체) / dash(돌진 후 타격) / area(범위)
// dmg: 데미지 배율 (1.0 = 100%), dmgPerLv: 스킬 레벨 1당 증가
// hits: 타격 횟수, targets: 최대 대상 수, pierce: 투사체 관통 수
// tier: 0 = 초보자, 1 = 1차 전직 후, 2 = 2차 전직(Lv 60) 후 배울 수 있음
// type "move" = 이동기 (1차 전직 시 자동 습득, SP 불필요): move.air = double(2단 점프, airPow=점프력 배율) / blinkUp(위로 순간이동 up px)
//   move.dash = dash(돌진) / blink(순간이동), dist = 이동 거리 px
// buff/passive 효과 키: defPct atkPct critAdd speedPct jumpPct manaGuard hpPct mpPct defFlat
// maxLv (스킬 상한, 2026-12-11 운영자 지시 T44): 다음 전직 전까지 받는 스킬 포인트(SP)를 하나도 남김없이 쓸 수 있게 맞춘다
//   SP 예산 = 전직 전 Lv 2~10 × spPerLevel(1) = 9 + 1차 전직 후 Lv 11~levelCap(60) × spPerLevelAdvanced(3) = 150 → 합계 159
//   직업마다 상한 합계 160 = 초보 액티브 40 + 버프 20 + 1차 액티브 60 + 1차 패시브 40 (≥ 159 → 남는 SP 0)
//   위력은 레벨마다 같은 양(dmgPerLv · buffPerLv · passivePerLv)씩 직선으로 오른다
//   ※ 다음 전직(3차 Lv 100)을 열거나 levelCap을 바꾸면 이 예산을 다시 계산할 것
// 2차 전직 스킬 (2026-12-12 DIR-017 · DIR-018에서 '3차' → '2차'로 명칭 정정 · tier 2 · Lv 60 시련 보스 → 전용 퀘스트 → 2차 전직)
//   위력 (DIR-020, 2026-12-12 운영자 지시 '50% 이상 상향'): 시작 위력 ×2.2 · 레벨당 증가 ×1.6, 만렙 1타가 1차 공격 스킬 만렙 1타의 1.2배 이상이 되도록 보정
//   SP 예산: Lv 61~100 × 3 = 120 → 직업마다 2차 스킬 상한 합계 120 (액티브 40 + 액티브 40 + 패시브 40) → 남는 SP 0
//   form "pillar" = 세로 범위 공격: 가로 range(around면 양옆) × 위로 vUp · 아래로 vDown px → 내 위층 · 아래층 몬스터까지 맞는다 (층 간격 220px)
//   fx: 2차 전용 연출 이름 (scenes/world_t3.js) · slot: 처음 배치될 칸 (스킬창에서 바꿀 수 있음)
// =============================================================
BW.data.skills = {
  "warrior": [
    { "id": "w_basic", "name": "베기", "slot": "attack", "type": "attack", "form": "melee", "tier": 0, "unlockLv": 1, "maxLv": 0, "mp": 0, "cd": 0.45, "dmg": 1.0, "dmgPerLv": 0, "hits": 1, "targets": 2, "range": 85, "desc": "앞을 베어 최대 2마리 공격" },
    { "id": "w_power", "name": "파워 스트라이크", "slot": "skill1", "type": "attack", "form": "melee", "tier": 0, "unlockLv": 1, "maxLv": 40, "mp": 4, "cd": 0.6, "dmg": 2.2, "dmgPerLv": 0.1, "hits": 1, "targets": 1, "range": 100, "desc": "강하게 내려쳐 220% 피해" },
    { "id": "w_iron", "name": "아이언 바디", "slot": "skill2", "type": "buff", "tier": 0, "unlockLv": 3, "maxLv": 20, "mp": 8, "cd": 1, "duration": 30, "buff": { "defPct": 20 }, "buffPerLv": { "defPct": 1.5 }, "desc": "30초간 받는 피해 감소" },
    { "id": "w_storm", "name": "폭풍 베기", "slot": "skill3", "type": "attack", "form": "melee", "tier": 1, "unlockLv": 10, "maxLv": 60, "mp": 10, "cd": 0.9, "dmg": 1.8, "dmgPerLv": 0.08, "hits": 2, "targets": 5, "range": 140, "desc": "넓게 두 번 베어 최대 5마리" },
    { "id": "w_mastery", "name": "검술 숙련", "slot": null, "type": "passive", "tier": 1, "unlockLv": 10, "maxLv": 40, "passive": { "atkPct": 5, "hpPct": 5 }, "passivePerLv": { "atkPct": 1, "hpPct": 1 }, "desc": "공격력과 최대 HP 증가" },
    { "id": "w_leap", "name": "돌진 도약", "slot": null, "type": "move", "tier": 1, "unlockLv": 10, "maxLv": 0, "mp": 3, "cd": 0.5, "move": { "air": "double", "airPow": 0.9, "dash": "dash", "dist": 230 }, "desc": "1차 전직 이동기 · 공중에서 ↑ = 2단 점프 · ←← / →→ = 앞으로 돌진" },
    { "id": "w_skyrend", "name": "천공 가르기", "slot": "skill4", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 60, "maxLv": 40, "mp": 26, "cd": 1.3, "dmg": 6.6, "dmgPerLv": 0.192, "hits": 3, "targets": 8, "range": 380, "vUp": 250, "vDown": 250, "fx": "blades", "desc": "앞쪽을 세로로 세 번 갈라 위·아래층까지 최대 8마리 (660% ×3)" },
    { "id": "w_quake", "name": "대지 분쇄", "slot": "skill5", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 63, "maxLv": 40, "mp": 32, "cd": 2.0, "dmg": 5.72, "dmgPerLv": 0.16, "hits": 2, "targets": 12, "range": 320, "around": true, "vUp": 120, "vDown": 320, "fx": "quake", "desc": "땅을 내리찍어 주변과 아래층까지 최대 12마리 (572% ×2)" },
    { "id": "w_lord", "name": "군주의 위엄", "slot": null, "type": "passive", "tier": 2, "unlockLv": 60, "maxLv": 40, "passive": { "atkPct": 8, "hpPct": 8, "defPct": 4}, "passivePerLv": { "atkPct": 1, "hpPct": 1, "defPct": 0.3}, "desc": "공격력 · 최대 HP · 받는 피해 감소" }
  ],
  "mage": [
    { "id": "m_basic", "name": "매직 볼트", "slot": "attack", "type": "attack", "form": "projectile", "tier": 0, "unlockLv": 1, "maxLv": 0, "mp": 0, "cd": 0.55, "dmg": 1.0, "dmgPerLv": 0, "hits": 1, "pierce": 1, "range": 350, "speed": 700, "desc": "마법 구체 발사" },
    { "id": "m_energy", "name": "에너지 볼트", "slot": "skill1", "type": "attack", "form": "projectile", "tier": 0, "unlockLv": 1, "maxLv": 40, "mp": 5, "cd": 0.6, "dmg": 2.0, "dmgPerLv": 0.1, "hits": 1, "pierce": 3, "range": 380, "speed": 800, "desc": "3마리를 관통하는 200% 볼트" },
    { "id": "m_guard", "name": "매직 가드", "slot": "skill2", "type": "buff", "tier": 0, "unlockLv": 3, "maxLv": 20, "mp": 8, "cd": 1, "duration": 30, "buff": { "manaGuard": 30 }, "buffPerLv": { "manaGuard": 2 }, "desc": "받는 피해의 일부를 MP가 대신 받음" },
    { "id": "m_arc", "name": "아크 라이트닝", "slot": "skill3", "type": "attack", "form": "area", "tier": 1, "unlockLv": 10, "maxLv": 60, "mp": 12, "cd": 1.0, "dmg": 1.7, "dmgPerLv": 0.08, "hits": 1, "targets": 6, "range": 320, "desc": "앞쪽 넓은 범위에 번개" },
    { "id": "m_amp", "name": "마력 증폭", "slot": null, "type": "passive", "tier": 1, "unlockLv": 10, "maxLv": 40, "passive": { "atkPct": 6, "mpPct": 10 }, "passivePerLv": { "atkPct": 1.5, "mpPct": 2 }, "desc": "마법 공격력과 최대 MP 증가" },
    { "id": "m_tele", "name": "텔레포트", "slot": null, "type": "move", "tier": 1, "unlockLv": 10, "maxLv": 0, "mp": 5, "cd": 0.6, "move": { "air": "blinkUp", "up": 170, "dash": "blink", "dist": 260 }, "desc": "1차 전직 이동기 · 공중에서 ↑ = 위로 순간이동 · ←← / →→ = 앞으로 순간이동" },
    { "id": "m_starfall", "name": "별의 낙뢰", "slot": "skill4", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 60, "maxLv": 40, "mp": 30, "cd": 1.4, "dmg": 6.82, "dmgPerLv": 0.192, "hits": 2, "targets": 10, "range": 440, "vUp": 300, "vDown": 280, "fx": "stars", "desc": "하늘에서 별빛 번개 기둥 — 위·아래층까지 최대 10마리 (682% ×2)" },
    { "id": "m_vortex", "name": "공허 소용돌이", "slot": "skill5", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 63, "maxLv": 40, "mp": 36, "cd": 2.2, "dmg": 3.3, "dmgPerLv": 0.113, "hits": 5, "targets": 12, "range": 330, "around": true, "vUp": 260, "vDown": 260, "fx": "vortex", "desc": "주변 위아래를 빨아들이는 소용돌이 5회 타격 (330% ×5)" },
    { "id": "m_astral", "name": "성좌의 지혜", "slot": null, "type": "passive", "tier": 2, "unlockLv": 60, "maxLv": 40, "passive": { "atkPct": 10, "mpPct": 15}, "passivePerLv": { "atkPct": 1.5, "mpPct": 2}, "desc": "마법 공격력과 최대 MP 크게 증가" }
  ],
  "archer": [
    { "id": "a_basic", "name": "화살 쏘기", "slot": "attack", "type": "attack", "form": "projectile", "tier": 0, "unlockLv": 1, "maxLv": 0, "mp": 0, "cd": 0.5, "dmg": 1.0, "dmgPerLv": 0, "hits": 1, "pierce": 1, "range": 450, "speed": 900, "desc": "멀리 화살 발사" },
    { "id": "a_double", "name": "더블 샷", "slot": "skill1", "type": "attack", "form": "projectile", "tier": 0, "unlockLv": 1, "maxLv": 40, "mp": 4, "cd": 0.6, "dmg": 1.3, "dmgPerLv": 0.06, "hits": 2, "pierce": 1, "range": 460, "speed": 950, "desc": "130% 화살 2연발" },
    { "id": "a_focus", "name": "포커스", "slot": "skill2", "type": "buff", "tier": 0, "unlockLv": 3, "maxLv": 20, "mp": 8, "cd": 1, "duration": 30, "buff": { "critAdd": 10, "atkPct": 3 }, "buffPerLv": { "critAdd": 1, "atkPct": 0.5 }, "desc": "치명타 확률 증가" },
    { "id": "a_pierce", "name": "관통 화살", "slot": "skill3", "type": "attack", "form": "projectile", "tier": 1, "unlockLv": 10, "maxLv": 60, "mp": 10, "cd": 0.8, "dmg": 2.6, "dmgPerLv": 0.1, "hits": 1, "pierce": 6, "range": 560, "speed": 1100, "desc": "일직선 6마리 관통" },
    { "id": "a_eye", "name": "예리한 눈", "slot": null, "type": "passive", "tier": 1, "unlockLv": 10, "maxLv": 40, "passive": { "critAdd": 5, "atkPct": 3 }, "passivePerLv": { "critAdd": 1, "atkPct": 0.5 }, "desc": "치명타와 공격력 증가" },
    { "id": "a_wind", "name": "윈드 스텝", "slot": null, "type": "move", "tier": 1, "unlockLv": 10, "maxLv": 0, "mp": 3, "cd": 0.5, "move": { "air": "double", "airPow": 1.0, "dash": "dash", "dist": 210 }, "desc": "1차 전직 이동기 · 공중에서 ↑ = 높은 2단 점프 · ←← / →→ = 바람 대시" },
    { "id": "a_rain", "name": "폭풍 화살비", "slot": "skill4", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 60, "maxLv": 40, "mp": 26, "cd": 1.3, "dmg": 3.52, "dmgPerLv": 0.171, "hits": 4, "targets": 10, "range": 500, "vUp": 300, "vDown": 250, "fx": "arrows", "desc": "앞쪽 위아래에 화살비 4연타, 최대 10마리 (352% ×4)" },
    { "id": "a_skypierce", "name": "천궁 관통", "slot": "skill5", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 63, "maxLv": 40, "mp": 30, "cd": 1.8, "dmg": 9.68, "dmgPerLv": 0.256, "hits": 1, "targets": 8, "range": 560, "vUp": 320, "vDown": 80, "fx": "skybeam", "desc": "하늘로 솟는 거대한 빛 화살 — 위층까지 꿰뚫는 440% 일격" },
    { "id": "a_hawk", "name": "매의 눈", "slot": null, "type": "passive", "tier": 2, "unlockLv": 60, "maxLv": 40, "passive": { "critAdd": 8, "atkPct": 6}, "passivePerLv": { "critAdd": 0.5, "atkPct": 1}, "desc": "치명타와 공격력 증가" }
  ],
  "pirate": [
    { "id": "p_basic", "name": "충격파 펀치", "slot": "attack", "type": "attack", "form": "projectile", "tier": 0, "unlockLv": 1, "maxLv": 0, "mp": 0, "cd": 0.45, "dmg": 1.0, "dmgPerLv": 0, "hits": 1, "pierce": 1, "range": 200, "speed": 650, "desc": "짧은 충격파" },
    { "id": "p_dash", "name": "대시 어퍼", "slot": "skill1", "type": "attack", "form": "dash", "tier": 0, "unlockLv": 1, "maxLv": 40, "mp": 4, "cd": 0.7, "dmg": 2.1, "dmgPerLv": 0.1, "hits": 1, "targets": 3, "range": 110, "dash": 150, "desc": "돌진 후 210% 어퍼컷" },
    { "id": "p_buff", "name": "버프 업", "slot": "skill2", "type": "buff", "tier": 0, "unlockLv": 3, "maxLv": 20, "mp": 8, "cd": 1, "duration": 30, "buff": { "atkPct": 10 }, "buffPerLv": { "atkPct": 1 }, "desc": "30초간 공격력 증가" },
    { "id": "p_tornado", "name": "토네이도 킥", "slot": "skill3", "type": "attack", "form": "area", "tier": 1, "unlockLv": 10, "maxLv": 60, "mp": 12, "cd": 1.0, "dmg": 1.9, "dmgPerLv": 0.08, "hits": 2, "targets": 6, "range": 170, "around": true, "desc": "주변 360도 2회 타격" },
    { "id": "p_iron", "name": "강철 주먹", "slot": null, "type": "passive", "tier": 1, "unlockLv": 10, "maxLv": 40, "passive": { "atkPct": 5, "defFlat": 5 }, "passivePerLv": { "atkPct": 1, "defFlat": 1 }, "desc": "공격력과 방어력 증가" },
    { "id": "p_boost", "name": "부스터 점프", "slot": null, "type": "move", "tier": 1, "unlockLv": 10, "maxLv": 0, "mp": 3, "cd": 0.5, "move": { "air": "double", "airPow": 0.95, "dash": "dash", "dist": 250 }, "desc": "1차 전직 이동기 · 공중에서 ↑ = 2단 점프 · ←← / →→ = 긴 돌진" },
    { "id": "p_surge", "name": "벼락 해일", "slot": "skill4", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 60, "maxLv": 40, "mp": 28, "cd": 1.4, "dmg": 5.28, "dmgPerLv": 0.16, "hits": 3, "targets": 10, "range": 340, "around": true, "vUp": 240, "vDown": 280, "fx": "thunder", "desc": "벼락을 두른 충격파가 주변 위아래로 3번 (528% ×3)" },
    { "id": "p_depth", "name": "심해 폭뢰", "slot": "skill5", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 63, "maxLv": 40, "mp": 32, "cd": 1.9, "dmg": 7.48, "dmgPerLv": 0.208, "hits": 2, "targets": 10, "range": 400, "vUp": 120, "vDown": 320, "fx": "depth", "desc": "앞쪽 아래층까지 내리꽂는 폭뢰 (748% ×2)" },
    { "id": "p_captain", "name": "선장의 투지", "slot": null, "type": "passive", "tier": 2, "unlockLv": 60, "maxLv": 40, "passive": { "atkPct": 8, "defFlat": 10, "hpPct": 5}, "passivePerLv": { "atkPct": 1, "defFlat": 1, "hpPct": 0.5}, "desc": "공격력 · 방어력 · 최대 HP 증가" }
  ],
  "thief": [
    { "id": "t_basic", "name": "표창 던지기", "slot": "attack", "type": "attack", "form": "projectile", "tier": 0, "unlockLv": 1, "maxLv": 0, "mp": 0, "cd": 0.35, "dmg": 1.0, "dmgPerLv": 0, "hits": 1, "pierce": 1, "range": 250, "speed": 950, "desc": "빠른 표창" },
    { "id": "t_lucky", "name": "럭키 세븐", "slot": "skill1", "type": "attack", "form": "projectile", "tier": 0, "unlockLv": 1, "maxLv": 40, "mp": 4, "cd": 0.6, "dmg": 1.2, "dmgPerLv": 0.06, "hits": 2, "pierce": 1, "range": 300, "speed": 1000, "desc": "120% 표창 2연타" },
    { "id": "t_haste", "name": "헤이스트", "slot": "skill2", "type": "buff", "tier": 0, "unlockLv": 3, "maxLv": 20, "mp": 8, "cd": 1, "duration": 30, "buff": { "speedPct": 20, "jumpPct": 10 }, "buffPerLv": { "speedPct": 1, "jumpPct": 0.5 }, "desc": "이동속도·점프력 증가" },
    { "id": "t_shadow", "name": "섀도우 스타", "slot": "skill3", "type": "attack", "form": "projectile", "tier": 1, "unlockLv": 10, "maxLv": 60, "mp": 11, "cd": 0.8, "dmg": 1.5, "dmgPerLv": 0.07, "hits": 3, "pierce": 2, "range": 340, "speed": 1050, "desc": "그림자 표창 3연타, 2마리 관통" },
    { "id": "t_vital", "name": "급소 노리기", "slot": null, "type": "passive", "tier": 1, "unlockLv": 10, "maxLv": 40, "passive": { "critAdd": 8, "atkPct": 3 }, "passivePerLv": { "critAdd": 1, "atkPct": 0.5 }, "desc": "치명타 확률 크게 증가" },
    { "id": "t_step", "name": "그림자 도약", "slot": null, "type": "move", "tier": 1, "unlockLv": 10, "maxLv": 0, "mp": 3, "cd": 0.45, "move": { "air": "double", "airPow": 0.85, "dash": "blink", "dist": 230 }, "desc": "1차 전직 이동기 · 공중에서 ↑ = 2단 점프 · ←← / →→ = 그림자 순간이동" },
    { "id": "t_brand", "name": "그림자 낙인", "slot": "skill4", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 60, "maxLv": 40, "mp": 26, "cd": 1.3, "dmg": 2.86, "dmgPerLv": 0.1, "hits": 5, "targets": 10, "range": 310, "around": true, "vUp": 260, "vDown": 260, "fx": "shadowmark", "desc": "주변 위아래 적에게 그림자 낙인 5연타 (286% ×5)" },
    { "id": "t_bladerain", "name": "칠흑의 칼날비", "slot": "skill5", "type": "attack", "form": "pillar", "tier": 2, "unlockLv": 63, "maxLv": 40, "mp": 30, "cd": 1.7, "dmg": 5.28, "dmgPerLv": 0.16, "hits": 3, "targets": 10, "range": 440, "vUp": 300, "vDown": 200, "fx": "bladerain", "desc": "앞쪽 하늘에서 칼날비 3연타 (528% ×3)" },
    { "id": "t_night", "name": "밤의 지배자", "slot": null, "type": "passive", "tier": 2, "unlockLv": 60, "maxLv": 40, "passive": { "critAdd": 6, "atkPct": 6, "speedPct": 5}, "passivePerLv": { "critAdd": 0.5, "atkPct": 1, "speedPct": 0.2}, "desc": "치명타 · 공격력 · 이동속도 증가" }
  ]
};
