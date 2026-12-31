'use strict';

// Starglass — the links between the two layers: a deed at one end changes the land at the other (MISSIONS[…].links). A link:
//   { id, name, from: the thing ('link') where the deed is done, at: { x, y, l, name } the other end, cost: { oil?, a resource? }, ask, deed, done, hint,
//     turn?: [{ l, of: strokes named by `is`, to, from? }]  ground that becomes another kind (also the roads with `after: id` appear)
//     light?: { x, y, l, r }  the fog lifts there · wake?: [things that light up and see for you] · leave?: [guards who go home]
//     things?: [things that come to light, as in the map format], gives: what it changes, in a line for the screens (ui/links.js) }
// Once one end has been seen both are known and shown (Links.look). What is done is G.links[id].day and an entry { t:'link', id, day } of G.changes:
// from these World.load builds the ground of a saved game again. Used by sim/visits.js, sim/fog.js, render/layers.js, the screens (Links.list).

const Links = {
  defs() { return MISSIONS[G.mission].links || []; },
  def(id) { return this.defs().find((k) => k.id === id); },
  start() {
    G.links = {};
    for (const k of this.defs()) { G.links[k.id] = { seen: 0, day: 0 }; const o = G.objects[k.from]; if (o) { o.by = ['regent']; o.link = k.id; } }
  },
  done(id) { return !!(G.links && G.links[id] && G.links[id].day); },
  // [{ id, name, hint, seen, done: day | 0, ends: [{ x, y, l, name }, { x, y, l, name }] }]: [0] is where the deed is done; only the known ones
  list(all = false) {
    return this.defs().filter((k) => all || (G.links[k.id] && G.links[k.id].seen)).map((k) => { const o = G.objects[k.from]; return { id: k.id, name: k.name, hint: k.hint, seen: G.links[k.id].seen, done: G.links[k.id].day, ends: [{ x: o.x, y: o.y, l: o.l, name: o.name || k.name }, k.at] }; });
  },

  // after the fog of the player has lifted somewhere (sim/fog.js calls it)
  look() {
    if (!G || !G.links) return;
    for (const k of this.defs()) {
      const s = G.links[k.id], o = G.objects[k.from];
      if (!s || s.seen || !o || !(Fog.seen('you', o.x, o.y, o.l) || Fog.seen('you', k.at.x, k.at.y, k.at.l))) continue;
      s.seen = G.day;
      Fog.reveal('you', o.x, o.y, o.l, LINK_PEEK); Fog.reveal('you', k.at.x, k.at.y, k.at.l, LINK_PEEK);
      Turn.news(k.hint, {}, 'link');
      GameEvents.emit('linkSeen', { id: k.id, ends: [{ x: o.x, y: o.y, l: o.l }, { x: k.at.x, y: k.at.y, l: k.at.l }] });
    }
  },

  // the hero stands at the thing: the question, then the deed
  visit(h, o, choice) {
    const k = this.def(o.link);
    if (!k || h.side !== 'you') return { ok: true, say: '', params: {} };
    if (this.done(k.id)) return { ok: false, why: k.after || 'This is done, and it cannot be done twice.', params: {}, go: { screen: 'map', x: k.at.x, y: k.at.y, l: k.at.l } };
    const { oil = 0, ...res } = k.cost || {}, name = Object.keys(res)[0];
    if (choice !== 'do') return { ok: true, ask: { text: k.ask, params: {}, options: [{ id: 'do', name: name ? k.deed + ': {n} {res}' : oil ? k.deed + ': {n} oil' : k.deed, params: name ? { n: res[name], res: RES[name].name } : { n: oil }, ok: h.oil >= oil && !Economy.short('you', res) }] } };
    if (h.oil + 1e-9 < oil) return { ok: false, why: 'It takes {n} oil. A new day brings more.', params: { n: oil }, go: { screen: 'hero', hero: h.id } };
    const short = Economy.short('you', res);
    if (short) return Economy.refuse('you', short);
    Economy.pay('you', res);
    h.oil -= oil;
    this.apply(k.id);
    return { ok: true, say: k.done, params: {}, got: { plan: 'link', link: k.id } };
  },

  apply(id) {
    const k = this.def(id), from = G.objects[k.from];
    G.links[id].day = G.day; G.links[id].seen = G.links[id].seen || G.day;
    G.changes.push({ t: 'link', id, day: G.day });
    if (this.shift(k)) { World.derive(); for (const i in G.objects) { const o = G.objects[i]; if (!World.cost(o.x, o.y, o.l || 0) && !Sea.at(o.x, o.y, o.l)) delete G.objects[i]; } }      // what lay there is under water
    for (const d of k.things || []) { const o = deepCopy(d); o.t = World.kindOf(d.t); o.l = d.l || 0; if (o.t === 'pile' && !o.n) o.n = RES[o.res].pile[1]; if (o.t === 'chest' && o.size === undefined) o.size = 1; G.objects[o.id] = o; }
    for (const g of k.leave || []) delete G.objects[g];
    for (const w of [k.from, ...(k.wake || [])]) if (G.objects[w]) { const o = G.objects[w]; o.state = 'done'; if ((k.wake || []).length) o.owner = 'you'; }
    World.touch();
    this.save();
    if (k.light) Fog.reveal('you', k.light.x, k.light.y, k.light.l, k.light.r);
    Fog.reveal('you', k.at.x, k.at.y, k.at.l, 4);
    Fog.touch();
    GameEvents.emit('linkDone', { id, name: k.name, x: k.at.x, y: k.at.y, l: k.at.l, from: { x: from.x, y: from.y, l: from.l } });
  },
  shift(k) {
    const roads = World.build.layers.some((y) => y.later.some((r) => r.after === k.id));
    if (!(k.turn || []).length && !roads) return false;
    MapBuild.change(World.build, k.turn || [], k.id);
    return true;
  },
  // World.load has just built the ground of the mission: what was changed in this game is changed again, in order
  ground() { if (G.links) for (const c of G.changes) if (c.t === 'link') this.shift(this.def(c.id)); World.build.log = []; },
  // whoever stood where there is no ground now finds himself on the nearest dry place
  save() {
    for (const h of G.heroes) {
      if (World.cost(h.x, h.y, h.l) || Sea.sails(h, h.x, h.y, h.l)) continue;
      let best = null;
      for (let r = 1; r < 12 && !best; r++) for (let y = h.y - r; y <= h.y + r; y++) for (let x = h.x - r; x <= h.x + r; x++) { const d = Math.hypot(x - h.x, y - h.y); if (World.passable(x, y, h.l, h) && !World.guardNear(x, y, h.l) && (!best || d < best.d)) best = { x, y, d }; }
      if (best) { Heroes.place(h, best.x, best.y); h.path = null; Fog.step(h); }
    }
  }
};

Object.assign(Visits, {
  link(h, o, choice) { return Links.visit(h, o, choice); },
  // the end above or below of a lamp: it only tells that there is another one
  twin(h, o) { return { ok: true, say: o.state === 'done' ? 'It burns, and nobody is up there to have lit it.' : o.text || 'A dead lamp post. Its foot goes down through the ice, a long way.', params: {} }; },
  // a page of the Regent's day book; `truth` = which piece of the story it is (the campaign counts them, spec/world.md)
  page(h, o) {
    o.by = o.by || [];
    if (h.side === 'you' && !o.by.includes('you')) { o.by.push('you'); if (o.truth) { G.truth = (G.truth || []).concat(o.truth); GameEvents.emit('quest', { id: o.id, done: true }); } }
    return { ok: true, say: h.side === 'you' ? o.text : '', params: { figure: '…' }, got: { plan: 'page' } };
  }
});
