'use strict';

// Hill Courier — a small 2D rigid body engine: bodies made of circles and convex polygons, soft contacts with friction,
// joints, solved in small substeps (the "soft step" way: solve with a soft push-out, move, relax without it), so stacks in
// a shaking bed stay calm. No game rules. The contacts are found by sim/collide.js, the road is a Terrain from there.
// Used by sim/vehicle.js, sim/cargo.js, sim/hazards.js. Deterministic: bodies and contacts are always visited in one order.

// collision groups: a pair collides when each one's cat is in the other's mask
const CAT = { road: 1, car: 2, wheel: 4, cargo: 8, plank: 16, thing: 32, lost: 64 };

class Body {
  constructor(o) {
    this.id = 0;
    this.x = o.x || 0; this.y = o.y || 0; this.a = o.a || 0;
    this.px = this.x; this.py = this.y; this.pa = this.a;       // at the start of the step, for smooth drawing
    this.vx = o.vx || 0; this.vy = o.vy || 0; this.w = o.w || 0;
    this.c = Math.cos(this.a); this.s = Math.sin(this.a);
    this.m = o.m || 0; this.I = o.I || 0;
    this.im = o.fixed ? 0 : 1 / this.m; this.ii = o.fixed || o.noTurn ? 0 : 1 / this.I;
    this.fixed = !!o.fixed;
    this.shapes = []; this.reach = 0;
    this.cat = o.cat || CAT.thing; this.mask = o.mask === undefined ? 0xffff : o.mask;
    this.frozen = false; this.gone = false;
    this.fx = 0; this.fy = 0; this.tq = 0;                      // cleared after every step
    this.linDamp = o.linDamp || 0; this.angDamp = o.angDamp || 0;
    this.dx = 0; this.dy = 0; this.da = 0;                      // moved during this step
    this.x0 = 0; this.y0 = 0; this.x1 = 0; this.y1 = 0;         // box around it
    // fields of the game, declared here so that all bodies look the same to the engine
    this.kind = o.kind || null; this.mat = o.mat || null; this.r = 0; this.data = null;
    this.load = 0; this.slip = 0; this.contact = null; this.clog = 0; this.susp = 0; this.sink = 0;
    this.nx = 0; this.ny = 1; this.gripF = 1; this.i = 0; this.round = false; this.slick = false;
    this.hp = 1; this.lost = false; this.shape = null; this.aboard = true; this.shock = 0; this.peak = 0; this.ground = 0;
    this.area = 0; this.len = 0; this.share = 0; this.drag = null; this.road = false; this.force = 0; this.deep = 9; this.on = null; this.volume = 0; this.gearK = 1;
  }
  // mu: friction, e: restitution
  circle(x, y, r, mu, e) {
    this.shapes.push({ type: 0, x, y, r, mu, e: e || 0, wx: 0, wy: 0, x0: 0, y0: 0, x1: 0, y1: 0, n: 0, v: null, nn: null, wv: null, wn: null, tag: null });
    this.reach = Math.max(this.reach, Math.hypot(x, y) + r);
    return this.shapes[this.shapes.length - 1];
  }
  poly(pts, mu, e) {
    const n = pts.length, v = new Float64Array(n * 2), nn = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) { v[i * 2] = pts[i][0]; v[i * 2 + 1] = pts[i][1]; this.reach = Math.max(this.reach, Math.hypot(pts[i][0], pts[i][1])); }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ex = v[j * 2] - v[i * 2], ey = v[j * 2 + 1] - v[i * 2 + 1], l = Math.hypot(ex, ey);
      nn[i * 2] = ey / l; nn[i * 2 + 1] = -ex / l;
    }
    this.shapes.push({ type: 1, x: 0, y: 0, r: 0, mu, e: e || 0, wx: 0, wy: 0, x0: 0, y0: 0, x1: 0, y1: 0, n, v, nn, wv: new Float64Array(n * 2), wn: new Float64Array(n * 2), tag: null });
    return this.shapes[this.shapes.length - 1];
  }
  // world places of the shapes and the box around them
  update() {
    const c = this.c = Math.cos(this.a), s = this.s = Math.sin(this.a), x = this.x, y = this.y;
    let X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity;
    for (let k = 0; k < this.shapes.length; k++) {
      const h = this.shapes[k];
      if (h.type === 0) {
        h.wx = x + c * h.x - s * h.y; h.wy = y + s * h.x + c * h.y;
        h.x0 = h.wx - h.r; h.x1 = h.wx + h.r; h.y0 = h.wy - h.r; h.y1 = h.wy + h.r;
      } else {
        const v = h.v, q = h.wv, nn = h.nn, wn = h.wn;
        let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
        for (let i = 0; i < v.length; i += 2) {
          const px = x + c * v[i] - s * v[i + 1], py = y + s * v[i] + c * v[i + 1];
          q[i] = px; q[i + 1] = py;
          wn[i] = c * nn[i] - s * nn[i + 1]; wn[i + 1] = s * nn[i] + c * nn[i + 1];
          if (px < ax) ax = px; if (px > bx) bx = px; if (py < ay) ay = py; if (py > by) by = py;
        }
        h.x0 = ax; h.x1 = bx; h.y0 = ay; h.y1 = by;
      }
      if (h.x0 < X0) X0 = h.x0; if (h.x1 > X1) X1 = h.x1; if (h.y0 < Y0) Y0 = h.y0; if (h.y1 > Y1) Y1 = h.y1;
    }
    this.x0 = X0; this.y0 = Y0; this.x1 = X1; this.y1 = Y1;
  }
  // velocity change at a world point (outside the solver: jumps, pushes)
  impulse(ix, iy, px, py) {
    this.vx += ix * this.im; this.vy += iy * this.im;
    this.w += ((px - this.x) * iy - (py - this.y) * ix) * this.ii;
  }
  pull(fx, fy, px, py) { this.fx += fx; this.fy += fy; this.tq += (px - this.x) * fy - (py - this.y) * fx; }
}

