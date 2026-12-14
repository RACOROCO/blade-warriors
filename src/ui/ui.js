// =============================================================
// ui.js — HTML로 그리는 화면: HUD(체력·경험치·스킬바), 퀘스트 알림,
//         커맨드 키 알리미(우상단), 토스트·로그·배너, 창 관리자
// 왜 HTML? 한글 글자가 선명하고, 버튼·창 만들기가 Phaser보다 훨씬 쉽다.
// 게임 화면(1280×720)과 같은 크기의 #ui 층에 올려서 함께 확대/축소된다.
// =============================================================
(function () {
  const U = BW.util, esc = U.esc;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const ui = BW.ui;
  let root;

  // ---------- 아이콘: 아이템 종류별 작은 SVG ----------
  const SVG = {
    weapon: '<path d="M5 19 L17 7 L19 5 L19 7 L7 19 Z" fill="#e8f4ff"/><path d="M4 14 L10 20" stroke="#ffc14d" stroke-width="3"/><circle cx="4.5" cy="19.5" r="2" fill="#8a5a2a"/>',
    hat: '<path d="M4 15 Q12 2 20 15 Z" fill="#9ad8ff"/><rect x="2" y="15" width="20" height="3" rx="1.5" fill="#5aa8e0"/>',
    top: '<path d="M7 5 L17 5 L21 10 L18 12 L17 20 L7 20 L6 12 L3 10 Z" fill="#9ad8ff"/><path d="M10 5 L12 8 L14 5" fill="#2a4a7a"/>',
    bottom: '<path d="M6 4 L18 4 L19 20 L14 20 L12 10 L10 20 L5 20 Z" fill="#7fb8e8"/>',
    gloves: '<path d="M7 20 L7 9 Q7 6 9 6 L9 11 L10 4 Q12 3 12 5 L12 11 L13 5 Q15 4 15 6 L15 12 L17 9 Q19 9 18 12 L16 20 Z" fill="#c9a87a"/>',
    shoes: '<path d="M5 6 L11 6 L11 13 L20 15 Q21 19 18 19 L4 19 Z" fill="#a07850"/>',
    necklace: '<path d="M5 4 Q12 16 19 4" stroke="#ffd34d" stroke-width="2" fill="none"/><circle cx="12" cy="15" r="4" fill="#ff7ad9"/>',
    ring: '<circle cx="12" cy="14" r="6" stroke="#ffd34d" stroke-width="3" fill="none"/><path d="M9 6 L12 3 L15 6 L12 9 Z" fill="#7fe3ff"/>',
    potion: c => `<rect x="9" y="3" width="6" height="5" fill="#e8f4ff"/><circle cx="12" cy="15" r="7" fill="${c}"/><circle cx="9.5" cy="12.5" r="2" fill="#fff" opacity=".6"/>`,
    scroll: '<rect x="6" y="5" width="12" height="14" fill="#f3e3b8"/><rect x="4" y="3" width="16" height="4" rx="2" fill="#c9a86a"/><rect x="4" y="17" width="16" height="4" rx="2" fill="#c9a86a"/><rect x="9" y="10" width="7" height="1.6" fill="#5a8cff"/>',
    etc: '<ellipse cx="12" cy="14" rx="8" ry="7" fill="#b48a5a"/><rect x="9" y="4" width="6" height="4" fill="#8a643c"/>',
    coupon: c => `<rect x="2" y="6" width="20" height="12" rx="2" fill="${c}"/><circle cx="2" cy="12" r="2.4" fill="#04101e"/><circle cx="22" cy="12" r="2.4" fill="#04101e"/><path d="M8 9 L16 9 M8 12 L14 12 M8 15 L15 15" stroke="#fff" stroke-width="1.4"/>`,
    egg: '<ellipse cx="12" cy="13.5" rx="7.5" ry="9" fill="#fff4dc"/><path d="M5 13 L8 11 L10 14 L13 11 L16 14 L19 12" stroke="#ff9bd2" stroke-width="1.6" fill="none"/><circle cx="9" cy="8" r="1.4" fill="#ffd34d"/><circle cx="15" cy="18" r="1.6" fill="#7fe3ff"/>'
  };
  // 장비 레벨대 색: items.js tierColors (레벨이 오를수록 장비 '디자인'이 달라 보이게)
  ui.tierOf = it => {
    if (it.grade === 'admin') return { color: BW.data.items.adminColor || '#ff7ad9', name: '관리자' };
    let t = { color: '#c8d4e0', name: '' };
    (BW.data.items.tierColors || []).forEach(([lv, color, name]) => { if (it.lv >= lv) t = { color, name }; });
    return t;
  };
  function icon(id) {
    const it = BW.data.items.list[id]; if (!it) return '';
    let body;
    if (it.type === 'equip') {
      const c = ui.tierOf(it).color;
      body = `<rect x="1" y="1" width="22" height="22" rx="5" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-opacity=".75" stroke-width="1"/>` +
        (SVG[it.slot] || SVG.etc).replace(/#9ad8ff|#7fb8e8|#c9a87a|#a07850|#ffc14d|#ff7ad9|#7fe3ff/g, c);
    }
    else if (it.type === 'use' && it.effect.timed) body = SVG.coupon(it.effect.timed.stats.expPct ? '#b98cff' : it.grade === 'admin' ? '#ff4d6d' : '#ffb84d');
    else if (it.type === 'use' && it.effect.petSummon) body = SVG.egg;
    else if (it.type === 'use') body = it.effect.warp ? SVG.scroll : SVG.potion(it.effect.hp ? (it.effect.hp > 100 ? '#ff9b3d' : '#ff4d5e') : (it.effect.mp > 100 ? '#6fdcff' : '#4d7bff'));
    else body = SVG.etc;
    return `<svg viewBox="0 0 24 24" class="ico">${body}</svg>`;
  }
  ui.icon = icon;
  ui.slotIcon = slot => `<svg viewBox="0 0 24 24" class="ico ghost">${SVG[slot] || SVG.etc}</svg>`;

  const STAT_NAME = { atk: '공격력', def: '방어력', hp: '최대 HP', mp: '최대 MP', str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK', speed: '이동속도', crit: '치명타 확률',
    atkPct: '공격력', dmgPct: '데미지', bossDmgPct: '보스 공격력', ignoreDefPct: '방어율 무시', critDmgPct: '치명타 데미지', finalDmgPct: '최종 데미지',
    stance: '넉백 저항', jumpPct: '점프력', atkSpeed: '공격 속도', hpPct: '최대 HP', mpPct: '최대 MP',
    critRate: '치명타 확률', expPct: '경험치', steelPct: '스틸 획득', dropPct: '드랍률', potionPct: '물약 회복', dmgReduce: '받는 피해 감소' };
  const PCT_KEYS = ['speed', 'crit', 'critRate', 'atkPct', 'dmgPct', 'bossDmgPct', 'ignoreDefPct', 'critDmgPct', 'finalDmgPct', 'stance', 'jumpPct', 'hpPct', 'mpPct', 'expPct', 'steelPct', 'dropPct', 'potionPct', 'dmgReduce'];
  ui.statName = k => STAT_NAME[k] || k;
  ui.statLine = (k, v) => `${STAT_NAME[k] || k} ${v > 0 ? '+' : ''}${v}${PCT_KEYS.includes(k) ? '%' : k === 'atkSpeed' ? '단계' : ''}`;
  ui.sfx = n => BW.sys.audio && BW.sys.audio.play(n);

  // ---------- 초기 뼈대 ----------
  function buildRoot() {
    root = $('#ui');
    root.innerHTML = `
      <div id="hud" class="hidden">
        <div class="hud-tl">
          <div class="map-chip"><span id="h-map"></span><small id="h-maplv"></small><button class="ms-tg" data-act="mapsum" title="맵 요약 접기/펴기 (8 키)">▾</button></div>
          <div id="h-mapsum" class="mapsum"></div>
          <div id="h-buffs" class="buffs"></div>
        </div>
        <div class="hud-tc">
          <div class="quest-card" title="퀘스트 (L) — 눌러서 퀘스트 창">
            <div class="qc-h" data-act="quest"><span class="qc-k">QUEST</span><span id="h-qid" class="qc-id"></span><b id="h-qtitle"></b><span id="h-qmini" class="qc-mini"></span></div>
            <button class="qc-fold" data-act="qfold" title="접기/펴기">▴</button>
            <div id="h-qdesc" class="qc-d" data-act="quest"></div>
            <div class="qc-p"><div class="bar"><i id="h-qbar"></i></div><span id="h-qprog"></span></div>
          </div>
          <div id="h-raid" class="raidbar hidden"></div><div id="h-raidbig" class="raidbig hidden"></div>
          <div id="h-boss" class="boss hidden"><div class="bn"><b id="h-bname"></b><span id="h-bhp"></span></div><div class="bar"><i id="h-bbar"></i></div></div>
          <div id="h-debuffs" class="debuffs"></div>
        </div>
        <div class="hud-tr">
          <div class="tr-row">
            <div id="h-lib" class="libg" data-act="libinfo" title="해방 게이지 — 100%가 되면 Space"><div class="lg-fill"></div><b class="lg-t">해방</b><span class="lg-v">0%</span></div>
            <button id="auto-btn" class="auto-btn" data-act="auto" title="자동사냥 (T) — 누를 때마다 풀오토 → 세미오토 → 매뉴얼"><b>AUTO</b><span id="h-auto">끔</span></button>
            <button id="perk-btn" class="perk-btn" data-act="perk" title="특전 수령 (관리자 · 카페 이벤트 · 오늘의 특전)">🎁 특전</button>
          </div>
          <div class="mm-box"><canvas id="h-mm" width="300" height="92"></canvas><span id="h-mmname" class="mm-n"></span></div>
          <div id="keyguide" class="kg"></div>
        </div>
        <div id="cp-pop" class="cp-pop"></div>
        <div id="h-log" class="log"></div>
        <div id="h-explog" class="explog"></div>
        <div class="hud-bottom">
          <div class="hb-char"><div class="lv"><small>LV</small><b id="h-lv">1</b></div><div class="nm"><b id="h-name"></b><span id="h-job"></span></div></div>
          <div class="hb-bars">
            <div class="gb hp"><i id="h-hpbar"></i><em>HP</em><span id="h-hp"></span></div>
            <div class="gb mp"><i id="h-mpbar"></i><em>MP</em><span id="h-mp"></span></div>
          </div>
          <div class="hb-skills" id="h-skills"></div>
          <div class="hb-right">
            <div class="steel"><span class="cur">◆</span><b id="h-steel">0</b></div>
            <div class="menu-btns">
              <button data-act="inven" title="가방 (I)">가방<kbd>I</kbd></button>
              <button data-act="stat" title="스탯 (S)">스탯<kbd>S</kbd><i class="badge" id="b-stat"></i></button>
              <button data-act="pet" title="펫 (P)">펫<kbd>P</kbd></button>
              <button data-act="medal" title="훈장 (O)">훈장<kbd>O</kbd></button>
              <button data-act="skill" title="스킬 (K)">스킬<kbd>K</kbd><i class="badge" id="b-skill"></i></button>
              <button data-act="quest" title="퀘스트 (L)">퀘스트<kbd>L</kbd></button>
              <button data-act="map" title="월드 지도 (M)">지도<kbd>M</kbd></button>
              <button data-act="menu" title="메뉴 (Esc)">≡</button>
            </div>
          </div>
        </div>
        <div class="expbar"><i id="h-expbar"></i><span id="h-exp"></span></div>
      </div>
      <div id="windows"></div>
      <div id="toasts"></div>
      <div id="banner"></div>
      <div id="maptitle"></div>
      <div id="touch" class="hidden"></div>
      <div id="select" class="hidden"></div>
      <div id="overlay" class="hidden"></div>`;
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b || !root.contains(b)) return;
      const act = b.dataset.act;
      if (['inven', 'stat', 'skill', 'quest', 'map', 'perk', 'pet', 'medal'].includes(act) && b.closest('#hud')) { ui.toggle(act); return; }
      if (act === 'libinfo') { ui.toggle('libinfo'); return; }
      if (act === 'auto') { BW.sys.auto && BW.sys.auto.cycle(); return; }      // 자동사냥 모드 순환 (T11)
      if (act === 'qfold' || act === 'mapsum') { ui.hudFold && ui.hudFold(act); return; }
      if (act === 'guide') { guide.toggle(); return; }
      if (act === 'menu') { ui.toggle('menu'); return; }
      if (act === 'potpick') { ui.toggle('potpick'); return; }      // DIR-019: 물약 칸 누르면 등록 창
    });
  }

  // ---------- 커맨드 키 알리미 ----------
  const guide = {
    render() {
      const el = $('#keyguide'), st = BW.state; if (!el || !st) return;
      const open = st.settings.guideOpen !== false;
      const q = BW.sys.quest.current();
      const hot = new Set((q && q.hint) || []);
      const groups = {};
      BW.data.keys.guide.forEach(g => (groups[g.group] = groups[g.group] || []).push(g));
      const K = a => esc(BW.sys.input.keyName(a));
      const hotKeys = [...hot].map(a => `<kbd>${K(a)}</kbd>`).join('');
      el.className = 'kg' + (open ? ' open' : '');
      el.innerHTML = `
        <div class="kg-h" data-act="guide"><span class="kg-t">⌨ 커맨드 키 알리미</span>${!open && hotKeys ? `<span class="kg-mini">지금 ${hotKeys}</span>` : ''}<kbd>${K('guide')}</kbd><i class="arw">${open ? '▴' : '▾'}</i></div>
        ${open ? `<div class="kg-b">
          ${q ? `<div class="kg-now"><small>지금 할 일</small><div>${esc(q.desc)}</div>${hotKeys ? `<div class="keys">${hotKeys}</div>` : ''}</div>` : ''}
          ${Object.entries(groups).map(([g, rows]) => `<div class="kg-g"><h5>${esc(g)}</h5>${rows.map(r => `<div class="kg-r${hot.has(r.act) ? ' hot' : ''}"><kbd>${K(r.act)}</kbd><span>${esc(r.label)}</span></div>`).join('')}</div>`).join('')}
          <div class="kg-g"><h5>기타</h5><div class="kg-r"><kbd>↓</kbd><span>+ ${K('jump')} 발판 아래로</span></div><div class="kg-r"><kbd>${K('close')}</kbd><span>창 닫기 · 메뉴</span></div></div>
          ${U.isTouch() ? '<div class="kg-foot">휴대폰은 화면 아래 버튼으로 조작해요</div>' : ''}
        </div><div class="kg-more hidden">▼ 스크롤해서 아래 키 더 보기 (마우스 휠 · 손가락으로 밀기)</div>` : ''}`;
      // 화면 높이(720) 안에 다 안 들어가면 목록에 스크롤바를 달고, 아래에 '더 보기' 안내를 띄운다 (끝까지 내리면 사라짐)
      const body = el.querySelector('.kg-b'), more = el.querySelector('.kg-more');
      if (body && more) {
        const upd = () => more.classList.toggle('hidden', body.scrollTop + body.clientHeight >= body.scrollHeight - 4);
        body.addEventListener('scroll', upd, { passive: true });
        body.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
        upd();
      }
    },
    toggle() {
      const st = BW.state; if (!st) return;
      st.settings.guideOpen = st.settings.guideOpen === false;
      guide.render(); BW.sys.save.persist();
    }
  };
  ui.guide = guide;

  // ---------- HUD ----------
  let last = {};
  const hud = {
    show(on) { $('#hud').classList.toggle('hidden', !on); if (on) { last = {}; hud.full(); } ui.touch && ui.touch.refresh(); },
    // 자주 안 바뀌는 부분 (이름·퀘스트·스킬바)
    full() {
      const st = BW.state; if (!st) return;
      $('#h-name').textContent = st.name;
      $('#h-job').textContent = BW.sys.char.jobTitle();
      hud.quest(); hud.skills(); guide.render(); hud.auto();
    },
    // AUTO 버튼: 지금 모드 글자 + 색 (풀 = 금색 · 세미 = 하늘색 · 끔 = 회색) (T11)
    auto() {
      const el = $('#auto-btn'); if (!el || !BW.sys.auto) return;
      const m = BW.sys.auto.mode();
      el.dataset.mode = m;
      $('#h-auto').textContent = BW.sys.auto.short(m);
      el.title = `자동사냥: ${BW.sys.auto.label(m)} — ${BW.sys.input.keyName('auto')} 키 또는 눌러서 풀오토 → 세미오토 → 매뉴얼`;
    },
    quest() {
      const st = BW.state, q = BW.sys.quest.current();
      const card = $('.quest-card');
      if (!q) {
        $('#h-qid').textContent = 'CLEAR'; $('#h-qtitle').textContent = '실험 빌드 완료!';
        $('#h-qdesc').textContent = '모든 퀘스트를 마쳤습니다. 자유롭게 사냥해 보세요.'; $('#h-qprog').textContent = ''; $('#h-qbar').style.width = '100%';
        return;
      }
      $('#h-qid').textContent = q.id; $('#h-qtitle').textContent = q.title; $('#h-qdesc').textContent = q.desc;
      const txt = BW.sys.quest.progressText(q);
      $('#h-qprog').textContent = txt;
      let pct = 0;
      if (q.type === 'level') pct = Math.min(1, st.lv / q.n); else if (q.n) pct = Math.min(1, st.quest.prog / q.n);
      $('#h-qbar').style.width = (pct * 100) + '%';
      card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      // 퀘스트 힌트가 창 열기면 메뉴 버튼도 반짝
      const hint = q.hint || [];
      root.querySelectorAll('.menu-btns button').forEach(b => b.classList.toggle('hot', hint.includes(b.dataset.act)));
    },
    skills() {
      const st = BW.state; if (!st) return;
      const slots = ['attack'].concat(BW.data.balance.skillSlots || ['skill1', 'skill2', 'skill3']);   // 스킬 칸 6개 (DIR-017)
      const color = BW.data.jobs[st.job].color;
      let html = slots.map((slot, i) => {
        const s = BW.sys.char.skillBySlot(slot); if (!s) return '';
        if (i > 3 && st.adv < s.tier) return '';                 // 4~6칸: 전직 전 스킬은 숨김
        const lv = st.skills[s.id] || 0, off = s.maxLv > 0 && lv <= 0;
        return `<div class="sk${off ? ' off' : ''}" data-slot="${slot}" title="${esc(s.name)} — ${esc(s.desc)}">
          <div class="ico2" style="--c:${color}">${ui.skillIcon(s.id, s.name.slice(0, 2))}</div><div class="cd"></div>
          <kbd>${esc(BW.sys.input.keyName(slot))}</kbd>${s.mp ? `<small class="mpc">${s.mp}</small>` : ''}${off ? '<i class="lock">🔒</i>' : ''}</div>`;
      }).join('');
      // 물약 칸 2개 (DIR-019): 등록한 포션(금테) 또는 자동 선택될 포션을 보여 주고, 누르면 등록 창
      ['hp', 'mp'].forEach(kind => {
        const act = kind === 'hp' ? 'hpPotion' : 'mpPotion';
        const p = BW.sys.inv.potShown(kind), n = p.n;
        const tip = p.reg ? `${BW.data.items.list[p.id].name} 등록됨` : `${kind.toUpperCase()} 포션 자동 선택`;
        html += `<div class="sk pot ${kind}${n ? '' : ' off'}${p.reg ? ' reg' : ''}" data-act="potpick" title="${esc(tip)} — 눌러서 물약 칸 등록"><div class="ico2">${icon(p.id || (kind === 'hp' ? 'pot_hp_s' : 'pot_mp_s'))}</div><kbd>${esc(BW.sys.input.keyName(act))}</kbd><small class="cnt">${n}</small></div>`;
      });
      $('#h-skills').innerHTML = html;
      ui.touch && ui.touch.icons && ui.touch.icons();   // 휴대폰 스킬 버튼에도 같은 아이콘
      const sp = $('#b-stat'), kp = $('#b-skill');
      sp.textContent = st.statPts || ''; sp.style.display = st.statPts ? '' : 'none';
      kp.textContent = st.sp || ''; kp.style.display = st.sp ? '' : 'none';
    },
    // 매 프레임 (바뀐 값만 다시 쓴다)
    tick(der) {
      const st = BW.state; if (!st) return;
      const d = der || BW.sys.char.derived();
      const set = (k, v, fn) => { if (last[k] !== v) { last[k] = v; fn(v); } };
      set('hp', `${Math.ceil(st.hp)}/${d.maxHp}`, v => { $('#h-hp').textContent = v; $('#h-hpbar').style.width = (100 * st.hp / d.maxHp) + '%'; $('.gb.hp').classList.toggle('low', st.hp / d.maxHp < 0.3); });
      set('mp', `${Math.floor(st.mp)}/${d.maxMp}`, v => { $('#h-mp').textContent = v; $('#h-mpbar').style.width = (100 * st.mp / d.maxMp) + '%'; });
      const need = BW.sys.char.needExp(st.lv);
      set('exp', `${st.exp}/${need}`, () => {
        const capped = st.lv >= BW.data.balance.levelCap;
        // DIR-011: 검정 게이지 + 노란 경험치, 숫자와 %는 굵게 (시인성)
        $('#h-exp').innerHTML = capped ? '<b>MAX</b> (실험 빌드 상한)' : `EXP <b>${U.fmt(st.exp)}</b> / ${U.fmt(need)} <em>${(100 * st.exp / need).toFixed(2)}%</em>`;
        $('#h-expbar').style.width = capped ? '100%' : (100 * st.exp / need) + '%';
      });
      set('lv', st.lv, v => { $('#h-lv').textContent = v; });
      set('steel', st.steel, v => { $('#h-steel').textContent = U.fmt(v); });
      set('job', st.adv, () => { $('#h-job').textContent = BW.sys.char.jobTitle(); });
      // 쿨타임
      const t = performance.now(), rt = BW.sys.char.runtime;
      root.querySelectorAll('#h-skills .sk[data-slot]').forEach(el => {
        const s = BW.sys.char.skillBySlot(el.dataset.slot); if (!s) return;
        const left = (rt.cd[s.id] || 0) - t;
        // 쿨타임도 시계방향으로 걷히는 원형 게이지 (버프 게이지와 같은 시각 언어)
        const total = rt.cdTotal && rt.cdTotal[s.id] || s.cd * 1000;
        el.querySelector('.cd').style.setProperty('--p', left > 0 ? Math.min(1, left / total) : 0);
        el.classList.toggle('nomp', (s.mp || 0) > st.mp);
      });
      // 버프: 스킬 아이콘 위에 불투명한 검은 게이지가 12시부터 시계방향으로 차오른다
      //   검은 부분 = 지나간 시간, 밝은 부분 = 남은 시간 → 비율을 한눈에
      const buffs = Object.entries(rt.buffs).filter(([, b]) => b.until > t);
      set('buffs', buffs.map(([id]) => id).join(), () => {
        $('#h-buffs').innerHTML = buffs.map(([id]) => { const s = BW.sys.char.skillById(id); return `<div class="bf" data-id="${id}" title="${esc(s ? s.name : id)}"><div class="bf-ico">${ui.skillIcon(id, s ? s.name.slice(0, 2) : '?')}</div><div class="bf-dial"></div><b class="bf-s"></b><small class="bf-n">${esc(s ? s.name : id)}</small></div>`; }).join('');
      });
      buffs.forEach(([id, b]) => {
        const el = root.querySelector(`#h-buffs .bf[data-id="${id}"]`); if (!el) return;
        const left = Math.max(0, b.until - t), used = 1 - left / (b.dur * 1000);
        el.querySelector('.bf-dial').style.setProperty('--p', used.toFixed(4));
        const sec = Math.ceil(left / 1000);
        const sEl = el.querySelector('.bf-s'); if (sEl.textContent !== sec + 's') sEl.textContent = sec + 's';
        el.classList.toggle('ending', left < 5000);
      });
    },
    mapTitle(name, lv) {
      const el = $('#maptitle');
      el.innerHTML = `<b>${esc(name)}</b><small>권장 Lv ${lv[0]} ~ ${lv[1]}</small>`;
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
      $('#h-map').textContent = name; $('#h-maplv').textContent = `Lv ${lv[0]}~${lv[1]}`;
    },
    boss(info) {
      const el = $('#h-boss');
      if (!info) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); return; }
      el.classList.remove('hidden');
      const k = `${info.name}${Math.ceil(info.hp)}`;
      if (last.boss === k) return; last.boss = k;
      $('#h-bname').textContent = `Lv.${info.lv} ${info.name}`;
      $('#h-bhp').textContent = `${U.fmt(Math.max(0, info.hp))} / ${U.fmt(info.max)}`;
      $('#h-bbar').style.width = Math.max(0, 100 * info.hp / info.max) + '%';
    }
  };
  ui.hud = hud;

  // ---------- 토스트 · 로그 · 배너 ----------
  let lastToast = { msg: '', t: 0 };
  ui.toast = (msg, kind) => {
    const t = performance.now();
    if (msg === lastToast.msg && t - lastToast.t < 1200) return;
    lastToast = { msg, t };
    const box = $('#toasts'); if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info'); el.textContent = msg;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 2000);
    setTimeout(() => el.remove(), 2400);
  };
  // DIR-011: 경험치 획득은 데미지 숫자와 섞지 않고 화면 오른쪽 아래(맵 바닥과 하단 바 사이)에 글씨로 쌓는다
  ui.expLog = (exp, from) => {
    const box = $('#h-explog'); if (!box || !(exp > 0)) return;
    const el = document.createElement('div');
    el.className = 'xl';
    el.innerHTML = `${from ? `<span>${U.esc(from)}</span> ` : ''}경험치 <b>+${U.fmt(exp)}</b>`;
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3200);
  };
  ui.log = (msg, kind) => {
    const box = $('#h-log'); if (!box) return;
    const el = document.createElement('div');
    el.className = 'ln ' + (kind || ''); el.textContent = msg;
    box.appendChild(el);
    while (box.children.length > 6) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 4500);
    setTimeout(() => el.remove(), 5000);
  };
  const bannerQ = []; let bannerBusy = false;
  ui.banner = (title, sub, kind, lines) => { bannerQ.push({ title, sub, kind, lines }); if (!bannerBusy) nextBanner(); };
  function nextBanner() {
    const b = bannerQ.shift(); const el = $('#banner');
    if (!b) { bannerBusy = false; return; }
    bannerBusy = true;
    el.className = 'bn-' + (b.kind || 'info');
    el.innerHTML = `<b>${esc(b.title)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}${(b.lines || []).map(l => `<span>${esc(l)}</span>`).join('')}`;
    void el.offsetWidth; el.classList.add('show');
    setTimeout(() => { el.classList.remove('show'); setTimeout(nextBanner, 250); }, 2300 + (b.lines ? b.lines.length * 350 : 0));
  }

  // ---------- 창 관리자 ----------
  const wins = {};       // 이름 → { def, el }
  const stack = [];      // 열린 순서 (Esc는 마지막 것부터 닫음)
  let zTop = 10;
  ui.registerWindow = (name, def) => { wins[name] = { def, el: null }; };
  ui.isOpen = name => stack.includes(name);
  ui.anyOpen = () => stack.length > 0;      // 열린 창이 하나라도 있나 (서신은 창이 다 닫힌 뒤 날아온다)
  ui.winArg = name => wins[name] ? wins[name].arg : null;   // 창을 열 때 넘긴 값 (복귀 보상 등)
  ui.open = (name, arg) => {
    const w = wins[name]; if (!w) return;
    if (!w.el) {
      w.el = document.createElement('div');
      w.el.className = 'win ' + (w.def.cls || '');
      w.el.dataset.win = name;
      $('#windows').appendChild(w.el);
      w.el.addEventListener('click', e => {
        if (e.target.closest('.win-x')) { ui.close(name); return; }
        w.def.onClick && w.def.onClick(e, w.el);
      });
      w.el.addEventListener('change', e => { w.def.onChange && w.def.onChange(e, w.el); });   // 선택 상자 (스킬 키 배치 등)
      // 누른 창을 맨 앞으로 (DOM을 옮기지 않고 z-index만 올린다 → 클릭이 끊기지 않음)
      w.el.addEventListener('pointerdown', () => { w.el.style.zIndex = ++zTop; });
    }
    w.arg = arg;
    if (!stack.includes(name)) { stack.push(name); ui.sfx('open'); w.el.innerHTML = ''; }   // 새로 열 때는 스크롤을 맨 위부터
    w.el.style.display = '';
    w.el.style.zIndex = ++zTop;
    renderWin(name);
    w.def.onOpen && w.def.onOpen(w.el, arg);
  };
  ui.close = name => {
    const w = wins[name]; if (!w || !w.el) return;
    w.el.style.display = 'none';
    const i = stack.indexOf(name); if (i >= 0) { stack.splice(i, 1); ui.sfx('close'); }
    w.def.onClose && w.def.onClose();
  };
  ui.toggle = name => ui.isOpen(name) ? ui.close(name) : ui.open(name);
  ui.closeAll = names => stack.slice().forEach(n => { if (!names || names.includes(n)) ui.close(n); });
  // 창을 다시 그려도 스크롤 위치는 그대로 (DIR-020: 아래쪽 스킬 레벨업 · 상점 구매/판매 때 맨 위로 튀던 문제)
  //   스크롤되는 칸을 '클래스 이름 + 같은 이름 중 몇 번째'로 기억했다가 새로 그린 뒤 같은 칸에 되돌린다
  function scrollSnap(root) {
    const out = [];
    if (root.scrollTop) out.push(['', 0, root.scrollTop]);
    root.querySelectorAll('*').forEach(el => {
      if (el.scrollTop > 0 && el.className && typeof el.className === 'string') {
        const sel = '.' + el.className.trim().split(/\s+/)[0];
        out.push([sel, [...root.querySelectorAll(sel)].indexOf(el), el.scrollTop]);
      }
    });
    return out;
  }
  function scrollRestore(root, snap) {
    snap.forEach(([sel, i, top]) => {
      const el = sel ? root.querySelectorAll(sel)[i] : root;
      if (el) el.scrollTop = top;
    });
  }
  function renderWin(name) {
    const w = wins[name]; if (!w || !w.el || !ui.isOpen(name)) return;
    const key = w.def.key ? `<kbd>${esc(BW.sys.input.keyName(w.def.key))}</kbd>` : '';
    const snap = w.el.innerHTML ? scrollSnap(w.el) : [];
    w.el.innerHTML = `<div class="win-h"><b>${esc(typeof w.def.title === 'function' ? w.def.title(w.arg) : w.def.title)}</b>${key}<button class="win-x" aria-label="닫기">×</button></div><div class="win-b">${w.def.render(w.arg)}</div>`;
    if (snap.length) scrollRestore(w.el, snap);
  }
  ui.rerender = names => (names || stack.slice()).forEach(renderWin);

  // ---------- 전투력 변화 알림 (장비·스탯·레벨업으로 '상시 전투력'이 바뀔 때만) ----------
  let lastCp = null, cpTimer = null;
  ui.resetCp = () => { lastCp = null; };
  function checkCp() {
    if (!BW.state || !BW.world) return;
    const cp = BW.sys.char.powerBreakdown().sustained;
    if (lastCp != null && cp !== lastCp) {
      const d = cp - lastCp, el = $('#cp-pop');
      el.className = 'cp-pop show ' + (d > 0 ? 'up' : 'down');
      el.innerHTML = `전투력 ${d > 0 ? '+' : '−'}${U.fmt(Math.abs(d))} ${d > 0 ? '▲' : '▼'}<small>${U.fmt(cp)}</small>`;
      clearTimeout(cpTimer); cpTimer = setTimeout(() => el.classList.remove('show'), 1500);
    }
    lastCp = cp;
  }

  // ---------- 방송 듣기 ----------
  function wire() {
    BW.bus.on('toast', ui.toast);
    BW.bus.on('log', ui.log);
    BW.bus.on('banner', ui.banner);
    BW.bus.on('autoMode', () => { if (BW.state) hud.auto(); });
    BW.bus.on('stats', () => { if (!BW.state) return; hud.skills(); ui.rerender(); checkCp(); });
    BW.bus.on('bag', () => { if (!BW.state) return; hud.skills(); ui.rerender(); checkCp(); });
    BW.bus.on('quest', () => { if (!BW.state) return; hud.quest(); guide.render(); ui.rerender(['quest']); });
    BW.bus.on('questDone', (q, got) => {
      ui.sfx('quest'); setTimeout(() => ui.sfx('v_quest'), 300);
      ui.banner('퀘스트 완료', `${q.id} · ${q.title}`, 'quest', got.length ? ['보상: ' + got.join(', ')] : null);
      // 기본 조작을 다 배우면(Q09) 알리미를 한 번 자동으로 접어 사냥 화면을 넓힌다
      const st = BW.state;
      if (q.id === 'Q09' && !st.flags.guideAuto) {
        st.flags.guideAuto = true; st.settings.guideOpen = false;
        ui.toast(`커맨드 키 알리미를 접었어요 — ${BW.sys.input.keyName('guide')} 키로 다시 펼치기`, 'info');
      }
      hud.quest(); guide.render();
    });
    BW.bus.on('levelup', (lv, unlocks) => {
      const st = BW.state, b = BW.data.balance;
      const pts = [`스탯 포인트 +${b.statPerLevel} · 스킬 포인트 +${st.adv >= 1 ? b.spPerLevelAdvanced : b.spPerLevel}`].concat(unlocks || []);
      ui.banner('LEVEL UP!', `Lv ${lv} 달성`, 'level', pts);
      hud.skills();
    });
    BW.bus.on('advance', name => {
      const t = BW.state.adv;
      const lines = t >= 3 ? ['K 스킬창에서 3차 스킬을 배우세요 — 키다운(R 누르고 있기) · 설치형(F) · 하이퍼(G · 쿨타임 20초)', '버프 스킬은 원하는 키에 배치 · Lv 150까지 스킬 포인트가 딱 맞게 떨어집니다']
        : t >= 2 ? ['K 스킬창에서 2차 스킬을 배우고, 원하는 키에 배치하세요', '2차 스킬은 내 위·아래 층까지 공격합니다']
        : ['K 스킬창에서 새 스킬(D)과 패시브를 배우세요', '스킬 포인트가 레벨당 3씩 오릅니다'];
      const show = () => { ui.banner(`${t}차 전직 완료!`, `이제 당신은 '${name}' 입니다`, 'advance', lines); hud.full(); };
      // 2차부터는 전체 화면 전직 의식을 먼저 보여 준다 (ui/advletter.js) — DIR-019
      if (t >= 2 && ui.ceremony) ui.ceremony(t, name, show); else show();
    });
    // 전용 퀘스트 도착 (DIR-017) — '퀘스트가 날아온다'. letter가 있으면 전직관의 서신이 날아온다 (DIR-019)
    BW.bus.on('questArrive', q => {
      if (q.letter && ui.letter) { ui.letter.arrive(q); return; }
      ui.sfx('rare');
      ui.banner('📜 전용 퀘스트 도착!', `${q.id} · ${q.title}`, 'quest', [q.desc]);
    });
    BW.bus.on('menu', act => {
      if (!BW.state || !$('#select').classList.contains('hidden')) return;
      if (act === 'guide') { guide.toggle(); return; }
      if (!BW.world) return;
      if (act === 'mapsum') { ui.hudFold && ui.hudFold('mapsum'); return; }      // 8 = 맵 요약 접기/펴기
      if (act === 'talk') { if (ui.isOpen('letter')) { ui.letter.accept(); return; } if (ui.isOpen('npc')) ui.npcNext && ui.npcNext(); return; }   // Tab = NPC 대화 진행 · 서신 닫기
      if (act === 'close') {
        if (stack.length) ui.close(stack[stack.length - 1]);
        else ui.open('menu');
        return;
      }
      ui.toggle(act);
    });
  }

  ui.init = () => { buildRoot(); wire(); };
})();
