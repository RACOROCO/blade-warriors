// =============================================================
// devpatch.js — 개발자 페이지(dev.html)에서 '게임에 테스트 적용'한 수치를 게임에 덮어쓴다
// 흐름: dev.html에서 스킬·경험치 수치 수정 → localStorage 'bw_dev_patch' 저장
//       → 게임을 새로고침하면 이 파일이 데이터(src/data)를 읽은 직후 덮어씀
// 원본 파일(src/data/*.js)은 바뀌지 않는다. 확정하려면 dev.html의 '내보내기'로 파일을 교체한다.
// 적용 중에는 화면 위쪽에 빨간 'DEV 패치 적용 중' 띠가 보인다 (실수 방지)
// =============================================================
(function () {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('bw_dev_patch') || 'null'); } catch (e) { p = null; }
  BW.devPatch = { on: false, changes: [] };
  if (!p || !p.on) return;
  Object.entries(p.skills || {}).forEach(([job, list]) => (list || []).forEach(ps => {
    const s = (BW.data.skills[job] || []).find(x => x.id === ps.id);
    if (s) { Object.keys(s).forEach(k => delete s[k]); Object.assign(s, ps); }
  }));
  if (p.exp) Object.assign(BW.data.balance.exp, p.exp);
  BW.devPatch = { on: true, savedAt: p.savedAt, changes: p.changes || [] };
  const badge = () => {
    const b = document.createElement('div');
    b.id = 'devbadge';
    b.textContent = `DEV 패치 적용 중 · 변경 ${BW.devPatch.changes.length}건 (dev.html에서 끄기)`;
    b.title = BW.devPatch.changes.join('\n');
    document.body.appendChild(b);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge); else badge();
})();