// soft constraint numbers for a frequency, a damping ratio and the substep
function softness(hz, zeta, h) {
  const om = 2 * Math.PI * hz, a1 = 2 * zeta + h * om, a2 = h * om * a1, a3 = 1 / (1 + a2);
  return { bias: om / a1, mass: a2 * a3, imp: a3 };
}

// ---- joints: each has prepare(h), warm(), solve(h, useBias) ----

// a wheel on its spring: slides along the chassis' up axis; spring with a preload, soft end stops, motor
class WheelJoint {
  constructor(car, wheel, ax, ay, o) {
    this.a = car; this.b = wheel; this.ax = ax; this.ay = ay;     // anchor relative to the car's centre, chassis axes
    this.k = o.k; this.d = o.d; this.preload = o.preload; this.up = o.up; this.down = o.down;
    this.motorTarget = 0; this.motorMax = 0;                      // rad/s relative to the car (forward is negative), N·m
    this.pPerp = 0; this.pSpring = 0; this.pUp = 0; this.pDown = 0; this.pMotor = 0; this.motorSum = 0;
    this.pos = 0; this.soft = null; this.stop = null;
  }
  prepare(w) { this.soft = w.softJoint; this.stop = w.softStop; this.motorSum = 0; }
  geo() {
    const A = this.a, B = this.b;
    this.rx = A.c * this.ax - A.s * this.ay; this.ry = A.s * this.ax + A.c * this.ay;
    this.ex = B.x - A.x - this.rx; this.ey = B.y - A.y - this.ry;
    this.ux = -A.s; this.uy = A.c; this.tx = A.c; this.ty = A.s;                      // axes: along the spring, across it
    const qx = this.ex + this.rx, qy = this.ey + this.ry;
    this.sPerp = qx * this.ty - qy * this.tx; this.sAx = qx * this.uy - qy * this.ux;  // arms on the car
    const mm = A.im + B.im;
    this.mPerp = 1 / (mm + A.ii * this.sPerp * this.sPerp); this.mAx = 1 / (mm + A.ii * this.sAx * this.sAx);
    this.pos = this.ex * this.ux + this.ey * this.uy;
  }
  warm() {
    this.geo();
    const A = this.a, B = this.b, ax = this.pSpring - this.pUp + this.pDown;
    const px = this.pPerp * this.tx + ax * this.ux, py = this.pPerp * this.ty + ax * this.uy;
    A.vx -= px * A.im; A.vy -= py * A.im; A.w -= (this.pPerp * this.sPerp + ax * this.sAx + this.pMotor) * A.ii;
    B.vx += px * B.im; B.vy += py * B.im; B.w += this.pMotor * B.ii;
  }
  axis(p) {
    const A = this.a, B = this.b;
    A.vx -= p * this.ux * A.im; A.vy -= p * this.uy * A.im; A.w -= p * this.sAx * A.ii;
    B.vx += p * this.ux * B.im; B.vy += p * this.uy * B.im;
  }
  speed() { const A = this.a, B = this.b; return (B.vx - A.vx) * this.ux + (B.vy - A.vy) * this.uy - this.sAx * A.w; }
  solve(h, useBias) {
    if (!useBias) this.geo();
    const A = this.a, B = this.b;
    // motor
    let mm = A.ii + B.ii, lim = this.motorMax * h;
    if (lim > 0 || this.pMotor !== 0) {
      const old = this.pMotor, want = old - (B.w - A.w - this.motorTarget) / mm;
      this.pMotor = want > lim ? lim : want < -lim ? -lim : want;
      const p = this.pMotor - old; A.w -= p * A.ii; B.w += p * B.ii;
    }
    // spring (implicit, so any stiffness is calm)
    let g = 1 / (h * (this.d + h * this.k)), mass = 1 / (1 / this.mAx + g);
    let p = -mass * (this.speed() + (this.pos * this.k + this.preload) * h * g + g * this.pSpring);
    this.pSpring += p; this.axis(p);
    // end stops
    const st = this.stop;
    let C = this.up - this.pos, b = 0, ms = 1, is = 0;
    if (C > 0) b = C / h; else if (useBias) { b = Math.max(st.bias * C, -4); ms = st.mass; is = st.imp; }
    let n = Math.max(0, this.pUp - this.mAx * ms * (-this.speed() + b) - is * this.pUp);
    p = n - this.pUp; this.pUp = n; this.axis(-p);      // pushes the wheel down, against the axis
    C = this.pos + this.down; b = 0; ms = 1; is = 0;
    if (C > 0) b = C / h; else if (useBias) { b = Math.max(st.bias * C, -4); ms = st.mass; is = st.imp; }
    n = Math.max(0, this.pDown - this.mAx * ms * (this.speed() + b) - is * this.pDown);
    p = n - this.pDown; this.pDown = n; this.axis(p);
    // across the spring: rigid
    const v = (B.vx - A.vx) * this.tx + (B.vy - A.vy) * this.ty - this.sPerp * A.w;
    b = 0; ms = 1; is = 0;
    if (useBias) { b = this.soft.bias * (this.ex * this.tx + this.ey * this.ty); ms = this.soft.mass; is = this.soft.imp; }
    p = -this.mPerp * ms * (v + b) - is * this.pPerp;
    this.pPerp += p;
    A.vx -= p * this.tx * A.im; A.vy -= p * this.ty * A.im; A.w -= p * this.sPerp * A.ii;
    B.vx += p * this.tx * B.im; B.vy += p * this.ty * B.im;
  }
}

