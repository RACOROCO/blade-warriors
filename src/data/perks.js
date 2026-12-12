// =============================================================
// perks.js — 우상단 '특전 수령' (관리자 · 카페 이벤트 · 오늘의 특전 · 개발자 특전)
// codeSha: 비밀번호를 tools/perk_code.py 로 바꾼 24글자 지문 (원문은 파일에 적지 않는다)
//   ※ 2026-12-08: FNV 8글자(codeHash) → SHA-256 24글자(codeSha)로 강화. 비밀번호는 그대로
// reward: items(아이템 ID 또는 {id, n}) · sp(스킬 포인트) · statPts · steel · pets(펫 번호 목록)
// once: true = 캐릭터마다 한 번 · repeat: "daily" = 하루 한 번 (자정에 다시 열림)
// dev: true = 개발자 전용 (카드에 🔒 표시, 비밀번호는 개발자 페이지에서만 확인)
// petKey: 펫 특전 — 마스터키 = 15종 전부, 마스터키+번호(예: 키7) = 그 펫 1마리 (pets 목록 = petCodes)
// daily: '오늘의 특전' — 오늘 날짜 YYMMDD (예: 2026-12-08 → 261208) 입력 시 지급 · 하루 한 번
// 새 이벤트 추가 = list에 한 줄 추가 (코드 수정 불필요)
// ※ 특전2 비밀번호는 요청서에 보상 설명이 적혀 있어 임시로 특전1과 같은 코드를 씀 (결정 대기)
// =============================================================
BW.data.perks = {
  "list": [
    { "id": "admin_set", "name": "[관리자의 권능] 세트", "desc": "Lv 1부터 착용 가능한 Lv 50급 장비 8종 (모자~신발) + 세트 효과", "codeSha": "9ec10ac3b0636dcbb4ef6ad3", "reward": { "items": ["admin_weapon", "admin_hat", "admin_top", "admin_bottom", "admin_gloves", "admin_shoes", "admin_necklace", "admin_ring"] }, "once": true },
    { "id": "skill_booster", "name": "[스킬 부스터]", "desc": "스킬 포인트 1,000 PT 지급", "codeSha": "9ec10ac3b0636dcbb4ef6ad3", "reward": { "sp": 1000 }, "once": true },
    {"id": "dev_set70", "name": "[개발자 특전] 심연 군주 세트 (Lv 70)", "desc": "Lv 70부터 착용하는 장비 8종 + 세트 효과 — 관리자의 권능 세트보다 모든 능력치가 높음", "codeSha": "20ecc0b6e2a89acd8e9676be", "reward": {"items": ["dev70_weapon", "dev70_hat", "dev70_top", "dev70_bottom", "dev70_gloves", "dev70_shoes", "dev70_necklace", "dev70_ring"]}, "once": true, "dev": true},
    {"id": "dev_lvup", "name": "[개발자 특전] 레벨업 쿠폰", "desc": "하루 한 번 · 레벨업 +1 쿠폰 10장 (하루 상한 10장)", "codeSha": "ff8f9a5c19ba4b8170bd9e92", "reward": {"items": [{"id": "coupon_lvup", "n": 10}]}, "repeat": "daily", "dev": true},
    { "id": "dev_power", "name": "[개발자 특전] 파괴신의 비약", "desc": "최종 데미지 +500% (30분) 비약 10개 · 하루 한 번", "codeSha": "0c97601e975e52e50de5e153", "reward": { "items": [ { "id": "dev_fd500", "n": 10 } ] }, "repeat": "daily", "dev": true },
    { "id": "dev_pets", "name": "[개발자 특전] 펫 수령", "desc": "마스터키 = 펫 15종 전부 · 마스터키 뒤에 펫 번호(1~15)를 붙이면 그 펫 1마리", "codeSha": "b0fb745c519a487d2526a48b", "petKey": true, "dev": true,
      "petCodes": { "1": "e391a31654be89f7f81a8f32", "2": "b78e3372a613f9813468787a", "3": "be0ab13639c2ecb9e081c0f7", "4": "2d972c63d49298233b76f2c6", "5": "d4bf5472f88f57d700480e3f", "6": "19dd38cdabeccebb055fa3a3", "7": "f968b7110dc9b259f419c0f8", "8": "9efa1b160da78de2503ef42f", "9": "0298bf6762bbfdb61eaf6b67", "10": "39a6885bc7f5dfea8aefa1e0", "11": "68117c5907b4dfb94b544919", "12": "893a1bd1c193e0b5dd8fc434", "13": "dda6c214c17d9098e6dfb753", "14": "6a92ab0ff2aa9d58dd84d9ad", "15": "5d98748214f167c71d35ac17" } }
  ],
  "daily": { "id": "today", "name": "오늘의 특전", "prompt": "오늘 날짜 YYMMDD 입력하면 특전을 드립니다~!", "example": "예) 2026년 12월 8일 → 261208",
    "reward": { "items": [ { "id": "coupon_exp20", "n": 3 }, { "id": "coupon_exp50", "n": 3 }, { "id": "coupon_fd5", "n": 3 } ] } }
};
