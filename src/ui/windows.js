// =============================================================
// windows.js — 게임 창: 가방(I) · 스탯(S) · 스킬(K) · 퀘스트(L) · 상점 · NPC 대화 · 메뉴 · 사망
// 버튼은 data-a="동작" 속성으로 구분하고, 창마다 onClick 하나에서 처리한다.
// 상용 RPG 참고: 장비 8부위, 착용 비교(▲▼), 레벨별 상점 입고, 잡템 일괄 판매
// =============================================================
(function () {
  const U = BW.util, esc = U.esc, ui = BW.ui;
  const S = () => BW.state;
  const item = id => BW.data.items.list[id];
  const CUR = () => BW.data.items.currency;
  const EQ_ORDER = ['hat', 'necklace', 'top', 'weapon', 'gloves', 'bottom', 'ring', 'shoes'];
  const TYPE_NAME = { equip: '장비', use: '소비', etc: '기타' };

  // 아이템 설명 줄 (능력치 / 효과)
  function itemLines(it) {
    if (it.type === 'equip') return Object.entries(it.stats || {}).map(([k, v]) => ui.statLine(k, v));
    if (it.type === 'use' || it.type === 'etc') return [it.desc || ''];
    return [];
  }
  // 지금 낀 장비와 비교 (+는 좋아짐)
  function compare(it) {
    if (it.type !== 'equip') return [];
    const cur = item(S().equip[it.slot]) || { stats: {} };
    const keys = new Set([...Object.keys(it.stats || {}), ...Object.keys(cur.stats || {})]);
    return [...keys].map(k => ({ k, d: ((it.stats || {})[k] || 0) - ((cur.stats || {})[k] || 0) })).filter(x => x.d !== 0);
  }
  function better(it) {
    if (it.type !== 'equip' || BW.sys.inv.equipBlock(it)) return false;
    const c = compare(it); let score = 0;
    c.forEach(({ k, d }) => { score += d * (k === 'atk' ? 3 : k === 'def' ? 1.5 : k === 'hp' || k === 'mp' ? 0.1 : 1); });
    return score > 0;
  }
  function reqLine(it) {
    if (it.type !== 'equip') return '';
    const job = it.job === 'all' ? '공용' : BW.data.jobs[it.job].name + ' 전용';
    const why = BW.sys.inv.equipBlock(it);
    return `<div class="req ${why ? 'bad' : ''}">Lv ${it.lv} · ${job}${why ? ' — ' + esc(why) : ''}</div>`;
  }
  function detailHtml(id, buttons) {
    const it = item(id); if (!it) return '<div class="empty">아이템을 누르면 정보가 보입니다</div>';
    const cmp = compare(it);
    return `<div class="det">
      <div class="det-h">${ui.icon(id)}<div><b>${esc(it.name)}</b><small>${TYPE_NAME[it.type]}${it.slot ? ' · ' + BW.data.items.slots[it.slot] : ''}</small></div></div>
      ${reqLine(it)}
      <ul>${itemLines(it).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      ${it.type === 'equip' && !BW.sys.inv.equipBlock(it) ? (() => { const g = BW.sys.char.powerIfEquip(id); return g ? `<div class="cpv ${g > 0 ? 'up' : 'down'}">장착 시 전투력 ${g > 0 ? '+' : '−'}${U.fmt(Math.abs(g))} ${g > 0 ? '▲' : '▼'}</div>` : ''; })() : ''}
      ${cmp.length ? `<div class="cmp">${cmp.map(({ k, d }) => `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${esc(ui.statName(k))} ${Math.abs(d)}</span>`).join('')}<small>지금 장비 대비</small></div>` : ''}
      <div class="det-f"><small>판매가 ${U.fmt(BW.sys.inv.sellPrice(id))} ${CUR().name}</small><span>${buttons || ''}</span></div>
    </div>`;
  }

  // ================= 가방 =================
  let invSel = null; // { bag: 번호 } 또는 { eq: 부위 }
  // 가방 분류 탭 (DIR-020) — 전체 · 장비 · 포션 · 몬스터 드롭 · 특수 · 스틸
  let invTab = 'all';
  const INV_TABS = [['all', '전체'], ['equip', '장비'], ['potion', '포션'], ['drop', '몬스터 드롭'], ['special', '특수'], ['steel', '◆ 스틸']];
  ui.registerWindow('inven', {
    title: '가방 · 장비', key: 'inven', cls: 'w-inven',
    render() {
      const st = S(), slots = BW.data.items.slots;
      const eq = EQ_ORDER.map(s => {
        const id = st.equip[s];
        return `<div class="eqs${invSel && invSel.eq === s ? ' sel' : ''}${id ? '' : ' none'}" data-a="eqsel" data-slot="${s}">${id ? ui.icon(id) : ui.slotIcon(s)}<small>${slots[s]}</small></div>`;
      }).join('');
      const used = st.bag.filter(Boolean).length, cat = id => BW.sys.inv.category(id);
      const cnt = {}; st.bag.forEach(b => { if (b) cnt[cat(b.id)] = (cnt[cat(b.id)] || 0) + 1; });
      const tabs = `<div class="inv-tabs">${INV_TABS.map(([k, n]) => `<button data-a="invtab" data-t="${k}" class="${invTab === k ? 'on' : ''}">${n}${k === 'all' ? ` <small>${used}</small>` : k === 'steel' ? '' : cnt[k] ? ` <small>${cnt[k]}</small>` : ''}</button>`).join('')}</div>`;
      const cellHtml = (b, i) => {
        if (!b) return `<div class="cell empty" data-a="bagsel" data-i="${i}"></div>`;
        const it = item(b.id), blocked = it.type === 'equip' && BW.sys.inv.equipBlock(it);
        return `<div class="cell${invSel && invSel.bag === i ? ' sel' : ''}${blocked ? ' no' : ''}" data-a="bagsel" data-i="${i}" title="${esc(it.name)}">${ui.icon(b.id)}${b.n > 1 ? `<b class="n">${b.n}</b>` : ''}${better(it) ? '<i class="up">▲</i>' : ''}${potBadge(b.id)}</div>`;
      };
      let bag;
      if (invTab === 'steel') {
        // 스틸 탭: 보유 스틸과 '팔면 얼마' 요약 (판매는 상점 모모에게서)
        const pd = BW.sys.inv.sellPreview('etc'), po = BW.sys.inv.sellPreview('other');
        bag = `<div class="inv-steel"><div class="is-big"><span class="cur">◆</span><b>${U.fmt(st.steel)}</b><small>${CUR().name}</small></div>
          <div class="is-row"><span>몬스터 드롭 아이템 ${U.fmt(pd.n)}개를 팔면</span><b>+${U.fmt(pd.steel)}</b></div>
          <div class="is-row"><span>다른 직업 장비 ${U.fmt(po.n)}개를 팔면</span><b>+${U.fmt(po.steel)}</b></div>
          <p class="tip">마을 상인 모모 → 상점 맨 위 버튼으로 한 번에 팔 수 있어요</p></div>`;
      } else if (invTab === 'all') bag = `<div class="bag-grid">${st.bag.map(cellHtml).join('')}</div>`;
      else {
        const list = st.bag.map((b, i) => b && cat(b.id) === invTab ? cellHtml(b, i) : '').join('');
        bag = list ? `<div class="bag-grid">${list}</div>` : '<div class="empty">이 분류의 아이템이 없어요</div>';
      }
      let det = '<div class="empty">아이템을 누르면 정보가 보입니다<br><small>두 번 누르면 바로 장착/사용</small></div>';
      if (invSel && invSel.bag != null && st.bag[invSel.bag]) {
        const id = st.bag[invSel.bag].id, it = item(id);
        let btn = it.type === 'equip' ? '<button class="pri" data-a="equip">장착</button>' : it.type === 'use' ? '<button class="pri" data-a="use">사용</button>' : '<small class="muted">상인 모모에게 팔 수 있어요</small>';
        if (BW.sys.inv.isPotion(id)) btn += potRegBtns(id);      // DIR-019: 1·2번 물약 칸 등록
        det = detailHtml(id, btn);
      } else if (invSel && invSel.eq && st.equip[invSel.eq]) {
        det = detailHtml(st.equip[invSel.eq], '<button data-a="unequip">해제</button>');
      }
      const es = BW.sys.char.equipStats();
      return `<div class="inv">
        <div class="inv-eq"><h4>착용 장비</h4><div class="eq-grid">${eq}</div>
          <div class="eq-sum">장비 합계<br><b>공격력 +${es.atk || 0}</b> · <b>방어력 +${es.def || 0}</b>${es.hp ? ` · HP +${es.hp}` : ''}</div></div>
        <div class="inv-bag"><h4>가방 <small>${used} / ${st.bag.length}칸</small></h4>${tabs}<div class="bag-scroll">${bag}</div></div>
        <div class="inv-det">${det}</div>
        <div class="inv-foot"><span class="cur">◆</span> ${U.fmt(st.steel)} <small>${CUR().name}</small></div>
      </div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, st = S();
      if (a === 'invtab') { invTab = b.dataset.t; invSel = null; ui.rerender(['inven']); return; }
      if (a === 'bagsel') {
        const i = +b.dataset.i; if (!st.bag[i]) { invSel = null; ui.rerender(['inven']); return; }
        if (e.detail >= 2 && invSel && invSel.bag === i) { quickUse(i); return; }
        invSel = { bag: i }; ui.rerender(['inven']);
      } else if (a === 'eqsel') {
        const s = b.dataset.slot;
        if (e.detail >= 2 && st.equip[s]) { BW.sys.inv.unequip(s); invSel = null; ui.rerender(['inven']); return; }
        invSel = { eq: s }; ui.rerender(['inven']);
      } else if (a === 'equip' || a === 'use') { quickUse(invSel.bag); }
      else if (a === 'unequip') { BW.sys.inv.unequip(invSel.eq); invSel = null; ui.rerender(['inven']); }
      else if (a === 'potreg') { const id = st.bag[invSel.bag] && st.bag[invSel.bag].id; const k = b.dataset.k; BW.sys.inv.setPotSlot(k, BW.sys.inv.potSlot(k) === id ? null : id); }
    }
  });
  // ---- 1·2번 물약 칸 등록 (DIR-019) ----
  const potKey = k => esc(BW.sys.input.keyName(k === 'hp' ? 'hpPotion' : 'mpPotion'));
  function potBadge(id) {
    const r = ['hp', 'mp'].filter(k => BW.sys.inv.potSlot(k) === id);
    return r.length ? `<i class="potreg">${r.map(potKey).join('·')}</i>` : '';
  }
  function potRegBtns(id) {
    return `<div class="potregs">${['hp', 'mp'].map(k => {
      const on = BW.sys.inv.potSlot(k) === id;
      return `<button data-a="potreg" data-k="${k}" class="${on ? 'on' : ''}">${on ? `${potKey(k)}번 칸 해제` : `${potKey(k)}번 물약 칸에 등록`}</button>`;
    }).join('')}</div>`;
  }
  // HUD의 물약 칸을 누르면 여는 '물약 칸 등록' 창 — 가방 속 회복 포션 중 고르기 (휴대폰도 같은 창)
  ui.registerWindow('potpick', {
    title: '🧪 물약 칸 등록', cls: 'w-potpick',
    render() {
      const st = S(), ids = [];
      st.bag.forEach(b => { if (b && BW.sys.inv.isPotion(b.id) && !ids.includes(b.id)) ids.push(b.id); });
      const col = k => {
        const cur = BW.sys.inv.potSlot(k), shown = BW.sys.inv.potShown(k);
        // 이 칸 종류(HP/MP) 포션을 위에, 그 안에서는 회복량이 큰 순서
        const sorted = ids.slice().sort((x, y) => { const a = item(x).effect, c = item(y).effect; return ((a[k] ? 0 : 1) - (c[k] ? 0 : 1)) || ((c[k] || c.hp || c.mp || 0) - (a[k] || a.hp || a.mp || 0)); });
        const rows = sorted.map(id => {
          const it = item(id), e = it.effect;
          return `<button class="pp-row${cur === id ? ' on' : ''}" data-a="pick" data-k="${k}" data-id="${id}">${ui.icon(id)}<span><b>${esc(it.name)}</b><small>${e.hp ? `HP +${U.fmt(e.hp)} ` : ''}${e.mp ? `MP +${U.fmt(e.mp)}` : ''}</small></span><em>×${BW.sys.inv.count(id)}</em></button>`;
        }).join('') || '<div class="empty">가방에 회복 포션이 없어요 — 마을 상점에서 구매</div>';
        const fb = (BW.data.balance.potionSlots || {}).fallback === 'strong' ? '강한 것부터' : '약한 것부터';
        return `<div class="pp-col"><h4><kbd>${potKey(k)}</kbd> ${k === 'hp' ? '1번 칸 (HP)' : '2번 칸 (MP)'}</h4>
          <div class="pp-now">지금: <b>${shown.id ? esc(item(shown.id).name) : '없음'}</b> ${shown.reg ? '<i class="tag">등록</i>' : `<i class="tag auto">자동 · ${fb}</i>`}</div>
          <button class="pp-row auto${cur ? '' : ' on'}" data-a="pick" data-k="${k}" data-id=""><span><b>자동 선택</b><small>${k === 'hp' ? 'HP' : 'MP'} 포션 중 ${fb}</small></span></button>${rows}</div>`;
      };
      return `<p class="pp-tip">엘릭서처럼 좋은 포션을 칸에 등록하면 그 포션부터 씁니다. 다 떨어지면 자동 선택으로 넘어가요. (가방에서 포션을 눌러도 등록 가능)</p><div class="pp">${col('hp')}${col('mp')}</div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a="pick"]'); if (!b) return;
      BW.sys.inv.setPotSlot(b.dataset.k, b.dataset.id || null); ui.rerender(['potpick']);
    }
  });
  function quickUse(i) {
    const b = S().bag[i]; if (!b) return;
    const it = item(b.id);
    if (it.type === 'equip') { if (BW.sys.inv.equip(i)) { invSel = { bag: i }; ui.sfx('equip'); BW.bus.emit('toast', `${it.name} 장착!`, 'ok'); } }
    else if (it.type === 'use') BW.sys.inv.use(i);
    ui.rerender(['inven']);
  }

  // ================= 스탯 (왼쪽: 스탯 분배 · 가운데: 종합 전투력) =================
  // 전투력 = 고유 + 장비 + 버프 세 칸. 도넛 그래프로 비율을 보여 줘서
  // "장비를 바꾸면 이만큼 강해진다"가 한눈에 보이게 한다 (좋은 장비·기능 투자 유도)
  // 고유=하늘 · 장비=금 · 펫=분홍 · 버프=보라 (고정 순서) — 어두운 남색 배경에서 색약 구분 검사 통과(dataviz 검사기)
  const CP_COLORS = { base: '#2a9ee0', equip: '#c98a22', pet: '#e0609a', buff: '#8a7cf8' };
  const CP_NAMES = { base: '고유', equip: '장비 효과', pet: '펫', buff: '현 버프' };
  let statTab = 'combat';
  function donut(parts, total) {
    // r=58, 굵기 20, 조각 사이 2px 간격(배경색) — 숫자와 %는 옆 범례에 글자로 적는다(색만으로 구분하지 않기)
    const R = 58, C = 2 * Math.PI * R, sum = parts.reduce((x, p) => x + Math.max(0, p.v), 0) || 1;
    const live = parts.filter(p => p.v > 0);
    let off = 0;
    const segs = live.map(p => {
      const len = C * p.v / sum, gap = live.length > 1 ? 2 : 0;
      const el = `<circle class="dn-seg" cx="75" cy="75" r="${R}" fill="none" stroke="${CP_COLORS[p.k]}" stroke-width="20" stroke-dasharray="${Math.max(0.1, len - gap)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 75 75)"><title>${CP_NAMES[p.k]} ${U.fmt(p.v)} (${(100 * p.v / sum).toFixed(1)}%)</title></circle>`;
      off += len; return el;
    }).join('');
    return `<svg class="donut" viewBox="0 0 150 150"><circle cx="75" cy="75" r="${R}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="20"/>${segs}
      <text x="75" y="68" text-anchor="middle" class="dn-k">전투력</text><text x="75" y="90" text-anchor="middle" class="dn-v">${U.fmt(total)}</text></svg>`;
  }
  function fmtStat(def, v) {
    if (def.unit === '%') { const x = v * 100; return (Math.abs(x - Math.round(x)) < 0.05 ? Math.round(x) : x.toFixed(1)) + '%'; }
    if (def.unit === 'x%') return Math.round(v * 100) + '%';
    if (def.unit === '%p') return Math.round(v) + '%';
    if (def.unit === '단계') return v + '단계';
    return U.fmt(Math.round(v));
  }
  function statVal(def, d) {
    const v = d[def.id] || 0;
    return v;
  }
  ui.registerWindow('stat', {
    title: '스탯 · 종합 전투력', key: 'stat', cls: 'w-stat',
    render() {
      const st = S(), J = BW.data.jobs[st.job], eq = BW.sys.char.equipStats();
      const r = BW.data.balance.damageRandom;
      const pb = BW.sys.char.powerBreakdown(), d = pb.d2;
      const row = k => `<div class="sr${k === J.main ? ' main' : k === J.sub ? ' sub' : ''}">
        <span class="k">${k.toUpperCase()}${k === J.main ? ' ★' : k === J.sub ? ' ☆' : ''}</span>
        <b>${st.stats[k]}</b>${eq[k] ? `<small class="plus">+${eq[k]}</small>` : ''}
        <button data-a="add" data-k="${k}" ${st.statPts ? '' : 'disabled'}>+</button></div>`;
      const left = `<div class="stw">
        <div class="st-top"><b>${esc(st.name)}</b><span>${esc(BW.sys.char.jobTitle())} · Lv ${st.lv}</span></div>
        <div class="st-pts"><span>남은 포인트</span><b>${st.statPts}</b><button class="pri" data-a="auto" ${st.statPts ? '' : 'disabled'}>자동 분배</button></div>
        ${['str', 'dex', 'int', 'luk'].map(row).join('')}
        <div class="der">
          <div><span>공격력</span><b>${Math.round(d.atk * r[0])} ~ ${Math.round(d.atk * r[1])}</b></div>
          <div><span>방어력</span><b>${Math.round(d.def)}</b></div>
          <div><span>최대 HP</span><b>${d.maxHp}</b></div>
          <div><span>최대 MP</span><b>${d.maxMp}</b></div>
          <div><span>치명타</span><b>${(d.crit * 100).toFixed(1)}%</b></div>
          <div><span>이동속도</span><b>${Math.round(d.speed * 100)}%</b></div>
        </div>
        <p class="tip">★ 주스탯을 올리면 공격력이 크게 오릅니다. 자동 분배는 ★:☆ = 4:1</p>
      </div>`;
      // ---- 가운데: 종합 전투력 ----
      const parts = [{ k: 'base', v: pb.base }, { k: 'equip', v: pb.equip }, { k: 'pet', v: pb.pet }, { k: 'buff', v: pb.buff }];
      const sum = Math.max(1, pb.now);
      const legend = parts.map(p => `<div class="cl"><i style="background:${CP_COLORS[p.k]}"></i><span>${CP_NAMES[p.k]} 전투력</span><b>${U.fmt(p.v)}</b><em>${(100 * Math.max(0, p.v) / sum).toFixed(1)}%</em></div>`).join('');
      const defs = BW.data.statDefs.list.filter(x => x.cat === statTab);
      const cell = (def, v, total) => {
        if (Math.abs(v) < 1e-9) return '<td class="z">–</td>';
        const t = def.unit === 'range' ? `${v > 0 && !total ? '+' : ''}${U.fmt(Math.round(v))}` : (v > 0 && !total ? '+' : '') + fmtStat(def, v);
        return `<td>${t}</td>`;
      };
      const rows = defs.map(def => {
        const v0 = statVal(def, pb.d0), v1 = statVal(def, pb.d1), vp = statVal(def, pb.dp), v2 = statVal(def, pb.d2);
        let tot;
        if (def.unit === 'range') tot = `${U.fmt(Math.round(v2 * r[0]))} ~ ${U.fmt(Math.round(v2 * r[1]))}`;
        else tot = Math.abs(v2) < 1e-9 && def.unit !== 'x%' ? '–' : fmtStat(def, v2);
        const shown = def.unit === '%' ? v2 * 100 : def.unit === 'x%' ? v2 * 100 : v2;
        const capped = def.cap && shown >= def.cap - 0.01;
        const base = def.unit === 'x%' ? `<td>${fmtStat(def, v0)}</td>` : cell(def, v0, true);
        return `<tr><th>${esc(def.name)}${def.inCP ? '' : ' <small>·</small>'}</th>${base}${cell(def, v1 - v0)}${cell(def, vp - v1)}${cell(def, v2 - vp)}<td class="tot">${tot}${capped ? ' <small class="cap">(최대)</small>' : ''}</td></tr>`;
      }).join('');
      const tabs = Object.entries(BW.data.statDefs.tabs).map(([k, n]) => `<button data-a="stab" data-t="${k}" class="${statTab === k ? 'on' : ''}">${esc(n)}</button>`).join('');
      const center = `<div class="cpw">
        <div class="cp-head"><small>종합 전투력</small><b>${U.fmt(pb.now)}</b>${pb.buff > 0 ? `<span class="cp-buff">버프 중 ▲ +${U.fmt(pb.buff)}</span>` : ''}<em>상시 전투력 ${U.fmt(pb.sustained)} (고유 + 장비 + 펫)</em></div>
        <div class="cp-mid">${donut(parts, pb.now)}<div class="cp-leg">${legend}<p class="cp-tip">${pb.equip <= 0 ? '💡 장비를 끼면 <b>장비 효과 전투력</b>이 생깁니다' : pb.pet <= 0 ? '💡 에픽 이상 펫을 장착하면 <b>펫 전투력</b>이 생깁니다 (P)' : '💡 더 좋은 장비 · 펫 · 버프로 전투력을 올려 보세요'}</p></div></div>
        <div class="tabs">${tabs}</div>
        <div class="cp-tbl"><table><thead><tr><th>항목</th><th>고유</th><th>장비</th><th>펫</th><th>버프</th><th>합계</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="cp-foot">· 표시는 전투력에 넣지 않는 능력치 · 전투력 = 기준 보스(방어율 30%) 기대 데미지 × 10 + 생존 지표 × 0.5</p>
      </div>`;
      return `<div class="stw2">${left}${center}</div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      if (b.dataset.a === 'add') BW.sys.char.addStat(b.dataset.k, 1);
      if (b.dataset.a === 'auto') { BW.sys.char.autoStat(); BW.bus.emit('toast', '스탯 자동 분배 완료', 'ok'); }
      if (b.dataset.a === 'stab') { statTab = b.dataset.t; ui.rerender(['stat']); }
    }
  });

  // ================= 스킬 =================
  ui.registerWindow('skill', {
    title: '스킬', key: 'skill', cls: 'w-skill',
    render() {
      const st = S(), J = BW.data.jobs[st.job], color = J.color;
      const list = BW.sys.char.jobSkills();
      const row = s => {
        const lv = st.skills[s.id] || 0, basic = s.maxLv === 0;
        const locked = st.adv < s.tier || st.lv < s.unlockLv;
        const can = BW.sys.char.canLearn(s);
        // 3차 스킬(DIR-021)은 형태(form)로 이름표를 붙인다: 키다운 · 설치 · 하이퍼
        const FORM = { channel: '키다운', install: '설치', hyper: '하이퍼' };
        const type = basic ? '기본' : FORM[s.form] || (s.type === 'buff' ? '버프' : s.type === 'passive' ? '패시브' : '공격');
        const pct = () => `${Math.round(BW.sys.char.skillDamage(s) * 100)}%${s.hits > 1 ? ' ×' + s.hits : ''}`;
        const info = s.type === 'passive' ? '항상 적용' : s.type === 'buff' ? `MP ${s.mp} · ${s.duration}초 지속`
          : s.form === 'channel' ? `누르는 동안 ${s.tick}초마다 · 최대 ${s.maxSec}초 · 틱당 MP ${s.mpTick} · 쿨 ${s.cd}s · ${pct()}`
          : s.form === 'install' ? `MP ${s.mp} · ${s.dur}초 설치 · ${s.every}초마다 · 쿨 ${s.cd}s · ${pct()}`
          : `MP ${s.mp || 0} · 쿨 ${s.cd}s · ${pct()}`;
        const lock = st.adv < s.tier ? `${s.tier}차 전직 후` : st.lv < s.unlockLv ? `Lv ${s.unlockLv}부터` : '';
        // 키 배치 (DIR-017): 공격·버프 스킬은 6칸 중 원하는 칸(키)에 놓는다 · 기본 공격(Z)은 고정
        const cur = BW.sys.char.slotOf(s.id);
        const slotSel = s.slot === 'attack' ? `<kbd>${esc(BW.sys.input.keyName('attack'))}</kbd>` : (s.type === 'passive' || s.type === 'move') ? ''
          : `<select class="sk-slot" data-a="slot" data-id="${s.id}" title="이 스킬을 쓸 키">${['<option value="">키 없음</option>'].concat(SLOTS().map((k, i) => `<option value="${k}"${cur === k ? ' selected' : ''}>칸${i + 1} · ${esc(BW.sys.input.keyName(k) || '—')}</option>`)).join('')}</select>`;
        return `<div class="skr${locked ? ' locked' : ''}${lv ? ' has' : ''}">
          <div class="ico2" style="--c:${color}">${ui.skillIcon(s.id, s.name.slice(0, 2))}</div>
          <div class="sk-i"><div><b>${esc(s.name)}</b><span class="tag t-${s.type}${s.form ? ' f-' + s.form : ''}">${type}</span>${slotSel}</div>
            <p>${esc(s.desc)}</p><small>${basic ? '처음부터 사용 가능' : `Lv ${lv} / ${s.maxLv}`} · ${info}${lock ? ` · <em>${lock}</em>` : ''}</small></div>
          ${basic ? '' : `<div class="sk-btns"><button data-a="learn" data-id="${s.id}" ${can ? '' : 'disabled'}>+</button><button class="x10" data-a="learn" data-n="10" data-id="${s.id}" ${can ? '' : 'disabled'} title="한 번에 10레벨 (남은 포인트·상한까지)">+10</button></div>`}</div>`;
      };
      const adv = J.adv.find(a => a.tier === 1);
      // 2차 이상은 전직 단계(jobs.adv)를 돌면서 스킬이 있는 단계마다 칸을 만든다
      // (예전엔 2차까지만 적어 둬서 3차 스킬이 스킬창에 안 보였다 — 4차가 생겨도 자동으로 붙는다)
      const NOTE = { 2: '시련 보스 + 전용 퀘스트', 3: '세라핀 시련 + 3차 전용 시험' };
      const upper = J.adv.filter(a => a.tier >= 2).map(a => {
        const ts = list.filter(s => s.tier === a.tier); if (!ts.length) return '';
        return `<h4 class="t${a.tier}">${a.tier}차 전직 · ${esc(a.name)} <small>(Lv ${a.lv}${NOTE[a.tier] ? ' · ' + NOTE[a.tier] : ''})</small></h4>${ts.map(row).join('')}`;
      }).join('');
      // 스킬 키 배치판: 칸 6개 — 칸의 키를 눌러 바꾸고, 아래 스킬마다 '어느 칸'에 둘지 고른다
      const board = SLOTS().map((k, i) => {
        const s = BW.sys.char.skillBySlot(k), kn = BW.sys.input.keyName(k);
        return `<div class="kb-slot${rebindSlot === k ? ' wait' : ''}"><button data-a="rebind" data-k="${k}" title="눌러서 이 칸의 키 바꾸기">${rebindSlot === k ? '키 입력…' : esc(kn || '—')}</button>
          <div class="ico2 sm" style="--c:${color}">${s ? ui.skillIcon(s.id, s.name.slice(0, 2)) : ''}</div><small>${s ? esc(s.name) : `칸 ${i + 1} 비어 있음`}</small></div>`;
      }).join('');
      return `<div class="skw">
        <div class="st-pts"><span>남은 스킬 포인트</span><b>${st.sp}</b><small>레벨업마다 +${st.adv >= 1 ? BW.data.balance.spPerLevelAdvanced : BW.data.balance.spPerLevel}</small></div>
        <div class="kb-board"><div class="kb-h"><b>스킬 키 배치</b><small>키 칸을 눌러 키 변경 (PC) · 스킬 옆 칸 선택으로 배치 (휴대폰 버튼도 같은 칸)</small><button data-a="slotReset">기본 배치</button></div><div class="kb-row">${board}</div></div>
        <h4>초보자 · ${esc(J.name)}</h4>${list.filter(s => s.tier === 0).map(row).join('')}
        <h4>1차 전직 · ${esc(adv.name)} <small>(Lv ${adv.lv})</small></h4>${list.filter(s => s.tier === 1).map(row).join('')}
        ${upper}
      </div>`;
    },
    onChange(e) {
      const sel = e.target.closest('[data-a="slot"]'); if (!sel) return;
      BW.sys.char.assignSlot(sel.dataset.id, sel.value || null);
      ui.sfx('ui'); ui.rerender(['skill']);
    },
    onClick(e) {
      const r = e.target.closest('[data-a="rebind"],[data-a="slotReset"]');
      if (r) {
        if (r.dataset.a === 'slotReset') { BW.sys.char.resetSlots(); ui.sfx('ui'); ui.rerender(['skill']); return; }
        startRebind(r.dataset.k); return;
      }
      const b = e.target.closest('[data-a="learn"]'); if (!b || b.disabled) return;
      const s = BW.sys.char.skillById(b.dataset.id);
      // +10: 스킬 상한이 커져서(T44) 한 번에 여러 레벨 — 남은 포인트나 상한에 닿으면 멈춤
      let n = 0; const want = +b.dataset.n || 1;
      while (n < want && BW.sys.char.learn(b.dataset.id)) n++;
      if (n) BW.bus.emit('toast', `${s.name} Lv ${S().skills[s.id]}${n > 1 ? ` (+${n})` : ''}`, 'ok');
    }
  });

  // ---- 스킬 칸 키 바꾸기 (PC): 칸을 누른 뒤 원하는 키 한 번 → 그 키를 쓰던 다른 동작과 자리를 바꾼다 ----
  const SLOTS = () => BW.data.balance.skillSlots || ['skill1', 'skill2', 'skill3'];
  let rebindSlot = null;
  function startRebind(slot) {
    rebindSlot = slot; ui.rerender(['skill']);
    const fn = e => {
      e.preventDefault(); e.stopImmediatePropagation();
      window.removeEventListener('keydown', fn, true);
      const kb = S().keybinds, k = rebindSlot; rebindSlot = null;
      if (e.code !== 'Escape' && k) {
        const old = kb[k] || '';
        Object.keys(kb).forEach(o => { if (o !== k && kb[o] === e.code) kb[o] = old; });   // 키 자리 바꾸기
        kb[k] = e.code;
        BW.sys.save.persist(); BW.bus.emit('stats');
        BW.bus.emit('toast', `칸 ${SLOTS().indexOf(k) + 1} = ${BW.sys.input.keyName(k)} 키`, 'ok');
      }
      ui.rerender(['skill']);
    };
    window.addEventListener('keydown', fn, true);   // 캡처 단계: 게임 조작보다 먼저 가로챈다
  }

  // ================= 퀘스트 =================
  function rewardText(r) {
    const out = [];
    if (r.exp) out.push(`EXP ${r.exp}`);
    if (r.steel) out.push(`${U.fmt(r.steel)} ${CUR().name}`);
    (r.items || []).forEach(x => { const id = x.group ? BW.data.items.groups[x.group].items[S().job] : x.id; out.push(item(id).name + ((x.n || 1) > 1 ? ' ×' + x.n : '')); });
    return out.join(', ') || '-';
  }
  ui.registerWindow('quest', {
    title: '퀘스트', key: 'quest', cls: 'w-quest',
    render() {
      const st = S(), Q = BW.data.quests, q = BW.sys.quest.current();
      const cur = q ? `<div class="qcur"><small>진행 중 · ${q.id}</small><b>${esc(q.title)}</b><p>${esc(q.desc)}</p>
        ${BW.sys.quest.progressText(q) ? `<div class="qprog">${BW.sys.quest.progressText(q)}</div>` : ''}<div class="qrw">보상: ${esc(rewardText(q.reward || {}))}</div></div>`
        : `<div class="qcur done"><b>모든 퀘스트 완료!</b><p>실험 빌드의 끝까지 왔습니다. 다음 업데이트를 기다려 주세요.</p></div>`;
      const list = Q.map((x, i) => {
        x = BW.sys.quest.resolve(x);              // 직업별 전용 퀘스트는 내 직업 제목으로
        const cls = i < st.quest.idx ? 'done' : i === st.quest.idx ? 'now' : i <= st.quest.idx + 2 ? 'next' : 'hide';
        return `<li class="${cls}"><span>${cls === 'done' ? '✔' : cls === 'now' ? '▶' : '·'}</span>${x.id} ${cls === 'hide' ? '???' : esc(x.title)}</li>`;
      }).join('');
      return `<div class="qw">${cur}<ol class="qlist">${list}</ol><div class="qsum">완료 ${Math.min(st.quest.idx, Q.length)} / ${Q.length}</div></div>`;
    }
  });

  // ================= 상점 =================
  let shopTab = 'buy';
  function shopItems() {
    const st = S();
    return BW.data.shop.list.map(s => ({ ...s, id: s.item.replace('{job}', st.job) }));
  }
  ui.registerWindow('shop', {
    title: () => `상점 · ${BW.data.shop.npc}`, cls: 'w-shop',
    render() {
      const st = S(), seen = st.flags.shopSeenLv || 0;
      const tabs = `<div class="tabs"><button data-a="tab" data-t="buy" class="${shopTab === 'buy' ? 'on' : ''}">구매</button><button data-a="tab" data-t="sell" class="${shopTab === 'sell' ? 'on' : ''}">판매</button></div>`;
      let body = '';
      if (shopTab === 'buy') {
        const all = shopItems();
        const open = all.filter(s => s.unlockLv <= st.lv);
        const soon = all.filter(s => s.unlockLv > st.lv).slice(0, 3);
        body = open.map(s => {
          const it = item(s.id), lines = itemLines(it).join(' · ');
          const isNew = s.unlockLv > seen && s.unlockLv > 1;
          const btn = it.type === 'use' ? `<button data-a="buy" data-id="${s.id}" data-n="1">1개</button><button data-a="buy" data-id="${s.id}" data-n="10">10개</button>` : `<button data-a="buy" data-id="${s.id}" data-n="1">구매</button>`;
          return `<div class="shr">${ui.icon(s.id)}<div class="sh-i"><b>${esc(it.name)}${isNew ? '<i class="new">NEW</i>' : ''}</b>${reqLine(it)}<small>${esc(lines)}</small></div><div class="sh-p"><span class="cur">◆</span>${U.fmt(it.price)}</div><div class="sh-b">${btn}</div></div>`;
        }).join('') + soon.map(s => `<div class="shr soon">${ui.icon(s.id)}<div class="sh-i"><b>${esc(item(s.id).name)}</b><small>Lv ${s.unlockLv}이 되면 입고</small></div></div>`).join('');
      } else {
        const rows = st.bag.map((b, i) => b && { b, i, it: item(b.id) }).filter(Boolean);
        body = `<div class="sell-all"><small>장비 · 포션은 하나씩 판매 (몬스터 드롭 아이템 · 다른 직업 장비는 위 버튼으로 한 번에)</small></div>` +
          (rows.length ? rows.map(({ b, i, it }) => `<div class="shr">${ui.icon(b.id)}<div class="sh-i"><b>${esc(it.name)}${b.n > 1 ? ' ×' + b.n : ''}</b><small>${TYPE_NAME[it.type]}</small></div><div class="sh-p"><span class="cur">◆</span>${U.fmt(BW.sys.inv.sellPrice(b.id) * b.n)}</div><div class="sh-b"><button data-a="sell" data-i="${i}">판매</button></div></div>`).join('') : '<div class="empty">팔 물건이 없어요</div>');
      }
      // 보유 스틸 카드 (DIR-020: 스탯창 '남은 포인트' 카드처럼 맨 위에 크게) + 일괄 판매
      const pd = BW.sys.inv.sellPreview('etc'), po = BW.sys.inv.sellPreview('other');
      const top = `<div class="sh-top"><span>보유 ${CUR().name}</span><b><span class="cur">◆</span>${U.fmt(st.steel)}</b></div>
        <div class="sh-bulk"><button class="pri" data-a="sellall" ${pd.n ? '' : 'disabled'}>몬스터 드롭 아이템 일괄 판매<small>${pd.n ? `${U.fmt(pd.n)}개 · +${U.fmt(pd.steel)}` : '팔 것 없음'}</small></button>
          <button data-a="sellother" ${po.n ? '' : 'disabled'}>다른 직업 장비 일괄 판매<small>${po.n ? `${U.fmt(po.n)}개 · +${U.fmt(po.steel)}` : '팔 것 없음'}</small></button></div>`;
      return `<div class="shw">${top}${tabs}<div class="sh-list">${body}</div></div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'tab') { shopTab = b.dataset.t; ui.rerender(['shop']); }
      if (a === 'buy') BW.sys.inv.buy(b.dataset.id, +b.dataset.n);
      if (a === 'sell') { const it = item(S().bag[+b.dataset.i].id); const g = BW.sys.inv.sell(+b.dataset.i); BW.bus.emit('toast', `${it.name} 판매 +${U.fmt(g)} ${CUR().name}`, 'ok'); }
      if (a === 'sellall') { const g = BW.sys.inv.sellAllEtc(); if (g) ui.sfx('coin'); BW.bus.emit('toast', g ? `몬스터 드롭 아이템 일괄 판매 +${U.fmt(g)} ${CUR().name}` : '팔 몬스터 드롭 아이템이 없어요', g ? 'ok' : 'info'); }
      if (a === 'sellother') { const g = BW.sys.inv.sellAllOther(); if (g) ui.sfx('coin'); BW.bus.emit('toast', g ? `다른 직업 장비 일괄 판매 +${U.fmt(g)} ${CUR().name}` : '팔 장비가 없어요', g ? 'ok' : 'info'); }
    },
    onOpen() { shopTab = 'buy'; },
    onClose() { const st = S(); if (st) st.flags.shopSeenLv = st.lv; }
  });

  // ================= NPC 대화 =================
  function fill(text) {
    const st = S(), J = BW.data.jobs[st.job], a = BW.sys.char.nextAdv();
    return text.replace(/\{name\}/g, st.name).replace(/\{job\}/g, J.name).replace(/\{lv\}/g, st.lv)
      .replace(/\{adv\}/g, a ? a.name : BW.sys.char.jobTitle()).replace(/\{need\}/g, a ? a.lv : '-');
  }
  ui.registerWindow('npc', {
    title: a => a.def.name, cls: 'w-npc',
    render(a) {
      // 주 버튼(pri)에 Tab 표시 → Tab 키로 대화 진행 (DIR-006)
      const tk = esc(BW.sys.input.keyName('talk'));
      const btns = (a.buttons || []).map(([act, label, pri]) => `<button data-a="${act}" class="${pri ? 'pri' : ''}">${esc(label)}${pri ? ` <kbd class="tabk">${tk}</kbd>` : ''}</button>`).join('');
      return `<div class="dlg"><div class="portrait" style="--c:${a.def.color}"></div><div class="dlg-t">${esc(a.text).replace(/\n/g, '<br>')}<div class="dlg-k">${tk} 키 = 대화 진행</div></div><div class="dlg-b">${btns}</div></div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'close') ui.close('npc');
      if (a === 'openshop') { ui.close('npc'); ui.open('shop'); }
      if (a === 'openpet') { ui.close('npc'); ui.open('petshop'); }
      if (a === 'openraid') { ui.close('npc'); ui.open('raid'); }
      if (a === 'letter') { ui.close('npc'); const na = BW.sys.char.nextAdv(); const q = na && BW.sys.quest.resolve(BW.data.quests.find(x => x.id === na.reqQuest)); if (q && ui.letter) ui.letter.open(q, true); }
      if (a === 'advance') {
        if (BW.sys.char.advance()) {
          const D = BW.data.dialogs.advance;
          ui.open('npc', { def: npcDef('advance'), text: fill(D.after), buttons: [['close', '확인', true]] });
        }
      }
    }
  });
  // Tab 키: 열린 NPC 대화창의 주 버튼(없으면 첫 버튼)을 누른 것과 같다
  ui.npcNext = () => {
    const el = document.querySelector('.w-npc .dlg-b'); if (!el) return;
    const b = el.querySelector('button.pri') || el.querySelector('button');
    if (b) { ui.sfx('ui'); b.click(); }
  };
  function npcDef(role) { return BW.data.maps.village.npcs.find(n => n.role === role); }
  ui.npc = {
    open(def) {
      const D = BW.data.dialogs, st = S();
      if (def.role === 'tutor') {
        const q = BW.sys.quest.current();
        const text = q ? (D.tutor[q.id] || D.tutor.default) : D.tutor.done;
        ui.open('npc', { def, text: fill(text), buttons: [['close', '알겠습니다', true]] });
        BW.sys.quest.notify('talk', { npc: def.id });
      } else if (def.role === 'shop') {
        ui.open('npc', { def, text: D.shop.hello + '\n' + D.shop.newItems, buttons: [['openshop', '상점 열기', true], ['close', '닫기']] });
      } else if (def.role === 'pet') {
        ui.open('npc', { def, text: D.pet ? fill(D.pet.hello) : '펫 조련사 루루예요!', buttons: [['openpet', '펫 소환 · 합성', true], ['close', '닫기']] });
      } else if (def.role === 'raid') {
        ui.open('npc', { def, text: D.raid ? fill(st.lv >= 30 ? D.raid.hello : D.raid.low) : '원정대장 바르크다.', buttons: st.lv >= 30 ? [['openraid', '보스 원정', true], ['close', '닫기']] : [['openraid', '보스 정보 보기', true], ['close', '닫기']] });
      } else if (def.role === 'advance') {
        let text, buttons = [['close', '확인', true]];
        const q = BW.sys.quest.current(), blk = BW.sys.char.advBlock(), na = BW.sys.char.nextAdv();
        const DA = Object.assign({}, D.advance, (na && D.advance['t' + na.tier]) || {});   // DIR-021: 3차 전직은 대사 묶음 t3로 덮어쓴다
        if (q && q.type === 'talk' && q.npc === def.id) text = DA.call || DA.maxed;          // 전직의 부름
        else if (blk === '') { text = na && na.reqQuest ? (DA.readyTrial || DA.ready) : DA.ready; buttons = [['advance', '전직한다!', true], ['close', '나중에']]; }
        else if (blk === 'quest') {
          // DIR-019: 시련을 깼으면 '무엇을 · 얼마나' 남았는지 그대로 알려 주고, 서신을 다시 읽을 수 있게
          const QL = BW.data.quests, ri = na ? QL.findIndex(x => x.id === na.reqQuest) : -1;
          const tq = QL.slice(0, ri < 0 ? QL.length : ri).reverse().find(x => x.type === 'trial'), passed = tq && st.flags[tq.flag || 'trial2'];   // 이번 전직 바로 앞의 시련
          const jq = na && BW.sys.quest.resolve(BW.data.quests.find(x => x.id === na.reqQuest));
          if (passed && jq) {
            const cur = BW.sys.quest.current(), onIt = cur && cur.id === jq.id;
            text = (DA.needQuest || '').replace(/\{qtitle\}/g, jq.title).replace(/\{qdesc\}/g, jq.desc)
              .replace(/\{qprog\}/g, onIt ? (BW.sys.quest.progressText(cur) || '진행 중') : '서신을 열면 시작');
            buttons = [['close', '확인', true]].concat(jq.letter ? [['letter', '✉ 서신 다시 읽기']] : []);
          } else text = DA.needTrialLv || DA.needTrial;
        }
        else if (blk === 'lv') text = st.adv >= 1 ? (DA.needLv3 || DA.maxed) : DA.notYet;
        else text = DA.maxed;
        ui.open('npc', { def, text: fill(text), buttons });
        BW.sys.quest.notify('talk', { npc: def.id });
      }
    }
  };

  // ================= 월드 지도 (M) → ui/worldmap.js 로 옮김 (DIR-006 리뉴얼) =================

  // ================= 특전 수령 (우상단) =================
  const perkMsg = {};
  ui.registerWindow('perk', {
    title: '🎁 특전 수령', cls: 'w-perk',
    render() {
      const list = BW.data.perks.list;
      return `<div class="pk"><p class="tip">운영자·카페 이벤트 특전입니다. 비밀번호를 입력하고 수령하세요. (캐릭터마다 1회)</p>
        ${list.map(p => {
          const done = BW.sys.perks.claimed(p.id), r = p.reward || {};
          const icons = (r.items || []).map(id => `<span class="pk-it" title="${esc(item(id).name)}">${ui.icon(id)}</span>`).join('') + (r.sp ? `<span class="pk-sp">SP +${U.fmt(r.sp)}</span>` : '');
          const m = perkMsg[p.id];
          return `<div class="pk-card${done ? ' done' : ''}"><div class="pk-h"><b>${esc(p.name)}</b>${done ? '<em>수령 완료</em>' : ''}</div><p>${esc(p.desc)}</p><div class="pk-r">${icons}</div>
            ${done ? '' : `<div class="pk-in"><input data-pk="${p.id}" type="text" autocomplete="off" placeholder="비밀번호"><button class="pri" data-a="claim" data-id="${p.id}">수령</button></div>`}
            ${m ? `<div class="pk-msg ${m.ok ? 'ok' : 'bad'}">${esc(m.msg)}</div>` : ''}</div>`;
        }).join('')}</div>`;
    },
    onClick(e, el) {
      const b = e.target.closest('[data-a="claim"]'); if (!b) return;
      doClaim(b.dataset.id, el);
    },
    onOpen(el) {
      if (el.dataset.kb) return; el.dataset.kb = '1';
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.pk) { e.preventDefault(); doClaim(e.target.dataset.pk, el); } });
    }
  });
  function doClaim(id, el) {
    const inp = el.querySelector(`input[data-pk="${id}"]`);
    const res = BW.sys.perks.claim(id, inp ? inp.value : '');
    perkMsg[id] = res;
    if (res.ok) { ui.sfx('rare'); setTimeout(() => ui.sfx('v_congrats'), 200); ui.banner('특전 수령!', res.msg, 'level', id === 'admin_set' ? ['가방(I)에서 장비 8종을 장착하세요 — 세트 효과 2/4/6/8'] : ['스킬창(K)에서 스킬 포인트를 쓰세요']); }
    else { ui.sfx('error'); BW.bus.emit('toast', res.msg, 'warn'); }
    ui.rerender(['perk']);
  }

  // ================= 저장 코드 (PC ↔ 휴대폰 옮기기) =================
  let codeMsg = '';
  ui.registerWindow('savecode', {
    title: '저장 코드 · 기기 간 이동', cls: 'w-code',
    render() {
      return `<div class="scw"><p class="tip">💾 저장은 10초마다 <b>자동</b>으로 이 기기에 됩니다. 저장 코드는 <b>다른 기기로 옮길 때만</b> 만들면 되고, 보관할 필요가 없습니다. (코드 = 만든 순간의 캐릭터 3슬롯 전체 사진)</p>
        <p class="tip">① 이 기기에서 <b>코드 만들기</b> → 복사 → 카톡 '나에게 보내기' 등으로 전달<br>② 다른 기기에서 붙여 넣고 <b>불러오기</b> → 캐릭터 3슬롯 전체가 옮겨집니다 (기존 저장은 자동 백업)</p>
        <div class="sc-row"><button class="pri" data-a="mk">코드 만들기 · 복사</button><button data-a="load">붙여 넣은 코드 불러오기</button></div>
        <textarea id="sc-txt" spellcheck="false" placeholder="여기에 저장 코드가 표시되거나, 받은 코드를 붙여 넣으세요"></textarea>
        <div class="sc-msg">${esc(codeMsg)}</div></div>`;
    },
    onClick(e, el) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const ta = el.querySelector('#sc-txt');
      if (b.dataset.a === 'mk') {
        ta.value = BW.sys.save.exportCode(); ta.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch (er) { /* 무시 */ }
        if (navigator.clipboard) navigator.clipboard.writeText(ta.value).catch(() => {});
        el.querySelector('.sc-msg').textContent = `코드 생성 완료 (${U.fmt(ta.value.length)}자)${ok ? ' · 복사됨' : ' · 길게 눌러 복사하세요'}`;
      }
      if (b.dataset.a === 'load') {
        const info = BW.sys.save.inspectCode(ta.value);
        if (info.err) { codeMsg = info.err; ui.sfx('error'); ui.rerender(['savecode']); return; }
        if (!ui.confirmImport(info)) return;
        const err = BW.sys.save.importCode(ta.value);
        if (err) { codeMsg = err; ui.sfx('error'); ui.rerender(['savecode']); return; }
        codeMsg = '';
        BW.state = null; BW.slot = -1;      // 지금 캐릭터를 저장하지 않고 선택 화면으로 (불러온 데이터 보호)
        ui.closeAll(); BW.game.scene.stop('World'); BW.game.scene.start('Title');
        BW.bus.emit('toast', '저장 코드를 불러왔습니다', 'ok');
      }
    },
    onOpen() { codeMsg = ''; }
  });

  // 불러오기 확인창: 코드가 이 기기 저장보다 오래됐으면 경고 (진행이 되돌아가는 사고 방지)
  ui.confirmImport = info => {
    const t = x => x ? new Date(x).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '없음';
    return confirm(`저장 코드: ${t(info.codeT)} 저장본\n캐릭터: ${info.chars.join(', ') || '없음'}\n이 기기 저장: ${t(info.localT)}\n\n` +
      (info.older ? '⚠ 코드가 이 기기 저장보다 오래되었습니다. 불러오면 이 기기 진행이 코드 시점으로 돌아갑니다.\n\n' : '') + '불러올까요? (이 기기 저장은 자동 백업됩니다)');
  };

  // ================= 메뉴 (Esc) =================
  ui.registerWindow('menu', {
    title: '메뉴', cls: 'w-menu',
    render() {
      const st = S(), m = Math.floor((st.record.playSec || 0) / 60);
      const touchOn = ui.touch && ui.touch.enabled();
      return `<div class="mnu">
        <button class="pri" data-a="close">계속하기</button>
        <button data-a="touch">터치 버튼: ${touchOn ? '켜짐' : '꺼짐'}</button>
        <button data-a="sound">소리: ${BW.sys.audio.pref.mute ? '꺼짐 🔇' : '켜짐 🔊'}</button>
        <div class="vol"><span>BGM</span><button data-a="bgm-">−</button><b>${Math.round(BW.sys.audio.pref.bgm * 100)}%</b><button data-a="bgm+">+</button><span>효과음</span><button data-a="sfx-">−</button><b>${Math.round(BW.sys.audio.pref.sfx * 100)}%</b><button data-a="sfx+">+</button></div>
        <div class="vol"><span>퀘스트창 투명도</span><button data-a="qa-">−</button><b>${Math.round((st.settings.questAlpha != null ? st.settings.questAlpha : 0.92) * 100)}%</b><button data-a="qa+">+</button><span>퀘스트창</span><button data-a="qmini">${st.settings.questMini ? '얇게' : '펼침'}</button></div>
        <div class="vol dsk"><span>데미지 스킨</span>${Object.entries(BW.data.dmgskins.list).map(([k, v]) => `<button data-a="dskin" data-k="${k}" class="${(BW.dmgFont ? BW.dmgFont.curSkin() : 'basic') === k ? 'pri' : ''}" title="${esc(v.desc)}">${esc(v.name)}${(() => { const p = BW.dmgFont ? BW.dmgFont.preview(k) : []; return p.length ? ` <i class="dsk-pv">${p.map(src => `<img src="${src}" alt="">`).join('')}</i>` : ''; })()}</button>`).join('')}</div>
        <div class="vol"><span>데미지 크기</span><button data-a="dsz-">−</button><b>${Math.round((BW.dmgFont ? BW.dmgFont.size() : 1) * 100)}%</b><button data-a="dsz+">+</button><small class="dim">80 ~ 120%</small></div>
        ${touchOn ? `<div class="vol"><span>조작 버튼 투명도</span>${BW.data.balance.mobile.touchAlpha.map(([nm, v]) => `<button data-a="talpha" data-v="${v}" class="${Math.abs(ui.touch.alpha() - v) < 0.01 ? 'pri' : ''}">${nm}</button>`).join('')}</div>` : ''}
        <button data-a="cloud">☁ 계정 로그인 (PC · 휴대폰 같은 진행)</button>
        <button data-a="code">저장 코드 (PC ↔ 휴대폰)</button>
        <button data-a="save">지금 저장</button>
        <button data-a="select">캐릭터 선택으로</button>
        <div class="mnu-i">플레이 ${m}분 · 처치 ${U.fmt(st.record.kills || 0)}마리 · 빌드 ${BW.VERSION}</div>
      </div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'close') ui.close('menu');
      if (a === 'touch') { ui.touch.toggle(); ui.rerender(['menu']); }
      if (a === 'sound') { BW.sys.audio.toggleMute(); ui.rerender(['menu']); }
      if (/^(bgm|sfx)[+-]$/.test(a)) { const k = a.slice(0, 3); BW.sys.audio.setVol(k, Math.round((BW.sys.audio.pref[k] + (a.endsWith('+') ? 0.1 : -0.1)) * 10) / 10); ui.sfx('ui'); ui.rerender(['menu']); }
      if (a === 'qa-' || a === 'qa+') { const st = S(), v = st.settings.questAlpha != null ? st.settings.questAlpha : 0.92; st.settings.questAlpha = Math.max(0.2, Math.min(1, Math.round((v + (a === 'qa+' ? 0.1 : -0.1)) * 10) / 10)); ui.applyQuestStyle && ui.applyQuestStyle(); BW.sys.save.persist(); ui.rerender(['menu']); }
      if (a === 'qmini') { ui.hudFold && ui.hudFold('qfold'); ui.rerender(['menu']); }
      if (a === 'dskin') { S().settings.dmgSkin = b.dataset.k; BW.sys.save.persist(); ui.sfx('ui'); ui.rerender(['menu']); if (BW.world && BW.world.player) BW.world.dmgText(BW.world.player.x + 60, BW.world.player.y - 70, 12345, true); }
      if (a === 'code') { ui.close('menu'); ui.open('savecode'); }
      if (a === 'dsz-' || a === 'dsz+') {
        const Z = BW.data.dmgskins.size, v = BW.dmgFont ? BW.dmgFont.size() : 1;
        S().settings.dmgScale = U.clamp(Math.round((v + (a === 'dsz+' ? Z.step : -Z.step)) * 10) / 10, Z.min, Z.max);
        BW.sys.save.persist(); ui.sfx('ui'); ui.rerender(['menu']);
        if (BW.world && BW.world.player) BW.world.dmgText(BW.world.player.x + 60, BW.world.player.y - 70, 12345, true);
      }
      if (a === 'talpha') { ui.touch.setAlpha(+b.dataset.v); ui.sfx('ui'); ui.rerender(['menu']); }
      if (a === 'cloud') { ui.close('menu'); ui.open('cloud'); }
      if (a === 'save') { if (BW.world) S().x = Math.round(BW.world.player.x); BW.sys.save.persist(); BW.bus.emit('toast', '저장했습니다', 'ok'); }
      if (a === 'select') ui.backToSelect();
    }
  });

  ui.backToSelect = () => {
    if (BW.world) { S().x = Math.round(BW.world.player.x); }
    BW.sys.save.persist();
    ui.closeAll();
    ui.death.hide();
    BW.game.scene.stop('World');
    BW.state = null; BW.slot = -1;
    BW.game.scene.start('Title');
  };

  // ================= 사망 =================
  ui.death = {
    show() {
      const el = document.getElementById('overlay');
      el.className = 'death';
      el.innerHTML = `<div class="box"><b>쓰러졌습니다</b><p>경험치는 잃지 않습니다. 마을에서 HP 50%로 부활합니다.</p><button class="pri" data-a="revive">마을에서 부활</button></div>`;
      el.querySelector('[data-a="revive"]').onclick = () => { ui.death.hide(); BW.world && BW.world.revive(); };
    },
    hide() { const el = document.getElementById('overlay'); el.className = 'hidden'; el.innerHTML = ''; }
  };
})();
