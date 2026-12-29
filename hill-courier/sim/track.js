'use strict';

// Hill Courier — turns a delivery's list of pieces (data/tracks/) into a road: polylines, bridges, zones and things, see
// spec/contracts.md "Track". Also the endless road, which grows while one drives. No physics here.
//
// The piece language. A cursor walks to the right; every piece starts where the last one ended. Lengths and heights in m:
//   ['on', mat]                     the surface from here on
//   ['flat', len]
//   ['up', len, h] ['down', len, h] a soft S-shaped slope
//   ['hill', len, h] ['dip', len, h] up and down again, down and up again, round
//   ['waves', n, len, h]            n hills, each len long
//   ['climb', h, deg] ['fall', h, deg]   a straight slope of deg degrees with round ends
//   ['crest', len, h]               a sharp roof: straight sides, a pointed top
//   ['crests', n, len, h, gap]      n of them with gap metres between
//   ['ramp', len, h, drop]          a jump: rises to h, then falls off by drop (default h)
//   ['step', h]                     a vertical step up (or down when h < 0)
//   ['gap', len, depth]             a pit with steep sides: falling into it ends the run
//   ['bridge', len, type, {sag, limit, speed, depth}]  over a pit; type 'rope' | 'weak' (breaks above limit kg) | 'falling'
//                                   (its planks drop one after another behind the machine at `speed` m/s for a 700 kg machine)
//   ['tunnel', len, height, thick]  a flat stretch under a block of rock; one can drive on top of it too
//   ['cave', depth, height, id]     a ramp's back side: after a drop of `height` + 0.5 a low cave leads back under the road,
//                                   with the hidden parcel id at its end
//   ['wall', h]                     a vertical wall with a ledge on top (sticky wheels)
//   ['loop', r]
//   ['pool', len, depth, level]     a dip filled with water up to level below the banks
//   ['zone', type, len, value]      wind (N/m², minus: head wind, 500 breeze, 1500 storm), dark, cold (0..1), hot: over the next len metres
//   ['coins', n, len, dy, arc]      n coins over the next len metres, dy over the road, arc: higher in the middle
//   ['mailbox'] ['can'] ['cow'] ['puddle', len] ['sign', key] ['boulder', r, loose] ['log', r] ['parcel', id, dx, dy] ['thing', type, dx, dy, data]
// The things of the last line stand on the road at the cursor (dx metres after it) and do not move it. A boulder sits in the
// ground unless loose.

