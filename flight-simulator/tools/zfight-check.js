#!/usr/bin/env node
'use strict';

// Finds surfaces that flicker: two faces of one model that lie in the same plane (or almost), look the same way, overlap and
// have different colours; the depth buffer cannot tell which one is nearer. Builds the whole still world (the land, the
// airfields, the landmarks near and far), every model of render/models3d.js, the plane and the cockpit in Node, without a
// page. Faces that look down are left out: nobody sees them.
//   node flight-simulator/tools/zfight-check.js [--all]      each pair of primitives that clashes; exits 1 when there is one
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load } = require('./sim-load.js');
const root = path.resolve(__dirname, '..'), all = process.argv.includes('--all');
const GAP = 0.07, AREA = 0.2;          // metres and square metres in the world
const GAP_MODEL = 0.001, AREA_MODEL = 0.0004;    // shares of the model's size (and of its square)

// a stand-in for the page: whatever is asked of a canvas is there and does nothing
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 1024 * 1024) : any, set: () => true, apply: () => any, construct: () => any });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => any, addEventListener() {} });
const page = { document: { createElement: canvas, createElementNS: canvas, addEventListener() {} }, navigator: { userAgent: '' }, innerWidth: 1280, innerHeight: 720, addEventListener() {}, matchMedia: () => ({ matches: false }) };
const { ctx, run } = load(page);
run('var window = globalThis, self = globalThis;');
for (const f of ['lib/three.min.js', 'render/kit3d.js', 'render/sky3d.js', 'render/terrain3d.js', 'render/landmarks3d.js', 'render/scenery3d.js', 'render/models3d.js', 'render/cockpit3d.js'])
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });

// every triangle remembers the primitive it belongs to
const made = [];
ctx.made = (b) => made.push({ n: b.n, pos: b.pos, col: b.col, prims: b.prims || [], label: ctx.label });
run(`{ const B = Kit.Builder.prototype;
  for (const name of ['add', 'face', 'bar', 'loft', 'quad']) { const f = B[name]; B[name] = function (...a) {
    if (this.inside) return f.apply(this, a);
    this.inside = true; const from = this.n; const r = f.apply(this, a); this.inside = false;
    (this.prims = this.prims || []).push([from, name === 'add' ? a[0] : name, a]); return r; }; }
  const build = B.build; B.build = function () { made(this); return build.call(this); }; } 1`);
const step = (label, code) => { ctx.label = label; run(code); };
step('the moving scenery', 'var SC = new THREE.Scene(); Scenery3D.init(SC); 1');
step('the world', `for (const f of Terrain3D.tasks(SC, 0, 0)) { const s = String(f); if (!/seaMap/.test(s)) f(); } 1`);
step('a model', `Models3D.list.forEach((f) => f()); 1`);
for (const mono of [false, true]) step(mono ? 'the rival' : 'the Swift', `{ const b = new Kit.Builder(3000); Models3D.plane(b, 0xffc21a, 0x2b3a55, ${mono}); b.build(); } 1`);
step('the cockpit', 'Cockpit3D.init(); 1');

const place = run(`(x, z) => { let b = '', d = 1e9; const near = (n, o) => { const q = Math.hypot(o.x - x, o.z - z); if (q < d) { d = q; b = n; } };
  for (const [id, f] of Object.entries(AIRFIELDS)) near('airfield ' + id, f); for (const l of LANDMARKS) near(l.kind, l); return b; }`);
const short = (p) => p[1] + '(' + p[2].slice(p[1] === 'bar' ? 1 : p[1] === 'loft' || p[1] === 'face' || p[1] === 'quad' ? 0 : 2, 11).map((x) => typeof x === 'number' ? +x.toFixed(2) : Array.isArray(x) && typeof x[0] === 'number' ? '[' + x.map((v) => +v.toFixed(2)) + ']' : '…').join(' ') + ')';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - p[1] * q[0]; } return s / 2; };
function clip(P, a, b) {
  const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out = [];
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], s = side(p), t = side(q);
    if (s >= 0) out.push(p);
    if ((s > 0 && t < 0) || (s < 0 && t > 0)) { const k = s / (s - t); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  }
  return out;
}

