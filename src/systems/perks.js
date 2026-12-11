// =============================================================
// perks.js — 특전 수령 (비밀번호 확인 → 보상 지급 → 캐릭터별 기록)
// 보상 목록과 비밀번호 지문은 src/data/perks.js (코드 수정 없이 이벤트 추가)
// 2026-12-08: SHA-256 지문(codeSha) · 오늘의 특전(날짜 코드) · 하루 한 번 특전 · 개발자 펫 특전
// =============================================================
(function () {
  const S = () => BW.state;
  // 예전 FNV-1a 32비트 지문 (codeHash가 남아 있는 옛 데이터 호환용)
  function fnv(code) {
    const s = String(code || '').replace(/\s+/g, '');
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  const hash = code => BW.crypto.perkHash(code);
  const perk = id => BW.data.perks.list.find(p => p.id === id);
  // 오늘 날짜 코드 YYMMDD (기기 시계 기준)
  function today() { const d = new Date(); return String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  function rec() { const st = S(); st.flags.perks = st.flags.perks || {}; return st.flags.perks; }
  function claimed(id) {
    const st = S(); if (!st) return false;
    const p = perk(id), v = rec()[id];
    if (!v) return false;
    if (p && p.repeat === 'daily') return v === today();
    if (p && p.petKey) return BW.data.pets.list.every(x => (st.pets || []).some(o => o.pid === x.id && o.perk));
    return true;
  }
  function codeOk(p, code) {
    if (p.codeSha) return hash(code) === p.codeSha;
    return fnv(code) === p.codeHash;
  }
  // 보상 지급 (가방 칸 먼저 확인 → 모자라면 아무것도 주지 않는다)
  function give(r, label) {
    const st = S(), inv = BW.sys.inv;
    const items = (r.items || []).map(x => typeof x === 'string' ? { id: x, n: 1 } : x);
    const need = items.filter(x => !st.bag.some(b => b && b.id === x.id && BW.data.items.list[x.id].type !== 'equip')).reduce((a, x) => a + (BW.data.items.list[x.id].type === 'equip' ? x.n : 1), 0);
    if (inv.freeSlots() < need) return { ok: false, msg: `가방 빈칸이 ${need}칸 필요합니다` };
    items.forEach(x => inv.add(x.id, x.n || 1));
    if (r.sp) st.sp += r.sp;
    if (r.statPts) st.statPts += r.statPts;
    if (r.steel) st.steel += r.steel;
    BW.bus.emit('stats'); BW.bus.emit('bag');
    BW.sys.save.persist();
    return { ok: true, msg: `${label} 수령 완료!` };
  }

  function claim(id, code) {
    const p = perk(id), st = S();
    if (!p || !st) return { ok: false, msg: '알 수 없는 특전입니다' };
    if (p.petKey) return claimPets(p, code);
    if (claimed(id)) return { ok: false, msg: p.repeat === 'daily' ? '오늘은 이미 받았습니다 (내일 다시)' : '이미 수령한 특전입니다' };
    if (!codeOk(p, code)) return { ok: false, msg: '비밀번호가 틀렸습니다' };
    const res = give(p.reward || {}, p.name);
    if (res.ok) { rec()[id] = p.repeat === 'daily' ? today() : Date.now(); BW.sys.save.persist(); }
    return res;
  }

  // 개발자 펫 특전: 마스터키 = 전부, 마스터키+번호 = 1마리 (캐릭터마다 펫별 1회)
  function claimPets(p, code) {
    let ids = null;
    if (hash(code) === p.codeSha) ids = BW.data.pets.list.map(x => x.id);
    else Object.entries(p.petCodes || {}).forEach(([n, h]) => { if (hash(code) === h) ids = [+n]; });
    if (!ids) return { ok: false, msg: '비밀번호가 틀렸습니다' };
    const got = BW.sys.pets.grantPerk(ids);
    if (!got.length) return { ok: false, msg: '이미 받은 펫입니다' };
    rec()[p.id] = Date.now(); BW.sys.save.persist();
    return { ok: true, msg: `펫 ${got.length}마리 수령! (P 펫 창에서 장착)` };
  }

  // 오늘의 특전: 오늘 날짜 YYMMDD 를 입력하면 쿠폰 지급 (하루 한 번)
  function claimDaily(code) {
    const D = BW.data.perks.daily, st = S();
    if (!D || !st) return { ok: false, msg: '오늘의 특전이 없습니다' };
    const t = today();
    if (rec()[D.id] === t) return { ok: false, msg: '오늘의 특전은 이미 받았습니다 — 내일 또 만나요!' };
    if (String(code || '').replace(/\D/g, '') !== t) return { ok: false, msg: '날짜가 맞지 않습니다 (YYMMDD 6자리)' };
    const res = give(D.reward, D.name);
    if (res.ok) { rec()[D.id] = t; BW.sys.save.persist(); }
    return res;
  }
  function dailyDone() { const st = S(); return !!(st && BW.data.perks.daily && rec()[BW.data.perks.daily.id] === today()); }

  BW.sys.perks = { hash, fnv, claim, claimed, claimDaily, dailyDone, today };
})();
