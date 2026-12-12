'use strict';

// Sky Hub — the stands at work (SPEC.md › Правила размещения: stands C / E / F on the apron; contact at a terminal's
// airside, with a jet bridge when one is bought, else remote with apron buses): which aircraft fits which stand (the
// ICAO code from the span: data/aircraft.js `code`), where an aircraft stands on it and which way its nose points,
// which stands are free or reserved today (game.day.stands[id] = { occ, res }), the obvious choice for an arrival (the
// player's one tap: a free contact stand of its terminal that fits, the smallest that fits, the nearest), the duty
// officer's poorer one, assigning and releasing. Used by sim/tasks.js, sim/flights.js, sim/turnaround.js,
// sim/market.js and the UI (drag a plane to a stand: Actions.assignStand).

const STAND_CODES = ['C', 'E', 'F'];
const STAND_TYPES = { standC: 'C', standE: 'E', standF: 'F' };

const Stands = {
  cache: null,
  version: -1,
  codeOf(type) { const s = AIRCRAFT[type].span; return s < 36 ? 'C' : s < 65 ? 'E' : 'F'; },
  // every working stand linked to a runway: [{ id, b, code, contact, term, bridge, u, v, hdg, tiles, entry }]
  list() {
    Taxi.sync();
    if (this.cache && this.version === run.netVersion && this.count === game.buildings.length) return this.cache;
    const out = [];
    for (const b of game.buildings) {
      const code = STAND_TYPES[b.type];
      if (!code || b.build) continue;
      const tiles = [];
      eachTile(b, (x, y, i) => tiles.push(i));
      if (!tiles.some((i) => run.taxiLinked[i])) continue;
      // the terminal whose airside it touches (a contact stand)
      let term = null;
      for (const t of game.buildings) {
        if (t.type !== 'terminal') continue;
        if (sideTiles(t, t.dir).some(([x, y]) => tiles.indexOf(idx(x, y)) >= 0)) { term = t; break; }
      }
      // the way in: the network tile beside it that is not a stand (the aircraft comes in from there, nose first)
      let entry = -1;
      for (const [x, y] of ringTiles(b)) {
        const i = idx(x, y);
        if (Taxi.passable(i) && !Taxi.blocked(i)) {
          // prefer the side away from the terminal
          if (entry < 0 || (term && this.awayFrom(term, x, y))) entry = i;
        }
      }
      const u = b.x + b.w / 2, v = b.y + b.h / 2;
      // (round 5 · group 3) the nose of every stand, contact or remote, points the way `nose` says: one rule for the sim and the picture
      const ns = SIDE_STEP[this.nose(b)], hdg = Math.atan2(ns[1], ns[0]);
      out.push({ id: b.id, b, code, contact: !!term, term: term ? term.id : null, bridge: !!(term && b.up && b.up.bridge), u, v, hdg, tiles, entry });
    }
    this.cache = out; this.version = run.netVersion; this.count = game.buildings.length;
    return out;
  },
  // the side a stand's nose points to (a dir, SIDE_STEP): towards the nearest terminal along the line of its airside, so a stand in
  // front of the middle, the edge or the corner of a terminal all face it the same way (a plane parks nose-in to the terminal's
  // front); with no terminal yet, away from the runway's side of the plot (where the terminal will stand)
  nose(b) {
    let best = null, bd = Infinity;
    for (const t of game.buildings) {
      if (t.type !== 'terminal') continue;
      const gx = Math.max(t.x - (b.x + b.w), b.x - (t.x + t.w), 0), gy = Math.max(t.y - (b.y + b.h), b.y - (t.y + t.h), 0);
      const d = Math.hypot(gx, gy) + 0.001 * Math.hypot(t.x + t.w / 2 - b.x - b.w / 2, t.y + t.h / 2 - b.y - b.h / 2);
      if (d < bd) { bd = d; best = t; }
    }
    return best ? (best.dir + 2) % 4 : (Facing.plotFace() + 2) % 4;
  },
  awayFrom(term, x, y) {
    const s = SIDE_STEP[term.dir], cx = term.x + term.w / 2, cy = term.y + term.h / 2;
    return (x + 0.5 - cx) * s[0] + (y + 0.5 - cy) * s[1] > 0;
  },
  get(id) { return this.list().find((s) => s.id === id) || null; },
  fits(st, type) { return STAND_CODES.indexOf(st.code) >= STAND_CODES.indexOf(AIRCRAFT[type].code); },
  state(id) {
    const d = game.day;
    if (!d.stands[id]) d.stands[id] = { occ: null, res: null };
    return d.stands[id];
  },
  free(st, f) { const s = this.state(st.id); return (!s.occ || s.occ === f.id) && (!s.res || s.res === f.id); },
  // the stands a flight fits, best first: a contact stand of its own terminal (one with a jet bridge first when its
  // airline wants it), then the smallest code that fits, then the nearest to its terminal
  ranked(f) {
    const t = f.term && run.byId.get(f.term), wants = Airlines.temper(f.al).contact;
    const dist = (st) => (t ? Math.hypot(st.u - (t.x + t.w / 2), st.v - (t.y + t.h / 2)) : 0);
    // (an aircraft already down on a runway can only taxi to a stand its taxiways join to that runway)
    const rw = f.landed !== null && f.landed !== undefined && f.rw ? run.byId.get(f.rw) : null;
    return this.list().filter((st) => this.fits(st, f.type) && (!rw || Runways.serves(rw, st))).sort((a, b) =>
      ((b.term === f.term) - (a.term === f.term)) ||
      (wants ? (b.bridge - a.bridge) : 0) ||
      (STAND_CODES.indexOf(a.code) - STAND_CODES.indexOf(b.code)) || (dist(a) - dist(b)) || (a.id - b.id));
  },
  // the obvious stand: the best one free now, else null (the flight waits for one)
  best(f) { return this.ranked(f).find((st) => this.free(st, f)) || null; },
  // the duty officer's choice: a free stand that fits, the worst of them (far, remote)
  poor(f) {
    const list = this.ranked(f).filter((st) => this.free(st, f));
    return list.length ? list[list.length - 1] : null;
  },
  assign(f, st) {
    if (!st || !this.fits(st, f.type) || !this.free(st, f)) return false;
    if (f.stand && f.stand !== st.id) { const old = this.state(f.stand); if (old.res === f.id) old.res = null; }
    const s = this.state(st.id);
    if (s.occ !== f.id) s.res = f.id;
    f.stand = st.id;
    GameEvents.emit('standAssigned', { f, stand: st.id });
    return true;
  },
  release(f) {
    for (const id in game.day.stands) {
      const s = game.day.stands[id];
      if (s.occ === f.id) s.occ = null;
      if (s.res === f.id) s.res = null;
    }
  },
  // how many stands of each code there are: { C, E, F }
  counts() {
    const c = { C: 0, E: 0, F: 0 };
    for (const st of this.list()) c[st.code]++;
    return c;
  }
};
