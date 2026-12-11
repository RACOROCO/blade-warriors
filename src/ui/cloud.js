// =============================================================
// cloud.js — 계정 로그인(구글) + 클라우드 저장 (2026-12-11 DIR-015)
// 흐름
//   1) 메뉴(Esc) 또는 캐릭터 선택 화면 아래 '☁ 계정 로그인' → 구글 로그인
//   2) 로그인하면 이 기기 저장과 클라우드 저장의 '마지막 플레이 시간'을 비교
//      - 클라우드가 없거나 이 기기가 더 최신 → 클라우드에 올림
//      - 클라우드가 더 최신 → 이 기기에 캐릭터가 없으면 바로 받아옴, 있으면 어느 쪽을 쓸지 물어봄
//   3) 그 뒤로는 게임이 저장될 때마다 2분(autoUploadSec) 안에 자동으로 클라우드에도 올림 (앱을 내릴 때는 바로)
// 저장 내용은 '저장 코드'와 같은 형식(BW1:...)이라, 기존 저장 코드 기능·백업 규칙을 그대로 쓴다.
// Firebase 설정(src/data/cloud.js)이 비어 있으면 아무것도 불러오지 않는다 → 지금 게임에는 영향 없음.
// =============================================================
(function () {
  const ui = BW.ui, C = () => BW.data.cloud, esc = BW.util.esc || (s => String(s));
  const FLAG = 'bw_cloud_on';            // 이 기기에서 로그인한 적 있음 → 다음 실행 때 자동 연결
  const configured = () => { const f = C().firebase || {}; return !!(f.apiKey && f.projectId); };
  const webOk = () => location.protocol === 'https:' || location.hostname === 'localhost';
  let fb = null, user = null, msg = '', busy = false, timer = null, pending = null, cloudInfo = null;

  const fmtT = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
  const localInfo = () => BW.sys.save.summary();
  const refresh = () => ui.rerender && ui.rerender(['cloud']);
  const say = (m, kind) => { msg = m; refresh(); if (kind) BW.bus.emit('toast', m, kind); };

  // Firebase 라이브러리는 처음 필요할 때만 인터넷에서 받는다 (로그인 안 하는 사람은 0KB)
  async function load() {
    if (fb) return fb;
    const base = `https://www.gstatic.com/firebasejs/${C().sdk}/`;
    const [app, auth, fs] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(base + 'firebase-' + n + '.js')));
    const a = app.initializeApp(C().firebase);
    fb = { auth, fs, A: auth.getAuth(a), D: fs.getFirestore(a) };
    auth.onAuthStateChanged(fb.A, u => {
      user = u || null;
      if (user) { localStorage.setItem(FLAG, '1'); sync(); } else refresh();
    });
    return fb;
  }
  const ref = () => fb.fs.doc(fb.D, C().collection, user.uid);

  async function login() {
    if (busy) return; busy = true; say('구글 로그인 창을 여는 중…');
    try {
      await load();
      const p = new fb.auth.GoogleAuthProvider();
      try { await fb.auth.signInWithPopup(fb.A, p); }
      catch (e) {   // 팝업이 막힌 기기는 페이지 이동 방식으로
        if (/popup-blocked|operation-not-supported/.test(e.code || '')) { await fb.auth.signInWithRedirect(fb.A, p); return; }
        throw e;
      }
    } catch (e) { say('로그인 실패: ' + (e.code || e.message || e), 'warn'); }
    finally { busy = false; refresh(); }
  }
  async function logout() {
    try { await push(); } catch (e) { /* 마지막 업로드 실패해도 로그아웃은 진행 */ }
    localStorage.removeItem(FLAG);
    if (fb) await fb.auth.signOut(fb.A);
    user = null; pending = null; cloudInfo = null; say('로그아웃했습니다 (이 기기 저장은 그대로 남아요)');
  }

  // 이 기기 저장 → 클라우드
  async function push() {
    if (!user || !fb) return;
    clearTimeout(timer); timer = null;
    const code = BW.sys.save.exportCode(), info = BW.sys.save.inspectCode(code);
    const doc = { code, t: info.localT, at: Date.now(), ver: BW.VERSION, chars: info.chars, dev: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? '휴대폰' : 'PC' };
    await fb.fs.setDoc(ref(), doc);
    cloudInfo = doc; pending = null; refresh();
  }
  // 클라우드 → 이 기기 (기존 저장은 save.js가 자동 백업)
  function pull(c) {
    const err = BW.sys.save.importCode(c.code);
    if (err) { say(err, 'warn'); return; }
    pending = null;
    if (BW.state) {        // 플레이 중이면 지금 캐릭터가 받은 저장을 덮어쓰지 않게 비우고 새로 시작
      BW.state = null; BW.slot = -1;
      say('클라우드 저장을 받았습니다 — 게임을 다시 불러옵니다', 'ok');
      setTimeout(() => location.reload(), 600);
    } else { say('클라우드 저장을 받았습니다', 'ok'); ui.select && ui.select.show(); }
  }
  // 로그인 직후 · 앱 시작 때: 어느 쪽이 최신인지 비교
  async function sync() {
    if (!user) return;
    try {
      if (BW.state) persist0.call(BW.sys.save);                // 플레이 중이면 지금 상태부터 기기에 저장
      const snap = await fb.fs.getDoc(ref()), c = snap.exists() ? snap.data() : null;
      cloudInfo = c;
      const L = localInfo(), gap = C().newerGapSec * 1000;
      if (!c) { await push(); say('클라우드에 처음 저장했습니다 — 이제 다른 기기에서도 이 계정으로 이어서 할 수 있어요', 'ok'); return; }
      if (c.t > L.localT + gap) {
        if (!L.chars.length) pull(c);                           // 이 기기에 캐릭터가 없으면 바로 받기
        else { pending = c; say('클라우드에 더 최신 저장이 있어요 — 어느 쪽을 쓸지 골라 주세요'); ui.open('cloud'); }
      } else if (L.localT > c.t + gap) { await push(); say('이 기기 저장을 클라우드에 올렸습니다'); }
      else say('클라우드와 같은 저장입니다');
    } catch (e) { say('클라우드 연결 실패: ' + (e.code || e.message || e), 'warn'); }
  }

  // 게임이 저장될 때마다 → 잠시 뒤 클라우드에도 (자주 올리지 않게 모아서 한 번)
  const persist0 = BW.sys.save.persist;
  BW.sys.save.persist = function () {
    persist0.apply(this, arguments);
    if (user && !pending && !timer) timer = setTimeout(() => push().catch(() => {}), C().autoUploadSec * 1000);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && user && timer) push().catch(() => {}); });

  // 다음 실행 때 자동 연결 (한 번 로그인한 기기만 라이브러리를 받는다)
  if (configured() && webOk() && localStorage.getItem(FLAG)) load().catch(() => {});

  BW.cloud = { configured, get user() { return user; }, login, logout, push, sync };

  ui.registerWindow('cloud', {
    title: '☁ 계정 로그인 · PC/휴대폰 같은 진행', cls: 'w-cloud',
    render() {
      const L = localInfo();
      const local = `<div class="cl-row"><b>이 기기</b><span>${L.chars.length ? esc(L.chars.join(' · ')) : '캐릭터 없음'}</span><small>${fmtT(L.localT)}</small></div>`;
      let body;
      if (!configured()) {
        body = `<p class="cl-p">계정 서버(Firebase) 연결을 준비하고 있습니다. 연결되면 <b>구글 계정으로 로그인</b>해서 PC와 휴대폰에서 같은 캐릭터로 이어서 할 수 있어요.</p>
          <p class="cl-p dim">그 전까지는 <b>저장 코드</b>로 옮겨 주세요.</p>${local}
          <div class="cl-btns"><button data-c="code">저장 코드 열기</button></div>`;
      } else if (!webOk()) {
        body = `<p class="cl-p">로그인은 웹 주소(https)로 접속했을 때만 됩니다. 파일로 직접 연 게임에서는 <b>저장 코드</b>를 써 주세요.</p>${local}
          <div class="cl-btns"><button data-c="code">저장 코드 열기</button></div>`;
      } else if (!user) {
        body = `<p class="cl-p">구글 계정으로 로그인하면 이 기기의 캐릭터가 클라우드에 저장되고, 다른 기기에서 같은 계정으로 로그인하면 그대로 이어집니다.</p>${local}
          <div class="cl-btns"><button class="pri" data-c="login" ${busy ? 'disabled' : ''}>G 구글로 로그인</button></div>`;
      } else {
        const c = cloudInfo;
        const cloud = `<div class="cl-row"><b>클라우드</b><span>${c ? esc((c.chars || []).join(' · ') || '캐릭터 없음') : '아직 없음'}</span><small>${c ? fmtT(c.t) + ' · ' + esc(c.dev || '') : '-'}</small></div>`;
        const ask = pending ? `<div class="cl-warn">클라우드 저장이 이 기기보다 최신입니다. 어느 쪽을 쓸까요?
            <div class="cl-btns"><button class="pri" data-c="pull">클라우드 저장 받기</button><button data-c="push">이 기기 저장으로 덮어쓰기</button></div></div>` : '';
        body = `<p class="cl-p">로그인: <b>${esc(user.displayName || '')}</b> <span class="dim">${esc(user.email || '')}</span><br><span class="dim">게임이 저장되면 ${C().autoUploadSec}초 안에 클라우드에도 자동 저장됩니다.</span></p>
          ${local}${cloud}${ask}
          <div class="cl-btns">${pending ? '' : '<button data-c="push">지금 클라우드에 저장</button><button data-c="sync">클라우드 확인</button>'}<button data-c="logout">로그아웃</button></div>`;
      }
      return body + (msg ? `<div class="cl-msg">${esc(msg)}</div>` : '');
    },
    onClick(e) {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const a = b.dataset.c; ui.sfx('ui');
      if (a === 'code') { ui.close('cloud'); ui.open('savecode'); }
      if (a === 'login') login();
      if (a === 'logout') logout();
      if (a === 'push') push().then(() => say('클라우드에 저장했습니다', 'ok')).catch(err => say('저장 실패: ' + (err.code || err.message), 'warn'));
      if (a === 'sync') { say('확인 중…'); sync(); }
      if (a === 'pull' && pending) pull(pending);
    }
  });
})();