const found = new Map();
let faces = 0;
for (const { n, pos, col, prims, label } of made) {
  const grid = new Map(), T = [];
  let size = 0;
  for (let i = 0; i < n * 3; i++) size = Math.max(size, Math.abs(pos[i]));
  const world = size > 30;       // metres: the land, the landmarks, the wheel, the Colossus; the small ones are drawn at another size
  const gap = world ? GAP : GAP_MODEL * size, least = world ? AREA : AREA_MODEL * size * size, cell = world ? 25 : size * 4;
  let q = -1;
  for (let i = 0; i < n; i += 3) {
    while (q + 1 < prims.length && prims[q + 1][0] <= i) q++;
    const p = [0, 1, 2].map((k) => [pos[(i + k) * 3], pos[(i + k) * 3 + 1], pos[(i + k) * 3 + 2]]), N = cross(p[1].map((v, k) => v - p[0][k]), p[2].map((v, k) => v - p[0][k])), l = Math.hypot(...N);
    if (l / 2 < least || N[1] / l < -0.5) continue;
    N.forEach((v, k) => { N[k] = v / l; });
    faces++;
    const t = { p, N, prim: q, c: [col[i * 4], col[i * 4 + 1], col[i * 4 + 2]] }, id = T.push(t) - 1;
    const x = p.map((v) => v[0]), y = p.map((v) => v[1]), z = p.map((v) => v[2]), R = (v) => [Math.floor((Math.min(...v) - gap) / cell), Math.floor((Math.max(...v) + gap) / cell)], [X, Y, Z] = [R(x), R(y), R(z)];
    for (let a = X[0]; a <= X[1]; a++) for (let b = Y[0]; b <= Y[1]; b++) for (let c = Z[0]; c <= Z[1]; c++) { const key = a + ',' + b + ',' + c; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(id); }
  }
  const seen = new Set();
  for (const L of grid.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const s = T[L[i]], t = T[L[j]];
    if ((s.prim >= 0 && s.prim === t.prim) || dot(s.N, t.N) < 0.9995) continue;
    const d = Math.abs(dot(s.N, t.p[0]) - dot(s.N, s.p[0]));
    if (d > gap || Math.max(...s.c.map((v, k) => Math.abs(v - t.c[k]))) < 18) continue;
    const key = L[i] + ':' + L[j];
    if (seen.has(key)) continue;
    seen.add(key);
    const U = cross(s.N, Math.abs(s.N[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), ul = Math.hypot(...U), u = U.map((v) => v / ul), w = cross(s.N, u), flat = (o) => { const P = o.p.map((v) => [dot(v, u), dot(v, w)]); return area(P) < 0 ? P.reverse() : P; };
    let A = flat(s);
    const C = flat(t);
    for (let k = 0; k < 3 && A.length; k++) A = clip(A, C[k], C[(k + 1) % 3]);
    const a = A.length > 2 ? area(A) : 0;
    if (a < least) continue;
    const name = (size > 200 ? place(s.p[0][0], s.p[0][2]) : label) + ': ' + [s, t].map((o) => prims[o.prim] ? short(prims[o.prim]) : 'land(' + o.p.map((v) => '[' + v.map((x) => +x.toFixed(1)) + ']').join(' ') + ')').join('  and  ');
    const e = found.get(name) || { a: 0, d: 9 };
    e.a += a; e.d = Math.min(e.d, d); found.set(name, e);
  }
}
const list = [...found].sort((a, b) => b[1].a - a[1].a);
for (const [name, e] of list.slice(0, all ? 1e9 : 40)) console.log(`${name}  overlap ${e.a.toPrecision(3)}, gap ${e.d.toPrecision(2)}`);
if (list.length > 40 && !all) console.log(`… and ${list.length - 40} more (--all)`);
console.log(list.length ? `zfight: ${list.length} pairs flicker` : `zfight: ok (${made.length} meshes, ${faces} faces)`);
process.exitCode = list.length ? 1 : 0;
