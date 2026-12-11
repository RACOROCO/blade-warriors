# =============================================================
# perk_code.py — 특전 비밀번호(코드)를 '지문(해시)'으로 바꿔 주는 도구
# 사용법:  python tools/perk_code.py 비밀번호
#   → 출력된 24글자를 src/data/perks.js 의 "codeSha" 칸에 붙여 넣는다.
# 왜 해시? 게임 파일을 열어 봐도 비밀번호 원문이 보이지 않게 하려고.
#   (2026-12-08부터 FNV 8글자 → SHA-256 24글자로 강화. 완벽한 보안은 아님 →
#    카페 이벤트를 크게 할 때는 서버 검증이 필요. docs/cross-device-save.md 참고)
# 게임 안의 계산(src/systems/crypto.js perkHash)과 똑같다: SHA-256("bw-perk|" + 공백 뺀 입력) 앞 24자리
# =============================================================
import hashlib
import sys
import unicodedata


def perk_hash(code: str) -> str:
    # DIR-009: 게임(crypto.js perkHash)과 같은 규칙 — 완성형(NFC)으로 맞추고 공백·제로폭 문자 제거
    s = unicodedata.normalize("NFC", code)
    s = "".join(ch for ch in "".join(s.split()) if ch not in "​‌‍﻿")
    return hashlib.sha256(("bw-perk|" + s).encode("utf-8")).hexdigest()[:24]


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("사용법: python tools/perk_code.py <비밀번호>")
    print(perk_hash(" ".join(sys.argv[1:])))
