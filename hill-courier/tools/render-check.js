'use strict';

// Hill Courier — draws the game in Node on a canvas that only listens: finds exceptions, numbers that are not finite, save() without restore(), negative radii,
// and pictures painted in the middle of a drive (a hitch on a phone). Every delivery and the roads of tools/look-roads.js, with several machines, in every region's colours.
// Run: bash hill-courier/tools/cpu4.sh node hill-courier/tools/render-check.js [part of a delivery's id]

const fs = require('fs'), path = require('path'), vm = require('vm'), L = require('./lib.js');
const problems = new Map(); let where = '';
const report = (what) => { const k = what + ' in ' + where; if (!problems.has(k)) problems.set(k, (new Error().stack.split('\n').find((l) => /\.js:\d+/.test(l) && !/render-check\.js/.test(l)) || '').trim()); };
class FakeContext {
  constructor(canvas) {
    const me = this; this.canvas = canvas; this.depth = 0; this.calls = 0; const state = {}, grad = { addColorStop(o, c) { if (!(o >= 0 && o <= 1)) report('colour stop ' + o); if (/NaN|undefined/.test(c)) report('colour ' + c); } };
    return new Proxy(this, {
      get(t, k) {
        if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); if (k === 'isContextLost') return () => false; if (k in t || typeof k === 'symbol') return t[k]; if (k in state) return state[k];
        if (k === 'getImageData') return (x, y, w, h) => { const d = new Uint8ClampedArray(w * h * 4); d.fill(255); return { data: d }; };
        return (...a) => {
          me.calls++; for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) report(k + '(' + a.map((q) => (typeof q === 'number' ? Math.round(q * 100) / 100 : typeof q)).join(', ') + ')');
          if (k === 'arc' && a[2] < 0) report('arc with a radius below 0'); if (k === 'ellipse' && (a[2] < 0 || a[3] < 0)) report('ellipse with a radius below 0');
          if (k === 'drawImage' && (!a[0] || !(a[0].width > 0))) report('drawImage of nothing');
          if (k === 'save') me.depth++; if (k === 'restore') { me.depth--; if (me.depth < 0) report('restore without save'); }
          if (/^create(Linear|Radial)Gradient$/.test(k)) return grad;
        };
      },
      set(t, k, v) { if (k === 'depth' || k === 'calls') { t[k] = v; return true; } if (v === undefined || (typeof v === 'number' && !Number.isFinite(v)) || (typeof v === 'string' && /NaN|undefined/.test(v))) report(k + ' = ' + v); state[k] = v; return true; }
    });
  }
}
class FakeCanvas { constructor(w = 300, h = 150) { this.width = w; this.height = h; this.clientWidth = 873; this.clientHeight = 393; } getContext() { return this.ctx || (this.ctx = new FakeContext(this)); } transferToImageBitmap() { return { width: this.width, height: this.height, close() {} }; } }
class FakePath { constructor() { return new Proxy(this, { get: (t, k) => (typeof k === 'symbol' ? t[k] : (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) report('Path2D.' + k); }) }); } }
Object.assign(globalThis, { innerWidth: 873, innerHeight: 393, devicePixelRatio: 2, addEventListener() {}, OffscreenCanvas: FakeCanvas, Path2D: FakePath, document: { visibilityState: 'visible', addEventListener() {}, createElement: () => new FakeCanvas() } });

// the files in the order of the drawing board's page
const html = fs.readFileSync(path.join(L.ROOT, 'tools/look.html'), 'utf8'), files = [...html.matchAll(/src="\.\.\/([^"]+)"/g)].map((m) => m[1]).concat('tools/look-roads.js');
for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(L.ROOT, f), 'utf8'), { filename: f });
const G = vm.runInThisContext('({ Render, Sprites, Track, Sim, Bot, Build, REGION_ART, VillageArt, PlantsArt, SkyDropArt, ThingsArt, Dangers, Ground })');