// two bodies pinned together at a point (a may be null: pinned to the world)
class PinJoint {
  constructor(a, b, ax, ay, bx, by, damp) {
    this.a = a; this.b = b; this.ax = ax; this.ay = ay; this.bx = bx; this.by = by; this.damp = damp || 0;
    this.px = 0; this.py = 0; this.broken = false; this.soft = null;
  }
  prepare(w) { this.soft = w.softJoint; }
  geo() {
    const A = this.a, B = this.b;
    if (A) { this.rax = A.c * this.ax - A.s * this.ay; this.ray = A.s * this.ax + A.c * this.ay; } else { this.rax = 0; this.ray = 0; }
    this.rbx = B.c * this.bx - B.s * this.by; this.rby = B.s * this.bx + B.c * this.by;
    this.cx = B.x + this.rbx - (A ? A.x + this.rax : this.ax); this.cy = B.y + this.rby - (A ? A.y + this.ray : this.ay);
    const im = (A ? A.im : 0) + B.im, ia = A ? A.ii : 0, ib = B.ii;
    const k11 = im + ia * this.ray * this.ray + ib * this.rby * this.rby, k22 = im + ia * this.rax * this.rax + ib * this.rbx * this.rbx;
    const k12 = -ia * this.rax * this.ray - ib * this.rbx * this.rby, det = 1 / (k11 * k22 - k12 * k12);
    this.i11 = k22 * det; this.i22 = k11 * det; this.i12 = -k12 * det;
  }
  apply(px, py) {
    const A = this.a, B = this.b;
    if (A) { A.vx -= px * A.im; A.vy -= py * A.im; A.w -= (this.rax * py - this.ray * px) * A.ii; }
    B.vx += px * B.im; B.vy += py * B.im; B.w += (this.rbx * py - this.rby * px) * B.ii;
  }
  warm() { if (this.broken) return; this.geo(); this.apply(this.px, this.py); }
  solve(h, useBias) {
    if (this.broken) return;
    const A = this.a, B = this.b;
    if (this.damp) {                                    // friction in the hinge, so a bridge calms down
      const ia = A ? A.ii : 0, rel = B.w - (A ? A.w : 0), p = -rel * Math.min(1, this.damp * h) / (ia + B.ii);
      if (A) A.w -= p * ia; B.w += p * B.ii;
    }
    let vx = B.vx - B.w * this.rby, vy = B.vy + B.w * this.rbx;
    if (A) { vx -= A.vx - A.w * this.ray; vy -= A.vy + A.w * this.rax; }
    let ms = 1, is = 0;
    if (useBias) { vx += this.soft.bias * this.cx; vy += this.soft.bias * this.cy; ms = this.soft.mass; is = this.soft.imp; }
    const px = -ms * (this.i11 * vx + this.i12 * vy) - is * this.px, py = -ms * (this.i12 * vx + this.i22 * vy) - is * this.py;
    this.px += px; this.py += py; this.apply(px, py);
  }
}

