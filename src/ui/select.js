// =============================================================
// select.js — 캐릭터 선택 · 생성 화면 (슬롯 3개, 이름 2~10자, 직업 5종)
// 저장은 save.js(localStorage)가 맡는다. 여기는 화면과 버튼만.
// =============================================================
(function () {
  const U = BW.util, esc = U.esc, ui = BW.ui;
  let sel = 0, job = 'warrior', name = '', confirmDel = false, msg = '';
  const NAME_RE = /^[가-힣a-zA-Z0-9]{2,10}$/;
  const box = () => document.getElementById('select');
  const visible = () => !box().classList.contains('hidden');

  function jobTitle(st) {
    const J = BW.data.jobs[st.job], a = J.adv.find(x => x.tier === st.adv);
    return a ? a.name : J.name;
  }

  function render() {
    const slots = BW.sys.save.list(), J = BW.data.jobs, cur = slots[sel];
    const cards = slots.map((st, i) => st ? `
      <div class="slot${i === sel ? ' sel' : ''}" data-a="slot" data-i="${i}" style="--c:${J[st.job].color}">
        <div class="sl-n">SLOT ${i + 1}</div><div class="sl-av"></div>
        <b>${esc(st.name)}</b><span>Lv ${st.lv} · ${esc(jobTitle(st))}</span>
        <small>${esc((BW.data.maps[st.map] || {}).name || '')} · ${Math.floor((st.record.playSec || 0) / 60)}분 플레이</small>${st.cp ? `<small class="sl-cp">전투력 ${U.fmt(st.cp)}</small>` : ''}
      </div>` : `
      <div class="slot empty${i === sel ? ' sel' : ''}" data-a="slot" data-i="${i}">
        <div class="sl-n">SLOT ${i + 1}</div><div class="plus">+</div><b>새 캐릭터</b><small>빈 슬롯</small>
      </div>`).join('');
    let act;
    if (cur) {
      act = `<div class="sel-act"><button class="pri big" data-a="start">게임 시작 <kbd>Enter</kbd></button>
        <button class="danger" data-a="del">${confirmDel ? '정말 삭제할까요? 한 번 더 누르기' : '삭제'}</button></div>`;
    } else {
      const jd = J[job];
      act = `<div class="create">
        <div class="jobs">${Object.entries(J).map(([k, j]) => `<button class="job${k === job ? ' on' : ''}" data-a="job" data-j="${k}" style="--c:${j.color}"><i></i><b>${j.name}</b><small>${j.main.toUpperCase()}</small></button>`).join('')}</div>
        <div class="jobdesc" style="--c:${jd.color}"><b>${jd.name}</b> · 무기 ${jd.weapon} · 주스탯 ${jd.main.toUpperCase()}<br>${esc(jd.desc)}<br><small>1차 전직(Lv 10): ${esc(jd.adv[0].name)}</small></div>
        <div class="nmrow"><input id="nm" maxlength="10" placeholder="이름 (한글·영문·숫자 2~10자)" value="${esc(name)}" autocomplete="off"><button class="pri big" data-a="create">캐릭터 생성</button></div>
      </div>`;
    }
    box().innerHTML = `<div class="sel-wrap">
      <div class="logo"><small>IDLE · SIDE-SCROLL RPG</small><h1>BLADE WARRIORS</h1><span>블레이드 워리어스 · 실험 빌드 ${BW.VERSION}</span></div>
      <div class="slots">${cards}</div>
      ${act}
      <div class="sel-msg">${esc(msg)}</div>
      <div class="sel-foot">PC: ← → 슬롯 선택 · Enter 시작 &nbsp;|&nbsp; 진행 상황은 이 브라우저에 자동 저장됩니다 &nbsp;|&nbsp; <button class="lnk" data-a="import">다른 기기의 저장 코드 불러오기</button> &nbsp;|&nbsp; <button class="lnk" data-a="cloud">☁ 계정 로그인 (PC·휴대폰 같은 진행)</button></div>
    </div>`;
    BW.bus.emit('preview', cur ? cur.job : job);
    const nm = box().querySelector('#nm');
    if (nm) nm.addEventListener('input', () => { name = nm.value; });
  }

  function create() {
    const slots = BW.sys.save.list();
    const n = (name || '').trim();
    if (!NAME_RE.test(n)) { msg = '이름은 한글·영문·숫자 2~10자로 지어 주세요 (띄어쓰기·기호 불가)'; render(); return; }
    if (slots.some(s => s && s.name === n)) { msg = '이미 있는 이름이에요'; render(); return; }
    BW.sys.save.create(sel, n, job);
    msg = ''; name = '';
    start(sel, true);
  }

  function start(i, isNew) {
    const st = BW.sys.save.load(i); if (!st) return;
    BW.state = st; BW.slot = i;
    // 오프라인 보상: 마지막 저장 시각부터 지금까지 (저장하기 전에 계산해야 시각이 덮어쓰이지 않는다) — DIR-006
    const off = !isNew && BW.sys.idle ? BW.sys.idle.calcOffline() : null;
    if (BW.sys.idle) BW.sys.idle.kpiSession();
    ui.resetCp && ui.resetCp();
    if (isNew) { const d = BW.sys.char.derived(); st.hp = d.maxHp; st.mp = d.maxMp; BW.sys.save.persist(); }
    if (st.hp <= 0) st.hp = 1;
    hide();
    BW.game.scene.stop('Title');
    BW.game.scene.start('World', { map: st.map, x: st.x });
    if (isNew) setTimeout(() => ui.banner(`환영합니다, ${st.name}!`, '오른쪽 위 커맨드 키 알리미에 지금 눌러야 할 키가 반짝여요', 'level'), 600);
    if (off) setTimeout(() => { if (BW.state === st) ui.open('offline', off); }, 900);
  }

  function hide() { box().classList.add('hidden'); }

  document.addEventListener('click', e => {
    if (!visible()) return;
    const b = e.target.closest('#select [data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'slot') { const i = +b.dataset.i; if (i !== sel) { sel = i; confirmDel = false; msg = ''; render(); } }
    if (a === 'job') { job = b.dataset.j; render(); const nm = box().querySelector('#nm'); nm && nm.focus(); }
    if (a === 'create') create();
    if (a === 'cloud') ui.open('cloud');
    if (a === 'import') {
      const c = prompt('다른 기기에서 만든 저장 코드(BW1:...)를 붙여 넣으세요.\n지금 이 기기의 저장은 자동 백업된 뒤 교체됩니다.');
      if (c) {
        const info = BW.sys.save.inspectCode(c);
        if (info.err) { msg = info.err; render(); return; }
        if (!ui.confirmImport(info)) return;
        const err = BW.sys.save.importCode(c); msg = err || '저장 코드를 불러왔습니다'; render();
      }
    }
    if (a === 'start') start(sel);
    if (a === 'del') {
      if (!confirmDel) { confirmDel = true; render(); return; }
      BW.sys.save.remove(sel); confirmDel = false; msg = '캐릭터를 삭제했습니다'; render();
    }
  });
  document.addEventListener('keydown', e => {
    if (!visible()) return;
    const typing = e.target && e.target.tagName === 'INPUT';
    if (e.key === 'Enter') { e.preventDefault(); BW.sys.save.list()[sel] ? start(sel) : create(); return; }
    if (typing) return;
    if (e.key === 'ArrowLeft') { sel = (sel + 2) % 3; confirmDel = false; render(); }
    if (e.key === 'ArrowRight') { sel = (sel + 1) % 3; confirmDel = false; render(); }
  });

  ui.select = {
    show() {
      const slots = BW.sys.save.list();
      if (!slots[sel]) { const f = slots.findIndex(Boolean); if (f >= 0) sel = f; }
      confirmDel = false; msg = '';
      box().classList.remove('hidden');
      render();
    },
    hide
  };
})();
