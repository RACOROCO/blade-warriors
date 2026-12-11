// =============================================================
// main.js — 게임 시작 버튼 역할: Phaser 설정, 화면 맞춤, 종료 시 저장
// =============================================================
(function () {
  const stage = document.getElementById('stage');

  // 화면 맞춤: 1280×720 무대 전체(게임+UI)를 창 크기에 맞게 확대/축소
  // (Phaser Scale.FIT과 같은 효과. HTML UI도 같은 비율로 함께 커지게 하려고 무대째로 맞춘다)
  // 2026-12-11 모바일 보정: 주소창이 접히고 펴질 때 바뀌는 '실제 보이는 영역'(visualViewport) 기준으로 맞춘다
  //   (예전: innerWidth 기준 + 무대가 문서 폭을 넓혀서 휴대폰에서 오른쪽으로 쏠려 보이고 터치가 어긋났다)
  function fit() {
    const vv = window.visualViewport, vw = vv ? vv.width : window.innerWidth, vh = vv ? vv.height : window.innerHeight;
    const s = Math.min(vw / 1280, vh / 720);
    stage.style.left = (vv ? vv.offsetLeft : 0) + vw / 2 + 'px'; stage.style.top = (vv ? vv.offsetTop : 0) + vh / 2 + 'px';
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    BW.scale = s;
    // 게임 캔버스가 만들어진 뒤에만 Phaser에 크기 변경을 알린다 (터치 좌표 보정용)
    if (BW.game && BW.game.isBooted && BW.game.canvas) BW.game.scale.refresh();
    const portrait = BW.util.isTouch() && vh > vw;
    document.getElementById('rotate').classList.toggle('show', portrait);
  }

  BW.ui.init();

  BW.game = new Phaser.Game({
    type: Phaser.AUTO,
    width: 1280, height: 720,
    parent: 'game',
    backgroundColor: '#04101e',
    scale: { mode: Phaser.Scale.NONE },
    physics: { default: 'arcade', arcade: { gravity: { y: BW.data.balance.physics.gravity }, debug: false } },
    input: { keyboard: false },   // 키보드는 input.js가 직접 받는다
    scene: [BW.scenes.Boot, BW.scenes.Title, BW.scenes.World],
    banner: false
  });

  BW.game.events.once('ready', fit);
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => { setTimeout(fit, 200); setTimeout(fit, 600); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);

  // 휴대폰: 첫 터치에서 전체 화면 + 가로 고정 시도 (브라우저 주소창 없이 꽉 차게) — 앱(홈 화면 설치)으로 열면 처음부터 전체 화면
  function goFull() {
    if (!BW.util.isTouch()) return;
    const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    const inFull = document.fullscreenElement || document.webkitFullscreenElement || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches;
    const lock = () => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} setTimeout(fit, 300); };
    if (!inFull && rq) { try { const p = rq.call(el, { navigationUI: 'hide' }); p && p.then ? p.then(lock).catch(() => {}) : lock(); } catch (e) {} }
    else lock();
  }
  window.addEventListener('pointerdown', goFull, { passive: true });
  document.addEventListener('fullscreenchange', () => setTimeout(fit, 100));

  // 앱 설치(PWA): 오프라인 실행용 서비스 워커 — 파일로 직접 열 때(file://)는 건너뜀
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(() => {}));
  }
  fit();

  // 탭을 닫거나 휴대폰에서 앱을 내리면 저장 (모바일은 beforeunload가 안 올 때가 많아 pagehide/visibilitychange도 쓴다)
  function saveNow() {
    if (!BW.state) return;
    if (BW.world && BW.world.player && !BW.world.dead) BW.state.x = Math.round(BW.world.player.x);
    BW.sys.save.persist();
  }
  window.addEventListener('pagehide', saveNow);
  window.addEventListener('beforeunload', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
})();