// one belt over two wheels: the same speed at both rims
class BeltJoint {
  constructor(a, b) { this.a = a; this.b = b; this.p = 0; this.m = 1 / (a.r * a.r * a.ii + b.r * b.r * b.ii); }
  prepare() {}
  add(p) { this.a.w += p * this.a.r * this.a.ii; this.b.w -= p * this.b.r * this.b.ii; }
  warm() { this.add(this.p); }
  solve() { const p = -(this.a.w * this.a.r - this.b.w * this.b.r) * this.m; this.p += p; this.add(p); }
}

// ground that holds a wheel back: a force against its movement along the road, never more than max (N)
class DragJoint {
  constructor(b) { this.b = b; this.tx = 1; this.ty = 0; this.max = 0; this.p = 0; }
  prepare() { if (this.max <= 0) this.p = 0; }
  add(p) { this.b.vx += p * this.tx * this.b.im; this.b.vy += p * this.ty * this.b.im; }
  warm() { this.add(this.p); }
  solve(h) {
    if (this.max <= 0) return;
    const B = this.b, lim = this.max * h, old = this.p, want = old - (B.vx * this.tx + B.vy * this.ty) * B.m;
    this.p = want > lim ? lim : want < -lim ? -lim : want; this.add(this.p - old);
  }
}

