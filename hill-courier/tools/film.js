#!/usr/bin/env node
'use strict';

// Hill Courier — a run of the sim as a film strip: a PNG with many small pictures, drawn without a browser from the real
// collision shapes (red: machine, blue and green: engine and energy, yellow: cargo, brown: planks). To see why a machine fails.
// Usage: node hill-courier/tools/film.js <delivery | road as JSON pieces> <out.png> [--from 0] [--every 0.5] [--n 20] [--build '{"length":4}']
//        [--cargo '["cake"]'] [--gas] (hold the gas instead of the bot) [--zoom 36] [--end] (the last n pictures before the end)
//        [--sheet] (no run: every picture is a random legal machine)

const fs = require('fs'), zlib = require('zlib');
const { load, drive, randomBuild } = require('./lib.js');

const args = process.argv.slice(2), opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; }, has = (f) => args.includes(f);
const G = load(), W = 330, H = 220, COLS = 5, Z = +opt('--zoom', 36), n = +opt('--n', 20), rows = Math.ceil(n / COLS);
const px = new Uint8Array(W * COLS * H * rows * 3).fill(235);
const FONT = { 0: 'f999f', 1: '26227', 2: 'f1f8f', 3: 'f1f1f', 4: '99f11', 5: 'f8f1f', 6: 'f8f9f', 7: 'f1244', 8: 'f9f9f', 9: 'f9f1f', '.': '00002', '-': '00f00', x: '00969', v: '00996', t: '4e447', h: '88f99', L: '8888f', ' ': '00000' };

function cell(k) {
  const ox = (k % COLS) * W, oy = Math.floor(k / COLS) * H;
  const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return; const i = ((oy + y) * W * COLS + ox + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
  const line = (x0, y0, x1, y1, c) => { const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); if (m > 4000) return; for (let i = 0; i <= m; i++) dot(x0 + (x1 - x0) * i / m, y0 + (y1 - y0) * i / m, c); };
  const fill = (p, c) => {
    let lo = Infinity, hi = -Infinity; for (const q of p) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); }
    for (let y = Math.max(0, Math.ceil(lo)); y <= Math.min(H, hi); y++) { const xs = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, xs[i]); x <= Math.min(W, xs[i + 1]); x++) dot(x, y, c); }
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; line(a[0], a[1], b[0], b[1], [30, 30, 30]); });
  };
  const ring = (x, y, r) => Array.from({ length: 20 }, (_, i) => [x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10)]);
  const text = (s, x, y) => { for (const ch of s) { const f = FONT[ch] || FONT[' ']; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) if (parseInt(f[j], 16) & (8 >> i)) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(x + i * 2 + a, y + j * 2 + b, [0, 0, 0]); x += 10; } };
  return { line, fill, ring, text };
}
function picture(k, run) {
  const { line, fill, ring, text } = cell(k), b = run.car.body, X = (x) => (x - b.x) * Z + W * 0.45, Y = (y) => H * 0.58 - (y - b.y) * Z, g = run.geometry;
  for (const c of run.track.chains) for (let i = 1; i < c.pts.length; i++) { const p = c.pts[i - 1], q = c.pts[i]; if (Math.max(p[0], q[0]) > b.x - 6 && Math.min(p[0], q[0]) < b.x + 7) for (const d of [0, 1, 2]) line(X(p[0]), Y(p[1]) + d, X(q[0]), Y(q[1]) + d, [50, 120, 50]); }
  for (const t of run.things) if (!t.taken && Math.abs(t.x - b.x) < 6) fill(ring(X(t.x), Y(t.y), 4), t.type === 'coin' ? [240, 190, 30] : [140, 60, 200]);
  for (const o of run.world.bodies) if (Math.abs(o.x - b.x) < 7) {
    o.update(); const col = o.kind === 'car' ? [235, 130, 130] : o.kind === 'wheel' ? [130, 130, 135] : o.kind === 'plank' ? [170, 120, 70] : [250, 215, 90];
    for (const h of o.shapes) { if (h.type) fill(Array.from({ length: h.n }, (_, i) => [X(h.wv[i * 2]), Y(h.wv[i * 2 + 1])]), col); else { fill(ring(X(h.wx), Y(h.wy), h.r * Z), col); line(X(h.wx), Y(h.wy), X(h.wx + h.r * Math.cos(o.a)), Y(h.wy + h.r * Math.sin(o.a)), [0, 0, 0]); } }
  }
  const pt = (x, y) => [X(b.x + b.c * (x - g.com.x) - b.s * (y - g.com.y)), Y(b.y + b.s * (x - g.com.x) + b.c * (y - g.com.y))];
  for (const [q, c] of [[g.engineBox, [90, 110, 230]], [g.energyBox, [60, 180, 90]]]) fill([pt(q.x - q.w / 2, q.y - q.h / 2), pt(q.x + q.w / 2, q.y - q.h / 2), pt(q.x + q.w / 2, q.y + q.h / 2), pt(q.x - q.w / 2, q.y + q.h / 2)], c);
  fill(ring(...pt(g.balance.x, g.balance.y), 3), [255, 255, 255]);
  text(`t ${run.t.toFixed(1)} x ${b.x.toFixed(0)} v ${run.car.speed.toFixed(1)}`, 6, 6); text('h ' + run.cargo.map((c) => (c.lost ? 'L' : c.hp.toFixed(1))).join(' '), 6, 20);
  line(0, 0, W, 0, [150, 150, 150]); line(1, 0, 1, H, [150, 150, 150]);
}
function png(file) {
  const w = W * COLS, h = H * rows, raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(px.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const chunk = (type, data) => { const b = Buffer.alloc(data.length + 12); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, data.length + 8)) >>> 0, data.length + 8); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

if (!args[1]) { console.error('usage: node hill-courier/tools/film.js <delivery | pieces> <out.png> [options, see the header]'); process.exit(2); }
const own = args[0].startsWith('['), track = own ? G.Track.compile({ id: 'film', region: 'valley', pieces: JSON.parse(args[0]) }, 1) : null;
const o = { build: Object.assign(G.Build.default(), JSON.parse(opt('--build', '{}'))), track, id: own ? null : args[0], input: has('--gas') ? () => ({ gas: 1, brake: 0 }) : undefined };
if (has('--cargo')) o.cargo = JSON.parse(opt('--cargo'));
if (has('--sheet')) {
  const rnd = G.Utils.rng(+opt('--seed', 1)), all = Object.values(G.PARTS).flatMap((t) => Object.keys(t)), flat = G.Track.compile({ id: 'film', region: 'valley', pieces: [['flat', 30]] }, 1);
  for (let k = 0; k < n; k++) picture(k, G.Sim.create({ track: flat, build: k ? randomBuild(G, rnd, all) : G.Build.default(), cargo: ['crate', 'crate'], quiet: true }));
} else {
  let from = +opt('--from', 0); const every = +opt('--every', 0.5);
  if (has('--end')) from = Math.max(0, drive(G, o).t - every * (n - 2));
  let k = 0, next = from; const run = drive(G, Object.assign(o, { onStep(r) { if (k < n - 1 && r.t >= next) { next += every; picture(k++, r); } } })); picture(k, run);
  console.log(`${run.over} ${run.cause || ''} at ${run.car.body.x.toFixed(1)} m, ${run.t.toFixed(1)} s`);
}
png(args[1]); console.log(args[1]);
