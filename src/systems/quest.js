// =============================================================
// quest.js — 메인 퀘스트 진행 (조건 달성 → 보상 → 다음 퀘스트 자동 시작)
// 게임 곳곳에서 notify('kill', {mob}) 처럼 알려 주면 여기서 판정한다.
// =============================================================
(function () {
  const S = () => BW.state;
  const Q = () => BW.data.quests;

  function current() { return Q()[S().quest.idx] || null; }

  // 지금 상태만 보고 완료인지 알 수 있는 퀘스트 (레벨, 전직 등)
  function stateDone(q) {
    const st = S();
    switch (q.type) {
      case 'level': return st.lv >= q.n;
      case 'advance': return st.adv >= 1;
      case 'learn': { const s = BW.sys.char.skillBySlot(q.slot); return !!s && (st.skills[s.id] || 0) > 0; }
      case 'map': return st.map === q.map;
      case 'stat': return !!st.flags.statSpent;
      default: return false;
    }
  }

  function complete(q) {
    const st = S(), r = q.reward || {};
    const got = [];
    if (r.steel) { st.steel += r.steel; got.push(`${r.steel} ${BW.data.items.currency.name}`); }
    (r.items || []).forEach(x => {
      const id = x.group ? BW.data.items.groups[x.group].items[st.job] : x.id;
      if (BW.sys.inv.add(id, x.n || 1)) got.push(`${BW.sys.inv.item(id).name}${(x.n || 1) > 1 ? ' ×' + x.n : ''}`);
    });
    if (r.exp) got.push(`EXP ${r.exp}`);
    st.quest.idx++; st.quest.prog = 0;
    BW.bus.emit('questDone', q, got);
    if (q.id === 'Q19' && BW.sys.pets) setTimeout(() => BW.sys.pets.giveStarter(), 1200);   // 첫 펫 (DIR-005)
    if (r.exp) BW.sys.char.gainExp(r.exp);
    BW.bus.emit('quest');
    BW.bus.emit('stats');
    BW.sys.save.persist();
    // 다음 퀘스트가 이미 충족된 상태일 수 있다 (예: 이미 Lv 10)
    setTimeout(check, 400);
  }

  function check() {
    const q = current(); if (!q) return;
    if (stateDone(q)) complete(q);
  }

  function notify(type, p) {
    const q = current(); if (!q || !S()) return;
    p = p || {};
    let hit = false;
    switch (q.type) {
      case 'kill': hit = type === 'kill' && p.mob === q.mob; break;
      case 'skillkill': hit = type === 'kill' && p.bySkill; break;
      case 'pickup': hit = type === 'pickup'; break;
      case 'talk': hit = type === 'talk' && p.npc === q.npc; break;
      case 'reach': hit = type === 'reach'; break;
      case 'platform': hit = type === 'platform'; break;
      case 'equip': hit = type === 'equip'; break;
      case 'stat': hit = type === 'stat'; break;
      case 'buff': hit = type === 'buff'; break;
      case 'potion': hit = type === 'potion'; break;
      case 'buy': hit = type === 'buy'; break;
      default: hit = false;
    }
    if (hit) {
      S().quest.prog++;
      if (S().quest.prog >= (q.n || 1)) complete(q);
      else BW.bus.emit('quest');
      return;
    }
    if (stateDone(q)) complete(q);
  }

  function progressText(q) {
    q = q || current(); if (!q) return '';
    const st = S();
    if (q.n && q.type !== 'level') return `${Math.min(st.quest.prog, q.n)} / ${q.n}`;
    if (q.type === 'level') return `Lv ${st.lv} / ${q.n}`;
    return '';
  }

  BW.sys.quest = { current, notify, check, progressText };
})();