// a rope from a body to a fixed point: pulls when it is longer than len, with a limited force
class RopeJoint {
  constructor(b, bx, by, x, y, len, force) { this.b = b; this.bx = bx; this.by = by; this.x = x; this.y = y; this.len = len; this.force = force; this.p = 0; this.dist = len; }
  prepare() {}
  geo() {
    const B = this.b;
    this.rx = B.c * this.bx - B.s * this.by; this.ry = B.s * this.bx + B.c * this.by;
    let dx = this.x - B.x - this.rx, dy = this.y - B.y - this.ry; const l = Math.hypot(dx, dy) || 1;
    this.dist = l; this.nx = dx / l; this.ny = dy / l;
    this.s = this.rx * this.ny - this.ry * this.nx; this.mass = 1 / (B.im + B.ii * this.s * this.s);
  }
  add(p) { const B = this.b; B.vx += p * this.nx * B.im; B.vy += p * this.ny * B.im; B.w += p * this.s * B.ii; }
  warm() { this.geo(); this.add(this.p); }
  solve(h) {
    const B = this.b, C = this.dist - this.len;
    const v = B.vx * this.nx + B.vy * this.ny + B.w * this.s;
    const want = C > 0 ? Math.min(3, C * 12) : C / h, old = this.p;
    this.p = Utils.clamp(old + (want - v) * this.mass, 0, this.force * h); this.add(this.p - old);
  }
}

// ---- the world ----

class Contact {
  constructor() {
    this.a = null; this.b = null; this.key = 0;          // a: null for the road; the normal points from a to b
    this.nx = 0; this.ny = 0; this.x = 0; this.y = 0; this.sep = 0;
    this.rax = 0; this.ray = 0; this.rbx = 0; this.rby = 0;
    this.sna = 0; this.snb = 0; this.sta = 0; this.stb = 0;
    this.mn = 0; this.mt = 0; this.pn = 0; this.pt = 0; this.mu = 0; this.e = 0; this.vn0 = 0;
    this.sum = 0; this.sumT = 0;                         // impulse of the whole step: sum / dt is the force
    this.mat = null; this.seg = -1; this.ra = false; this.rb = false; this.sa = null; this.sb = null;
  }
}

class World {
  constructor(terrain) {
    this.terrain = terrain; this.bodies = []; this.joints = []; this.live = [];
    this.contacts = []; this.count = 0; this.pool = [[], []]; this.flip = 0;
    this.last = []; this.lastCount = 0; this.lastAt = 0; this.nextId = 1;
    const h = PHYS.dt / PHYS.substeps;
    this.h = h;
    this.softC = softness(PHYS.contactHz, PHYS.contactZeta, h);
    this.softJoint = softness(PHYS.jointHz, PHYS.jointZeta, h);
    this.softStop = softness(DRIVE.stopHz, DRIVE.stopZeta, h);
    this.gx = 0; this.gy = -PHYS.g;
  }
  add(body) { body.id = this.nextId++; this.bodies.push(body); body.update(); return body; }
  remove(body) { const i = this.bodies.indexOf(body); if (i >= 0) this.bodies.splice(i, 1); body.gone = true; }
  joint(j) { this.joints.push(j); return j; }
  unjoint(j) { const i = this.joints.indexOf(j); if (i >= 0) this.joints.splice(i, 1); }

