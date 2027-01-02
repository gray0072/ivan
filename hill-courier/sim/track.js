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
//   ['gap', len, depth, 'lava']     a pit with steep sides: falling into it ends the run; with 'lava' it glows at the bottom and burns
//   ['bridge', len, type, {sag, limit, speed, depth}]  over a pit; type 'rope' | 'weak' (breaks above limit kg) | 'falling'
//                                   (its planks drop one after another behind the machine at `speed` m/s for a 700 kg machine)
//   ['tunnel', len, height, thick]  a flat stretch under a block of rock; one can drive on top of it too
//   ['cave', depth, height, id]     a ramp's back side: after a drop of `height` + 0.5 a low cave leads back under the road,
//                                   with the hidden parcel id at its end
//   ['wall', h]                     a vertical wall with a ledge on top (sticky wheels); on the main road there is no other way
//   ['loop', r]                     on the main road only where every machine gets round it; in the high way of a fork who is too slow rolls back
//   ['overhang', h, back]           only in a high way, after boards that break: a wall, then a ceiling that leads `back` metres to the left, round its
//                                   edge and to the right again on top of it (h: the height of the ceiling): sticky wheels, slowly
//   ['pool', len, depth, level]     a dip filled with water up to level below the banks (minus: above them, for a place between two slopes; it reaches up the slopes)
//   ['zone', type, len, value]      wind (N/m², minus: head wind, 500 breeze, 1500 storm), dark, cold (0..1), hot: over the next len metres
//   ['zone', 'gas', len, high]      bad air (up to `high` metres over the road here, left out: without end): an engine that burns is out after 2 s in it. It asks for a
//                                   battery when it is at least 25 m long behind a gate, 65 m long where one can come with a run-up
//   ['on', 'bog']                   like mud, but only tracks stay on top: every other wheel is stuck after 4 to 12 m, from a standing start and at full speed
//   ['gate', {max, min, len}]       the post barrier, with its own flat place before it: 6 m, a lock `len` + 4 m. Everybody has to stop at it; max, min: a scale (kg with the load);
//                                   len: a lock between two arms, the machine may be that long (m, Build.geometry().size). It falls again behind the machine, so what comes next is
//                                   met from a standing start: give it 2 to 4 m of road, not more
//   ['fence', h]                    a wooden fence, h up to 1.2 m: only the jump spring gets over it. 3 m of flat road before it and 7 m behind it
//   ['gate', {reach: m}]            the same barrier with two buttons, as far apart as the sign says: it opens only for a machine that stands on both, so it must be at least that
//                                   long (Build.geometry().size: also big wheels make it longer)
//   ['beam', h]                     a beam hangs over the road, h metres high: who is taller bumps against it softly and stays there, at any speed (Build.geometry().height:
//                                   1.3 lets the lowest step of the clearance under it, 1.4 the two lowest, 1.6 three, 1.8 four). Good right before a tunnel. 5 m of flat road before it
//   ['stumps', h, len]              tree stumps between the wheels on the next len metres (flat): a belly lower than h stays before them. 0.4 lets the steps 2 to 4 of the clearance
//                                   over them, 0.6 the steps 3 and 4, 0.8 only the highest. Who jumps flies over a short row: 8 m and more only high ones pass
//   ['grid', r, len]                a cattle grid (flat, left out: 2.4 m): a wheel smaller than r falls between the bars and stays there; big ones and tracks roll over it. 0.4 lets
//                                   the wheel steps 2 to 4 over it, 0.5 the steps 3 and 4, 0.6 only the biggest; both axles count
//   ['hook', high]                  a post for the winch's hook (`high`, left out 1.1 m over the road), 3 to 4 m behind the edge of a slope; the winch sees it from 22 m
//   ['ditch', len, depth]           a sharp trench: a short machine drives through, a long one hangs on its edges
//   ['fork', {depth, clear, in, out, sign}, [low pieces], [high pieces]]   two ways, see below
//   ['air', len, dy]                only in a high way: nothing, the far side is dy higher (minus: lower)
//   ['planks', len, {limit, once, ice}]   only in a high way: boards (ice: a sheet of thin ice); they break under more than limit kg, or (once) under a machine that
//                                   comes back over them, and let it down softly to the low way
//   ['coins', n, len, dy, arc]      n coins over the next len metres, dy over the road, arc: higher in the middle
//   ['mailbox'] ['can'] ['cow'] ['puddle', len] ['sign', key] ['boulder', r, loose] ['log', r] ['parcel', id, dx, dy] ['thing', type, dx, dy, data]
// The things of the last line stand on the road at the cursor (dx metres after it) and do not move it. A boulder sits in the
// ground unless loose.
//
// Every road starts with 13 m behind the mailbox of the start, closed by a wall; `back: m` in the delivery makes that shorter, for a road whose first piece is its question: nobody rolls
// back there for a longer run-up (14, 20). That is a natural standing start, no barrier is needed.
//
// A fork needs no switch, the driving chooses: the low way goes down by `depth` (left out: what `clear` needs; a slope of `in` degrees, left out: 26 or as steep as the opening asks) and runs under a block
// of rock with `clear` metres of room; the high way goes on over an opening ('air': who is fast flies over it, who is slow
// rolls down) or over boards. At the end the low way comes up again (a slope of `out` degrees) under a wooden deck that carries
// only from above. The compiler makes the two ways equally long and high at their end: it stretches the shorter one. Without
// `clear` there is no block (boards over a hollow). `only: true`: the low way is no way out, who cannot climb the wall of the high one is told so at once. The low way is the main road (`track.road`), the high one is in `track.ways`.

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
  // how hard the endless road is at x: 1 after m metres, 2 after 2 m, then slower, but it never stops before 3.4. (The cans get rarer without end.)
  hardness(x, m) { const q = x / m; return q < 2 ? q : Math.min(3.4, 2 + (q - 2) * 0.35); },
  endless(region, seed) {
    const R = TRACKS[region], def = { id: 'endless-' + region, region, event: null, weather: R.weather, mat: R.mat, cold: R.cold, dark: R.dark, hot: R.hot, gravity: R.gravity, airless: R.airless };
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
  // with y (the centre of the machine) the high way of a fork counts when the machine is on it or over it
  heightAt(t, x, y) {
    if (y !== undefined) { const w = Track.wayAt(t, x, y); if (w) return Track.heightOn(w.road, x); }
    return Track.heightOn(t.road, x, Track._index(t, x));
  },
  heightOn(r, x, i) {
    if (i === undefined) { i = 0; while (i < r.length - 2 && r[i + 1][0] <= x) i++; }
    const a = r[i], b = r[i + 1] || a;
    return b[0] - a[0] < 1e-6 ? b[1] : a[1] + (b[1] - a[1]) * Utils.clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
  },
  // the high way whose surface is under a point, or null
  wayAt(t, x, y) {
    for (const w of t.ways) if (x >= w.from && x <= w.x1 && y > Track.heightOn(w.road, x) + 0.35) return w;      // the second floor stands first in the list
    return null;
  },
  // every wall of the road: in the high way of a fork, or on the only way (main)
  wallsOf(t) { return t.walls.length ? t.ways.filter((w) => w.wall).concat(t.walls) : t.ways.filter((w) => w.wall); },
  matAt(t, x, y) {
    const w = y === undefined ? null : Track.wayAt(t, x, y);
    if (!w) return t.road[Track._index(t, x)][2];
    let i = 0; while (i < w.road.length - 2 && w.road[i + 1][0] <= x) i++;
    return w.road[i][2];
  },
  slopeAt(t, x, d = 0.6, y) { return Math.atan2(Track.heightAt(t, x + d, y) - Track.heightAt(t, x - d, y), 2 * d); },

  // ---- building ----
  _begin(id, region, def, seed) {
    const ground = { pts: [], mat: [], kind: 'ground', open: true };
    const t = { id, region, seed: seed || 1, version: 1, length: 0, startX: 0, finishX: 0, chains: [ground], bridges: [], zones: [], things: [], ways: [], walls: [], trenches: [], drops: [], lips: [],
      event: def.event || null, weather: def.weather || 'day', par: def.par || 60, gravity: def.gravity || 1, airless: !!def.airless, road: [], profile: [], loops: [], endless: false,
      cur: { x: 0, y: 0, mat: def.mat || 'grass', later: [], profX: 0 } };
    const c = t.cur;
    for (const type of ['cold', 'dark', 'hot']) if (def[type]) t.zones.push({ type, x0: -1e4, x1: 1e9, y0: -1e4, y1: 1e4, value: def[type], all: true });      // over the whole road
    if (def.ledge && def.ledge.angle) {                 // a slope behind the start (of ice: only studs), with something on top
      const L = def.ledge, a = L.angle * Math.PI / 180, foot = -7, w = L.h / Math.tan(a), mat = c.mat, y = (q) => L.h * (q - Math.sin(2 * Math.PI * q) / (2 * Math.PI) * 0.35);
      Track._point(t, foot - w - 9, L.h + 30, true); Track._point(t, foot - w - 9, L.h, true); Track._point(t, foot - w, L.h, true);
      c.mat = L.mat || mat; for (let i = 1; i <= 14; i++) Track._point(t, foot - w * (1 - i / 14), y(1 - i / 14), true);
      c.mat = mat;
      t.things.push({ type: 'parcel', id: L.parcel, x: foot - w - 5, y: L.h + 0.7 });
    } else if (def.ledge) {                             // a cliff behind the start, with something on top
      const h = def.ledge.h, back = -13;
      Track._point(t, back - 14, h + 30, true); Track._point(t, back - 14, h, true); Track._point(t, back - 1.8, h, true);
      Track._arc(t, back - 1.8, h - 1.8, 1.8, Math.PI / 2, 0, 7, true);
      Track._arc(t, back + 2.4, 2.4, 2.4, Math.PI, Math.PI * 1.5, 9, true);
      t.things.push({ type: 'parcel', id: def.ledge.parcel, x: back - 8, y: h + 0.7 });
    } else { const back = -(def.back || 13); Track._point(t, back, 30, true); Track._point(t, back, 0, true); }      // back: m of road behind the start, where the question comes at once and nobody should roll back for a run-up
    c.x = 0; c.y = 0;
    t.road.push([def.ledge ? -13 : -(def.back || 13), 0, c.mat]);
    Track._point(t, 0, 0);
    Track._place(t, 'house', -5, 0, { kind: 'start' });
    return t;
  },
  _point(t, x, y, hidden) {
    const g = t.chains[0], n = g.pts.length;
    if (t.cur.second && !hidden) t.cur.second.push([x, y, t.cur.mat]);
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
  _place(t, type, dx, dy, data) { t.cur.later.push({ type, x: t.cur.x + dx, dy, data, second: !!t.cur.second }); },
  _slopeForm(h, deg) {
    const a = Math.abs(deg) * Math.PI / 180, H = Math.abs(h), R = Math.min(7, H / (2 * (1 - Math.cos(a)) + 0.6));
    const e = R * Math.sin(a), eh = R * (1 - Math.cos(a)), sh = H - 2 * eh, sl = sh / Math.tan(a);
    return { a, H, R, e, eh, sl, len: 2 * e + sl };
  },
  _slope(t, h, deg) {
    const dir = Math.sign(h), { a, H, R, e, eh, sl, len } = Track._slopeForm(h, deg);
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

  // two ways to the same place, see the head of this file
  _fork(t, o, low, high) {
    const c = t.cur, x0 = c.x, y0 = c.y, mat = c.mat, out = o.out || 24, BLOCK = 0.5;
    // the high way on its own cursor
    const chain = { pts: [], mat: [], kind: 'platform' };
    const u = { id: t.id, region: t.region, chains: [chain], bridges: t.bridges, zones: t.zones, things: t.things, trenches: t.trenches, drops: t.drops, lips: [], ways: [], loops: [], road: [], cur: { x: x0, y: y0, mat: o.mat || mat, later: [], first: null, second: null } };
    Track._point(u, x0, y0);
    for (const p of high) Track._piece(u, p);
    const top_ = u.cur.second, over = u.cur.over;        // after an overhang the high way has a second floor: `top_`
    // `depth` left out: just enough for the room below and BLOCK metres of rock
    const top0 = (u.cur.solidY === undefined ? y0 : u.cur.solidY), depth = o.depth || y0 - top0 + o.clear + BLOCK, open = o.clear && u.cur.solid !== undefined ? u.cur.solid - x0 + 0.3 : 99;
    let fall = o.in || 26; if (!o.in) while (fall < 36 && Track._slopeForm(depth, fall).len > open) fall++;
    const fallLen = Track._slopeForm(depth, fall).len;
    if (fallLen > open + 0.1) throw new Error(`fork in ${t.id} at ${x0.toFixed(0)}: the opening must be ${fallLen.toFixed(1)} m long`);
    // the low way: down, along, and up to the end of the high one
    Track._slope(t, -depth, fall);
    for (const p of low) Track._piece(t, p);
    const rise = u.cur.y - c.y, up = Track._slopeForm(rise, out).len, room = Math.max(u.cur.x - c.x - up, (u.cur.behind || 0) - c.x);      // it rises only behind a wall of the high way
    if (rise < 0.5) throw new Error('fork in ' + t.id + ' at ' + x0.toFixed(0) + ': the high way ends below the low one');
    if (room > 0.05) Track._shape(t, room, () => 0, 2);
    const foot = c.x;
    Track._slope(t, rise, out);
    c.mat = mat;
    if (c.x - u.cur.x > 0.05) Track._shape(u, c.x - u.cur.x, () => 0, 2);
    const hi = top_ || u.road;
    if (top_) t.ways.push({ x0: over.foot, x1: c.x, from: top_[0][0], road: top_, clear: null, foot, depth, kind: 'top', limitKg: null, wall: null });
    const way = { x0, x1: top_ ? over.x : c.x, from: u.cur.first === null ? x0 : u.cur.first, road: top_ ? u.road.slice(0, over.at) : u.road, over: over || null, loop: null, main: !!o.only, clear: o.clear || null, foot, depth, kind: o.kind || (o.clear ? 'tunnel' : 'deck'), limitKg: null, wall: null };
    for (const p of high) { if (p[0] === 'planks' && p[2] && p[2].limit) way.limitKg = p[2].limit; if (p[0] === 'wall') { way.wall = p[1]; way.kind = 'wall'; way.foot0 = u.cur.wallX; } if (p[0] === 'overhang') { way.wall = p[1]; way.kind = 'overhang'; way.foot0 = over.foot; } if (p[0] === 'loop') { way.kind = 'loop'; way.loop = u.loops[0]; } if (p[0] === 'air') way.air = p[1]; }
    t.ways.push(way);
    for (const q of u.cur.later) { const { dy, data, second, ...rest } = q; t.things.push(Object.assign(rest, { y: Track.heightOn(second ? hi : way.road, q.x) + dy, way: t.ways.length - (second ? 2 : 1) }, data || {})); }
    const wayAt = t.ways.length - (top_ ? 2 : 1);        // the way of the end
    for (const k of u.chains.slice(1)) t.chains.push(k);  // the halves of a loop
    t.loops.push(...u.loops);
    for (const q of u.loops) if (o.clear && Track.heightOn(hi, q.x - q.r * 0.7) - Math.max(Track.heightAt(t, q.x), Track.heightAt(t, q.x - q.r)) < o.clear) throw new Error('fork in ' + t.id + ': the loop hangs into the low way (take it down as well)');
    if (!o.clear) return;
    // the block under the high way: its top is the road, its lower side keeps `clear` over the low way (more on slopes)
    const from = u.cur.solid === undefined ? x0 : u.cur.solid, top = [], topMat = [], under = [];
    const roof = (x) => { const s = Math.abs(Track.slopeAt(t, x, 0.5)); return Track.heightAt(t, x) + o.clear + s * 0.9; };
    let end = o.kind === 'tunnel' ? foot : c.x - 1;
    while (end > from + 2 && Track.heightOn(hi, end) - roof(end) < 0.38) end -= 0.5;
    if (end <= from + 2) throw new Error('fork in ' + t.id + ' at ' + x0.toFixed(0) + ': no room for the block');
    for (let i = u.cur.solidAt || 0; i < chain.pts.length; i++) { const p = chain.pts[i]; if (p[0] >= end - 0.05 && (!over || i > over.tip)) break; top.push(p); topMat.push(chain.mat[i] || mat); }
    top.push([end, Track.heightOn(hi, end)]); topMat.push('rock');
    const nose = from + 0.45;
    for (let x = end - 0.25; x > nose; x -= 1) under.push([x, roof(x)]);
    under.push([nose, roof(nose)]);
    // a straight ceiling needs only its corners
    for (let i = under.length - 2; i > 0; i--) { const [a, b, d] = [under[i - 1], under[i], under[i + 1]]; if (Math.abs((b[1] - a[1]) * (d[0] - b[0]) - (d[1] - b[1]) * (b[0] - a[0])) < 1e-4) under.splice(i, 1); }
    const first = top[0], y1 = top[top.length - 1][1];
    const pts = top.concat([[end, Math.max(under[0][1] + 0.2, y1 - 0.3)]], under, [[from, Math.max(under[under.length - 1][1] + 0.25, first[1] - 0.25)], first.slice()]);
    while (topMat.length < pts.length - 1) topMat.push('rock');
    t.chains.push({ kind: 'platform', way: wayAt, pts, mat: topMat });
    // the deck over the way out: solid only from above
    const deck = [[end, Track.heightOn(hi, end)]];
    for (const p of hi) if (p[0] > end + 0.05) deck.push([p[0], p[1]]);
    t.chains.push({ kind: 'platform', open: true, oneway: true, way: wayAt, x0: end, x1: c.x, pts: deck, mat: ['wood'] });
    way.end = t.ways[wayAt].end = end;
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
      case 'ramp': if (d === 0 && t.lips) t.lips.push([c.x + a, 1.5 * b / a]); Track._shape(t, a, (q) => b * q * q * (1.5 - 0.5 * q)); Track._point(t, c.x + 0.05, c.y - (d === undefined ? b : d)); break;
      case 'step': Track._point(t, c.x + 0.02, c.y + a); break;
      case 'ditch': t.trenches.push([c.x, c.x + a]); Track._point(t, c.x + a * 0.28, c.y - b); Track._point(t, c.x + a * 0.44, c.y); Track._point(t, c.x + a * 0.28, c.y + b); break;
      case 'fork': Track._fork(t, a, b, d); break;
      case 'air': {
        if (c.first === undefined) throw new Error("'air' only in the high way of a fork: " + t.id);
        const y = c.y + (b || 0); t.road[t.road.length - 1][2] = 'air'; c.x += a; c.y = y;
        t.road.push([c.x, y, c.mat]); c.first = c.solid = c.x; c.solidY = y; t.chains[0].pts = [[c.x, y]]; t.chains[0].mat = []; c.solidAt = 0;
        break;
      }
      case 'planks': {
        if (c.first === undefined) throw new Error("'planks' only in the high way of a fork: " + t.id);
        const o = b || {}, x0 = c.x, y = c.y, mat = c.mat;
        c.mat = o.ice ? 'ice' : 'wood'; Track._shape(t, a, () => 0, 2); c.mat = mat;
        t.bridges.push({ x0, y0: y, x1: c.x, y1: y, planks: Math.max(3, Math.round(a / BRIDGE.plank)), limitKg: o.limit || null, type: 'weak', sag: 0, speed: 0, once: !!o.once, ice: !!o.ice, soft: true });
        c.solid = c.x; c.solidY = y; t.chains[0].pts = [[c.x, y]]; t.chains[0].mat = []; c.solidAt = 0;
        break;
      }
      case 'gap': { const x = c.x, y = c.y; Track._pit(t, a, b || 9); if (d === 'lava') { const z = t.zones[t.zones.length - 1], g = t.chains[0]; z.type = 'lava'; z.y1 = y - (b || 9) + 2.4; g.mat[g.pts.length - 3] = 'lava'; } break; }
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
        t.drops.push(x);
        Track._point(t, x - 0.35, y - 0.5, true); Track._point(t, x - a, floor + b, true); Track._point(t, x - a - 0.5, floor + b * 0.6, true);
        Track._point(t, x - a - 0.5, floor, true); Track._point(t, x + 0.05, floor);
        t.things.push({ type: 'parcel', id: d, x: x - a + 0.3, y: floor + 0.45 });
        break;
      }
      case 'wall': {
        const R = Math.min(3, a * 0.46), r = Math.min(3.6, a * 0.52), x = c.x, y = c.y;
        c.mat = 'rock'; c.wallX = x; c.behind = x + R - 1;
        if (t.walls) t.walls.push({ x0: x - 12, x1: x + R + r, foot0: x, wall: a, road: t.road, main: true });      // no other way here
        Track._arc(t, x, y + R, R, -Math.PI / 2, 0, 9); Track._arc(t, x + R + r, y + a - r, r, Math.PI, Math.PI / 2, 7);
        break;
      }
      case 'overhang': {
        if (c.first === undefined) throw new Error("'overhang' only in the high way of a fork: " + t.id);
        const x = c.x, y = c.y, R = 2.6, N = 2.8, E = 3, back = b || 5;     // radius of the foot, of the edge, of the corner under the ceiling
        c.behind = x + R + 0.5; c.mat = 'rock'; c.over = { x: x + R, foot: x, h: a, back, tip: 0, at: 0, edge: x + R - E - back, top: y + a + 2 * N, r: N };
        Track._arc(t, x, y + R, R, -Math.PI / 2, 0, 9); c.over.at = t.road.length;
        Track._arc(t, x + R - E, y + a - E, E, 0, Math.PI / 2, 9, true);
        Track._arc(t, x + R - E - back, y + a + N, N, -Math.PI / 2, -Math.PI * 1.5, 14, true);
        c.over.tip = t.chains[0].pts.length - 1; c.second = [[c.x, c.y, c.mat]];
        break;
      }
      case 'loop': {
        t.loops.push({ x: c.x, y: c.y + a, r: a });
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
      case 'zone': t.zones.push({ type: a, x0: c.x, x1: c.x + b, y0: c.y - 40, y1: c.y + (a === 'gas' && d ? d : 60), value: d === undefined ? 1 : d }); break;
      case 'gate': {
        const o = a || {}, mat = c.mat, room = o.len ? o.len + BARRIER.room : o.reach || 0;
        if (MATS[mat].soft || mat === 'ice' || mat === 'glaze') c.mat = 'dirt';                     // nobody is to stand in the mud there
        Track._piece(t, ['flat', o.len || o.reach ? room + 3.75 : 6]);
        Track._place(t, 'gate', 0, 0, { max: o.max || null, min: o.min || null, len: o.len || null, reach: o.reach || null, room });
        c.mat = mat;
        break;
      }
      case 'fence': Track._place(t, 'fence', 0, 0, { h: a }); break;
      case 'beam': Track._place(t, 'beam', 0, 0, { h: a }); break;
      case 'grid': Track._place(t, 'grid', 0, 0, { r: a, len: b || 2.4 }); Track._piece(t, ['flat', b || 2.4]); break;
      case 'stumps': Track._place(t, 'stumps', 0, 0, { h: a, len: b }); Track._piece(t, ['flat', b]); break;
      case 'hook': Track._place(t, 'hook', 0, a || 1.1); break;
      case 'coins': for (let i = 0; i < a; i++) { const q = a > 1 ? i / (a - 1) : 0; c.later.push({ type: 'coin', second: !!c.second, x: c.x + b * q, dy: (d === undefined ? 0.7 : d) + (e || 0) * 4 * q * (1 - q) }); } break;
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
    // water above its own banks (a river between two slopes, a lake under a sheet of ice) reaches up the slopes on both sides
    for (const z of t.zones) if (z.type === 'water' && !z.shore) {
      z.shore = true;
      for (let i = 0; i < 48 && Track.heightAt(t, z.x0 - 0.25) < z.y1; i++) z.x0 -= 0.25;
      for (let i = 0; i < 48 && Track.heightAt(t, z.x1 + 0.25) < z.y1; i++) z.x1 += 0.25;
    }
    const c = t.cur, keep = [];
    for (const q of c.later) {
      if (t.endless && q.x > c.x) { keep.push(q); continue; }
      const { dy, data, second, ...rest } = q;
      t.things.push(Object.assign(rest, { y: Track.heightAt(t, q.x) + dy }, data || {}));
    }
    c.later = keep;
    t.things.sort((a, b) => a.x - b.x);
    let k = 0; for (const q of t.things) if (q.type === 'mailbox') q.i = k++;
    const end = t.endless ? c.x : t.finishX;
    for (; c.profX <= end; c.profX += 1.5) t.profile.push([c.profX, Track.heightAt(t, c.profX), Track.matAt(t, c.profX)]);
  },
};
