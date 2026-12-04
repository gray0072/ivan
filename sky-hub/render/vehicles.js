'use strict';

// Sky Hub — render/vehicles.js: the ground vehicles and the jet bridge (spec/contracts.md § 6), each built of a few
// simple solids so it reads at a glance even a few px long: wheels, a chassis, a cab with its windscreen, and the one
// part that says what the vehicle does — the fuel truck's round tank, the tug's low wide body, the baggage cart's
// bags, the catering box on its lift, the stairs, the belt loader's sloping belt, the plough's wide blade, the
// sweeper's brush, the de-icer's boom and basket, the crash tender's water cannon, the bus's band of windows, the
// follow-me car's chequered roof sign. Every solid is a convex prism in the vehicle's own frame (a along the heading,
// b to its right, z up, metres), its walls lit like the buildings of render/art.js (the wall facing +v lit, the one
// facing +u in shade, the tops lightest) and those facing away from the viewer left out. At night: tinted like
// everything else, the headlights with a pool of light ahead, red tail lights, the amber beacons of the airside
// vehicles and the jet bridge's lit glass.
//
// Copied from arlanda-rising/render/vehicles.js (its solids and most vehicles) and rebuilt for Sky Hub's projection
// (a tile = 50 m, 64 × 32 px; heights at VEHICLE_Z_PER_M = AIRCRAFT_Z_PER_M = 1 px a metre, see the CONTRACT note in
// render/aircraft.js). Drawn to scale: a fuel truck is about 8 px long at zoom 1, readable from zoom 2. Pure drawing:
// the same picture for the same arguments. Loaded after render/art.js. Owner: session 2 · art track.
//
//   VehicleArt.draw(c, type, hdg, o)   o = { night, variant (0..7: colours), load (0..1 or true: bags on a cart, on a
//                                      loader's belt; a de-icer's boom raised) }; origin = the vehicle's centre on the
//                                      ground; types: VehicleArt.TYPES
//   VehicleArt.size(type) → { r }      half the bounding size in px at zoom 1, the night's lights included
//   VehicleArt.dims(type) → { length, halfWidth, height }  metres (a tighter box than size() for one heading)
//   VehicleArt.LENGTH[type]            metres nose to tail (to space a baggage train: tug, then carts behind it)
//   VehicleArt.offset(hdg, a, b) → [x, y]  the canvas offset of a point a metres ahead and b to the right (zoom 1):
//                                      a cart i behind a tug at −(LENGTH.bagTug / 2 + 0.6 + (i + 0.5) · (LENGTH.bagCart + 0.6))
//   VehicleArt.jetbridge(c, o)         o = { length (tiles, fully extended), hdg, extended 0..1, night, z (the floor's
//                                      height, m: default 4; AircraftArt.door(type).z fits it to the door) }: from its
//                                      rotunda at the origin; at extended 0 it is 55 % of its length
//   VehicleArt.bridgeSize(o) → { r }   half the bounding size for those options
//   VehicleArt.bridgeReach(o) → metres from the rotunda's centre to the cab's front at those options
// `hdg` radians in map space, 0 = +u, π/2 = +v.

const VEHICLE_Z_PER_M = 1.0;

