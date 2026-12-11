// =============================================================
// audio.js — 효과음 · 보이스 · BGM 재생
// 왜 HTML <audio>? index.html을 더블클릭(file://)으로 열면 Phaser/WebAudio의 파일 읽기(XHR)가
// 막히지만, <audio> 태그는 file://에서도 재생된다. 휴대폰 단일 파일 빌드에서는 소리가
// data: 주소로 HTML 안에 들어가므로(BW.AUDIO_INLINE) 같은 코드가 그대로 동작한다.
// 브라우저 규칙: 사용자가 화면을 한 번 누르거나 키를 눌러야 소리를 낼 수 있다 → unlock()
// 음량·음소거는 기기별 설정(localStorage 'bw_audio') — 캐릭터 세이브와 무관
// =============================================================
(function () {
  const PREF = 'bw_audio';
  const A = () => BW.data.audio;
  let pref = { master: 0.8, sfx: 1, bgm: 0.7, mute: false };
  try { Object.assign(pref, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch (e) { /* 기본값 */ }
  let unlocked = false, wantBgm = null, curBgm = null, bgmEl = null, fadeTimer = null;
  const lastPlay = {};
  const pool = {};                 // 파일 → 미리 만든 <audio> 여러 개 (겹쳐 재생용)
  const canOgg = (() => { try { return !!document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'); } catch (e) { return false; } })();

  function src(file) {
    const path = A().base + file;
    return (window.BW_AUDIO_INLINE && BW_AUDIO_INLINE[path]) || path;
  }
  function save() { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) { /* 무시 */ } }

  // ogg를 못 트는 브라우저(일부 아이폰)용 비상 소리: 아주 짧은 전자음
  let ctx = null;
  function beep(name) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      const f = 220 + (name.charCodeAt(0) * 37 + name.length * 91) % 660;
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.04 * pref.master * pref.sfx, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.13);
    } catch (e) { /* 소리 없이 진행 */ }
  }

  function getEl(file) {
    const list = pool[file] || (pool[file] = []);
    let el = list.find(a => a.paused || a.ended);
    if (!el && list.length < 4) { el = new Audio(src(file)); el.preload = 'auto'; list.push(el); }
    return el || list[0];
  }

  function play(name, opt) {
    if (pref.mute || !unlocked) return;
    const d = A().sfx[name]; if (!d) return;
    const t = performance.now();
    if (t - (lastPlay[name] || 0) < (d.gap || 50)) return;   // 같은 소리가 너무 촘촘하면 생략 (귀 피로 방지)
    lastPlay[name] = t;
    if (!canOgg) { beep(name); return; }
    const file = d.files[Math.floor(Math.random() * d.files.length)];
    const el = getEl(file);
    try {
      el.currentTime = 0;
      el.volume = Math.max(0, Math.min(1, (d.vol || 0.5) * pref.master * pref.sfx * ((opt && opt.vol) || 1)));
      const p = el.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* 무시 */ }
  }

  // BGM: 맵 이동 시 같은 곡이면 이어서, 다른 곡이면 0.6초 페이드
  function bgm(track) {
    wantBgm = track;
    if (!unlocked) return;
    if (track === curBgm && bgmEl && !bgmEl.paused) return;
    let d = track && A().bgm[track];
    // ogg를 못 트는 기기: 대체 곡을 조금 빠르게 (해방 BGM)
    if (d && !canOgg && /\.ogg$/.test(d.file) && d.fallback) d = Object.assign({}, A().bgm[d.fallback], { rate: d.rate });
    const old = bgmEl;
    curBgm = track;
    if (fadeTimer) clearInterval(fadeTimer);
    if (old) { const v0 = old.volume; let k = 0; const ft = setInterval(() => { k++; old.volume = Math.max(0, v0 * (1 - k / 6)); if (k >= 6) { clearInterval(ft); old.pause(); } }, 100); }
    if (!d || pref.mute) { bgmEl = null; return; }
    const el = new Audio(src(d.file)); el.loop = true; el.volume = 0;
    if (d.rate) { el.playbackRate = d.rate; try { el.preservesPitch = false; } catch (e) { /* 무시 */ } }
    bgmEl = el;
    const target = () => Math.min(1, d.vol * pref.master * pref.bgm);
    const p = el.play(); if (p && p.catch) p.catch(() => {});
    let k = 0; fadeTimer = setInterval(() => { k++; el.volume = target() * Math.min(1, k / 6); if (k >= 6) clearInterval(fadeTimer); }, 100);
  }
  function mapBgm(mapId) { bgm(A().mapBgm[mapId] || A().mapBgm.village); }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume && ctx.resume(); } catch (e) { /* 무시 */ }
    if (wantBgm) bgm(wantBgm);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { once: false, passive: true }));

  BW.sys.audio = {
    play, bgm, mapBgm, unlock,
    get pref() { return pref; },
    current: () => curBgm,
    toggleMute() { pref.mute = !pref.mute; save(); if (pref.mute) { if (bgmEl) bgmEl.pause(); } else { const w = wantBgm; curBgm = null; bgm(w); } return pref.mute; },
    setVol(kind, v) { pref[kind] = Math.max(0, Math.min(1, v)); save(); if (bgmEl && curBgm) bgmEl.volume = Math.min(1, A().bgm[curBgm].vol * pref.master * pref.bgm); }
  };
})();
