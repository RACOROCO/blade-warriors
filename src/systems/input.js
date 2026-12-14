// =============================================================
// input.js — 키보드와 모바일 터치를 '행동(action)' 하나로 통합
// 게임 코드는 "Z키가 눌렸나?"가 아니라 "attack 행동이 눌렸나?"만 묻는다.
// → 키 설정을 바꾸거나 터치 버튼을 붙여도 게임 코드는 그대로.
// =============================================================
(function () {
  const down = new Set();      // 지금 누르고 있는 행동
  const pressed = new Set();   // 이번 프레임에 새로 눌린 행동 (한 번만 true)
  // 창 열기 같은 메뉴 행동은 게임이 멈춰 있어도 바로 처리되도록 이벤트로 보낸다
  const MENU = ['inven', 'stat', 'skill', 'quest', 'guide', 'map', 'pet', 'close', 'mapsum', 'talk', 'medal'];
  // 자동사냥 (T11 · 2026-12-14): 자동사냥이 대신 누르는 '가상 키'. 진짜 키와 합쳐서 게임에 전달한다
  //   → 2단 점프 · 텔레포트 · 발판 내려가기 · 혼돈/빙결 디버프가 손으로 할 때와 똑같이 동작
  const vDown = new Set(), vPressed = new Set();
  // 유저가 직접 누른 '조작' 키 (창 열기 같은 메뉴 키는 빼고) → 자동사냥이 잠깐 손을 뗀다
  const PLAY = ['left', 'right', 'up', 'down', 'jump', 'attack', 'pickup', 'dash', 'liberate',
    'skill1', 'skill2', 'skill3', 'skill4', 'skill5', 'skill6', 'skill7', 'skill8'];
  let lastReal = 0;
  const touchReal = act => { if (PLAY.includes(act)) lastReal = performance.now(); };

  // 키 하나에 행동이 여러 개일 수 있다 (↑ = jump + up). 그래서 목록으로 돌려준다
  function actionsOf(code) {
    const kb = (BW.state && BW.state.keybinds) || BW.data.keys.defaults;
    const out = [];
    for (const act in kb) if (kb[act] === code) out.push(act);
    return out;
  }

  function isTyping(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  }

  window.addEventListener('keydown', e => {
    if (isTyping(e)) return;
    const acts = actionsOf(e.code);
    if (e.code === 'Space') e.preventDefault();   // 스페이스 = 해방 (페이지 스크롤은 막는다)
    if (!acts.length) return;
    e.preventDefault(); // 방향키로 페이지가 스크롤되지 않게
    acts.forEach(act => {
      if (!down.has(act)) pressed.add(act);
      down.add(act);
      touchReal(act);
      if (MENU.includes(act) && !e.repeat) BW.bus && BW.bus.emit('menu', act);
      if (act === 'auto' && !e.repeat && BW.sys.auto) BW.sys.auto.cycle();   // T = 자동사냥 모드 순환
    });
  });
  window.addEventListener('keyup', e => {
    actionsOf(e.code).forEach(act => down.delete(act));
  });
  // 창 밖으로 포커스가 나가면 키가 눌린 채로 남지 않게
  window.addEventListener('blur', () => down.clear());

  BW.sys.input = {
    isDown: act => down.has(act) || vDown.has(act),
    justPressed: act => pressed.has(act) || vPressed.has(act),
    // 터치 버튼이 호출
    press(act) { if (!down.has(act)) pressed.add(act); down.add(act); touchReal(act); if (MENU.includes(act)) BW.bus && BW.bus.emit('menu', act); },
    release(act) { down.delete(act); },
    // 매 프레임 끝에 호출 → '방금 눌림' 초기화
    endFrame() { pressed.clear(); vPressed.clear(); },
    clear() { down.clear(); pressed.clear(); vDown.clear(); vPressed.clear(); },
    // 자동사냥: 이번 프레임에 누르고 있을 가상 키 목록 (지난 프레임에 없던 키는 '방금 눌림'도 된다)
    setVirtual(acts) {
      const next = new Set(acts || []);
      next.forEach(a => { if (!vDown.has(a)) vPressed.add(a); });
      vDown.clear(); next.forEach(a => vDown.add(a));
    },
    // 유저가 직접 조작 키를 누르고 있거나, 마지막으로 누른 지 sec초가 안 됐나?
    realActive(sec) { return [...down].some(a => PLAY.includes(a)) || performance.now() - lastReal < sec * 1000; },
    keyName(act) {
      const kb = (BW.state && BW.state.keybinds) || BW.data.keys.defaults;
      const code = kb[act] || '';
      return BW.data.keys.names[code] || code.replace(/^Key/, '').replace(/^Digit/, '');
    }
  };
})();