const Track = {
  DS: 0.5,

  compile(def, seed) {
    const t = Track._begin(def.id, def.region, def, seed);
    for (const p of def.pieces) Track._piece(t, p);
    t.finishX = t.cur.x;
    Track._place(t, 'house', 1.5, 0, { kind: 'finish' });
    Track._piece(t, ['flat', 18]);
    Track._point(t, t.cur.x, t.cur.y + 30);
    Track._settle(t);
    t.length = t.finishX - t.startX;
    delete t.cur;
    return t;
  },

  // a road without an end; extend(track, x) makes sure it exists up to x
  endless(region, seed) {
    const def = { id: 'endless-' + region, region, event: null };
    const t = Track._begin(def.id, region, def, seed);
    t.endless = true; t.finishX = Infinity; t.length = Infinity; t.rng = Utils.rng(seed || 1); t.part = 0;
    Track.extend(t, 160);
    return t;
  },
  extend(t, x) {
    if (!t.endless || t.cur.x > x) return false;
    const make = TRACKS[t.region].endless;
    while (t.cur.x < x) for (const p of make(t.part++, t.cur.x, t.rng)) Track._piece(t, p);
    Track._settle(t);
    t.version++;
    return true;
  },

  find(id) {
    for (const r in TRACKS) for (const d of TRACKS[r].deliveries) if (d.id === id) return d;
    return null;
  },
  all() { const out = []; for (const r in TRACKS) out.push(...TRACKS[r].deliveries); return out.sort((a, b) => a.n - b.n); },
  // the parts that are open when delivery n is played for the first time
  partsAt(n) { const open = START_PARTS.slice(); for (const d of Track.all()) { if (d.n <= n) open.push(...(d.gives || [])); if (d.n < n) open.push(...d.opens); } return open; },

  // ---- reading a road ----
  _index(t, x) {
    const r = t.road; let lo = 0, hi = r.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r[m][0] <= x) lo = m; else hi = m; }
    return lo;
  },
  // height of the way one drives (bridges count as road, hidden caves do not)
  heightAt(t, x) {
    const r = t.road, i = Track._index(t, x), a = r[i], b = r[i + 1] || a;
    return b[0] - a[0] < 1e-6 ? b[1] : a[1] + (b[1] - a[1]) * Utils.clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
  },
  matAt(t, x) { return t.road[Track._index(t, x)][2]; },
  slopeAt(t, x, d = 0.6) { return Math.atan2(Track.heightAt(t, x + d) - Track.heightAt(t, x - d), 2 * d); },

  // ---- building ----
  _begin(id, region, def, seed) {
    const ground = { pts: [], mat: [], kind: 'ground', open: true };
    const t = { id, region, seed: seed || 1, version: 1, length: 0, startX: 0, finishX: 0, chains: [ground], bridges: [], zones: [], things: [],
      event: def.event || null, weather: def.weather || 'day', par: def.par || 60, gravity: def.gravity || 1, airless: !!def.airless, road: [], profile: [], endless: false,
      cur: { x: 0, y: 0, mat: def.mat || 'grass', later: [], profX: 0 } };
    const c = t.cur;
    if (def.ledge) {                                    // a cliff behind the start, with something on top
      const h = def.ledge.h, back = -13;
      Track._point(t, back - 14, h + 30, true); Track._point(t, back - 14, h, true); Track._point(t, back - 1.8, h, true);
      Track._arc(t, back - 1.8, h - 1.8, 1.8, Math.PI / 2, 0, 7, true);
      Track._arc(t, back + 2.4, 2.4, 2.4, Math.PI, Math.PI * 1.5, 9, true);
      t.things.push({ type: 'parcel', id: def.ledge.parcel, x: back - 8, y: h + 0.7 });
    } else { Track._point(t, -13, 30, true); Track._point(t, -13, 0, true); }
    c.x = 0; c.y = 0;
    t.road.push([-13, 0, c.mat]);
    Track._point(t, 0, 0);
    Track._place(t, 'house', -5, 0, { kind: 'start' });
    return t;
  },
  _point(t, x, y, hidden) {
    const g = t.chains[0], n = g.pts.length;
    if (n && Math.abs(g.pts[n - 1][0] - x) < 1e-7 && Math.abs(g.pts[n - 1][1] - y) < 1e-7) { t.cur.x = x; t.cur.y = y; return; }
    if (n) g.mat.push(t.cur.mat);
    g.pts.push([x, y]); t.cur.x = x; t.cur.y = y;
    if (hidden) return;
    if (t.road.length) t.road[t.road.length - 1][2] = t.cur.mat;       // a point carries the surface of the stretch after it
    t.road.push([x, y, t.cur.mat]);
  },
  // points on a circle from angle a to b, without the first one's double
  _arc(t, cx, cy, r, a, b, n, hidden) { for (let i = 0; i <= n; i++) { const q = a + (b - a) * i / n; Track._point(t, cx + r * Math.cos(q), cy + r * Math.sin(q), hidden); } },
  // the road over len metres by a function of 0..1 that gives the height over the start
  _shape(t, len, f, ds = Track.DS) {
    const x = t.cur.x, y = t.cur.y, n = Math.max(2, Math.ceil(len / ds));
    for (let i = 1; i <= n; i++) Track._point(t, x + len * i / n, y + f(i / n));
  },
  _place(t, type, dx, dy, data) { t.cur.later.push({ type, x: t.cur.x + dx, dy, data }); },
  _slope(t, h, deg) {
    const a = Math.abs(deg) * Math.PI / 180, dir = Math.sign(h), H = Math.abs(h), R = Math.min(7, H / (2 * (1 - Math.cos(a)) + 0.6));
    const e = R * Math.sin(a), eh = R * (1 - Math.cos(a)), sh = H - 2 * eh, sl = sh / Math.tan(a), len = 2 * e + sl;
    Track._shape(t, len, (q) => {
      const x = q * len;
      const v = x < e ? R - Math.sqrt(R * R - x * x) : x < e + sl ? eh + (x - e) * Math.tan(a) : H - (R - Math.sqrt(Math.max(0, R * R - (len - x) ** 2)));
      return dir * v;
    });
  },
  _pit(t, len, depth) {
    const { x, y } = t.cur;
    Track._point(t, x + 0.25, y - depth, true); Track._point(t, x + len - 0.25, y - depth, true);
    t.zones.push({ type: 'pit', x0: x, x1: x + len, y0: y - depth - 2, y1: y - 2.2, value: 0 });
    Track._point(t, x + len, y);
  },

  _piece(t, p) {
    const c = t.cur, [type, a, b, d, e] = p;
    switch (type) {
      case 'on': c.mat = a; break;
      case 'flat': Track._shape(t, a, () => 0, 2); break;
      case 'up': Track._shape(t, a, (q) => b * Utils.smooth(q)); break;
      case 'down': Track._shape(t, a, (q) => -b * Utils.smooth(q)); break;
      case 'hill': Track._shape(t, a, (q) => b * (0.5 - 0.5 * Math.cos(q * 2 * Math.PI))); break;
      case 'dip': Track._shape(t, a, (q) => -b * (0.5 - 0.5 * Math.cos(q * 2 * Math.PI))); break;
      case 'waves': for (let i = 0; i < a; i++) Track._piece(t, ['hill', b, d]); break;
      case 'climb': Track._slope(t, a, b); break;
      case 'fall': Track._slope(t, -a, b); break;
      case 'crest': { const y = c.y, x = c.x; Track._point(t, x + a / 2, y + b); Track._point(t, x + a, y); break; }
      case 'crests': for (let i = 0; i < a; i++) { Track._piece(t, ['crest', b, d]); if (i < a - 1) Track._piece(t, ['flat', e]); } break;
      case 'ramp': Track._shape(t, a, (q) => b * q * q * (1.5 - 0.5 * q)); Track._point(t, c.x + 0.05, c.y - (d === undefined ? b : d)); break;
      case 'step': Track._point(t, c.x + 0.02, c.y + a); break;
      case 'gap': Track._pit(t, a, b || 9); break;
      case 'bridge': {
        const o = d || {}, x0 = c.x, y0 = c.y;
        Track._pit(t, a, o.depth || 9);
        t.road[t.road.length - 2][2] = 'wood';
        t.bridges.push({ x0, y0, x1: c.x, y1: c.y, planks: Math.max(3, Math.round(a / BRIDGE.plank)), limitKg: o.limit || null, type: b, sag: o.sag || 0, speed: o.speed || 0 });
        break;
      }
      case 'tunnel': {
        const x = c.x, y = c.y, th = d || 2.5, r = 0.35, m = c.mat;
        Track._piece(t, ['flat', a]);
        t.chains.push({ kind: 'platform', pts: [[x, y + b + r], [x, y + b + th], [x + a, y + b + th], [x + a, y + b + r], [x + a - r, y + b], [x + r, y + b], [x, y + b + r]],
          mat: ['rock', m, 'rock', 'rock', 'rock', 'rock'] });
        break;
      }
      case 'cave': {
        const x = c.x, y = c.y, drop = b + 0.5, floor = y - drop;
        Track._point(t, x - 0.35, y - 0.5, true); Track._point(t, x - a, floor + b, true); Track._point(t, x - a - 0.5, floor + b * 0.6, true);
        Track._point(t, x - a - 0.5, floor, true); Track._point(t, x + 0.05, floor);
        t.things.push({ type: 'parcel', id: d, x: x - a + 0.3, y: floor + 0.45 });
        break;
      }
      case 'wall': {
        const R = Math.min(2.6, a * 0.45), r = Math.min(1.8, a * 0.3), x = c.x, y = c.y;
        c.mat = 'rock';
        Track._arc(t, x, y + R, R, -Math.PI / 2, 0, 9); Track._arc(t, x + R + r, y + a - r, r, Math.PI, Math.PI / 2, 7);
        break;
      }
      case 'loop': {
        const x = c.x, y = c.y, n = Math.max(16, Math.round(a * 2 * Math.PI / 0.5)), half = n >> 1, id = t.chains.length;
        const pts = (from, to) => { const out = []; for (let i = from; i <= to; i++) { const q = -Math.PI / 2 + 2 * Math.PI * i / n; out.push([x + a * Math.cos(q), y + a + a * Math.sin(q)]); } return out; };
        // the right half is solid until the machine is over the top, the left half after that
        t.chains.push({ kind: 'platform', open: true, gate: { id, side: 0, x, y: y + a, r: a }, pts: pts(0, half), mat: ['metal'] });
        t.chains.push({ kind: 'platform', open: true, gate: { id, side: 1, x, y: y + a, r: a }, pts: pts(half, n), mat: ['metal'] });
        break;
      }
      case 'pool': {
        const x = c.x, y = c.y;
        Track._piece(t, ['dip', a, b]);
        t.zones.push({ type: 'water', x0: x, x1: c.x, y0: y - b - 1, y1: y - (d || 0.2), value: 1 });
        break;
      }
      case 'zone': t.zones.push({ type: a, x0: c.x, x1: c.x + b, y0: c.y - 40, y1: c.y + 60, value: d === undefined ? 1 : d }); break;
      case 'coins': for (let i = 0; i < a; i++) { const q = a > 1 ? i / (a - 1) : 0; c.later.push({ type: 'coin', x: c.x + b * q, dy: (d === undefined ? 0.7 : d) + (e || 0) * 4 * q * (1 - q) }); } break;
      case 'mailbox': Track._place(t, 'mailbox', 0, 0); break;
      case 'can': Track._place(t, 'can', 0, 0.75); break;
      case 'cow': Track._place(t, 'cow', a || 0, 0); break;
      case 'puddle': c.later.push({ type: 'puddle', x: c.x + a / 2, dy: 0, data: { w: a } }); break;
      case 'sign': Track._place(t, 'sign', 0, 0, { key: a }); break;
      case 'boulder': Track._place(t, 'boulder', 0, b ? a : a * 0.55, { r: a, loose: !!b }); break;
      case 'log': Track._place(t, 'log', 0, a, { r: a }); break;
      case 'parcel': Track._place(t, 'parcel', b || 0, d === undefined ? 0.7 : d, { id: a }); break;
      case 'thing': Track._place(t, a, b || 0, d || 0, e); break;
      default: throw new Error('unknown piece ' + type + ' in ' + t.id);
    }
  },

  // puts the waiting things on the finished road and samples the profile
  _settle(t) {
    const c = t.cur, keep = [];
    for (const q of c.later) {
      if (t.endless && q.x > c.x) { keep.push(q); continue; }
      const { dy, data, ...rest } = q;
      t.things.push(Object.assign(rest, { y: Track.heightAt(t, q.x) + dy }, data || {}));
    }
    c.later = keep;
    t.things.sort((a, b) => a.x - b.x);
    let k = 0; for (const q of t.things) if (q.type === 'mailbox') q.i = k++;
    const end = t.endless ? c.x : t.finishX;
    for (; c.profX <= end; c.profX += 1.5) t.profile.push([c.profX, Track.heightAt(t, c.profX), Track.matAt(t, c.profX)]);
  },
};
