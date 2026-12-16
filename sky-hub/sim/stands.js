'use strict';

// Sky Hub — the stands at work (SPEC.md › Placement rules: stands C / E / F on the apron; contact at a terminal's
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
    // (round 8) a terminal built or grown opens its edge: the cache knows each terminal's open size
    const key = this.edgeKey();
    if (this.cache && this.version === run.netVersion && this.count === game.buildings.length && this.key === key) return this.cache;
    const out = [];
    for (const b of game.buildings) {
      const code = STAND_TYPES[b.type];
      if (!code || b.build) continue;
      const tiles = [];
      eachTile(b, (x, y, i) => tiles.push(i));
      if (!tiles.some((i) => run.taxiLinked[i])) continue;
      // the terminal whose airside it touches (a contact stand); (round 8) one on a closed part of the edge, or at a terminal still built, takes no aircraft
      const e = this.edge(b);
      if (e && !e.open) continue;
      const term = e ? e.t : null;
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
    this.cache = out; this.version = run.netVersion; this.count = game.buildings.length; this.key = key;
    return out;
  },
  // (round 8) the stands closed only because their terminal is still built (or growing to the size that opens them): they are there, the terminal is
  // what is missing — Market.works() and what an airline lacks (Airlines.bestStand) count them
  waiting() { return game.buildings.filter((b) => { if (!STAND_TYPES[b.type] || b.build) return false; const e = this.edge(b); return !!(e && !e.open && e.built); }); },
  edgeKey() { return game.buildings.filter((t) => t.type === 'terminal').map((t) => t.id + ':' + Terminal.edgeSize(t)).join(','); },
  // (round 8) a stand on a terminal's airside edge: { t (the terminal), open, at (the size whose edge takes it), built (closed only because the terminal
  // is still built), why (the sentence of its card and of the placement's refusal) } — null for a stand at no terminal's edge. A size opens the middle of
  // its edge (Terminal.edgeSpan); a stand on the part it has not opened, or at a terminal not yet built, carries no flights. An old save's stand that stood
  // there before the rule (b.edgeOld, sim/state.js) stays open.
  edge(b) {
    for (const t of game.buildings) {
      if (t.type !== 'terminal') continue;
      const on = [];
      eachTile(b, (x, y) => { const p = Terminal.edgePos(t, x, y); if (p >= 0) on.push(p); });
      if (!on.length) continue;
      const at = Math.max(...on.map((p) => Terminal.edgeSizeFor(t, p))), now = Terminal.edgeSize(t);
      const open = !!b.edgeOld || (now !== null && on.every((p) => Terminal.edgeOpenAt(t, p, now)));
      return { t, open, at, built: !open && at <= t.size, why: open ? null : this.closedWhy(t, at) };
    }
    return null;
  },
  // why the edge of terminal t is closed where a size `at` opens it: the terminal still built, or a size it has not reached (with the rank it opens at)
  closedWhy(t, at) {
    if (at <= t.size && t.build) return t.build.from !== undefined ? tr('Opens when the terminal has grown: no aircraft comes here until then') : tr('Opens with the terminal: no aircraft comes here until it is built');
    const lock = TERMINALS[t.kind][at].unlock > game.rank ? ' (' + Lacks.rankShort(TERMINALS[t.kind][at].unlock) + ')' : '';
    return (at === 1 ? tr('This part of the apron opens when the terminal grows to medium') : tr('This part of the apron opens when the terminal grows to large')) + lock;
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
  },
  // (round 6 · group 5) the jet bridges a terminal's contact stands still lack, bought in a row. Round 7 · Д+Е: the E and F stands only (the long-haul airlines need
  // those; a C stand's bridge only speeds the boarding up and is bought on its own card), the stand nearest the start of the list first. `count` a number or Infinity. → { ok (at least one), n, wanted, room (stands without a bridge), cost, rest, unit, stop: null |
  // 'money' | 'max' | 'no', reason, ids (the stands it would equip, in order) }; a rank or another requirement that is not the money stops it at 0 with that reason
  bridgePlan(termId, count) {
    const order = { E: 0, F: 1 };
    const open = this.list().filter((s) => s.term === termId && !s.bridge && order[s.code] !== undefined).sort((a, b) => order[a.code] - order[b.code] || a.id - b.id);
    const ask = count === undefined || count === Infinity ? open.length : Math.max(0, Math.floor(count));
    const out = { ok: false, n: 0, wanted: ask, room: open.length, unit: 0, cost: 0, rest: 0, left: 0, stop: null, reason: null, ids: [] };
    if (!open.length) return Object.assign(out, { stop: 'no', reason: tr('Already at the most') });
    const first = upgradeCheck(open[0].b, 'bridge');
    out.unit = Math.round(first.cost);
    const hard = (first.needs || (first.reason ? [first.reason] : [])).filter((r) => !Lacks.isMoney(r));
    if (hard.length && !first.ok) return Object.assign(out, { stop: 'no', reason: hard[0], needs: hard });
    const take = Math.min(ask, open.length);
    let spent = 0, rest = 0;
    for (let i = 0; i < take; i++) {
      const c = Math.round(upgradeCost(open[i].b, BUILDINGS[open[i].b.type].upgrades.bridge));
      if (out.ids.length === i && game.money - spent >= c) { spent += c; out.ids.push(open[i].id); } else rest += c;
    }
    Object.assign(out, { n: out.ids.length, cost: spent, rest, left: take - out.ids.length, ok: out.ids.length > 0, stop: out.ids.length >= ask ? null : out.ids.length < take ? 'money' : 'max' });
    if (!out.ok) out.reason = tr('Not enough money');
    return out;
  }
};
