// =============================================================
// cloud.js (데이터) — 계정 로그인 · 클라우드 저장 설정 (2026-12-11 DIR-015)
// 왜 Firebase? 무료(Spark 요금제: 하루 읽기 5만·쓰기 2만), 서버를 직접 운영하지 않아도 되고,
//            GitHub Pages 같은 정적 사이트에서도 구글 로그인 + 저장이 된다. (docs/cross-device-save.md B안)
//
// ▶ 운영자 설정 방법: docs/cloud-login-setup.md
//   firebase 칸이 비어 있으면 게임 안 '계정 로그인' 창은 '서버 연결 준비 중'으로만 보인다 (게임은 그대로 동작).
//   아래 값(apiKey 등)은 공개돼도 괜찮은 '주소' 같은 값이다. 실제 보안은 Firestore 규칙(내 저장만 읽기·쓰기)이 맡는다.
// =============================================================
BW.data.cloud = {
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  },
  sdk: '10.12.2',          // Firebase 라이브러리 버전 (gstatic CDN에서 불러옴 · 처음 로그인할 때만)
  collection: 'saves',     // Firestore 저장 위치: saves/{로그인 사용자 ID}
  autoUploadSec: 120,      // 게임이 저장된 뒤 이 시간(초) 안에 클라우드에도 자동으로 올림 (2분: 무료 쓰기 한도 하루 2만 회 안에서 약 660시간 플레이분 · DIR-016)
  newerGapSec: 5           // 두 저장의 시간 차이가 이보다 작으면 '같은 저장'으로 본다
};
