// =============================================================
// raid.js — 보스 원정 규칙 (입장 조건 · 하루 입장 횟수 · 클리어 기록 · 보스 퀘스트) · DIR-005
// 전투 자체(기믹·디버프)는 scenes/world_raid.js, 숫자는 data/bosses.js
// 세이브: st.boss = { day: 'YYMMDD', cnt: {보스: 오늘 입장 수}, clear: {보스: {난이도: 횟수}}, quests: {퀘스트ID: 시각}, dayQ: '오늘의 토벌 완료 날짜' }
// =============================================================
(function () {
  const S = () => BW.state;
  const D = () => BW.data.bosses;
  const today = () => BW.sys.perks.today();
  let cur = null;          // 지금 진행 중인 원정 { bid, mode, start, done }

  function rec() {
    const st = S(), b = st.boss;
    if (b.day !== today()) { b.day = today(); b.cnt = {}; }       // 자정이 지나면 입장 횟수 초기화
    return b;
  }
  function left(bid) { return Math.max(0, D().dailyEntries - (rec().cnt[bid] || 0)); }
  function clears(bid, mode) { return ((rec().clear[bid] || {})[mode]) || 0; }
  // 이전 난이도를 한 번 깨야 다음 난이도 입장 (이지는 레벨만)
  // DIR-020: 보스에 modeOrder가 있으면 그 순서 (거신: 시련 → 하드 → 익스트림 → 저주 · 루문: 익스트림 → 저주)
  function prevMode(mode, bid) {
    const B = bid && D().list[bid];
    if (B && B.modeOrder) { const i = B.modeOrder.indexOf(mode); return i > 0 ? B.modeOrder[i - 1] : null; }
    const o = D().difficulties[mode].order;
    return Object.keys(D().difficulties).find(k => D().difficulties[k].order === o - 1) || null;
  }
  function check(bid, mode) {
    const st = S(), B = D().list[bid], m = B && B.modes[mode];
    if (!m) return '없는 난이도입니다';
    if (st.lv < m.minLv) return `Lv ${m.minLv}부터 입장할 수 있습니다`;
    const pm = prevMode(mode, bid);
    if (pm && !clears(bid, pm)) { const n = D().difficulties[pm].name; return `[${n}]${BW.util.josa(n, '을', '를').slice(n.length)} 먼저 1번 클리어하세요`; }
    if (left(bid) <= 0) return '오늘 입장 횟수를 모두 썼습니다 (자정에 초기화)';
    return '';
  }
  function enter(bid, mode) {
    const why = check(bid, mode); if (why) return why;
    rec().cnt[bid] = (rec().cnt[bid] || 0) + 1;
    cur = { bid, mode, start: 0, done: false };
    BW.sys.save.persist();
    const B = D().list[bid];
    BW.ui.closeAll && BW.ui.closeAll();
    if (BW.world) { BW.world.leaving = false; BW.world.changeMap(B.map, 260); }
    return '';
  }
  function current() { return cur; }
  function leave() { cur = null; }

  // 클리어: 기록 + 보스 퀘스트(난이도별 첫 클리어) + 오늘의 토벌
  function clear(sec) {
    if (!cur || cur.done) return [];
    cur.done = true;
    const st = S(), b = rec(), bid = cur.bid, mode = cur.mode, B = D().list[bid];
    b.clear[bid] = b.clear[bid] || {};
    b.clear[bid][mode] = (b.clear[bid][mode] || 0) + 1;
    const best = (b.best = b.best || {});
    const k = bid + ':' + mode;
    if (!best[k] || sec < best[k]) best[k] = Math.round(sec);
    const got = [];
    B.quests.filter(q => q.mode === mode && !b.quests[q.id]).forEach(q => { b.quests[q.id] = Date.now(); got.push(reward(q)); });
    // 시련 보스 (DIR-017): 첫 처치 → 플래그 → 메인 퀘스트(Q21 심연의 시련) 완료 → 전용 퀘스트 도착
    if (B.trial && !st.flags[B.trial]) { st.flags[B.trial] = true; got.push(`🔓 ${B.trialTier || 2}차 전직의 길이 열렸다! — 마을로 돌아가면 전직관 카엘의 서신이 도착합니다`); setTimeout(() => { if (!BW.sys.quest.syncTrial()) BW.sys.quest.check(); }, 1500); }
    const dq = D().dailyQuest;
    if (dq && b.dayQ !== today()) { b.dayQ = today(); got.push(reward(dq)); }
    BW.sys.save.persist();
    if (BW.sys.medals) setTimeout(() => BW.sys.medals.check(), 2500);   // 원정 토벌 훈장
    return got;
  }
  function reward(q) {
    const st = S(), r = q.reward || {}, parts = [];
    if (r.steel) { st.steel += r.steel; parts.push(`${r.steel.toLocaleString()} ${BW.data.items.currency.name}`); }
    (r.items || []).forEach(x => { if (BW.sys.inv.add(x.id, x.n || 1)) parts.push(`${BW.data.items.list[x.id].name} ×${x.n || 1}`); });
    BW.bus.emit('stats'); BW.bus.emit('bag');
    return `[${q.title}] ${parts.join(', ')}`;
  }
  function questDone(id) { return !!rec().quests[id]; }

  BW.sys.raid = { check, enter, current, leave, clear, left, clears, questDone, prevMode };
})();
