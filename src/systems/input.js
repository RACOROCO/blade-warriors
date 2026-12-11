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
      if (MENU.includes(act) && !e.repeat) BW.bus && BW.bus.emit('menu', act);
    });
  });
  window.addEventListener('keyup', e => {
    actionsOf(e.code).forEach(act => down.delete(act));
  });
  // 창 밖으로 포커스가 나가면 키가 눌린 채로 남지 않게
  window.addEventListener('blur', () => down.clear());

  BW.sys.input = {
    isDown: act => down.has(act),
    justPressed: act => pressed.has(act),
    // 터치 버튼이 호출
    press(act) { if (!down.has(act)) pressed.add(act); down.add(act); if (MENU.includes(act)) BW.bus && BW.bus.emit('menu', act); },
    release(act) { down.delete(act); },
    // 매 프레임 끝에 호출 → '방금 눌림' 초기화
    endFrame() { pressed.clear(); },
    clear() { down.clear(); pressed.clear(); },
    keyName(act) {
      const kb = (BW.state && BW.state.keybinds) || BW.data.keys.defaults;
      const code = kb[act] || '';
      return BW.data.keys.names[code] || code.replace(/^Key/, '').replace(/^Digit/, '');
    }
  };
})();
