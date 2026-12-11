"""앱 설치(PWA) 파일 만들기 — 2026-12-11 (blade-warriors-app-guide Phase 1)

사용: python tools/build_pwa.py            (blade-warriors 폴더 기준 어디서 실행해도 됨)
  1) icons/icon-192.png · icon-512.png  : 아이콘 SVG를 크롬(헤드리스)으로 PNG로 찍는다 (이미 있으면 --icons 로 다시)
  2) service-worker.js                 : index.html이 읽는 파일 + 소리 파일 목록으로 오프라인 캐시 목록을 만든다
     게임을 고친 뒤 이 스크립트를 다시 돌리면 캐시 이름(버전)이 바뀌어 휴대폰 앱이 새 버전을 받는다
"""
import io, os, re, sys, json, hashlib, subprocess, tempfile, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

ICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><radialGradient id="bg" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#1d4a7a"/><stop offset="1" stop-color="#04101e"/></radialGradient>
<linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#bfe9ff"/><stop offset="1" stop-color="#5ab8ff"/></linearGradient>
<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#c8861a"/></linearGradient></defs>
<rect width="512" height="512" rx="0" fill="url(#bg)"/>
<circle cx="256" cy="230" r="170" fill="none" stroke="#7fe3ff" stroke-width="6" opacity=".35"/>
<g transform="rotate(-38 256 256)">
<path d="M244 70 L268 70 L276 330 L236 330 Z" fill="url(#bl)" stroke="#06223a" stroke-width="8"/>
<path d="M256 52 L268 70 L244 70 Z" fill="#fff" stroke="#06223a" stroke-width="6"/>
<rect x="196" y="330" width="120" height="26" rx="8" fill="url(#gd)" stroke="#3a2410" stroke-width="7"/>
<rect x="244" y="356" width="24" height="70" fill="#7a4a22" stroke="#3a2410" stroke-width="7"/>
<circle cx="256" cy="440" r="18" fill="url(#gd)" stroke="#3a2410" stroke-width="7"/></g>
<g transform="rotate(38 256 256)" opacity=".92">
<path d="M244 70 L268 70 L276 330 L236 330 Z" fill="url(#bl)" stroke="#06223a" stroke-width="8"/>
<path d="M256 52 L268 70 L244 70 Z" fill="#fff" stroke="#06223a" stroke-width="6"/>
<rect x="196" y="330" width="120" height="26" rx="8" fill="url(#gd)" stroke="#3a2410" stroke-width="7"/>
<rect x="244" y="356" width="24" height="70" fill="#7a4a22" stroke="#3a2410" stroke-width="7"/>
<circle cx="256" cy="440" r="18" fill="url(#gd)" stroke="#3a2410" stroke-width="7"/></g>
<text x="256" y="486" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="54" fill="#ffd34d" stroke="#3a2410" stroke-width="6" paint-order="stroke">BW</text>
</svg>"""


def make_icons():
    (ROOT / "icons").mkdir(exist_ok=True)
    (ROOT / "icons" / "icon.svg").write_text(ICON_SVG, encoding="utf-8")
    tmp = tempfile.mkdtemp(prefix="bwicon_")
    for n in (192, 512):
        page = os.path.join(tmp, f"i{n}.html")
        svg_n = ICON_SVG.replace('<svg ', '<svg width="%d" height="%d" ' % (n, n))
        io.open(page, "w", encoding="utf-8").write("<html><body style='margin:0;background:#04101e'>" + svg_n + "</body></html>")
        out = ROOT / "icons" / f"icon-{n}.png"
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={n},{n}",
                        "--default-background-color=04101eff", f"--user-data-dir={os.path.join(tmp, 'p')}",
                        f"--screenshot={out}", "file:///" + page.replace("\\", "/")], capture_output=True, timeout=120)
        print("아이콘", out.name, out.exists())


def make_sw():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    files = ["./", "./index.html", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png"]
    files += ["./" + s for s in re.findall(r'(?:src|href)="((?!http|data:)[^"]+\.(?:js|css))"', html) if not s.startswith("src/private/")]
    for p in sorted((ROOT / "assets" / "audio").rglob("*")) if (ROOT / "assets" / "audio").exists() else []:
        if p.is_file() and p.suffix.lower() in (".ogg", ".mp3", ".wav"):
            files.append("./" + p.relative_to(ROOT).as_posix())
    h = hashlib.sha1()
    for f in files[5:]:
        fp = ROOT / f[2:]
        if fp.exists(): h.update(fp.read_bytes())
    h.update(html.encode("utf-8"))
    ver = h.hexdigest()[:10]
    sw = f"""// service-worker.js — 앱 설치(PWA) 오프라인 캐시 · tools/build_pwa.py가 자동으로 만든다 (직접 고치지 말 것)
// 캐시 이름이 바뀌면(게임 파일이 바뀌면) 휴대폰 앱이 새 버전을 받고 옛 캐시를 지운다
const CACHE_NAME = 'bw-{ver}';
const FILES = {json.dumps(files, ensure_ascii=False, indent=0)};
// 2026-12-11: 설치할 때 브라우저 임시 저장(HTTP 캐시)를 서버에 확인하고 바뀐 파일만 새로 받음(cache: 'no-cache') → 옛 파일이 섞이지 않게
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE_NAME).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {{ cache: 'no-cache' }})).catch(() => null)))).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bw-') && k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
// 화면(html)과 게임 파일 모두 '캐시 먼저' → 한 버전으로 통일해서 빠르게 실행 (오프라인도 됨)
// 새 버전은 백그라운드에서 받아 두었다가, 다 받으면 main.js가 화면을 한 번 새로 고친다 (앱 자동 업데이트)
self.addEventListener('fetch', e => {{
  const req = e.request; if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  if (req.mode === 'navigate') {{
    e.respondWith(caches.match(req, {{ ignoreSearch: true }}).then(r => r || caches.match('./index.html')).then(r => r || fetch(req)));
    return;
  }}
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {{ if (res.ok) {{ const cp = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp)); }} return res; }})));
}});
"""
    (ROOT / "service-worker.js").write_text(sw, encoding="utf-8")
    print("service-worker.js", CACHE_NAME_INFO(ver), len(files), "files")


def CACHE_NAME_INFO(v):
    return "bw-" + v


if __name__ == "__main__":
    if "--icons" in sys.argv or not (ROOT / "icons" / "icon-512.png").exists():
        make_icons()
    make_sw()
