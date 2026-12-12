# =============================================================
# reseal_dev.py — 개발자 페이지 비밀번호 목록(src/dev/secrets.js)에 빠진 특전 비밀번호를 넣고 다시 잠그는 도구
# 사용법 (운영자가 직접, VS Code 터미널에서):  python tools/reseal_dev.py
#   1) 개발자 페이지 마스터 비밀번호를 묻는다 → 지금 잠금 파일이 열리는지 확인
#   2) perks.js에는 있는데 목록에 없는 특전마다 비밀번호를 묻는다 → codeSha와 맞는지 확인 (틀리면 다시)
#   3) 같은 마스터 비밀번호로 다시 잠근다
# 비밀번호는 화면에 보이지 않게 입력받고(getpass), 어떤 파일에도 원문으로 저장하지 않는다 (secrets.js에는 잠긴 글만)
# =============================================================
import getpass
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from seal import open_blob, seal      # noqa: E402
from perk_code import perk_hash       # noqa: E402

SECRETS = os.path.join(ROOT, "src", "dev", "secrets.js")
PERKS = os.path.join(ROOT, "src", "data", "perks.js")
NAME = "BW_DEV_SECRETS"


def load_js_json(path, var):
    s = io.open(path, encoding="utf-8").read()
    body = re.sub(r"^\s*//.*$", "", s, flags=re.M)
    body = body[body.index(var) + len(var):]
    body = body[body.index("=") + 1:].strip().rstrip(";")
    return json.loads(body)


def ask(prompt):
    v = getpass.getpass(prompt)
    if not v:
        sys.exit("입력이 없어 그만둡니다 (파일은 그대로)")
    return v


def main():
    blob = load_js_json(SECRETS, "window." + NAME)
    master = ask("개발자 페이지 마스터 비밀번호 (화면에 안 보임): ")
    raw = open_blob(master, blob)
    if raw is None:
        sys.exit("마스터 비밀번호가 맞지 않습니다 (파일은 그대로)")
    sec = json.loads(raw.decode("utf-8"))
    sec.setdefault("perks", [])
    perks = load_js_json(PERKS, "BW.data.perks")["list"]
    have = {p.get("id") for p in sec["perks"]} | {p.get("name") for p in sec["perks"]}
    missing = [p for p in perks if p.get("codeSha") and p["id"] not in have and p["name"] not in have]
    if not missing:
        print("빠진 특전이 없습니다 — 이미 최신입니다")
        return
    added = []
    for p in missing:
        for _ in range(3):
            code = ask(f"[{p['name']}] 비밀번호 (화면에 안 보임): ")
            if perk_hash(code) == p["codeSha"]:
                sec["perks"].append({"id": p["id"], "name": p["name"], "desc": p.get("desc", ""), "code": code})
                added.append(p["name"])
                print("  ✔ 맞음")
                break
            print("  ✘ 게임에 등록된 비밀번호와 다릅니다 — 다시 입력")
        else:
            print(f"  → [{p['name']}] 건너뜀")
    if not added:
        sys.exit("추가된 특전이 없어 그대로 둡니다")
    out = seal(master, json.dumps(sec, ensure_ascii=False).encode("utf-8"))
    with open(SECRETS, "w", encoding="utf-8", newline="\n") as f:
        f.write("// 자동 생성 (tools/seal.py) — 비밀번호로 잠긴 데이터. 원문은 여기 없다\n")
        f.write(f"window.{NAME} = {json.dumps(out)};\n")
    print("다시 잠금 완료:", ", ".join(added), "→ src/dev/secrets.js")
    print("Claude에게 '잠금 완료'라고 알려 주면 확인 후 GitHub에 올립니다")


if __name__ == "__main__":
    main()
