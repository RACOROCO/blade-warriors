// =============================================================
// fxlab.js — 스킬 이펙트 실험실 (DIR-021, 2026-12-12)
//   개발자 페이지 '✨ 스킬 이펙트' 탭이 게임을 iframe으로 띄울 때만 켜진다: index.html?test&fxlab&job=warrior
//   · ?test → 운영자 세이브와 다른 저장 칸을 쓴다 (실제 캐릭터는 절대 건드리지 않음)
//   · 직업별 Lv 150 · 3차 전직 · 모든 스킬 만렙 임시 캐릭터 + 맞아도 안 죽는 허수아비 3개
//   · 개발자 페이지가 postMessage로 { cmd:'cast', id } · { cmd:'job', job } · { cmd:'rev', rev:1|2 } 를 보낸다
//   · rev 1 = 리버전 1 보관본(src/data/skillfx_rev1.js) · rev 2 = 지금 이펙트(src/data/skillfx.js)
// =============================================================
(function () {
  if (!/[?&]fxlab\b/.test(location.search)) return;
  BW.fxlab = true;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const P = new URLSearchParams(location.search);
  let job = P.get('job') || 'warrior';
  const CUR = BW.data.skillfx;
  const MAP = { name: '이펙트 실험실', lv: [1, 150], width: 1800, desc: '스킬 이펙트 확인용', deco: 'nebula', stars: 1,
    sky: ['#020414', '#1a2a6a'], ground: '#141a3a', groundTop: '#9ad8ff', platforms: [[700, 420, 400]], spawns: [], portals: [] };
  BW.data.maps.fxlab = MAP;
  // 화면을 가리는 안내 패널 · 퀘스트 알림은 숨긴다
  const css = document.createElement('style'); css.textContent = '.kg, #kg, [class^="kg"], .quest-hud, #h-quest { display: none !important; }'; document.head.appendChild(css);

  function loadRev1() {
    return new Promise(res => {
      if (BW.data.skillfx_rev1) return res();
      const s = document.createElement('script'); s.src = 'src/data/skillfx_rev1.js'; s.onload = res; s.onerror = res; document.head.appendChild(s);
    });
  }
  const W = () => BW.game && BW.game.scene.getScene('World');
  const post = m => { try { parent.postMessage(Object.assign({ from: 'fxlab' }, m), '*'); } catch (e) { /* 무시 */ } };

  async function start(j) {
    job = j;
    const st = BW.sys.save.blank('이펙트', job), J = BW.data.jobs[job];
    st.lv = 150; st.adv = 3; st.flags.trial2 = st.flags.trial100 = true; st.flags.starterPet = true;
    st.quest.idx = BW.data.quests.length; st.hp = 1e9; st.mp = 1e9;
    BW.data.skills[job].forEach(s => { if (s.maxLv > 0) st.skills[s.id] = s.maxLv; });
    const pts = 149 * BW.data.balance.statPerLevel; st.stats[J.main] += Math.round(pts * 0.8); st.stats[J.sub] += pts - Math.round(pts * 0.8);
    BW.state = st; BW.slot = 0;
    BW.sys.save.persist = () => {};                     // 실험실에서는 아무것도 저장하지 않는다
    const sc = BW.game.scene;
    if (sc.isActive('Title')) sc.stop('Title');
    sc.start('World', { map: 'fxlab', x: 520 });
    for (let i = 0; i < 40 && !(W() && W().player && W().mapId === 'fxlab'); i++) await sleep(100);
    const sel = document.querySelector('#select'); if (sel) sel.classList.add('hidden');
    await sleep(400);
    setup();
    post({ cmd: 'ready', job, skills: BW.data.skills[job].filter(s => s.type !== 'passive' && s.maxLv >= 0).map(s => ({ id: s.id, name: s.name, tier: s.tier, form: s.form || s.type })) });
  }
  // 허수아비: 체력이 끝없고 움직이지 않는다 · 플레이어는 맞지 않는다
  function setup() {
    const w = W(); if (!w) return;
    w.hurt = function () {}; w.touchMob = function () {};
    BW.ui.closeAll && BW.ui.closeAll(); document.querySelectorAll('.banner,.toast,.letter-fly').forEach(e => e.remove());
    w.mobs.forEach(m => m.destroy && m.destroy()); w.mobs = [];
    const base = 'nebula_golem';
    [[680, 600], [800, 600], [760, 370]].forEach(([x, y]) => {
      const m = w.spawnMob(base, { x: [x, x] }, { hp: 1e12, atk: 0, lv: 150, exp: 0, steel: [0, 0], drops: [] });
      m.y = y; m.body.reset(x, y); m.maxHp = m.hp = 1e12; m.stunUntil = performance.now() + 1e12; m.D = Object.assign({}, m.D, { aggressive: false, speed: 0, respawn: 1 });
    });
    w.player.x = 560; w.player.body.reset(560, 600); w.facing = 1; w.player.setFlipX(false);
  }
  // 스킬 하나 쓰기: 아무 칸(skill8)에 잠시 놓고 쓴다 · 키다운은 2.2초 누르고 있기
  async function cast(id) {
    const w = W(), C = BW.sys.char; if (!w || !w.player) return;
    const s = C.skillById(id); if (!s) return;
    const st = BW.state, dv = C.derived(); st.mp = dv.maxMp; st.hp = dv.maxHp;
    w.player.x = 560; w.player.body.reset(560, w.player.y); w.facing = 1; w.player.setFlipX(false);
    w.mobs.forEach(m => { if (m.dead) { m.dead = false; m.hp = m.maxHp; m.setAlpha(1).setVisible(true); m.body.enable = true; } });
    C.runtime.cd[id] = 0; w.actionUntil = 0; if (w.ch) w.chEnd();
    st.slotMap = st.slotMap || {}; const slot = s.slot === 'attack' ? 'attack' : 'skill8'; if (slot !== 'attack') st.slotMap.skill8 = id;
    if (s.form === 'channel') { BW.sys.input.press(slot); for (let i = 0; i < 22; i++) { st.mp = dv.maxMp; await sleep(100); } BW.sys.input.release(slot); }
    else w.useSlot(slot, true);
    post({ cmd: 'cast', id, name: s.name });
  }
  window.addEventListener('message', async e => {
    const d = e.data || {}; if (d.to !== 'fxlab') return;
    if (d.cmd === 'job' && d.job && BW.data.jobs[d.job]) await start(d.job);
    if (d.cmd === 'cast') await cast(d.id);
    if (d.cmd === 'rev') {
      if (+d.rev === 1) { await loadRev1(); BW.data.skillfx = BW.data.skillfx_rev1 || CUR; }
      else BW.data.skillfx = CUR;
      post({ cmd: 'rev', rev: +d.rev, style: BW.data.skillfx.style || 1 });
    }
  });
  (async () => {
    for (let i = 0; i < 100 && !(BW.game && BW.game.isBooted); i++) await sleep(100);
    await sleep(600);
    if (+P.get('rev') === 1) { await loadRev1(); BW.data.skillfx = BW.data.skillfx_rev1 || CUR; }
    await start(job);
  })();
})();