// which pictures were painted by a frame itself, not ahead of time (those come from Render's plan and Ground.warm)
let fresh = [], ahead = 0; const get = G.Sprites.get, warm = G.Ground.warm; G.Sprites.get = function (key, ...a) { const n = G.Sprites.made, s = get.call(G.Sprites, key, ...a); if (G.Sprites.made > n && !ahead) fresh.push(key); return s; }; G.Ground.warm = (...a) => { ahead++; try { return warm(...a); } finally { ahead--; } };
const late = new Map(), canvas = new FakeCanvas(), ctx = canvas.getContext(); G.Render.init(canvas); const only = process.argv[2] || '', lines = [];
const MACHINES = [{}, { gear: 'tracks', engine: 'diesel', gadget: 'winch' }, { gear: 'sticky', engine: 'electric', energy: 'batLight', gadget: 'spring' }, { gear: 'fast', engine: 'turbo', gadget: 'booster' }];
function drive(def, region, o, start) {
  const track = G.Track.compile(def, 1); if (region) track.region = region; where = def.id + (region ? ' as ' + region : '') + (o.gear ? ' ' + o.gear : '');
  const run = G.Sim.create({ track, build: Object.assign(G.Build.default(), o), cargo: def.cargo, difficulty: 'medium', seed: 3 }); if (start) G.Sim._place(run, start, null);
  G.Render.frame(run, 1, { dt: 1 / 60, time: 0 }); let painted = 0, worst = 0, frames = 0;
  for (let i = 0, after = 0; i < 120 * 40 && after < 360; i++) { if (run.over) after++; const input = G.Bot.drive(run); G.Sim.step(run, input); if (i % 2) { const n = G.Sprites.made; fresh = []; G.Render.frame(run, 1, { dt: 1 / 60, time: run.t }); const d = G.Sprites.made - n; if (frames++ > 60) { painted += d; worst = Math.max(worst, d); for (const key of fresh) { const k = key.split('|')[0] + (key.startsWith('road') ? '' : '|' + (key.split('|')[1] || '')); late.set(k, (late.get(k) || 0) + 1); } } if (ctx.depth) { report('save without restore'); ctx.depth = 0; } } }
  lines.push(where.padEnd(34) + (run.over || 'on the way').padEnd(11) + ' new pictures after the first second: ' + String(painted).padStart(3) + ', at most ' + worst + ' in one frame');
}
for (const d of G.Track.all()) if (d.id.includes(only)) for (const o of d.region === 'look' || d.id.startsWith('look') ? MACHINES : [MACHINES[0]]) drive(d, null, o);
// Render.prepare paints everything ahead: the drive after it paints (nearly) nothing
for (const id of ['valley-1', 'look-forest', 'look-canyon', 'look-snow']) {
  if (only && !id.includes(only)) continue; const def = G.Track.find(id), run = G.Sim.create({ track: G.Track.compile(def, 7), build: G.Build.default(), cargo: def.cargo, difficulty: 'medium', seed: 5 }); where = id + ' prepared'; const before = G.Sprites.made; G.Render.prepare(run); const made = G.Sprites.made, all = made - before; fresh = [];
  for (let i = 0; i < 120 * 40 && !run.over; i++) { G.Sim.step(run, G.Bot.drive(run)); if (i % 2) G.Render.frame(run, 1, { dt: 1 / 60, time: run.t }); }
  const late2 = G.Sprites.made - made; lines.push(where.padEnd(34) + String(run.over).padEnd(11) + ' painted ahead: ' + all + ', during the drive: ' + late2); if (late2 > 3) report('pictures painted after Render.prepare (' + fresh.slice(0, 6).join(', ') + ')');
}
if (!only) {
  for (const r in G.REGION_ART) drive(G.Track.find('valley-2'), r, {});
  for (const x of [168, 60]) drive(G.Track.find('look-forest'), null, { gear: 'tracks' }, x); drive(G.Track.find('look-canyon'), null, { gear: 'sticky', engine: 'electric', energy: 'batLight' }, 172); drive(G.Track.find('look-snow'), null, { gear: 'tracks' }, 116);
  where = 'the single drawings'; G.Sprites.stamp++; for (const r in G.REGION_ART) { const art = G.REGION_ART[r]; for (const on of [0, 0.5, 1]) { G.VillageArt.house(ctx, art, 1, on, 1); G.VillageArt.mark(ctx, art, on, 1); } for (const p of G.PlantsArt.PLANTS) G.PlantsArt.plant(p, art, 2); G.Render.backdrop(r, 1, 5); }
  for (const k of G.PlantsArt.CRITTERS) for (const n of [0, 0.5, 1]) G.PlantsArt.critter(ctx, k, 0, 0, 1, n, 1);
}
console.log(lines.join('\n')); console.log('painted by a frame itself: ' + ([...late].sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', ') || 'nothing')); for (const [k, v] of problems) console.log('PROBLEM ' + k + '   ' + v);
console.log(problems.size ? problems.size + ' problems' : 'render: ' + lines.length + ' drives, no problems'); process.exit(problems.size ? 1 : 0);