const VehicleArt = (() => {
  const ZK = VEHICLE_Z_PER_M, KX = 0.64, KY = 0.32, VZ = KX / ZK;
  const GLASS = '#2f3d4a', TYRE = '#1d1f21', HUB = '#9aa0a6', CHASSIS = '#2e3134', ORANGE = '#f07a1a', YELLOW = '#f2c230';
  const BEACON = '#ffb000';

  // ---------- the frame ----------
  function frame(hdg) {
    const ch = Math.cos(hdg), sh = Math.sin(hdg);
    return { ch, sh, near: ch - sh > 0 ? 1 : -1, front: ch + sh > 0 };
  }
  // a point of the frame in world metres [U, V, Z], and on the canvas
  const at = (o, a, b, z) => [a * o.ch - b * o.sh, a * o.sh + b * o.ch, z];
  const scr = (p) => [(p[0] - p[1]) * KX, (p[0] + p[1]) * KY - p[2] * ZK];
  const S = (o, a, b, z) => scr(at(o, a, b, z));
  const depthAt = (o, a, b) => { const p = at(o, a, b || 0, 0); return p[0] + p[1]; };
  function poly(c, pts, col) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fillStyle = Art.tint(col);
    c.fill();
  }

  // a convex solid: its vertices in the frame, its faces as rings of indices; only the faces towards the viewer,
  // each lit by where it faces
  function solid(c, o, verts, faces, col) {
    const w = verts.map((v) => at(o, v[0], v[1], v[2]));
    const m = [0, 0, 0];
    for (const p of w) { m[0] += p[0] / w.length; m[1] += p[1] / w.length; m[2] += p[2] / w.length; }
    for (const f of faces) {
      let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < f.length; i++) {
        const p = w[f[i]], q = w[f[(i + 1) % f.length]];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
        cx += p[0] / f.length; cy += p[1] / f.length; cz += p[2] / f.length;
      }
      const out = (cx - m[0]) * nx + (cy - m[1]) * ny + (cz - m[2]) * nz, k = (out < 0 ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1);
      nx *= k; ny *= k; nz *= k;
      if (nx + ny + VZ * nz <= 1e-6) continue;
      const lit = 0.18 * nz - (0.11 * (nx - ny) + 0.11) * (1 - Math.abs(nz));
      poly(c, f.map((i) => scr(w[i])), Art.shade(col, lit));
    }
  }
  // a convex section [u, v] swept from s0 to s1: along the heading ('a': u across, v up) or across it ('b': u along)
  function prism(c, o, axis, s0, s1, sec, col) {
    const n = sec.length, verts = [], faces = [[], []];
    for (const s of [s0, s1]) for (const [u, v] of sec) verts.push(axis === 'a' ? [s, u, v] : [u, s, v]);
    for (let i = 0; i < n; i++) { faces[0].push(i); faces[1].push(n + i); const j = (i + 1) % n; faces.push([i, j, n + j, n + i]); }
    solid(c, o, verts, faces, col);
  }
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const circle = (u, v, r, n) => Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * Math.PI * 2) * r, v + Math.sin(i / n * Math.PI * 2) * r]);
  function box(c, o, a0, a1, b0, b1, z0, z1, col) { prism(c, o, 'a', a0, a1, rect(b0, b1, z0, z1), col); }
  function tank(c, o, a0, a1, z, r, col) { prism(c, o, 'a', a0, a1, circle(0, z, r, 14), col); }

  // flat panels just outside the walls of a box a0..a1, ±hw (windows, stripes): 'f' the front, 'r' the rear, 's' both
  // sides; the front and rear ones inset by `inset`
  function panels(c, o, a0, a1, hw, z0, z1, col, which, inset) {
    const e = 0.04, i = inset === undefined ? 0.15 : inset, walls = [];
    const fu = o.ch, fv = o.sh, ru = -o.sh, rv = o.ch;
    if (which.indexOf('f') >= 0) walls.push([a1 + e, -hw + i, a1 + e, hw - i, fu, fv]);
    if (which.indexOf('r') >= 0) walls.push([a0 - e, -hw + i, a0 - e, hw - i, -fu, -fv]);
    if (which.indexOf('s') >= 0) walls.push([a0, hw + e, a1, hw + e, ru, rv], [a0, -hw - e, a1, -hw - e, -ru, -rv]);
    for (const [pa, pb, qa, qb, nu, nv] of walls) {
      if (nu + nv <= 0) continue;
      const lit = -(0.11 * (nu - nv) + 0.11);
      poly(c, [S(o, pa, pb, z0), S(o, qa, qb, z0), S(o, qa, qb, z1), S(o, pa, pb, z1)], col.charCodeAt(0) === 33 ? col : Art.shade(col, lit));
    }
  }
  // a cab: a box with its windscreen and the side windows by it
  function cab(c, o, a0, a1, hw, z0, z1, col, night) {
    box(c, o, a0, a1, -hw, hw, z0, z1, col);
    const g0 = z0 + (z1 - z0) * 0.5, g1 = z1 - 0.18;
    panels(c, o, a0, a1, hw, g0, g1, night ? '!#d9c48a' : GLASS, 'f');
    panels(c, o, Math.max(a0 + 0.15, a1 - 1.1), a1 - 0.1, hw, g0, g1, night ? '!#b8a676' : GLASS, 's');
  }
  // the wheels of one side (the side towards the viewer when `near`), r their radius, on axles at a
  function wheels(c, o, axles, hw, r, near) {
    const s = near ? o.near : -o.near;
    for (const a of axles) {
      prism(c, o, 'b', s * (hw - 0.35), s * (hw + 0.02), circle(a, r, r, 10), TYRE);
      if (near && r > 0.3) prism(c, o, 'b', s * (hw + 0.02), s * (hw + 0.05), circle(a, r, r * 0.42, 6), HUB);
    }
  }
  // a vehicle: the far wheels, its base, the near wheels, then its parts [a, draw] from the farthest to the nearest
  function vehicle(c, o, hw, axles, r, base, parts) {
    wheels(c, o, axles, hw, r, false);
    base();
    wheels(c, o, axles, hw, r, true);
    parts.map((p) => [depthAt(o, p[0]), p[1]]).sort((x, y) => x[0] - y[0]).forEach((p) => p[1]());
  }
  const chassis = (c, o, a0, a1, hw, z) => () => box(c, o, a0, a1, -hw + 0.25, hw - 0.25, z - 0.45, z, CHASSIS);
  // a small amber beacon box on the roof (it glows at night: lights())
  function lamp(c, o, a, z) { box(c, o, a - 0.22, a + 0.22, -0.22, 0.22, z, z + 0.3, BEACON); }

  // ---------- the vehicles: (c, o, v) with v = { night, variant, load } ----------
  const V = {};
  // the fuel truck: a red cab and a silver tank (the variants in other oil companies' colours)
  const FUEL = [['#c83a2e', '#d6dadd'], ['#2c6e3f', '#d6dadd'], ['#1f4f9a', '#e9e9e4'], ['#e9e9e4', '#c9ced2']];
  V.fuelTruck = (c, o, v) => {
    const z = 0.9, [cc, tc] = FUEL[v.variant % FUEL.length];
    vehicle(c, o, 1.25, [2.9, -1.5, -2.8], 0.5, chassis(c, o, -4.6, 4.6, 1.25, z), [
      [3.5, () => { cab(c, o, 2.5, 4.7, 1.25, z, 2.9, cc, v.night); lamp(c, o, 3.5, 2.9); }],
      [-1.0, () => { tank(c, o, -4.6, 2.2, z + 1.0, 1.0, tc); box(c, o, -4.8, -4.6, -0.5, 0.5, z, z + 0.7, '#555b60'); }]
    ]);
  };
  // the baggage tractor: small, orange, a roof over the seat
  V.bagTug = (c, o, v) => {
    const col = ['#f07a1a', '#e0b020', '#3a7bd5', '#f07a1a'][v.variant % 4];
    vehicle(c, o, 0.75, [0.75, -0.75], 0.33, () => box(c, o, -1.35, 1.35, -0.75, 0.75, 0.3, 1.0, col), [
      [0.8, () => box(c, o, 0.3, 1.35, -0.7, 0.7, 1.0, 1.25, Art.shade(col, -0.1))],
      [-0.6, () => {
        for (const b of [-0.6, 0.6]) box(c, o, -1.2, -1.1, b - 0.05, b + 0.05, 1.0, 1.95, CHASSIS);
        box(c, o, -1.3, 0.1, -0.72, 0.72, 1.95, 2.05, col);
      }]
    ]);
  };
  // a baggage cart (a dolly): a low deck with rails, and the bags on it by `load`
  const BAGS = ['#2c3e66', '#7a2e2e', '#3e5a3e', '#6a5a3a', '#444a50', '#8a4a8a', '#c9a23a'];
  V.bagCart = (c, o, v) => {
    const load = v.load === true ? 1 : +v.load || 0, k = v.variant || 0;
    vehicle(c, o, 0.78, [0.95, -0.95], 0.22, () => box(c, o, -1.5, 1.5, -0.78, 0.78, 0.3, 0.5, '#5a6066'), [
      [0, () => {
        const bags = [];
        // up to nine bags in two layers, placed as the load grows
        const spots = [[-0.95, -0.4, 0], [-0.95, 0.35, 0], [-0.1, -0.4, 0], [-0.1, 0.35, 0], [0.75, -0.4, 0], [0.75, 0.35, 0], [-0.55, 0, 1], [0.3, -0.05, 1], [1.0, 0.1, 1]];
        const n = Math.round(load * spots.length);
        for (let i = 0; i < n; i++) bags.push(spots[i]);
        bags.sort((p, q) => depthAt(o, p[0], p[1]) - depthAt(o, q[0], q[1]) || p[2] - q[2]);
        for (const [a, b, l] of bags) {
          const z0 = 0.5 + l * 0.55, hb = 0.32 + ((a * 7 + b * 3 + k) & 1) * 0.06;
          box(c, o, a - 0.36, a + 0.36, b - hb, b + hb, z0, z0 + 0.55, BAGS[(Math.round(a * 5 + b * 3 + l * 2) + k + 70) % BAGS.length]);
        }
        // the rails at the ends
        box(c, o, -1.5, -1.42, -0.78, 0.78, 0.5, 1.2, '#7d8389');
        box(c, o, 1.42, 1.5, -0.78, 0.78, 0.5, 1.2, '#7d8389');
      }],
      [1.9, () => box(c, o, 1.5, 2.2, -0.06, 0.06, 0.35, 0.45, CHASSIS)]
    ]);
  };
  // the pushback tug: low, wide and heavy, a small cab at one end and the tow bar's hitch
  V.pushTug = (c, o, v) => {
    const col = ['#e0b020', '#2f6fb5', '#e0b020', '#e9e9e4'][v.variant % 4];
    vehicle(c, o, 1.4, [1.9, -1.9], 0.5, () => box(c, o, -3.2, 3.2, -1.4, 1.4, 0.3, 1.25, col), [
      [-2.1, () => cab(c, o, -3.0, -1.3, 1.2, 1.25, 2.3, col, v.night)],
      [3.6, () => box(c, o, 3.2, 3.9, -0.3, 0.3, 0.45, 0.8, CHASSIS)],
      [0.9, () => box(c, o, 0, 2.6, -1.2, 1.2, 1.25, 1.4, Art.shade(col, -0.12))]
    ]);
  };
  // the stair truck: its stairs rising from the back to a platform over the cab, with steps and rails
  V.stairs = (c, o, v) => {
    const z = 0.8, top = 3.2, St = ['#d7d2c4', '#e8e8e8', '#cfd6dd', '#d7d2c4'][v.variant % 4], lo = [-3.0, z + 0.25], hi = [1.2, top];
    vehicle(c, o, 1.1, [1.9, -1.9], 0.4, chassis(c, o, -3.2, 3.2, 1.1, z), [
      [2.4, () => { cab(c, o, 1.6, 3.2, 1.1, z, 1.9, '#ececec', v.night); box(c, o, 1.2, 3.3, -0.85, 0.85, top - 0.2, top, St); }],
      [-0.8, () => prism(c, o, 'b', -0.8, 0.8, [[-3.2, z], [1.2, z], hi, lo], St)]
    ]);
    // the steps, where the slope faces the viewer
    const da = hi[0] - lo[0], dz = hi[1] - lo[1], l = Math.hypot(da, dz), sn = dz / l, cs = da / l;
    if (-(o.ch + o.sh) * sn + VZ * cs > 0) {
      for (let i = 1; i < 9; i++) {
        const a = lo[0] + da * i / 9, h = lo[1] + dz * i / 9 + 0.02;
        Art.line(c, [S(o, a, -0.75, h), S(o, a, 0.75, h)], 0.12, Art.shade(St, -0.35));
      }
    }
    for (const b of [-0.8, 0.8]) Art.line(c, [[-3.0, z + 1.15], [1.2, top + 0.9], [3.3, top + 0.9]].map(([a, h]) => S(o, a, b, h)), 0.14, '#4a4f55');
  };
  // the catering truck: a white box with a coloured stripe, raised on its scissor lift behind the cab
  V.catering = (c, o, v) => {
    const z = 0.8, stripe = ['#2c5aa0', '#c8102e', '#2c8a4a', '#6a3d9a'][v.variant % 4], lift = v.load ? 2.2 : 0;
    vehicle(c, o, 1.2, [2.4, -2.4], 0.45, chassis(c, o, -3.8, 3.8, 1.2, z), [
      [3.0, () => cab(c, o, 2.3, 3.9, 1.2, z, 2.5, '#ececec', v.night)],
      [-0.9, () => {
        if (lift) for (const s of [-1, 1]) Art.line(c, [S(o, -3.2, s * 0.6, z + 0.6), S(o, 1.4, s * 0.6, z + 0.6 + lift), S(o, 1.4, s * 0.6, z + 0.6), S(o, -3.2, s * 0.6, z + 0.6 + lift)], 0.15, '#555b60');
        box(c, o, -3.4, 1.9, -0.7, 0.7, z, z + 0.6, '#555b60');
        box(c, o, -3.8, 2.1, -1.25, 1.25, z + 0.6 + lift, z + 3.2 + lift, '#eceae4');
        panels(c, o, -3.8, 2.1, 1.25, z + 2.3 + lift, z + 2.7 + lift, stripe, 'frs', 0);
      }]
    ]);
  };
  // the apron bus (it takes passengers to a remote stand): long, low, glass all round, doors on both sides
  const BUS = ['#e9ecef', '#2f6fb5', '#f2c230', '#e9ecef', '#c8102e', '#2c8a4a', '#e9ecef', '#5a6a7a'];
  V.paxBus = (c, o, v) => {
    const hw = 1.5, col = BUS[v.variant % BUS.length];
    vehicle(c, o, hw, [4.6, -4.6], 0.45, () => box(c, o, -7, 7, -hw, hw, 0.3, 3.0, col), [
      [0, () => {
        panels(c, o, -7, 7, hw, 1.0, 2.6, v.night ? '!#f1dc9c' : GLASS, 'frs', 0.12);
        for (const a of [-3.5, 0.2, 3.9]) panels(c, o, a - 0.7, a + 0.7, hw, 0.35, 2.6, v.night ? '!#e4cf8f' : '#3b4956', 's');
      }]
    ]);
  };
  // the coach (to the city): taller, a band of windows, a stripe in its company's colour
  const COACH = [['#ececec', '#2c5aa0'], ['#ececec', '#c8102e'], ['#1f4f9a', '#f2c230'], ['#2c8a4a', '#ececec'], ['#ececec', '#f07a1a'], ['#c8102e', '#ececec'], ['#ececec', '#6a3d9a'], ['#3a3f45', '#d9d9d9']];
  V.coach = (c, o, v) => {
    const hw = 1.27, [body, stripe] = COACH[v.variant % COACH.length];
    vehicle(c, o, hw, [4.2, -3.6], 0.5, () => box(c, o, -6.2, 6.2, -hw, hw, 0.35, 3.6, body), [
      [0, () => { panels(c, o, -6.2, 6.2, hw, 2.0, 3.2, v.night ? '!#f1dc9c' : GLASS, 'frs', 0.12); panels(c, o, -6.2, 6.2, hw, 1.0, 1.4, stripe, 'frs', 0); }]
    ]);
  };
  // a car: a low body and a glass cabin; the taxi with its roof sign
  const CARS = ['#c9ced3', '#2c3e66', '#e9e9e4', '#7a2e2e', '#1f1f22', '#3e6a4a', '#c8a23a', '#5a7fa6'];
  function car(c, o, col, night, sign) {
    vehicle(c, o, 0.88, [1.35, -1.35], 0.32, () => box(c, o, -2.25, 2.25, -0.88, 0.88, 0.25, 0.85, col), [
      [-0.2, () => {
        box(c, o, -1.4, 0.9, -0.8, 0.8, 0.85, 1.4, col);
        panels(c, o, -1.4, 0.9, 0.8, 0.95, 1.33, night ? '!#8a8f78' : GLASS, 'frs', 0.12);
        if (sign) box(c, o, -0.5, 0.0, -0.4, 0.4, 1.4, 1.65, sign);
      }]
    ]);
  }
  V.car = (c, o, v) => car(c, o, CARS[v.variant % CARS.length], v.night);
  const TAXI = [['#f2c230', '#1f1f22'], ['#e9e9e4', '#f2c230'], ['#1f1f22', '#f2c230'], ['#2c3e66', '#ffffff']];
  V.taxi = (c, o, v) => { const [b, s] = TAXI[v.variant % TAXI.length]; car(c, o, b, v.night, v.night ? '!#fff3b0' : s); };
  // the follow-me car: yellow, a chequered board on the roof
  V.followMe = (c, o, v) => {
    car(c, o, YELLOW, v.night);
    const a0 = -0.8, a1 = 0.4, z0 = 1.45, z1 = 2.0;
    box(c, o, -0.3, -0.1, -0.06, 0.06, 1.4, z0, CHASSIS);
    box(c, o, a0, a1, -0.06, 0.06, z0, z1, v.night ? '!#fff6c0' : '#f8f8f0');
    // the chequer on the side we see
    const s = o.near * 0.08;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) {
      const p0 = a0 + (a1 - a0) * i / 6, p1 = a0 + (a1 - a0) * (i + 1) / 6, q0 = z0 + (z1 - z0) * j / 2, q1 = z0 + (z1 - z0) * (j + 1) / 2;
      poly(c, [S(o, p0, s, q0), S(o, p1, s, q0), S(o, p1, s, q1), S(o, p0, s, q1)], '#1f1f22');
    }
  };
  // the snow plough: an orange truck pushing a wide yellow blade set at an angle
  V.plough = (c, o, v) => {
    const z = 1.05, ob = Object.assign({}, frame(Math.atan2(o.sh, o.ch) - 0.5));
    const bp = at(o, 5.3, 0, 0), B = { ch: ob.ch, sh: ob.sh, near: ob.near };
    const bladeAt = (a, b, zz) => { const p = at(B, a, b, zz); return [p[0] + bp[0], p[1] + bp[1], p[2]]; };
    const blade = () => {
      const verts = [], faces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
      for (const a of [-0.15, 0.15]) for (const [b, zz] of [[-3, 0.1], [3, 0.1], [3, 1.6], [-3, 1.6]]) verts.push(bladeAt(a, b, zz));
      // the blade's own solid in world metres: through solid() with an identity frame
      solid(c, { ch: 1, sh: 0 }, verts, faces, YELLOW);
    };
    vehicle(c, o, 1.3, [2.4, -2.5], 0.6, chassis(c, o, -4.0, 4.0, 1.3, z), [
      [5.2, () => { box(c, o, 3.8, 5.1, -0.6, 0.6, 0.5, 1.0, CHASSIS); blade(); }],
      [2.6, () => { cab(c, o, 1.6, 3.8, 1.3, z, 3.2, ORANGE, v.night); lamp(c, o, 2.6, 3.2); }],
      [-1.4, () => box(c, o, -4.0, 1.4, -1.3, 1.3, z, 2.5, '#d9731b')]
    ]);
  };
  // the runway sweeper: a truck with a big round brush under its middle and a hopper behind
  V.sweeper = (c, o, v) => {
    const z = 1.0, col = ['#f07a1a', '#f2c230', '#e9e9e4', '#f07a1a'][v.variant % 4];
    vehicle(c, o, 1.25, [3.0, -3.0], 0.55, chassis(c, o, -4.3, 4.3, 1.25, z), [
      [3.4, () => { cab(c, o, 2.4, 4.4, 1.25, z, 3.0, col, v.night); lamp(c, o, 3.4, 3.0); }],
      [0.6, () => prism(c, o, 'b', -1.7, 1.7, circle(0.6, 0.65, 0.65, 12), '#4b4f55')],
      [-2.2, () => { box(c, o, -4.3, 0.0, -1.25, 1.25, z, 2.8, Art.shade(col, -0.05)); panels(c, o, -4.3, 0, 1.25, 2.0, 2.3, '#f8f8f0', 's', 0); }]
    ]);
  };
  // the airport fire service's crash tender: big and red, three axles, a white stripe and a water cannon on the roof
  V.fireTruck = (c, o, v) => {
    const z = 1.05, R = ['#c8322a', '#d8e030', '#c8322a', '#c8322a'][v.variant % 4];
    vehicle(c, o, 1.5, [3.4, -1.5, -3.5], 0.65, chassis(c, o, -5.4, 5.4, 1.5, z), [
      [4.3, () => { cab(c, o, 3.2, 5.5, 1.5, z, 3.1, R, v.night); box(c, o, 3.8, 4.8, -1.0, 1.0, 3.1, 3.35, '#3a6fd8'); }],
      [-1.0, () => {
        box(c, o, -5.4, 3.1, -1.5, 1.5, z, 3.3, R);
        panels(c, o, -5.4, 3.1, 1.5, 1.8, 2.1, '#f2f2f2', 's');
        box(c, o, 1.3, 2.3, -0.4, 0.4, 3.3, 3.75, '#d0d0d0');
        tank(c, o, 2.3, 3.9, 3.6, 0.14, '#d0d0d0');
      }]
    ]);
  };
  // the de-icing truck: an orange cab, a white glycol tank and a boom with the basket (raised by `load`)
  V.deicer = (c, o, v) => {
    const z = 0.9, h = v.load ? 6.5 : 3.1;
    vehicle(c, o, 1.25, [2.8, -1.5, -2.8], 0.5, chassis(c, o, -4.2, 4.4, 1.25, z), [
      [3.4, () => { cab(c, o, 2.4, 4.4, 1.25, z, 2.9, ORANGE, v.night); lamp(c, o, 3.4, 2.9); }],
      [-1.2, () => {
        box(c, o, -4.2, 1.8, -1.25, 1.25, z, 2.6, '#e9e6de');
        box(c, o, -3.0, -2.4, -0.3, 0.3, 2.6, h, '#c9ccce');
        box(c, o, -3.5, -1.9, -0.8, 0.8, h, h + 1.1, ORANGE);
      }]
    ]);
  };
  // the belt loader: a low chassis, the driver's seat at its side, a belt rising to the hold's door
  V.loader = (c, o, v) => {
    const load = v.load === true ? 1 : +v.load || 0, col = ['#e9e9e4', '#e0b020', '#3a7bd5', '#f07a1a'][v.variant % 4];
    const lo = [-3.6, 0.9], hi = [3.9, 3.2];
    vehicle(c, o, 1.0, [2.2, -2.2], 0.35, () => box(c, o, -3.2, 3.2, -1.0, 1.0, 0.3, 0.8, col), [
      [-1.6, () => { box(c, o, -2.4, -0.8, -1.0, -0.2, 0.8, 1.3, col); box(c, o, -2.3, -1.9, -0.95, -0.25, 1.3, 2.1, CHASSIS); }],
      [0, () => {
        box(c, o, -0.6, 0.6, 0.1, 0.5, 0.8, 2.2, '#7d8389');
        prism(c, o, 'b', -0.1, 0.9, [lo, hi, [hi[0], hi[1] - 0.3], [lo[0], lo[1] - 0.3]], '#2a2d31');
        const n = Math.round(load * 4);
        for (let i = 0; i < n; i++) {
          const t = 0.2 + i * 0.2, a = lo[0] + (hi[0] - lo[0]) * t, zz = lo[1] + (hi[1] - lo[1]) * t;
          box(c, o, a - 0.3, a + 0.3, 0.1, 0.75, zz, zz + 0.45, BAGS[(i * 3 + v.variant) % BAGS.length]);
        }
      }]
    ]);
  };
  // the ground power unit: a small box on wheels with a cable reel
  V.gpu = (c, o, v) => {
    const col = ['#2c8a4a', '#e0b020', '#e9e9e4', '#2f6fb5'][v.variant % 4];
    vehicle(c, o, 0.8, [0.9, -0.9], 0.28, () => box(c, o, -1.5, 1.5, -0.8, 0.8, 0.3, 1.45, col), [
      [0, () => { panels(c, o, -1.5, 1.5, 0.8, 0.9, 1.1, '#2a2d31', 's', 0); prism(c, o, 'b', -0.3, 0.3, circle(1.0, 1.75, 0.28, 8), '#2a2d31'); }],
      [1.9, () => box(c, o, 1.5, 2.2, -0.06, 0.06, 0.35, 0.45, CHASSIS)]
    ]);
  };

  // the length (m), the half-width, the height and whether it carries a beacon and headlights
  const SPEC = {
    fuelTruck: [9.6, 1.3, 3.4, 1, 1], bagTug: [2.8, 0.8, 2.1, 1, 1], bagCart: [3.7, 0.8, 1.7, 0, 0], pushTug: [7.8, 1.45, 2.4, 1, 1],
    catering: [7.8, 1.3, 6.3, 1, 1], stairs: [6.6, 1.15, 4.2, 1, 1], paxBus: [14, 1.55, 3.0, 0, 1], coach: [12.4, 1.3, 3.6, 0, 1],
    car: [4.5, 0.9, 1.5, 0, 1], taxi: [4.5, 0.9, 1.7, 0, 1], plough: [11.5, 3.0, 3.6, 1, 1], sweeper: [8.8, 1.7, 3.3, 1, 1],
    fireTruck: [11, 1.55, 3.8, 1, 1], deicer: [8.8, 1.3, 7.7, 1, 1], followMe: [4.5, 0.9, 2.0, 1, 1], loader: [7.8, 1.0, 3.7, 1, 1],
    gpu: [3.7, 0.8, 2.1, 1, 0]
  };
  const TYPES = Object.keys(SPEC);
  const LENGTH = {};
  for (const t of TYPES) LENGTH[t] = SPEC[t][0];

  // the night: headlights with a pool of light ahead, red tail lights, the amber beacon
  function glowAt(c, p, r, col, a) {
    const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    g.addColorStop(0, Art.rgba(col, a)); g.addColorStop(0.35, Art.rgba(col, a * 0.4)); g.addColorStop(1, Art.rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill();
  }
  function dot(c, p, r, col) { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill(); }
  function pool(c, o, type) {
    const [L, , , , head] = SPEC[type], f = L / 2;
    if (head) {
      // the pool of light on the ground ahead, squashed like the ground
      const p = S(o, f + 3.2, 0, 0);
      c.save();
      c.translate(p[0], p[1]);
      c.transform((o.ch - o.sh) * KX, (o.ch + o.sh) * KY, -(o.sh + o.ch) * KX, (o.ch - o.sh) * KY, 0, 0);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 3.6);
      g.addColorStop(0, 'rgba(255,240,190,0.55)'); g.addColorStop(1, 'rgba(255,240,190,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 3.6, 2.4, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
  function lights(c, o, type) {
    const [L, hw, H, beacon, head] = SPEC[type], f = L / 2, hb = Math.min(hw, 1.25) * 0.7;
    if (head) {
      if (o.front) for (const b of [-hb, hb]) { const q = S(o, f, b, 0.8); glowAt(c, q, 1.3, '#fff4c8', 0.7); dot(c, q, 0.3, '#fffbe8'); }
      if (!o.front) for (const b of [-hb, hb]) { const q = S(o, -f, b, 0.9); glowAt(c, q, 1, '#ff3020', 0.6); dot(c, q, 0.25, '#ff4a3a'); }
    }
    if (beacon) { const q = S(o, type === 'pushTug' ? -2.1 : type === 'bagTug' ? -0.6 : type === 'followMe' ? -0.2 : f * 0.6, 0, H); glowAt(c, q, 2.2, BEACON, 0.75); dot(c, q, 0.35, '#ffd060'); }
  }

  function draw(c, type, hdg, o) {
    o = o || {};
    const fn = V[type];
    if (!fn) return;
    const F = frame(hdg || 0), v = { night: !!o.night, variant: (o.variant | 0) & 7, load: o.load };
    const was = Art.setNight(!!o.night);
    try {
      // a soft contact shadow under it
      const L = SPEC[type][0], hw = Math.min(SPEC[type][1], 1.5);
      c.save(); c.globalAlpha *= 0.2;
      poly(c, [S(F, -L / 2, -hw, 0), S(F, L / 2, -hw, 0), S(F, L / 2, hw, 0), S(F, -L / 2, hw, 0)], '#000000');
      c.restore();
      if (o.night) pool(c, F, type);
      fn(c, F, v);
      if (o.night) lights(c, F, type);
    } finally {
      Art.setNight(was);
    }
  }
  function size(type) {
    const sp = SPEC[type] || [10, 1.5, 4];
    const R = Math.hypot(sp[0] / 2 + 6.5, sp[1]);
    return { r: Math.ceil(Math.max(R * KX * Math.SQRT2, R * KY * Math.SQRT2 + sp[2] * ZK + 2.5)) + 1 };
  }
  // the vehicle's length, half-width and height (m), for a renderer's tighter boxes
  function dims(type) { const sp = SPEC[type]; return sp ? { length: sp[0], halfWidth: sp[1], height: sp[2] } : null; }
  function offset(hdg, a, b) { return S(frame(hdg), a, b || 0, 0); }

  // ---------- the jet bridge ----------
  const BR = { wall: '#d9dcdf', roof: '#c4c8cc', glass: '#5d7a90', cab: '#c9cdd1', bellows: '#3a3d42', column: '#9aa0a6' };
  function bridgeReach(o) {
    const Lmax = Math.max(0.6, o.length || 1) * 50, e = Math.max(0, Math.min(1, o.extended == null ? 1 : o.extended));
    return Lmax * (0.55 + 0.45 * e);
  }
  function jetbridge(c, o) {
    o = o || {};
    const F = frame(o.hdg || 0), reach = bridgeReach(o), Lmax = Math.max(0.6, o.length || 1) * 50;
    const zf = o.z == null ? 4 : o.z, night = !!o.night;
    const was = Art.setNight(night);
    try {
      const a0 = 2.2, cabL = 3.4, tEnd = reach - cabL, n = 3;
      const seg = ((Lmax - cabL - a0) / n) + 1.2;
      const parts = [];
      // the rotunda: a column and its drum, at the origin
      parts.push([0, () => {
        Art.cylinder(c, 0, 0, 0.9 / 50, 0, zf * ZK, BR.column);
        Art.cylinder(c, 0, 0, 2.3 / 50, (zf - 0.3) * ZK, (zf + 3.0) * ZK, BR.wall, BR.roof);
        if (night) { const p = scr([0, 0, zf + 1.5]); glowAt(c, p, 3, '#ffe3a0', 0.25); }
      }]);
      // the tunnels: from the rotunda out, each a little bigger, sliding over the one before
      for (let i = 0; i < n; i++) {
        const s0 = i === 0 ? a0 : Math.max(a0 + 0.6 * i, tEnd - seg * (n - i)), s1 = i === n - 1 ? tEnd : Math.min(s0 + seg, tEnd - 0.4 * (n - 1 - i));
        const hw = 1.2 + 0.1 * i, h0 = zf - 0.1 * i, h1 = zf + 2.6 + 0.12 * i;
        parts.push([depthAt(F, (s0 + s1) / 2), () => {
          box(c, F, s0, s1, -hw, hw, h0, h1, BR.wall);
          panels(c, F, s0 + 0.3, s1 - 0.3, hw, h0 + 0.9, h1 - 0.5, night ? '!#f4d98e' : BR.glass, 's', 0);
          box(c, F, s0, s1, -hw - 0.05, hw + 0.05, h1, h1 + 0.12, BR.roof);
        }]);
      }
      // the drive column with its wheels, under the last tunnel
      const dc = tEnd - 2.2;
      parts.push([depthAt(F, dc) - 30, () => {
        for (const b of [-0.9, 0.9]) box(c, F, dc - 0.2, dc + 0.2, b - 0.2, b + 0.2, 0.5, zf - 0.2, BR.column);
        box(c, F, dc - 0.9, dc + 0.9, -1.4, 1.4, 0.2, 0.7, '#5a6066');
        for (const b of [-1.25, 1.25]) prism(c, F, 'b', b - 0.25, b + 0.25, circle(dc, 0.45, 0.45, 8), TYRE);
      }]);
      // the cab, wider, with its bellows at the front
      parts.push([depthAt(F, reach - cabL / 2), () => {
        box(c, F, tEnd - 0.2, reach - 0.4, -1.7, 1.7, zf - 0.35, zf + 3.0, BR.cab);
        panels(c, F, tEnd + 0.3, reach - 0.8, 1.7, zf + 1.0, zf + 2.4, night ? '!#f4d98e' : BR.glass, 's', 0);
        box(c, F, reach - 0.4, reach, -1.5, 1.5, zf - 0.2, zf + 2.8, BR.bellows);
        if (night) { const p = S(F, reach - 1, 0, zf + 3.1); glowAt(c, p, 2.5, '#fff4c8', 0.6); dot(c, p, 0.35, '#fffbe8'); }
      }]);
      parts.sort((x, y) => x[0] - y[0]).forEach((p) => p[1]());
    } finally {
      Art.setNight(was);
    }
  }
  function bridgeSize(o) {
    const R = Math.max(0.6, (o && o.length) || 1) * 50 + 2.5, zf = (o && o.z != null) ? o.z : 4;
    return { r: Math.ceil(Math.max(R * KX * Math.SQRT2, R * KY * Math.SQRT2 + (zf + 3.5) * ZK + 3)) + 1 };
  }

  return { draw, size, dims, offset, jetbridge, bridgeSize, bridgeReach, TYPES, LENGTH, Z_PER_M: ZK };
})();
