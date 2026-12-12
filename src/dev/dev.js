// =============================================================
// dev.js — 마스터 개발자 페이지 (dev.html)
// 탭: 개요·로드맵 / UI 미리보기 / 맵·몬스터 / 장비 도감 / 경험치 / 스킬 편집기 / 보스 밸런스랩 / 펫·특전 코드
// 잠금: devlock.js (비밀번호를 맞혀야 그린다) · 비밀번호 목록은 secrets.js(암호문)를 풀어서 보여 준다
// 원칙: 숫자를 여기 적지 않는다. 전부 게임의 BW.data(src/data/*.js)와 게임 계산 함수(BW.sys.char)를 그대로 쓴다.
//       → 게임 파일이 바뀌면 새로고침만으로 이 페이지도 바뀐다 ("항상 게임과 연동")
// 스킬 편집기: 왼쪽 현재 · 오른쪽 변경 후 → '밸런스 조정' = 직업별 리버전(localStorage 'bw_dev_revs') → 미결 지정
//             미결 합본을 'bw_dev_patch'에 저장하면 게임 시작 때 devpatch.js가 덮어씀(테스트)
//             확정은 'skills.js 내보내기' 파일로 src/data/skills.js를 교체
// =============================================================
(function () {
  const U = BW.util, esc = U.esc, D = BW.data, B = D.balance, ui = BW.ui;
  const root = document.getElementById('dev-root');
  const clone = o => JSON.parse(JSON.stringify(o));
  const PATCH_KEY = 'bw_dev_patch', TAB_KEY = 'bw_dev_tab';
  const BASE_SKILLS = clone(D.skills), BASE_EXP = clone(B.exp);
  const SLOT_ORDER = ['weapon', 'hat', 'top', 'bottom', 'gloves', 'shoes', 'necklace', 'ring'];
  const JOBS = Object.keys(D.jobs);
  const SPR = {};                          // 게임 그림(Phaser로 만든 텍스처) → 이미지 주소
  ui.sfx = () => {};                       // 개발자 페이지에서는 창 여닫는 소리를 끈다

  // ---------- 패치(테스트 적용) ----------
  function loadPatch() { try { return JSON.parse(localStorage.getItem(PATCH_KEY) || 'null') || { on: false }; } catch (e) { return { on: false }; } }
  let patch = loadPatch();
  let work = {};                           // 편집 중인 스킬 (아래 스킬 편집기에서 초안 → 미결 리버전 → 파일 원본 순으로 채움)
  let workExp = Object.assign(clone(BASE_EXP), patch.exp || {});

  // ---------- 상태 ----------
  let tab = localStorage.getItem(TAB_KEY) || 'overview';
  const opt = { pvSrc: 'sample', pvJob: 'warrior', pvLv: 15, pvGear: 'best', pvBuff: false, pvWin: 'stat', pvScale: 0.75, mapJob: 'warrior', eqJob: 'warrior', skJob: 'warrior', bossUp: 0, bossOpen: null, fxJob: 'warrior', fxRev: 2, fxLast: '' };

  // ---------- 계산 도우미 (게임 함수 재사용) ----------
  const needExp = (lv, e) => { const x = e || workExp; return Math.floor((x.base * Math.pow(lv, x.pow) + x.add) * BW.sys.char.expScale(lv, x)); };   // 조정계수(scale) 포함 — 게임과 같은 공식
  function withState(st, fn) { const prev = BW.state; BW.state = st; try { return fn(); } finally { BW.state = prev; } }
  function bestGear(job, lv) {
    const eq = {};
    Object.entries(D.items.list).forEach(([id, it]) => {
      if (it.type !== 'equip' || it.grade === 'admin' || it.lv > lv || (it.job !== 'all' && it.job !== job)) return;
      const cur = eq[it.slot] && D.items.list[eq[it.slot]];
      if (!cur || it.lv > cur.lv || (it.lv === cur.lv && (it.price || 0) > (cur.price || 0))) eq[it.slot] = id;
    });
    return eq;
  }
  // 레벨·직업·장비를 정하면 '그 시점의 평균적인 캐릭터'를 만든다 (자동 분배 4:1, 스킬 포인트는 액티브부터)
  function sampleChar(job, lv, gear) {
    const st = BW.sys.save.blank('샘플', job), J = D.jobs[job];
    lv = U.clamp(Math.round(lv) || 1, 1, 120);
    st.lv = lv;
    st.adv = J.adv.filter(a => a.tier <= (B.maxAdvTier || 1) && lv >= a.lv).length;
    const pts = (lv - 1) * B.statPerLevel, [ra, rb] = B.autoRatio, sub = Math.floor(pts * rb / (ra + rb));
    st.stats[J.main] += pts - sub; st.stats[J.sub] += sub;
    let sp = 0; for (let L = 2; L <= lv; L++) sp += (st.adv >= 1 && L > J.adv[0].lv) ? B.spPerLevelAdvanced : B.spPerLevel;
    const rank = s => ({ skill1: 0, skill2: 1, skill3: 2 }[s.slot] != null ? { skill1: 0, skill2: 1, skill3: 2 }[s.slot] : 3);
    D.skills[job].filter(s => s.maxLv > 0).sort((a, b) => rank(a) - rank(b)).forEach(s => {
      if (lv >= s.unlockLv && st.adv >= s.tier && sp > 0) { const n = Math.min(s.maxLv, sp); st.skills[s.id] = n; sp -= n; }
    });
    st.sp = sp;
    if (gear === 'best') st.equip = bestGear(job, lv);
    if (gear === 'admin') st.equip = { weapon: 'admin_weapon', hat: 'admin_hat', top: 'admin_top', bottom: 'admin_bottom', gloves: 'admin_gloves', shoes: 'admin_shoes', necklace: 'admin_necklace', ring: 'admin_ring' };
    st.map = mapForLevel(lv);
    st.quest.idx = lv >= 15 ? D.quests.length : 0;
    withState(st, () => { const d = BW.sys.char.derived(); st.hp = d.maxHp; st.mp = d.maxMp; });
    return st;
  }
  function fields() { return Object.keys(D.maps).filter(id => id !== 'village' && !D.maps[id].arena); }   // 보스 원정 방 제외
  function mapForLevel(lv) {
    let best = null;
    fields().forEach(id => { const m = D.maps[id]; if (lv >= m.lv[0] && lv <= m.lv[1] && (!best || m.lv[0] > D.maps[best].lv[0])) best = id; });
    if (!best) best = fields().reduce((a, b) => (D.maps[b].lv[1] <= lv && (!a || D.maps[b].lv[1] > D.maps[a].lv[1])) ? b : a, null) || 'field1';
    return best;
  }
  function entryLv(id) { let lv = 1; Object.values(D.maps).forEach(m => m.portals.forEach(p => { if (p.to === id) lv = Math.max(lv, p.reqLv); })); return lv; }
  // 이 캐릭터가 이 몬스터를 몇 대에 잡고, 몇 대를 버티나 (게임 데미지 공식과 같은 순서, 치명타는 기대값)
  function combatEst(st, mob) {
    return withState(st, () => {
      const C = BW.sys.char, d = C.derived();
      const per = mult => Math.max(1, d.atk * mult * (1 + d.dmgPct + (mob.boss ? d.bossDmg : 0)) * (1 - (mob.defRate || 0) * (1 - d.ignoreDef)) * (1 + d.crit * d.critDmg) * (1 + d.finalDmg) - mob.def);
      const s1 = C.skillBySlot('skill1');
      const basic = per(1), skill = per(C.skillDamage(s1)) * (s1.hits || 1);
      const taken = Math.max(1, mob.atk * (1 - d.def / (d.def + B.defK)) * (1 - d.dmgReduce));
      return { basic: Math.ceil(mob.hp / basic), skill: Math.ceil(mob.hp / skill), taken: Math.round(taken), survive: Math.max(1, Math.floor(d.maxHp / taken)), cp: C.combatPower(d) };
    });
  }
  function dropSources() {
    const src = {};
    const add = (id, txt) => (src[id] = src[id] || []).push(txt);
    Object.values(D.monsters).forEach(m => m.drops.forEach(dr => {
      const pct = Math.round(dr.chance * 1000) / 10 + '%';
      if (dr.item) add(dr.item, `${m.name} ${pct}`);
      if (dr.group) Object.values(D.items.groups[dr.group].items).forEach(id => add(id, `${m.name} ${pct}`));
    }));
    Object.values(D.items.starter.equip).forEach(id => JOBS.forEach(j => add(id.replace('{job}', j), '시작 장비')));
    D.shop.list.forEach(s => JOBS.forEach(j => { const id = s.item.replace('{job}', j); if (!src[id] || !src[id].some(x => x.startsWith('상점'))) add(id, `상점 Lv ${s.unlockLv}`); }));
    return src;
  }
  const statTxt = st => Object.entries(st || {}).map(([k, v]) => ui.statLine(k, v)).join(' · ');
  const tierBands = () => { const t = D.items.tierColors || []; return t.map(([lv, color, name], i) => ({ lo: lv, hi: t[i + 1] ? t[i + 1][0] - 1 : 999, color, name })); };

  // ---------- 그림: 게임과 똑같은 Phaser 텍스처를 만들어 이미지로 꺼낸다 ----------
  function buildSprites() {
    try {
      new Phaser.Game({
        type: Phaser.CANVAS, width: 64, height: 64, parent: 'sprite-host', banner: false, audio: { noAudio: true },
        input: { keyboard: false, mouse: false, touch: false, gamepad: false },
        scene: { create() { BW.tex.build(this); this.textures.getTextureKeys().forEach(k => { try { SPR[k] = this.textures.getBase64(k); } catch (e) { /* 무시 */ } }); if (tab === 'maps' || tab === 'overview') render(); } }
      });
    } catch (e) { console.warn('그림 생성 실패', e); }
  }
  const img = (key, cls) => SPR[key] ? `<img class="${cls || 'spr'}" src="${SPR[key]}" alt="">` : '';

  // ---------- UI 미리보기용 무대 (게임 화면 1280×720과 같은 구조, 한 번만 만든다) ----------
  const stage = document.createElement('div');
  stage.id = 'stage'; stage.innerHTML = '<div id="game"></div><div id="ui"></div>';
  stage.style.display = 'none';
  document.body.appendChild(stage);
  ui.init();

  // =========================================================
  // 화면 그리기
  // =========================================================
  const TABS = [['overview', '📊 개요 · 로드맵'], ['ui', '🖥 UI 미리보기'], ['maps', '🗺 맵 · 몬스터'], ['equip', '🎒 장비 도감'], ['exp', '📈 경험치'], ['skills', '⚔ 스킬 편집기'], ['boss', '👹 보스 밸런스랩'], ['fx', '✨ 스킬 이펙트'], ['pets', '🐾 펫 · 특전 코드']];
  function render() {
    const nM = Object.keys(D.monsters).length, nB = Object.values(D.monsters).filter(m => m.boss).length;
    root.innerHTML = `
      <div class="dv-top"><h1>BLADE WARRIORS<small>MASTER DEV PAGE</small></h1>
        <span class="dv-sync">게임 빌드 <b>${esc(BW.VERSION)}</b> · src/data 실시간 연동 (맵 ${Object.keys(D.maps).length} · 몬스터 ${nM} · 보스 ${nB} · 아이템 ${Object.keys(D.items.list).length})</span>
        <span class="dv-patch ${patch.on ? 'on' : ''}" title="${esc((patch.changes || []).join('\n'))}">${patch.on ? `● 게임에 테스트 패치 적용 중 (${(patch.changes || []).length}건)` : '○ 테스트 패치 없음'}</span></div>
      <div class="dv-nav">${TABS.map(([k, n]) => `<button data-dv="tab" data-t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="dv-main" id="dv-main">${(VIEWS[tab] || VIEWS.overview)()}</div>`;
    if (tab === 'ui') mountPreview();
  }

  const VIEWS = {};

  // ---------- 1) 개요 · 로드맵 ----------
  VIEWS.overview = () => {
    const nEq = Object.values(D.items.list).filter(i => i.type === 'equip').length;
    const nSk = JOBS.reduce((a, j) => a + D.skills[j].length, 0);
    const maxT = B.maxAdvTier || 1;
    const kpi = [['레벨 상한', `${B.levelCap}`, '실험 빌드 · 최종 목표 120'], ['사냥터', `${fields().length}`, `+ 마을 1 · Lv ${Math.min(...fields().map(f => D.maps[f].lv[0]))}~${Math.max(...fields().map(f => D.maps[f].lv[1]))}`],
      ['몬스터', `${Object.keys(D.monsters).length}`, `보스 ${Object.values(D.monsters).filter(m => m.boss).length}`], ['장비', `${nEq}`, `아이템 전체 ${Object.keys(D.items.list).length}`],
      ['스킬', `${nSk}`, `직업 ${JOBS.length} × ${nSk / JOBS.length}`], ['전직', `${maxT}차까지`, D.jobs.warrior.adv.map(a => `${a.tier}차 Lv ${a.lv}`).join(' · ')], ['퀘스트', `${D.quests.length}`, `튜토리얼 ~ ${D.quests[D.quests.length - 1].title} (Lv ${B.levelCap})`], ['사운드', `${Object.keys(D.audio.sfx).length}`, `BGM ${Object.keys(D.audio.bgm).length}곡`],
      ['보스 원정', `${Object.keys(D.bosses.list).length}`, `난이도 ${Object.keys(D.bosses.difficulties).length}단계 · 하루 ${D.bosses.dailyEntries}회`], ['펫', `${D.pets.list.length}`, `등급 ${Object.keys(D.pets.grades).length} · 천장 ${D.pets.summon.pity}회`]]
      .map(([k, v, s]) => `<div class="dv-card kpi"><small>${k}</small><b>${v}</b><em>${esc(s)}</em></div>`).join('');
    // 로드맵: 1~120 위에 사냥터 구간 · 전직 · 상한
    const X = lv => ((lv - 1) / 119 * 100).toFixed(2) + '%';
    const bands = fields().map((id, i) => { const m = D.maps[id]; return `<div class="road-band" style="left:${X(m.lv[0])};width:calc(${X(m.lv[1] + 1)} - ${X(m.lv[0])});top:${i % 2 ? 6 : 34}px;background:${m.groundTop}" title="${esc(m.name)} Lv ${m.lv[0]}~${m.lv[1]}">${esc(m.name)}</div>`; }).join('');
    const advs = D.jobs.warrior.adv.map(a => `<div class="road-mk ${a.tier <= maxT ? '' : 'off'}" style="left:${X(a.lv)}"><i></i><span>${a.tier}차 전직</span><small>Lv ${a.lv} · ${a.tier <= maxT ? '구현' : '미구현'}</small></div>`).join('');
    const mkLv = D.jobs.warrior.adv.map(a => a.lv).concat(B.levelCap);   // 표시가 있는 레벨은 눈금 숫자를 생략 (글씨 겹침 방지)
    const ticks = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120].filter(l => !mkLv.includes(l)).map(l => `<span class="road-tick" style="left:${X(l)}">${l}</span>`).join('');
    const capMk = `<div class="road-mk cap" style="left:${X(B.levelCap)}"><i></i><span>현재 만렙</span><small>Lv ${B.levelCap}</small></div>`;
    const jobRows = JOBS.map(j => { const J = D.jobs[j]; return `<tr><td class="l">${img('player_' + j)} <b style="color:${J.color}">${esc(J.name)}</b></td><td>${esc(J.weapon)}</td><td>${J.main.toUpperCase()} / ${J.sub.toUpperCase()}</td><td class="num">${J.hp} / ${J.mp}</td><td class="num">+${J.grow.hp} / +${J.grow.mp}</td>${J.adv.map(a => `<td class="l">${esc(a.name)} <span class="tg ${a.tier <= maxT ? 'yes' : 'no'}">Lv ${a.lv}${a.tier <= maxT ? '' : ' 미구현'}</span></td>`).join('')}</tr>`; }).join('');
    // 레벨 이벤트 (어느 레벨에 무엇이 열리나)
    const ev = {};
    const push = (lv, t) => { ev[lv] = ev[lv] || []; if (t === '상점 입고' || !ev[lv].includes(t)) ev[lv].push(t); };   // 같은 내용은 한 번만
    Object.values(D.maps).forEach(m => m.portals.forEach(p => { if (p.reqLv > 1) push(p.reqLv, `사냥터 개방: ${D.maps[p.to].name}`); }));
    D.shop.list.forEach(s => { if (s.unlockLv > 1) push(s.unlockLv, '상점 입고'); });
    D.jobs.warrior.adv.forEach(a => push(a.lv, `${a.tier}차 전직${a.tier <= maxT ? '' : ' (미구현)'}`));
    const skLv = {}; D.skills.warrior.forEach(s => { if (s.maxLv > 0 && s.unlockLv > 1) skLv[s.unlockLv] = (skLv[s.unlockLv] || 0) + 1; });
    Object.entries(skLv).forEach(([lv, n]) => push(+lv, `스킬 ${n}개 해금 (직업마다)`));
    Object.values(D.monsters).filter(m => m.boss && !m.raid).forEach(m => push(m.lv, `보스: ${m.name}`));
    Object.values(D.bosses.list).forEach(B0 => Object.entries(B0.modes).forEach(([k, M]) => push(M.minLv, `보스 원정: ${B0.name} [${D.bosses.difficulties[k].name}]`)));
    push(D.jobs.warrior.adv[0].lv, '이동기 해금 (대시 · 2단 점프/텔레포트)');
    push(B.levelCap, '현재 만렙');
    const evRows = Object.keys(ev).map(Number).sort((a, b) => a - b).map(lv => {
      const tx = ev[lv].reduce((a, t) => { if (t === '상점 입고') a.shop = (a.shop || 0) + 1; else a.list.push(t); return a; }, { list: [] });
      return `<tr class="${lv === B.levelCap ? 'cap' : ''}"><td class="num">Lv ${lv}</td><td class="l">${esc(D.maps[mapForLevel(lv)].name)}</td><td class="l">${tx.list.map(esc).join(' · ')}${tx.shop ? `${tx.list.length ? ' · ' : ''}상점 새 물건 ${tx.shop}종` : ''}</td><td class="num">${U.fmt(needExp(lv))}</td></tr>`;
    }).join('');
    return `<h2>한눈에 보기</h2><div class="dv-row">${kpi}</div>
      <h2>레벨 로드맵 <small>1 ~ 120 · 색 막대 = 사냥터 권장 구간 · 보라 점 = 전직 · 금색 = 현재 만렙</small></h2>
      <div class="dv-card"><div class="road">${bands}<div class="road-axis"></div>${ticks}${advs}${capMk}</div></div>
      <h2>직업 · 전직표 <small>jobs.js · balance.maxAdvTier = ${maxT} (이 단계까지 전직 가능)</small></h2>
      <div class="dv-card"><table class="dv-t"><thead><tr><th>직업</th><th>무기</th><th>주/부 스탯</th><th>시작 HP/MP</th><th>레벨당 HP/MP</th><th class="l">1차</th><th class="l">2차</th><th class="l">3차</th><th class="l">4차</th></tr></thead><tbody>${jobRows}</tbody></table></div>
      <h2>레벨별 이벤트 <small>사냥터 개방 · 전직 · 보스 · 상점 입고 (데이터에서 자동 추출)</small></h2>
      <div class="dv-card"><table class="dv-t"><thead><tr><th>레벨</th><th class="l">권장 사냥터</th><th class="l">열리는 것</th><th>다음 레벨 EXP</th></tr></thead><tbody>${evRows}</tbody></table></div>`;
  };

  // ---------- 2) UI 미리보기 ----------
  VIEWS.ui = () => {
    const slots = BW.sys.save.list();
    const srcOpts = [['sample', '샘플 캐릭터 (아래 설정)']].concat(slots.map((s, i) => s ? [`slot${i}`, `내 저장 슬롯 ${i + 1}: ${s.name} Lv ${s.lv}`] : null).filter(Boolean));
    const wins = [['', '창 없음 (HUD만)'], ['stat', '스탯 · 전투력 (S)'], ['skill', '스킬 (K)'], ['inven', '가방 (I)'], ['quest', '퀘스트 (L)'], ['map', '월드 지도 (M)'], ['perk', '특전 수령'], ['menu', '메뉴 (Esc)'], ['savecode', '저장 코드']];
    const sel = (k, list) => `<select data-dv="opt" data-k="${k}">${list.map(([v, n]) => `<option value="${v}" ${String(opt[k]) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    return `<h2>현재 대표 UI 미리보기 <small>게임의 실제 화면 코드(ui.js · windows.js)로 그린다 → 게임과 항상 같다</small></h2>
      <p class="dv-note">내 저장 슬롯은 <b>읽기 전용</b>으로 불러온다 (여기서 누른 버튼은 저장되지 않음). 같은 브라우저(크롬)로 게임을 열었던 경우에만 슬롯이 보인다.</p>
      <div class="dv-ctrl">대상 ${sel('pvSrc', srcOpts)}
        ${opt.pvSrc === 'sample' ? `직업 ${sel('pvJob', JOBS.map(j => [j, D.jobs[j].name]))} 레벨 <input type="number" min="1" max="120" data-dv="opt" data-k="pvLv" value="${opt.pvLv}"> 장비 ${sel('pvGear', [['best', '레벨에 맞는 최고 장비'], ['starter', '시작 장비'], ['admin', '관리자의 권능 세트']])}` : ''}
        <label><input type="checkbox" data-dv="opt" data-k="pvBuff" ${opt.pvBuff ? 'checked' : ''}> 버프 켜기</label>
        창 ${sel('pvWin', wins)} 크기 ${sel('pvScale', [['0.6', '60%'], ['0.75', '75%'], ['1', '100%']])}</div>
      <div id="pv-slot"></div>`;
  };
  function mountPreview() {
    const host = document.getElementById('pv-slot'); if (!host) return;
    let st;
    if (opt.pvSrc.startsWith('slot')) st = BW.sys.save.load(+opt.pvSrc.slice(4));
    if (!st) st = sampleChar(opt.pvJob, opt.pvLv, opt.pvGear);
    BW.state = st; BW.slot = -1;                       // 슬롯 -1 → 저장 함수가 아무것도 쓰지 않는다
    const rt = BW.sys.char.runtime; Object.keys(rt.buffs).forEach(k => delete rt.buffs[k]);
    if (opt.pvBuff) { const s2 = BW.sys.char.skillBySlot('skill2'); if (s2) { st.skills[s2.id] = st.skills[s2.id] || 1; BW.sys.char.applyBuff(s2); rt.buffs[s2.id].until = performance.now() + s2.duration * 600; } }
    const s = +opt.pvScale, frame = document.createElement('div');
    frame.className = 'pv-frame'; frame.style.width = 1280 * s + 'px'; frame.style.height = 720 * s + 'px';
    const M = D.maps[st.map] || D.maps.village;
    stage.style.display = ''; stage.style.transform = `scale(${s})`;
    stage.style.background = `linear-gradient(180deg, ${M.sky[0]}, ${M.sky[1]} 78%, ${M.groundTop} 78%, ${M.groundTop} 79%, ${M.ground} 79%)`;
    frame.appendChild(stage); host.appendChild(frame);
    ui.closeAll(); ui.hud.show(true); ui.hud.mapTitle(M.name, M.lv); ui.hud.tick();
    if (opt.pvWin) ui.open(opt.pvWin);
  }

  // ---------- 3) 맵 · 몬스터 ----------
  VIEWS.maps = () => {
    const cards = Object.keys(D.maps).map(id => {
      const m = D.maps[id], mobIds = [...new Set(m.spawns.map(s => s.mob))];
      const sprites = mobIds.map(mid => img('mob_' + mid)).join('');
      const rows = mobIds.map(mid => {
        const mob = D.monsters[mid], n = m.spawns.filter(s => s.mob === mid).reduce((a, s) => a + s.n, 0);
        const st = sampleChar(opt.mapJob, mob.lv, 'best'), e = combatEst(st, mob);
        const drops = mob.drops.map(dr => { const iid = dr.item || D.items.groups[dr.group].items[opt.mapJob]; return `<span title="${esc(D.items.list[iid].name)} ${Math.round(dr.chance * 1000) / 10}%">${ui.icon(iid)}${Math.round(dr.chance * 100)}%</span>`; }).join('');
        return `<tr><td class="l">${img('mob_' + mid)}</td><td class="l"><b>${esc(mob.name)}</b>${mob.boss ? '<span class="tg boss">BOSS</span>' : ''}${mob.aggressive ? '<span class="tg ag">선공</span>' : ''}${mob.fly ? '<span class="tg fly">비행</span>' : ''}<br><small style="color:var(--dim)">${esc(mob.shape)} · ${mob.boss ? esc(mob.pattern === 'charge' ? '돌진' : '내려찍기') : n + '마리'}</small></td>
          <td class="num">${mob.lv}</td><td class="num">${U.fmt(mob.hp)}</td><td class="num">${mob.atk}</td><td class="num">${mob.def}</td><td class="num">${Math.round((mob.defRate || 0) * 100)}%</td><td class="num">${U.fmt(mob.exp)}</td><td class="num">${mob.steel[0]}~${mob.steel[1]}</td>
          <td class="num">${e.basic}타 / ${e.skill}타</td><td class="num">${e.taken} (${e.survive}대)</td><td><div class="drops">${drops}</div></td></tr>`;
      }).join('');
      return `<div class="dv-card mp"><div><div class="mp-pic" style="background:linear-gradient(180deg,${m.sky[0]},${m.sky[1]} 76%,${m.groundTop} 76%,${m.groundTop} 79%,${m.ground} 79%)"><div class="mobs">${sprites || (id === 'village' ? ['npc_tutor', 'npc_shop', 'npc_advance'].map(k => img(k)).join('') : '')}</div></div>
          <div class="mp-info"><p><b>${esc(m.name)}</b> <small style="color:var(--dim)">${id}</small></p><p>권장 Lv ${m.lv[0]}~${m.lv[1]} · 입장 Lv ${entryLv(id)} · ${'★'.repeat(m.stars || 0) || '안전 지대'}</p>
          <p>${esc(m.mood || '')}</p><p style="color:var(--dim)">BGM ${esc(D.audio.mapBgm[id] || '-')} · 장식 ${esc(m.deco || '기본')} · 폭 ${U.fmt(m.width)}px · 발판 ${m.platforms.length}</p><p style="color:var(--dim)">${esc(m.desc || '')}</p></div></div>
        <div>${rows ? `<table class="dv-t"><thead><tr><th></th><th class="l">몬스터</th><th>Lv</th><th>HP</th><th>공격</th><th>방어</th><th>방어율</th><th>EXP</th><th>스틸</th><th title="같은 레벨 샘플 캐릭터(최고 장비) 기준">처치 기본/스킬1</th><th title="한 대 맞을 때 피해 (최대 HP로 버티는 횟수)">받는 피해</th><th>드랍</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="dv-note">몬스터 없음 — NPC 3명 (교관 · 상인 · 전직관)</p>'}
          <p class="dv-note">포털: ${m.portals.map(p => `${esc(p.label)} (Lv ${p.reqLv})`).join(' · ')}</p></div></div>`;
    }).join('');
    return `<h2>맵 · 몬스터 개발도 <small>maps.js · monsters.js · 그림은 게임과 같은 코드(textures.js)로 생성</small></h2>
      <div class="dv-ctrl">밸런스 추정 기준 직업 <select data-dv="opt" data-k="mapJob">${JOBS.map(j => `<option value="${j}" ${opt.mapJob === j ? 'selected' : ''}>${D.jobs[j].name}</option>`).join('')}</select>
        <span class="dv-note">처치 타수 = 몬스터와 같은 레벨 · 자동 분배 · 그 레벨 최고 장비 캐릭터 기준 (치명타는 기대값). 일반 몹 기본공격 4~8타가 쾌적 구간</span></div>${cards}`;
  };

  // ---------- 4) 장비 도감 ----------
  VIEWS.equip = () => {
    const src = dropSources();
    const all = Object.entries(D.items.list).filter(([, it]) => it.type === 'equip');
    const bands = tierBands().concat([{ lo: 0, hi: 0, color: D.items.adminColor, name: '관리자', admin: true }]);
    const head = `<div></div>${SLOT_ORDER.map(s => `<div class="hd">${esc(D.items.slots[s])}</div>`).join('')}`;
    const rows = bands.map(b => {
      const inBand = all.filter(([, it]) => b.admin ? it.grade === 'admin' : (it.grade !== 'admin' && it.lv >= b.lo && it.lv <= b.hi));
      if (!inBand.length) return '';
      const cells = SLOT_ORDER.map(slot => {
        const list = inBand.filter(([, it]) => it.slot === slot && (slot !== 'weapon' || opt.eqJob === 'all' || it.job === opt.eqJob || it.job === 'all')).sort((a, b2) => a[1].lv - b2[1].lv);
        return `<div class="eqc">${list.map(([id, it]) => `<div class="it">${ui.icon(id)}<div><b>${esc(it.name)}</b><small>Lv ${it.lv}${it.job !== 'all' ? ' · ' + esc(D.jobs[it.job].name) : ''} · ◆${U.fmt(it.price || 0)}</small><small>${esc(statTxt(it.stats))}</small><em>${esc((src[id] || ['획득처 없음']).slice(0, 3).join(' · '))}</em></div></div>`).join('') || '<small style="color:var(--mute)">—</small>'}</div>`;
      }).join('');
      return `<div class="tier" style="background:${b.color}22;border:1px solid ${b.color};color:${b.color}">${esc(b.name)}<small style="color:var(--dim)">${b.admin ? '특전' : `Lv ${b.lo}~${b.hi === 999 ? '' : b.hi}`}</small></div>${cells}`;
    }).join('');
    const sets = Object.entries(D.items.sets || {}).map(([sid, s]) => `<div class="dv-card"><b>${esc(s.name)}</b> <small style="color:var(--dim)">${sid}</small><br>${Object.entries(s.bonus).map(([n, st]) => `<small>${n}세트: ${esc(statTxt(st))}</small>`).join('<br>')}</div>`).join('');
    return `<h2>레벨별 장비 디자인 <small>아이콘 색 = 레벨대 (items.js tierColors) · 게임 가방과 같은 아이콘</small></h2>
      <div class="dv-ctrl">무기 직업 <select data-dv="opt" data-k="eqJob"><option value="all" ${opt.eqJob === 'all' ? 'selected' : ''}>전체</option>${JOBS.map(j => `<option value="${j}" ${opt.eqJob === j ? 'selected' : ''}>${D.jobs[j].name}</option>`).join('')}</select></div>
      <div class="dv-card"><div class="eqg">${head}${rows}</div></div>
      <h2>세트 효과</h2><div class="dv-row">${sets}</div>`;
  };

  // ---------- 5) 경험치 ----------
  VIEWS.exp = () => {
    const MAX = 120, cap = B.levelCap;
    const rows = [], pts = [];
    let cum = 0;
    for (let lv = 1; lv <= MAX; lv++) {
      const n = needExp(lv), prev = lv > 1 ? needExp(lv - 1) : null, rate = prev ? (n / prev - 1) * 100 : null;
      const mid = mapForLevel(lv), mobs = [...new Set(D.maps[mid].spawns.map(s => s.mob))].map(id => D.monsters[id]).filter(m => !m.boss);
      const avg = mobs.length ? mobs.reduce((a, m) => a + (lv - m.lv >= B.expPenaltyGap ? m.exp * B.expPenaltyMult : m.exp), 0) / mobs.length : 0;
      const adv = D.jobs.warrior.adv.find(a => a.lv === lv);
      rows.push(`<tr class="${lv === cap ? 'cap' : ''}${lv > cap ? ' over' : ''}${adv ? ' adv' : ''}"><td class="num">${lv}</td><td class="num">${U.fmt(n)}</td><td class="num">${U.fmt(cum)}</td><td class="num">${rate == null ? '–' : rate.toFixed(2) + '%'}</td><td class="l">${esc(D.maps[mid].name)}</td><td class="num">${avg ? U.fmt(Math.round(avg)) : '–'}</td><td class="num">${avg && lv <= cap ? U.fmt(Math.ceil(n / avg)) + '마리' : '–'}</td><td class="l">${adv ? `${adv.tier}차 전직` : ''}${lv === cap ? ' 현재 만렙' : ''}${lv > Math.max(...fields().map(f => D.maps[f].lv[1])) ? ' 사냥터 없음' : ''}</td></tr>`);
      pts.push({ lv, n, rate }); cum += n;
    }
    const total = l => pts.slice(0, l - 1).reduce((a, p) => a + p.n, 0);
    // 차트 1: 필요 EXP (선) — 만렙 이후는 점선(예상)
    const W = 1100, H = 240, L = 60, R = 16, T = 14, Bt = 28, maxN = pts[MAX - 1].n;
    const x = lv => L + (lv - 1) / (MAX - 1) * (W - L - R), y = v => T + (1 - v / maxN) * (H - T - Bt);
    const path = arr => arr.map((p, i) => `${i ? 'L' : 'M'}${x(p.lv).toFixed(1)},${y(p.n).toFixed(1)}`).join(' ');
    const grid = [0, 0.25, 0.5, 0.75, 1].map(f => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(maxN * f)}" y2="${y(maxN * f)}"/><text x="${L - 6}" y="${y(maxN * f) + 4}" text-anchor="end">${U.fmt(maxN * f)}</text>`).join('');
    const xt = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120].map(l => `<text x="${x(l)}" y="${H - 8}" text-anchor="middle">${l}</text>`).join('');
    const dots = pts.filter(p => p.lv <= cap).map(p => `<circle class="pt" cx="${x(p.lv)}" cy="${y(p.n)}" r="2.5"><title>Lv ${p.lv} → ${U.fmt(p.n)} EXP${p.rate != null ? ` (+${p.rate.toFixed(2)}%)` : ''}</title></circle>`).join('');
    const chart1 = `<svg viewBox="0 0 ${W} ${H}">${grid}<line class="ax" x1="${L}" x2="${W - R}" y1="${H - Bt}" y2="${H - Bt}"/>${xt}
      <path class="ln" d="${path(pts.filter(p => p.lv <= cap))}"/><path class="ln2" d="${path(pts.filter(p => p.lv >= cap))}"/>
      <line class="capl" x1="${x(cap)}" x2="${x(cap)}" y1="${T}" y2="${H - Bt}"/><text x="${x(cap) + 4}" y="${T + 10}" style="fill:#ffd34d">현재 만렙 ${cap}</text>${dots}</svg>`;
    // 차트 2: 증감률 (막대) — 초반 몇 레벨(Lv 2 = +120%)이 축을 독차지하지 않게 40%에서 자르고, 잘린 막대 위에 실제 값을 적는다
    const rTrue = Math.max(...pts.filter(p => p.rate != null).map(p => p.rate)), rmax = Math.min(rTrue, 40), H2 = 170;
    const y2 = v => T + 12 + (1 - Math.min(v, rmax) / rmax) * (H2 - T - 12 - Bt), bw = (W - L - R) / MAX - 1.5;
    const bars = pts.filter(p => p.rate != null).map(p => `<rect class="gbar${p.lv > cap ? ' over' : ''}" x="${x(p.lv) - bw / 2}" y="${y2(p.rate)}" width="${bw}" height="${Math.max(1, H2 - Bt - y2(p.rate))}" rx="1.5"><title>Lv ${p.lv - 1}→${p.lv}: +${p.rate.toFixed(2)}%</title></rect>`).join('');
    const clipped = pts.filter(p => p.rate != null && p.rate > rmax);
    const clipNote = clipped.length ? `<text x="${x(clipped[clipped.length - 1].lv) + 10}" y="${T + 10}">▲ 축 ${rmax}%에서 자름: ${clipped.map(p => `Lv ${p.lv} +${p.rate.toFixed(0)}%`).join(' · ')}</text>` : '';
    const chart2 = `<svg viewBox="0 0 ${W} ${H2}">${[0, 0.5, 1].map(f => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y2(rmax * f)}" y2="${y2(rmax * f)}"/><text x="${L - 6}" y="${y2(rmax * f) + 4}" text-anchor="end">${(rmax * f).toFixed(0)}%</text>`).join('')}${bars}${clipNote}<line class="ax" x1="${L}" x2="${W - R}" y1="${H2 - Bt}" y2="${H2 - Bt}"/>${xt.replace(new RegExp(`y="${H - 8}"`, 'g'), `y="${H2 - 8}"`)}</svg>`;
    const chg = ['base', 'pow', 'add'].some(k => workExp[k] !== BASE_EXP[k]);
    return `<h2>레벨업 필요 경험치 <small>공식: floor(base × Lv^pow + add) — balance.js exp</small></h2>
      <div class="dv-ctrl">base <input type="number" step="0.5" data-dv="exp" data-k="base" value="${workExp.base}"> pow <input type="number" step="0.05" data-dv="exp" data-k="pow" value="${workExp.pow}"> add <input type="number" step="1" data-dv="exp" data-k="add" value="${workExp.add}">
        ${chg ? `<span class="dv-note"><b>시뮬레이션 중</b> (원본 ${BASE_EXP.base} / ${BASE_EXP.pow} / ${BASE_EXP.add}) — 스킬 편집기의 '게임에 테스트 적용'에 함께 포함됩니다</span> <button class="dv-btn" data-dv="expReset">원본으로</button>` : '<span class="dv-note">숫자를 바꾸면 아래 표·그래프가 바로 다시 계산됩니다 (원본 파일은 안 바뀜)</span>'}</div>
      <div class="dv-row"><div class="dv-card kpi"><small>Lv 1 → ${cap} 누적</small><b>${U.fmt(total(cap))}</b><em>EXP</em></div><div class="dv-card kpi"><small>Lv 1 → 120 누적</small><b>${U.fmt(total(120))}</b><em>최종 목표</em></div>
        <div class="dv-card kpi"><small>Lv ${cap - 1}→${cap} 필요</small><b>${U.fmt(needExp(cap))}</b><em>현재 만렙 직전</em></div><div class="dv-card kpi"><small>평균 증감률 (2~${cap})</small><b>${(pts.slice(1, cap).reduce((a, p) => a + p.rate, 0) / (cap - 1)).toFixed(2)}%</b><em>레벨마다 늘어나는 비율</em></div></div>
      <h2>필요 EXP 곡선 <small>실선 = 현재 만렙까지 · 점선 = 만렙 이후 예상 · 점에 마우스를 올리면 값</small></h2><div class="dv-card ch">${chart1}</div>
      <h2>증감률 <small>전 레벨 대비 필요 EXP가 몇 % 늘었나</small></h2><div class="dv-card ch">${chart2}</div>
      <h2>레벨별 표 <small>필요 처치 수 = 필요 EXP ÷ 권장 사냥터 일반 몬스터 평균 EXP (레벨 차 패널티 반영)</small></h2>
      <div class="dv-card"><table class="dv-t"><thead><tr><th>Lv</th><th>다음 레벨 필요 EXP</th><th>누적 EXP</th><th>증감률</th><th class="l">권장 사냥터</th><th>몹 평균 EXP</th><th>필요 처치 수</th><th class="l">비고</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  };

  // ---------- 7) 보스 밸런스랩 (bosssim.js · DIR-005) ----------
  const bossCache = {};
  const dtag = m => `<span class="dtag" style="color:${D.bosses.difficulties[m].color};border-color:${D.bosses.difficulties[m].color}">${esc(D.bosses.difficulties[m].name)}</span>`;
  const itemName = dr => dr.group ? (D.items.groups[dr.group] || {}).name || dr.group : (D.items.list[dr.item] || {}).name || dr.item;
  VIEWS.boss = () => {
    if (!BW.bossSim) return '<p class="dv-note">src/dev/bosssim.js를 불러오지 못했습니다</p>';
    const BD = D.bosses, T = BD.simTarget, up = opt.bossUp || T.uptime;
    const res = bossCache[up] = bossCache[up] || BW.bossSim.all({ uptime: up });
    const vcls = v => v.startsWith('적정') ? 'ok' : v === '쉬움' ? 'easy' : v === '어려움' ? 'hard' : 'bad';
    const rows = res.rows.map(r => {
      const k = r.bid + ':' + r.mode, open = opt.bossOpen === k;
      const det = open ? `<tr class="det"><td colspan="12"><table class="dv-t"><thead><tr><th class="l">직업 (Lv ${r.lv})</th><th>전투력</th><th>최대 HP</th><th class="l">주력 스킬</th><th>DPS</th><th>해방 중 DPS</th><th>처치</th><th>해방</th><th>받는 피해</th><th>한 방 최대</th><th>목표 맞춤 HP</th></tr></thead><tbody>${Object.entries(r.jobs).map(([j, x]) => `<tr><td class="l">${esc(D.jobs[j].name)}</td><td class="num">${U.fmt(x.cp)}</td><td class="num">${U.fmt(x.maxHp)}</td><td class="l">${esc(x.skill || '-')}</td><td class="num">${U.fmt(x.dps)}</td><td class="num">${U.fmt(x.dpsLib)}</td><td class="num">${x.ttk}초</td><td class="num">${x.libs}회</td><td class="num">${x.taken}×</td><td class="num">${x.maxHitPct}%</td><td class="num">${U.fmt(x.recHp)}</td></tr>`).join('')}</tbody></table></td></tr>` : '';
      return `<tr class="click ${open ? 'open' : ''}" data-dv="bossRow" data-k="${k}"><td class="l"><b>${esc(r.name)}</b></td><td class="l">${dtag(r.mode)}</td><td class="num">${r.minLv}</td><td class="num">${U.fmt(r.hp)}</td><td class="num">${r.def} · ${Math.round(r.defRate * 100)}%</td><td class="num">${r.atk}</td>
        <td class="num"><b>${r.ttkAvg}초</b> <small class="muted">(${r.ttkMin}~${r.ttkMax})</small> / ${r.target}</td><td class="num">${r.takenAvg}× / ${r.takenTarget}×</td><td class="num">${r.maxHitPct}%</td><td><span class="vd ${vcls(r.verdict)}">${esc(r.verdict)}</span></td><td class="num">${U.fmt(r.recHp)}</td><td class="l">${r.curve.slice(1).map(c => `Lv${c.lv} → ${c.ttk}초`).join(' · ') || '-'}</td></tr>${det}`;
    }).join('');
    const cards = Object.entries(BD.list).map(([bid, B0]) => {
      const modes = (B0.modeOrder || Object.keys(B0.modes)).map(m => [m, B0.modes[m]]).map(([m, M]) => `${dtag(m)} <small>Lv ${M.minLv}+ · HP ${U.fmt(M.hp)}${M.timeLimitSec ? ` · 제한 ${M.timeLimitSec / 60}분` : ''}${M.labLock ? ' · <b class="gold" title="balance_lab --apply가 건드리지 않음 (운영자 지정값)">🔒 운영자 지정 HP</b>' : ''}</small>`).join(' &nbsp; ')
        + (B0.modeOrder ? `<br><small class="muted">열리는 순서: ${B0.modeOrder.map(m => BD.difficulties[m].name).join(' → ')} (앞 난이도 1번 클리어)</small>` : '');
      const A = B0.aura, md = B0.medal && D.medals.list.find(x => x.id === B0.medal);
      const auraB = A ? `<b class="h">방 전체 디버프 (맵 효과)</b><ul><li><span style="color:${A.color}">${A.icon} <b>${esc(A.name)}</b></span> — ${esc(A.desc)}</li><li><span style="color:${A.corrupt.color}">${A.corrupt.icon} <b>${esc(A.corrupt.name)}</b></span> — ${esc(A.corrupt.desc)}</li><li>🔥 <b>${esc(A.cleanse.name)}</b> — ${esc(A.cleanse.desc)}</li></ul>` : '';
      const medalB = md ? `<b class="h">처치 훈장</b><ul><li><b>${esc(md.name)}</b> — ${Object.entries(md.stats || {}).map(([k, v]) => ui.statLine(k, v)).join(' · ')}</li></ul>` : '';
      const gm = B0.gimmicks.map(g => `<li><b>${esc(g.name)}</b>${g.modes ? ` <small class="muted">(${g.modes.map(m => BD.difficulties[m].name).join('/')} 전용)</small>` : ''}${g.minHpPct ? ` <small class="muted">HP ${g.minHpPct}% 이하</small>` : ''} — ${esc(g.desc)}${g.debuff ? ` → <span style="color:${B0.debuffs[g.debuff].color}">${esc(B0.debuffs[g.debuff].name)}</span>` : ''}</li>`).join('');
      const db = Object.values(B0.debuffs).map(d => `<li><span style="color:${d.color}">${d.icon} <b>${esc(d.name)}</b></span> — ${esc(d.desc)}</li>`).join('');
      const dropT = `<table class="dv-t"><thead><tr><th class="l">드랍 (부위별 30% 미만)</th>${Object.keys(B0.modes).map(m => `<th>${esc(BD.difficulties[m].name)}</th>`).join('')}</tr></thead><tbody>${
        [...new Set(Object.values(B0.modes).flatMap(M => M.drops.map(dr => dr.group || dr.item)))].map(key => `<tr><td class="l">${esc(itemName(key.startsWith('wpn_') ? { group: key } : { item: key }))}</td>${Object.values(B0.modes).map(M => { const dr = M.drops.find(x => (x.group || x.item) === key); return `<td class="num ${dr && dr.chance >= 0.3 && dr.chance < 1 ? 'down' : ''}">${dr ? (dr.chance >= 1 ? '확정' : Math.round(dr.chance * 1000) / 10 + '%') + (dr.n > 1 ? ' ×' + dr.n : '') : '-'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
      const qs = B0.quests.map(q => `<li>${dtag(q.mode)} <b>${esc(q.title)}</b> — ${esc(q.desc)} · 보상 ${U.fmt(q.reward.steel || 0)} 스틸${(q.reward.items || []).map(it => ` · ${esc((D.items.list[it.id] || {}).name || it.id)} ×${it.n}`).join('')}</li>`).join('');
      return `<div class="dv-card boss-c" style="border-color:${B0.color}55"><h3 style="color:${B0.color}">${esc(B0.name)} <small>${esc(B0.title)} · 원정대장 바르크에게서 입장 · 하루 ${BD.dailyEntries}회 · 기본 제한 ${BD.timeLimitSec / 60}분</small></h3>
        <p class="dv-note">${esc(B0.lore)}<br>${modes}<br>분노: HP ${B0.enrage.hpPct}% 이하 → 공격 ×${B0.enrage.atkMult} — "${esc(B0.enrage.msg)}"</p>
        <div class="boss-g"><div><b class="h">기믹 (공격 패턴)</b><ul>${gm}</ul><b class="h">디버프 ${Object.keys(B0.debuffs).length}개 (5개 이내)</b><ul>${db}</ul>${auraB}</div>
        <div>${dropT}<b class="h">보스 전용 퀘스트</b><ul>${qs}</ul>${medalB}</div></div></div>`;
    }).join('');
    return `<h2>보스 밸런스랩 <small>${esc(T.note)} · 해방 포함 · 행을 누르면 직업별 상세</small></h2>
      <p class="dv-note">판정 기준: <b>처치 시간</b>이 목표(이지 ${T.ttkSec.easy} · 하드 ${T.ttkSec.hard} · 익스트림 ${T.ttkSec.extreme} · 저주 ${T.ttkSec.curse}${T.ttkSec.trial ? ` · 시련 ${T.ttkSec.trial}` : ''}초)의 0.75~1.1배면 <b>적정(힘겹게)</b> · 받는 피해는 최대 HP 몇 배를 물약으로 버텨야 하는지<br>
      '목표 맞춤 HP' = 이 조건에서 직업 평균 처치 시간이 목표와 같아지는 보스 HP → src/data/bosses.js의 hp에 넣으면 됩니다 (/시뮬레이션_밸런스랩 이 대시보드에도 기록)</p>
      <div class="dv-ctrl">딜 가동률 (보스 앞에서 실제로 때리는 시간 비율) ${[0.5, 0.65, 0.8].map(v => `<button class="dv-btn ${up === v ? 'pri' : ''}" data-dv="bossUp" data-v="${v}">${Math.round(v * 100)}%${v === T.uptime ? ' (기준)' : ''}</button>`).join('')}</div>
      <div class="dv-card"><table class="dv-t bosst"><thead><tr><th class="l">보스</th><th class="l">난이도</th><th>최소 Lv</th><th>HP</th><th>방어 · 방어율</th><th>공격</th><th>처치 시간 / 목표</th><th>받는 피해 / 목표</th><th>한 방 최대</th><th>판정</th><th>목표 맞춤 HP</th><th class="l">레벨 오르면</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${cards}`;
  };

  // ---------- 8) 펫 · 개발자 특전 (pets.js · secrets.js) ----------
  // ---------- ✨ 스킬 이펙트 (DIR-021) ----------
  //   게임을 iframe으로 띄워(index.html?test&fxlab) 직업별 임시 캐릭터(Lv 150 · 3차 · 스킬 만렙)가 허수아비에게 스킬을 쓴다
  //   ?test 라 운영자 세이브와 다른 칸 → 실제 캐릭터는 건드리지 않음 · 리버전 1 = 지금까지의 디자인 보관본(src/data/skillfx_rev1.js)
  const FORM_KO = { melee: '근접', projectile: '투사체', dash: '돌진', area: '범위', pillar: '위·아래 층', channel: '키다운', install: '설치형', hyper: '하이퍼', buff: '버프' };
  VIEWS.fx = () => {
    const j = opt.fxJob, list = D.skills[j].filter(x => x.type !== 'passive');
    const byTier = [0, 1, 2, 3].map(t => {
      const L = list.filter(x => x.tier === t); if (!L.length) return '';
      return `<div class="fx-tier"><b>${t ? t + '차' : '초보'}</b>${L.map(x => `<button class="dv-btn ${opt.fxLast === x.id ? 'pri' : ''}" data-dv="fxCast" data-id="${x.id}" title="${esc(x.desc || '')}">${esc(x.name)} <em class="pend">${FORM_KO[x.form || x.type] || ''}</em></button>`).join('')}</div>`;
    }).join('');
    const src = `index.html?test&fxlab&job=${j}&rev=${opt.fxRev}`;
    return `<h2>스킬 이펙트 열람 <small>직업을 고르고 스킬 버튼을 누르면 오른쪽 게임 화면에서 바로 써 봅니다 · 키다운은 2.2초 누르고 있기</small></h2>
      <div class="dv-ctrl">직업 ${JOBS.map(x => `<button class="dv-btn ${x === j ? 'pri' : ''}" data-dv="fxJob" data-j="${x}">${esc(D.jobs[x].name)}</button>`).join('')}
        &nbsp; 디자인 <button class="dv-btn ${opt.fxRev === 1 ? 'pri' : ''}" data-dv="fxRev" data-v="1">리버전 1 (보관본 · ~0.2.14)</button><button class="dv-btn ${opt.fxRev === 2 ? 'pri' : ''}" data-dv="fxRev" data-v="2">현재 (스타일 2 · 0.2.15)</button>
        <span class="dv-note" id="fx-st">게임 불러오는 중…</span></div>
      <div class="fx-wrap"><div class="fx-side">${byTier}
        <p class="dv-note">리버전 1 = DIR-011~020 이펙트를 그대로 얼려 둔 것 (src/data/skillfx_rev1.js). 이펙트 교체를 요청하실 때 '리버전 1 / 현재' 중 기준을 알려 주시면 됩니다.<br>3차 스킬의 큰 그림(키다운 · 설치 · 하이퍼)은 리버전 1 이후에 새로 생긴 것이라 두 디자인 모두에서 같은 모양으로 나옵니다 — 덧칠(히트스톱 · 섬광 · 불꽃 줄기 · 번짐)만 달라집니다.</p></div>
        <iframe id="fx-frame" src="${src}" title="스킬 이펙트 실험실"></iframe></div>`;
  };
  const fxSend = m => { const f = document.getElementById('fx-frame'); if (f && f.contentWindow) f.contentWindow.postMessage(Object.assign({ to: 'fxlab' }, m), '*'); };
  window.addEventListener('message', e => {
    const d = e.data || {}; if (d.from !== 'fxlab') return;
    const el = document.getElementById('fx-st'); if (!el) return;
    if (d.cmd === 'ready') el.textContent = `준비 완료 — ${D.jobs[d.job].name} Lv 150 · 3차 · 스킬 만렙`;
    if (d.cmd === 'cast') el.textContent = `▶ ${d.name}`;
    if (d.cmd === 'rev') el.textContent = d.rev === 1 ? '리버전 1 디자인으로 보는 중' : '현재 디자인(스타일 2)으로 보는 중';
  });

  VIEWS.pets = () => {
    const P = D.pets, G = P.grades, S = BW.devSecrets || { perks: [], pets: [] };
    const code = n => (S.pets.find(x => x.n === n) || {}).code || '?';
    const rows = P.list.map(p => {
      const g = G[p.grade];
      const st = Object.entries(p.stats || {}).map(([k, v]) => ui.statLine(k, v)).join(' · ') || '<span class="muted">능력치 없음 (줍기 전용)</span>';
      return `<tr><td class="num">${p.id}</td><td class="l">${img('pet_' + p.id, 'spr pet')} <b style="color:${g.color}">${esc(p.name)}</b> <small class="muted">${esc(p.species)}</small></td><td class="l"><span style="color:${g.color}">${esc(g.name)}</span></td><td class="l">${st}${p.passive ? `<br><span class="gold">★ ${esc(p.passive.name)}</span> <small class="muted">${esc(p.passive.desc || '')}</small>` : ''}</td><td class="num">${g.pickupRange}px · ×${p.moveSpeed}</td><td class="l"><code class="code">${esc(code(p.id))}</code></td></tr>`;
    }).join('');
    const gradeRows = Object.entries(G).map(([k, g]) => `<tr><td class="l"><b style="color:${g.color}">${esc(g.name)}</b></td><td class="num">${g.rate}%</td><td class="num">${P.summon.pityRates[k] != null ? P.summon.pityRates[k] + '%' : '-'}</td><td class="num">${P.list.filter(p => p.grade === k).length}종</td><td class="num">${g.pickupRange}px</td><td class="l">${g.attack ? `내 공격력 ${Math.round(g.attack.mult * 100)}% × ${g.attack.targets}마리 · ${g.attack.every}초마다 · 사거리 ${g.attack.range}` : '<span class="muted">-</span>'}</td><td class="l">${P.fuse.steps[k] ? `3마리 → ${esc(G[P.fuse.steps[k].to].name)} · 성공 ${P.fuse.steps[k].rate}% · ${U.fmt(P.fuse.steps[k].cost)} 스틸` : '-'}</td></tr>`).join('');
    const legUp = ['legendary', 'mystic', 'ancient'].reduce((a, k) => a + G[k].rate, 0);
    const perkRows = S.perks.map(p => `<tr><td class="l"><b>${esc(p.name)}</b><br><small class="muted">${esc(p.desc)}</small></td><td class="l"><code class="code">${esc(p.code)}</code></td></tr>`).join('')
      // 게임 데이터에는 있는데 잠금 파일(secrets.js)에는 아직 없는 특전 — 운영자 마스터 비밀번호로 다시 잠가야 원문이 보인다 (DIR-019)
      + D.perks.list.filter(p => p.codeSha && !S.perks.some(x => x.id === p.id || x.name === p.name)).map(p => `<tr class="pend"><td class="l"><b>${esc(p.name)}</b>${p.dev ? ' <span class="tg">개발자</span>' : ''}<br><small class="muted">${esc(p.desc)}</small></td><td class="l"><span class="muted">🔒 잠금 파일에 아직 없음 — 운영자 보관 (tools/seal.py로 다시 잠그면 표시)</span></td></tr>`).join('');
    return `<h2>개발자 특전 비밀번호 <small>게임 우상단 '특전' → 입력 · 게임 파일에는 지문(SHA-256)만 있고 원문은 이 페이지(잠금)에만</small></h2>
      <div class="dv-card"><table class="dv-t"><thead><tr><th class="l">특전</th><th class="l">비밀번호</th></tr></thead><tbody>${perkRows}
        <tr><td class="l"><b>오늘의 특전</b><br><small class="muted">${esc(D.perks.daily.prompt)}</small></td><td class="l"><code class="code">${esc(BW.sys.perks.today())}</code> <small class="muted">(오늘 날짜 · 매일 바뀜)</small></td></tr></tbody></table></div>
      <h2>펫 수령 코드 <small>마스터키 = 15종 전부 · 마스터키 + 번호 = 그 펫 1마리 (캐릭터마다 1회)</small></h2>
      <div class="dv-card"><p class="dv-note">마스터키: <code class="code big">${esc(S.petMaster || '?')}</code></p>
        <table class="dv-t"><thead><tr><th>번호</th><th class="l">펫</th><th class="l">등급</th><th class="l">능력치 · 패시브</th><th>줍기 범위 · 속도</th><th class="l">수령 코드</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h2>소환 · 합성 확률표 <small>게임 안 펫 조련사 루루 '확률' 탭에 같은 표 공개 (확률형 아이템 표시 의무)</small></h2>
      <div class="dv-card"><table class="dv-t"><thead><tr><th class="l">등급</th><th>소환 확률</th><th>천장 확률</th><th>종류</th><th>줍기 범위</th><th class="l">자동 공격 (DIR-020)</th><th class="l">합성</th></tr></thead><tbody>${gradeRows}</tbody></table>
        <p class="dv-note">1회 ${U.fmt(P.summon.single.steel)} 스틸 또는 소환권 ${P.summon.single.ticket}장 · 10+1회 ${U.fmt(P.summon.ten.steel)} 스틸 또는 소환권 ${P.summon.ten.ticket}장 (마지막 1회 에픽 이상 확정)<br>
        레전더리 이상 확률 ${legUp.toFixed(2)}% → 평균 ${Math.round(100 / legUp)}회에 1마리 · 천장 ${P.summon.pity}회 (그 안에 없으면 다음 소환 확정)<br>
        소환권 획득처: 보스 원정 드랍·보스 퀘스트·오늘의 토벌 · 과금 메모: 크리스탈 ${P.monetize.ticketCrystal}개 = 소환권 1장 (아직 미판매) · 펫 스킨이 1순위 상품</p></div>`;
  };

  // ---------- 6) 스킬 편집기 (DIR-005: 왼쪽 '현재' · 오른쪽 '변경 후' · 직업별 리버전 누적) ----------
  // 흐름: 오른쪽 숫자 수정 → 우상단 '밸런스 조정' → 그 직업의 리버전(r1, r2 …) 자동 생성 → "업데이트 미결 걸어둘까요?"
  //       직업마다 '미결' 리버전을 하나씩 고른다 (검사 r4 · 법사 r2 · 도적은 예전 r1로 되돌리기 · 궁수는 파일 그대로 …)
  //       미결 합본 → 게임에 테스트 적용 / skills.js 내보내기
  // 저장: localStorage 'bw_dev_revs' (리버전 목록) · 'bw_dev_draft' (아직 리버전으로 안 만든 편집 중 숫자)
  const KEY_LABEL = { dmg: '데미지 배율', dmgPerLv: '레벨당 배율', hits: '타격 수', targets: '최대 대상', pierce: '관통', range: '사거리', speed: '투사체 속도', dash: '돌진 거리', mp: 'MP', cd: '쿨타임(초)', duration: '지속(초)', maxLv: '최대 레벨', unlockLv: '배우는 Lv' };
  const EFF_LABEL = { defPct: '받는 피해 감소%', atkPct: '공격력%', critAdd: '치명타 확률%p', speedPct: '이동속도%', jumpPct: '점프력%', manaGuard: 'MP 보호%', hpPct: '최대 HP%', mpPct: '최대 MP%', defFlat: '방어력', dist: '앞으로 이동(px)', up: '위로 순간이동(px)', airPow: '2단 점프 힘' };
  const NUM_KEYS = ['dmg', 'dmgPerLv', 'hits', 'targets', 'pierce', 'range', 'speed', 'dash', 'mp', 'cd', 'duration', 'maxLv', 'unlockLv'];
  const GROUPS = [['buff', '버프'], ['buffPerLv', '레벨당 버프'], ['passive', '패시브'], ['passivePerLv', '레벨당 패시브'], ['move', '이동기']];
  const getP = (s, path) => path.split('.').reduce((o, k) => o == null ? undefined : o[k], s);
  const byId = (list, id) => (list || []).find(s => s.id === id);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const numPaths = (b, s) => {
    const paths = NUM_KEYS.filter(k => s[k] != null || b[k] != null);
    GROUPS.forEach(([g]) => Object.keys(Object.assign({}, b[g] || {}, s[g] || {})).forEach(k => { const p = g + '.' + k; if (typeof getP(s, p) === 'number' || typeof getP(b, p) === 'number') paths.push(p); }));
    return paths;
  };
  // 한 직업의 스킬 목록 두 개 비교 → 바뀐 숫자 글
  function diffSkills(j, baseList, newList) {
    const out = [];
    newList.forEach(s => {
      const b = byId(baseList, s.id); if (!b) return;
      numPaths(b, s).forEach(p => {
        const ov = getP(b, p), nv = getP(s, p); if (ov === nv) return;
        const [g, k] = p.split('.'), lab = k ? `${GROUPS.find(x => x[0] === g)[1]} ${EFF_LABEL[k] || k}` : (KEY_LABEL[p] || p);
        out.push({ job: j, id: s.id, text: `${D.jobs[j].name} · ${s.name}: ${lab} ${ov == null ? '없음' : ov} → ${nv}` });
      });
    });
    return out;
  }
  const expDiffs = () => ['base', 'pow', 'add'].filter(k => workExp[k] !== BASE_EXP[k]).map(k => ({ job: null, text: `경험치 공식 ${k}: ${BASE_EXP[k]} → ${workExp[k]}` }));
  // 리버전
  const REV_KEY = 'bw_dev_revs', DRAFT_KEY = 'bw_dev_draft';
  const loadJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  let revs = loadJ(REV_KEY, {});                       // 직업 → { list: [{ no, at, memo, base, skills, changes }], pending: 번호 | null }
  JOBS.forEach(j => { revs[j] = revs[j] || { list: [], pending: null }; });
  const saveRevs = () => localStorage.setItem(REV_KEY, JSON.stringify(revs));
  const revOf = (j, no) => revs[j].list.find(r => r.no === no);
  // 리버전 → 그 직업 스킬 전체 (파일 원본 위에 리버전 값을 id로 덮어씀 → 나중에 스킬이 추가돼도 안전)
  function compose(j, rev) { return BASE_SKILLS[j].map(s => clone((rev && byId(rev.skills, s.id)) || s)); }
  const pendingSkills = j => compose(j, revs[j].pending ? revOf(j, revs[j].pending) : null);
  function pendingDiffs() { let out = []; JOBS.forEach(j => { const p = revs[j].pending; if (p) out = out.concat(diffSkills(j, BASE_SKILLS[j], pendingSkills(j)).map(d => Object.assign(d, { rev: p }))); }); return out; }
  // 편집 중 숫자: 저장된 초안 → 없으면 미결 리버전 → 없으면 파일 원본
  const draft = loadJ(DRAFT_KEY, {});
  work = {};
  JOBS.forEach(j => { work[j] = draft[j] ? compose(j, { skills: draft[j] }) : pendingSkills(j); });
  if (!Object.keys(draft).length && !JOBS.some(j => revs[j].list.length))         // 예전 편집기(테스트 패치)에만 있던 수정값 가져오기
    Object.entries(patch.skills || {}).forEach(([job, list]) => list.forEach(ps => { const i = (work[job] || []).findIndex(s => s.id === ps.id); if (i >= 0) work[job][i] = clone(ps); }));
  const saveDraft = () => { const o = {}; JOBS.forEach(j => { o[j] = work[j]; }); localStorage.setItem(DRAFT_KEY, JSON.stringify(o)); };
  function diffList() { let out = []; JOBS.forEach(j => { out = out.concat(diffSkills(j, BASE_SKILLS[j], work[j])); }); return out.concat(expDiffs()); }
  const fmtT = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

  // 레벨표: base를 주면 '현재'와 다른 칸을 노랗게
  function lvRows(s) {
    const max = Math.max(1, s.maxLv), lvs = Array.from({ length: max }, (_, i) => i + 1), rows = [];
    if (s.type === 'attack') {
      rows.push(['데미지 %', lvs.map(l => Math.round((s.dmg + (s.dmgPerLv || 0) * (l - 1)) * 100))]);
      if ((s.hits || 1) > 1) rows.push([`× ${s.hits}타 합계 %`, lvs.map(l => Math.round((s.dmg + (s.dmgPerLv || 0) * (l - 1)) * 100 * s.hits))]);
    }
    const grp = s.type === 'buff' ? ['buff', 'buffPerLv'] : s.type === 'passive' ? ['passive', 'passivePerLv'] : null;
    if (grp) Object.entries(s[grp[0]] || {}).forEach(([k, v]) => rows.push([EFF_LABEL[k] || k, lvs.map(l => +(v + ((s[grp[1]] || {})[k] || 0) * (l - 1)).toFixed(2))]));
    return { lvs, rows };
  }
  function lvTable(s, base) {
    const { lvs, rows } = lvRows(s); if (!rows.length) return '';
    const br = base ? lvRows(base).rows : null;
    return `<table class="dv-t lvt"><thead><tr><th class="l">스킬 레벨</th>${lvs.map(l => `<th>${l}</th>`).join('')}</tr></thead><tbody>${rows.map(([n, vals], ri) => `<tr><td class="l">${esc(n)}</td>${vals.map((v, ci) => `<td class="num ${br && (!br[ri] || br[ri][1][ci] !== v) ? 'chg' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  VIEWS.skills = () => {
    const j = opt.skJob, cur = BASE_SKILLS[j], list = work[j], R = revs[j];
    const last = R.list[R.list.length - 1];
    const edits = diffSkills(j, cur, list);
    const dirty = last ? !same(compose(j, last), list) : edits.length > 0;
    const match = R.list.slice().reverse().find(r => same(compose(j, r), list));
    const pend = pendingDiffs(), pendJobs = JOBS.filter(x => revs[x].pending);
    const jobBtns = JOBS.map(x => { const p = revs[x].pending; return `<button class="dv-btn ${x === j ? 'pri' : ''}" data-dv="skjob" data-j="${x}">${esc(D.jobs[x].name)}${p ? ` <em class="pend">r${p} 미결</em>` : ''}</button>`; }).join('');
    // 직업별 미결 현황
    const pendRow = JOBS.map(x => { const p = revs[x].pending, n = p ? diffSkills(x, BASE_SKILLS[x], pendingSkills(x)).length : 0; return `<span class="pchip ${p ? 'on' : ''}"><b>${esc(D.jobs[x].name)}</b> ${p ? `r${p} 미결 · ${n}건` : '파일 그대로'}</span>`; }).join('');
    // 리버전 목록 (최신이 위)
    const revRows = R.list.slice().reverse().map(r => {
      const isP = R.pending === r.no, n = diffSkills(j, cur, compose(j, r)).length;
      return `<tr class="${isP ? 'pend' : ''}"><td class="l"><b>r${r.no}</b>${isP ? ' <em class="pend">미결</em>' : ''}${match && match.no === r.no ? ' <small class="muted">= 편집 중</small>' : ''}</td><td>${fmtT(r.at)}</td><td>${esc(r.base || '')}</td>
        <td title="${esc((r.changes || []).join('\n'))}">${n}건</td><td class="l"><input class="memo" data-dv="revMemo" data-no="${r.no}" value="${esc(r.memo || '')}" placeholder="메모 (예: 검사 보스딜 상향)"></td>
        <td class="l"><button class="dv-btn" data-dv="revLoad" data-no="${r.no}">편집으로 불러오기</button> <button class="dv-btn ${isP ? 'on' : ''}" data-dv="revPend" data-no="${r.no}">${isP ? '미결 해제' : '미결 걸기'}</button> <button class="dv-btn warn" data-dv="revDel" data-no="${r.no}">삭제</button></td></tr>`;
    }).join('');
    const baseRow = `<tr class="${R.pending ? '' : 'pend'}"><td class="l"><b>r0</b> 파일 원본${R.pending ? '' : ' <em class="pend">적용</em>'}</td><td>-</td><td>${esc(BW.VERSION)}</td><td>0건</td><td class="l muted">src/data/skills.js 지금 값</td>
      <td class="l"><button class="dv-btn" data-dv="revBase">편집으로 불러오기</button> <button class="dv-btn" data-dv="pendNone" ${R.pending ? '' : 'disabled'}>미결 없음 (파일 그대로)</button></td></tr>`;
    // 스킬 한 줄 = 왼쪽 현재 · 오른쪽 변경 후
    const rows = list.map((s, i) => {
      const b = byId(cur, s.id) || s;
      const ro = sk => NUM_KEYS.filter(k => sk[k] != null).map(k => `<label>${KEY_LABEL[k]} <b class="v">${sk[k]}</b></label>`).join('')
        + GROUPS.filter(([g]) => sk[g]).map(([g, n]) => { const e = Object.entries(sk[g]).filter(([, v]) => typeof v === 'number'); return e.length ? `<span class="grp">${n}</span>${e.map(([k, v]) => `<label>${EFF_LABEL[k] || k} <b class="v">${v}</b></label>`).join('')}` : ''; }).join('');
      const inp = (path, val, base) => {
        const chg = val !== base, pct = chg && typeof base === 'number' && base ? Math.round((val - base) / Math.abs(base) * 100) : null;
        return `<input type="number" step="any" data-dv="sk" data-i="${i}" data-p="${path}" value="${val}" class="${chg ? 'chg' : ''}" title="현재: ${base}">${pct != null ? `<em class="dl ${pct > 0 ? 'up' : 'down'}">${pct > 0 ? '+' : ''}${pct}%</em>` : ''}`;
      };
      const ed = NUM_KEYS.filter(k => s[k] != null).map(k => `<label>${KEY_LABEL[k]} ${inp(k, s[k], b[k])}</label>`).join('')
        + GROUPS.filter(([g]) => s[g]).map(([g, n]) => { const e = Object.entries(s[g]).filter(([, v]) => typeof v === 'number'); return e.length ? `<span class="grp">${n}</span>${e.map(([k, v]) => `<label>${EFF_LABEL[k] || k} ${inp(g + '.' + k, v, getP(b, g + '.' + k))}</label>`).join('')}` : ''; }).join('');
      const type = s.type === 'move' ? '이동기' : s.maxLv === 0 ? '기본' : s.type === 'buff' ? '버프' : s.type === 'passive' ? '패시브' : '공격';
      const chg = !same(s, b);
      return `<div class="sk2 ${chg ? 'chg' : ''}">
        <div class="sk2-h"><span class="icon">${ui.skillIcon(s.id, s.name.slice(0, 2))}</span><div><h3>${esc(s.name)} <small>${s.id} · ${type} · ${s.slot ? '키 ' + esc(BW.sys.input.keyName(s.slot)) : s.type === 'move' ? 'Shift / ←← →→ / 공중 ↑' : '자동 적용'} · ${s.tier ? s.tier + '차' : '초보자'} · Lv ${s.unlockLv}부터${chg ? ' · <b style="color:var(--gold)">변경됨</b>' : ''}</small></h3><p class="dv-note" style="margin:0">${esc(s.desc)}</p></div></div>
        <div class="sk2-l"><div class="dv-ed ro">${ro(b)}</div>${lvTable(b)}</div>
        <div class="sk2-r"><div class="dv-ed">${ed}</div>${lvTable(s, b)}</div></div>`;
    }).join('');
    const notes = pend.map(d => `- [r${d.rev}] ${d.text}`).concat(expDiffs().map(d => '- ' + d.text)).join('\n');
    return `<div class="sk-top"><h2>스킬 밸런스 편집기 <small>왼쪽 = 현재 (게임 파일) · 오른쪽 = 변경 후 (편집) · 직업별 리버전 누적</small></h2>
        <span class="sk-state">${dirty ? `<b class="warn">● 리버전 안 만든 수정 있음 (현재 대비 ${edits.length}건)</b>` : match ? `편집 중 = r${match.no}` : '편집 중 = 파일 원본'}</span>
        <button class="dv-btn pri big" data-dv="revMake" title="오른쪽 숫자로 ${esc(D.jobs[j].name)} 리버전을 만든다">⚖ 밸런스 조정</button></div>
      <p class="dv-note">① 직업을 고르고 오른쪽 <b>변경 후</b> 숫자를 고칩니다 (노란 칸 = 현재와 다름 · 옆 %는 증감)<br>
      ② 우상단 <b>⚖ 밸런스 조정</b> → 그 직업 리버전(r1, r2 …)이 자동으로 쌓이고 "이 기능으로 업데이트 미결 걸어둘까요?"를 묻습니다<br>
      ③ 직업마다 미결 리버전을 따로 고릅니다 — 예) 검사·법사는 새 리버전, 도적은 예전 r1로 되돌리기, 궁수는 파일 그대로<br>
      ④ <b>미결 합본</b>을 게임에 테스트 적용 → 게임 새로고침으로 확인 → skills.js 내보내기 (또는 Claude에게 "미결 리버전 반영해 줘")<br>
      ※ 리버전은 이 브라우저에 저장됩니다 → 다른 PC로 옮기거나 백업하려면 '리버전 백업 내보내기'</p>
      <div class="dv-ctrl">${jobBtns}</div>
      <h2>업데이트 미결 현황 <small>다음 업데이트에 들어갈 직업별 리버전</small></h2>
      <div class="dv-card"><div class="pchips">${pendRow}</div>
        <div class="dv-ctrl" style="margin:10px 0 0">
        <button class="dv-btn pri" data-dv="apply" ${pend.length || expDiffs().length ? '' : 'disabled title="미결 리버전이 없습니다"'}>미결 합본 게임에 테스트 적용 (${pendJobs.length}직업 · ${pend.length}건)</button>
        <button class="dv-btn ${patch.on ? 'on' : ''}" data-dv="patchOff" ${patch.on ? '' : 'disabled'}>${patch.on ? '테스트 적용 끄기' : '테스트 적용 꺼짐'}</button>
        <button class="dv-btn" data-dv="export">skills.js 내보내기 (미결 합본)</button>
        <button class="dv-btn" data-dv="revExport">리버전 백업 내보내기</button>
        <button class="dv-btn" data-dv="revImport">백업 가져오기</button><input type="file" id="rev-file" accept=".json" style="display:none"></div></div>
      <h2>${esc(D.jobs[j].name)} 리버전 기록 <small>누적 관리 · 어떤 리버전이든 다시 불러오거나 미결로 걸 수 있음 (구버전 롤백)</small></h2>
      <div class="dv-card"><table class="dv-t revt"><thead><tr><th class="l">리버전</th><th>만든 때</th><th>기준 빌드</th><th>현재 대비</th><th class="l">메모</th><th class="l">관리</th></tr></thead><tbody>${revRows}${baseRow}</tbody></table></div>
      <div class="sk2-cols"><div>현재 · 게임 파일 <small>src/data/skills.js (${esc(BW.VERSION)})</small></div><div>변경 후 · 편집 중 <small>${dirty ? '리버전 안 만든 수정 있음' : match ? '= r' + match.no : '= 파일 원본'}</small> <button class="dv-btn" data-dv="revBase" style="margin-left:auto">편집 내용 버리기 (현재로)</button></div></div>
      ${rows}
      <h2>변경 내역 · 패치노트 <small>미결 합본 기준 · CHANGELOG.md '밸런스' 칸에 그대로 붙여 넣기</small></h2>
      <div class="dv-card">${pend.length ? `<ul class="diff">${pend.map(d => `<li><b class="rv">r${d.rev}</b> ${esc(d.text).replace(/ → (.*)$/, ' → <b>$1</b>')}</li>`).join('')}</ul>` : '<p class="dv-note">미결 리버전이 없습니다</p>'}
        <textarea class="dv-out" readonly>${esc(notes)}</textarea></div>`;
  };

  // skills.js 파일 내용 만들기 (원본과 같은 모양: 한 줄 = 스킬 하나, 주석은 줄 맨 앞) — 미결 합본
  const SKILLS_HEADER = `// =============================================================
// skills.js — 직업별 스킬 (기본공격 · 액티브 · 버프 · 1차 액티브 · 1차 패시브)
// slot: 어떤 키로 쓰는지 (attack=Z, skill1=A, skill2=S, skill3=D, 패시브는 null)
// form: melee(앞쪽 근접) / projectile(투사체) / dash(돌진 후 타격) / area(범위)
// dmg: 데미지 배율 (1.0 = 100%), dmgPerLv: 스킬 레벨 1당 증가
// hits: 타격 횟수, targets: 최대 대상 수, pierce: 투사체 관통 수
// tier: 0 = 초보자, 1 = 1차 전직 후, 2 = 2차 전직(Lv 60) 후 배울 수 있음
// type "move" = 이동기 (1차 전직 시 자동 습득, SP 불필요): move.air = double(2단 점프, airPow=점프력 배율) / blinkUp(위로 순간이동 up px)
//   move.dash = dash(돌진) / blink(순간이동), dist = 이동 거리 px
// buff/passive 효과 키: defPct atkPct critAdd speedPct jumpPct manaGuard hpPct mpPct defFlat
// maxLv (스킬 상한, 2026-12-11 운영자 지시 T44): 다음 전직 전까지 받는 스킬 포인트(SP)를 하나도 남김없이 쓸 수 있게 맞춘다
//   SP 예산 = 전직 전 Lv 2~10 × spPerLevel(1) = 9 + 1차 전직 후 Lv 11~levelCap(60) × spPerLevelAdvanced(3) = 150 → 합계 159
//   직업마다 상한 합계 160 = 초보 액티브 40 + 버프 20 + 1차 액티브 60 + 1차 패시브 40 (≥ 159 → 남는 SP 0)
//   위력은 레벨마다 같은 양(dmgPerLv · buffPerLv · passivePerLv)씩 직선으로 오른다
//   ※ 다음 전직(3차 Lv 100)을 열거나 levelCap을 바꾸면 이 예산을 다시 계산할 것
// 2차 전직 스킬 (2026-12-12 DIR-017 · DIR-018에서 '3차' → '2차'로 명칭 정정 · tier 2 · Lv 60 시련 보스 → 전용 퀘스트 → 2차 전직)
//   위력 (DIR-020, 2026-12-12 운영자 지시 '50% 이상 상향'): 시작 위력 ×2.2 · 레벨당 증가 ×1.6, 만렙 1타가 1차 공격 스킬 만렙 1타의 1.2배 이상이 되도록 보정
//   SP 예산: Lv 61~100 × 3 = 120 → 직업마다 2차 스킬 상한 합계 120 (액티브 40 + 액티브 40 + 패시브 40) → 남는 SP 0
//   form "pillar" = 세로 범위 공격: 가로 range(around면 양옆) × 위로 vUp · 아래로 vDown px → 내 위층 · 아래층 몬스터까지 맞는다 (층 간격 220px)
//   fx: 2차 전용 연출 이름 (scenes/world_t3.js) · slot: 처음 배치될 칸 (스킬창에서 바꿀 수 있음)
// 3차 전직 스킬 (2026-12-12 DIR-021 · tier 3 · Lv 100 → 시련 보스 '성운의 집행자 세라핀' → 직업별 시험 → 3차 전직 · 4차는 Lv 150, 추후 업데이트)
//   SP 예산 (만렙 150까지 딱 떨어지게): Lv 2~10 × 1 = 9 + Lv 11~150 × 3 = 420 → 합계 429
//     초보~2차 상한 합계 280 (Lv 100까지 279 → 1칸 남음) + 3차 상한 합계 149 (키다운 30 + 설치 30 + 버프 30 + 하이퍼 10 + 패시브 49) = 429 → Lv 150에 모든 스킬 만렙 · 남는 SP 0
//   form "channel" = 키다운: 누르고 있는 동안 tick초마다 공격 · 최대 maxSec초 · 틱마다 MP mpTick · 보스에게 bossMult배 · 이동속도 slow배 · 키를 떼거나 시간이 끝나면 쿨타임
//   form "install" = 설치형: 발밑에 설치, dur초 동안 every초마다 radius 안 최대 targets마리 자동 공격 (같은 스킬은 1개만)
//   form "hyper"   = 하이퍼: 쿨타임 20초 대신 1800%×12타 · 화면 대부분 + 위·아래 층 · 쓰는 순간 화면 연출
//   look: 이펙트 모양 (world_skill3.js) — 키다운 slash / beam / rapid · 설치 sword / crystal / ballista / anchor / clone · 하이퍼 slash / nova / rain / cannon / eclipse
// =============================================================
`;
  const fmtObj = o => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/\{"/g, '{ "').replace(/([^\s{[])\}/g, '$1 }');
  function skillsFileText() {
    return SKILLS_HEADER + 'BW.data.skills = {\n' + JOBS.map(j => `  "${j}": [\n` + pendingSkills(j).map(s => '    ' + fmtObj(s)).join(',\n') + '\n  ]').join(',\n') + '\n};\n';
  }
  function savePatch(on) {
    const skills = {};
    JOBS.forEach(j => { if (revs[j].pending) pendingSkills(j).forEach(s => { if (!same(s, byId(BASE_SKILLS[j], s.id))) (skills[j] = skills[j] || []).push(clone(s)); }); });
    const expChg = expDiffs().length > 0;
    patch = { on, skills, exp: expChg ? clone(workExp) : undefined, changes: pendingDiffs().map(d => `[r${d.rev}] ${d.text}`).concat(expDiffs().map(d => d.text)), savedAt: Date.now() };
    localStorage.setItem(PATCH_KEY, JSON.stringify(patch));
  }
  const download = (name, text, type) => { const blob = new Blob([text], { type }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = name; document.body.appendChild(link); link.click(); link.remove(); };
  const keepScroll = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

  // =========================================================
  // 입력 처리 (한 곳에서)
  // =========================================================
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-dv]'); if (!b) return;
    const a = b.dataset.dv, j = opt.skJob, no = +b.dataset.no;
    if (a === 'tab') { tab = b.dataset.t; localStorage.setItem(TAB_KEY, tab); render(); window.scrollTo(0, 0); }
    if (a === 'skjob') { opt.skJob = b.dataset.j; keepScroll(); }
    if (a === 'fxJob') { opt.fxJob = b.dataset.j; opt.fxLast = ''; keepScroll(); }
    if (a === 'fxRev') { opt.fxRev = +b.dataset.v; fxSend({ cmd: 'rev', rev: opt.fxRev }); document.querySelectorAll('[data-dv="fxRev"]').forEach(x => x.classList.toggle('pri', +x.dataset.v === opt.fxRev)); }
    if (a === 'fxCast') { opt.fxLast = b.dataset.id; fxSend({ cmd: 'cast', id: b.dataset.id }); document.querySelectorAll('[data-dv="fxCast"]').forEach(x => x.classList.toggle('pri', x === b)); }
    if (a === 'apply') { savePatch(true); render(); alert(`미결 합본을 게임에 테스트 적용했습니다 (${patch.changes.length}건).\n게임(index.html)을 새로고침하면 반영됩니다.`); }
    if (a === 'patchOff') { patch.on = false; localStorage.setItem(PATCH_KEY, JSON.stringify(patch)); render(); }
    if (a === 'expReset') { workExp = clone(BASE_EXP); render(); }
    if (a === 'export') download('skills.js', skillsFileText(), 'text/javascript');
    // 밸런스 조정 = 이 직업의 새 리버전
    if (a === 'revMake') {
      const R = revs[j], last = R.list[R.list.length - 1], ch = diffSkills(j, BASE_SKILLS[j], work[j]);
      if (last ? same(compose(j, last), work[j]) : !ch.length) { alert(last ? `바뀐 숫자가 없습니다 (마지막 리버전 r${last.no}와 같음)` : '현재(파일)와 바뀐 숫자가 없습니다.\n먼저 오른쪽 "변경 후" 숫자를 고치세요.'); return; }
      const nr = (last ? last.no : 0) + 1;
      R.list.push({ no: nr, at: Date.now(), memo: '', base: BW.VERSION, skills: clone(work[j].filter(s => !same(s, byId(BASE_SKILLS[j], s.id)))), changes: ch.map(d => d.text) });
      saveRevs(); render();
      if (confirm(`${D.jobs[j].name} 리버전 r${nr} 생성 완료 (현재 대비 ${ch.length}건)\n\n이 기능으로 업데이트 미결 걸어둘까요?`)) R.pending = nr;
      saveRevs(); keepScroll();
    }
    if (a === 'revLoad') { const r = revOf(j, no); if (r) { work[j] = compose(j, r); saveDraft(); keepScroll(); } }
    if (a === 'revPend') { revs[j].pending = revs[j].pending === no ? null : no; saveRevs(); keepScroll(); }
    if (a === 'revDel') { if (!confirm(`${D.jobs[j].name} r${no}를 지울까요? (되돌릴 수 없음)`)) return; revs[j].list = revs[j].list.filter(r => r.no !== no); if (revs[j].pending === no) revs[j].pending = null; saveRevs(); keepScroll(); }
    if (a === 'revBase') { work[j] = compose(j, null); saveDraft(); keepScroll(); }
    if (a === 'pendNone') { revs[j].pending = null; saveRevs(); keepScroll(); }
    if (a === 'revExport') download(`bw_skill_revisions_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: 'blade-warriors', kind: 'skill-revisions', version: BW.VERSION, at: Date.now(), revs }, null, 1), 'application/json');
    if (a === 'revImport') document.getElementById('rev-file').click();
    if (a === 'bossUp') { opt.bossUp = +b.dataset.v; render(); }
    if (a === 'bossRow') { opt.bossOpen = opt.bossOpen === b.dataset.k ? null : b.dataset.k; keepScroll(); }
  });
  root.addEventListener('change', e => {
    const t = e.target, a = t.dataset && t.dataset.dv;
    if (t.id === 'rev-file' && t.files[0]) {
      t.files[0].text().then(txt => {
        let d; try { d = JSON.parse(txt); } catch (er) { alert('파일을 읽지 못했습니다'); return; }
        if (!d || d.kind !== 'skill-revisions' || !d.revs) { alert('리버전 백업 파일이 아닙니다'); return; }
        if (!confirm('지금 리버전 목록을 이 백업 파일 내용으로 바꿀까요?')) return;
        revs = d.revs; JOBS.forEach(j => { revs[j] = revs[j] || { list: [], pending: null }; }); saveRevs(); render();
      });
      return;
    }
    if (!a) return;
    if (a === 'opt') { const k = t.dataset.k; opt[k] = t.type === 'checkbox' ? t.checked : (k === 'pvLv' ? U.clamp(+t.value || 1, 1, 120) : t.value); render(); }
    if (a === 'sk') {
      const s = work[opt.skJob][+t.dataset.i], path = t.dataset.p.split('.'), v = parseFloat(t.value);
      if (isNaN(v)) return;
      if (path.length === 1) s[path[0]] = v; else s[path[0]][path[1]] = v;
      saveDraft(); keepScroll();
    }
    if (a === 'revMemo') { const r = revOf(opt.skJob, +t.dataset.no); if (r) { r.memo = t.value; saveRevs(); } }
    if (a === 'exp') { const v = parseFloat(t.value); if (!isNaN(v)) { workExp[t.dataset.k] = v; keepScroll(); } }
  });

  // 잠금이 풀리면 그린다 (devlock.js)
  (BW.devLock || Promise.resolve()).then(() => { render(); buildSprites(); });
  BW.dev = { sampleChar, combatEst, needExp, diffList, skillsFileText, render, revs: () => revs, compose, pendingSkills };   // 콘솔·자동 점검용
})();
