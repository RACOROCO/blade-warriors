// =============================================================
// 블레이드 워리어스 — 전역 네임스페이스
// -------------------------------------------------------------
// 왜 이렇게? Node.js/Vite 없이도 index.html을 더블클릭하면 바로 실행되도록
// ES 모듈(import) 대신 "스크립트를 순서대로 읽고 BW라는 상자 하나에 모으는" 방식을 쓴다.
// 나중에 Vite로 옮길 때는 BW.xxx 를 import/export 로 바꾸기만 하면 된다.
// =============================================================
window.BW = {
  VERSION: '0.2.13-exp',   // 실험 빌드 버전 (CHANGELOG.md와 맞출 것)
  data: {},               // src/data/*.js  — 밸런스 숫자 (코드 수정 없이 튜닝)
  sys: {},                // src/systems/*.js — 저장, 입력, 스탯 계산, 인벤토리
  ui: {},                 // src/ui/*.js — HTML 화면(HUD, 창, 터치 버튼)
  scenes: {},             // src/scenes/*.js — Phaser 장면
  state: null,            // 현재 플레이 중인 캐릭터 세이브 데이터
  slot: -1,               // 현재 캐릭터 슬롯 번호 (0~2)
  world: null             // 지금 돌아가는 사냥터/마을 장면 (없으면 null)
};

// -------------------------------------------------------------
// 이벤트 버스: "레벨업했다", "가방이 바뀌었다" 같은 소식을 방송하는 확성기.
// 시스템 코드는 화면을 몰라도 되고, 화면은 소식만 듣고 다시 그리면 된다.
// -------------------------------------------------------------
BW.bus = (function () {
  const handlers = {};
  return {
    on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); return fn; },
    off(ev, fn) { handlers[ev] = (handlers[ev] || []).filter(f => f !== fn); },
    emit(ev, ...args) {
      (handlers[ev] || []).slice().forEach(fn => {
        try { fn(...args); } catch (e) { console.error('[bus]', ev, e); }
      });
    }
  };
})();

// 자주 쓰는 작은 도구들
BW.util = {
  rand: (a, b) => a + Math.random() * (b - a),
  randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  fmt: n => Math.floor(n).toLocaleString('ko-KR'),
  hex: css => parseInt(String(css).replace('#', ''), 16),
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  // 한국어 조사 고르기: 받침이 있으면 a(과/을), 없으면 b(와/를)  예) josa('렌','과','와') → '렌과'
  josa: (word, a, b) => { const c = String(word).charCodeAt(String(word).length - 1) - 0xAC00; return word + (c >= 0 && c <= 11171 && c % 28 ? a : b); },
  isTouch: () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0,
  // 테스트 모드(?test)에서는 세이브를 따로 쓴다 → 운영자 세이브를 건드리지 않음
  isTest: () => /[?&]test\b/.test(location.search)
};
