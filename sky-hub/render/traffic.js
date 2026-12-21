'use strict';

// Sky Hub — the living airport on the map (SPEC.md › Idea: "A living airport"): every flight of the played day from its
// `pos` (sim/flights.js) drawn with render/aircraft.js in its airline's livery — on the ground with its shadow, in the
// air raised by z with its shadow on the ground below, the beacon blinking after dark; the apron vehicles of
// Vehicles.list() (render/vehicles.js); a jet bridge at every contact stand that has one, resting folded and swinging
// out to the door of the aircraft on the stand; the people (render/people.js): the crowds of Terminal.crowd(b) at the
// kerb outside, and in the roofless mode in the terminal's zones (render/terminals.js TerminalArt.zones) — queues at
// check-in, security and passports, waiting at the gates and the baggage claim —, passengers walking between a
// walk-out stand and the terminal while they board or get off, ground crew beside each aircraft on its stand; cars on
// the access road from the highway to each terminal, more with more people (through a road tunnel: in at one end, out at the
// other, not drawn under the ground). Everything is cached per heading and zoom
// step (AIRCRAFT_HEADINGS, VEHICLE_HEADINGS; a small cache of its own, TRAFFIC_CACHE_MPX), culled off the screen, the
// crowds and cars capped and cut on a weak device (Iso.low). Ground things go into render/map.js's back-to-front list
// as small objects; aircraft in the air are drawn on top. Also picks the aircraft under a pointer (a drag to a stand).
// Used by render/map.js every frame, ui/tray.js and game.js (pick), ui/sounds.js (what is heard).

