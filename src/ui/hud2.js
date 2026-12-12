// =============================================================
// hud2.js — HUD 확장 (DIR-005, 2026-12-08)
//   좌상단: 맵 요약 (몬스터 HP · 방어 · 드랍 장비와 확률) — 접기 가능
//   중앙 상단: 진행 중 퀘스트 (접으면 얇은 한 줄 · 투명도는 메뉴 > 설정) · 보스 원정 타이머 · 디버프 아이콘
//   우상단: 해방 게이지(100% → Space) · 특전 · 미니맵(지형 · 내 위치 · 몬스터 · 포털) · 커맨드 키 알리미
//   버프 줄: 시간제 쿠폰(경험치 · 최종 데미지)도 남은 시간과 함께 표시
// =============================================================
(function () {
  const U = BW.util, esc = U.esc, ui = BW.ui, hud = ui.hud;
  const $ = sel => document.querySelector(sel);
  const S = () => BW.state;
  let last = {};

  // ---------- 접기 · 투명도 ----------
  function applyQuestStyle() {
    const st = S(), card = $('.hud-tc .quest-card'); if (!st || !card) return;
    card.classList.toggle('mini', !!st.settings.questMini);
    card.style.setProperty('--qa', st.settings.questAlpha != null ? st.settings.questAlpha : 0.92);
    const fb = card.querySelector('.qc-fold'); if (fb) fb.textContent = st.settings.questMini ? '▾' : '▴';
    const ms = $('#h-mapsum'), mt = $('.ms-tg');
    if (ms) ms.classList.toggle('hidden', st.settings.mapSumOpen === false);
    if (mt) mt.textContent = st.settings.mapSumOpen === false ? '▸' : '▾';
  }
  ui.hudFold = act => {
    const st = S(); if (!st) return;
    if (act === 'qfold') st.settings.questMini = !st.settings.questMini;
    if (act === 'mapsum') st.settings.mapSumOpen = st.settings.mapSumOpen === false;
    applyQuestStyle(); BW.sys.save.persist(); ui.sfx('ui');
  };
  ui.applyQuestStyle = applyQuestStyle;

  // ---------- 좌상단 맵 요약 ----------
  hud.mapInfo = mapId => {
    const M = BW.data.maps[mapId], box = $('#h-mapsum'); if (!M || !box) return;
    const I = BW.data.items.list, mons = BW.data.monsters;
    let ids = [...new Set(M.spawns.map(s => s.mob))];
    const r = BW.sys.raid.current();
    let rows;
    const dropTxt = drops => {
      const eq = drops.filter(d => d.chance < 1).sort((a, b) => b.chance - a.chance);
      const name = d => d.group ? BW.data.items.groups[d.group].name.replace(/ \(.*\)/, '') : (I[d.item] ? I[d.item].name : d.item);
      const shown = eq.slice(0, 3).map(d => `${esc(name(d))} <b>${(d.chance * 100).toFixed(d.chance < 0.1 ? 1 : 0)}%</b>`);
      return shown.join(' · ') + (eq.length > 3 ? ` <i>외 ${eq.length - 3}</i>` : '') || '<i>장비 없음</i>';
    };
    if (M.arena && r) {
      const BB = BW.data.bosses.list[r.bid], Mo = BB.modes[r.mode], DF = BW.data.bosses.difficulties[r.mode];
      rows = `<div class="ms-r mboss"><div class="ms-n"><b style="color:${DF.color}">[${esc(DF.name)}]</b> ${esc(BB.name)} <small>Lv ${Mo.lv}</small></div>
        <div class="ms-s">HP <b>${U.fmt(Mo.hp)}</b> · 방어 ${Mo.def} · 방어율 ${Math.round(Mo.defRate * 100)}%</div><div class="ms-d">${dropTxt(Mo.drops)}</div></div>`;
    } else if (!ids.length) rows = `<div class="ms-r"><div class="ms-s">몬스터가 없는 안전한 곳입니다</div></div>`;
    else rows = ids.map(id => {
      const m = mons[id];
      return `<div class="ms-r${m.boss ? ' mboss' : ''}"><div class="ms-n"><i class="mdot" style="background:${m.color}"></i>${esc(m.name)} <small>Lv ${m.lv}</small>${m.boss ? ' <em>BOSS</em>' : ''}${m.aggressive ? ' <em class="ag">선공</em>' : ''}</div>
        <div class="ms-s">HP <b>${U.fmt(m.hp)}</b> · 방어 ${m.def}${m.defRate ? ` · 방어율 ${Math.round(m.defRate * 100)}%` : ''} · EXP ${U.fmt(m.exp)}</div>
        <div class="ms-d">${dropTxt(m.drops)}</div></div>`;
    }).join('');
    box.innerHTML = `<div class="ms-h">맵 요약 <small>몬스터 · 드랍률${BW.data.balance.returnScroll ? ` · 마을귀환서 ${BW.data.balance.returnScroll.dropChance * 100}%` : ''}</small></div>${rows}`;
    $('#h-mmname').textContent = M.name;
    applyQuestStyle();
  };

  // ---------- 우상단 미니맵 ----------
  // 맵 가로 전체를 300px에 줄여서 그린다 (세로: 맵 높이 — DEC-10 높은 맵은 위층까지)
  hud.minimap = w => {
    const cv = $('#h-mm'); if (!cv || !w || !w.M) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, M = w.M;
    const MH = M.height || 720, y0 = MH > 720 ? 720 - MH + 40 : 150, sx = W / M.width, sy = H / (690 - y0);
    const Y = y => Math.max(1, Math.min(H - 1, (y - y0) * sy));
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(4,16,32,.85)'; g.fillRect(0, 0, W, H);
    // 카메라에 보이는 범위
    const cam = w.cameras.main;
    g.strokeStyle = 'rgba(127,227,255,.35)'; g.lineWidth = 1; g.strokeRect(cam.scrollX * sx + 0.5, MH > 720 ? Y(cam.scrollY) + 0.5 : 0.5, cam.width * sx, MH > 720 ? 650 * sy : H - 1);
    // 땅 · 발판
    g.fillStyle = M.groundTop; g.fillRect(0, Y(640), W, 2);
    g.fillStyle = 'rgba(216,246,255,.75)';
    (w.platList || []).forEach(pf => { const b = pf.body; if (b) g.fillRect(b.left * sx, Y(b.top), Math.max(2, b.width * sx), 2); });
    // 포털 · NPC
    (w.portals || []).forEach(po => { g.fillStyle = po.def.home ? '#ffe08a' : '#7fe3ff'; g.fillRect(po.def.x * sx - 2, Y((po.def.y || 640) - 30) - 4, 4, 8); });
    (w.npcs || []).forEach(n => { g.fillStyle = '#5cf2a0'; g.beginPath(); g.arc(n.def.x * sx, Y(610), 2.5, 0, 7); g.fill(); });
    // 몬스터
    (w.mobs || []).forEach(m => {
      if (m.dead) return;
      g.fillStyle = m.D.boss ? '#ff2d55' : '#ff8fa3';
      g.beginPath(); g.arc(m.x * sx, Y(m.y), m.D.boss ? 4 : 2, 0, 7); g.fill();
    });
    // 펫 · 나
    if (w.pet) { g.fillStyle = '#ff9bd2'; g.beginPath(); g.arc(w.pet.x * sx, Y(w.pet.y), 2, 0, 7); g.fill(); }
    const p = w.player;
    if (p) { g.fillStyle = '#ffffff'; g.strokeStyle = '#36c5ff'; g.lineWidth = 2; g.beginPath(); g.arc(p.x * sx, Y(p.y), 4, 0, 7); g.fill(); g.stroke(); }
  };

  // ---------- 보스 원정 타이머 ----------
  hud.raidTimer = (ms, r) => {
    const el = $('#h-raid'); if (!el) return;
    const big = $('#h-raidbig');
    if (ms == null) { el.classList.add('hidden'); if (big) big.classList.add('hidden'); last.raid = ''; return; }
    const s = Math.ceil(ms / 1000), txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (last.raid === txt) return; last.raid = txt;
    el.classList.remove('hidden');
    el.classList.toggle('late', s <= 30);
    // 남은 시간 큰 숫자 (캐릭터 키보다 크게 — 2026-12-11 운영자 지시)
    if (big) { big.classList.remove('hidden'); big.classList.toggle('late', s <= 30); big.innerHTML = `<small>남은 시간</small><b>${txt}</b>`; }
    el.innerHTML = `<b style="color:${r.DF.color}">[${esc(r.DF.name)}]</b> 보스 원정 · 남은 시간 <em>${txt}</em> · 오늘 남은 입장 ${BW.sys.raid.left(r.bid)}회`;
  };

  // ---------- 매 프레임 (해방 게이지 · 디버프 · 쿠폰) ----------
  const baseTick = hud.tick;
  hud.tick = der => {
    baseTick(der);
    const st = S(); if (!st) return;
    const fx = BW.sys.fx, t = performance.now();
    // 해방 게이지
    const el = $('#h-lib');
    if (el) {
      const act = fx.libActive(), L = fx.rt.lib;
      const k = act ? 'A' + Math.ceil((L.until - t) / 1000) : 'G' + Math.floor(fx.gauge());
      if (last.lib !== k) {
        last.lib = k;
        const ready = !act && fx.gauge() >= 100;
        el.classList.toggle('ready', ready); el.classList.toggle('on', act); el.classList.toggle('paid', act && L.paid);
        el.querySelector('.lg-fill').style.width = (act ? 100 * (L.until - t) / (L.dur * 1000) : fx.gauge()) + '%';
        el.querySelector('.lg-t').textContent = act ? L.name : '해방';
        el.querySelector('.lg-v').innerHTML = act ? `${Math.ceil((L.until - t) / 1000)}s` : ready ? `<kbd>${esc(BW.sys.input.keyName('liberate'))}</kbd>` : `${Math.floor(fx.gauge())}%`;
      }
    }
    // 디버프 (보스)
    const db = fx.debuffList();
    const dk = db.map(([id, d]) => id + d.def.name + (d.def.sec >= 9999 ? '' : Math.ceil((d.until - t) / 1000))).join();   // 방 전체 디버프(시간 무제한)는 ∞ · 타락 단계가 바뀌면 이름도 갱신
    if (last.db !== dk) {
      last.db = dk;
      $('#h-debuffs').innerHTML = db.slice(0, BW.data.balance.raid.debuffIconMax).map(([id, d]) =>
        `<div class="dbf" style="--c:${d.def.color}" title="${esc(d.def.name)} — ${esc(d.def.desc)}"><span>${d.def.icon}</span><b>${d.def.sec >= 9999 ? '∞' : Math.ceil((d.until - t) / 1000)}</b><small>${esc(d.def.name)}</small></div>`).join('');
    }
    // 시간제 쿠폰 (분 단위)
    const tl = fx.timedList(), now = Date.now();
    const tk = tl.map(([k, v]) => k + Math.ceil((v.until - now) / 60000)).join();
    if (last.timed !== tk) {
      last.timed = tk;
      let box = $('#h-timed');
      if (!box) { box = document.createElement('div'); box.id = 'h-timed'; box.className = 'buffs timed'; $('#h-buffs').after(box); }
      box.innerHTML = tl.map(([k, v]) => `<div class="tmd" title="${esc(v.name)}"><span class="tmd-i">${ui.icon(v.item)}</span><b>${Math.ceil((v.until - now) / 60000)}분</b><small>${esc(v.name.replace(/\s*\(.*\)/, ''))}</small></div>`).join('');
    }
  };
  const baseShow = hud.show;
  hud.show = on => { last = {}; baseShow(on); if (on) applyQuestStyle(); };

  // 해방 게이지가 꽉 차면 알림
  BW.bus.on('libReady', () => { ui.toast(`해방 게이지 100%! ${BW.sys.input.keyName('liberate')} 키로 해방`, 'ok'); ui.sfx('rare'); });
  BW.bus.on('debuff', (id, def) => ui.log(`${def.icon} ${def.name}: ${def.desc}`, 'use'));
})();
