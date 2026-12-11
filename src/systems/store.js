// =============================================================
// store.js — 저장소 어댑터 (DIR-006 · '상용 클라우드 저장' 지연건 해결안)
// 왜? 지금까지 게임이 localStorage를 직접 불러서, 클라우드 저장을 붙이려면 save.js를 통째로 고쳐야 했다.
//      이제 모든 캐릭터 저장은 BW.store 를 거친다 → 저장 장소를 바꿀 때 이 파일만 바꾸면 된다.
// 저장 장소(backend)
//   local      : 브라우저 localStorage (지금 · itch.io)
//   crazygames : CrazyGames SDK Data 모듈 — localStorage와 같은 getItem/setItem 모양, 로그인 유저는 기기 간 자동 동기화
//                (2단계 포털 진출 때 SDK 스크립트만 넣으면 자동으로 이쪽을 쓴다. 게스트는 SDK가 알아서 기기 저장)
//   (출시 후) firebase : 자체 ID/PW 로그인 — docs/cross-device-save.md B안
// =============================================================
(function () {
  const local = {
    name: 'local',
    getItem: k => localStorage.getItem(k),
    setItem: (k, v) => localStorage.setItem(k, v),
    removeItem: k => localStorage.removeItem(k)
  };
  // CrazyGames SDK v3: window.CrazyGames.SDK.data (SDK init 후 사용 가능)
  function crazy() {
    const d = window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.data;
    if (!d) return null;
    return { name: 'crazygames', getItem: k => d.getItem(k), setItem: (k, v) => d.setItem(k, v), removeItem: k => d.removeItem(k) };
  }
  let backend = local;
  BW.store = {
    get name() { return backend.name; },
    getItem(k) { try { return backend.getItem(k); } catch (e) { return null; } },
    setItem(k, v) { backend.setItem(k, v); },          // 실패(용량 부족 등)는 호출한 쪽(save.js)이 처리
    removeItem(k) { try { backend.removeItem(k); } catch (e) { /* 무시 */ } },
    // 포털 SDK가 준비되면 호출 (자동 감지도 시도). 바꾼 뒤에는 그쪽 저장을 읽는다
    use(b) { if (b && b.getItem && b.setItem) backend = b; return backend.name; },
    detect() { const c = crazy(); if (c) backend = c; return backend.name; }
  };
  BW.store.detect();
})();
