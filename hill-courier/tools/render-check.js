'use strict';

// Hill Courier — draws the game in Node on a canvas that only listens: finds exceptions, numbers that are not finite, save() without restore(), negative radii,
// and pictures painted in the middle of a drive (a hitch on a phone). Every delivery and the roads of tools/look-roads.js, with several machines, in every region's colours.
// Also: does anything race? Half an hour after the page was opened the storm is looked at with a zooming camera and gusts, and every small thing that moves with the wind, the nearness of the machine or the
// waking of a village: a changing speed times the time, or a place modulo a changing width, throws a picture about more and more the longer one plays.
// Run: bash hill-courier/tools/cpu4.sh node hill-courier/tools/render-check.js [part of a delivery's id | wind]

const fs = require('fs'), path = require('path'), vm = require('vm'), L = require('./lib.js');
const problems = new Map(); let where = '';
const report = (what) => { const k = what + ' in ' + where; if (!problems.has(k)) problems.set(k, (new Error().stack.split('\n').find((l) => /\.js:\d+/.test(l) && !/render-check\.js/.test(l)) || '').trim()); };
class FakeContext {
  constructor(canvas) {
    const me = this; this.canvas = canvas; this.depth = 0; this.calls = 0; const state = {}, grad = { addColorStop(o, c) { if (!(o >= 0 && o <= 1)) report('colour stop ' + o); if (/NaN|undefined/.test(c)) report('colour ' + c); } };
    return new Proxy(this, {
      get(t, k) {
        if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); if (k === 'isContextLost') return () => false; if (k in t || typeof k === 'symbol') return t[k]; if (k in state) return state[k];
        if (k === 'measureText') return (s) => ({ width: String(s).length * 60 });
        if (k === 'getImageData') return (x, y, w, h) => { const d = new Uint8ClampedArray(w * h * 4), a = Math.floor(h * 0.08), b = Math.floor(w * 0.08); for (let q = a; q < h - a; q++) d.fill(255, (q * w + b) * 4, (q * w + w - b) * 4); return { data: d }; };      // a drawing fills its box but for a twelfth on every side (the canvas of this check knows no pixels)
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
for (const f of files) if (fs.existsSync(path.join(L.ROOT, f))) vm.runInThisContext(fs.readFileSync(path.join(L.ROOT, f), 'utf8'), { filename: f });
const G = vm.runInThisContext('({ Effects, People, Render, Sprites, Track, Sim, Bot, Build, REGION_ART, VillageArt, PlantsArt, SkyDropArt, ThingsArt, Dangers, Ground, Finale, Telescope, Camera })');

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
if (process.argv[3] !== 'prepared') for (const d of G.Track.all()) if (d.id.includes(only)) for (const o of d.region === 'look' || d.id.startsWith('look') ? MACHINES : [MACHINES[0]]) drive(d, null, o);
// what the kept pictures are, for `render-check.js look-forest prepared`
let kinds = ''; const shares = () => { const n = { sky: G.Sprites.sky }; for (const [k, p] of G.Sprites.list) { const a = k.split(/[|\d]/)[0]; n[a] = (n[a] || 0) + p; } return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 12).map((e) => e[0] + ' ' + (e[1] / 1e6).toFixed(2)).join(', '); };
// Render.prepare paints everything ahead: the drive after it paints (nearly) nothing
for (const id of ['valley-1', 'look-forest', 'look-canyon', 'look-snow', 'look-volcano', 'look-lava', 'look-summit', 'look-lamp', 'look-moon', 'look-over', 'canyon-13', 'snow-20', 'volcano-22', 'summit-30', 'moon-31', 'moon-32', 'moon-33']) {
  if ((only && !id.includes(only)) || !G.Track.find(id)) continue; const def = G.Track.find(id), run = G.Sim.create({ track: G.Track.compile(def, 7), build: G.Build.default(), cargo: def.cargo, difficulty: 'medium', seed: 5 }); where = id + ' prepared'; const before = G.Sprites.made; G.Render.prepare(run); const made = G.Sprites.made, all = made - before; fresh = []; let most = 0, far = -99; const late = [];
  for (let i = 0; i < 120 * 40 && !run.over; i++) { G.Sim.step(run, G.Bot.drive(run)); const had = fresh.length, x = run.car.body.x; far = Math.max(far, x); if (i % 2) G.Render.frame(run, 1, { dt: 1 / 60, time: run.t }); if (x > far - 3) late.push(...fresh.slice(had).filter((k) => !/^(w|front|puff|cr)\|?/.test(k)));      // not what is painted again after the machine has rolled back, nor small things: a wheel that got dirty. Five in a whole drive are allowed: a road on two floors (volcano-22) does not fit into the memory at once
    if (G.Sprites.pixels + G.Sprites.sky > most) { most = G.Sprites.pixels + G.Sprites.sky; if (process.argv[3]) kinds = shares(); } }
  if (process.argv[3]) lines.push('    ' + kinds);
  const late2 = fresh.length, later = G.Sprites.made - made - late2; lines.push(where.padEnd(34) + String(run.over).padEnd(11) + ' painted ahead: ' + all + ', road painted ahead during the drive: ' + later + ', by a frame itself: ' + late2 + ', kept at most ' + (most / 1e6).toFixed(1) + ' Mpx'); if (most > 12.5e6) report('more than 12.5 Mpx of pictures'); if (late.length > 5) report('pictures painted after Render.prepare (' + late.slice(0, 6).join(', ') + ')');
}
if (!only) {
  for (const r in G.REGION_ART) drive(G.Track.find('valley-2'), r, {});
  for (const x of [168, 60]) drive(G.Track.find('look-forest'), null, { gear: 'tracks' }, x); drive(G.Track.find('look-canyon'), null, { gear: 'sticky', engine: 'electric', energy: 'batLight' }, 172); drive(G.Track.find('look-snow'), null, { gear: 'tracks' }, 116);
  // the places a bot may not reach: the loop, the lava, the flood that wins, the storm, and the whole end of the last road
  for (const [id, x] of [['look-volcano', 40], ['look-volcano', 136], ['look-volcano', 164], ['look-lava', 60], ['look-summit', 78], ['look-moon', 100]]) drive(G.Track.find(id), null, { gear: 'tracks' }, x);
  for (const D of [2, 1]) { devicePixelRatio = D; G.Render.setQuality(D > 1 ? 'high' : 'low'); drive(G.Track.find('look-lamp'), null, { gear: 'tracks' }, 84); } devicePixelRatio = 2; G.Render.setQuality('high');
  where = 'the end of the last road'; if (!(G.Render.hold({ track: { n: 30 }, cargo: [], over: 'delivered' }) > 5)) report('Render.hold'); G.Render.vista(2);
  // the picture after the last parcel, from its first moment to the blinking Moon, wide and upright
  { const T = G.Telescope, run = G.Sim.create({ track: G.Track.compile(G.Track.find('moon-33'), 1), build: G.Build.default(), cargo: ['crate'], difficulty: 'medium', seed: 1 }); where = 'the telescope'; run.over = 'delivered'; if (!(G.Render.hold(run) > 5)) report('Render.hold'); for (const [w, h] of [[873, 393], [393, 873]]) for (let s = 0.7; s < T.HOLD; s += 0.35) T.scene(ctx, w, h, 2, s, s, run.build); }
  // the automatic quality: [ms a frame costs at low, medium, high] -> where it must come to rest, and after how many steps
  for (const [cost, end, most] of [[[8, 12, 16], 2, 0], [[10, 16, 27], 1, 1], [[15, 30, 48], 0, 2], [[33.3, 33.3, 33.4], 2, 3], [[40, 60, 90], 0, 2]]) {
    const J = G.Render.Judge(); J.start(2); let steps = 0, last = 0, ms = 0; const rnd = Math.sin; for (let i = 0; i < 6000; i++) { const c = cost[J.level] * (1 + 0.12 * rnd(i * 7.3)) + (i % 97 === 0 ? 60 : 0); ms += c; if (J.push(c)) { steps++; last = ms; } } where = 'quality for ' + cost.join('/') + ' ms'; if (J.level !== end || steps > most) report('it rests at ' + J.level + ' after ' + steps + ' steps'); if (last > 14000) report('it rests only after ' + Math.round(last / 1000) + ' s'); lines.push(where.padEnd(34) + 'rests at ' + ['low', 'medium', 'high'][J.level] + ' after ' + steps + ' steps, ' + (last / 1000).toFixed(1) + ' s');
  }
  where = 'the single drawings'; G.Sprites.stamp++; for (const r in G.REGION_ART) { const art = G.REGION_ART[r]; for (const on of [0, 0.5, 1]) { G.VillageArt.house(ctx, art, 1, on, 1); G.VillageArt.mark(ctx, art, on, 1); } for (const p of G.PlantsArt.PLANTS) G.PlantsArt.plant(p, art, 2); G.Render.backdrop(r, 1, 5); } for (const on of [0, 0.5, 1]) G.VillageArt.lighthouse(ctx, on, 1);
  for (const k of G.PlantsArt.CRITTERS) for (const n of [0, 0.5, 1]) for (const w of [-1, 0, 1]) G.PlantsArt.critter(ctx, k, 0, 0, 1, n, 1, w);
}
if (!only || only === 'wind') {
  const DT = 1 / 60, HALF_HOUR = 1800, near = (d, p) => ((d % p) + p * 1.5) % p - p / 2;
  // the storm: a machine that stands in a wind zone, a camera that opens and closes
  const at = G.Sprites.at, air = G.Effects.air, update = G.Camera.update; let scraps = [], drops = [], pics = new Set(), n = 0;
  const get2 = G.Sprites.get; G.Sprites.get = function (key, ...a) { const s = get2.call(G.Sprites, key, ...a); if (key.startsWith('scrap')) pics.add(s); return s; };
  G.Sprites.at = function (c, s, x, ...a) { if (pics.has(s)) scraps.push(x); return at.call(G.Sprites, c, s, x, ...a); };
  const pen = { beginPath() {}, stroke() {}, fill() {}, lineTo() {}, arc() {}, moveTo(x, y) { drops.push([x, y]); } }; G.Effects.air = (c, ...a) => air(pen, ...a);
  G.Camera.update = (...a) => { const c = update(...a); c.zoom = 0.7 + 0.3 * Math.sin(n * DT * 1.3); c.k = c.base * c.zoom; return c; };
  for (const [W, H] of [[873, 393], [393, 873]]) {
    where = 'the storm after half an hour, ' + W + ' x ' + H; const def = G.Track.find('summit-26'), track = G.Track.compile(def, 1), run = G.Sim.create({ track, build: G.Build.default(), cargo: def.cargo, difficulty: 'medium', seed: 1 }), z = track.zones.find((q) => q.type === 'wind'); G.Sim._place(run, (z.x0 + z.x1) / 2, null);
    let cloud = 0, drop = 0, was = null; for (n = 0; n < 60 * 20; n++) {
      run.t = n * DT; scraps = []; drops = []; G.Render.frame(run, 1, { w: W, h: H, dt: DT, time: HALF_HOUR + n * DT }); const c = G.Camera.state, sc = scraps.map((x) => (x - c.x) * c.k + W / 2), dr = drops;
      if (was && n > 60) { sc.forEach((x, i) => { const d = Math.abs(x - was.sc[i]); if (d < W) cloud = Math.max(cloud, d / DT); }); dr.forEach((p, i) => { drop = Math.max(drop, Math.hypot(near(p[0] - was.dr[i][0], W * 1.2), near(p[1] - was.dr[i][1], H)) / DT); }); } was = { sc, dr };
    }
    lines.push(where.padEnd(44) + ' a cloud needs at least ' + (W / cloud).toFixed(1) + ' s from edge to edge, the fastest drop ' + Math.round(drop) + ' px/s'); if (!was.sc.length || !was.dr.length) report('no clouds or no rain'); if (W / cloud < 6) report('a cloud races'); if (drop > 1100) report('the rain races');
  }
  G.Sprites.at = at; G.Effects.air = air; G.Camera.update = update; G.Sprites.get = get2;
  // the small things: every number that one frame draws against the same number of the frame before
  const pad = (() => { const c = { list: [] }; return new Proxy(c, { get: (t, k) => (k === 'list' ? t.list : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'rotate' ? (a) => { t.list.push(['r', a]); } : /^(moveTo|lineTo|translate|arc|quadraticCurveTo|bezierCurveTo|ellipse)$/.test(k) ? (...a) => { t.list.push(['p', a[0], a[1]]); } : () => {}), set: (t, k, v) => { if (k === 'list') t.list = v; return true; } }); })();
  const body = { x: 0, y: 1, r: 0.19 }, MOVES = [['the scarf', (t, u) => G.People.courier(pad, body, { mood: 'happy', t, wind: 11 * u })], ['a wind sock', (t, u) => G.PlantsArt.cloth(pad, 4, 2, 1.25, 0.42, u, t, '#ff7a3c', true)],
    ...G.PlantsArt.CRITTERS.map((k) => ['critter ' + k, (t, u) => G.PlantsArt.critter(pad, k, 0, 0, t, k === 'kettle' ? u : 0.2, 1, u)]), ...['valley', 'canyon', 'forest', 'snow', 'volcano', 'summit', 'moon'].map((r) => ['the landmark of ' + r, (t, u) => G.VillageArt.mark(pad, G.REGION_ART[r], 0.05 + 0.84 * u, t)])];
  for (const [name, draw] of MOVES) {
    where = name + ' after half an hour'; let fast = 0, all = 0, last = null; for (let i = 0; i < 600; i++) {
      const t = HALF_HOUR + i * DT, u = 0.5 + 0.45 * Math.sin(i * DT * 2); pad.list = []; draw(t, u); const now = pad.list;
      if (last && last.length === now.length) { all++; if (now.some((q, j) => q[0] === 'r' ? Math.abs(near(q[1] - last[j][1], Math.PI * 2)) > 0.3 : Math.hypot(q[1] - last[j][1], q[2] - last[j][2]) > 0.09)) fast++; } last = now;
    }
    if (process.argv[3]) lines.push(where + ': ' + fast + ' of ' + all + ' frames jump'); if (fast > all * 0.1) report('it races: ' + fast + ' of ' + all + ' frames jump');
  }
}
console.log(lines.join('\n')); console.log('painted by a frame itself: ' + ([...late].sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', ') || 'nothing')); for (const [k, v] of problems) console.log('PROBLEM ' + k + '   ' + v);
console.log(problems.size ? problems.size + ' problems' : 'render: ' + lines.length + ' drives, no problems'); process.exit(problems.size ? 1 : 0);
