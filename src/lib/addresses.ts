/**
 * How a wallet address on each network shows up as `intent.srcAddress` on the
 * hub. The server uses this to check that the wallet claiming points is the
 * wallet that actually created the intent. Each function returns lowercase
 * hex candidates (with 0x); the hub value matches when it equals a candidate
 * or ends with its bytes (some encodings left-pad or prefix the key).
 */

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const XRP58 = "rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz";

function baseXDecode(s: string, alphabet: string): Uint8Array | null {
  let n = 0n;
  for (const ch of s) {
    const i = alphabet.indexOf(ch);
    if (i < 0) return null;
    n = n * 58n + BigInt(i);
  }
  const bytes: number[] = [];
  while (n > 0n) {
    bytes.unshift(Number(n & 0xffn));
    n >>= 8n;
  }
  for (const ch of s) {
    if (ch !== alphabet[0]) break;
    bytes.unshift(0);
  }
  return Uint8Array.from(bytes);
}

function base32Decode(s: string): Uint8Array | null {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of s) {
    const i = A.indexOf(ch);
    if (i < 0) return null;
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Uint8Array.from(out);
}

function bech32Data(s: string): Uint8Array | null {
  const C = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
  const pos = s.lastIndexOf("1");
  if (pos < 1) return null;
  const words: number[] = [];
  for (const ch of s.slice(pos + 1, -6)) {
    const i = C.indexOf(ch);
    if (i < 0) return null;
    words.push(i);
  }
  let acc = 0;
  let bits = 0;
  const out: number[] = [];
  for (const w of words) {
    acc = (acc << 5) | w;
    bits += 5;
    while (bits >= 8) {
      bits -= 8;
      out.push((acc >> bits) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

const hex = (b: Uint8Array) => "0x" + Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const utf8Hex = (s: string) => hex(new TextEncoder().encode(s));

export function srcAddressCandidates(wallet: string): string[] {
  const out = new Set<string>();
  const w = wallet.trim();
  if (/^0x[0-9a-fA-F]+$/.test(w)) out.add(w.toLowerCase());
  if (/^hx[0-9a-fA-F]{40}$/.test(w)) out.add(`0x00${w.slice(2).toLowerCase()}`);
  if (/^cx[0-9a-fA-F]{40}$/.test(w)) out.add(`0x01${w.slice(2).toLowerCase()}`);
  if (/^G[A-Z2-7]{55}$/.test(w)) {
    const b = base32Decode(w);
    if (b && b.length >= 33) out.add(hex(b.slice(1, 33)));
  }
  if (/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(w)) {
    const b = baseXDecode(w, XRP58);
    if (b && b.length >= 21) out.add(hex(b.slice(1, 21)));
  }
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(w)) {
    const b = baseXDecode(w, B58);
    if (b && b.length === 32) out.add(hex(b));
  }
  if (/^inj1[0-9a-z]{38,}$/.test(w)) {
    const b = bech32Data(w);
    if (b && b.length >= 20) out.add(hex(b.slice(0, 20)));
  }
  out.add(utf8Hex(w));
  return [...out];
}

export function srcAddressMatches(hubSrcAddress: string, wallet: string): boolean {
  const h = hubSrcAddress.toLowerCase();
  return srcAddressCandidates(wallet).some((c) => {
    if (h === c) return true;
    const body = c.slice(2);
    return body.length >= 40 && h.endsWith(body);
  });
}
