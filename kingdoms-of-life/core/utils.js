'use strict';

// Kingdoms of Life — small helpers with no game rules (copied from sky-hub and trimmed): math, stable hashes for
// decoration that must not change between frames, a deep copy. Works in Node (no DOM). Used by sim/, render/, ui/.

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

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

// a plain deep copy of JSON-able data (data tables into the state, the state into a save)
function deepCopy(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }

// the HTML-safe text (a name typed into the data, a param shown in a card)
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
