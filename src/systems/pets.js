// =============================================================
// pets.js — 펫 보유 · 장착 · 소환(뽑기) · 합성 (DIR-005, pet-spec.md v0.1)
// 세이브: st.pets = [{ uid, pid(펫 번호), at(얻은 시각), perk(개발자 특전이면 true) }]
//         st.equippedPet = uid · st.petPity = 레전더리 이상 없이 소환한 횟수 (천장)
// 확률 · 비용 · 천장 · 합성 성공률은 전부 data/pets.js (게임 안 펫 조련사 창에 그대로 공개)
// =============================================================
(function () {
  const S = () => BW.state;
  const P = () => BW.data.pets;
  const MAX_OWN = 200;
  const def = pid => P().list.find(p => p.id === pid);
  const grade = g => P().grades[g];
  const list = () => (S() && S().pets) || [];
  const get = uid => list().find(o => o.uid === uid);
  function equipped() { const st = S(); if (!st || st.equippedPet == null) return null; const o = get(st.equippedPet); return o ? def(o.pid) : null; }
  function stats() { const d = equipped(); return d ? d.stats || {} : {}; }
  function passive() { const d = equipped(); return d ? d.passive || null : null; }
  function pickupRange() { const d = equipped(); return d ? grade(d.grade).pickupRange : 0; }

  function add(pid, extra) {
    const st = S();
    if (st.pets.length >= MAX_OWN) return null;
    st.petSeq = (st.petSeq || 0) + 1;
    const o = Object.assign({ uid: st.petSeq, pid, at: Date.now() }, extra || {});
    st.pets.push(o);
    // 펫 도감: 한 번이라도 얻은 펫 종류는 기록 (합성 재료로 써서 없어져도 도감에서 정보가 계속 보이게)
    st.petDex = st.petDex || [];
    if (!st.petDex.includes(pid)) st.petDex.push(pid);
    return o;
  }
  // 도감에 등록된 펫인가 (지금 갖고 있거나, 예전에 얻은 적이 있음)
  function known(pid) { const st = S(); return !!st && ((st.petDex || []).includes(pid) || list().some(o => o.pid === pid)); }
  function remove(uid) {
    const st = S();
    st.pets = st.pets.filter(o => o.uid !== uid);
    if (st.equippedPet === uid) st.equippedPet = null;
  }
  function equip(uid) {
    const st = S(); if (!get(uid)) return false;
    st.equippedPet = st.equippedPet === uid ? null : uid;   // 같은 펫을 다시 누르면 해제
    BW.sys.char.clampHpMp();
    BW.bus.emit('pet'); BW.bus.emit('stats'); BW.sys.save.persist();
    return true;
  }

  // ---------- 소환 ----------
  // 등급을 확률표대로 뽑고, 그 등급 안에서 펫을 똑같은 확률로 고른다
  function rollGrade(table) {
    const ent = Object.entries(table), total = ent.reduce((a, [, r]) => a + r, 0);
    let x = Math.random() * total;
    for (const [g, r] of ent) { if ((x -= r) < 0) return g; }
    return ent[ent.length - 1][0];
  }
  function pickIn(g) { const c = P().list.filter(p => p.grade === g); return c[Math.floor(Math.random() * c.length)].id; }
  const order = g => grade(g).order;
  function baseTable(minGrade) {
    const t = {};
    Object.entries(P().grades).forEach(([g, d]) => { if (!minGrade || d.order >= order(minGrade)) t[g] = d.rate; });
    return t;
  }
  function rollOne(minGrade) {
    const st = S(), cfg = P().summon;
    let g;
    if (st.petPity >= cfg.pity - 1) g = rollGrade(cfg.pityRates);    // 천장: 레전더리 이상 확정
    else g = rollGrade(baseTable(minGrade));
    if (order(g) >= order('legendary')) st.petPity = 0; else st.petPity++;
    return pickIn(g);
  }
  // mode = 'single' | 'ten' · pay = 'ticket' | 'steel'
  function cost(mode, pay) { const c = P().summon[mode]; return pay === 'ticket' ? c.ticket : c.steel; }
  function summon(mode, pay) {
    const st = S(), c = P().summon[mode], n = c.count || 1;
    if (st.pets.length + n > MAX_OWN) return { ok: false, msg: `펫은 최대 ${MAX_OWN}마리까지 — 합성으로 정리하세요` };
    const need = cost(mode, pay);
    if (pay === 'ticket') {
      if (BW.sys.inv.count('pet_ticket') < need) return { ok: false, msg: `펫 소환권이 ${need}장 필요합니다 (보스 원정·퀘스트 보상)` };
      takeItem('pet_ticket', need);
    } else {
      if (st.steel < need) return { ok: false, msg: `${BW.data.items.currency.name}이 부족합니다 (필요 ${need.toLocaleString()})` };
      st.steel -= need;
    }
    const got = [];
    for (let i = 0; i < n; i++) {
      const last = i === n - 1 && c.guaranteeGrade;
      // 10+1의 마지막 1회: 앞에서 에픽 이상이 하나도 없었으면 에픽 이상 확정
      const needG = last && !got.some(pid => order(def(pid).grade) >= order(c.guaranteeGrade)) ? c.guaranteeGrade : null;
      got.push(rollOne(needG));
    }
    const owned = got.map(pid => add(pid));
    st.record.petSummons = (st.record.petSummons || 0) + n;
    BW.bus.emit('pet'); BW.bus.emit('stats'); BW.sys.save.persist();
    return { ok: true, pets: owned };
  }
  function takeItem(id, n) {
    const bag = S().bag;
    for (let i = 0; i < bag.length && n > 0; i++) {
      const b = bag[i]; if (!b || b.id !== id) continue;
      const k = Math.min(n, b.n); BW.sys.inv.removeAt(i, k); n -= k;
    }
  }

  // ---------- 합성: 같은 등급 3마리 → 다음 등급 1마리 ----------
  //   성공률·비용은 data/pets.js fuse · 실패하면 '첫 번째로 고른 재료 펫'만 남는다 (2026-12-09 운영자 규칙 — 무작위 X, 미리 알 수 있게)
  function fuseCheck(uids) {
    const F = P().fuse, st = S();
    if (uids.length !== F.need) return `같은 등급 펫 ${F.need}마리를 고르세요`;
    const ds = uids.map(u => get(u)).filter(Boolean);
    if (ds.length !== F.need) return '펫을 찾을 수 없습니다';
    if (ds.some(o => o.perk)) return '개발자 특전 펫은 합성할 수 없습니다';
    const g = def(ds[0].pid).grade;
    if (ds.some(o => def(o.pid).grade !== g)) return '같은 등급끼리만 합성할 수 있습니다';
    const step = F.steps[g]; if (!step) return '최고 등급은 합성할 수 없습니다';
    if (st.steel < step.cost) return `${BW.data.items.currency.name} ${step.cost.toLocaleString()}이 필요합니다`;
    return '';
  }
  function fuse(uids) {
    const why = fuseCheck(uids); if (why) return { ok: false, msg: why };
    const st = S(), g = def(get(uids[0]).pid).grade, step = P().fuse.steps[g];
    st.steel -= step.cost;
    const win = Math.random() * 100 < step.rate;
    const keep = win ? null : uids[0];   // 실패 → 첫 번째 재료만 남김
    uids.forEach(u => { if (u !== keep) remove(u); });
    let res;
    if (win) {
      const o = add(pickIn(step.to));
      if (order(step.to) >= order('legendary')) st.record.bestPet = Math.max(st.record.bestPet || 0, order(step.to));
      res = { ok: true, win: true, pet: o, msg: `합성 성공! ${grade(step.to).name} ${def(o.pid).name}` };
    } else res = { ok: true, win: false, msg: `합성 실패… 첫 번째 재료 ${def(get(keep).pid).name}만 남았습니다` };
    BW.bus.emit('pet'); BW.bus.emit('stats'); BW.sys.save.persist();
    return res;
  }

  // 개발자 특전으로 펫 지급 (펫마다 1회)
  function grantPerk(pids) {
    const st = S(), got = [];
    pids.forEach(pid => { if (!st.pets.some(o => o.pid === pid && o.perk) && def(pid)) { const o = add(pid, { perk: true }); if (o) got.push(o); } });
    if (got.length) { BW.bus.emit('pet'); BW.bus.emit('stats'); }
    return got;
  }
  // 첫 펫: 광산 보스 퀘스트(Q19)를 마치면 기니피그 1마리 (펫 시스템 소개)
  function giveStarter() {
    const st = S(); if (!st || st.flags.starterPet) return;
    st.flags.starterPet = true;
    const o = add(P().starterPet);
    if (o && st.equippedPet == null) st.equippedPet = o.uid;
    BW.bus.emit('pet'); BW.bus.emit('stats');
    BW.bus.emit('banner', '첫 펫 획득!', `${def(o.pid).name}가 따라다니며 아이템을 주워 줍니다`, 'level', ['P 키 = 펫 창 · 마을 펫 조련사 루루에게서 소환·합성']);
  }

  BW.sys.pets = { def, grade, list, get, known, equipped, stats, passive, pickupRange, equip, summon, cost, fuse, fuseCheck, grantPerk, giveStarter, MAX_OWN };
})();
