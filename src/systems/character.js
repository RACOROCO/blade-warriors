// =============================================================
// character.js — 능력치 계산, 경험치·레벨업, 스탯/스킬 포인트, 전직, 버프
// 모든 숫자는 BW.data.balance / jobs / skills / items 에서 가져온다.
// =============================================================
(function () {
  const B = () => BW.data.balance;
  const S = () => BW.state;
  // 버프는 저장하지 않는 '런타임' 상태 (재접속하면 사라지는 게 자연스럽다)
  const runtime = { buffs: {}, cd: {} };

  // 조정계수: balance.exp.scale 기준점 사이를 직선으로 이은 배율 (없으면 1)
  function expScale(lv, e) {
    const sc = (e || B().exp).scale; if (!sc || !sc.length) return 1;
    if (lv <= sc[0][0]) return sc[0][1];
    for (let i = 1; i < sc.length; i++) if (lv <= sc[i][0]) { const [l0, m0] = sc[i - 1], [l1, m1] = sc[i]; return m0 + (m1 - m0) * (lv - l0) / (l1 - l0); }
    return sc[sc.length - 1][1];
  }
  function needExp(lv) { const e = B().exp; return Math.floor((e.base * Math.pow(lv, e.pow) + e.add) * expScale(lv, e)); }
  // 조정계수 적용 전(2026-12-09 이전) 필요 EXP — 예전 세이브의 진행률을 옮길 때만 사용
  function needExpOld(lv) { const e = B().exp; return Math.floor(e.base * Math.pow(lv, e.pow) + e.add); }

  function jobSkills() { return BW.data.skills[S().job]; }
  function skillById(id) { return jobSkills().find(s => s.id === id); }
  // 스킬 키 배치 (DIR-017): st.slotMap = { 슬롯: 스킬ID } 가 있으면 그것을, 없으면 데이터의 기본 slot을 쓴다
  //   왜? 스킬이 늘어나 A W D 3칸 고정으로는 부족 → 유저가 직접 '어느 키에 어느 스킬'을 고른다
  function slotMap() { const st = S(); if (!st.slotMap) st.slotMap = {}; return st.slotMap; }
  function skillBySlot(slot) {
    const map = slotMap();
    if (Object.prototype.hasOwnProperty.call(map, slot)) return map[slot] ? skillById(map[slot]) : null;
    const s = jobSkills().find(x => x.slot === slot);
    // 기본 자리의 스킬이 다른 칸에 옮겨져 있으면 이 칸은 비운다 (같은 스킬이 두 칸에 나오지 않게)
    if (s && Object.values(map).includes(s.id)) return null;
    return s;
  }
  function slotOf(id) { const sl = (B().skillSlots || ['skill1', 'skill2', 'skill3']); return sl.find(k => { const s = skillBySlot(k); return s && s.id === id; }) || null; }
  // 스킬을 칸에 놓는다. 그 칸에 있던 스킬은 원래 이 스킬이 있던 칸으로 자리를 바꾼다 (slot=null 이면 빼기)
  function assignSlot(id, slot) {
    const s = skillById(id); if (!s || s.type === 'passive') return false;
    const map = slotMap(), slots = B().skillSlots || ['skill1', 'skill2', 'skill3'];
    slots.forEach(k => { if (!Object.prototype.hasOwnProperty.call(map, k)) { const d = skillBySlot(k); map[k] = d ? d.id : null; } });
    const from = slotOf(id);
    if (!slot) { if (from) map[from] = null; }
    else {
      const prev = map[slot] || null;
      map[slot] = id;
      if (from && from !== slot) map[from] = prev;
    }
    BW.bus.emit('stats'); BW.sys.save.persist();
    return true;
  }
  function resetSlots() { S().slotMap = {}; BW.bus.emit('stats'); BW.sys.save.persist(); }
  function item(id) { return BW.data.items.list[id]; }

  // ---------------------------------------------------------
  // 능력치 3겹 계산 (character-stats-spec.md 3장)
  //   고유 = 직업·레벨·분배 스탯·패시브 / 장비 = 착용 장비 + 세트 효과 / 버프 = 켜져 있는 버프
  // 예전 이름(crit, critAdd, defFlat, speedPct, defPct)은 새 이름으로 바꿔서 합친다
  // ---------------------------------------------------------
  const ALIAS = { crit: 'critRate', critAdd: 'critRate', defFlat: 'def', speedPct: 'speed', defPct: 'dmgReduce' };
  function addTo(bag, obj, per, lv) {
    Object.entries(obj || {}).forEach(([k, v]) => {
      const key = ALIAS[k] || k;
      bag[key] = (bag[key] || 0) + v + ((per && per[k]) || 0) * ((lv || 1) - 1);
    });
  }

  // 세트 효과: 같은 세트를 n개 이상 끼면 bonus[n] 적용 (items.js의 sets)
  function setBonuses(equipMap) {
    const cnt = {}, out = [];
    Object.values(equipMap).forEach(id => { const it = id && item(id); if (it && it.set) cnt[it.set] = (cnt[it.set] || 0) + 1; });
    Object.entries(cnt).forEach(([sid, n]) => {
      const def = (BW.data.items.sets || {})[sid]; if (!def) return;
      Object.entries(def.bonus).forEach(([need, stats]) => { if (n >= +need) out.push({ set: sid, need: +need, stats }); });
    });
    return out;
  }

  // 장비 능력치 합계 (세트 효과 포함). equipMap을 주면 '이걸 꼈다면?' 계산
  function equipStats(equipMap) {
    const sum = {}, eqm = equipMap || S().equip;
    Object.values(eqm).forEach(id => { const it = id && item(id); if (it) addTo(sum, it.stats); });
    setBonuses(eqm).forEach(b => addTo(sum, b.stats));
    return sum;
  }

  // 고유 레이어: 패시브
  function baseMods() {
    const m = {};
    jobSkills().forEach(s => {
      const lv = S().skills[s.id] || 0;
      if (s.type === 'passive' && lv > 0) addTo(m, s.passive, s.passivePerLv, lv);
    });
    return m;
  }
  // 버프 레이어: 남은 시간이 있는 스킬 버프 + 시간제 쿠폰 + 해방 + 보스 디버프(음수) (effects.js)
  function buffMods() {
    const m = {}, now = performance.now();
    Object.entries(runtime.buffs).forEach(([id, b]) => {
      if (b.until < now) { delete runtime.buffs[id]; return; }
      const s = skillById(id); if (s) addTo(m, s.buff, s.buffPerLv, b.lv);
    });
    if (BW.sys.fx) addTo(m, BW.sys.fx.mods(addTo));
    return m;
  }
  // 펫 레이어: 장착한 펫 1마리의 능력치 (pets.js)
  function petMods() { return BW.sys.pets && BW.state && BW.state.pets ? BW.sys.pets.stats() : {}; }
  // 예전 코드 호환: 패시브 + 버프 합계
  function modifiers() { const m = baseMods(); addTo(m, buffMods()); return m; }

  // 레이어를 골라서 최종 능력치 계산
  //   opt.equip: 장비 포함 여부(기본 true) · opt.pet: 펫(기본 true) · opt.buff: 버프 포함(기본 true) · opt.equipMap: 가상 장착
  //   쌓는 순서: 고유 → 장비 → 펫 → 버프 (전투력 도넛의 네 칸과 같은 순서)
  function compute(opt) {
    opt = opt || {};
    const st = S(), J = BW.data.jobs[st.job], b = B();
    const bag = {};
    addTo(bag, st.stats);                         // 분배한 STR/DEX/INT/LUK
    addTo(bag, baseMods());
    if (opt.equip !== false) addTo(bag, equipStats(opt.equipMap));
    if (opt.equip !== false && BW.sys.medals && st.medals) addTo(bag, BW.sys.medals.stats());   // 훈장 = 장비 칸에 포함 (DIR-006)
    if (opt.equip !== false && opt.pet !== false) addTo(bag, petMods());
    if (opt.buff !== false) addTo(bag, buffMods());
    const g = k => bag[k] || 0;
    const tot = { str: g('str'), dex: g('dex'), int: g('int'), luk: g('luk') };
    let advHp = 0, advMp = 0;
    J.adv.forEach(a => { if (a.tier <= st.adv) { advHp += a.bonus.hp || 0; advMp += a.bonus.mp || 0; } });
    const cap = b.caps || {};
    const maxHp = Math.round((J.hp + J.grow.hp * (st.lv - 1) + advHp + g('hp') + tot.str * b.hpPerStr) * (1 + g('hpPct') / 100));
    const maxMp = Math.round((J.mp + J.grow.mp * (st.lv - 1) + advMp + g('mp') + tot.int * b.mpPerInt) * (1 + g('mpPct') / 100));
    const statAtk = tot[J.main] * b.atk.main + tot[J.sub] * b.atk.sub + g('atk');   // 기존 공식 그대로
    const atk = statAtk * (1 + g('atkPct') / 100);
    return {
      tot, maxHp, maxMp, statAtk, atk,
      def: g('def'),
      crit: g('critFix') ? 1 : Math.max(0, Math.min(1, b.critBase + tot.luk * b.critPerLuk + g('critRate') / 100)),
      critDmg: ((b.critDmgBase != null ? b.critDmgBase : 50) + g('critDmgPct')) / 100,
      atkPct: g('atkPct') / 100,
      dmgPct: g('dmgPct') / 100,
      bossDmg: g('bossDmgPct') / 100,
      ignoreDef: Math.min(cap.ignoreDef || 0.9, g('ignoreDefPct') / 100),
      finalDmg: g('finalDmgPct') / 100,
      atkSpeed: Math.min(8, g('atkSpeed')),
      stance: Math.min(cap.stance || 1, g('stance') / 100),
      speed: Math.min(cap.speed || 1.4, 1 + g('speed') / 100),
      jump: Math.min(cap.jump || 1.23, 1 + g('jumpPct') / 100),
      dmgReduce: Math.min(0.9, g('dmgReduce') / 100),
      manaGuard: Math.min(0.9, g('manaGuard') / 100),
      expPct: g('expPct'), dropPct: g('dropPct'), steelPct: g('steelPct'), potionPct: g('potionPct'),
      critFix: !!g('critFix')
    };
  }

  // 화면과 전투에 쓰는 최종 능력치 (고유 + 장비 + 버프)
  function derived() { return compute(); }

  // 전투력 (spec 4장): 기준 보스에게 한 대 칠 때의 기대 데미지 + 생존 지표
  function combatPower(d) {
    const c = B().combatPower;
    const atkIdx = d.atk * (1 + d.dmgPct + d.bossDmg) * (1 - c.refBossDefRate * (1 - d.ignoreDef))
      * (1 + d.crit * d.critDmg) * (1 + d.finalDmg) * (1 + d.atkSpeed * c.atkSpeedStep);
    const surv = d.maxHp * (1 + d.def / (d.def + c.defK)) + d.maxMp * c.mpWeight;
    return Math.floor(atkIdx * c.atkWeight + surv * c.survWeight);
  }
  // 전투력 네 칸 (고유 · 장비 · 펫 · 버프): 쌓아 가며 차이를 구해야 합이 항상 현재 전투력과 같다
  //   sustained(상시 전투력) = 고유 + 장비 + 펫 (버프·해방·디버프 제외)
  function powerBreakdown() {
    const d0 = compute({ equip: false, buff: false }), d1 = compute({ pet: false, buff: false }), dp = compute({ buff: false }), d2 = compute();
    const c0 = combatPower(d0), c1 = combatPower(d1), cp = combatPower(dp), c2 = combatPower(d2);
    return { base: c0, equip: c1 - c0, pet: cp - c1, buff: c2 - cp, sustained: cp, now: c2, d0, d1, dp, d2 };
  }
  // 이 장비를 끼면 상시 전투력이 얼마나 변하나
  function powerIfEquip(id) {
    const it = item(id); if (!it || it.type !== 'equip') return 0;
    const map = Object.assign({}, S().equip, { [it.slot]: id });
    return combatPower(compute({ buff: false, equipMap: map })) - combatPower(compute({ buff: false }));
  }

  function clampHpMp() {
    const d = derived(), st = S();
    st.hp = Math.min(st.hp, d.maxHp); st.mp = Math.min(st.mp, d.maxMp);
  }

  // 경험치 획득 → 레벨업 (여러 번 오를 수도 있음)
  function gainExp(n) {
    const st = S(), b = B();
    if (st.lv >= b.levelCap) return;
    st.exp += Math.max(0, Math.round(n));
    let ups = 0;
    while (st.lv < b.levelCap && st.exp >= needExp(st.lv)) {
      st.exp -= needExp(st.lv);
      st.lv++; ups++;
      st.statPts += b.statPerLevel;
      st.sp += st.adv >= 1 ? b.spPerLevelAdvanced : b.spPerLevel;
    }
    if (st.lv >= b.levelCap) st.exp = 0;
    if (ups) {
      const d = derived(); st.hp = d.maxHp; st.mp = d.maxMp; // 레벨업 = 완전 회복
      BW.bus.emit('levelup', st.lv, levelUnlocks(st.lv));
      BW.sys.quest.check();
      BW.sys.save.persist();
    }
  }

  // 이 레벨에서 새로 열리는 것들 (레벨업이 기다려지는 이유)
  function levelUnlocks(lv) {
    const out = [];
    const shopNew = BW.data.shop.list.filter(s => s.unlockLv === lv).length;
    if (shopNew) out.push(`상점에 새 물건 ${shopNew}종 입고`);
    Object.values(BW.data.maps).forEach(m => m.portals.forEach(p => {
      if (p.reqLv === lv) out.push(`새 사냥터 개방: ${BW.data.maps[p.to].name}`);
    }));
    jobSkills().forEach(s => { if (s.unlockLv === lv && s.tier <= S().adv && s.maxLv > 0) out.push(`새 스킬: ${s.name}`); });
    const na = nextAdv();
    if (na && na.lv === lv && na.tier <= (B().maxAdvTier || 1)) {
      // 시련 이름은 퀘스트 데이터에서: reqQuest 바로 앞의 trial 퀘스트 (2차 = 심연의 시련, 3차 = 성운의 시련)
      const QL = BW.data.quests, qi = QL.findIndex(q => q.id === na.reqQuest);
      const trial = qi > 0 ? QL.slice(0, qi).reverse().find(q => q.type === 'trial') : null;
      out.push(na.reqQuest ? `${na.tier}차 전직 도전 가능! 마을 원정대장에게서 '${trial ? trial.title : '시련'}'을 받으세요` : `${na.tier}차 전직 가능! 마을 전직관 카엘을 찾아가세요`);
    }
    return out;
  }

  // 스탯 포인트 1 투자
  function addStat(k, n) {
    const st = S(); n = Math.min(n || 1, st.statPts);
    if (n <= 0) return false;
    st.stats[k] += n; st.statPts -= n;
    st.flags.statSpent = true;
    BW.bus.emit('stats'); BW.sys.quest.notify('stat'); BW.sys.save.persist();
    return true;
  }
  // 자동 분배: 주스탯 4 : 부스탯 1
  function autoStat() {
    const st = S(), J = BW.data.jobs[st.job], [a, b] = B().autoRatio;
    const p = st.statPts; if (p <= 0) return false;
    const sub = Math.floor(p * b / (a + b));
    st.stats[J.main] += p - sub; st.stats[J.sub] += sub; st.statPts = 0;
    st.flags.statSpent = true;
    BW.bus.emit('stats'); BW.sys.quest.notify('stat'); BW.sys.save.persist();
    return true;
  }

  function canLearn(s) {
    const st = S(), lv = st.skills[s.id] || 0;
    return s.maxLv > 0 && st.sp > 0 && lv < s.maxLv && st.lv >= s.unlockLv && st.adv >= s.tier;
  }
  function learn(id) {
    const s = skillById(id), st = S();
    if (!s || !canLearn(s)) return false;
    st.skills[id] = (st.skills[id] || 0) + 1; st.sp--;
    clampHpMp();
    BW.bus.emit('stats'); BW.sys.quest.notify('learn', { slot: s.slot }); BW.sys.save.persist();
    return true;
  }

  // 다음 전직: balance.advTiers(지금 열린 단계 목록) 중 현재보다 높은 첫 단계. 2차(Lv 30)는 목록에 없어 건너뛴다
  function nextAdv() {
    const st = S(), open = B().advTiers;
    return BW.data.jobs[st.job].adv.filter(a => a.tier > st.adv && (!open || open.includes(a.tier))).sort((x, y) => x.tier - y.tier)[0];
  }
  // 전직 조건 막힘 사유 (없으면 '') — reqQuest: 이 퀘스트를 끝내야 전직 가능 (2차 = 시련 보스 → 전용 퀘스트)
  function advBlock() {
    const a = nextAdv(), st = S();
    if (!a || a.tier > (B().maxAdvTier || 1)) return 'none';
    if (st.lv < a.lv) return 'lv';
    if (a.reqQuest && !BW.sys.quest.isDone(a.reqQuest)) return 'quest';
    return '';
  }
  function canAdvance() { return advBlock() === ''; } // balance.maxAdvTier 단계까지만
  function advance() {
    if (!canAdvance()) return false;
    const st = S(); st.adv = nextAdv().tier;
    const d = derived(); st.hp = d.maxHp; st.mp = d.maxMp;
    BW.bus.emit('advance', nextAdvName(st.adv)); BW.bus.emit('stats');
    BW.sys.quest.notify('advance'); BW.sys.save.persist();
    return true;
  }
  function jobTitle() {
    const st = S(), J = BW.data.jobs[st.job];
    const a = J.adv.find(x => x.tier === st.adv);
    return a ? a.name : J.name;
  }
  function nextAdvName(tier) { const a = BW.data.jobs[S().job].adv.find(x => x.tier === tier); return a ? a.name : ''; }

  function skillDamage(s) {
    const lv = Math.max(1, S().skills[s.id] || 1);
    return s.dmg + (s.dmgPerLv || 0) * (lv - 1);
  }

  function applyBuff(s) {
    const lv = S().skills[s.id] || 1;
    runtime.buffs[s.id] = { lv, until: performance.now() + s.duration * 1000, dur: s.duration };
    clampHpMp();
    BW.bus.emit('stats');
  }

  BW.sys.char = {
    runtime, needExp, needExpOld, expScale, derived, gainExp, addStat, autoStat, canLearn, learn,
    canAdvance, advance, nextAdv, advBlock, jobTitle, skillById, skillBySlot, slotOf, assignSlot, resetSlots, jobSkills,
    skillDamage, applyBuff, clampHpMp, equipStats, levelUnlocks, petMods,
    compute, combatPower, powerBreakdown, powerIfEquip, setBonuses, modifiers
  };
})();
