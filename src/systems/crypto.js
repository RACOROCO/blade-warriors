// =============================================================
// crypto.js — 비밀번호 확인용 SHA-256 · HMAC · PBKDF2 · 잠금 해제(복호화) (순수 JS)
// 왜 직접 만들었나? 브라우저 내장 암호 기능(WebCrypto)은 파일을 더블클릭해서 열 때(file://)나
//   일부 휴대폰 뷰어에서 막힐 수 있다. 그래서 어디서나 동작하는 짧은 순수 JS 버전을 쓴다.
// 게임 파일에는 비밀번호 원문을 절대 적지 않는다 → 해시(지문)만 적고, 입력값의 해시와 비교한다.
// 같은 계산을 Python(tools/seal.py, refresh_dashboard.py)이 hashlib로 똑같이 한다.
// =============================================================
(function (root) {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const W = new Uint32Array(64);

  // 64바이트 블록 하나를 처리 (h = 현재 상태 8칸)
  function block(h, b, o) {
    for (let i = 0; i < 16; i++) W[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const a = W[i - 15], c = W[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((c >>> 17) | (c << 15)) ^ ((c >>> 19) | (c << 13)) ^ (c >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    let A = h[0], B = h[1], C = h[2], D = h[3], E = h[4], F = h[5], G = h[6], H = h[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7));
      const t1 = (H + S1 + ((E & F) ^ (~E & G)) + K[i] + W[i]) | 0;
      const S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10));
      const t2 = (S0 + ((A & B) ^ (A & C) ^ (B & C))) | 0;
      H = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
    }
    h[0] = (h[0] + A) | 0; h[1] = (h[1] + B) | 0; h[2] = (h[2] + C) | 0; h[3] = (h[3] + D) | 0;
    h[4] = (h[4] + E) | 0; h[5] = (h[5] + F) | 0; h[6] = (h[6] + G) | 0; h[7] = (h[7] + H) | 0;
  }
  const IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

  function sha256(bytes) {
    const n = bytes.length, total = ((n + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(total); buf.set(bytes); buf[n] = 0x80;
    const bits = n * 8;
    buf[total - 4] = (bits >>> 24) & 255; buf[total - 3] = (bits >>> 16) & 255; buf[total - 2] = (bits >>> 8) & 255; buf[total - 1] = bits & 255;
    buf[total - 5] = Math.floor(n / 0x20000000) & 255;
    const h = new Int32Array(IV);
    for (let o = 0; o < total; o += 64) block(h, buf, o);
    const out = new Uint8Array(32);
    for (let i = 0; i < 8; i++) { out[i * 4] = h[i] >>> 24; out[i * 4 + 1] = (h[i] >>> 16) & 255; out[i * 4 + 2] = (h[i] >>> 8) & 255; out[i * 4 + 3] = h[i] & 255; }
    return out;
  }
  function utf8(s) { return new TextEncoder().encode(String(s)); }
  function hex(b) { let s = ''; for (let i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16); return s; }
  function concat(a, b) { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }

  function hmac(key, msg) {
    if (key.length > 64) key = sha256(key);
    const k = new Uint8Array(64); k.set(key);
    const ip = new Uint8Array(64), op = new Uint8Array(64);
    for (let i = 0; i < 64; i++) { ip[i] = k[i] ^ 0x36; op[i] = k[i] ^ 0x5c; }
    return sha256(concat(op, sha256(concat(ip, msg))));
  }
  // PBKDF2-HMAC-SHA256 (Python hashlib.pbkdf2_hmac와 같은 결과)
  function pbkdf2(pw, salt, iter, len) {
    const out = new Uint8Array(len);
    for (let blk = 1, pos = 0; pos < len; blk++) {
      let u = hmac(pw, concat(salt, new Uint8Array([blk >>> 24, (blk >>> 16) & 255, (blk >>> 8) & 255, blk & 255])));
      const t = u.slice();
      for (let i = 1; i < iter; i++) { u = hmac(pw, u); for (let j = 0; j < 32; j++) t[j] ^= u[j]; }
      out.set(t.subarray(0, Math.min(32, len - pos)), pos); pos += 32;
    }
    return out;
  }
  function b64d(s) { const bin = atob(s); const o = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i); return o; }

  // 잠금 해제: blob = { it, salt, nonce, ct, tag } (base64) → 성공하면 원문 문자열, 틀리면 null
  //   키 = PBKDF2(비밀번호) 64바이트 → 앞 32 = 암호 키, 뒤 32 = 검증 키
  //   암호문 = 원문 XOR HMAC(암호 키, nonce‖블록번호) · 검증 = HMAC(검증 키, nonce‖암호문)
  // DIR-009: 한글 비밀번호는 기기·입력기마다 '조합형(NFD)/완성형(NFC)' 바이트가 다를 수 있다 → 항상 완성형으로 맞춘 뒤 계산
  function norm(s) { s = String(s == null ? '' : s); return s.normalize ? s.normalize('NFC') : s; }
  function deriveKey(pw, blob) { return pbkdf2(utf8(norm(pw)), b64d(blob.salt), blob.it, 64); }
  function openWithKey(key, blob) {
    const ek = key.subarray(0, 32), mk = key.subarray(32, 64);
    const nonce = b64d(blob.nonce), ct = b64d(blob.ct);
    if (hex(hmac(mk, concat(nonce, ct))) !== hex(b64d(blob.tag))) return null;
    const pt = new Uint8Array(ct.length), ctr = new Uint8Array(nonce.length + 4); ctr.set(nonce);
    for (let i = 0, n = 0; i < ct.length; i += 32, n++) {
      const L = nonce.length; ctr[L] = n >>> 24; ctr[L + 1] = (n >>> 16) & 255; ctr[L + 2] = (n >>> 8) & 255; ctr[L + 3] = n & 255;
      const ks = hmac(ek, ctr);
      for (let j = 0; j < 32 && i + j < ct.length; j++) pt[i + j] = ct[i + j] ^ ks[j];
    }
    return new TextDecoder().decode(pt);
  }
  function open(pw, blob) { try { return openWithKey(deriveKey(pw, blob), blob); } catch (e) { return null; } }

  // 특전 비밀번호 지문: SHA-256("bw-perk|" + 공백 뺀 입력) 앞 24자리 (tools/perk_code.py와 같은 계산)
  //   DIR-009: 완성형(NFC)으로 맞추고, 보이지 않는 글자(제로폭 공백 등)도 뺀다 → 한글을 어느 기기에서 입력해도 같은 지문
  function perkHash(code) { return hex(sha256(utf8('bw-perk|' + norm(code).replace(/[\s​-‍﻿]+/g, '')))).slice(0, 24); }

  const api = { sha256, hmac, pbkdf2, hex, utf8, open, deriveKey, openWithKey, perkHash, norm, sha256hex: s => hex(sha256(utf8(s))) };
  if (root.BW) root.BW.crypto = api;
  root.BWCrypto = api;
})(typeof window !== 'undefined' ? window : this);
