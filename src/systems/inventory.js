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
    // 레벨업 쿠폰 (DIR-020): 지금 레벨의 남은 경험치를 채워 1레벨 올린다 (새 레벨의 경험치는 0부터)
    if (e.levelUp) {
      const C = BW.sys.char;
      if (st.lv >= BW.data.balance.levelCap) { BW.bus.emit('toast', `이미 최고 레벨(Lv ${BW.data.balance.levelCap})입니다`, 'info'); return false; }
      removeAt(idx, 1);
      for (let k = 0; k < e.levelUp && st.lv < BW.data.balance.levelCap; k++) C.gainExp(Math.max(1, C.needExp(st.lv) - st.exp));
      BW.bus.emit('toast', `${it.name} 사용 — Lv ${st.lv}`, 'ok'); BW.bus.emit('stats'); BW.sys.save.persist();
      return true;
    }
    if (e.petSummon) { BW.ui.open && BW.ui.open('petshop'); return false; }   // 소환권은 펫 조련사 창에서 사용 (가방에서 누르면 창이 열림)
    removeAt(idx, 1);
    if (e.hp || e.mp) { BW.bus.emit('potion', Object.assign({ mult: pm }, e)); BW.sys.quest.notify('potion'); }
    if (e.timed) { BW.sys.fx.useTimed(it, b.id); BW.bus.emit('toast', `${it.name} 사용 — ${Math.round(e.timed.sec / 60)}분`, 'ok'); }
    if (e.warp) BW.bus.emit('warp', e.warp);
    BW.bus.emit('stats');
    return true;
  }

  // ---- 1·2번 물약 칸 (DIR-019) ----
  // st.potSlots = { hp: 아이템ID, mp: 아이템ID } — kind 'hp' = 1번 칸(hpPotion 키), 'mp' = 2번 칸(mpPotion 키)
  // 회복 포션(HP·MP 회복 효과가 있는 '사용' 아이템)이면 어느 칸에나 등록 가능 (예: 1번 칸에 엘릭서)
  const isPotion = id => { const it = id && item(id); return !!(it && it.type === 'use' && it.effect && (it.effect.hp || it.effect.mp)); };
  const potSlot = kind => (S().potSlots || {})[kind] || null;
  function setPotSlot(kind, id) {
    const st = S(); st.potSlots = st.potSlots || {};
    if (!id || !isPotion(id)) delete st.potSlots[kind];
    else st.potSlots[kind] = id;
    const key = BW.sys.input ? BW.sys.input.keyName(kind === 'hp' ? 'hpPotion' : 'mpPotion') : (kind === 'hp' ? '1' : '2');
    BW.bus.emit('toast', id ? `${item(id).name} → ${key} 물약 칸에 등록` : `${key} 물약 칸 등록 해제 (자동 선택)`, 'ok');
    BW.bus.emit('bag'); BW.sys.save.persist();
    return true;
  }
  // 등록이 없거나 다 떨어졌을 때: 그 칸 종류(hp/mp) 포션 중 balance.potionSlots.fallback 규칙으로 하나
  function autoPick(kind) {
    const strong = ((BW.data.balance.potionSlots || {}).fallback === 'strong');
    let best = -1, bestV = strong ? -Infinity : Infinity;
    S().bag.forEach((b, i) => {
      if (!b) return; const it = item(b.id), v = it.type === 'use' && it.effect[kind];
      if (v && (strong ? v > bestV : v < bestV)) { best = i; bestV = v; }
    });
    return best;
  }
  // 칸에 지금 쓰일 포션 { id, n, reg } (HUD · 휴대폰 버튼 표시용)
  function potShown(kind) {
    const reg = potSlot(kind);
    if (reg && count(reg) > 0) return { id: reg, n: count(reg), reg: true };
    const i = autoPick(kind), bag = S().bag;
    const total = bag.reduce((a, b) => { const it = b && item(b.id); return a + (it && it.type === 'use' && it.effect[kind] ? b.n : 0); }, 0);
    return { id: i >= 0 ? bag[i].id : null, n: total, reg: false, missing: reg || null };
  }
  // 1/2 단축키: 등록한 포션 우선 → 없으면 자동 선택
  function quickPotion(kind) {
    const bag = S().bag, reg = potSlot(kind);
    if (reg) {
      const i = bag.findIndex(b => b && b.id === reg);
      if (i >= 0) return use(i);
      if (!S().flags.potEmptyWarned || S().flags.potEmptyWarned !== reg) { S().flags.potEmptyWarned = reg; BW.bus.emit('toast', `등록한 ${item(reg).name}이(가) 다 떨어져 다른 포션을 사용합니다`, 'warn'); }
    }
    const best = autoPick(kind);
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
  // ---- 가방 분류 (DIR-020): 장비 · 포션 · 몬스터 드롭(전리품) · 특수(귀환서 · 쿠폰 · 소환권 등) ----
  function category(id) {
    const it = item(id); if (!it) return 'special';
    if (it.type === 'equip') return 'equip';
    if (it.type === 'etc') return 'drop';
    if (it.type === 'use' && it.effect && (it.effect.hp || it.effect.mp)) return 'potion';
    return 'special';
  }
  // 다른 직업 전용 장비 (공용 · 관리자 · 개발자 장비는 제외) — 상점 일괄 판매용
  const otherJobEquip = id => { const it = item(id); return it && it.type === 'equip' && it.job !== 'all' && it.job !== S().job && it.grade !== 'admin'; };
  // 일괄 판매 미리 보기 { n: 칸 수, steel: 받을 스틸 }
  function sellPreview(kind) {
    const pick = kind === 'other' ? (b => otherJobEquip(b.id)) : (b => item(b.id).type === 'etc');
    return S().bag.reduce((a, b) => { if (b && pick(b)) { a.n += b.n; a.steel += sellPrice(b.id) * b.n; } return a; }, { n: 0, steel: 0 });
  }
  function sellAllOther() {
    let g = 0;
    S().bag.forEach((b, i) => { if (b && otherJobEquip(b.id)) g += sell(i); });
    return g;
  }

  BW.sys.inv = { add, count, freeSlots, removeAt, equip, equipBlock, unequip, use, quickPotion, isPotion, potSlot, setPotSlot, potShown, sellPrice, buy, sell, sellAllEtc, sellAllOther, sellPreview, category, item };
})();
