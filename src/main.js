// =============================================================
// main.js — 게임 시작 버튼 역할: Phaser 설정, 화면 맞춤, 종료 시 저장
// =============================================================
(function () {
  const stage = document.getElementById('stage');

  // 화면 맞춤: 1280×720 무대 전체(게임+UI)를 창 크기에 맞게 확대/축소
  // (Phaser Scale.FIT과 같은 효과. HTML UI도 같은 비율로 함께 커지게 하려고 무대째로 맞춘다)
  function fit() {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    BW.scale = s;
    // 게임 캔버스가 만들어진 뒤에만 Phaser에 크기 변경을 알린다 (터치 좌표 보정용)
    if (BW.game && BW.game.isBooted && BW.game.canvas) BW.game.scale.refresh();
    const portrait = BW.util.isTouch() && window.innerHeight > window.innerWidth;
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
  window.addEventListener('orientationchange', () => setTimeout(fit, 200));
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