  // sim/collide.js calls this for every touching (or nearly touching) point; returns the contact to fill, or null
  contact(a, b, key, nx, ny, x, y, sep, sa, sb) {
    // a contact ahead of time only as far as the bodies can move in this step
    let vn = b.vx * nx + b.vy * ny + ((x - b.x) * ny - (y - b.y) * nx) * b.w;
    if (a) vn -= a.vx * nx + a.vy * ny + ((x - a.x) * ny - (y - a.y) * nx) * a.w;
    if (sep > PHYS.margin && sep > -vn * PHYS.dt * 1.3 + 0.01) return null;
    const pool = this.pool[this.flip];
    let c = pool[this.count];
    if (!c) pool.push(c = new Contact());
    this.count++;
    const o = this.before(a, b, key);
    c.a = a; c.b = b; c.key = key; c.nx = nx; c.ny = ny; c.x = x; c.y = y; c.sa = sa; c.sb = sb;
    c.pn = 0; c.pt = 0;
    if (o !== null && o.nx * nx + o.ny * ny > 0.8) { c.pn = o.pn; c.pt = o.pt; }
    c.sum = 0; c.sumT = 0; c.mat = null; c.seg = -1; c.vn0 = vn;
    c.ra = a ? a.round : false; c.rb = b.round;
    c.rax = a ? x - a.x : 0; c.ray = a ? y - a.y : 0; c.rbx = x - b.x; c.rby = y - b.y;
    c.sna = c.rax * ny - c.ray * nx; c.snb = c.rbx * ny - c.rby * nx;
    const tx = -ny, ty = nx;
    c.sta = c.rax * ty - c.ray * tx; c.stb = c.rbx * ty - c.rby * tx;
    const im = (a ? a.im : 0) + b.im, ia = a ? a.ii : 0;
    c.mn = 1 / (im + ia * c.sna * c.sna + b.ii * c.snb * c.snb);
    c.mt = 1 / (im + ia * c.sta * c.sta + b.ii * c.stb * c.stb);
    c.sep = sep;
    c.mu = Math.sqrt((sa ? sa.mu : 1) * (sb ? sb.mu : 1)); c.e = Math.max(sa ? sa.e : 0, sb ? sb.e : 0);
    return c;
  }

  // the same contact in the last step, or null. Contacts are found in nearly the same order every step, so the search starts
  // behind the last hit (a Map with these keys made a third of the whole time garbage)
  before(a, b, key) {
    const l = this.last, n = this.lastCount;
    for (let k = 0, i = this.lastAt; k < n; k++, i++) {
      if (i >= n) i = 0;
      const o = l[i];
      if (o.key === key && o.b === b && o.a === a) { this.lastAt = i + 1; return o; }
    }
    return null;
  }

  // onContacts: called with the contacts found, before they are solved (grip and sinking are set there)
  step(onContacts) {
    const live = this.live; live.length = 0;
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (b.frozen) continue;
      b.px = b.x; b.py = b.y; b.pa = b.a; b.dx = b.dy = b.da = 0;
      b.update(); live.push(b);
    }
    // the contacts of the last step give this one its start values
    this.last = this.pool[this.flip]; this.lastCount = this.count; this.lastAt = 0;
    this.flip = 1 - this.flip; this.count = 0;
    Collide.all(this, live);
    const cs = this.contacts = this.pool[this.flip];
    if (onContacts) onContacts(this);

    const joints = this.joints, h = this.h, n = this.count;
    let jn = 0;
    const js = this.liveJoints || (this.liveJoints = []);
    js.length = 0;
    for (let i = 0; i < joints.length; i++) { const j = joints[i]; if (!j.b.frozen && !(j.a && j.a.frozen)) { js.push(j); j.prepare(this); jn++; } }

