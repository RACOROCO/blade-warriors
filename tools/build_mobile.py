# =============================================================
# build_mobile.py — 휴대폰용 '파일 하나짜리' 게임 만들기
# 사용법:  python tools/build_mobile.py          (효과음·보이스 포함, BGM 제외 → 가벼움)
#          python tools/build_mobile.py --bgm    (BGM까지 포함 → 약 15MB)
# 결과:    blade-warriors/dist/BladeWarriors_mobile.html
#
# 왜 필요한가? (2026-12-08 모바일 진단)
#   index.html은 src/*.js, style.css, vendor/phaser.min.js 를 '옆 파일'로 불러온다.
#   휴대폰의 구글 드라이브 앱·파일 앱은 HTML 한 장만 열고 옆 파일을 읽지 못한다.
#   → CSS·JS가 하나도 안 붙어서 '가로로 돌려 주세요' 글자만 맨몸으로 보이고 아무 일도 안 일어난다.
#   그래서 모든 파일을 HTML 안에 집어넣은 단일 파일을 만든다 (대시보드와 같은 방식).
# =============================================================
import base64, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "dist" / "BladeWarriors_mobile.html"
WITH_BGM = "--bgm" in sys.argv


def js_safe(code: str) -> str:
    # 스크립트 안에 '</script' 글자가 있으면 HTML이 거기서 끊긴다 → 안전하게 바꾼다
    return code.replace("</script", "<\\/script")


def main():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    # 1) CSS 넣기
    css = (ROOT / "src/ui/style.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="src/ui/style.css">', "<style>\n" + css + "\n</style>")

    # 2) 소리 파일을 data: 주소로 (audio.js가 BW_AUDIO_INLINE을 먼저 찾는다)
    audio_dir = ROOT / "assets" / "audio"
    inline, total = {}, 0
    for f in sorted(audio_dir.rglob("*")):
        if f.suffix not in (".ogg", ".mp3"):
            continue
        rel = "assets/audio/" + f.relative_to(audio_dir).as_posix()
        if rel.startswith("assets/audio/bgm/") and not WITH_BGM:
            continue
        mime = "audio/ogg" if f.suffix == ".ogg" else "audio/mpeg"
        b = f.read_bytes(); total += len(b)
        inline[rel] = f"data:{mime};base64," + base64.b64encode(b).decode()
    audio_js = "window.BW_AUDIO_INLINE = {" + ",".join(f'"{k}":"{v}"' for k, v in inline.items()) + "};"

    # 3) 스크립트 넣기 (순서 그대로)
    def repl(m):
        src = m.group(1)
        if src.startswith("src/dev/"):
            return ""        # 개발자 전용 파일(잠긴 비밀번호 목록·시뮬레이터)은 절대 넣지 않는다 (DIR-005)
        if src.startswith("vendor/"):
            # 압축된 라이브러리(Phaser)는 HTML 파서를 헷갈리게 하는 글자가 들어 있다 → base64로 통째로 감싼다
            b64 = base64.b64encode((ROOT / src).read_bytes()).decode()
            return f'<script src="data:text/javascript;base64,{b64}"></script>'
        if not (ROOT / src).exists():
            return ""        # 선택 파일(예: src/private/account.js — GitHub에서 받은 사본에는 없음)은 없으면 건너뜀
        code = (ROOT / src).read_text(encoding="utf-8")
        return "<script>\n" + js_safe(code) + "\n</script>"
    html = re.sub(r'<script src="([^"]+)"></script>', repl, html)
    html = html.replace("<head>", "<head>\n<script>" + audio_js + "</script>", 1)
    html = html.replace("<title>블레이드 워리어스 (실험 빌드)</title>", "<title>블레이드 워리어스 (모바일 단일 파일)</title>")

    for bad in ("BW_DEV_SECRETS", "bw_dev_revs", "BW.bossSim"):      # 안전 확인: 개발자 전용 코드가 섞였으면 중단
        if bad in html:
            sys.exit(f"중단: 모바일 빌드에 개발자 전용 코드({bad})가 들어갔습니다")
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    print(f"완성: {OUT}  ({OUT.stat().st_size / 1024 / 1024:.1f} MB, 소리 {len(inline)}개 {total / 1024:.0f} KB, BGM {'포함' if WITH_BGM else '제외'})")


if __name__ == "__main__":
    main()
