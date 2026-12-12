"""
balance_lab.py — 보스 밸런스랩 (/시뮬레이션_밸런스랩 이 실행한다) · DIR-005 2026-12-08
------------------------------------------------------------------
하는 일
  1) 게임 파일(src/data · src/systems)과 src/dev/bosssim.js를 크롬(창 없이)에서 그대로 돌린다
     → 게임과 '같은 공식'으로 직업 5종 × 보스 × 난이도의 처치 시간 · 받는 피해 · 목표 맞춤 HP 계산
  2) 결과를 표로 출력하고 dashboard/dashboard-data.js 의 bossLab 에 기록 (대시보드 04 밸런스 랩 탭에 표시)
  3) --apply 를 주면 src/data/bosses.js 의 hp를 '목표 맞춤 HP'(5,000 단위 반올림)로 바꾼다
     (판정이 '적정'이 아닌 칸만 · --apply-all 은 전부)

사용법 (blade-warriors 폴더에서)
  python tools/balance_lab.py                 # 계산 + 대시보드 기록
  python tools/balance_lab.py --apply         # 적정이 아닌 난이도의 HP를 권장값으로 + 다시 계산 + 기록
  python tools/balance_lab.py --uptime 0.8    # 딜 가동률을 바꿔서 (기록은 안 함)
  python tools/balance_lab.py --no-dash       # 대시보드에 기록하지 않음
필요: Google Chrome 또는 Microsoft Edge (Node.js 불필요)
"""
import argparse
import html as H
import io
import json
import os
import re
import subprocess
import sys
import tempfile

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
ROOT = os.path.dirname(GAME)
DASH = os.path.join(ROOT, "dashboard")
BROWSERS = [r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"]


def file_url(p):
    from urllib.parse import quote
    return "file:///" + quote(p.replace("\\", "/"), safe="/:") + "/"


def run_sim(uptime=None):
    """dev.html의 스크립트 목록을 그대로 쓰되(항상 게임과 같은 파일), 화면·잠금 대신 시뮬레이터만 실행."""
    page = io.open(os.path.join(GAME, "dev.html"), encoding="utf-8").read()
    for s in ("src/dev/secrets.js", "src/dev/devlock.js", "src/dev/dev.js"):
        page = page.replace(f'<script src="{s}"></script>', "")
    opt = json.dumps({"uptime": uptime} if uptime else {})
    runner = ("<script>try{const r=BW.bossSim.all(" + opt + ");r.meta=meta();document.body.insertAdjacentHTML('beforeend','<pre id=\"OUT\">'+"
              "JSON.stringify(r).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</pre>');}catch(e){document.body.insertAdjacentHTML('beforeend','<pre id=\"ERR\">'+e.stack+'</pre>');}"
              "function meta(){const B=BW.data.bosses;return{target:B.simTarget,diff:B.difficulties,bosses:Object.fromEntries(Object.entries(B.list).map(([k,b])=>[k,{name:b.name,title:b.title,color:b.color,"
              "debuffs:Object.values(b.debuffs).map(d=>({name:d.name,icon:d.icon,desc:d.desc})),gimmicks:b.gimmicks.map(g=>({name:g.name,desc:g.desc,modes:g.modes||null}))}]))};}</script>")
    page = page.replace("</body>", runner + "</body>")
    page = page.replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="' + file_url(GAME) + '">', 1)
    exe = next((b for b in BROWSERS if os.path.exists(b)), None)
    if not exe:
        sys.exit("크롬 또는 엣지를 찾지 못했습니다")
    tmp = tempfile.mkdtemp(prefix="bwlab_")
    src = os.path.join(tmp, "lab.html")
    io.open(src, "w", encoding="utf-8").write(page)
    out = subprocess.run([exe, "--headless=new", "--user-data-dir=" + os.path.join(tmp, "prof"), "--allow-file-access-from-files",
                          "--virtual-time-budget=20000", "--dump-dom", "file:///" + src.replace("\\", "/")],
                         capture_output=True, timeout=300).stdout.decode("utf-8", "replace")
    out = out[out.rfind("</script>"):]          # 실행 스크립트 글자 말고, 실행 결과(맨 뒤 <pre>)만 본다
    m = re.search(r'<pre id="OUT">(.*?)</pre>', out, re.S)
    if not m:
        e = re.search(r'<pre id="ERR">(.*?)</pre>', out, re.S)
        sys.exit("시뮬레이션 실패: " + (H.unescape(e.group(1)) if e else "결과 없음"))
    return json.loads(H.unescape(m.group(1)))


def show(res):
    print(f"[밸런스랩] 빌드 {res['version']} · 딜 가동률 {round(res['uptime'] * 100)}% · {res['note']}")
    print(f"  {'보스':<12}{'난이도':<6}{'최소Lv':>6}{'HP':>10}{'처치(초)':>10}{'목표':>6}{'받는피해':>8}{'판정':>10}{'권장HP':>10}")
    for r in res["rows"]:
        print(f"  {r['name'][:10]:<12}{r['modeName']:<6}{r['minLv']:>6}{r['hp']:>10,}{r['ttkAvg']:>10}{r['target']:>6}{r['takenAvg']:>7}×  {r['verdict']:<8}{r['recHp']:>10,}")


def apply_hp(res, all_rows=False):
    p = os.path.join(GAME, "src", "data", "bosses.js")
    s = io.open(p, encoding="utf-8").read()
    n = 0
    for r in res["rows"]:
        if not all_rows and r["verdict"].startswith("적정"):
            continue
        new = int(round(r["recHp"] / 5000.0) * 5000)
        b = s.find(f'"{r["bid"]}": {{')
        mm = re.compile(r'("' + r["mode"] + r'":\s*\{\s*"minLv":\s*\d+,\s*"lv":\s*\d+,\s*"hp":\s*)(\d+)').search(s, b)
        if b < 0 or not mm:
            print("  ! 못 찾음:", r["bid"], r["mode"]); continue
        seg = s[mm.end(): s.find("}", mm.end())]
        if '"labLock": true' in seg:      # 운영자가 정한 HP (예: 거신 시련 ×10) — 바꾸지 않음
            print(f"  고정 {r['name']} [{r['modeName']}] HP {int(mm.group(2)):,} (labLock)"); continue
        if int(mm.group(2)) != new:
            print(f"  HP 변경 {r['name']} [{r['modeName']}] {int(mm.group(2)):,} → {new:,}")
            s = s[:mm.start(2)] + str(new) + s[mm.end(2):]
            n += 1
    io.open(p, "w", encoding="utf-8", newline="\n").write(s)
    return n


def write_dash(res):
    sys.path.insert(0, DASH)
    import refresh_dashboard as RD
    d = RD.load()
    rows = [{k: r[k] for k in ("bid", "mode", "name", "modeName", "minLv", "bossLv", "hp", "def", "defRate", "atk", "target", "takenTarget",
                                "ttkAvg", "ttkMin", "ttkMax", "takenAvg", "maxHitPct", "recHp", "verdict", "curve")} |
            {"jobs": {j: {k: x[k] for k in ("cp", "maxHp", "skill", "dps", "dpsLib", "ttk", "taken", "recHp")} for j, x in r["jobs"].items()}}
            for r in res["rows"]]
    d["bossLab"] = {"source": "blade-warriors/tools/balance_lab.py (src/dev/bosssim.js)", "at": __import__("datetime").datetime.now().strftime("%Y-%m-%d %H:%M"),
                    "version": res["version"], "uptime": res["uptime"], "note": res["note"], "meta": res["meta"], "rows": rows}
    RD.save(d)
    print("  → dashboard-data.js 'bossLab' 기록 (HTML 반영은 refresh_dashboard.py --build)")


def main():
    ap = argparse.ArgumentParser(description="보스 밸런스랩")
    ap.add_argument("--apply", action="store_true", help="적정이 아닌 난이도의 HP를 권장값으로")
    ap.add_argument("--apply-all", action="store_true", help="모든 난이도의 HP를 권장값으로")
    ap.add_argument("--uptime", type=float, help="딜 가동률 (기본 bosses.js simTarget.uptime) — 주면 대시보드에 기록하지 않음")
    ap.add_argument("--no-dash", action="store_true")
    a = ap.parse_args()
    res = run_sim(a.uptime)
    show(res)
    if a.apply or a.apply_all:
        n = apply_hp(res, a.apply_all)
        print(f"  bosses.js HP {n}곳 변경")
        if n:
            res = run_sim(a.uptime); show(res)
    if not a.no_dash and not a.uptime:
        write_dash(res)


if __name__ == "__main__":
    main()
