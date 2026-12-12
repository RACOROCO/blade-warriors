// =============================================================
// quest.js — 메인 퀘스트 진행 (조건 달성 → 보상 → 다음 퀘스트 자동 시작)
// 게임 곳곳에서 notify('kill', {mob}) 처럼 알려 주면 여기서 판정한다.
// =============================================================
(function () {
  const S = () => BW.state;
  const Q = () => BW.data.quests;

  // byJob: 직업마다 내용이 다른 퀘스트 (2차 전직 전용 퀘스트) → 내 직업 칸을 덮어써서 돌려준다
  function resolve(q) { if (!q || !q.byJob) return q; const j = q.byJob[S().job]; return j ? Object.assign({}, q, j, { byJob: null }) : q; }
  function current() { return resolve(Q()[S().quest.idx]) || null; }
  // 이 ID의 퀘스트를 끝냈는가 (전직 조건 reqQuest 판정용)
  function isDone(id) { const i = Q().findIndex(q => q.id === id); return i >= 0 && S().quest.idx > i; }

  // 지금 상태만 보고 완료인지 알 수 있는 퀘스트 (레벨, 전직 등)
  function stateDone(q) {
    const st = S();
    switch (q.type) {
      case 'level': return st.lv >= q.n;
      case 'advance': return st.adv >= (q.tier || 1);
      case 'trial': return !!st.flags[q.flag || 'trial2'];             // 시련 보스 첫 처치 (DIR-017)
      case 'learnTier': return BW.sys.char.jobSkills().some(s => s.tier === q.tier && (st.skills[s.id] || 0) > 0);
      case 'learn': { const s = BW.sys.char.skillBySlot(q.slot); return !!s && (st.skills[s.id] || 0) > 0; }
      case 'map': return st.map === q.map;
      case 'stat': return !!st.flags.statSpent;
      default: return false;
    }
  }

  // 보상 중 스틸 · 아이템 지급 (EXP는 부르는 쪽에서) → 받은 것 이름 목록
  function grant(q, got) {
    const st = S(), r = q.reward || {};
    if (r.steel) { st.steel += r.steel; got.push(`${r.steel} ${BW.data.items.currency.name}`); }
    (r.items || []).forEach(x => {
      const id = x.group ? BW.data.items.groups[x.group].items[st.job] : x.id;
      if (BW.sys.inv.add(id, x.n || 1)) got.push(`${BW.sys.inv.item(id).name}${(x.n || 1) > 1 ? ' ×' + x.n : ''}`);
    });
    return got;
  }

  function complete(q) {
    const st = S(), r = q.reward || {};
    const got = grant(q, []);
    if (r.exp) got.push(`EXP ${r.exp}`);
    st.quest.idx++; st.quest.prog = 0;
    BW.bus.emit('questDone', q, got);
    // doneBanner: 끝낸 뒤 '다음에 어디로 가야 하는지' 큰 안내 (전용 퀘스트 → 전직관에게) — DIR-019
    if (q.doneBanner) setTimeout(() => BW.bus.emit('banner', q.doneBanner.title, q.doneBanner.sub, 'advance', q.doneBanner.lines), 700);
    // arrive: '퀘스트가 날아온다' — 다음 퀘스트가 특별 퀘스트면 도착 알림 (letter가 있으면 서신이 날아온다)
    const nx = current(); if (nx && nx.arrive) setTimeout(() => BW.bus.emit('questArrive', nx), 900);
    if (q.id === 'Q19' && BW.sys.pets) setTimeout(() => BW.sys.pets.giveStarter(), 1200);   // 첫 펫 (DIR-005)
    if (r.exp) BW.sys.char.gainExp(r.exp);
    BW.bus.emit('quest');
    BW.bus.emit('stats');
    BW.sys.save.persist();
    // 다음 퀘스트가 이미 충족된 상태일 수 있다 (예: 이미 Lv 10)
    setTimeout(check, 400);
  }

  // DIR-019: 시련 보스를 깼는데 메인 퀘스트가 그 앞(예: Q19 '광산의 지배자')에 멈춰 있으면
  // 전직이 막힌 채로 아무 안내가 없었다 → 다음 전직의 전용 퀘스트(reqQuest)까지 건너뛰고, 건너뛴 퀘스트 보상은 한꺼번에 지급
  function syncTrial() {
    const st = S(); if (!st) return false;
    const na = BW.sys.char.nextAdv(); if (!na || !na.reqQuest || st.lv < na.lv) return false;
    const list = Q(), ri = list.findIndex(q => q.id === na.reqQuest);
    if (ri < 0 || st.quest.idx >= ri) return false;
    const tq = list.slice(0, ri).reverse().find(q => q.type === 'trial');
    if (!tq || !st.flags[tq.flag || 'trial2']) return false;
    const got = []; let exp = 0, n = 0;
    for (let i = st.quest.idx; i < ri; i++) {
      const q = resolve(list[i]); grant(q, got); exp += (q.reward && q.reward.exp) || 0; n++;
      if (q.id === 'Q19' && BW.sys.pets) setTimeout(() => BW.sys.pets.giveStarter(), 1200);
    }
    st.quest.idx = ri; st.quest.prog = 0;
    if (exp) { got.push(`EXP ${exp}`); BW.sys.char.gainExp(exp); }
    BW.bus.emit('banner', `밀린 퀘스트 ${n}개 정리`, '시련을 통과해 전용 퀘스트로 바로 이어집니다', 'quest', got.length ? ['보상: ' + got.join(', ')] : null);
    BW.bus.emit('quest'); BW.bus.emit('stats'); BW.bus.emit('bag');
    BW.sys.save.persist();
    setTimeout(() => { const c = current(); if (c && c.arrive) BW.bus.emit('questArrive', c); }, 900);
    return true;
  }
  // 지금 퀘스트에 아직 읽지 않은 서신이 있으면 다시 보낸다 (서신을 보기 전에 게임을 껐거나, 0.2.12 이전에 시련을 깬 캐릭터)
  function letterDue() {
    const st = S(), q = current(); if (!st || !q || !q.letter) return false;
    if ((st.flags.letters || {})[q.id]) return false;
    BW.bus.emit('questArrive', q); return true;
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
      case 'kill': hit = type === 'kill' && (p.mob === q.mob || (q.special && p.special)); break;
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

  BW.sys.quest = { current, resolve, isDone, notify, check, progressText, syncTrial, letterDue };
})();
