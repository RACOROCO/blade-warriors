// =============================================================
// touch.js — 휴대폰용 화면 버튼 (왼쪽 이동 패드 + 오른쪽 행동 버튼)
// 버튼은 키보드와 같은 '행동' 이름(attack, jump ...)을 input.js에 보낸다
// → 게임 코드는 키보드인지 터치인지 몰라도 된다 (규칙 5: PC·모바일 둘 다)
// =============================================================
(function () {
  const ui = BW.ui, input = () => BW.sys.input;
  const PREF = 'bw_touch';   // 기기별 설정 (캐릭터와 무관)
  const PREF_A = 'bw_touch_alpha';   // 버튼 투명도 (기기별)
  const MB = () => BW.data.balance.mobile;
  // [행동, 글자, 오른쪽 px, 아래 px, 크기 px, 종류]
  const BTNS = [
    ['attack', '공격', 46, 96, 126, 'big'],
    ['jump', '점프', 190, 84, 98, 'big2'],
    ['pickup', '줍기', 300, 84, 78, ''],
    ['skill1', 'A', 40, 238, 82, 'sk'],
    ['skill2', 'W', 132, 214, 76, 'sk'],
    ['skill3', 'D', 218, 186, 76, 'sk'],
    // 스킬 칸 4~6 (DIR-017): 스킬창에서 스킬을 놓은 칸만 보인다
    ['skill4', 'Q', 300, 176, 70, 'sk'],
    ['skill5', 'E', 226, 278, 68, 'sk'],
    ['skill6', 'R', 134, 306, 68, 'sk'],
    // 스킬 칸 7~8 (DIR-021 · 3차 설치형 · 하이퍼) — 키다운 스킬은 버튼을 누르고 있는 동안 계속 공격
    ['skill7', 'F', 310, 262, 64, 'sk'],
    ['skill8', 'G', 392, 234, 62, 'sk'],
    ['hpPotion', 'HP', 392, 90, 62, 'hp'],
    ['mpPotion', 'MP', 392, 162, 62, 'mp'],
    // 대시 버튼은 없앰 (2026-12-11 DIR-016): 이동 패드 방향 + 점프 두 번 = 그 방향 이동기 (← → 대시 · ↑ 2단 점프 · ↓ 내리꽂기)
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
    // 2026-12-11 (DIR-015): 손가락 크기에 맞게 패드·버튼을 touchScale(1.2)배로 — 위치(오른쪽·아래 여백)도 같은 비율
    const k = MB().touchScale || 1;
    box.style.setProperty('--ts', k);
    box.innerHTML = `<div class="pad" id="pad" style="bottom:${Math.round(92 * k)}px"><div class="pad-ring"></div><div class="pad-knob" id="knob"></div>
      <span class="pl">◀</span><span class="pr">▶</span><span class="pu">▲</span><span class="pd">▼</span></div>` +
      BTNS.map(([act, label, r, b, s, cls]) => `<button class="tb ${cls}" data-t="${act}" style="right:${Math.round(r * k)}px;bottom:${Math.round(b * k)}px;width:${Math.round(s * k)}px;height:${Math.round(s * k)}px">${label}</button>`).join('');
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
    ui.touch.icons();
  }

  ui.touch = {
    enabled,
    refresh() {
      const box = document.getElementById('touch'); if (!box) return;
      const hudOn = !document.getElementById('hud').classList.contains('hidden');
      const on = enabled() && hudOn;
      if (on && !built) build();
      ui.touch.applyAlpha();
      box.classList.toggle('hidden', !on);
      document.body.classList.toggle('touch-on', on);
    },
    // 스킬 버튼: 글자(A·W·D) 대신 실제 스킬 아이콘 (아직 안 배운 스킬은 흐리게)
    icons() {
      if (!built || !BW.state) return;
      document.querySelectorAll('#touch .tb.sk').forEach(el => {
        const s = BW.sys.char.skillBySlot(el.dataset.t);
        const lv = s ? BW.state.skills[s.id] || 0 : 0, off = !s || (s.maxLv > 0 && lv <= 0);
        const key = s ? s.id : '';
        if (el.dataset.ico !== key) { el.dataset.ico = key; el.innerHTML = s ? `<span class="tb-ico">${ui.skillIcon(s.id, s.name.slice(0, 2))}</span>` : ''; }
        el.classList.toggle('off', off);
        // 빈 칸 · 아직 전직 전인 스킬 칸(4~8)은 숨겨서 화면을 가리지 않게
        const extra = /skill[4-8]/.test(el.dataset.t);
        el.style.display = (!s && extra) || (s && extra && BW.state.adv < s.tier) ? 'none' : '';
      });
      // 물약 버튼 (DIR-019): 1·2번 칸에 등록한(또는 자동 선택될) 포션 그림 + 남은 개수
      document.querySelectorAll('#touch .tb.hp, #touch .tb.mp').forEach(el => {
        const kind = el.classList.contains('hp') ? 'hp' : 'mp', p = BW.sys.inv.potShown(kind);
        const key = (p.id || '-') + '|' + p.n + '|' + (p.reg ? 1 : 0);
        if (el.dataset.ico === key) return;
        el.dataset.ico = key;
        el.innerHTML = p.id ? `<span class="tb-ico">${ui.icon(p.id)}</span><small class="tb-n">${p.n}</small>` : kind.toUpperCase();
        el.classList.toggle('reg', !!p.reg); el.classList.toggle('off', !p.n);
      });
    },
    toggle() { localStorage.setItem(PREF, enabled() ? '0' : '1'); ui.touch.refresh(); },
    // 버튼 투명도: 메뉴(Esc)에서 고름, 기기마다 따로 저장
    alpha() { const v = parseFloat(localStorage.getItem(PREF_A)); return isNaN(v) ? MB().touchAlphaDefault : v; },
    setAlpha(v) { localStorage.setItem(PREF_A, String(v)); ui.touch.applyAlpha(); },
    applyAlpha() { const box = document.getElementById('touch'); if (box) box.style.setProperty('--ta', ui.touch.alpha()); }
  };
})();
