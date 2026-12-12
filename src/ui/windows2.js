// =============================================================
// windows2.js — DIR-005 창: 펫(P) · 펫 조련사(소환·합성·확률 공개) · 보스 원정 · 해방 안내 · 특전(오늘의 특전 포함)
// 확률·가격은 전부 data/pets.js · data/bosses.js · data/balance.js 값을 그대로 보여 준다
// (한국 확률형 아이템 표시 의무: 등급별 · 펫별 확률과 천장 규칙을 게임 안에서 공개)
// =============================================================
(function () {
  const U = BW.util, esc = U.esc, ui = BW.ui;
  const S = () => BW.state;
  const P = () => BW.data.pets;
  const PS = () => BW.sys.pets;
  const pct = v => (v >= 1 ? v.toFixed(v % 1 ? 1 : 0) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3)).replace(/\.?0+$/, '') + '%';
  const imgCache = {};
  function petImg(pid, cls) {
    const k = 'pet_' + pid;
    if (imgCache[k] === undefined) { try { imgCache[k] = BW.game && BW.game.textures.exists(k) ? BW.game.textures.getBase64(k) : ''; } catch (e) { imgCache[k] = ''; } }
    return imgCache[k] ? `<img class="${cls || 'pimg'}" src="${imgCache[k]}" alt="">` : `<span class="${cls || 'pimg'} ph">🐾</span>`;
  }
  ui.petImg = petImg;
  const gradeTag = g => { const d = P().grades[g]; return `<em class="pg" style="--g:${d.color}">${esc(d.name)}</em>`; };
  // 합성표 — 등급별로 한 줄씩 세로 배치 (재료 → 결과 · 성공률 막대 · 비용). sel = 지금 고른 재료 등급(강조)
  function fuseTable(sel, compact) {
    const F = P().fuse, G = P().grades, cur = esc(BW.data.items.currency.name);
    return `<table class="gx-t fu-t"><thead><tr><th class="l">재료 (×${F.need})</th><th class="l">결과</th><th>성공률</th><th>비용${compact ? ` <small>(${cur})</small>` : ''}</th></tr></thead><tbody>${Object.entries(F.steps).map(([g, s]) =>
      `<tr class="${sel === g ? 'on' : ''}"><td class="l"><b style="color:${G[g].color}">${esc(G[g].name)}</b></td><td class="l">→ <b style="color:${G[s.to].color}">${esc(G[s.to].name)}</b></td><td class="num">${compact ? '' : `<span class="rb"><i style="width:${s.rate}%;background:${G[s.to].color}"></i></span>`}${s.rate}%</td><td class="num">${U.fmt(s.cost)}${compact ? '' : ' ' + cur}</td></tr>`).join('')}</tbody></table>`;
  }
  // 게임 밖 결제(계좌) 안내 허용 여부 — 광고 포털 빌드에서는 숨김 (data/platform.js)
  const extPay = () => { const PF = BW.data.platform; return !PF || (PF.portals[PF.target] || {}).externalPay !== false; };
  const statsTxt = st => Object.keys(st || {}).length ? Object.entries(st).map(([k, v]) => ui.statLine(k, v)).join(' · ') : '능력치 없음 (줍기 전용)';

  // ================= 펫 (P) =================
  // 탭 2개: 보유 펫 / 펫 도감(15종 전체). 아직 얻지 못한 펫은 실루엣(색 없이 외형만)으로, 능력치는 '펫을 얻으면 공개됩니다'
  let petSel = null, petTab = 'own', dexSel = null;
  const LOCK_TXT = '펫을 얻으면 공개됩니다';
  function petDetail(d, opt) {
    const st = S(), g = P().grades[d.grade], o = opt.own, open = opt.known;
    const lock = v => open ? v : `<i class="pt-lock">🔒 ${LOCK_TXT}</i>`;
    return `<div class="pt-det${open ? '' : ' unk'}" style="--g:${open ? g.color : '#5b6b80'}">
      <div class="pt-big">${petImg(d.id, 'pimg big' + (open ? '' : ' sil'))}</div>
      <div class="pt-nm"><b>${open ? esc(d.name) : '???'}</b> ${gradeTag(d.grade)}${open && d.style ? ` <small class="pt-style">${esc(d.style)}</small>` : ''}${o && o.perk ? ' <small class="pt-perk">개발자 특전</small>' : ''}</div>
      <p class="pt-desc">${open ? esc(d.desc) : `아직 만나지 못한 ${esc(P().grades[d.grade].name)} 펫입니다. 펫 조련사 루루에게서 소환하거나 합성으로 얻을 수 있어요.`}</p>
      <div class="pt-st"><div><span>능력치</span><b>${lock(esc(statsTxt(d.stats)))}</b></div>
        <div><span>줍기 범위</span><b>${lock(g.pickupRange + 'px')}</b></div><div><span>이동속도</span><b>${lock('캐릭터의 ' + Math.round(d.moveSpeed * 100) + '%')}</b></div>
        ${g.attack ? `<div class="pv"><span>자동 공격</span><b>${lock(`내 공격력 ${Math.round(g.attack.mult * 100)}% · ${g.attack.every}초마다 ${g.attack.targets}마리 (치명타 등 내 능력치 적용)`)}</b></div>` : ''}
        ${d.passive ? `<div class="pv"><span>패시브${open ? ' · ' + esc(d.passive.name) : ''}</span><b>${lock(esc(d.passive.desc))}</b></div>` : ''}</div>
      ${o ? `<button class="pri" data-a="equip" data-u="${o.uid}">${st.equippedPet === o.uid ? '장착 해제' : '장착하기'}</button>` : (open ? '<p class="tip">지금은 보유하고 있지 않아요 (예전에 얻은 기록)</p>' : '')}
    </div>`;
  }
  ui.registerWindow('pet', {
    title: '펫', key: 'pet', cls: 'w-pet',
    render() {
      const st = S(), list = PS().list().slice().sort((a, b) => P().grades[PS().def(b.pid).grade].order - P().grades[PS().def(a.pid).grade].order || a.pid - b.pid);
      const eq = PS().equipped(), dexN = P().list.filter(d => PS().known(d.id)).length;
      const tabs = `<div class="tabs"><button data-a="ptab" data-t="own" class="${petTab === 'own' ? 'on' : ''}">보유 펫</button><button data-a="ptab" data-t="dex" class="${petTab === 'dex' ? 'on' : ''}">펫 도감 <small>${dexN}/${P().list.length}</small></button></div>`;
      const sum = `<div class="pt-sum"><span>보유 <b>${list.length}</b>/${PS().MAX_OWN}</span><span>도감 <b>${dexN}</b>/${P().list.length}종</span><span>장착 <b>${eq ? esc(eq.name) : '없음'}</b></span></div>`;
      if (petTab === 'dex') {
        const pick = dexSel != null ? PS().def(dexSel) : P().list[0];
        const byGrade = Object.keys(P().grades).map(gk => {
          const pets = P().list.filter(d => d.grade === gk); if (!pets.length) return '';
          return `<div class="dx-g"><div class="dx-gh">${gradeTag(gk)}</div><div class="dx-row">${pets.map(d => {
            const k = PS().known(d.id);
            return `<button class="pt-cell${k ? '' : ' unk'}${pick && pick.id === d.id ? ' sel' : ''}" data-a="dsel" data-p="${d.id}" style="--g:${k ? P().grades[gk].color : '#5b6b80'}">${petImg(d.id, 'pimg' + (k ? '' : ' sil'))}<small>${k ? esc(d.name) : '???'}</small></button>`;
          }).join('')}</div></div>`;
        }).join('');
        const own = pick && list.find(o => o.pid === pick.id);
        return `${tabs}<div class="ptw"><div class="pt-l">${sum}<div class="dx">${byGrade}</div>
          <p class="tip">실루엣 = 아직 얻지 못한 펫 · 외형은 미리 볼 수 있고, 능력치·줍기 범위·이동속도는 펫을 얻으면 공개됩니다</p></div>
          ${pick ? petDetail(pick, { own, known: PS().known(pick.id) }) : ''}</div>`;
      }
      if (petSel != null && !PS().get(petSel)) petSel = null;
      const sel = petSel != null ? PS().get(petSel) : (st.equippedPet != null ? PS().get(st.equippedPet) : list[0]);
      const d = sel && PS().def(sel.pid);
      const detail = d ? petDetail(d, { own: sel, known: true })
        : `<div class="pt-det empty"><p>아직 펫이 없어요.</p><p class="tip">Q19(광산의 지배자)를 마치면 첫 펫을 받고, 마을 <b>펫 조련사 루루</b>에게서 소환·합성할 수 있어요.</p></div>`;
      const grid = list.map(o => {
        const pd = PS().def(o.pid), gc = P().grades[pd.grade].color;
        return `<button class="pt-cell${st.equippedPet === o.uid ? ' on' : ''}${sel && sel.uid === o.uid ? ' sel' : ''}" data-a="sel" data-u="${o.uid}" style="--g:${gc}" title="${esc(pd.name)}">${petImg(pd.id)}<small>${esc(pd.name)}</small>${st.equippedPet === o.uid ? '<i>E</i>' : ''}</button>`;
      }).join('');
      return `${tabs}<div class="ptw"><div class="pt-l">${sum}
          <div class="pt-grid">${grid || '<p class="tip">보유한 펫이 없습니다</p>'}</div>
          <p class="tip">펫은 장착 1마리만 · 펫 능력치는 스탯창 '펫' 칸과 전투력 도넛에 포함됩니다</p></div>${detail}</div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'ptab') { petTab = b.dataset.t; ui.sfx('ui'); ui.rerender(['pet']); }
      if (b.dataset.a === 'dsel') { dexSel = +b.dataset.p; ui.sfx('ui'); ui.rerender(['pet']); }
      if (b.dataset.a === 'sel') { petSel = +b.dataset.u; ui.sfx('ui'); ui.rerender(['pet']); }
      if (b.dataset.a === 'equip') { PS().equip(+b.dataset.u); ui.sfx('equip'); ui.rerender(['pet']); }
    }
  });
  BW.bus.on('pet', () => ui.rerender(['pet', 'petshop']));

  // ================= 펫 조련사 루루: 소환 · 합성 · 확률표 =================
  let shopTab = 'summon', lastPull = null, fuseSel = [], fuseMsg = null;
  ui.registerWindow('petshop', {
    title: '🐾 펫 조련사 루루', cls: 'w-petshop',
    render() {
      const st = S(), C = P().summon, tickets = BW.sys.inv.count('pet_ticket'), cur = BW.data.items.currency.name;
      const tabs = [['summon', '소환'], ['fuse', '합성'], ['rates', '확률 공개']].map(([k, n]) => `<button data-a="tab" data-t="${k}" class="${shopTab === k ? 'on' : ''}">${n}</button>`).join('');
      let body = '';
      if (shopTab === 'summon') {
        const res = lastPull ? `<div class="ps-res">${lastPull.map(o => { const d = PS().def(o.pid), g = P().grades[d.grade]; return `<div class="ps-card g-${d.grade}" style="--g:${g.color}">${petImg(d.id)}<b>${esc(d.name)}</b>${gradeTag(d.grade)}</div>`; }).join('')}</div>` : '<div class="ps-res empty">소환 결과가 여기에 표시됩니다</div>';
        body = `<div class="ps-top"><span>보유 소환권 <b>${tickets}</b>장</span><span>${esc(cur)} <b>${U.fmt(st.steel)}</b></span><span class="pity">천장까지 <b>${Math.max(1, C.pity - st.petPity)}</b>회 (레전더리 이상 확정)</span></div>
          <div class="ps-btns">
            <div class="ps-b"><b>1회 소환</b><button class="pri" data-a="pull" data-m="single" data-p="ticket" ${tickets >= C.single.ticket ? '' : 'disabled'}>소환권 ${C.single.ticket}장</button><button data-a="pull" data-m="single" data-p="steel" ${st.steel >= C.single.steel ? '' : 'disabled'}>${U.fmt(C.single.steel)} ${esc(cur)}</button></div>
            <div class="ps-b ten"><b>10+1회 소환 <small>에픽 이상 1마리 이상 보장</small></b><button class="pri" data-a="pull" data-m="ten" data-p="ticket" ${tickets >= C.ten.ticket ? '' : 'disabled'}>소환권 ${C.ten.ticket}장</button><button data-a="pull" data-m="ten" data-p="steel" ${st.steel >= C.ten.steel ? '' : 'disabled'}>${U.fmt(C.ten.steel)} ${esc(cur)}</button></div>
          </div>${res}
          <p class="tip">🎟 소환권 얻는 곳: 보스 원정 드랍(하드 이상) · 보스 퀘스트 · 오늘의 토벌 · ${esc(C.note)}</p>`;
      } else if (shopTab === 'fuse') {
        const F = P().fuse, list = PS().list().filter(o => !o.perk);
        fuseSel = fuseSel.filter(u => PS().get(u));
        const g0 = fuseSel.length ? PS().def(PS().get(fuseSel[0]).pid).grade : null, step = g0 && F.steps[g0];
        const why = fuseSel.length === F.need ? PS().fuseCheck(fuseSel) : `같은 등급 ${F.need}마리를 고르세요 (${fuseSel.length}/${F.need})`;
        const cells = list.slice().sort((a, b) => P().grades[PS().def(a.pid).grade].order - P().grades[PS().def(b.pid).grade].order).map(o => {
          const d = PS().def(o.pid), on = fuseSel.includes(o.uid), dis = g0 && d.grade !== g0 && !on;
          return `<button class="pt-cell${on ? ' sel' : ''}${st.equippedPet === o.uid ? ' on' : ''}" data-a="fsel" data-u="${o.uid}" style="--g:${P().grades[d.grade].color}" ${dis ? 'disabled' : ''}>${petImg(d.id)}<small>${esc(d.name)}</small>${st.equippedPet === o.uid ? '<i>E</i>' : ''}</button>`;
        }).join('');
        body = `<div class="fu-wrap"><div class="gx-card fu-tbl"><h5>합성 확률 <small>등급별</small></h5>${fuseTable(g0, true)}</div><div class="fu-main">
          <div class="fu-warn">⚠ 합성에 실패하면 <b>합성에 사용한 첫 번째 펫만 남습니다</b> (나머지 재료는 사라짐) — 남기고 싶은 펫을 가장 먼저 고르세요</div>
          <div class="pt-grid fu">${cells || '<p class="tip">합성할 펫이 없습니다</p>'}</div>
          <div class="fu-go">${step ? `<span>${gradeTag(g0)} → ${gradeTag(step.to)} 성공률 <b>${step.rate}%</b> · 비용 ${U.fmt(step.cost)} ${esc(BW.data.items.currency.name)}</span>` : '<span>재료를 고르세요</span>'}
            <button class="pri" data-a="fuse" ${why ? 'disabled' : ''}>합성</button><button data-a="fclr">선택 해제</button></div>
          ${fuseSel.length ? `<p class="tip">고른 순서: ${fuseSel.map((u, i) => `${i + 1}. ${esc(PS().def(PS().get(u).pid).name)}${i === 0 ? ' <b class="keep">(실패 시 남음)</b>' : ''}`).join(' · ')}</p>` : ''}
          <p class="tip">${esc(why || '장착 중인 펫(E)을 재료로 쓰면 장착이 풀립니다 · 개발자 특전 펫은 합성 불가')}</p>
          ${fuseMsg ? `<div class="pk-msg ${fuseMsg.win ? 'ok' : 'bad'}">${esc(fuseMsg.msg)}</div>` : ''}</div></div>`;
      } else {
        const G = P().grades, C2 = P().summon;
        const legUp = Object.entries(G).filter(([, d]) => d.order >= 4).reduce((x, [, d]) => x + d.rate, 0);
        const gRows = Object.entries(G).map(([g, d]) => `<tr><td class="l"><b style="color:${d.color}">${esc(d.name)}</b></td><td class="num">${pct(d.rate)}</td><td class="num">${C2.pityRates[g] != null ? pct(C2.pityRates[g]) : '-'}</td><td class="num">${P().list.filter(p => p.grade === g).length}종</td><td class="num">${d.pickupRange}px</td></tr>`).join('');
        const petBlocks = Object.entries(G).map(([g, d]) => {
          const pets = P().list.filter(p => p.grade === g); if (!pets.length) return '';
          return `<tr class="gh"><td class="l" colspan="2"><b style="color:${d.color}">${esc(d.name)}</b> <small>등급 ${pct(d.rate)} · ${pets.length}종</small></td></tr>` +
            pets.map(p => `<tr><td class="l">${esc(p.name)}</td><td class="num">${pct(d.rate / pets.length)}</td></tr>`).join('');
        }).join('');
        body = `<div class="rt2">
          <div class="gx-card"><h5>① 소환 확률 <small>소환 1회 기준</small></h5><table class="gx-t"><thead><tr><th class="l">등급</th><th>소환 확률</th><th>천장 확률</th><th>종류</th><th>줍기 범위</th></tr></thead><tbody>${gRows}</tbody></table>
            <p class="gx-note">레전더리 이상 ${pct(legUp)} → 평균 ${Math.round(100 / legUp)}회에 1마리 · <b>천장</b> ${C2.pity}회 동안 레전더리 이상이 없으면 다음 소환 확정<br><b>10+1회</b>: 앞 10마리에 에픽 이상이 없으면 마지막 1마리는 에픽 이상</p></div>
          <div class="gx-card"><h5>② 합성 확률 <small>같은 등급 ${P().fuse.need}마리 → 다음 등급</small></h5>${fuseTable(null)}
            <p class="gx-note bad">⚠ 합성 실패 시 <b>합성에 사용한 첫 번째 펫만 남습니다</b></p></div>
          <div class="gx-card"><h5>③ 펫별 소환 확률 <small>같은 등급 안에서는 모두 같은 확률</small></h5><div class="gx-scroll"><table class="gx-t"><thead><tr><th class="l">펫</th><th>확률</th></tr></thead><tbody>${petBlocks}</tbody></table></div></div>
          <p class="tip">확률은 data/pets.js 값과 같습니다 (실험 빌드 · 한국 확률형 아이템 표시 의무에 맞춰 게임 안 공개)</p></div>`;
      }
      return `<div class="psw"><div class="tabs">${tabs}</div>${body}</div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (a === 'tab') { shopTab = b.dataset.t; fuseMsg = null; ui.rerender(['petshop']); }
      if (a === 'pull') {
        const r = PS().summon(b.dataset.m, b.dataset.p);
        if (!r.ok) { ui.sfx('error'); BW.bus.emit('toast', r.msg, 'warn'); return; }
        lastPull = r.pets;
        const best = r.pets.reduce((x, o) => Math.max(x, P().grades[PS().def(o.pid).grade].order), 0);
        ui.sfx(best >= 4 ? 'levelup' : 'rare'); if (best >= 4) setTimeout(() => ui.sfx('v_congrats'), 250);
        if (best >= 4) BW.bus.emit('banner', '대박!', `${P().grades[Object.keys(P().grades).find(g => P().grades[g].order === best)].name} 펫 획득!`, 'level');
        ui.rerender(['petshop']);
      }
      if (a === 'fsel') {
        const u = +b.dataset.u, i = fuseSel.indexOf(u);
        if (i >= 0) fuseSel.splice(i, 1); else if (fuseSel.length < P().fuse.need) fuseSel.push(u);
        fuseMsg = null; ui.sfx('ui'); ui.rerender(['petshop']);
      }
      if (a === 'fclr') { fuseSel = []; fuseMsg = null; ui.rerender(['petshop']); }
      if (a === 'fuse') {
        if (fuseSel.includes(S().equippedPet) && !confirm('장착 중인 펫이 재료에 있습니다. 합성할까요?')) return;
        const r = PS().fuse(fuseSel.slice());
        fuseMsg = r; fuseSel = [];
        ui.sfx(r.win ? 'levelup' : 'error');
        ui.rerender(['petshop']);
      }
    },
    onOpen() { lastPull = null; fuseMsg = null; }
  });

  // ================= 보스 원정 (원정대장 바르크) =================
  // DIR-021: 긴 설명 대신 '보스가 어떻게 생겼는지' 미리보기 무대 + 난이도 카드(입장 레벨 · HP · 입장)만.
  //   기믹 · 디버프 · 드랍 같은 자세한 정보는 '자세히 보기'를 눌렀을 때만 펼친다
  let raidSel = 'cryovan', raidMore = false;
  function bossImg(mob, cls) {
    const k = 'mob_' + mob;
    if (imgCache[k] === undefined) { try { imgCache[k] = BW.game && BW.game.textures.exists(k) ? BW.game.textures.getBase64(k) : ''; } catch (e) { imgCache[k] = ''; } }
    return imgCache[k] ? `<img class="${cls}" src="${imgCache[k]}" alt="">` : `<span class="${cls} ph">👹</span>`;
  }
  ui.registerWindow('raid', {
    title: '⚔ 보스 원정', cls: 'w-raid',
    render() {
      const BD = BW.data.bosses, st = S(), R = BW.sys.raid, I = BW.data.items.list;
      const tabs = Object.entries(BD.list).map(([id, b]) => `<button data-a="boss" data-b="${id}" class="${raidSel === id ? 'on' : ''}" style="--c:${b.color}">${bossImg(b.mob, 'rd-ti')}<span>${esc(b.name)}</span></button>`).join('');
      const B0 = BD.list[raidSel], MO = BW.data.monsters[B0.mob] || {}, MP = BW.data.maps[B0.map] || {};
      const order = B0.modeOrder || Object.keys(B0.modes);
      const lvs = order.map(k => B0.modes[k].minLv);
      // 미리보기 무대: 그 보스 방의 하늘색 + 땅 + 보스 그림 (실제 게임 텍스처 그대로)
      const sky = MP.sky || ['#06101e', '#13263f'];
      const stage = `<div class="rd-stage" style="--c:${B0.color};--g:${MP.groundTop || B0.color};background:linear-gradient(180deg, ${sky[0]}, ${sky[1]})">
          <i class="rd-glow"></i>${bossImg(B0.mob, 'rd-boss')}<i class="rd-floor"></i>
          <div class="rd-plate"><b>${esc(B0.name)}</b><small>${esc(B0.title)}</small><span>입장 Lv ${Math.min(...lvs)}+ · ${esc(MP.name || '')}${MO.w ? ` · 크기 ${MO.w}×${MO.h}` : ''}</span></div>
          <div class="rd-cnt">오늘 남은 입장 <b>${R.left(raidSel)}</b>/${BD.dailyEntries}</div>
        </div>`;
      const modes = order.map(mk => {
        const m = B0.modes[mk], DF = BD.difficulties[mk], why = R.check(raidSel, mk), cl = R.clears(raidSel, mk);
        return `<div class="rd-m${why ? ' lock' : ''}" style="--c:${DF.color}">
          <div class="rd-mh"><b>${esc(DF.name)}</b><span>Lv ${m.minLv}+ · HP ${U.fmt(m.hp)}${m.timeLimitSec ? ` · ${Math.round(m.timeLimitSec / 60)}분` : ''}</span>${cl ? `<em>클리어 ${cl}회</em>` : ''}</div>
          <button class="pri" data-a="enter" data-m="${mk}" ${why ? 'disabled' : ''} title="${esc(why)}">${why ? '🔒 ' + esc(why) : '입장'}</button></div>`;
      }).join('');
      // ---- 자세히 보기 (접힘) ----
      const medal = B0.medal && BW.data.medals ? (BW.data.medals.list.find(x => x.id === B0.medal) || null) : null;
      const aura = B0.aura ? `<div class="rd-aura" style="--c:${B0.aura.color}"><b>${B0.aura.icon} 방 전체: ${esc(B0.aura.name)}</b> ${esc(B0.aura.desc)}${B0.aura.corrupt ? `<br>${esc(B0.aura.corrupt.icon)} ${esc(B0.aura.corrupt.desc)}` : ''}${B0.aura.cleanse ? ` · 🔥 ${esc(B0.aura.cleanse.desc)}` : ''}</div>` : '';
      const debuffs = Object.values(B0.debuffs).map(d => `<span class="rd-db" style="--c:${d.color}">${d.icon} <b>${esc(d.name)}</b> ${esc(d.desc)}</span>`).join('');
      const gims = B0.gimmicks.map(g => `<li><b>${esc(g.name)}</b> — ${esc(g.desc)}${g.modes ? ` <em>(${g.modes.map(k => esc(BD.difficulties[k].name)).join(' · ')} 전용)</em>` : ''}${g.minHpPct ? ` <small>HP ${g.minHpPct}% 이하</small>` : ''}</li>`).join('');
      const modeRows = order.map(mk => {
        const m = B0.modes[mk], DF = BD.difficulties[mk], q = B0.quests.find(x => x.mode === mk);
        const drops = m.drops.filter(d => d.chance < 1).map(d => `${esc(d.group ? BW.data.items.groups[d.group].name.replace(/ \(.*\)/, '') : I[d.item].name)} ${Math.round(d.chance * 100)}%`).join(' · ');
        return `<div class="rd-row" style="--c:${DF.color}"><b>${esc(DF.name)}</b> 보스 Lv ${m.lv} · 방어 ${m.def} · 방어율 ${Math.round(m.defRate * 100)}% · 공격 ${m.atk} · EXP ${U.fmt(m.exp)}<br><small>드랍: ${drops}</small>${q ? `<br><small class="${R.questDone(q.id) ? 'ok' : ''}">📜 ${esc(q.title)} — ${R.questDone(q.id) ? '완료' : `첫 클리어 ${U.fmt(q.reward.steel)} 스틸 · ${q.reward.items.map(x => `${esc(I[x.id].name)} ×${x.n}`).join(' · ')}`}</small>` : ''}</div>`;
      }).join('');
      const dq = BD.dailyQuest;
      const more = `<div class="rd-more${raidMore ? ' open' : ''}"><button class="rd-mt" data-a="more">${raidMore ? '▲ 접기' : '▼ 자세히 보기 — 기믹 · 디버프 · 드랍 · 보상'}</button>
        ${raidMore ? `<div class="rd-mb"><p class="rd-lore">${esc(B0.lore)}</p>${aura}${medal ? `<div class="rd-medal">🎖 첫 처치 훈장 <b>${esc(medal.name)}</b> — ${esc(Object.entries(medal.stats).map(([k, v]) => ui.statLine(k, v)).join(' · '))}</div>` : ''}
          <div class="rd-info"><div><h5>기믹</h5><ul>${gims}</ul><p class="tip">분노: HP ${B0.enrage.hpPct}% 이하에서 공격력 ×${B0.enrage.atkMult}</p></div><div><h5>디버프 (${Object.keys(B0.debuffs).length}개)</h5>${debuffs}</div></div>
          ${modeRows}
          <p class="tip">📅 ${esc(dq.title)}: ${esc(dq.desc)} → ${U.fmt(dq.reward.steel)} 스틸 · 펫 소환권 ×${dq.reward.items[0].n} ${st.boss.dayQ === BW.sys.perks.today() ? '(오늘 완료)' : ''} · 기본 제한 ${Math.round(BD.timeLimitSec / 60)}분 · 사망 시 실패 · 다음 난이도는 앞 난이도를 1번 깨야 열림</p></div>` : ''}</div>`;
      return `<div class="rdw"><div class="tabs rd-tabs">${tabs}</div>${stage}<div class="rd-modes">${modes}</div>${more}</div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      if (b.dataset.a === 'boss') { raidSel = b.dataset.b; ui.sfx('ui'); ui.rerender(['raid']); }
      if (b.dataset.a === 'more') { raidMore = !raidMore; ui.sfx('ui'); ui.rerender(['raid']); }
      if (b.dataset.a === 'enter') {
        const why = BW.sys.raid.enter(raidSel, b.dataset.m);
        if (why) { ui.sfx('error'); BW.bus.emit('toast', why, 'warn'); ui.rerender(['raid']); } else ui.sfx('portal');
      }
    }
  });

  // ================= 해방 안내 · 해방 강화(유료) =================
  let showAcct = false;
  ui.registerWindow('libinfo', {
    title: '🔥 해방', cls: 'w-lib',
    render() {
      const L = BW.data.balance.liberation, fx = BW.sys.fx, st = S();
      const line = (stats, fix) => (fix ? ['치명타 확률 100% 고정'] : []).concat(Object.entries(stats).map(([k, v]) => ui.statLine(k, v) + (k === 'critRate' || k === 'finalDmgPct' ? 'p' : ''))).join(' · ');
      const paidLeft = st.lib.paidUntil > Date.now() ? Math.ceil((st.lib.paidUntil - Date.now()) / 86400000) : 0;
      return `<div class="lbw">
        <div class="lb-g"><div class="lb-bar"><i style="width:${fx.libActive() ? 100 : fx.gauge()}%"></i></div><b>${fx.libActive() ? '해방 중!' : Math.floor(fx.gauge()) + '%'}</b></div>
        <div class="lb-c"><h4>해방 <small>무료</small></h4><p>${esc(line(L.stats))} · <b>${L.durationSec}초</b></p>
          <p class="tip">게이지: 사냥터에서 몬스터를 처치하면 차오릅니다 (적정 레벨 사냥터 약 5분 = 100%). 보스 원정에서는 보스를 때린 만큼 차오릅니다. 100%가 되면 <kbd>${esc(BW.sys.input.keyName('liberate'))}</kbd> — 맵 전체 전용 효과 + 전용 BGM</p></div>
        <div class="lb-c paid"><h4>해방 강화 <small>1개월 · ${esc(L.price)}</small>${paidLeft ? ` <em>사용 중 · ${paidLeft}일 남음</em>` : ''}</h4><p>${esc(line(L.paid.stats, L.paid.critFix))} · <b>${L.paid.durationSec}초</b></p>
          ${extPay() ? `<p class="tip">현금 입금 방식 · ${esc(L.payNote)}</p>
          <button data-a="acct" class="${showAcct ? '' : 'pri'}">${showAcct ? '계좌 숨기기' : '입금계좌보기'}</button>
          ${showAcct ? `<div class="lb-acct"><span>${esc(L.bank || '')}</span><b>${esc(L.account || '계좌 준비 중')}</b><small>입금자명 = 캐릭터 이름 (${esc(st.name)})</small></div>` : ''}` : '<p class="tip">이 버전에서는 판매하지 않습니다 (포털 정책: 게임 밖 결제 안내 금지)</p>'}</div></div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'acct') { showAcct = !showAcct; ui.sfx('ui'); ui.rerender(['libinfo']); }
    },
    onOpen() { showAcct = false; }
  });

  // ================= 특전 수령 (기존 창을 새 형식으로 교체) =================
  const perkMsg = {};
  ui.registerWindow('perk', {
    title: '🎁 특전 수령', cls: 'w-perk',
    render() {
      const list = BW.data.perks.list, Dd = BW.data.perks.daily, I = BW.data.items.list;
      const itemsOf = r => (r.items || []).map(x => typeof x === 'string' ? { id: x, n: 1 } : x);
      const icons = r => itemsOf(r).map(x => `<span class="pk-it" title="${esc(I[x.id].name)}${x.n > 1 ? ' ×' + x.n : ''}">${ui.icon(x.id)}${x.n > 1 ? `<i>×${x.n}</i>` : ''}</span>`).join('') + (r.sp ? `<span class="pk-sp">SP +${U.fmt(r.sp)}</span>` : '');
      const msg = id => perkMsg[id] ? `<div class="pk-msg ${perkMsg[id].ok ? 'ok' : 'bad'}">${esc(perkMsg[id].msg)}</div>` : '';
      const dd = BW.sys.perks.dailyDone();
      const daily = Dd ? `<div class="pk-card daily${dd ? ' done' : ''}"><div class="pk-h"><b>📅 ${esc(Dd.name)}</b>${dd ? '<em>오늘 수령 완료</em>' : ''}</div>
          <p class="pk-big">${esc(Dd.prompt)}</p><p class="tip">${esc(Dd.example)} · 하루 한 번 · 쿠폰은 가방에서 사용 (10분)</p><div class="pk-r">${icons(Dd.reward)}</div>
          ${dd ? '' : `<div class="pk-in"><input data-pk="__daily" type="text" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="YYMMDD"><button class="pri" data-a="claim" data-id="__daily">받기</button></div>`}${msg('__daily')}</div>` : '';
      const cards = list.map(p => {
        const done = BW.sys.perks.claimed(p.id);
        const r = p.petKey ? '' : icons(p.reward || {});
        return `<div class="pk-card${done ? ' done' : ''}${p.dev ? ' dev' : ''}"><div class="pk-h"><b>${p.dev ? '🔒 ' : ''}${esc(p.name)}</b>${done ? `<em>${p.repeat === 'daily' ? '오늘 수령 완료' : '수령 완료'}</em>` : ''}</div><p>${esc(p.desc)}</p>${r ? `<div class="pk-r">${r}</div>` : ''}
          ${done ? '' : `<div class="pk-in"><input data-pk="${p.id}" type="text" lang="ko" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${p.petKey ? '마스터키 또는 마스터키+번호' : '비밀번호'}"><button class="pri" data-a="claim" data-id="${p.id}">수령</button></div>`}${msg(p.id)}</div>`;
      }).join('');
      return `<div class="pk">${daily}<p class="tip">운영자·카페 이벤트 특전입니다. 비밀번호를 입력하고 수령하세요. 🔒 = 개발자 전용</p>${cards}</div>`;
    },
    onClick(e, el) { const b = e.target.closest('[data-a="claim"]'); if (b) doClaim(b.dataset.id, el); },
    onOpen(el) {
      if (el.dataset.kb) return; el.dataset.kb = '1';
      // DIR-009: 한글 입력 중(조합 중) Enter는 글자 확정용 → 무시하고, 조합이 끝난 뒤의 Enter만 수령으로 처리
      el.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || !e.target.dataset.pk) return;
        if (e.isComposing || e.keyCode === 229) return;
        e.preventDefault(); doClaim(e.target.dataset.pk, el);
      });
    }
  });
  function doClaim(id, el) {
    const inp = el.querySelector(`input[data-pk="${id}"]`);
    if (inp && document.activeElement === inp) inp.blur();   // DIR-009: 조합 중이던 마지막 글자까지 확정시킨 뒤 값을 읽는다
    const v = inp ? BW.crypto.norm(inp.value) : '';
    const res = id === '__daily' ? BW.sys.perks.claimDaily(v) : BW.sys.perks.claim(id, v);
    perkMsg[id] = res;
    if (res.ok) {
      ui.sfx('rare'); setTimeout(() => ui.sfx('v_congrats'), 200);
      const tip = { admin_set: '가방(I)에서 장비 8종을 장착하세요 — 세트 효과 2/4/6/8', skill_booster: '스킬창(K)에서 스킬 포인트를 쓰세요', dev_pets: 'P 키 펫 창에서 장착하세요', __daily: '가방(I)에서 쿠폰을 누르면 10분 동안 효과' }[id] || '가방(I)에서 사용하세요';
      ui.banner('특전 수령!', res.msg, 'level', [tip]);
    } else { ui.sfx('error'); BW.bus.emit('toast', res.msg, 'warn'); }
    ui.rerender(['perk']);
  }

  // ================= 훈장 (O) — DIR-006 =================
  // 등급별로 세로 배치 · 획득한 훈장은 색, 아직이면 회색 + 조건 진행도. 착용은 1개 (능력치 = 전투력 '장비' 칸)
  ui.medalIcon = (grade, on, size) => {
    const G = BW.data.medals.grades[grade] || {}, c = on ? G.color : '#3a4658', s = size || 40, k = on ? '#04101e' : '#1b2533';
    const star = G.order >= 4 ? `<path d="M20 22 l2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.9-3.8 5.4-.8z" fill="${k}" opacity=".85"/>` : `<text x="20" y="34.5" text-anchor="middle" font-size="9" font-weight="900" fill="${k}">${esc(G.name || '')}</text>`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 40 46" aria-hidden="true"><path d="M11 0h8l3 12h-8z" fill="${on ? '#36c5ff' : '#2a3444'}"/><path d="M29 0h-8l-3 12h8z" fill="${on ? '#ff6b81' : '#2a3444'}"/>
      <circle cx="20" cy="29" r="14" fill="${c}" stroke="${on ? '#fff' : '#4a5668'}" stroke-width="1.5"/><circle cx="20" cy="29" r="10.5" fill="none" stroke="${k}" stroke-opacity=".35"/>${star}</svg>`;
  };
  ui.registerWindow('medal', {
    title: '🎖 훈장', key: 'medal', cls: 'w-medal',
    render() {
      const MD = BW.data.medals, MS = BW.sys.medals, st = S(), eq = MS.equipped();
      const gotN = MD.list.filter(m => MS.has(m.id)).length;
      const blocks = Object.entries(MD.grades).map(([gk, G]) => {
        const ms = MD.list.filter(m => m.grade === gk); if (!ms.length) return '';
        return `<div class="md-g"><div class="md-gh" style="--g:${G.color}">${ui.medalIcon(gk, true, 22)} <b>${esc(G.name)} 훈장</b> <small>${ms.filter(m => MS.has(m.id)).length}/${ms.length}</small></div>
          ${ms.map(m => {
            const got = MS.has(m.id), p = MS.progress(m), pct = Math.min(100, p.cur / p.need * 100), on = eq && eq.id === m.id;
            return `<div class="md-r${got ? ' got' : ''}${on ? ' on' : ''}" style="--g:${G.color}">${ui.medalIcon(gk, got, 38)}
              <div class="md-i"><b>${esc(m.name)}${on ? ' <em>착용 중</em>' : ''}</b><small>${esc(m.desc)}</small>
                ${got ? '' : `<div class="md-p"><i style="width:${pct}%"></i><span>${U.fmt(Math.min(p.cur, p.need))} / ${U.fmt(p.need)}</span></div>`}</div>
              <div class="md-s">${esc(statsTxt(m.stats))}</div>
              <div class="md-b">${got ? `<button class="${on ? '' : 'pri'}" data-a="meq" data-id="${m.id}">${on ? '해제' : '착용'}</button>` : '<span class="md-lock">🔒 미획득</span>'}</div></div>`;
          }).join('')}</div>`;
      }).join('');
      return `<div class="mdw"><div class="md-top"><span>획득 <b>${gotN}</b>/${MD.list.length}</span><span>착용 <b>${eq ? esc(eq.name) : '없음'}</b>${eq ? ` · ${esc(statsTxt(eq.stats))}` : ''}</span></div>
        <div class="md-list">${blocks}</div>
        <p class="tip">훈장은 한 번에 1개만 착용 · 능력치는 스탯창 전투력 도넛의 '장비' 칸에 포함 · 조건은 캐릭터마다 따로 집계됩니다</p></div>`;
    },
    onClick(e) {
      const b = e.target.closest('[data-a="meq"]'); if (!b) return;
      BW.sys.medals.equip(b.dataset.id); ui.sfx('equip'); ui.rerender(['medal']);
    }
  });
  BW.bus.on('medal', () => ui.rerender(['medal']));

  // ================= 복귀 보상 (오프라인 보상) — DIR-006 =================
  // 숫자가 0에서 올라가는 연출 → '얼마나 벌었는지' 한눈에 (튜닝 체크포인트). 광고 2배는 광고 포털 빌드에서만 켜짐
  let offTaken = false;
  ui.registerWindow('offline', {
    title: '🌙 다녀오셨군요!', cls: 'w-offline',
    render(r) {
      const PF = BW.data.platform, T = PF.portals[PF.target] || {}, O = BW.data.idle.offline;
      const h = Math.floor(r.awayMin / 60), m = r.awayMin % 60;
      const ad = T.ads ? `<button class="ad" data-a="off2">▶ 광고 보고 ${O.adMultiplier}배 받기</button>` : `<button class="ad" disabled title="광고 포털(CrazyGames 등) 버전에서 열립니다">▶ 광고 보고 ${O.adMultiplier}배 <small>(포털 버전)</small></button>`;
      return `<div class="off"><p class="off-t">자리를 비운 <b>${h ? h + '시간 ' : ''}${m}분</b> 동안 <b>${esc(r.field)}</b>에서 사냥을 계속했어요${r.capped ? ` <small>(최대 ${O.capHours}시간까지 인정)</small>` : ''}</p>
        <div class="off-g"><div><small>처치</small><b data-cnt="${r.kills}">0</b><i>마리</i></div><div><small>경험치</small><b data-cnt="${r.exp}">0</b><i>EXP</i></div><div><small>${esc(BW.data.items.currency.name)}</small><b data-cnt="${r.steel}">0</b><i>◆</i></div></div>
        <div class="off-b"><button class="pri" data-a="off1">받기</button>${ad}</div>
        <p class="tip">오프라인 사냥은 접속 사냥의 ${Math.round(O.efficiency * 100)}% 효율 · 최대 ${O.capHours}시간 · 접속해서 사냥하는 쪽이 항상 더 빠릅니다</p></div>`;
    },
    onOpen(el) {
      offTaken = false;
      const t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        el.querySelectorAll('[data-cnt]').forEach(b => { b.textContent = U.fmt(+b.dataset.cnt * e); });
        if (k < 1 && document.body.contains(el)) requestAnimationFrame(step);
      };
      requestAnimationFrame(step); ui.sfx('rare');
      setTimeout(() => el.querySelectorAll('[data-cnt]').forEach(b => { b.textContent = U.fmt(+b.dataset.cnt); }), 1250);   // 화면이 멈춰 있어도 최종 숫자는 꼭 보이게
    },
    onClick(e) {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      // 광고 포털 SDK 연동 전: 2배 버튼은 포털 빌드에서만 켜지며, 실제 광고 호출 자리는 이곳 (CrazyGames SDK ad.requestAd('rewarded'))
      takeOffline(b.dataset.a === 'off2' ? BW.data.idle.offline.adMultiplier : 1);
    },
    onClose() { takeOffline(1); }      // × 로 닫아도 보상은 1배로 지급 (놓치지 않게)
  });
  function takeOffline(mult) {
    if (offTaken) return; offTaken = true;
    const res = ui.winArg('offline'); if (!res) return;
    const ups = BW.sys.idle.claim(res, mult);
    if (ui.isOpen('offline')) ui.close('offline');
    ui.sfx('levelup');
    BW.bus.emit('toast', `복귀 보상 +${U.fmt(res.exp * mult)} EXP · +${U.fmt(res.steel * mult)} ${BW.data.items.currency.name}${ups ? ` · 레벨 +${ups}` : ''}`, 'ok');
  }
})();