const Traffic = (() => {
  const TAU = Math.PI * 2;
  const FALLBACK_LIVERY = { top: '#f4f5f6', belly: '#cfd6de', line: '#2f5f9f', tail: '#2f5f9f', titles: '', emblem: null };
  const KINDS = { dom: ['pax', 'business', 'pax', 'child', 'business'], intl: ['tourist', 'business', 'pax', 'tourist', 'child'], lcc: ['tourist', 'pax', 'tourist', 'child', 'pax'] };
  let animT = 0;          // real seconds of animation, stopped while time stands still
  let lit = false;        // the night drawings
  // the art files are plain scripts with `const` globals (not window properties): checked by name
  const ART = { AircraftArt: () => typeof AircraftArt !== 'undefined', VehicleArt: () => typeof VehicleArt !== 'undefined',
    PeopleArt: () => typeof PeopleArt !== 'undefined', TerminalArt: () => typeof TerminalArt !== 'undefined' };
  const has = (name) => ART[name]();

  // ---------- the cache: a canvas per look and zoom step, its origin given in world px ----------
  const cache = new Map();
  let cachePx = 0;
  function scaleNow() { return Math.min(Iso.maxScale(TRAFFIC_MAX_SCALE, TRAFFIC_MAX_SCALE_PHONE), Iso.step(Iso.scale(), 2)); }
  const frameOf = () => Iso.frame;
  // a look covering [−ox, w − ox] × [−oy, h − oy] world px round its origin
  function get(key, w, h, ox, oy, draw) {
    const s = scaleNow(), full = key + '@' + s;
    let e = cache.get(full);
    if (e) { cache.delete(full); e.used = frameOf(); cache.set(full, e); return e; }
    // (round 5) the device may refuse a canvas (Iso.newCanvas: null): every cache is emptied and it is tried once more
    let cv = Iso.newCanvas(w * s, h * s);
    if (!cv) { Iso.flushCaches('no canvas'); cv = Iso.newCanvas(w * s, h * s); }
    if (!cv) return { img: null, ox, oy, w, h, px: 0, used: frameOf() };
    const { img, g } = cv;
    g.setTransform(s, 0, 0, s, ox * s, oy * s);
    try { draw(g, s); } catch (err) { if (!get.warned) { get.warned = true; console.warn('Sky Hub: a traffic drawing failed: ' + key + ' ' + (err && err.message)); } }
    e = { img, ox, oy, w, h, px: img.width * img.height, used: frameOf() };
    cache.set(full, e);
    cachePx += e.px;
    // the oldest go first (and are released at once), never one used in this very frame
    const cap = Iso.cacheMpx(TRAFFIC_CACHE_MPX, TRAFFIC_CACHE_MPX_PHONE);
    while (cachePx > cap && cache.size > 1) {
      const [k0, e0] = cache.entries().next().value;
      if (e0.used === frameOf()) break;
      cache.delete(k0);
      cachePx -= e0.px;
      Iso.release(e0.img);
    }
    return e;
  }
  function blit(c, e, x, y, alpha) {
    if (!Iso.usable(e.img)) return;
    if (alpha !== undefined) c.globalAlpha = alpha;
    c.drawImage(e.img, x - e.ox, y - e.oy, e.w, e.h);
    if (alpha !== undefined) c.globalAlpha = 1;
  }
  const square = (key, r, draw) => get(key, 2 * r, 2 * r, r, r, draw);
  const hq = (hdg, n) => ((Math.round(hdg / TAU * n) % n) + n) % n;
  function clear() { for (const e of cache.values()) Iso.release(e.img); cache.clear(); cachePx = 0; }
  Iso.onFlush(clear);

  // ---------- aircraft ----------
  function livery(f) { const a = AIRLINES[f.al]; return (a && a.livery) || FALLBACK_LIVERY; }
  function planeSprite(type, al, liv, hdg, night) {
    const k = hq(hdg, AIRCRAFT_HEADINGS), h = k * TAU / AIRCRAFT_HEADINGS;
    return square('ac:' + type + ':' + al + ':' + k + (night ? ':n' : ''), AircraftArt.size(type).r,
      (g, s) => AircraftArt.draw(g, type, liv, h, { night, scale: s }));
  }
  function shadowSprite(type, hdg) {
    const k = hq(hdg, AIRCRAFT_HEADINGS), h = k * TAU / AIRCRAFT_HEADINGS;
    return square('acs:' + type + ':' + k, AircraftArt.size(type).r, (g) => AircraftArt.shadow(g, type, h));
  }
  // the aircraft of flight f on the ground at map point (u, v) with heading hdg, its shadow under it
  function drawPlane(c, f, u, v, hdg, alpha) {
    if (!has('AircraftArt')) return;
    const [gx, gy] = Iso.P(u, v, 0);
    blit(c, shadowSprite(f.type, hdg), gx, gy, alpha);
    planeOnly(c, f, u, v, 0, hdg, alpha);
  }
  function planeOnly(c, f, u, v, z, hdg, alpha) {
    const [x, y] = Iso.P(u, v, z);
    blit(c, planeSprite(f.type, f.al, livery(f), hdg, lit), x, y, alpha);
    // the red beacon blinking after dark
    if (lit && f.st !== 'turn') {
      const ph = (animT * 1.1 + (hashString(f.id) % 97) / 97) % 1;
      if (ph < 0.14) {
        const g = c.createRadialGradient(x, y - 4, 0, x, y - 4, 6);
        g.addColorStop(0, 'rgba(255,60,50,0.95)'); g.addColorStop(1, 'rgba(255,60,50,0)');
        c.fillStyle = g; c.fillRect(x - 6, y - 10, 12, 12);
      }
    }
  }
  // the flights on the map now: [f] with a pos
  function flights() {
    const d = game && game.day;
    if (!d) return [];
    return d.flights.filter((f) => f.pos && !Flights.over(f));
  }
  const inAir = (f) => f.pos.z > 0.5;
  const onScreenAt = (u, v, z, r) => { const [x, y] = Iso.P(u, v, z); return Iso.onScreen(x - r, y - r, x + r, y + r); };

  // ---------- jet bridges ----------
  // where a stand's bridge stands: its rotunda just outside the terminal's airside edge, beside the aircraft's nose on
  // its left (the door side), and its rest heading. Cached until the network changes.
  // (2026-12-21) It sorts in the back-to-front list from a point BRIDGE_SORT tiles from the rotunda towards the aircraft: the rotunda's own point stood
  // 0.03 tile off a pier's wall, its box overlapped the pier's, and the order fell back to the sum of the corners — a bridge behind a pier came out
  // over it, one in front of it was hidden under it.
  const BRIDGE_SORT = 0.1;
  let bridgeGeo = { src: null, list: [] };
  const TYPICAL = { C: 'a320', E: 'a330', F: 'a388' };
  function doorAt(st, type) {
    const d = AircraftArt.door(type), h = st.hdg;
    const fwd = [Math.cos(h), Math.sin(h)], right = [-Math.sin(h), Math.cos(h)];
    return { u: st.u + (fwd[0] * d.y + right[0] * d.x) / TILE_M, v: st.v + (fwd[1] * d.y + right[1] * d.x) / TILE_M, z: d.z };
  }
  // (2026-12-20) where a contact stand's people go in: its gate's door — on the terminal's front (the edge of its plot), on the side of its gate's
  // pier (a C stand in a large terminal's gate, facing the pier), or at the pier's head (an E / F stand there) — beside the aircraft's nose on its left.
  // (2026-12-21) On the front it stands just off the plot's edge, against the face of the front gallery (TerminalArt's `front`, frontSpan below).
  function gatePoint(st) {
    const T = run.byId.get(st.term);
    if (!T) return null;
    const e = Stands.edge(st.b), pier = e && e.gate >= 0 && T.kind !== 'lcc' && Terminal.edgeSize(T) === 2;
    const half = st.b.w / 2, h = st.hdg, nose = [Math.cos(h), Math.sin(h)], left = [Math.sin(h), -Math.cos(h)];
    // along the nose: the front's line a little out on the apron, the pier's wall, or the pier's head; across it: the door's side, none at a head
    const head = pier && st.code !== 'C', fwd = half - (pier && !head ? PIER_HALF + 0.03 : head ? 0.04 : 0.03), side = head ? 0.12 : half * 0.86;
    return { u: st.u + nose[0] * fwd + left[0] * side, v: st.v + nose[1] * fwd + left[1] * side, pier, nose };
  }
  function bridges() {
    if (!has('AircraftArt') || !has('VehicleArt')) return [];
    const list = Stands.list();
    // (2026-12-21) Stands.list() hands out the same array until a stand, a link or a terminal's open size changes (a bridge bought bumps the links too)
    if (bridgeGeo.src === list) return bridgeGeo.list;
    const out = [];
    for (const st of list) {
      if (!st.bridge) continue;
      const p = gatePoint(st);
      if (!p) continue;
      const rest = doorAt(st, TYPICAL[st.code]);
      out.push({ st, u: p.u, v: p.v, su: p.u - p.nose[0] * BRIDGE_SORT, sv: p.v - p.nose[1] * BRIDGE_SORT, rest, restHdg: Math.atan2(rest.v - p.v, rest.u - p.u), restLen: Math.hypot(rest.u - p.u, rest.v - p.v) });
    }
    bridgeGeo = { src: list, list: out };
    return out;
  }
  // (2026-12-21) The front gallery of a small or medium terminal: the span of its airside edge its jet bridges stand along, [a0, a1] in TerminalArt's
  // frame (a along the airside edge, turned with dir: the reserve's `a` at dir 0, 1, mirrored at 2, 3), or null with no bridge there. A small or
  // medium hall is shorter than the edge its size opens and stands back from it on its lawn (render/terminals.js rects), so a bridge on the plot's
  // edge stood on the grass joined to nothing; TerminalArt draws a glazed gallery along the edge over this span, joined to the hall.
  function frontSpan(T) {
    if (!T || T.type !== 'terminal' || !T.id || !game || Terminal.edgeSize(T) === null || Terminal.edgeSize(T) >= 2) return null;
    let lo = Infinity, hi = -Infinity;
    for (const g of bridges()) {
      if (g.st.term !== T.id) continue;
      const a = T.dir === 0 || T.dir === 2 ? g.u - T.x : g.v - T.y;
      lo = Math.min(lo, a); hi = Math.max(hi, a);
    }
    if (lo > hi) return null;
    const L = Terminal.edgeLen(T), r = (x) => Math.round(Math.max(0.04, Math.min(L - 0.04, x)) * 100) / 100;
    const s = [r(lo - 0.16), r(hi + 0.16)];
    return T.dir >= 2 ? [r(L - s[1]), r(L - s[0])] : s;
  }

  // ---------- the piers of the large terminals (2026-12-20) ----------
  // One a gate with a stand in it (sim/terminal.js Terminal.piers): a glazed corridor on the line between the gate's two columns, from the terminal's
  // airside wall out to its farthest stand; cut in tiles, each its own box in the back-to-front list. Cached until the network or the stands change.
  // (2026-12-21: "the gallery is drawn over the terminal") The first segment is drawn from the hall's wall, which stands a little inside the plot
  // (render/terminals.js rects: the lawn strip at b < b0), but it sorts from the plot's edge: a sort box reaching into the plot overlapped the
  // terminal's own, the order fell back to the sum of the corners, and a pier behind the hall (dir 0, 3) far along its edge came out over its roof.
  const PIER_HALF = 0.12, PIER_Z = 6;
  const PIER_COL = { dom: { wall: '#c99a62', glass: '#86aec4', roof: '#6c7277' }, intl: { wall: '#9fb8c8', glass: '#7fb0cc', roof: '#dde3e8' } };
  let pierGeo = { v: -1, k: '', list: [] };
  // how far inside the plot the large hall's airside wall stands (tiles)
  const wallIn = (kind) => (has('TerminalArt') ? TerminalArt.rects(kind, 2)[0][1] : 0);
  function piers() {
    const list = Stands.list(), key = list.length + ':' + Stands.edgeKey();
    if (pierGeo.v === run.netVersion && pierGeo.k === key) return pierGeo.list;
    const out = [];
    const box = (c1, c2) => ({ u0: Math.min(c1[0], c2[0]), v0: Math.min(c1[1], c2[1]), u1: Math.max(c1[0], c2[0]), v1: Math.max(c1[1], c2[1]) });
    for (const T of game.buildings) {
      if (T.type !== 'terminal' || T.build) continue;
      for (const p of Terminal.piers(T)) {
        for (let d = 0; d < p.len; d++) {
          // the segment's corners in the reserve's frame (a along the edge, d out), as a map box: drawn (from the wall) and sorted (from the edge)
          const d1 = d + 1 - (d === p.len - 1 ? 0.04 : 0), c2 = Terminal.resPoint(T, p.a + PIER_HALF, d1);
          const g = box(Terminal.resPoint(T, p.a - PIER_HALF, d === 0 ? -wallIn(T.kind) : d), c2);
          g.sort = box(Terminal.resPoint(T, p.a - PIER_HALF, d), c2);
          g.kind = T.kind; g.end = d === p.len - 1;
          out.push(g);
        }
      }
    }
    pierGeo = { v: run.netVersion, k: key, list: out };
    return out;
  }
  function drawPier(c, g) {
    const C = PIER_COL[g.kind] || PIER_COL.intl, z = PIER_Z * Art.ZM;
    const dark = (col) => (lit ? Art.shade(col, -0.45) : col);
    Art.box(c, g.u0, g.v0, g.u1, g.v1, 0, z, dark(C.wall), dark(C.roof));
    // a band of glass on the two faces we see, lit from inside at night
    const gl = lit ? '#ffe08a' : C.glass, z0 = z * 0.35, z1 = z * 0.8;
    Art.onLeft(c, g.v1 + 0.001, g.u0 + 0.02, g.u1 - 0.02, z0, z1, gl);
    Art.onRight(c, g.u1 + 0.001, g.v0 + 0.02, g.v1 - 0.02, z0, z1, lit ? gl : Art.shade(gl, -0.15));
  }
  // a bridge now: { hdg, length (tiles, fully out), extended 0..1, z (the door's sill, m) }
  function bridgeState(g, t) {
    const s = game.day && game.day.stands[g.st.id], f = s && s.occ ? Flights.get(s.occ) : null;
    let tgt = null, e = 0;
    if (f && f.st === 'turn' && f.inBlock !== null) {
      tgt = doorAt(g.st, f.type);
      e = clamp((t - f.inBlock) / BRIDGE_DOCK_MIN, 0, 1);
      if (f.tr && f.tr.ready !== null) e = Math.min(e, clamp(1 - (t - f.tr.ready) / BRIDGE_DOCK_MIN, 0, 1));
    }
    const door = tgt || g.rest;
    const dm = Math.hypot(door.u - g.u, door.v - g.v) * TILE_M;
    const Lmax = Math.max(30, dm);
    const eDock = clamp((dm / Lmax - 0.55) / 0.45, 0, 1);
    const hdg = tgt ? lerpAngle(g.restHdg, Math.atan2(door.v - g.v, door.u - g.u), e) : g.restHdg;
    return { hdg, length: Lmax / TILE_M, extended: tgt ? eDock * e : 0, z: door.z };
  }
  function lerpAngle(a, b, k) { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; }
  function drawBridge(c, g, t) {
    const b = bridgeState(g, t);
    const k = hq(b.hdg, AIRCRAFT_HEADINGS), hdg = k * TAU / AIRCRAFT_HEADINGS;
    const L = Math.round(b.length * 20) / 20, e = Math.round(b.extended * 8) / 8, z = Math.round(b.z * 2) / 2;
    const o = { length: L, hdg, extended: e, night: lit, z };
    const r = VehicleArt.bridgeSize(o).r;
    const sp = square('jb:' + L + ':' + k + ':' + e + ':' + z + (lit ? ':n' : ''), r, (gc) => VehicleArt.jetbridge(gc, o));
    const [x, y] = Iso.P(g.u, g.v, 0);
    blit(c, sp, x, y);
  }

  // ---------- vehicles ----------
  function vehicleSprite(type, hdg, variant, load) {
    const k = hq(hdg, VEHICLE_HEADINGS), h = k * TAU / VEHICLE_HEADINGS, ld = load ? 1 : 0;
    return square('veh:' + type + ':' + k + ':' + (variant & 7) + ':' + ld + (lit ? ':n' : ''), VehicleArt.size(type).r,
      (g) => VehicleArt.draw(g, type, h, { night: lit, variant, load: ld }));
  }
  function drawVehicle(c, type, u, v, hdg, variant, load) {
    const [x, y] = Iso.P(u, v, 0);
    blit(c, vehicleSprite(type, hdg, variant, load), x, y);
  }

  // ---------- people ----------
  function personSprite(kind, variant, frame, flip) {
    const B = PeopleArt.BOX, w = B.l + B.r + 1, h = B.t + B.b + 1;
    return get('p:' + kind + ':' + variant + ':' + frame + (flip ? ':f' : '') + (lit ? ':n' : ''), w, h, flip ? B.r + 0.5 : B.l + 0.5, B.t + 0.5, (g) => {
      if (flip) g.scale(-1, 1);
      PeopleArt.person(g, kind, variant, frame, { night: lit });
    });
  }
  function drawPerson(c, kind, variant, frame, u, v, flip) {
    const [x, y] = Iso.P(u, v, 0);
    blit(c, personSprite(kind, variant % 8, frame & 3, flip), x, y);
  }
  // points to stand n people in a polygon of map points (a zone's quad), in rows from its first edge
  function fillQuad(q, n, seed) {
    if (!q || q.length < 4 || n <= 0) return [];
    const [p0, p1, , p3] = q;
    const la = Math.hypot(p1.u - p0.u, p1.v - p0.v), lb = Math.hypot(p3.u - p0.u, p3.v - p0.v);
    const step = 1 / Math.sqrt(CROWD_DENSITY);
    const cols = Math.max(1, Math.floor(la / step)), rows = Math.max(1, Math.floor(lb / step));
    n = Math.min(n, cols * rows);
    const out = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), cI = i % cols;
      const a = (cI + 0.5 + (hash2(i, seed, 3) - 0.5) * 0.5) / cols, b = (r + 0.5 + (hash2(i, seed, 5) - 0.5) * 0.4) / rows;
      out.push({ u: p0.u + (p1.u - p0.u) * a + (p3.u - p0.u) * b, v: p0.v + (p1.v - p0.v) * a + (p3.v - p0.v) * b, k: i });
    }
    return out;
  }
  const quadArea = (q) => (q ? Math.hypot(q[1].u - q[0].u, q[1].v - q[0].v) * Math.hypot(q[3].u - q[0].u, q[3].v - q[0].v) : 0);
  // a crowd of n in zone q of terminal b (plot coordinates) → figures to draw
  function crowdIn(b, q, n, seed) {
    if (!q || n <= 0) return [];
    const cap = Math.min(CROWD_DRAW_MAX * (Iso.low ? LOW_TRAFFIC_SHARE : 1), Math.max(3, quadArea(q) * CROWD_DENSITY));
    const m = Math.min(Math.round(n), Math.round(cap));
    return fillQuad(q, m, seed).map((p) => ({ u: b.x + p.u, v: b.y + p.v, k: p.k }));
  }
  // the zones of a terminal as drawn now (the same options as its roofless drawing): cached by the drawing's key
  const zoneCache = new Map();
  function zonesOf(b) {
    if (!has('TerminalArt') || !TerminalArt.zones) return null;
    const o = Airport.interiorOpts(b, false);
    const key = b.id + ':' + Airport.interiorKey(b, o);
    let z = zoneCache.get(key);
    if (!z) {
      try { z = TerminalArt.zones(o); } catch (e) { z = null; }
      if (zoneCache.size > 60) zoneCache.clear();
      zoneCache.set(key, z);
    }
    return z;
  }
  // every figure of terminal b now: { u, v, kind, variant, frame, flip }; inside only in the roofless mode
  function terminalPeople(b, roofless) {
    if (!game.day || !Construction.working(b) || !has('PeopleArt')) return [];
    const z = zonesOf(b);
    if (!z) return [];
    const cr = Terminal.crowd(b), kinds = KINDS[b.kind] || KINDS.dom, out = [];
    const put = (list, salt, frameOf) => {
      for (const p of list) {
        const h = hash2(p.k, b.id, salt);
        out.push({ u: p.u, v: p.v, kind: kinds[Math.floor(h * kinds.length)], variant: Math.floor(hash2(p.k, b.id, salt + 1) * 8), frame: frameOf ? frameOf(p) : 1, flip: h > 0.5 });
      }
    };
    // the kerb: people getting out of cars and going in, arrivals coming out
    const kerbN = Math.min(KERB_DRAW_MAX * (Iso.low ? LOW_TRAFFIC_SHARE : 1), Math.round((cr.checkin + cr.claim) * 0.12 + (cr.security ? 2 : 0)));
    put(crowdIn(b, z.kerb, kerbN, 11), 11, (p) => Math.floor(animT * 5 + p.k) & 3);
    if (!roofless) return out;
    put(crowdIn(b, z.checkinQueue, cr.checkin, 21), 21);
    put(crowdIn(b, z.securityQueue, cr.security, 31), 31);
    put(crowdIn(b, z.passportQueue, cr.passport, 41), 41);
    put(crowdIn(b, z.claim, cr.claim, 51), 51);
    // at the open counters, lanes and booths: the one being served
    if (cr.checkin && z.counters) put(z.counters.filter((s) => s.open).map((s, k) => ({ u: b.x + s.u, v: b.y + s.v, k: 200 + k })), 61);
    if (cr.security && z.lanes) put(z.lanes.filter((s) => s.open).map((s, k) => ({ u: b.x + s.u, v: b.y + s.v, k: 300 + k })), 71);
    // airside: the waiting passengers at the gates, the rest in the hall
    if (cr.airside && z.gates && z.gates.length) {
      const per = Math.max(1, Math.ceil(Math.min(cr.airside, CROWD_DRAW_MAX * 2) / z.gates.length));
      let left = Math.min(cr.airside, CROWD_DRAW_MAX * 2);
      z.gates.forEach((g, gi) => {
        const n = Math.min(per, left);
        left -= n;
        const list = [];
        for (let i = 0; i < n; i++) {
          const a = hash2(i, gi, 81) * TAU, r = 0.05 + 0.16 * Math.sqrt(hash2(i, gi, 83));
          list.push({ u: b.x + g.u + Math.cos(a) * r, v: b.y + g.v + Math.sin(a) * r * 0.7, k: gi * 100 + i });
        }
        put(list, 91);
      });
    }
    return out;
  }

  // ---------- cars on the access roads ----------
  let roads = { v: -1, list: [] };
  // for each working terminal: the road from the map's edge along the highway to its landside → { b, pts: [[u, v]…], len }
  function roadPaths(version) {
    if (roads.v === version) return roads.list;
    const out = [];
    const isRoad = (i) => game.layer[i] === L_ROAD || game.layer[i] === L_HIGHWAY;
    // the road through a tunnel: from the tile outside one end to the tile outside the other, under the ground between its ends
    const jumps = new Map();
    for (const b of game.buildings) {
      if (b.type !== 'tunnel' || b.build) continue;
      const [a, c] = tunnelEnds(b);
      if (!inMap(a.ox, a.oy) || !inMap(c.ox, c.oy)) continue;
      const ia = idx(a.ox, a.oy), ic = idx(c.ox, c.oy);
      if (!jumps.has(ia)) jumps.set(ia, []);
      if (!jumps.has(ic)) jumps.set(ic, []);
      jumps.get(ia).push({ to: ic, near: a, far: c });
      jumps.get(ic).push({ to: ia, near: c, far: a });
    }
    for (const T of game.buildings) {
      if (T.type !== 'terminal') continue;
      const start = sideTiles(T, (T.dir + 2) % 4).map(([x, y]) => idx(x, y)).filter(isRoad);
      if (!start.length) continue;
      // breadth-first to a highway tile on the map's edge
      const prev = new Int32Array(game.W * game.H).fill(-2), via = new Map();     // via: a tile reached through a tunnel → that jump
      const q = [];
      for (const i of start) { prev[i] = -1; q.push(i); }
      let end = -1;
      for (let h = 0; h < q.length && end < 0; h++) {
        const i = q[h], x = i % game.W, y = (i - x) / game.W;
        if (game.layer[i] === L_HIGHWAY && (x === 0 || y === 0 || x === game.W - 1 || y === game.H - 1)) { end = i; break; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (!inMap(nx, ny)) continue;
          const j = idx(nx, ny);
          if (prev[j] !== -2 || !isRoad(j)) continue;
          prev[j] = i; q.push(j);
        }
        for (const J of jumps.get(i) || []) {
          if (prev[J.to] !== -2 || !isRoad(J.to)) continue;
          prev[J.to] = i; via.set(J.to, J); q.push(J.to);
        }
      }
      if (end < 0) continue;
      // [u, v, z, under]: `under` marks the points inside a tunnel — a car between two of them is under the ground, not drawn
      const pts = [];
      for (let i = end; i >= 0; i = prev[i]) {
        pts.push([i % game.W + 0.5, Math.floor(i / game.W) + 0.5, game.terrain[i] === T_WATER && game.layer[i] === L_HIGHWAY ? 5 : 0, 0]);
        const J = via.get(i);
        // walked back from the highway: this tile came out of the tunnel's far end, the previous one went in at its near end
        if (J) pts.push([J.far.x + 0.5, J.far.y + 0.5, 0, 1], [J.near.x + 0.5, J.near.y + 0.5, 0, 1]);
      }
      // off the map's edge a little, and into the kerb
      const a = pts[0], b2 = pts[1] || a;
      pts.unshift([a[0] + (a[0] - b2[0]) * 2, a[1] + (a[1] - b2[1]) * 2, 0]);
      let len = 0;
      for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      out.push({ b: T, pts, len });
    }
    roads = { v: version, list: out };
    return out;
  }
  // the point s tiles along a path (and its heading), shifted `side` tiles to the right of the way
  function along(path, s, side) {
    const p = path.pts;
    for (let k = 1; k < p.length; k++) {
      const du = p[k][0] - p[k - 1][0], dv = p[k][1] - p[k - 1][1], l = Math.hypot(du, dv);
      if (s <= l || k === p.length - 1) {
        const f = l ? clamp(s / l, 0, 1) : 0, h = Math.atan2(dv, du);
        return { u: p[k - 1][0] + du * f - Math.sin(h) * side, v: p[k - 1][1] + dv * f + Math.cos(h) * side, z: p[k - 1][2], hdg: h, under: !!(p[k - 1][3] && p[k][3]) };
      }
      s -= l;
    }
    return null;
  }

  // ---------- the frame ----------
  // ground things into the back-to-front list: add(u0, v0, u1, v1, draw)
  function objects(add, o) {
    if (!game) return;
    const t = Month.now(), zoom = Iso.cam.zoom;
    const R = 0.06;
    const pt = (u, v, draw) => add(u - R, v - R, u + R, v + R, draw);
    // the piers of the large terminals
    for (const g of piers()) {
      if (!onScreenAt((g.u0 + g.u1) / 2, (g.v0 + g.v1) / 2, 0, 60)) continue;
      add(g.sort.u0, g.sort.v0, g.sort.u1, g.sort.v1, () => drawPier(o.c, g));
    }
    // the jet bridges (folded at night)
    for (const g of bridges()) {
      if (!onScreenAt(g.u, g.v, 0, 40)) continue;
      pt(g.su, g.sv, () => drawBridge(o.c, g, t));
    }
    if (!game.day || game.phase !== 'day') { carsOnly(add, o); return; }
    // the aircraft on the ground
    if (has('AircraftArt')) {
      for (const f of flights()) {
        if (inAir(f)) continue;
        const p = f.pos;
        if (o.dragging === f.id) continue;
        if (!onScreenAt(p.u, p.v, 0, AircraftArt.size(f.type).r)) continue;
        pt(p.u, p.v, () => drawPlane(o.c, f, p.u, p.v, p.hdg));
      }
    }
    if (zoom < VEHICLES_MIN_ZOOM) { carsOnly(add, o); return; }
    // the apron vehicles
    if (has('VehicleArt')) {
      for (const veh of Vehicles.list()) {
        const p = veh.pos;
        if (!p || !onScreenAt(p.u, p.v, 0, 12)) continue;
        pt(p.u, p.v, () => drawVehicle(o.c, veh.type, p.u, p.v, p.hdg, veh.variant || 0, veh.load));
      }
    }
    carsOnly(add, o);
    if (zoom < PEOPLE_MIN_ZOOM || !has('PeopleArt')) return;
    // the crew of the service buildings with their roof off
    if (o.roofless) for (const b of game.buildings) {
      if (b.type === 'terminal' || b.build || !Airport.hasInterior(b) || !onScreenAt(b.x + b.w / 2, b.y + b.h / 2, 0, (b.w + b.h) * 40)) continue;
      const crew = crewOf(b);
      if (crew.length) o.inside.set(b.id, crew);
    }
    // the people at the terminals
    for (const b of Terminal.list()) {
      if (!onScreenAt(b.x + b.w / 2, b.y + b.h / 2, 0, (b.w + b.h) * 40)) continue;
      const people = terminalPeople(b, o.roofless);
      if (!people.length) continue;
      if (o.roofless) {
        // inside: drawn with the terminal (render/map.js asks for them through `inside`)
        o.inside.set(b.id, people);
      } else for (const p of people) pt(p.u, p.v, () => drawPerson(o.c, p.kind, p.variant, p.frame, p.u, p.v, p.flip));
    }
    // ground crew beside each aircraft on its stand; passengers walking to and from walk-out stands
    for (const f of flights()) {
      if (f.st !== 'turn' || !f.stand || o.dragging === f.id) continue;
      const st = Stands.get(f.stand);
      if (!st || !onScreenAt(st.u, st.v, 0, 60)) continue;
      const h = st.hdg, fwd = [Math.cos(h), Math.sin(h)], right = [-Math.sin(h), Math.cos(h)];
      const half = AIRCRAFT[f.type].length / 2 / TILE_M;
      for (const [a, s, k] of [[half * 0.9, 0.14, 0], [-half * 0.5, -0.2, 1]]) {
        const u = st.u + fwd[0] * a + right[0] * s, v = st.v + fwd[1] * a + right[1] * s;
        pt(u, v, () => drawPerson(o.c, 'worker', hashString(f.id) + k, 1, u, v, k === 1));
      }
      walkers(f, st, t, pt, o);
    }
  }
  // passengers on foot between the door and the terminal (a contact stand with no jet bridge)
  function walkers(f, st, t, pt, o) {
    if (!st.contact || st.bridge || !f.tr || f.cargo || f.biz) return;
    const off = t < f.tr.off, on = f.tr.board !== null && f.tr.ready === null && t < (f.tr.boardEnd || 0);
    if (!off && !on) return;
    const T = run.byId.get(st.term);
    if (!T) return;
    const door = doorAt(st, f.type), gp = gatePoint(st), [sx, sy] = SIDE_STEP[T.dir];
    let gu = st.u, gv = st.v;
    if (gp && gp.pier) { gu = gp.u; gv = gp.v; }
    else if (sx) gu = sx > 0 ? T.x + T.w - 0.15 : T.x + 0.15; else gv = sy > 0 ? T.y + T.h - 0.15 : T.y + 0.15;
    const n = Math.round(WALKERS_MAX * (Iso.low ? LOW_TRAFFIC_SHARE : 1)), kinds = KINDS[T.kind] || KINDS.dom;
    const seed = hashString(f.id);
    for (let i = 0; i < n; i++) {
      let s = (animT * BOARD_STREAM_SPEED + i / n + hash2(i, seed, 7) * 0.05) % 1;
      if (on) s = 1 - s;        // boarding: from the terminal to the door
      const from = [door.u, door.v], to = [gu, gv];
      const u = from[0] + (to[0] - from[0]) * s + (hash2(i, seed, 9) - 0.5) * 0.06, v = from[1] + (to[1] - from[1]) * s + (hash2(i, seed, 10) - 0.5) * 0.06;
      // facing the way they walk on the screen
      const goingRight = ((to[0] - from[0]) - (to[1] - from[1])) * (on ? -1 : 1) > 0;
      const kind = kinds[Math.floor(hash2(i, seed, 11) * kinds.length)];
      pt(u, v, () => drawPerson(o.c, kind, Math.floor(hash2(i, seed, 12) * 8), Math.floor(animT * 6 + i) & 3, u, v, !goingRight));
    }
  }
  function carsOnly(add, o) {
    if (!has('VehicleArt') || Iso.cam.zoom < VEHICLES_MIN_ZOOM || !game) return;
    const day = game.phase === 'day' && game.day;
    for (const path of roadPaths(o.version)) {
      const b = path.b;
      let n = 2;
      if (day && Construction.working(b)) { const cr = Terminal.crowd(b); n = clamp(Math.round((cr.checkin + cr.claim + cr.security) / 6) + 2, 2, CARS_MAX); }
      if (!day) n = 1;
      n = Math.max(1, Math.round(n * (Iso.low ? LOW_TRAFFIC_SHARE : 1)));
      const seed = b.id * 7;
      for (let i = 0; i < n * 2; i++) {
        const inbound = i % 2 === 0, k = i >> 1;
        let s = (animT * CAR_SPEED * (0.85 + hash2(k, seed, 1) * 0.3) + (k + hash2(k, seed, 2) * 0.6) * path.len / n) % path.len;
        // the last tiles: slow into the kerb
        if (!inbound) s = path.len - s;
        const p = along(path, s, 0.13);
        if (!p) continue;
        const hdg = inbound ? p.hdg : p.hdg + Math.PI;
        const pos = inbound ? p : along(path, s, -0.13);
        if (pos.under || !onScreenAt(pos.u, pos.v, pos.z, 10)) continue;      // (in a tunnel: under the ground)
        const type = hash2(k, seed, inbound ? 3 : 4) < 0.18 ? 'taxi' : 'car', variant = Math.floor(hash2(k, seed, inbound ? 5 : 6) * 8);
        const u = pos.u, v = pos.v, z = pos.z;
        add(u - 0.05, v - 0.05, u + 0.05, v + 0.05, () => {
          const [x, y] = Iso.P(u, v, z);
          blit(o.c, vehicleSprite(type, hdg, variant, 0), x, y);
        });
      }
    }
  }
  // the shadows of the aircraft in the air (before the objects: on the ground under everything)
  function airShadows(c) {
    if (!has('AircraftArt')) return;
    for (const f of flights()) {
      if (!inAir(f)) continue;
      const p = f.pos;
      if (!onScreenAt(p.u, p.v, 0, AircraftArt.size(f.type).r)) continue;
      const [gx, gy] = Iso.P(p.u, p.v, 0);
      blit(c, shadowSprite(f.type, p.hdg), gx, gy, clamp(1 - p.z / 300, 0.2, 0.9));
    }
  }
  // the aircraft in the air, on top of everything
  function air(c) {
    if (!has('AircraftArt')) return;
    for (const f of flights()) {
      if (!inAir(f)) continue;
      const p = f.pos;
      if (!onScreenAt(p.u, p.v, p.z, AircraftArt.size(f.type).r)) continue;
      planeOnly(c, f, p.u, p.v, p.z, p.hdg);
    }
  }
  // the people inside a roofless terminal, drawn right after it
  function drawInside(c, people) {
    people.sort((a, b) => a.u + a.v - b.u - b.v);
    for (const p of people) drawPerson(c, p.kind, p.variant, p.frame, p.u, p.v, p.flip);
  }

  // ---------- the crew of a service building in the roofless view (round 5 · group 4) ----------
  // The people that move inside a fire station, a baggage hall, a cargo terminal, a snow depot, the fuel farm, a power station, the tower's
  // operations hall: the building's staff (Airport.insideOf .crew) walking along the lines of StructureArt.zones (a quarter of them at a time,
  // at most 6), only while the airport works. The ones who sit at a desk or a screen are in the building's drawing.
  function crewOf(b) {
    if (!has('PeopleArt') || typeof StructureArt === 'undefined' || !StructureArt.zones || !game.day) return [];
    const ins = Airport.insideOf(b);
    if (!ins.on || !ins.crew) return [];
    const z = StructureArt.zones(b.type, { dir: b.dir || 0 });
    if (!z || !z.walks.length) return [];
    const n = Math.min(CREW_DRAW_MAX * (Iso.low ? LOW_TRAFFIC_SHARE : 1), Math.ceil(ins.crew / 4)), out = [];
    for (let i = 0; i < n; i++) {
      const w = z.walks[i % z.walks.length], seed = b.id * 7 + i;
      const ph = (animT * CREW_SPEED / Math.max(0.3, Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1])) + hash2(i, b.id, 3)) % 2, s = ph < 1 ? ph : 2 - ph;
      const u = b.x + w[0][0] + (w[1][0] - w[0][0]) * s, v = b.y + w[0][1] + (w[1][1] - w[0][1]) * s;
      out.push({ u, v, kind: 'worker', variant: Math.floor(hash2(i, b.id, 5) * 8), frame: Math.floor(animT * 5 + i) & 3, flip: (ph >= 1) !== (w[1][0] < w[0][0]) });
    }
    return out;
  }

  // ---------- picking and the drag ----------
  // the aircraft under the screen point (x, y) → f or null
  function pick(x, y) {
    let best = null, bd = Infinity;
    const r = Math.max(STAND_PICK_RADIUS, 0.3 * TILE_HW * 2 * Iso.cam.zoom);
    for (const f of flights()) {
      const p = f.pos, [sx, sy] = Iso.mapToScreen(p.u, p.v, p.z + 6);
      const d = Math.hypot(sx - x, sy - y);
      if (d < r && d < bd) { bd = d; best = f; }
    }
    return best;
  }
  // a flight's aircraft drawn at a map point (the plane being dragged to a stand)
  function ghost(c, f, u, v, hdg, alpha) {
    if (!has('AircraftArt')) return;
    drawPlane(c, f, u, v, hdg, alpha);
  }

  // every frame: the animation clock (real seconds, stopped while time is)
  function tick(dt, running) {
    if (running) animT += dt;
    lit = MapView.darkness() >= NIGHT_LIT_AT;
  }

  // a stand whose jet bridge is drawn here (a working stand); others keep render/airport.js's plain one
  function hasBridge(id) { return bridges().some((g) => g.st.id === id); }

  return { objects, airShadows, air, drawInside, pick, ghost, tick, clear, flights, livery, planeSprite, hasBridge, frontSpan,
    get time() { return animT; }, get lit() { return lit; } };
})();
