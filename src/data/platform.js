// =============================================================
// platform.js — 어디에 올리는 빌드인가 + 수익화 자리 (2026-12-09 DIR-006 '수익화' 보완)
// 규칙: { } 안은 JSON 형식 · 주석은 줄 맨 앞 // 만 (대시보드가 읽음)
// target: 지금 빌드가 올라갈 곳 — itch(1단계) / crazygames(2단계) / poki(2단계 대안, 웹 독점)
// portals.<id>
//   ads        : 광고 SDK로 '보상형 광고'를 켤 수 있는가 (itch.io는 광고 수익 구조가 없음 → false)
//   cloudSave  : 포털 계정 저장 (store.js가 자동 감지)
//   externalPay: 게임 밖 결제(계좌 입금 등) 안내를 보여도 되는가 — 광고 포털은 SDK 밖 결제를 허용하지 않음 → false
//   devPerks   : 개발자 특전 · 개발자 페이지 노출 허용
// adSlots: 보상형 광고를 넣을 자리 (플레이어가 '원할 때만' 보는 광고 — 규칙 8: 경험을 해치지 않는 쪽)
// products: 출시 후 판매 후보 (능력치를 파는 상품은 넣지 않는다 — Pay-to-win 리스크)
// =============================================================
BW.data.platform = {
  "target": "itch",
  "portals": {
    "itch": { "name": "itch.io", "stage": 1, "ads": false, "cloudSave": false, "externalPay": true, "devPerks": true, "revenue": "기부(Pay what you want)만 — 검증·데이터용" },
    "crazygames": { "name": "CrazyGames", "stage": 2, "ads": true, "cloudSave": true, "externalPay": false, "devPerks": false, "revenue": "SDK 광고 수익 배분 (Basic Launch는 광고 없음 → 지표 통과 시 Full Launch)" },
    "poki": { "name": "Poki", "stage": 2, "ads": true, "cloudSave": false, "externalPay": false, "devPerks": false, "revenue": "웹 독점 조건 · Poki 유입 수익 50/50 · 수동 심사" }
  },
  "adSlots": [
    { "id": "offline2x", "where": "복귀 보상 팝업", "reward": "오프라인 보상 2배", "cap": "복귀 1회당 1번", "status": "자리 구현 (포털 빌드에서 켜짐)" },
    { "id": "revive", "where": "사망 시", "reward": "그 자리에서 HP 50% 부활", "cap": "10분에 1번", "status": "예정" },
    { "id": "petTicket", "where": "펫 조련사 루루", "reward": "펫 소환권 1장", "cap": "하루 3번", "status": "예정" },
    { "id": "raidRetry", "where": "보스 원정 실패", "reward": "입장 횟수 1회 복구", "cap": "하루 1번", "status": "예정" }
  ],
  "products": [
    { "id": "cos_skin", "name": "외형(코스튬) · 펫 스킨", "type": "외형", "p2w": false, "when": "출시 후 (계정·결제 붙은 뒤)" },
    { "id": "slot_plus", "name": "캐릭터 슬롯 +1", "type": "편의", "p2w": false, "when": "출시 후" },
    { "id": "preset", "name": "스킬·장비 프리셋", "type": "편의", "p2w": false, "when": "출시 후" },
    { "id": "lib_plus", "name": "해방 강화 (1개월)", "type": "능력치", "p2w": true, "when": "DEC-11 결정 대기 — 광고 포털에서는 판매 불가" },
    { "id": "pet_ticket", "name": "펫 소환권 묶음", "type": "확률형", "p2w": true, "when": "DEC-12 결정 대기 — 확률 공개 유지" }
  ]
};
