// =============================================================
// inventory.js — 가방, 장착/해제, 소비 아이템, 상점 구매·판매
// 가방 칸 하나 = { id, n } (장비는 n=1, 포션·잡템은 최대 999개까지 겹침)
// =============================================================
(function () {
  const MAX_STACK = 999;
  const S = () => BW.state;
  const item = id => BW.data.items.list[id];
  const cur = () => BW.data.items.currency.name;

  function stackable(it) { return it.type !== 'equip'; }

  // 아이템 넣기. 성공하면 true, 가방이 꽉 차면 false
  function add(id, n) {
    n = n || 1;
    const it = item(id); if (!it) return false;
    const bag = S().bag;
    if (stackable(it)) {
      const slot = bag.find(b => b && b.id === id && b.n < MAX_STACK);
      if (slot) { slot.n = Math.min(MAX_STACK, slot.n + n); BW.bus.emit('bag'); return true; }
    }
    const free = bag.findIndex(b => !b);
    if (free < 0) return false;
    bag[free] = { id, n: stackable(it) ? n : 1 };
    // 장비 여러 개를 한 번에 받을 때
    if (!stackable(it) && n > 1) for (let i = 1; i < n; i++) add(id, 1);
    BW.bus.emit('bag');
    return true;
  }

  function freeSlots() { return S().bag.filter(b => !b).length; }
  function count(id) { return S().bag.reduce((a, b) => a + (b && b.id === id ? b.n : 0), 0); }

  function removeAt(idx, n) {
    const b = S().bag[idx]; if (!b) return;
    b.n -= (n || 1);
    if (b.n <= 0) S().bag[idx] = null;
    BW.bus.emit('bag');
  }

  // 착용 가능한지 검사 → 안 되면 이유를 문자열로 돌려준다
  function equipBlock(it) {
    const st = S();
    if (it.type !== 'equip') return '장비가 아닙니다';
    if (it.job !== 'all' && it.job !== st.job) return `${BW.data.jobs[it.job].name} 전용 장비입니다`;
    if (st.lv < it.lv) return `Lv ${it.lv}부터 착용할 수 있습니다`;
    return '';
  }

  function equip(idx) {
    const st = S(), b = st.bag[idx]; if (!b) return false;
    const it = item(b.id);
    const why = equipBlock(it);
    if (why) { BW.bus.emit('toast', why, 'warn'); return false; }
    const prev = st.equip[it.slot];
    st.equip[it.slot] = b.id;
    st.bag[idx] = prev ? { id: prev, n: 1 } : null; // 입던 장비는 그 칸으로
    st.flags.equipped = true;
    BW.sys.char.clampHpMp();
    BW.bus.emit('bag'); BW.bus.emit('stats');
    BW.sys.quest.notify('equip');
    BW.sys.save.persist();
    return true;
  }

  function unequip(slot) {
    const st = S(), id = st.equip[slot]; if (!id) return false;
    if (freeSlots() <= 0) { BW.bus.emit('toast', '가방이 가득 찼습니다', 'warn'); return false; }
    delete st.equip[slot];
    add(id, 1);
    BW.sys.char.clampHpMp();
    BW.bus.emit('stats'); BW.sys.save.persist();
    return true;
  }

  // 포션·주문서 사용
  function use(idx) {
    const st = S(), b = st.bag[idx]; if (!b) return false;
    const it = item(b.id); if (it.type !== 'use') return false;
    const d = BW.sys.char.derived(), e = it.effect;
    // 물약 회복량 배율: 보스 디버프(얼어붙은 피 −15% 등)로 줄어든다 (effects.js potionMult)
    const pm = BW.sys.fx ? BW.sys.fx.potionMult(d) : 1;
    if (e.hp) { if (st.hp >= d.maxHp && !e.mp) { BW.bus.emit('toast', 'HP가 이미 가득합니다', 'info'); return false; } st.hp = Math.min(d.maxHp, st.hp + Math.round(e.hp * pm)); }
    if (e.mp) { if (st.mp >= d.maxMp && !e.hp) { BW.bus.emit('toast', 'MP가 이미 가득합니다', 'info'); return false; } st.mp = Math.min(d.maxMp, st.mp + Math.round(e.mp * pm)); }
    if (e.warp && BW.world && BW.world.mapId === e.warp && !BW.world.M.arena) { BW.bus.emit('toast', '이미 마을에 있습니다', 'info'); return false; }
    if (e.petSummon) { BW.ui.open && BW.ui.open('petshop'); return false; }   // 소환권은 펫 조련사 창에서 사용 (가방에서 누르면 창이 열림)
    removeAt(idx, 1);
    if (e.hp || e.mp) { BW.bus.emit('potion', Object.assign({ mult: pm }, e)); BW.sys.quest.notify('potion'); }
    if (e.timed) { BW.sys.fx.useTimed(it, b.id); BW.bus.emit('toast', `${it.name} 사용 — ${Math.round(e.timed.sec / 60)}분`, 'ok'); }
    if (e.warp) BW.bus.emit('warp', e.warp);
    BW.bus.emit('stats');
    return true;
  }

  // 1/2 단축키: 가방에서 해당 종류 포션 중 '가장 약한 것'부터 사용
  function quickPotion(kind) {
    const bag = S().bag;
    let best = -1, bestV = Infinity;
    bag.forEach((b, i) => {
      if (!b) return; const it = item(b.id);
      if (it.type === 'use' && it.effect[kind] && it.effect[kind] < bestV) { best = i; bestV = it.effect[kind]; }
    });
    if (best < 0) { BW.bus.emit('toast', kind === 'hp' ? 'HP 포션이 없습니다 — 마을 상점에서 구매' : 'MP 포션이 없습니다 — 마을 상점에서 구매', 'warn'); return false; }
    return use(best);
  }

  function sellPrice(id) {
    const it = item(id);
    if (it.type === 'etc') return it.sell || 0;
    return Math.floor((it.price || 0) * BW.data.balance.sellRatio);
  }

  function buy(id, n) {
    n = n || 1;
    const st = S(), it = item(id), cost = it.price * n;
    if (st.steel < cost) { BW.bus.emit('toast', `${cur()}이 부족합니다 (필요 ${cost.toLocaleString()})`, 'warn'); return false; }
    const need = stackable(it) ? (BW.state.bag.some(b => b && b.id === id) ? 0 : 1) : n;
    if (freeSlots() < need) { BW.bus.emit('toast', '가방이 가득 찼습니다', 'warn'); return false; }
    st.steel -= cost; add(id, n);
    BW.bus.emit('toast', `${it.name} ×${n} 구매 (−${cost.toLocaleString()} ${cur()})`, 'ok');
    BW.bus.emit('stats');
    BW.sys.quest.notify('buy');
    BW.sys.save.persist();
    return true;
  }

  function sell(idx) {
    const st = S(), b = st.bag[idx]; if (!b) return 0;
    const gain = sellPrice(b.id) * b.n;
    st.bag[idx] = null; st.steel += gain;
    BW.bus.emit('bag'); BW.bus.emit('stats');
    BW.sys.save.persist();
    return gain;
  }
  function sellAllEtc() {
    let g = 0;
    S().bag.forEach((b, i) => { if (b && item(b.id).type === 'etc') g += sell(i); });
    return g;
  }

  BW.sys.inv = { add, count, freeSlots, removeAt, equip, equipBlock, unequip, use, quickPotion, sellPrice, buy, sell, sellAllEtc, item };
})();
