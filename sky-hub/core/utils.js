'use strict';

// Sky Hub — small helpers with no game rules: math, a seeded random generator, stable hashes, and the compact packing
// of the map's byte arrays for the save (run-length, then base64). Works in Node (no DOM). Used by every sim/ file,
// core/storage.js, render/ and ui/.

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

// a repeatable random generator (mulberry32): the same seed gives the same map
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a 32-bit hash of a string (FNV-1a): seeds from names
function hashString(s) {
  let h = 0x811c9dc5;
  s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

// a stable 0..1 number for a tile or an id (decoration and variants that must not change between frames)
function hash2(x, y, salt = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// distance from a point to a rectangle of tiles [x, x + w) × [y, y + h) (0 inside)
function distToRect(px, py, x, y, w, h) {
  const dx = Math.max(x - px, 0, px - (x + w - 1));
  const dy = Math.max(y - py, 0, py - (y + h - 1));
  return Math.hypot(dx, dy);
}

// ── packing a Uint8Array for the save: runs of (value, count ≤ 255) as bytes, then base64 ──
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64encode(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
  }
  return out;
}
function b64decode(s) {
  const clean = String(s).replace(/=+$/, '');
  const out = new Uint8Array(Math.floor(clean.length * 3 / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const v = [0, 1, 2, 3].map((k) => (i + k < clean.length ? B64.indexOf(clean[i + k]) : 0));
    if (v.some((x) => x < 0)) throw new Error('bad base64');
    const n = (v[0] << 18) | (v[1] << 12) | (v[2] << 6) | v[3];
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}
function packBytes(arr) {
  const runs = [];
  for (let i = 0; i < arr.length;) {
    const v = arr[i];
    let n = 1;
    while (i + n < arr.length && arr[i + n] === v && n < 255) n++;
    runs.push(v, n);
    i += n;
  }
  return b64encode(runs);
}
// → a Uint8Array of `length`, or null when the packed text is broken or of another length
function unpackBytes(s, length) {
  try {
    const runs = b64decode(s), out = new Uint8Array(length);
    let o = 0;
    for (let i = 0; i + 1 < runs.length; i += 2) {
      const v = runs[i], n = runs[i + 1];
      if (o + n > length) return null;
      out.fill(v, o, o + n);
      o += n;
    }
    return o === length ? out : null;
  } catch (e) {
    return null;
  }
}
