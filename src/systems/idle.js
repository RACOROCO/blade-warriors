// =============================================================
// idle.js — 오프라인 보상 계산 + 출시 지표(KPI) 기록 (DIR-006)
// 숫자는 전부 data/idle.js. 화면(복귀 팝업)은 ui/windows2.js 'offline' 창
// =============================================================
(function () {
  const S = () => BW.state;
  const I = () => BW.data.idle;

  // 내 레벨에 맞는 사냥터: 입장 레벨(lv[0])이 내 레벨 이하인 사냥터 중 가장 높은 곳
  function bestField(lv) {
    let best = null;
    Object.entries(BW.data.maps).forEach(([id, m]) => {
      if (m.arena || !m.spawns || !m.spawns.length) return;
      if (m.lv[0] <= lv && (!best || m.lv[0] > best.m.lv[0])) best = { id, m };
    });
    return best;
  }
  // 그 사냥터 일반 몬스터(보스 제외)의 마릿수 가중 평균 EXP · 스틸
  function fieldYield(m) {
    let n = 0, exp = 0, steel = 0;
    m.spawns.forEach(sp => {
      const D = BW.data.monsters[sp.mob]; if (!D || D.boss) return;
      n += sp.n; exp += D.exp * sp.n; steel += ((D.steel ? (D.steel[0] + D.steel[1]) / 2 : 0)) * sp.n;
    });
    return n ? { exp: exp / n, steel: steel / n } : { exp: 0, steel: 0 };
  }

  // 오프라인 보상 계산 (지급은 하지 않음). 기준 시각 = 마지막 저장 시각 record.lastSeen
  function calcOffline(now) {
    const st = S(), O = I().offline; if (!st || !st.record || !st.record.lastSeen) return null;
    const min = Math.max(0, ((now || Date.now()) - st.record.lastSeen) / 60000);
    if (min < O.minMinutes) return null;
    const capMin = O.capHours * 60, used = Math.min(min, capMin);
    const f = bestField(st.lv); if (!f) return null;
    const y = fieldYield(f.m), d = BW.sys.char.derived();
    const kills = Math.floor(used * O.activeKillsPerMin * O.efficiency);
    const atCap = st.lv >= BW.data.balance.levelCap;
    return {
      awayMin: Math.round(min), usedMin: Math.round(used), capped: min > capMin, field: f.m.name, kills,
      exp: atCap ? 0 : Math.round(kills * y.exp * (1 + (d.expPct || 0) / 100)),
      steel: Math.round(kills * y.steel * O.steelMult * (1 + (d.steelPct || 0) / 100))
    };
  }
  // 지급: mult = 1(그냥 받기) 또는 광고 2배
  function claim(r, mult) {
    const st = S(); if (!r || !st) return;
    const m = mult || 1, lv0 = st.lv;
    st.steel += r.steel * m;
    BW.sys.char.gainExp(r.exp * m);
    st.record.offlineClaims = (st.record.offlineClaims || 0) + 1;
    BW.sys.save.persist(); BW.bus.emit('stats'); BW.bus.emit('bag');
    return st.lv - lv0;
  }

  // ---------- 출시 지표 (이 기기 기준) ----------
  // 저장: BW.store 'bw_kpi' = { first, sessions, days[YYMMDD...], lastDay } · 캐릭터 record.lvAt5m = 플레이 5분 시점 레벨
  const KPI_KEY = 'bw_kpi';
  const ymd = t => { const d = new Date(t); return `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  function kpiRead() { try { return JSON.parse(BW.store.getItem(KPI_KEY) || 'null') || null; } catch (e) { return null; } }
  function kpiSession() {
    const now = Date.now(), k = kpiRead() || { first: now, sessions: 0, days: [] }, day = ymd(now);
    k.sessions++; if (!k.days.includes(day)) k.days.push(day);
    k.days = k.days.slice(-I().kpi.keepDays); k.lastDay = day;
    try { BW.store.setItem(KPI_KEY, JSON.stringify(k)); } catch (e) { /* 무시 */ }
    return k;
  }
  // 재방문: 첫 방문 다음 날(D1) · 7일 안(D7)에 다시 왔는가
  function kpiSummary() {
    const k = kpiRead(); if (!k) return null;
    const d0 = new Date(k.first); d0.setHours(0, 0, 0, 0);
    const dayN = s => Math.round((new Date(2000 + +s.slice(0, 2), +s.slice(2, 4) - 1, +s.slice(4, 6)) - d0) / 86400000);
    const ns = k.days.map(dayN);
    return { sessions: k.sessions, days: k.days.length, d1: ns.includes(1), d7: ns.some(n => n >= 1 && n <= 7), first: k.first };
  }
  // 플레이 5분 시점 레벨 (첫 5분 성장 쾌감 지표) — world.js 자동 저장 타이머에서 호출
  function tick() {
    const st = S(); if (!st || !st.record) return;
    if (st.record.lvAt5m == null && (st.record.playSec || 0) >= I().kpi.first5minSec) st.record.lvAt5m = st.lv;
  }

  BW.sys.idle = { bestField, fieldYield, calcOffline, claim, kpiSession, kpiSummary, tick };
})();
