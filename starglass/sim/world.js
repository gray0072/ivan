'use strict';

// Starglass — the map as the rules see it: the cost of a tile, what stands on it, whose guard watches it. The ground comes
// from MapBuild.build(mission) and is never saved; the things are G.objects, G.castles and G.heroes. World.touch() after a
// thing appears or goes. Used by sim/path.js, sim/heroes.js, sim/regent.js, render/.

const World = (() => {
  let W = 0, H = 0, layers = [], things = [], dirty = true, phased = false;

  // oil of a step on a tile from data/terrain.js (a list or a table in the order of the numbers of the build); 0 = blocked
  function tileCost(kinds, t, road, pass) {
    if (!pass) return 0;
    if (road) return ROAD_OIL;
    const k = kinds[t];
    return k && !k.block && k.cost > 0 ? k.cost : 0;
  }
  function load(mission) {
    const b = MapBuild.build(mission);
    W = b.w; H = b.h;
    World.build = b;
    if (G && G.mission === b.id && typeof Links !== 'undefined') Links.ground();      // what the links of a saved game have changed
    derive();
    return b;
  }
  // the ground of the build → the tables of the rules; again after a link has changed it (sim/links.js)
  function derive() {
    const b = World.build, kinds = Array.isArray(TERRAIN) ? TERRAIN : Object.values(TERRAIN);
    layers = b.layers.map((y) => {
      const cost = new Float32Array(W * H);
      for (let i = 0; i < cost.length; i++) cost[i] = tileCost(kinds, y.t[i], y.road && y.road[i], y.pass ? y.pass[i] : 1);
      // ground that hangs on the sky (mission.phases): the costs and kinds of each such phase beside the everyday ones
      const by = {};
      for (const p in y.phases || {}) {
        const q = y.phases[p], c = cost.slice();
        for (let i = 0; i < c.length; i++) if (q.turned[i]) c[i] = tileCost(kinds, q.t[i], y.road && y.road[i], q.pass[i]) && (y.road[i] ? ROAD_OIL : q.oil || kinds[q.t[i]].cost);
        by[p] = { t: q.t, cost: c };
      }
      return { t: y.t, road: y.road, cost, plain: { t: y.t, cost }, by, occ: new Int32Array(W * H), zone: new Int32Array(W * H), daily: y.daily || null, day: 0 };
    });
    dirty = true;
    phased = b.layers.some((y) => y.phases);
    turn();
  }
  // the ground of today: called after a load and each morning. The picture reads build.phase and lets the river freeze in sight.
  function turn() {
    if (!phased) return;
    const p = G && G.mission === World.build.id ? Sky.phase() : null;
    World.build.phase = layers.some((y) => y.by[p]) ? p : null;
    for (const y of layers) Object.assign(y, y.by[p] || y.plain);
  }
  const inside = (x, y, l = 0) => x >= 0 && y >= 0 && x < W && y < H && l >= 0 && l < layers.length;
  const kindOf = (t) => OBJECT_ALIAS[t] || t;
  const rule = (o) => OBJECT_RULES[kindOf(o.t || 'castle')] || {};
  function footprint(t) {
    if (typeof OBJECTS === 'undefined') return [];
    const o = OBJECTS[t] || OBJECTS[kindOf(t)] || Object.entries(OBJECT_ALIAS).filter(([, k]) => k === t).map(([a]) => OBJECTS[a]).find(Boolean);
    return (o && o.block) || [];
  }

  // occ: 0 free, -1 taken by a body, k = things[k - 1] is entered here; zone: k = the guard things[k - 1] watches here
  function refresh() {
    dirty = false;
    things = [];
    for (const y of layers) { y.occ.fill(0); y.zone.fill(0); }
    const put = (o, t) => {
      things.push(o);
      const l = o.l || 0, k = things.length, r = OBJECT_RULES[t] || {};
      for (const [dx, dy] of o.block ? footprint(t).concat(o.block) : footprint(t)) if (inside(o.x + dx, o.y + dy, l) && !layers[l].occ[(o.y + dy) * W + o.x + dx]) layers[l].occ[(o.y + dy) * W + o.x + dx] = -1;
      if (!r.walk) layers[l].occ[o.y * W + o.x] = k;
      if (r.zone) for (let y = o.y - 1; y <= o.y + 1; y++) for (let x = o.x - 1; x <= o.x + 1; x++) if (inside(x, y, l)) layers[l].zone[y * W + x] = k;
    };
    for (const c of G.castles) put(c, 'castle');
    for (const id in G.objects) put(G.objects[id], G.objects[id].t);
  }
  // ground that depends on the day (a river that bears only in an eclipse): MapBuild gives the layer `daily: { tiles: [index…],
  // cost(day) → oil of a step, 0 = blocked }`. `cost` of a layer always holds today's; a layer without `daily` pays nothing
  function layer(l) {
    if (dirty) refresh();
    const y = layers[l];
    if (y.daily && y.day !== G.day) { y.day = G.day; const c = y.daily.cost(G.day); for (const i of y.daily.tiles) y.cost[i] = c; }
    return y;
  }
  // all tiles of a layer on a day, for ground that hangs on the phase of the sky (mission.phases)
  function costsOn(day, l = 0) { const y = layers[l]; return phased ? (y.by[Sky.phase(day)] || y.plain).cost : layer(l).cost; }
  function costOn(x, y, l = 0, day = G.day) {
    if (!inside(x, y, l)) return 0;
    if (phased) return costsOn(day, l)[y * W + x];
    const L = layer(l), i = y * W + x;
    if (!L.daily || day === G.day) return L.cost[i];
    L.set = L.set || new Set(L.daily.tiles);
    return L.set.has(i) ? L.daily.cost(day) : L.cost[i];
  }

  return {
    load, derive, turn, rule, kindOf, footprint, inside, build: null,
    // does the ground of this mission change with the sky; the costs of all tiles of a layer on a day (sim/phasepath.js, sim/thaw.js)
    get phased() { return phased; },
    costsOn,
    touch() { dirty = true; },
    layer,
    get w() { return W; }, get h() { return H; }, get depth() { return layers.length; },
    thing(k) { return k > 0 ? things[k - 1] : null; },
    terrain(x, y, l = 0) { return inside(x, y, l) ? layers[l].t[y * W + x] : -1; },
    cost(x, y, l = 0) { return inside(x, y, l) ? layer(l).cost[y * W + x] : 0; },
    costOn,
    objectAt(x, y, l = 0) { return inside(x, y, l) ? this.thing(layer(l).occ[y * W + x]) : null; },
    // the guard who watches this tile; not one who lets this hero by (hero.passes: sim/orders.js)
    guardNear(x, y, l = 0, hero = null) { const o = inside(x, y, l) ? this.thing(layer(l).zone[y * W + x]) : null; return o && hero && this.lets(o, hero) ? null : o; },
    // the guard steps aside for him: he knows the man (hero.passes), or it is his own side's watch (owner of a 'guard')
    lets(o, hero) { return (!!hero.passes && hero.passes.includes(o.id)) || (o.t === 'guard' && o.owner === hero.side) || (o.t === 'guards' && o.owner === hero.side && (Sea.on() || Forges.on())); },      // 'guards' is what a running game calls them: the second rule holds only at sea and between the forges so far
    heroAt(x, y, l = 0) { return G.heroes.find((h) => h.x === x && h.y === y && h.l === l) || null; },
    // may this hero stand here on his way (a thing is entered, not crossed)
    passable(x, y, l = 0, hero) {
      if (!inside(x, y, l) || !(layer(l).cost[y * W + x] || (hero && Sea.sails(hero, x, y, l))) || layer(l).occ[y * W + x]) return false;
      const h = this.heroAt(x, y, l);
      return !h || h === hero;
    },
    castle(id) { return G.castles.find((c) => c.id === id) || null; },
    hero(id) { return G.heroes.find((h) => h.id === id) || null; }
  };
})();
