// =============================================================
// devlock.js — 개발자 페이지 잠금 (DIR-005, 2026-12-08)
// 비밀번호를 맞히면 src/dev/secrets.js(잠긴 비밀 정보: 특전·펫 비밀번호)가 풀리고 페이지가 열린다
//   · 비밀번호 원문은 어디에도 저장하지 않는다 → '푸는 데 성공했는가'로 맞았는지 판단
//   · 같은 창(탭)에서 새로고침할 때마다 다시 묻지 않도록, 푼 키를 sessionStorage에 잠깐 둔다 (창을 닫으면 사라짐)
// 한계: 웹 페이지라 코드를 고쳐 잠금 화면만 건너뛸 수는 있다. 하지만 비밀번호 목록은 암호문이라 비밀번호 없이는 볼 수 없다
// =============================================================
(function () {
  const KEY = 'bw_dev_key', HINT = '회사에서 상우님의 팀은?';
  const blob = window.BW_DEV_SECRETS;
  let done;
  BW.devLock = new Promise(r => { done = r; });

  function finish(json) {
    try { BW.devSecrets = JSON.parse(json); } catch (e) { BW.devSecrets = null; }
    const o = document.getElementById('dv-lock'); if (o) o.remove();
    done(BW.devSecrets);
  }
  // 이미 이 창에서 풀었으면 바로 열기
  try {
    const k = sessionStorage.getItem(KEY);
    if (k && blob) { const key = new Uint8Array(k.match(/../g).map(h => parseInt(h, 16))); const j = BW.crypto.openWithKey(key, blob); if (j) { finish(j); return; } }
  } catch (e) { /* 다시 묻는다 */ }

  const o = document.createElement('div');
  o.id = 'dv-lock';
  o.innerHTML = `<form class="dl-box" autocomplete="off">
      <div class="dl-k">// MASTER DEV PAGE · LOCKED</div>
      <h1>블레이드 워리어스 · 개발자 페이지</h1>
      <p>운영자 전용 페이지입니다. 비밀번호를 입력하세요.</p>
      <input type="text" id="dl-pw" placeholder="비밀번호 (입력한 글자가 그대로 보입니다)" lang="ko" autocomplete="off" autocapitalize="off" spellcheck="false" autofocus>
      <div class="dl-row"><button type="submit" class="dl-go">열기</button><button type="button" class="dl-hint">힌트 보기</button></div>
      <div class="dl-msg" id="dl-msg"></div>
    </form>`;
  document.body.appendChild(o);
  const msg = o.querySelector('#dl-msg'), pw = o.querySelector('#dl-pw');
  o.querySelector('.dl-hint').onclick = () => { msg.className = 'dl-msg hint'; msg.textContent = '힌트: ' + HINT; };
  // DIR-009: 한글 조합 중 Enter는 글자 확정용 → 제출하지 않음
  pw.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault(); });
  o.querySelector('form').onsubmit = e => {
    e.preventDefault();
    if (!blob) { msg.className = 'dl-msg bad'; msg.textContent = 'src/dev/secrets.js 파일이 없습니다 (tools/seal.py로 다시 만드세요)'; return; }
    msg.className = 'dl-msg'; msg.textContent = '확인 중…';
    setTimeout(() => {      // 글자가 먼저 그려지도록 한 박자 쉬고 계산 (키 만들기에 0.1~0.5초)
      const key = BW.crypto.deriveKey(BW.crypto.norm(pw.value).trim(), blob), j = BW.crypto.openWithKey(key, blob);
      if (!j) { msg.className = 'dl-msg bad'; msg.textContent = '비밀번호가 틀렸습니다'; pw.select(); return; }
      try { sessionStorage.setItem(KEY, BW.crypto.hex(key)); } catch (e2) { /* 저장 못 해도 진행 */ }
      finish(j);
    }, 30);
  };
  setTimeout(() => pw.focus(), 50);
})();
