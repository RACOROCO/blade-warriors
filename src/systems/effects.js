// =============================================================
// effects.js — '버프 레이어'에 더해지는 효과들 (DIR-005)
//   ① 시간제 쿠폰 (오늘의 특전 경험치 +20% · +50% · 최종 데미지 +5% · 개발자 비약 +500%)
//      → 실제 시간 기준이라 저장된다 (게임을 꺼도 시간이 흐름)
//   ② 해방 모드 (게이지 100% → 스페이스바) · 유료 해방 강화
//   ③ 보스 디버프 (치명타 −10%p, 물약 효과 −15% ...) → 런타임만 (맵을 나가면 풀림)
// 숫자는 data/balance.js liberation · data/items.js effect.timed · data/bosses.js debuffs
// =============================================================
(function () {
  const S = () => BW.state;
  const B = () => BW.data.balance;
  const now = () => performance.now();
  const rt = { lib: null, debuffs: {}, shadow: 0 };     // lib = { until, dur, paid } · debuffs = id → { def, until, dur }

  // ---------- ① 시간제 쿠폰 ----------
  // 같은 종류(key)를 또 쓰면 남은 시간에 더해진다 (최대 3시간)
  function useTimed(it, id) {
    const st = S(), e = it.effect.timed, t = Date.now();
    const cur = st.timed[e.key];
    const base = cur && cur.until > t ? cur.until : t;
    st.timed[e.key] = { until: Math.min(t + 3 * 3600e3, base + e.sec * 1000), stats: e.stats, name: it.name, item: id, sec: e.sec };
    BW.bus.emit('stats');
    return true;
  }
  function timedList() {
    const st = S(), t = Date.now(); if (!st) return [];
    return Object.entries(st.timed || {}).filter(([k, v]) => { if (v.until <= t) { delete st.timed[k]; return false; } return true; });
  }

  // ---------- ② 해방 ----------
  function libCfg() {
    const L = B().liberation, st = S();
    return st && st.lib.paidUntil > Date.now() ? Object.assign({ name: '해방 강화', paid: true }, L.paid) : { name: '해방', paid: false, durationSec: L.durationSec, stats: L.stats };
  }
  function libActive() { return !!(rt.lib && rt.lib.until > now()); }
  function gauge() { const st = S(); return st ? st.lib.gauge : 0; }
  function gainLib(n) {
    const st = S(); if (!st || libActive() || n <= 0) return;
    const before = st.lib.gauge;
    st.lib.gauge = Math.min(100, before + n);
    if (before < 100 && st.lib.gauge >= 100) BW.bus.emit('libReady');
  }
  function liberate() {
    const st = S(); if (!st || libActive()) return false;
    if (st.lib.gauge < 100) { BW.bus.emit('toast', `해방 게이지 ${Math.floor(st.lib.gauge)}% — 100%가 되면 ${BW.sys.input.keyName('liberate')}`, 'info'); return false; }
    const c = libCfg();
    st.lib.gauge = 0;
    rt.lib = { until: now() + c.durationSec * 1000, dur: c.durationSec, paid: c.paid, name: c.name };
    BW.bus.emit('liberate', c); BW.bus.emit('stats');
    return true;
  }
  function libEnd() { if (rt.lib) { rt.lib = null; BW.bus.emit('liberateEnd'); BW.bus.emit('stats'); } }

  // ---------- ③ 보스 디버프 ----------
  function addDebuff(id, def, mult) {
    const sec = def.sec * (mult || 1);
    const prev = rt.debuffs[id];
    rt.debuffs[id] = { def, until: now() + sec * 1000, dur: sec, at: now(), tick: now() };
    if (!prev) BW.bus.emit('debuff', id, def);
    BW.bus.emit('stats');
  }
  function debuffList() {
    const t = now();
    return Object.entries(rt.debuffs).filter(([id, d]) => { if (d.until <= t) { delete rt.debuffs[id]; return false; } return true; });
  }
  function hasFlag(flag) { return debuffList().some(([, d]) => d.def[flag]); }
  function shortenFreeze(ms) { debuffList().forEach(([, d]) => { if (d.def.freeze) d.until -= ms; }); }
  function removeDebuff(id) { if (rt.debuffs[id]) { delete rt.debuffs[id]; BW.bus.emit('stats'); } }   // DIR-020: 정화의 불꽃 등
  function clearDebuffs() { rt.debuffs = {}; BW.bus.emit('stats'); }
  function clearRuntime() { rt.debuffs = {}; rt.shadow = 0; }   // 맵 이동 시 (해방은 유지)

  // 펫 '그림자 표식': 치명타 시 3초간 최종 데미지 +5% (중첩 없음)
  function shadowMark(sec) { rt.shadow = now() + sec * 1000; }

  // ---------- 버프 레이어 합계 ----------
  function mods(addTo) {
    const m = {};
    timedList().forEach(([, v]) => addTo(m, v.stats));
    if (libActive()) { const c = libCfg(); addTo(m, c.stats); if (c.critFix) m.critFix = 1; }
    debuffList().forEach(([, d]) => addTo(m, d.def.stats));
    if (rt.shadow > now()) { const p = BW.sys.pets && BW.sys.pets.passive(); if (p && p.id === 'shadow_mark') addTo(m, { finalDmgPct: p.finalDmgPct }); }
    return m;
  }
  // 물약 회복 배율 (디버프로 −15% 등)
  function potionMult(d) { return Math.max(0, 1 + ((d || BW.sys.char.derived()).potionPct || 0) / 100); }
  // 매 프레임 상태 키 (바뀌면 스탯 다시 계산)
  function stateKey() {
    return timedList().map(([k]) => k).join() + '|' + (libActive() ? 'L' : '') + '|' + debuffList().map(([k]) => k).join() + '|' + (rt.shadow > now() ? 'S' : '');
  }

  BW.sys.fx = {
    rt, useTimed, timedList, libCfg, libActive, gauge, gainLib, liberate, libEnd,
    addDebuff, removeDebuff, debuffList, hasFlag, shortenFreeze, clearDebuffs, clearRuntime, shadowMark,
    mods, potionMult, stateKey,
    paidActive: () => !!(S() && S().lib.paidUntil > Date.now())
  };
})();
