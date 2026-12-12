// =============================================================
// medals.js — 훈장: 조건 판정 · 획득 · 착용 (DIR-006)
// 숫자·조건은 전부 data/medals.js. 여기서는 '지금 조건을 채웠나?'만 계산한다
// 저장: st.medals = { got: { 훈장id: 획득 시각 }, eq: 착용 중인 훈장 id 또는 null }
// =============================================================
(function () {
  const S = () => BW.state;
  const M = () => BW.data.medals;
  const def = id => M().list.find(m => m.id === id);
  const rec = () => { const st = S(); st.medals = st.medals || { got: {}, eq: null }; return st.medals; };

  // 조건 진행도: { cur, need } — 화면의 '345 / 1,000' 표시와 판정에 같이 쓴다
  function progress(m) {
    const st = S(), c = m.cond, R = st.record || {};
    switch (c.type) {
      case 'tutorial': { const n = Math.max(1, BW.data.quests.findIndex(q => q.id === 'Q19') + 1) || BW.data.quests.length; /* 튜토리얼 = Q01~Q19 (뒤에 붙은 2차 전직 퀘스트는 제외) */ return { cur: Math.min(st.quest ? st.quest.idx : 0, n), need: n }; }
      case 'lv': return { cur: st.lv, need: c.n };
      case 'adv': return { cur: st.adv || 0, need: c.n };
      case 'kills': return { cur: R.kills || 0, need: c.n };
      case 'fieldBoss': return { cur: R.bossKills || 0, need: c.n };
      case 'petDex': return { cur: BW.data.pets.list.filter(p => BW.sys.pets.known(p.id)).length, need: c.n };
      case 'petGrade': {
        const G = BW.data.pets.grades, need = G[c.grade].order;
        const ok = BW.data.pets.list.some(p => G[p.grade].order >= need && BW.sys.pets.known(p.id));
        return { cur: ok ? 1 : 0, need: 1 };
      }
      case 'raid': {
        const D = BW.data.bosses, order = D.difficulties[c.mode].order, bids = c.boss === 'any' ? (c.bosses || Object.keys(D.list)) : [c.boss];
        const cleared = bid => Object.entries(D.difficulties).some(([mode, d]) => d.order >= order && BW.sys.raid.clears(bid, mode) > 0);
        const n = bids.filter(cleared).length;
        return c.all ? { cur: n, need: bids.length } : { cur: n > 0 ? 1 : 0, need: 1 };
      }
    }
    return { cur: 0, need: 1 };
  }
  const has = id => !!rec().got[id];

  // 새로 조건을 채운 훈장을 찾아 지급 (레벨업 · 처치 · 펫 · 원정 · 퀘스트 때 호출)
  function check(silent) {
    const st = S(); if (!st) return [];
    const r = rec(), out = [];
    M().list.forEach(m => {
      if (r.got[m.id]) return;
      const p = progress(m);
      if (p.cur >= p.need) { r.got[m.id] = Date.now(); out.push(m); }
    });
    if (out.length && !silent) {
      const G = M().grades;
      const hint = `${BW.sys.input.keyName('medal')} 키 훈장 창에서 착용하면 능력치가 오릅니다`;
      if (out.length > 2) BW.bus.emit('banner', `훈장 ${out.length}개 획득!`, out.map(m => m.name).join(' · '), 'level', [hint]);   // 기존 캐릭터 첫 접속 등 한꺼번에
      else out.forEach((m, i) => setTimeout(() => BW.bus.emit('banner', '훈장 획득!', `[${G[m.grade].name}] ${m.name}`, 'level', [hint]), i * 1600));
      out.forEach(m => BW.bus.emit('toast', `🎖 훈장 획득: ${m.name}`, 'ok'));
      BW.bus.emit('medal'); BW.sys.save.persist();
    }
    return out;
  }
  function equip(id) {
    const r = rec(); if (!r.got[id]) return false;
    r.eq = r.eq === id ? null : id;          // 같은 훈장을 다시 누르면 해제
    BW.sys.char.clampHpMp && BW.sys.char.clampHpMp();
    BW.bus.emit('medal'); BW.bus.emit('stats'); BW.sys.save.persist();
    return true;
  }
  // 착용 중 훈장의 능력치 (character.compute가 '장비' 레이어에 더함)
  function stats() { const st = S(); if (!st || !st.medals || !st.medals.eq) return {}; const m = def(st.medals.eq); return m ? m.stats : {}; }
  function equipped() { const st = S(); return st && st.medals && st.medals.eq ? def(st.medals.eq) : null; }

  BW.sys.medals = { def, progress, has, check, equip, stats, equipped };
  // 조건이 바뀔 만한 소식이 오면 다시 판정 (배너가 레벨업 배너와 겹치지 않게 조금 뒤에)
  ['levelup', 'advance', 'pet', 'questDone'].forEach(ev => BW.bus.on(ev, () => setTimeout(() => { if (BW.state && BW.world) check(); }, 1800)));
})();
