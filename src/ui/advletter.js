// =============================================================
// advletter.js — 전직 서신 · 전직 의식 (DIR-019, 2026-12-12)
// 시련 보스를 쓰러뜨리면 전직관 카엘의 '서신'이 날아와 직업 전용 마지막 시험을 알려 주고,
// 2차 이상 전직을 하면 전체 화면 '전직 의식' 연출을 보여 준다.
// 글은 전부 src/data/dialogs.js (letter · ceremony), 의식 길이는 balance.advCeremony.sec
// =============================================================
(function () {
  const ui = BW.ui, S = () => BW.state;
  const esc = s => BW.util.esc(String(s == null ? '' : s));
  const D = () => BW.data.dialogs;

  // {name} 이름 · {job} 지금 직업 이름 · {adv} 다음 전직 이름 · {qtitle} 시험 이름
  function fill(text, q) {
    const st = S(), na = BW.sys.char.nextAdv();
    return String(text || '').replace(/\{name\}/g, st.name).replace(/\{job\}/g, BW.sys.char.jobTitle())
      .replace(/\{adv\}/g, na ? na.name : BW.sys.char.jobTitle()).replace(/\{qtitle\}/g, q ? q.title : '');
  }
  const jobColor = () => (BW.data.jobs[S().job] || {}).color || '#c58bff';

  // ---------------- 서신 ----------------
  let pending = null;          // 날아오기를 기다리는 퀘스트 (같은 서신이 두 번 날아오지 않게)
  // DIR-021: townOnly 서신(보스를 쓰러뜨린 뒤의 서신)은 마을에 돌아와야 날아온다 — 원정 맵·사냥터에서는 미뤄 두고,
  //   마을에 들어오는 순간(world.js → quest.letterDue) 다시 보낸다
  const inTown = () => !!(BW.world && BW.world.M && (BW.world.M.town || BW.world.mapId === 'village'));
  const held = q => { const t = L(q) || {}; return t.townOnly && !inTown(); };
  function arrive(q) {
    if (!q || !q.letter || !S()) return;
    if (held(q)) return;
    if (pending && pending.id === q.id) return;
    if (ui.isOpen('letter')) return;
    pending = q;
    wait(0);
  }
  // 다른 창(보스 원정 결과 등)이 열려 있으면 다 닫힐 때까지 기다렸다가 날아온다
  function wait(n) {
    const q = pending; if (!q || !S()) { pending = null; return; }
    if (held(q)) { pending = null; return; }                 // 기다리는 사이 마을을 떠났으면 다음에 마을에 올 때
    if ((ui.anyOpen && ui.anyOpen()) || !BW.world) { if (n < 400) setTimeout(() => wait(n + 1), 700); else pending = null; return; }
    fly(q, () => { pending = null; open(q, false); });
  }
  // 봉투가 화면 오른쪽 위에서 가운데로 날아오는 연출 (약 1.2초)
  function fly(q, done) {
    ui.sfx && ui.sfx('rare');
    const el = document.createElement('div');
    el.className = 'letter-fly';
    el.style.setProperty('--c', jobColor());
    el.innerHTML = `<div class="lf-env"><i class="lf-flap"></i><b class="lf-seal">${esc((L(q) || {}).seal || '✉')}</b></div><span class="lf-cap">✉ 전직관 카엘의 서신이 도착했다!</span>`;
    document.body.appendChild(el);
    let ended = false;
    const end = () => { if (ended) return; ended = true; el.remove(); done(); };
    el.addEventListener('pointerdown', end);
    setTimeout(end, 1500);
  }
  const L = q => { const k = q ? q.letter : 'adv2'; return (D().letter || {})[k]; };
  function open(q, reread) {
    const st = S(); if (!st) return;
    st.flags.letters = st.flags.letters || {};
    if (!st.flags.letters[q.id]) { st.flags.letters[q.id] = Date.now(); BW.sys.save.persist(); }
    ui.open('letter', { q, reread });
  }
  function accept() {
    const a = ui.winArg('letter'); ui.close('letter');
    if (a && !a.reread) {
      ui.sfx && ui.sfx('quest');
      ui.banner(a.q.type === 'trial' ? '⚔ 시련 시작' : '📜 마지막 시험 시작', `${a.q.title}`, 'quest', [a.q.desc]);
    }
  }
  ui.registerWindow('letter', {
    title: a => '✉ ' + ((L(a && a.q) || {}).title || '서신'), cls: 'w-letter',   // DIR-021: 퀘스트마다 서신 제목 (3차 부름 · 3차 서신)
    render(a) {
      const q = a.q, t = L(q) || {}, st = S();
      const cur = BW.sys.quest.current(), onIt = cur && cur.id === q.id;
      const prog = onIt ? BW.sys.quest.progressText(cur) : '';
      const jobLine = (t.job || {})[st.job] || '';
      const tk = esc(BW.sys.input.keyName('talk'));
      return `<div class="lt" style="--c:${jobColor()}">
        <div class="lt-paper">
          <div class="lt-from">${esc(t.from || '')}</div>
          <div class="lt-head">${esc(fill(t.head, q))}</div>
          <div class="lt-body">${esc(fill(t.body, q)).replace(/\n/g, '<br>')}</div>
          ${jobLine ? `<div class="lt-job">“${esc(fill(jobLine, q))}”</div>` : ''}
          <div class="lt-task"><b>▶ ${esc(fill(t.task, q))}</b><span>${esc(q.desc)}</span>${prog ? `<em>진행 ${esc(prog)}</em>` : ''}</div>
          <div class="lt-sign">${esc(fill(t.sign, q))}<br><b>— ${esc(t.from || '')}</b></div>
          <i class="lt-wax">${esc(t.seal || '')}</i>
        </div>
        <div class="lt-b"><button class="pri" data-a="accept">${esc(a.reread ? '닫기' : (t.button || '확인'))} <kbd class="tabk">${tk}</kbd></button></div>
      </div>`;
    },
    onClick(e) { if (e.target.closest('[data-a="accept"]')) accept(); }
  });

  // ---------------- 전직 의식 (2차 이상) ----------------
  function ceremony(tier, name, done) {
    const st = S(), C = (D().ceremony || {})[String(tier)] || {};
    const vow = (C.vow || {})[st.job] || '';
    const sec = ((BW.data.balance.advCeremony || {}).sec) || 4.6;
    const el = document.createElement('div');
    el.className = 'adv-cer';
    el.style.setProperty('--c', jobColor());
    el.style.setProperty('--dur', sec + 's');
    el.innerHTML = `<div class="cer-rays"></div><div class="cer-pillar"></div>
      <div class="cer-box"><div class="cer-crest">${tier === 2 ? 'Ⅱ' : tier === 3 ? 'Ⅲ' : tier === 4 ? 'Ⅳ' : tier}</div>
      <div class="cer-head">${esc(C.head || tier + '차 전직')}</div>
      <div class="cer-name">${esc(name)}</div>
      ${vow ? `<div class="cer-vow">${esc(vow)}</div>` : ''}
      <div class="cer-who">${esc(st.name)} · Lv ${st.lv}</div></div>
      <div class="cer-skip">화면을 누르면 계속</div>`;
    document.body.appendChild(el);
    ui.sfx && ui.sfx('rare');
    let ended = false;
    const end = () => {
      if (ended) return; ended = true;
      el.classList.add('out'); setTimeout(() => el.remove(), 400);
      done && done();
    };
    // 바로 눌러서 넘기지 않도록 0.8초 뒤부터 누르기 허용
    setTimeout(() => el.addEventListener('pointerdown', end), 800);
    setTimeout(end, sec * 1000);
  }

  ui.letter = { arrive, open, accept, isPending: () => !!pending };
  ui.ceremony = ceremony;
})();
