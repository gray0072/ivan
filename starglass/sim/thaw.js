'use strict';

// Starglass — the river that hangs on the sky, as the rules feel it (the ground itself: World.turn, the ways: sim/phasepath.js).
// Each morning Thaw.morning() carries whoever stands on ground that is water now to the nearer bank: he loses the oil of the day,
// never a creature. The news tells the freezing and the thaw a day ahead. Thaw.warn(hero) is for the screens before a day ends.

const Thaw = {
  // is the ground of the named strokes in its other kind on a day (a river: frozen)
  on(day) { const p = MISSIONS[G.mission].phases; return !!(p && p[Sky.phase(day)]); },
  // the first day from `day` on when it is no longer as it is that day
  until(day) { let d = day; while (d < day + WEEK * 2 && this.on(d) === this.on(day)) d++; return d; },

  morning() {
    if (!World.phased) return [];
    const wet = G.heroes.filter((h) => !World.cost(h.x, h.y, h.l));
    for (const h of wet) {
      const b = this.bank(h);
      if (!b) continue;
      Heroes.place(h, b.x, b.y);
      h.oil = 0; h.path = null;
      if (h.side === 'you' || Fog.inSight('you', h.x, h.y, h.l)) Turn.news('The ice broke in the night. {name} was carried ashore and dries the lamp: no oil today.', { name: Heroes.name(h) }, 'sky');
    }
    this.tell();
    return wet.map((h) => h.id);
  },
  // the nearest free ground: not an islet, no guard beside it, no thing on it
  bank(h) {
    const land = new Map(), W = World.w;
    // how many tiles of ground hang together there (40 is enough to call it a bank)
    const size = (x, y) => {
      if (land.has(y * W + x)) return land.get(y * W + x);
      const seen = new Set([y * W + x]), todo = [[x, y]];
      while (todo.length && seen.size < 40) { const [a, b] = todo.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (b + dy) * W + a + dx; if (World.cost(a + dx, b + dy, h.l) && !seen.has(k)) { seen.add(k); todo.push([a + dx, b + dy]); } } }
      for (const k of seen) land.set(k, seen.size);
      return seen.size;
    };
    let best = null, d0 = Infinity;
    for (let r = 1; r < 16 && r <= d0 + 1; r++) for (let y = h.y - r; y <= h.y + r; y++) for (let x = h.x - r; x <= h.x + r; x++) {
      const d = Math.hypot(x - h.x, y - h.y);
      if (Math.max(Math.abs(x - h.x), Math.abs(y - h.y)) !== r || d >= d0 || !World.passable(x, y, h.l, h) || World.guardNear(x, y, h.l, h) || size(x, y) < 40) continue;
      d0 = d; best = { x, y };
    }
    return best;
  },
  tell() {
    const now = this.on(G.day), next = this.on(G.day + 1), was = this.on(G.day - 1);
    if (now && !next) Turn.news('The river is ice today and water tomorrow. Nobody should sleep on it.', {}, 'sky');
    else if (now && !was) Turn.news('The river has frozen: everybody can walk on it. It thaws in {n} day.|The river has frozen: everybody can walk on it. It thaws in {n} days.', { n: this.until(G.day) - G.day }, 'sky');
    else if (!now && next) Turn.news('Tomorrow the river freezes, for {n} day.|Tomorrow the river freezes, for {n} days.', { n: this.until(G.day + 1) - G.day - 1 }, 'sky');
    else if (!now && was) { Turn.news('The river is open water again.', {}, 'sky'); GameEvents.emit('linkDone', { kind: 'thaw' }); }
  },
  // what the evening should say about a hero: null | { text, params }
  warn(h) {
    if (!World.phased || !World.costOn(h.x, h.y, h.l)) return null;
    if (!World.costOn(h.x, h.y, h.l, G.day + 1)) return { text: '{name} stands on ice that is water tomorrow. The river carries a sleeper ashore and takes the oil of a day.', params: { name: Heroes.name(h) } };
    return null;
  }
};
