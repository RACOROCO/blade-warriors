// =============================================================
// balance.js — 성장 곡선, 데미지 공식, 물리, 경제의 기본 숫자
// 규칙: 이 파일의 { } 안은 JSON 형식 (큰따옴표, 마지막 쉼표 금지)
//       주석은 줄 맨 앞의 // 로만 쓴다 → 대시보드 도감이 이 파일을 자동으로 읽기 때문
// =============================================================
BW.data.balance = {
// 다음 레벨까지 필요 EXP = floor((base × Lv^pow + add) × 조정계수)
// 조정계수 scale = [레벨, 배율] 기준점 — 기준점 사이는 직선으로 이어서 계산 (2026-12-09 DIR-006 "레벨업이 너무 쉬움")
//   Lv 1~5 = ×1 (튜토리얼 첫 5분 성장 쾌감 유지) → Lv 10 ×3 → Lv 20 ×5.5 → Lv 30 ×8.5 → Lv 45 ×11 → Lv 60 ×13 → Lv 120 ×20
//   결과(적정 사냥터 일반 몬스터 기준 레벨업 처치 수): Lv 10 약 22마리 · Lv 20 약 60 · Lv 30 약 125 · Lv 50 약 190 · Lv 59 약 260
//   이미 키운 캐릭터: 레벨은 그대로, 현재 레벨 안의 진행률(%)만 유지한 채 새 곡선으로 옮김 (save.js migrate SAVE_VER 4)
  "exp": { "base": 10, "pow": 1.5, "add": 5, "scale": [ [1, 1], [5, 1], [10, 3], [20, 5.5], [30, 8.5], [45, 11], [60, 13], [120, 20], [150, 24] ] },
// 실험 빌드 레벨 상한 (콘텐츠가 있는 곳까지만 — 2026-12-08 Lv 60 → 2026-12-12 Lv 100 · DIR-017 심연 세계 → 2026-12-12 Lv 150 · DIR-021 성운 회랑)
//   Lv 150 = 4차 전직이 열릴 자리 (추후 업데이트) · Lv 101~150에서 받는 SP 150 = 3차 스킬 상한 합계 150
  "levelCap": 150,
// 지금 열려 있는 전직 단계: maxAdvTier = 가장 높은 단계, advTiers = 실제로 열린 단계 목록
//   2026-12-12 (DIR-017 · DIR-018 명칭 정정): 2차 전직(Lv 60 · 시련의 보스 첫 처치 + 직업별 전용 퀘스트) 오픈
//   2026-12-12 (DIR-021): 3차 전직(Lv 100 · 시련의 보스 '성운의 집행자 세라핀' 첫 처치 + 직업별 시험) 오픈 · 4차(Lv 150)는 자리만
  "maxAdvTier": 3,
  "advTiers": [1, 2, 3],
// 1·2번 물약 칸 (DIR-019): 가방에서 포션을 '등록'하면 그 포션부터 사용. 등록 안 했거나 다 떨어지면 fallback 규칙으로 자동 선택
//   fallback: "weak" = 회복량이 가장 작은 것부터(아껴 쓰기) · "strong" = 가장 큰 것부터
  "potionSlots": { "fallback": "weak" },
// 2차 이상 전직 연출(전체 화면 의식) 길이(초) — 화면을 누르면 바로 넘어간다 (DIR-019)
  "advCeremony": { "sec": 4.6 },
// 스킬 단축키 칸 (기본공격 attack 제외) — 스킬창에서 어떤 스킬을 어느 칸(키)에 둘지 직접 고른다 (PC 키 · 휴대폰 버튼 공통)
//   2026-12-12 (DIR-021): 3차 스킬(키다운 · 설치 · 하이퍼)이 늘어 6칸 → 8칸 (F · G 키 추가)
  "skillSlots": ["skill1", "skill2", "skill3", "skill4", "skill5", "skill6", "skill7", "skill8"],
  "statPerLevel": 5,
  "spPerLevel": 1,
  "spPerLevelAdvanced": 3,
// 자동 분배 비율 (주스탯 : 부스탯)
  "autoRatio": [4, 1],
// 공격력 = 주스탯×main + 부스탯×sub + 장비 공격력
  "atk": { "main": 1.2, "sub": 0.3 },
  "damageRandom": [0.9, 1.1],
  "critBase": 0.05,
  "critPerLuk": 0.002,
  "critMult": 1.5,
// 힘 1당 최대 HP, 지능 1당 최대 MP 보너스
  "hpPerStr": 1,
  "mpPerInt": 1.5,
// 방어력 감소: 받는 피해 = 몬스터 공격 × (1 - 방어/(방어+defK))
  "defK": 60,
// 몬스터 처치 후 다시 생기는 시간(초)
  "respawnSec": 5,
// 사망 시 잃는 EXP 비율 (초보자 배려로 0)
  "deathExpLoss": 0,
// 5초마다 자연 회복 (최대치의 %)
  "regenPct": { "hp": 0.03, "mp": 0.04 },
  "regenEverySec": 5,
// 물리 (픽셀/초)
  "physics": { "gravity": 1500, "speed": 230, "jump": 640, "invulnMs": 900, "knockback": 220 },
  "pickupRange": 70,
  "interactRange": 90,
// 가방 칸 수 (DIR-020: 24 → 200) · mapWarp.steel = 월드 지도 바로가기 비용 (0 = 무료)
  "inventorySize": 200,
  "mapWarp": { "steel": 0 },
  "autoSaveSec": 10,
// 상점에 되팔 때 가격 비율
  "sellRatio": 0.4,
// 내 직업 장비가 떨어질 확률
  "jobDropBias": 0.7,
// 레벨 차이 EXP 보정: 몬스터가 나보다 이만큼 이상 낮으면 EXP 감소
  "expPenaltyGap": 5,
  "expPenaltyMult": 0.5,
// 치명타 데미지 기본값(%) — 예전 critMult 1.5와 같은 값 (1 + 50%)
  "critDmgBase": 50,
// 능력치 상한 (이동속도 140%, 점프력 123%, 방어율 무시 90%, 넉백 저항 100%)
  "caps": { "speed": 1.4, "jump": 1.23, "ignoreDef": 0.9, "stance": 1 },
// 공격 속도 1단계당 스킬 딜레이 감소 비율
  "atkSpeedCdStep": 0.03,
// 전투력 공식 가중치 (character-stats-spec.md 4장)
// 공격지표 = 공격력 × (1+데미지%+보스%) × (1−refBossDefRate×(1−방무)) × (1+치확×치뎀) × (1+최종뎀) × (1+공속×atkSpeedStep)
// 생존지표 = HP × (1 + 방어/(방어+defK)) + MP × mpWeight · 전투력 = 공격지표×atkWeight + 생존지표×survWeight
  "combatPower": { "refBossDefRate": 0.30, "atkSpeedStep": 0.05, "defK": 100, "mpWeight": 0.1, "atkWeight": 10, "survWeight": 0.5 },
// ---- 2026-12-08 DIR-005 ----
// 몬스터 추적: 서로 피해를 주고받지 않은 채 forgetSec초가 지나면 추적을 풀고, calmSec초 동안은 다시 쫓아오지 않는다
  "aggro": { "forgetSec": 3, "calmSec": 4, "sightX": 380, "sightY": 170 },
// 마을귀환서: 모든 몬스터가 dropChance 확률로 떨어뜨림 (상점에서도 판매)
  "returnScroll": { "item": "scroll_home", "dropChance": 0.01 },
// 해방 게이지(0~100): 일반 맵은 처치 1마리당 gainPerKill (적정 사냥터 약 5분 ≈ 분당 16마리 × 5 = 80마리 → 100%)
//   나보다 lowLvGap 이상 낮은 몬스터는 lowLvMult배 · 보스전은 보스 HP 1%를 깎을 때마다 bossGainPerHpPct
// bank · account(입금 계좌)는 여기 비워 두고 src/private/account.js(GitHub에 올라가지 않는 파일)에서 채운다 (2026-12-11 GitHub 공개 대비)
// 일반 해방: durationSec초 동안 stats 추가 / 해방 강화(유료 1개월): paid 값으로 대체 (critFix = 치명타 확률 100% 고정)
  "liberation": {
    "gainPerKill": 1.25, "lowLvGap": 5, "lowLvMult": 0.3, "bossGainPerHpPct": 2.5,
    "durationSec": 30, "stats": { "critRate": 30, "finalDmgPct": 30 },
    "paid": { "durationSec": 60, "critFix": true, "stats": { "finalDmgPct": 150, "bossDmgPct": 25 } },
    "price": "3,900원 / 1개월", "bank": "", "account": "", "payNote": "입금 확인 후 다음 업데이트에서 지급됩니다 (입금자명 = 캐릭터 이름)"
  },
// 이동기 공통: 방향키를 doubleTapMs 안에 두 번 누르면 대시 · 공중에서 ↑ 한 번 더 = 2단 점프 (직업별 수치는 skills.js의 move)
// skyHeadroom: 높은 맵(1080px)에서 맵 꼭대기 위로 비워 두는 하늘 높이(px) — 꼭대기 층에서 2단 점프·텔레포트해도 천장에 막히거나 화면 밖으로 사라지지 않게 (T43, 2026-12-11)
// teleTopMargin: 위로 텔레포트가 하늘 끝에서 이만큼 아래에서 멈춘다
// downPassMs · downDashPow: 공중에서 ↓ + 점프 = 아래로 이동기 (발판 통과 시간 · 내리꽂는 힘 = 점프력 배율) — 휴대폰은 패드 ← → + 점프 두 번 = 그 방향 대시 (DIR-016)
  "movement": { "doubleTapMs": 260, "dashMs": 170, "invulnMs": 200, "skyHeadroom": 240, "teleTopMargin": 60, "downPassMs": 220, "downDashPow": 1.3 },
// 펫: trailSec마다 캐릭터 위치를 기록해 그 길을 따라온다 · teleportDist 이상 멀어지면 순간이동
  "pet": { "trailSec": 0.1, "teleportDist": 600, "followGap": 70 },
// 보스 원정: 사망·시간 초과 = 실패 → 마을. 하루 입장 횟수는 bosses.js
  "raid": { "returnDelaySec": 6, "debuffIconMax": 5 },
// 휴대폰 화면 (2026-12-11 DIR-015) — 터치 기기에서만 적용, PC는 그대로 1280×720
//   maxWidth   : 가로가 긴 폰(20:9 등)은 게임 화면 폭을 넓혀 좌우 검은 여백을 없앤다 (가장 좁은 맵 1800px보다 작게)
//   uiScale    : 글씨·HUD 확대 배율 (화면 폭 wideFrom 이상) / uiScaleNarrow : 그보다 좁은 화면(16:9 태블릿)
//   winScale   : 창(가방·스탯·특전 …) 확대 배율 · touchScale : 이동 패드·버튼 크기 배율
//   touchAlpha : 터치 버튼 투명도 선택지 [이름, 불투명도] — 메뉴(Esc)에서 고른다, 기본값은 touchAlphaDefault
  "mobile": { "maxWidth": 1760, "wideFrom": 1480, "uiScale": 1.2, "uiScaleNarrow": 1.1, "winScale": 1.1, "touchScale": 1.2,
    "touchAlpha": [["진하게", 1], ["보통", 0.75], ["연하게", 0.5], ["흐리게", 0.3]], "touchAlphaDefault": 0.75 },
// 자동사냥 (T11 · 2026-12-14 · docs/auto-hunt-plan.md): AUTO 버튼 / T 키 = 풀오토 → 세미오토 → 매뉴얼 순환
//   order      : 버튼을 누를 때 바뀌는 순서 · start = 새 캐릭터의 처음 모드
//   modes      : 모드별로 하이퍼 스킬 · 해방(Space)을 자동으로 쓸지 (세미오토 = 큰 한 방은 유저가 직접)
//   potion     : HP·MP가 이 비율 아래면 물약 (물약 칸 규칙 그대로) · potionGapMs = 물약 사이 최소 간격
//   buffRenewSec : 버프가 이 초 안에 끝나면 미리 다시 건다 · buffNear = 이 거리(px) 안에 몬스터가 있을 때만 버프
//   mpReserve  : MP가 이 비율 이하면 공격 스킬을 아끼고 기본 공격만 (하이퍼 · 버프는 예외)
//   yieldSec   : 유저가 직접 이동·공격 키를 누르면 이 초 동안 자동사냥이 손을 뗀다
//   sameFloorY : 발 높이 차이가 이 px 안이면 '같은 층' · floorCost = 다른 층 몬스터를 고를 때 붙는 거리 벌점(층당 px)
//   jumpReach / airReach : 점프 한 번 / 2단 점프로 오를 수 있는 높이(px) — 발판 고르기용
//   dashDist   : 표적이 이만큼(px) 넘게 떨어져 있으면 대시 · stuckJumpSec / stuckGiveUpSec / skipSec = 끼임 판정
//   bigMobs    : 하이퍼 · 해방 · 키다운을 쓰는 최소 마릿수 (보스가 있으면 바로) · installMobs = 설치형 최소 마릿수
//   lootRange  : 근처에 몬스터가 없을 때 이 거리 안의 아이템을 주우러 간다 · allowRaid = 보스 원정 안에서도 자동사냥
  "autoHunt": {
    "order": ["full", "semi", "manual"], "start": "manual",
    "modes": { "full": { "hyper": true, "liberate": true }, "semi": { "hyper": false, "liberate": false } },
    "potion": { "hp": 0.4, "mp": 0.25 }, "potionGapMs": 600,
    "buffRenewSec": 3, "buffNear": 900, "mpReserve": 0.1, "yieldSec": 1.5,
    "sameFloorY": 70, "floorCost": 600, "jumpReach": 125, "airReach": 230,
    "dashDist": 600, "stuckJumpSec": 2.5, "stuckGiveUpSec": 4, "skipSec": 6,
    "bigMobs": 3, "installMobs": 2, "channelMobs": 2, "lootRange": 420, "allowRaid": true
  },
// 마을 귀환 포털: 모든 사냥터 왼쪽 위에 자동 배치 (steps = 올라가는 발판 [x, 윗면y, 너비], 포털은 마지막 발판 위)
//   땅(y 640) → 528 → 420 → 312 : 한 칸 108~112px = 점프 한 번(136px)으로 오를 수 있는 높이
  "homePortal": { "to": "village", "toX": 1100, "label": "⌂ 마을 귀환", "steps": [ [190, 528, 120], [60, 420, 120], [170, 312, 170] ], "x": 255 }
};