    for (let k = 0; k < PHYS.substeps; k++) {
      for (let i = 0; i < live.length; i++) {
        const b = live[i];
        if (b.im === 0) continue;
        b.vx += (this.gx + b.fx * b.im) * h; b.vy += (this.gy + b.fy * b.im) * h; b.w += b.tq * b.ii * h;
        if (b.linDamp) { const d = 1 / (1 + h * b.linDamp); b.vx *= d; b.vy *= d; }
        if (b.angDamp) b.w *= 1 / (1 + h * b.angDamp);
      }
      for (let i = 0; i < jn; i++) js[i].warm();
      this.warm(cs, n);
      for (let i = 0; i < jn; i++) js[i].solve(h, true);
      this.solve(cs, n, h, true);
      for (let i = 0; i < live.length; i++) {
        const b = live[i];
        if (b.im === 0) continue;
        const v2 = b.vx * b.vx + b.vy * b.vy;
        if (v2 > PHYS.maxV * PHYS.maxV) { const f = PHYS.maxV / Math.sqrt(v2); b.vx *= f; b.vy *= f; }
        if (!b.round) b.w = Utils.clamp(b.w, -PHYS.maxW, PHYS.maxW);
        const mx = b.vx * h, my = b.vy * h, ma = b.w * h;
        b.x += mx; b.y += my; b.a += ma; b.dx += mx; b.dy += my; b.da += ma;
        b.c = Math.cos(b.a); b.s = Math.sin(b.a);
      }
      for (let i = 0; i < jn; i++) js[i].solve(h, false);
      this.solve(cs, n, h, false);
      for (let i = 0; i < n; i++) { cs[i].sum += cs[i].pn; cs[i].sumT += cs[i].pt; }
    }
    // bounces
    for (let i = 0; i < n; i++) {
      const c = cs[i];
      if (c.e === 0 || c.vn0 > -PHYS.restitutionFrom || c.sum === 0) continue;
      const vn = this.normalSpeed(c), p = Math.max(c.pn - c.mn * (vn + c.e * c.vn0), 0) - c.pn;
      c.pn += p; this.push(c, p * c.nx, p * c.ny);
    }
    for (let i = 0; i < live.length; i++) { const b = live[i]; b.fx = 0; b.fy = 0; b.tq = 0; }
  }
  normalSpeed(c) {
    const a = c.a, b = c.b;
    let v = b.vx * c.nx + b.vy * c.ny + c.snb * b.w;
    if (a) v -= a.vx * c.nx + a.vy * c.ny + c.sna * a.w;
    return v;
  }
  push(c, px, py) {
    const a = c.a, b = c.b;
    b.vx += px * b.im; b.vy += py * b.im; b.w += (c.rbx * py - c.rby * px) * b.ii;
    if (a) { a.vx -= px * a.im; a.vy -= py * a.im; a.w -= (c.rax * py - c.ray * px) * a.ii; }
  }
  warm(cs, n) {
    for (let i = 0; i < n; i++) { const c = cs[i]; this.push(c, c.pn * c.nx - c.pt * c.ny, c.pn * c.ny + c.pt * c.nx); }
  }
  solve(cs, n, h, useBias) {
    const S = this.softC;
    for (let i = 0; i < n; i++) {
      const c = cs[i], a = c.a, b = c.b, nx = c.nx, ny = c.ny;
      // friction along (-ny, nx)
      let vt = -b.vx * ny + b.vy * nx + c.stb * b.w;
      if (a) vt -= -a.vx * ny + a.vy * nx + c.sta * a.w;
      const lim = c.mu * c.pn;
      let pt = c.pt - c.mt * vt; pt = pt > lim ? lim : pt < -lim ? -lim : pt;
      let d = pt - c.pt; c.pt = pt;
      b.vx -= d * ny * b.im; b.vy += d * nx * b.im; b.w += d * c.stb * b.ii;
      if (a) { a.vx += d * ny * a.im; a.vy -= d * nx * a.im; a.w -= d * c.sta * a.ii; }
      // the normal: the gap now, from what the bodies have moved in this step
      let gx = b.dx, gy = b.dy;
      if (!c.rb) { gx -= b.da * c.rby; gy += b.da * c.rbx; }
      if (a) { gx -= a.dx; gy -= a.dy; if (!c.ra) { gx += a.da * c.ray; gy -= a.da * c.rax; } }
      const s = c.sep + gx * nx + gy * ny;
      let bias = 0, ms = 1, is = 0;
      if (s > 0) bias = s / h;
      else if (useBias) { bias = Math.max(S.bias * Math.min(0, s + PHYS.slop), -PHYS.maxPush); ms = S.mass; is = S.imp; }
      let vn = b.vx * nx + b.vy * ny + c.snb * b.w;
      if (a) vn -= a.vx * nx + a.vy * ny + c.sna * a.w;
      let pn = c.pn - c.mn * ms * (vn + bias) - is * c.pn; if (pn < 0) pn = 0;
      d = pn - c.pn; c.pn = pn;
      b.vx += d * nx * b.im; b.vy += d * ny * b.im; b.w += d * c.snb * b.ii;
      if (a) { a.vx -= d * nx * a.im; a.vy -= d * ny * a.im; a.w -= d * c.sna * a.ii; }
    }
  }
}
