'use strict';

// Vesper Drive — the city score: near misses, drifts, jumps, long clean speed, slipstream and dares (sim/dares.js) fill one chain with a multiplier.
// Used by sim/world.js: Flair.step 60 times a second, Flair.drop after a rewind or a reset. ui/flair.js shows it, the numbers are FLAIR in constants.js.
//   world.flair = { points: of the chain, n: tricks, mult, calm: s without a trick, last: kind, share: 0…1 what the last trick paid of its full pay, total: banked in this drive }
// Three calm seconds bank the chain, a hard knock loses it. The same trick in the same place pays half, a quarter … and then nothing.
// In free driving a banked chain pays a little nitro and credits out of a purse that fills with time (save.flair.purse, shares of the prize of the best
// race here): ten good minutes bring one race's prize, never more. In races it is only shown; in a drift race and a drag race it sleeps.
// Emits flair {kind, points, mult, share}, flairBank {points, credits, nitro, race}, flairLost {points}.

const Flair = {
  KINDS: ['miss', 'drift', 'jump', 'clean', 'draft', 'dare', 'meet'],

  create() {
    const n = FLAIR.again.keep;
    return { points: 0, n: 0, mult: 1, calm: 0, last: '', share: 1, total: 0, hit: 0, paid: 0, air: false, ax: 0, az: 0, clean: 0, draft: 0, soon: 0, soonT: 0, prize: 0, prizeAt: '', open: null,
      ids: new Int32Array(24), idAt: 0, key: new Int32Array(n), use: new Float32Array(n), when: new Float64Array(n), at: 0 };
  },
  // the part of the save: { purse: shares, best: {dare: value}, seen: {dare: 1}, got: {surprise: times} }; an old save gets it here
  ready(save) {
    if (!save) return null; const f = save.flair && typeof save.flair === 'object' ? save.flair : (save.flair = {});
    if (!(f.purse >= 0 && f.purse <= 1)) f.purse = FLAIR.purse[0]; for (const k of ['best', 'seen', 'got']) if (!f[k] || typeof f[k] !== 'object') f[k] = {};
    return f;
  },
  // it begins after the first race: the first evening has one thing at a time
  open(save) { return !save || !save.career || !save.career.runs || Object.keys(save.career.runs).length > 0; },
  // what the best race of a district pays its winner by day, on the player's level; kept until the district, the day or the car changes
  prize(world) {
    const F = world.flair, s = world.save; if (!s || !s.career || !s.board) return CAREER.classes[0].pay;
    const id = world.district, open = Career.open(s), at = id + s.day + '/' + s.now + '/' + open.length; if (F.prizeAt === at) return F.prize; F.prizeAt = at;
    const r = Career.bestRace(s, open.includes(id) ? id : undefined); return (F.prize = r ? Career.prize(s, r, 1, { night: false, of: RACE.field[r.kind] }).credits : CAREER.classes[0].pay);
  },

  // the share of the full pay a trick has here and now
  worth(world, kind, x, z) {
    const F = world.flair, A = FLAIR.again, k = (Math.floor(x / A.cell) + 200) * 4096 + (Math.floor(z / A.cell) + 200) * 8 + this.KINDS.indexOf(kind); let i = -1;
    for (let j = 0; j < A.keep; j++) if (F.key[j] === k && world.t - F.when[j] < A.forget && world.t >= F.when[j]) { i = j; break; }
    if (i < 0) { i = F.at; F.at = (F.at + 1) % A.keep; F.key[i] = k; F.use[i] = 0; }
    F.when[i] = world.t; const over = ++F.use[i] - (A.free[kind] || 1), w = over <= 0 ? 1 : Math.pow(A.fall, over); return w < A.least ? 0 : w;
  },
  // more: only more points for the trick that is still going on
  trick(world, kind, points, more = false) {
    const F = world.flair, me = world.player.car, w = this.worth(world, kind, me.x, me.z); F.share = w; if (!w) return 0;
    const p = Math.round(points * w); F.points += p; F.calm = 0;
    if (!more || !F.n) { F.n++; if (F.n > 1 && (kind !== F.last || kind === 'miss')) F.mult = Math.min(FLAIR.most, F.mult + 1); } F.last = kind;
    Events.emit('flair', { kind, points: p, mult: F.mult, share: w }); return p;
  },
  empty(F) { F.points = 0; F.n = 0; F.mult = 1; F.calm = 0; F.last = ''; },
  bank(world) {
    const F = world.flair, points = F.points * F.mult, race = !!world.race, me = world.player.car; this.empty(F); if (!points) return;
    let credits = 0, nitro = 0; F.total += points;
    if (!race) {
      nitro = Math.min(FLAIR.nitro.most, FLAIR.nitro.base + points * FLAIR.nitro.point, 1 - me.nitro); me.nitro += nitro;
      if (world.save && world.save.career) credits = this.pay(world, points * FLAIR.point);
    }
    Events.emit('flairBank', { points, credits, nitro, race });
  },
  // credits out of the purse: share = part of a race's prize
  pay(world, share) {
    const s = world.save, f = this.ready(s); if (!f || !(share > 0)) return 0; const prize = this.prize(world), c = Math.floor(prize * Math.min(share, f.purse)); f.purse = Math.max(0, f.purse - c / prize); s.credits += c; return c;
  },
  lose(world) { const F = world.flair, points = F.points * F.mult; this.empty(F); if (points) Events.emit('flairLost', { points }); },
  // after a rewind, a reset, a jump in time: what was going on is over, the paid places are remembered
  drop(world) { const F = world.flair, me = world.player.car; if (!F) return; if (F.points) this.lose(world); F.hit = F.clean = F.draft = F.soon = 0; F.air = me.airT > 0; F.ax = me.x; F.az = me.z; F.paid = me.drift.score; },

  // the same car counts once in a while
  known(F, id) { for (let i = 0; i < F.ids.length; i++) if (F.ids[i] === id) return true; return false; },
  // past another car, close, quickly
  misses(world, me, V, dt) {
    const F = world.flair, M = FLAIR.miss; if (F.soon) { F.soonT += dt; if (F.soonT > M.wait) { this.trick(world, 'miss', F.soon); F.soon = 0; } }
    if (V < M.v || me.airT > 0) return; const sin = Math.sin(me.a), cos = Math.cos(me.a), list = world.others;
    for (let i = 1; i < list.length; i++) {
      const o = list[i], dx = o.x - me.x, dz = o.z - me.z; if (dx > 9 || dx < -9 || dz > 9 || dz < -9 || Math.abs(o.y - me.y) > 2) continue;
      const f = dx * sin + dz * cos, c = Math.abs(Math.cos(o.a - me.a)), s = Math.sqrt(1 - c * c), gap = Math.abs(dz * sin - dx * cos) - me.hw - (o.hw * c + o.hl * s); if (Math.abs(f) > me.hl + o.hl * c + o.hw * s || gap > M.gap) continue;
      if (Math.hypot(me.vx - (o.vx || 0), me.vz - (o.vz || 0)) < M.rel) continue; const id = o.id || 100000 + i; if (this.known(F, id)) continue;
      F.ids[F.idAt] = id; F.idAt = (F.idAt + 1) % F.ids.length; if (F.soon) this.trick(world, 'miss', F.soon); F.soon = M.pay[0] + (M.pay[1] - M.pay[0]) * Utils.clamp(1 - Math.max(0, gap) / M.gap, 0, 1); F.soonT = 0;
    }
  },

  step(world, dt) {
    const F = world.flair, me = world.player.car, race = world.race; if (me.flair !== F) { me.flair = F; F.air = me.airT > 0; F.paid = me.drift.score; }
    const hit = F.hit; F.hit = 0; if (F.open === null || world.tick % 120 === 0) F.open = this.open(world.save);
    if (race ? race.state !== 'run' || race.kind === 'drift' || race.kind === 'drag' : !F.open) { if (F.points) this.empty(F); F.soon = F.clean = 0; F.air = me.airT > 0; F.ax = me.x; F.az = me.z; F.paid = me.drift.score; return; }
    if (!race && world.save) { const f = this.ready(world.save); if (Math.abs(me.speed) > 5) f.purse = Math.min(FLAIR.purse[1], f.purse + dt / FLAIR.prize); }
    if (hit > 0) { F.soon = F.clean = 0; if (hit >= FLAIR.knock) this.lose(world); }
    const V = Math.sqrt(me.vx * me.vx + me.vz * me.vz);
    this.misses(world, me, V, dt);
    // drift: paid in pieces while it lasts
    const d = me.drift; if (d.on && d.score < F.paid) F.paid = 0; if (d.on && d.score - F.paid >= FLAIR.drift.part) { const first = F.paid === 0; F.paid = d.score; this.trick(world, 'drift', FLAIR.drift.part * FLAIR.drift.point, !first); } if (!d.on) F.paid = 0; else if (V > FLAIR.minV) F.calm = Math.min(F.calm, FLAIR.calm * 0.5);
    // jump: from the lip to the wheels on the ground
    if (me.airT > 0) { if (!F.air) { F.air = true; F.ax = me.x; F.az = me.z; } F.calm = 0; }
    else if (F.air) { F.air = false; const len = Math.hypot(me.x - F.ax, me.z - F.az); if (me.lastAir > FLAIR.jump.air && len > 4 && me.water < 0.2) { this.trick(world, 'jump', len * FLAIR.jump.metre); Dares.jumped(world, F.ax, F.az, len); } }
    if (V > FLAIR.clean.v) { F.clean += dt; if (F.clean >= FLAIR.clean.every) { F.clean = 0; this.trick(world, 'clean', FLAIR.clean.pay); } } else F.clean = 0;
    if (me.draft > FLAIR.draft.from && V > FLAIR.miss.v) { F.draft += dt; if (F.draft >= FLAIR.draft.every) { F.draft = 0; this.trick(world, 'draft', FLAIR.draft.pay); } } else F.draft = 0;
    if (F.points && !F.soon) { F.calm += dt; if (F.calm >= FLAIR.calm) this.bank(world); }
  },
};
// a hit belongs to the world whose car it is
Events.on('hit', (e) => { const F = e.car && e.car.flair; if (F && e.force > F.hit) F.hit = e.force; });
