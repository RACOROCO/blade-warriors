// =============================================================
// save.js — 캐릭터 저장 (계정 1개 = 캐릭터 슬롯 3개) · 저장 장소는 store.js(BW.store)가 정한다
// 2026-12-09: localStorage 직접 호출 → BW.store 로 교체 (포털 클라우드 저장을 붙일 자리)
// 왜 localStorage? 서버 없이 무료로, 새로고침해도 남는 가장 간단한 저장소라서.
// =============================================================
(function () {
  const KEY = 'bladewarriors_save_v1' + (BW.util.isTest() ? '_test' : ''); // 테스트 모드는 별도 세이브
  const SLOTS = 3;

  // 세이브 버전: 2 = 2026-12-08 (점프 ↑ · 지도 M · 특전 · 전투력)
  //             3 = 2026-12-08 DIR-005 (스탯 S · 물약 1/2 · 펫 · 해방 · 보스 원정 · 시간제 쿠폰)
  //             4 = 2026-12-09 DIR-006 (EXP 조정계수 · 펫 도감 · 훈장 · 키 8/Tab/O)
  const SAVE_VER = 4;

  // 업데이트 전에 원본 세이브를 버전별로 한 번 복사해 둔다 (진행 상황을 절대 잃지 않기 위해)
  function backupOnce() {
    try {
      const raw = BW.store.getItem(KEY); if (!raw) return;
      const bk = KEY + '_backup_' + BW.VERSION;
      if (!BW.store.getItem(bk)) BW.store.setItem(bk, raw);
    } catch (e) { /* 저장 공간 부족 등 → 백업 없이 진행 */ }
  }
  backupOnce();

  // 예전 세이브를 새 규칙에 맞게 고친다 (값을 지우지 않고 '채우기·바꾸기'만 한다)
  function migrate(st) {
    if (!st) return st;
    const hadAuto = !!(st.keybinds && 'auto' in st.keybinds);
    st.keybinds = Object.assign({}, BW.data.keys.defaults, st.keybinds || {});
    // 자동사냥 키 T (T11 · 2026-12-14): 예전 캐릭터가 T를 이미 다른 동작에 쓰고 있으면 자동사냥 키는 비워 둔다 (AUTO 버튼으로는 계속 가능)
    if (!hadAuto && Object.keys(st.keybinds).some(o => o !== 'auto' && st.keybinds[o] === st.keybinds.auto)) st.keybinds.auto = '';
    if ((st.ver || 1) < 2) {
      if (st.keybinds.jump === 'Space') st.keybinds.jump = 'ArrowUp';   // 점프 = ↑ (Space 삭제)
      if (!st.keybinds.map) st.keybinds.map = 'KeyM';
    }
    if ((st.ver || 1) < 3) {
      // 키 이동 (운영자 지시): 스탯 C→S, 버프 스킬 S→W, 물약 Q/W→1/2. 직접 바꾼 키는 건드리지 않는다
      const kb = st.keybinds, mv = [['stat', 'KeyC', 'KeyS'], ['skill2', 'KeyS', 'KeyW'], ['hpPotion', 'KeyQ', 'Digit1'], ['mpPotion', 'KeyW', 'Digit2']];
      mv.forEach(([act, from, to]) => { if (kb[act] === from) kb[act] = to; });
    }
    // 스킬 칸 4~6 (DIR-017): 새 기본 키(Q E R)를 이미 다른 동작에 쓰고 있으면 빈 칸으로 둔다 (스킬창에서 직접 지정)
    // DIR-021: 스킬 칸 7·8 (F · G) — 예전 캐릭터는 키 설정에 칸 자체가 없으니 기본 키를 넣는다 (이미 쓰는 키면 빈 칸)
    ['skill7', 'skill8'].forEach(k => { if (!(k in st.keybinds)) st.keybinds[k] = BW.data.keys.defaults[k] || ''; });
    ['skill4', 'skill5', 'skill6', 'skill7', 'skill8'].forEach(k => {
      const v = st.keybinds[k]; if (!v) return;
      if (Object.keys(st.keybinds).some(o => o !== k && st.keybinds[o] === v)) st.keybinds[k] = '';
    });
    // DIR-018 (2026-12-12): 0.2.11에서 '3차'로 부르던 Lv 60 전직을 '2차'로 정정 → 이미 전직한 캐릭터(adv 3)는 2로, 시련 기록도 새 이름으로
    if (st.adv >= 3 && !(BW.data.balance.advTiers || []).includes(3)) st.adv = 2;
    // DIR-021: 3차 전직(Lv 100)이 열렸다 — 예전(0.2.11 이전) 이름 '3차'로 저장된 Lv 60 전직 캐릭터는 2차로 (3차 시련을 깨지 않은 경우)
    if (st.adv >= 3 && !(st.flags && st.flags.trial100) && st.lv < 100) st.adv = 2;
    if (st.flags && st.flags.trial3) { st.flags.trial2 = true; delete st.flags.trial3; }
    st.slotMap = st.slotMap || {};
    st.potSlots = st.potSlots || {};
    // DIR-020: 가방 24칸 → balance.inventorySize(200)칸. 이미 있는 물건 자리는 그대로, 뒤에 빈칸만 붙인다
    const BAG = BW.data.balance.inventorySize || 24;
    if (Array.isArray(st.bag) && st.bag.length < BAG) st.bag = st.bag.concat(new Array(BAG - st.bag.length).fill(null));      // DIR-019: 1·2번 물약 칸에 등록한 포션                 // 스킬 키 배치 { 칸: 스킬ID } — 비어 있으면 기본 배치
    st.flags = st.flags || {};
    st.flags.perks = st.flags.perks || {};
    st.settings = Object.assign({ guideOpen: true, questAlpha: 0.92, questMini: false }, st.settings || {});
    // 펫 · 해방 · 보스 원정 · 시간제 쿠폰 (없으면 빈 값으로)
    st.pets = st.pets || []; st.petSeq = st.petSeq || st.pets.length;
    if (st.equippedPet === undefined) st.equippedPet = null;
    st.petPity = st.petPity || 0;
    st.lib = Object.assign({ gauge: 0, paidUntil: 0 }, st.lib || {});
    st.timed = st.timed || {};
    st.boss = Object.assign({ day: '', cnt: {}, clear: {}, quests: {}, dayQ: '' }, st.boss || {});
    // 보스 방(전용 맵)에서 저장된 채 끝났으면 마을에서 시작
    const M = BW.data.maps[st.map];
    if (!M || M.arena) { st.map = 'village'; st.x = 1100; }
    st.record = st.record || { kills: 0, playSec: 0, created: Date.now(), lastSeen: Date.now() };
    // ---- SAVE_VER 4 (DIR-006) ----
    if ((st.ver || 1) < 4) {
      // EXP 곡선 변경: 레벨은 그대로 두고, 지금 레벨 안의 진행률(%)만 유지해서 새 필요량으로 옮긴다 ("기성장 캐릭터는 놔두고")
      const C = BW.sys.char;
      if (C && C.needExpOld && st.lv < BW.data.balance.levelCap) {
        const r = Math.min(0.999, (st.exp || 0) / Math.max(1, C.needExpOld(st.lv)));
        st.exp = Math.floor(r * C.needExp(st.lv));
      }
    }
    st.petDex = st.petDex || [...new Set((st.pets || []).map(o => o.pid))];   // 펫 도감 (예전에 가진 펫 = 등록)
    st.medals = st.medals || { got: {}, eq: null };                            // 훈장
    st.ver = SAVE_VER;
    return st;
  }

  function readAll() {
    try {
      const raw = BW.store.getItem(KEY);
      const d = raw ? JSON.parse(raw) : null;
      if (d && Array.isArray(d.slots)) { while (d.slots.length < SLOTS) d.slots.push(null); return d; }
    } catch (e) { console.warn('세이브 읽기 실패', e); }
    return { ver: 1, slots: new Array(SLOTS).fill(null) };
  }

  function writeAll(d) {
    try { BW.store.setItem(KEY, JSON.stringify(d)); return true; }
    catch (e) { console.warn('세이브 쓰기 실패', e); return false; }
  }

  // 새 캐릭터 만들기: 데이터 파일의 시작값을 복사한다 (숫자를 코드에 적지 않기 위해)
  function newChar(name, job) {
    const J = BW.data.jobs[job];
    const I = BW.data.items;
    const st = {
      ver: SAVE_VER, name, job, lv: 1, exp: 0, adv: 0,
      stats: Object.assign({}, J.stats), statPts: 0, sp: 0,
      skills: {}, hp: J.hp, mp: J.mp,
      steel: I.starter.steel,
      equip: {}, bag: new Array(BW.data.balance.inventorySize).fill(null),
      map: 'village', x: 150,
      quest: { idx: 0, prog: 0 },
      flags: {},
      keybinds: Object.assign({}, BW.data.keys.defaults),
      settings: { guideOpen: true },
      cosmetics: [],                       // 외형 상점 자리 (v0.5 이후)
      pets: [], petSeq: 0, equippedPet: null, petPity: 0, petDex: [],   // 펫 (data/pets.js) · petDex = 펫 도감
      medals: { got: {}, eq: null },       // 훈장 (data/medals.js)
      lib: { gauge: 0, paidUntil: 0 },     // 해방 게이지 · 유료 해방 강화 만료 시각
      timed: {},                           // 시간제 쿠폰 (경험치·최종 데미지) 남은 시간
      boss: { day: '', cnt: {}, clear: {}, quests: {}, dayQ: '' },   // 보스 원정 기록
      record: { kills: 0, playSec: 0, created: Date.now(), lastSeen: Date.now() } // lastSeen = v0.3 오프라인 보상용
    };
    // 기본공격은 처음부터 사용 가능
    BW.data.skills[job].forEach(s => { if (s.maxLv === 0) st.skills[s.id] = 1; });
    Object.entries(I.starter.equip).forEach(([slot, id]) => { st.equip[slot] = id.replace('{job}', job); });
    I.starter.bag.forEach((b, i) => { st.bag[i] = { id: b.id, n: b.n }; });
    return st;
  }

  BW.sys.save = {
    SLOTS,
    blank: newChar,            // 개발자 페이지의 샘플 캐릭터용
    list() { return readAll().slots; },
    create(slot, name, job) {
      const d = readAll();
      d.slots[slot] = newChar(name, job);
      writeAll(d);
      return d.slots[slot];
    },
    load(slot) {
      const st = readAll().slots[slot];
      if (!st) return null;
      // 예전 세이브에 새 필드가 없을 때를 대비해 기본값 채우기
      return migrate(st);
    },
    // 기기 간 옮기기용 '저장 코드' (전체 슬롯을 글자 한 줄로) — docs/cross-device-save.md 참고
    exportCode() {
      if (BW.state) this.persist();
      const d = readAll(); d.exportedAt = Date.now();     // 코드 안에 '언제 만든 코드인지' 기록
      return 'BW1:' + btoa(unescape(encodeURIComponent(JSON.stringify(d))));
    },
    // 불러오기 전에 코드 내용을 미리 본다: 언제 만든 코드인지, 이 기기 저장보다 오래됐는지
    inspectCode(code) {
      const c = String(code || '').trim();
      if (!c.startsWith('BW1:')) return { err: '저장 코드 형식이 아닙니다 (BW1: 로 시작해야 해요)' };
      let d; try { d = JSON.parse(decodeURIComponent(escape(atob(c.slice(4))))); } catch (e) { return { err: '저장 코드가 손상되었습니다' }; }
      if (!d || !Array.isArray(d.slots)) return { err: '저장 코드 안에 캐릭터가 없습니다' };
      const newest = slots => Math.max(0, ...slots.filter(Boolean).map(s => (s.record && s.record.lastSeen) || 0));
      const codeT = d.exportedAt || newest(d.slots), localT = newest(readAll().slots);
      const chars = d.slots.filter(Boolean).map(s => `${s.name} Lv${s.lv}`);
      return { codeT, localT, older: localT > codeT, chars };
    },
    importCode(code) {
      const c = String(code || '').trim();
      if (!c.startsWith('BW1:')) return '저장 코드 형식이 아닙니다 (BW1: 로 시작해야 해요)';
      let d;
      try { d = JSON.parse(decodeURIComponent(escape(atob(c.slice(4))))); } catch (e) { return '저장 코드가 손상되었습니다'; }
      if (!d || !Array.isArray(d.slots)) return '저장 코드 안에 캐릭터가 없습니다';
      try { const raw = BW.store.getItem(KEY); if (raw) BW.store.setItem(KEY + '_before_import', raw); } catch (e) { /* 무시 */ }
      while (d.slots.length < SLOTS) d.slots.push(null);
      return writeAll(d) ? '' : '저장 공간이 부족합니다';
    },
    remove(slot) { const d = readAll(); d.slots[slot] = null; writeAll(d); },
    // 이 기기 저장 요약 (저장하지 않고 읽기만) — 클라우드 저장 비교용
    summary() {
      const sl = readAll().slots.filter(Boolean);
      return { localT: Math.max(0, ...sl.map(s => (s.record && s.record.lastSeen) || 0)), chars: sl.map(s => `${s.name} Lv${s.lv}`) };
    },
    // 현재 플레이 중인 캐릭터 저장
    persist() {
      if (!BW.state || BW.slot < 0) return;
      BW.state.record.lastSeen = Date.now();
      try { BW.state.cp = BW.sys.char.powerBreakdown().sustained; } catch (e) { /* 전투력 계산 실패해도 저장은 계속 */ }
      const d = readAll();
      d.slots[BW.slot] = BW.state;
      writeAll(d);
    }
  };
})();
