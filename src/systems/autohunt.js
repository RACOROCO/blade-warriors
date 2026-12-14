// =============================================================
// autohunt.js — 자동사냥 '모드' 상태 (T11 · 2026-12-14 · docs/auto-hunt-plan.md)
// full = 풀오토 (하이퍼·해방 포함 모든 스킬) / semi = 세미오토 (하이퍼·해방은 직접) / manual = 매뉴얼
// AUTO 버튼이나 T 키를 누를 때마다 balance.autoHunt.order 순서로 바뀐다 (풀 → 세미 → 매뉴얼 → 풀 …)
// 모드는 캐릭터의 settings.autoMode에 저장 → 맵을 옮기거나 다시 접속해도 그대로
// 실제로 몬스터를 찾아 싸우는 판단은 scenes/world_auto.js가 한다 (여기는 '지금 어떤 모드인가'만)
// =============================================================
(function () {
  const A = () => BW.data.balance.autoHunt;
  const LABEL = { full: '풀오토', semi: '세미오토', manual: '매뉴얼' };
  const SHORT = { full: '풀', semi: '세미', manual: '끔' };

  function mode() {
    const st = BW.state; if (!st) return 'manual';
    const m = st.settings && st.settings.autoMode;
    return A().order.includes(m) ? m : (A().start || 'manual');
  }
  function set(m) {
    const st = BW.state; if (!st || !A().order.includes(m)) return;
    st.settings = st.settings || {};
    if (st.settings.autoMode === m) return;
    st.settings.autoMode = m;
    BW.bus.emit('autoMode', m);
    BW.bus.emit('toast', `자동사냥: ${LABEL[m]}${m === 'semi' ? ' (하이퍼 · 해방은 직접)' : ''}`, m === 'manual' ? 'info' : 'ok');
    BW.sys.audio && BW.sys.audio.play(m === 'manual' ? 'close' : 'ui');
    BW.sys.save.persist();
  }
  // 다음 모드로 (매뉴얼 다음은 다시 풀오토)
  function cycle() {
    const o = A().order, i = o.indexOf(mode());
    set(o[(i + 1) % o.length]);
  }

  BW.sys.auto = {
    mode, set, cycle,
    on: () => mode() !== 'manual',
    // 이 모드에서 하이퍼 스킬 · 해방을 자동으로 쓰나? (매뉴얼은 둘 다 false)
    allow: key => { const c = A().modes[mode()]; return !!(c && c[key]); },
    label: m => LABEL[m || mode()],
    short: m => SHORT[m || mode()]
  };
})();
