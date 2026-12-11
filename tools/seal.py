# =============================================================
# seal.py — 글(JSON 등)을 비밀번호로 잠그는 도구 (개발자 페이지 비밀 정보 · 대시보드 잠금)
# 사용법:  python tools/seal.py <비밀번호> <원문파일> <출력.js> <전역변수이름>
#   예) python tools/seal.py <개발자 페이지 비밀번호> secrets.json src/dev/secrets.js BW_DEV_SECRETS
# 브라우저는 src/systems/crypto.js 의 open()으로 푼다 (같은 계산):
#   키 = PBKDF2-HMAC-SHA256(비밀번호, salt, it회, 64바이트) → 앞 32 = 암호 키, 뒤 32 = 검증 키
#   암호문 = 원문 XOR HMAC(암호 키, nonce‖블록번호) · 검증값 = HMAC(검증 키, nonce‖암호문)
# 원문 파일은 잠근 뒤 지워도 된다 (비밀번호만 기억하면 다시 만들 수 있음)
# =============================================================
import base64
import hashlib
import unicodedata
import hmac
import json
import os
import sys

ITER = 20000


def derive(password: str, salt: bytes, it: int = ITER) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", unicodedata.normalize("NFC", password).encode("utf-8"), salt, it, 64)  # DIR-009: 한글 완성형 통일


def seal_with_key(key: bytes, salt: bytes, it: int, plain: bytes) -> dict:
    ek, mk = key[:32], key[32:]
    nonce = os.urandom(16)
    out = bytearray(len(plain))
    for n, i in enumerate(range(0, len(plain), 32)):
        ks = hmac.new(ek, nonce + n.to_bytes(4, "big"), hashlib.sha256).digest()
        chunk = plain[i:i + 32]
        out[i:i + len(chunk)] = bytes(a ^ b for a, b in zip(chunk, ks))
    tag = hmac.new(mk, nonce + bytes(out), hashlib.sha256).digest()
    b = lambda x: base64.b64encode(x).decode("ascii")
    return {"v": 1, "it": it, "salt": b(salt), "nonce": b(nonce), "ct": b(bytes(out)), "tag": b(tag)}


def seal(password: str, plain: bytes, it: int = ITER) -> dict:
    salt = os.urandom(16)
    return seal_with_key(derive(password, salt, it), salt, it, plain)


def open_blob(password: str, blob: dict):
    key = derive(password, base64.b64decode(blob["salt"]), blob["it"])
    ek, mk = key[:32], key[32:]
    nonce, ct = base64.b64decode(blob["nonce"]), base64.b64decode(blob["ct"])
    if not hmac.compare_digest(hmac.new(mk, nonce + ct, hashlib.sha256).digest(), base64.b64decode(blob["tag"])):
        return None
    out = bytearray(len(ct))
    for n, i in enumerate(range(0, len(ct), 32)):
        ks = hmac.new(ek, nonce + n.to_bytes(4, "big"), hashlib.sha256).digest()
        chunk = ct[i:i + 32]
        out[i:i + len(chunk)] = bytes(a ^ b for a, b in zip(chunk, ks))
    return bytes(out)


if __name__ == "__main__":
    if len(sys.argv) < 5:
        sys.exit("사용법: python tools/seal.py <비밀번호> <원문파일> <출력.js> <전역변수이름>")
    pw, src, dst, name = sys.argv[1:5]
    with open(src, "rb") as f:
        blob = seal(pw, f.read())
    with open(dst, "w", encoding="utf-8", newline="\n") as f:
        f.write("// 자동 생성 (tools/seal.py) — 비밀번호로 잠긴 데이터. 원문은 여기 없다\n")
        f.write(f"window.{name} = {json.dumps(blob)};\n")
    print("sealed ->", dst)
