// =============================================================
// main.js — 게임 시작 버튼 역할: Phaser 설정, 화면 맞춤, 종료 시 저장
// =============================================================
(function () {
  const stage = document.getElementById('stage');

  // 화면 맞춤: 1280×720 무대 전체(게임+UI)를 창 크기에 맞게 확대/축소
  // (Phaser Scale.FIT과 같은 효과. HTML UI도 같은 비율로 함께 커지게 하려고 무대째로 맞춘다)
  // 2026-12-11 모바일 보정: 주소창이 접히고 펴질 때 바뀌는 '실제 보이는 영역'(visualViewport) 기준으로 맞춘다
  //   (예전: innerWidth 기준 + 무대가 문서 폭을 넓혀서 휴대폰에서 오른쪽으로 쏠려 보이고 터치가 어긋났다)
  // 2026-12-11 (DIR-015) 휴대폰 보정 3가지
  //   ① 가로가 긴 폰(19.5:9 · 20:9)은 게임 폭을 1280 → 최대 1760으로 넓혀 좌우 검은 여백 제거 (높이 720은 그대로)
  //   ② 글씨·HUD·창을 조금 크게 (--mz · --wz 배율, 숫자는 balance.mobile)
  //   ③ 자판이 올라와도 게임 크기는 그대로 두고, 입력칸이 자판 위로 보이도록 무대만 위로 민다
  const mobile = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const typing = () => { const a = document.activeElement; return mobile() && a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };
  let VW = 1280, base = null, kbShift = 0;
  BW.VW = VW;
  function fit() {
    const vv = window.visualViewport, vw = vv ? vv.width : window.innerWidth, vh = vv ? vv.height : window.innerHeight;
    const MB = BW.data.balance.mobile || {};
    if (typing() && base) {               // ③ 자판이 떠 있는 동안: 배율·폭은 고정
      const r = document.activeElement.getBoundingClientRect();
      const visBottom = (vv ? vv.offsetTop + vv.height : window.innerHeight) - 14;
      kbShift = Math.max(0, r.bottom + kbShift - visBottom);
      stage.style.top = base.top - kbShift + 'px';
      return;
    }
    kbShift = 0;
    // ① 게임 폭: 휴대폰 가로 화면이면 화면 비율에 맞춰 넓힌다
    const W = mobile() && vw > vh ? Math.round(Math.min(MB.maxWidth || 1280, Math.max(1280, 720 * vw / vh))) : 1280;
    if (W !== VW) { VW = W; BW.VW = W; stage.style.width = W + 'px'; }
    if (BW.game && BW.game.isBooted && BW.game.scale.width !== VW) { BW.game.scale.resize(VW, 720); BW.bus && BW.bus.emit('viewresize', VW); }
    const s = Math.min(vw / VW, vh / 720);
    base = { left: (vv ? vv.offsetLeft : 0) + vw / 2, top: (vv ? vv.offsetTop : 0) + vh / 2 };
    stage.style.left = base.left + 'px'; stage.style.top = base.top + 'px';
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    BW.scale = s;
    // ② 휴대폰 글씨 배율 (넓은 폰은 1.2배, 16:9 태블릿은 1.1배 — 위쪽 HUD끼리 겹치지 않게)
    const mob = mobile();
    stage.style.setProperty('--mz', mob ? (VW >= (MB.wideFrom || 1480) ? MB.uiScale || 1 : MB.uiScaleNarrow || 1) : 1);
    stage.style.setProperty('--wz', mob ? MB.winScale || 1 : 1);
    document.body.classList.toggle('mob', mob);
    // 게임 캔버스가 만들어진 뒤에만 Phaser에 크기 변경을 알린다 (터치 좌표 보정용)
    if (BW.game && BW.game.isBooted && BW.game.canvas) BW.game.scale.refresh();
    const portrait = BW.util.isTouch() && vh > vw;
    document.getElementById('rotate').classList.toggle('show', portrait);
  }
  // 입력칸을 누르거나 떠날 때도 다시 맞춘다 (자판이 올라오는 데 시간이 걸려 몇 번 나눠 확인)
  document.addEventListener('focusin', () => { if (typing()) [150, 400, 800].forEach(t => setTimeout(fit, t)); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!typing()) fit(); }, 120));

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
    // 앱 자동 업데이트(OTA 방식): 앱을 켜거나 다시 화면으로 돌아올 때 새 버전 확인 → 다 받으면 저장 후 한 번 새로 고침
    //   (보스 원정 중이면 끊지 않고, 다음에 앱을 켤 때 새 버전으로 열림)
    const hadCtl = !!navigator.serviceWorker.controller;   // 첫 설치 때는 새로 고치지 않는다
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadCtl || reloading) return;
      if (BW.world && BW.world.raid) { BW.bus.emit('toast', '새 버전을 받았습니다 — 다음에 앱을 켜면 적용됩니다', 'ok'); return; }
      reloading = true; saveNow();
      BW.bus.emit('toast', '새 버전을 받았습니다 — 잠시 후 다시 불러옵니다', 'ok');
      setTimeout(() => location.reload(), 900);
    });
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {}));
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
