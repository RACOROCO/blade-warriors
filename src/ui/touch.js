// =============================================================
// touch.js — 휴대폰용 화면 버튼 (왼쪽 이동 패드 + 오른쪽 행동 버튼)
// 버튼은 키보드와 같은 '행동' 이름(attack, jump ...)을 input.js에 보낸다
// → 게임 코드는 키보드인지 터치인지 몰라도 된다 (규칙 5: PC·모바일 둘 다)
// =============================================================
(function () {
  const ui = BW.ui, input = () => BW.sys.input;
  const PREF = 'bw_touch';   // 기기별 설정 (캐릭터와 무관)
  // [행동, 글자, 오른쪽 px, 아래 px, 크기 px, 종류]
  const BTNS = [
    ['attack', '공격', 46, 96, 126, 'big'],
    ['jump', '점프', 190, 84, 98, 'big2'],
    ['pickup', '줍기', 300, 84, 78, ''],
    ['skill1', 'A', 40, 238, 82, 'sk'],
    ['skill2', 'W', 132, 214, 76, 'sk'],
    ['skill3', 'D', 218, 186, 76, 'sk'],
    ['hpPotion', 'HP', 392, 90, 62, 'hp'],
    ['mpPotion', 'MP', 392, 162, 62, 'mp'],
    ['dash', '대시', 300, 176, 66, 'mv'],          // 이동기 (1차 전직 후) — 공중에서 점프 한 번 더 = 2단 점프
    ['liberate', '해방', 46, 330, 70, 'lib']       // 해방 게이지 100%일 때
  ];
  let built = false;
  // 손가락을 버튼 밖으로 움직여도 계속 추적 (지원 안 되는 기기에서는 조용히 넘어간다)
  const capture = (el, id) => { try { el.setPointerCapture(id); } catch (e) { /* 무시 */ } };

  function enabled() {
    const v = localStorage.getItem(PREF);
    return v === null ? BW.util.isTouch() : v === '1';
  }

  function build() {
    const box = document.getElementById('touch');
    box.innerHTML = `<div class="pad" id="pad"><div class="pad-ring"></div><div class="pad-knob" id="knob"></div>
      <span class="pl">◀</span><span class="pr">▶</span><span class="pu">▲</span><span class="pd">▼</span></div>` +
      BTNS.map(([act, label, r, b, s, cls]) => `<button class="tb ${cls}" data-t="${act}" style="right:${r}px;bottom:${b}px;width:${s}px;height:${s}px">${label}</button>`).join('');
    // 행동 버튼
    box.querySelectorAll('.tb').forEach(el => {
      const act = el.dataset.t;
      const down = e => { e.preventDefault(); el.classList.add('on'); input().press(act); capture(el, e.pointerId); };
      const up = e => { e.preventDefault(); el.classList.remove('on'); input().release(act); };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
    });
    // 이동 패드: 누른 위치의 방향으로 ← → ↑ ↓
    const pad = box.querySelector('#pad'), knob = box.querySelector('#knob');
    let pid = null;
    const dirs = ['left', 'right', 'up', 'down'];
    const set = (cx, cy) => {
      const r = pad.getBoundingClientRect(), scale = r.width / 220;
      const dx = (cx - (r.left + r.width / 2)) / scale, dy = (cy - (r.top + r.height / 2)) / scale;
      const want = { left: dx < -22, right: dx > 22, up: dy < -48 && Math.abs(dy) > Math.abs(dx) * 0.7, down: dy > 48 && Math.abs(dy) > Math.abs(dx) * 0.7 };
      dirs.forEach(d => { if (want[d] && !input().isDown(d)) input().press(d); if (!want[d] && input().isDown(d)) input().release(d); });
      const len = Math.min(70, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      knob.style.transform = `translate(${Math.cos(a) * len}px, ${Math.sin(a) * len}px)`;
    };
    const clear = () => { pid = null; dirs.forEach(d => input().release(d)); knob.style.transform = ''; pad.classList.remove('on'); };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; pad.classList.add('on'); set(e.clientX, e.clientY); capture(pad, pid); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === pid) set(e.clientX, e.clientY); });
    pad.addEventListener('pointerup', e => { if (e.pointerId === pid) clear(); });
    pad.addEventListener('pointercancel', clear);
    built = true;
  }

  ui.touch = {
    enabled,
    refresh() {
      const box = document.getElementById('touch'); if (!box) return;
      const hudOn = !document.getElementById('hud').classList.contains('hidden');
      const on = enabled() && hudOn;
      if (on && !built) build();
      box.classList.toggle('hidden', !on);
      document.body.classList.toggle('touch-on', on);
    },
    toggle() { localStorage.setItem(PREF, enabled() ? '0' : '1'); ui.touch.refresh(); }
  };
})();
