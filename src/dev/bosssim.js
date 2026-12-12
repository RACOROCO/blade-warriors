// =============================================================
// bosssim.js — 보스 밸런스 시뮬레이터 '밸런스랩' (DIR-005, 2026-12-08)
// 질문: "최소 입장 레벨 유저가 그 레벨 사냥터 최고 장비로 이 보스를 '힘겹게' 깰 수 있나?"
// 게임과 같은 공식(character.js compute · world.js 피해 공식)으로 계산한다:
//   ① 직업 5종 샘플 캐릭터 (자동 분배 4:1 · 스킬은 액티브부터 · 장비 = 그 레벨 이하 일반 장비 최고, 보스·관리자 장비 제외)
//   ② 1대 기대 피해 = 공격력 × 스킬 배율 × 평균 랜덤 × (1+데미지%+보스%) × (1−방어율×(1−방무)) × (1+치확×치뎀) × (1+최종뎀) − 방어력
//   ③ 초당 피해(DPS) = 가장 센 공격 스킬을 쿨타임(최소 0.38초)마다 · 버프 스킬 켜 둠 · 딜 가동률(uptime)만큼만 때림
//   ④ 해방: 보스 HP를 40% 깎으면 게이지 100% → 30초 동안 치확 +30%p · 최종뎀 +30%p (반복)
//   ⑤ 받는 피해 = 기믹 빈도 × 못 피할 확률(35%) × 보스 공격 × 배율 × (1−방어/(방어+defK)) + 몸박 · 디버프 피해
// 결과: 처치 시간(TTK) · 받는 피해(최대 HP 몇 배) · 한 방 최대 피해 · 목표 TTK에 맞춘 '권장 HP'
// 개발자 페이지 '보스' 탭과 tools/balance_lab.py(대시보드 밸런스랩)가 같이 쓴다
// =============================================================
(function () {
  const D = BW.data;
  const JOBS = () => Object.keys(D.jobs);
  const HIT_RATE = 0.35, TOUCH_EVERY = 12, ACTION_MIN = 0.38;

  function withState(st, fn) { const prev = BW.state; BW.state = st; try { return fn(); } finally { BW.state = prev; } }
  // 그 레벨 이하 '일반' 장비 중 부위별 최고 (보스 원정 장비 · 관리자 장비 제외 = 보스를 처음 잡으러 가는 유저)
  function fieldGear(job, lv) {
    const eq = {};
    Object.entries(D.items.list).forEach(([id, it]) => {
      if (it.type !== 'equip' || it.grade === 'admin' || it.grade === 'boss' || it.lv > lv || (it.job !== 'all' && it.job !== job)) return;
      const cur = eq[it.slot] && D.items.list[eq[it.slot]];
      if (!cur || it.lv > cur.lv || (it.lv === cur.lv && (it.price || 0) > (cur.price || 0))) eq[it.slot] = id;
    });
    return eq;
  }
  function charAt(job, lv) {
    const B = D.balance, st = BW.sys.save.blank('시뮬', job), J = D.jobs[job];
    st.lv = lv;
    st.adv = J.adv.filter(a => a.tier <= (B.maxAdvTier || 1) && lv >= a.lv).length;
    const pts = (lv - 1) * B.statPerLevel, [ra, rb] = B.autoRatio, sub = Math.floor(pts * rb / (ra + rb));
    st.stats[J.main] += pts - sub; st.stats[J.sub] += sub;
    let sp = 0; for (let L = 2; L <= lv; L++) sp += (st.adv >= 1 && L > J.adv[0].lv) ? B.spPerLevelAdvanced : B.spPerLevel;
    const order = { skill1: 0, skill3: 1, skill2: 2 };
    D.skills[job].filter(s => s.maxLv > 0).sort((a, b) => (order[a.slot] != null ? order[a.slot] : 3) - (order[b.slot] != null ? order[b.slot] : 3)).forEach(s => {
      if (lv >= s.unlockLv && st.adv >= s.tier && sp > 0) { const n = Math.min(s.maxLv, sp); st.skills[s.id] = n; sp -= n; }
    });
    st.equip = fieldGear(job, lv);
    st.pets = []; st.equippedPet = null; st.timed = {};
    return st;
  }
  // 버프 스킬을 켠 상태의 최종 능력치
  function stats(st) {
    return withState(st, () => {
      const C = BW.sys.char, rt = C.runtime, saved = rt.buffs;
      rt.buffs = {};
      C.jobSkills().forEach(s => { if (s.type === 'buff' && st.skills[s.id]) rt.buffs[s.id] = { lv: st.skills[s.id], until: performance.now() + 1e9, dur: 1e6 }; });
      const fr = BW.sys.fx && BW.sys.fx.rt, keep = fr && { lib: fr.lib, debuffs: fr.debuffs, shadow: fr.shadow };
      if (fr) { fr.lib = null; fr.debuffs = {}; fr.shadow = 0; }     // 해방·디버프는 따로 계산
      const d = C.compute();
      if (fr) Object.assign(fr, keep);
      rt.buffs = saved;
      return d;
    });
  }
  // 가장 센 단일 대상 DPS (보스 한 마리)
  function dps(st, d, M, lib) {
    const B = D.balance, L = B.liberation, avg = (B.damageRandom[0] + B.damageRandom[1]) / 2;
    const crit = lib ? Math.min(1, d.crit + L.stats.critRate / 100) : d.crit, fd = d.finalDmg + (lib ? L.stats.finalDmgPct / 100 : 0);
    const per = mult => Math.max(1, d.atk * mult * avg * (1 + d.dmgPct + d.bossDmg) * (1 - M.defRate * (1 - d.ignoreDef)) * (1 + crit * d.critDmg) * (1 + fd) - M.def);
    return withState(st, () => {
      const C = BW.sys.char; let best = { dps: 0, id: '' };
      const cdOf = s => Math.max(ACTION_MIN, s.cd * (1 - (d.atkSpeed || 0) * (B.atkSpeedCdStep || 0)));
      const own = s => s.type === 'attack' && !(s.maxLv > 0 && !(st.skills[s.id] > 0));
      C.jobSkills().forEach(s => {
        if (!own(s) || s.form === 'channel' || s.form === 'install' || s.form === 'hyper') return;
        const v = per(C.skillDamage(s)) * (s.hits || 1) / cdOf(s);
        if (v > best.dps) best = { dps: v, id: s.id, name: s.name };
      });
      // DIR-021 3차 스킬: 주력기 위에 더한다
      //   키다운 = maxSec초 동안 주력기 대신 씀 (더 셀 때만 · maxSec/(maxSec+쿨) 비율) · 하이퍼 = 쿨마다 hits타 · 설치형 = 쿨마다 dur초 자동 공격
      let add = 0; const extra = [];
      C.jobSkills().forEach(s => {
        if (!own(s)) return;
        if (s.form === 'channel') {
          const v = per(C.skillDamage(s) * (s.bossMult || 1)) / s.tick, share = s.maxSec / (s.maxSec + cdOf(s));
          if (v > best.dps) { add += (v - best.dps) * share; extra.push(s.name); }
        } else if (s.form === 'hyper') { add += per(C.skillDamage(s)) * s.hits / cdOf(s); extra.push(s.name); }
        else if (s.form === 'install') { add += per(C.skillDamage(s)) * Math.floor(s.dur / s.every) / Math.max(cdOf(s), s.dur); extra.push(s.name); }
      });
      if (add) best = { dps: best.dps + add, id: best.id, name: best.name + ' + ' + extra.join(' · ') };
      return best;
    });
  }
  // 해방을 넣은 처치 시간 (0.5초 단위 시뮬레이션)
  function ttk(hp, eN, eL) {
    const L = D.balance.liberation, gainPer = L.bossGainPerHpPct;
    let left = hp, t = 0, gauge = 0, libLeft = 0, libs = 0;
    while (left > 0 && t < 3600) {
      const e = libLeft > 0 ? eL : eN, dmg = e * 0.5;
      left -= dmg; t += 0.5;
      if (libLeft > 0) libLeft -= 0.5;
      else { gauge += dmg / hp * 100 * gainPer; if (gauge >= 100) { gauge = 0; libLeft = L.durationSec; libs++; } }
    }
    return { sec: t, libs };
  }
  // 받는 피해 (초당) · 한 방 최대 피해
  function incoming(B0, Mo, d, mode) {
    const red = (1 - d.def / (d.def + D.balance.defK)) * (1 - d.dmgReduce), atk = Mo.atk;
    let perSec = atk * red / TOUCH_EVERY, maxHit = atk * red * 1.0, pctPerSec = 0;
    B0.gimmicks.forEach(g => {
      if (g.modes && !g.modes.includes(mode)) return;
      const share = g.minHpPct ? g.minHpPct / 100 : 1, freq = share / (g.cd * Mo.gimmickCd);
      if (g.dmgMult) {
        const ticks = g.durSec ? g.durSec * 0.75 : 1, hit = atk * g.dmgMult * red;
        perSec += freq * (g.durSec ? 1 : HIT_RATE) * hit * ticks * (g.count && g.id === 'orb' ? Math.min(2, g.count * HIT_RATE) / HIT_RATE * HIT_RATE : 1);
        maxHit = Math.max(maxHit, hit);
      }
      if (g.mob) perSec += freq * (atk * 0.6 * red) * 1.5;            // 하수인 몸박 (소환마다 약 1.5대)
      const db = g.debuff && B0.debuffs[g.debuff];
      if (db && db.dotPct) pctPerSec += freq * HIT_RATE * db.dotPct * db.sec * Mo.debuffMult;
      if (db && db.doom) pctPerSec += freq * db.doom * 0.6;             // 절반은 점프로 줄임
    });
    const en = B0.enrage, enr = 1 + (en.atkMult - 1) * en.hpPct / 100;
    return { perSec: perSec * enr, pctPerSec, maxHit: maxHit * en.atkMult };
  }

  // 보스 1종 · 난이도 1개 시뮬레이션
  function run(bid, mode, opt) {
    opt = opt || {};
    const BD = D.bosses, B0 = BD.list[bid], Mo = Object.assign({}, B0.modes[mode], opt.override || {}), T = BD.simTarget;
    const lv = opt.lv || Mo.minLv, up = opt.uptime || T.uptime, target = T.ttkSec[mode];
    const jobs = {};
    JOBS().forEach(job => {
      const st = charAt(job, lv), d = stats(st);
      const n = dps(st, d, Mo, false), l = dps(st, d, Mo, true);
      const eN = n.dps * up, eL = l.dps * up;
      const k = ttk(Mo.hp, eN, eL), inc = incoming(B0, Mo, d, mode);
      const taken = (inc.perSec * k.sec) / d.maxHp + inc.pctPerSec * k.sec / 100;
      // 목표 TTK가 되는 HP (이분 탐색)
      let lo = 1000, hi = 1e8; if (!opt.noRec) for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (ttk(mid, eN, eL).sec < target) lo = mid; else hi = mid; }
      const cp = withState(st, () => BW.sys.char.combatPower(d));
      jobs[job] = { cp, maxHp: d.maxHp, skill: n.name, dps: Math.round(n.dps), dpsLib: Math.round(l.dps), ttk: Math.round(k.sec), libs: k.libs, taken: +taken.toFixed(2), maxHitPct: Math.round(100 * inc.maxHit / d.maxHp), recHp: Math.round(lo) };
    });
    const arr = Object.values(jobs), avg = k => arr.reduce((a, j) => a + j[k], 0) / arr.length;
    const recHp = Math.round(avg('recHp') / 1000) * 1000;
    const t = avg('ttk'), tk = avg('taken');
    const verdict = t < target * 0.75 ? '쉬움' : t > target * 1.35 ? '너무 어려움' : t > target * 1.1 ? '어려움' : '적정(힘겹게)';
    return { bid, mode, name: B0.name, modeName: BD.difficulties[mode].name, lv, minLv: Mo.minLv, bossLv: Mo.lv, hp: Mo.hp, def: Mo.def, defRate: Mo.defRate, atk: Mo.atk,
      target, takenTarget: T.takenMaxHp[mode], ttkAvg: Math.round(t), ttkMin: Math.min(...arr.map(j => j.ttk)), ttkMax: Math.max(...arr.map(j => j.ttk)), takenAvg: +tk.toFixed(2),
      maxHitPct: Math.max(...arr.map(j => j.maxHitPct)), recHp, verdict, jobs };
  }
  // 전체 표 + 레벨이 오르면 얼마나 쉬워지나 (최소 레벨 · +5 · +10)
  function all(opt) {
    const out = [];
    Object.entries(D.bosses.list).forEach(([bid, B0]) => Object.keys(B0.modes).forEach(mode => {
      const r = run(bid, mode, opt);
      r.curve = [0, 5, 10].filter(dl => dl === 0 || r.minLv + dl <= D.balance.levelCap).map(dl => { const lv = Math.min(D.balance.levelCap, r.minLv + dl); const x = run(bid, mode, Object.assign({}, opt, { lv, noRec: true })); return { lv, ttk: x.ttkAvg, taken: x.takenAvg }; });
      out.push(r);
    }));
    return { at: new Date().toISOString(), version: BW.VERSION, uptime: D.bosses.simTarget.uptime, note: D.bosses.simTarget.note, rows: out };
  }
  BW.bossSim = { run, all, charAt, fieldGear };
})();
