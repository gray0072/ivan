'use strict';

// Starglass — the light that can be turned (session 8a, MISSIONS[…].light): on a map where it is eclipse every day a great lamp gives noon back round itself
// and in one straight beam; a looking-glass passes the beam on. Where it is noon the rivers are water, the drifts in the passes melt, the snow is heath,
// one sees far, and a battle is fought under noon. On every map without `light` all of this answers false or null and nothing changes. Numbers: data/light.js.
//   the mission: light: { first: [text…] (news of day 1), lamps: { thing: { r, aims: [id…], cost: { a resource } } }, glasses: { thing: { aims: [id…] } },
//     aims: { id: { name, x, y, does } } (a bare place a beam may end at; a glass and a castle are aims by their own id; does: one line about what comes of it),
//     gates: [{ id, name, kind: 'river' | 'pass', x, y }] }     the places where the ground decides who gets through: a river bears in the dark, a pass is open at noon
//   the state: G.light = { aim: { thing: id }, hood: { thing: 1 }, lit: { thing: day of the first time }, turned: day, turns: how many that day }
//     a lamp or a glass is the player's while its owner is 'you'. Everything else is worked out from this (World.load of a saved game does it again)
// For the screens: Light.state() · Light.preview(id, aim | null) → what would change · Light.turn(id, aim) · Light.hood(id) (from anywhere, one turn a day)
//   Light.noon(x, y, l) · Light.shapes() → { rounds: [{ x, y, r, of }], beams: [{ x0, y0, x1, y1, of }] } in tiles, for the picture (render/lightview.js)

const Light = (() => {
  const def = () => (G && MISSIONS[G.mission] ? MISSIONS[G.mission].light || null : null), on = () => !!def(), S = () => G.light || {};
  const no = (why, params, go) => ({ ok: false, why, params: params || {}, go }), at = (o) => ({ screen: 'map', x: o.x, y: o.y, l: o.l || 0 });
  const isLamp = (id) => !!def().lamps[id], node = (id) => def().lamps[id] || def().glasses[id] || null, mine = (id) => !!G.objects[id] && G.objects[id].owner === 'you';
  // a place a beam can end at: { id, name, x, y, does }
  function place(id) { const a = def().aims[id], o = a ? null : G.objects[id] || World.castle(id); return a ? { id, ...a } : o ? { id, name: o.name, x: o.x, y: o.y, does: (node(id) || {}).does || '' } : null; }

  // where it would be noon in a state { aim, hood, own(id) }: rounds and beams. A glass that is not the player's keeps what it gets
  function shapes(s = { aim: S().aim || {}, hood: S().hood || {}, own: mine }) {
    const out = { rounds: [], beams: [] }, done = new Set();
    if (!on() || !G.light) return out;
    const from = (id) => {
      if (done.has(id)) return; done.add(id);
      const a = place(id), b = s.aim[id] && place(s.aim[id]);
      if (!b) return;
      out.beams.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, of: id, to: b.id });
      out.rounds.push({ x: b.x, y: b.y, r: LIGHT.pool, of: b.id });
      if (def().glasses[b.id] && s.own(b.id)) from(b.id);
    };
    for (const id in def().lamps) if (s.own(id) && !s.hood[id]) { const o = place(id); out.rounds.push({ x: o.x, y: o.y, r: def().lamps[id].r, of: id, lamp: true }); from(id); }
    return out;
  }
  // how deep every point of a grid (fn cells a tile) lies in the light, in tiles: > 0 is noon, −1 is far away. Only the boxes round the rounds and beams are gone through
  const { min, max, floor, ceil, sqrt } = Math;
  function field(sh, fn) {
    const W = World.w * fn, H = World.h * fn, D = new Float32Array(W * H).fill(-1), box = (x0, y0, x1, y1, r, f) => {
      const a = max(0, floor((x0 - r) * fn)), b = min(W - 1, ceil((x1 + r) * fn)), e = min(H - 1, ceil((y1 + r) * fn));
      for (let j = max(0, floor((y0 - r) * fn)); j <= e; j++) for (let i = a; i <= b; i++) { const d = r - f((i + 0.5) / fn, (j + 0.5) / fn), id = j * W + i; if (d > D[id]) D[id] = d; }
    };
    for (const c of sh.rounds) { const X = c.x + 0.5, Y = c.y + 0.5; box(X, Y, X, Y, c.r, (x, y) => sqrt((x - X) * (x - X) + (y - Y) * (y - Y))); }
    for (const b of sh.beams) { const X = b.x0 + 0.5, Y = b.y0 + 0.5, dx = b.x1 - b.x0, dy = b.y1 - b.y0, L = max(1e-6, dx * dx + dy * dy); box(min(X, X + dx), min(Y, Y + dy), max(X, X + dx), max(Y, Y + dy), LIGHT.half, (x, y) => { const k = max(0, min(1, ((x - X) * dx + (y - Y) * dy) / L)), p = x - X - dx * k, q = y - Y - dy * k; return sqrt(p * p + q * q); }); }
    return D;
  }
  function tilesOf(sh) { const D = field(sh, 1), t = new Uint8Array(D.length); for (let i = 0; i < t.length; i++) t[i] = D[i] > 0 ? 1 : 0; return t; }

  // ── the ground ──
  let raw = null, of = null, tiles = null, key = null;       // the ground as the mission has it, of which build, the tiles of noon, of which state
  const stamp = () => JSON.stringify([S().aim, S().hood, Object.keys(def().lamps).concat(Object.keys(def().glasses)).filter(mine)]);
  // [] = dark. The edge of the light on the ground is ragged; the snow keeps a few patches
  function wanted(sh) {
    const out = raw.slice(); if (!sh.rounds.length) return out;
    const FN = MapBuild.FINE, W = World.w * FN, D = field(sh, FN), ICE = T_ICE, DRIFT = T_DRIFT, SNOW = T_SNOW, HEATH = T_HEATH, WATER = T_WATER, { fbm, vnoise } = MapBuild;
    for (let id = 0; id < out.length; id++) {
      const d = D[id], m = raw[id]; if (d <= -0.5 || (m !== ICE && m !== DRIFT && m !== SNOW)) continue;
      const x = (id % W + 0.5) / FN, y = (floor(id / W) + 0.5) / FN;
      if (m === SNOW) { if (d > 0 && d + fbm(x * 0.55, y * 0.55, 88) * 1.5 > 0.9) out[id] = HEATH; } else if (d > 0.5 || d + vnoise(x * 0.8, y * 0.8, 89) * 0.4 > 0) out[id] = m === ICE ? WATER : HEATH;
    }
    return out;
  }
  // the ground follows the lamps. quiet: a game that is being loaded
  function shine(what, quiet) {
    if (!on() || !G.light) return false;
    if (of !== World.build) { of = World.build; raw = of.dark = of.dark || of.layers[0].fine.mat; key = null; }
    const k = stamp(); if (k === key) return false;
    key = k; const sh = shapes(); tiles = tilesOf(sh);
    MapBuild.change(World.build, [{ l: 0, mat: wanted(sh) }], what || 'light');
    World.derive();
    if (quiet) { World.build.log = []; return true; }
    ashore(); Fog.touch(); for (const side in G.sides) Fog.refresh(side); Links.look();
    return true;
  }
  // whoever stood on ice that is water now, or in a pass that has shut: to the nearest dry place, without oil
  function ashore() {
    for (const h of G.heroes) {
      if (h.l || World.cost(h.x, h.y, 0)) continue;
      const b = Thaw.bank(h), was = World.terrain(h.x, h.y, 0); if (!b) continue;
      Heroes.place(h, b.x, b.y); h.oil = 0; h.path = null;
      if (h.side === 'you' || Fog.inSight('you', h.x, h.y, 0)) Turn.news(was === T_DRIFT ? 'The pass has shut behind {name}, and partly over {name}. No oil today.' : 'Noon came, and the ice went. {name} was carried ashore and dries the lamp: no oil today.', { name: Heroes.name(h) }, 'sky');
    }
  }
  const noon = (x, y, l = 0) => on() && !l && !!tiles && !!tiles[y * World.w + x];
  // a gate as it would be: does the ground let one through there
  const open = (g, t) => (g.kind === 'pass') === !!t[g.y * World.w + g.x];

  // what a turn would bring, before it is made: aim = the id of a place, null = under the hood
  function preview(id, aim) {
    const now = shapes(), then = shapes({ aim: { ...S().aim, [id]: aim || S().aim[id] }, hood: { ...S().hood, [id]: aim ? 0 : 1 }, own: (k) => k === id || mine(k) }), a = tilesOf(now), b = tilesOf(then), W = World.w;
    const list = (f) => def().gates.filter(f).map((g) => ({ id: g.id, name: g.name, kind: g.kind, x: g.x, y: g.y })), in2 = (o, t) => !!t[o.y * W + o.x] && !(o.l || 0), who = (o) => ({ id: o.id, name: o.garrison ? o.name : Heroes.name(o), side: o.side });
    return { opens: list((g) => !open(g, a) && open(g, b)), shuts: list((g) => open(g, a) && !open(g, b)), castles: G.castles.filter((c) => in2(c, b)).map(who),
      heroes: G.heroes.filter((h) => in2(h, b) && (h.side === 'you' || Fog.inSight('you', h.x, h.y, h.l))).map(who), wet: G.heroes.filter((h) => !h.l && h.side === 'you' && !in2(h, a) && in2(h, b) && World.terrain(h.x, h.y) === T_ICE && !World.layer(0).road[h.y * W + h.x]).map(who), shapes: then };
  }
  const names = (l) => l.map((g) => tr(g.name)).join(', ');
  // the same in a line
  function gist(p) { return { text: p.opens.length && p.shuts.length ? 'opens {open}, shuts {shut}' : p.opens.length ? 'opens {open}' : p.shuts.length ? 'shuts {shut}' : p.castles.some((c) => c.side === 'regent') ? '{castle} stands in the light' : 'nothing opens, nothing shuts', params: { open: names(p.opens), shut: names(p.shuts), castle: p.castles.filter((c) => c.side === 'regent').map((c) => c.name).join(', ') } }; }
  // … as the choice of an aim: the gate one looks at is not named twice, a glass nobody has wiped says so
  function choice(id, aim, p) {
    const g = gist(p), all = p.opens.concat(p.shuts), here = all.some((x) => x.id === aim), dusty = !!def().glasses[aim] && !mine(aim), dim = !isLamp(id) && !shapes().rounds.some((r) => r.of === id);
    if (here) return { name: p.opens.length && p.shuts.length ? 'Open {open}, shut {shut}' : p.opens.length ? 'Open {open}' : 'Shut {shut}', params: g.params };
    return { name: 'To {place}: {what}', params: { place: tr(place(aim).name), what: all.length ? tr(g.text, g.params) : dim ? tr('as soon as light comes here') : dusty ? tr('still dusty, it passes nothing on') : p.castles.some((c) => c.id === aim) ? tr('noon at the front door') : tr(g.text, g.params) } };
  }

  const left = () => (S().turned === G.day ? Math.max(0, LIGHT.turns - S().turns) : LIGHT.turns);
  function point(id, aim) {
    const s = S(), before = Object.fromEntries(def().gates.map((g) => [g.id, open(g, tiles || [])]));
    if (aim) { s.aim[id] = aim; delete s.hood[id]; } else s.hood[id] = 1;
    G.objects[id].state = aim ? 'lit' : 'hood';
    shine(id);
    const p = place(aim || id);
    GameEvents.emit('linkDone', { id, name: p.name, x: p.x, y: p.y, l: 0, kind: 'light', from: at(place(id)), gates: def().gates.filter((g) => open(g, tiles) !== before[g.id]).map((g) => g.id) });
  }
  function options(id, first) {
    const o = G.objects[id], list = node(id).aims.filter((a) => first || S().aim[id] !== a || S().hood[id]).map((a) => { const p = preview(id, a); return { id: 'aim:' + a, ...choice(id, a, p), ok: true, look: p }; });
    if (!first && isLamp(id) && !S().hood[id]) { const p = preview(id, null), g = gist(p); list.push({ id: 'hood', name: 'Put the hood on: {what}', params: { what: tr(g.text, g.params) }, ok: true, look: p }); }
    if (!first) list.push({ id: 'leave', name: 'Leave it as it is', params: {}, ok: true });
    return o ? list : [];
  }

  function visit(h, o, choice) {
    if (!on()) return { ok: true, say: '', params: {} };
    const s = S(), id = o.id, N = node(id), lamp = isLamp(id), C = String(choice || '');
    if (h.side !== 'you') return dark(h, o);
    const aim = C.startsWith('aim:') ? C.slice(4) : null;
    if (aim && !N.aims.includes(aim)) return no('It cannot be turned so far.', {}, at(o));
    if (o.owner !== 'you') {
      const oil = lamp ? (s.lit[id] ? LIGHT.oil.again : LIGHT.oil.light) : LIGHT.oil.polish, cost = lamp && !s.lit[id] ? N.cost || {} : {}, res = Object.keys(cost)[0], short = Economy.short('you', cost);
      if (!aim) return { ok: true, ask: { text: lamp ? (res ? '{text}\nTo light it: {oil} oil and {n} {res}. Where shall it look?' : '{text}\nTo light it again: {oil} oil. Where shall it look?') : '{text}\nTo wipe it: {oil} oil. Where shall it look?', params: { text: tr(N.ask), oil, n: cost[res], res: res ? tr(RES[res].name) : '' }, options: options(id, true).map((q) => ({ ...q, ok: h.oil >= oil && !short })), light: id } };
      if (h.oil + 1e-9 < oil) return no('It takes {n} oil. A new day brings more.', { n: oil }, { screen: 'hero', hero: h.id });
      if (short) return Economy.refuse('you', short);
      Economy.pay('you', cost); h.oil -= oil;
      const first = !s.lit[id];
      s.lit[id] = s.lit[id] || G.day; o.owner = 'you'; o.by = []; o.state = 'lit';
      World.touch(); point(id, aim);
      return { ok: true, say: first ? N.done : lamp ? 'It burns again, a little offended.' : 'Wiped, and turned.', params: {}, got: { lamp: 1 } };
    }
    if (C === 'hood' || aim) return aim ? this.turn(id, aim) : this.hood(id);
    if (C === 'leave') return { ok: true, say: '', params: {} };
    if (!left()) return no('One turn a day. The light needs the night to settle, or whatever this is.', {}, at(o));
    return { ok: true, ask: { text: 'It looks at {place}. Where shall it look?', params: { place: s.hood[id] ? tr('the inside of its hood') : tr(place(s.aim[id]).name) }, options: options(id, false), light: id } };
  }
  // a captain of the Regent has got there
  function dark(h, o) {
    o.by = ['regent'];
    if (o.owner !== 'you') return { ok: true, say: '', params: {} };
    o.owner = null; o.state = isLamp(o.id) ? 'dark' : 'covered';
    Turn.news(isLamp(o.id) ? '{name} has put out {place}. "Noon is by appointment."' : '{name} has hung a coat over {place}.', { name: Heroes.name(h), place: o.name }, 'loss');
    World.touch(); shine(o.id);
    GameEvents.emit('light', { id: o.id, what: 'out', hero: h.id });
    return { ok: true, say: '', params: {} };
  }

  return {
    on, noon, shapes, field, preview, gist, place, visit, names,
    get tiles() { return tiles; },
    may(id, aim) {
      const o = on() && G.objects[id], go = o ? at(o) : { screen: 'map' };
      if (!o || !node(id)) return no('Nothing here can be turned.', {}, go);
      if (o.owner !== 'you') return no(isLamp(id) ? 'It is dark. Somebody has to go there with a lamp and a little oil.' : 'It is dusty, and looks at nobody. Somebody has to go there and wipe it.', {}, go);
      if (!left()) return no('One turn a day. The light needs the night to settle, or whatever this is.', {}, go);
      if (aim && !node(id).aims.includes(aim)) return no('It cannot be turned so far.', {}, go);
      if (aim && S().aim[id] === aim && !S().hood[id]) return no('It looks there already.', {}, go);
      return { ok: true };
    },
    turn(id, aim) {
      const c = this.may(id, aim), s = S(); if (!c.ok) return c;
      s.turns = s.turned === G.day ? s.turns + 1 : 1; s.turned = G.day;
      const p = preview(id, aim), g = gist(p), more = p.opens.concat(p.shuts).some((x) => x.id !== aim); point(id, aim);
      return { ok: true, say: more ? 'Turned to {place}: {what}.' : 'Turned to {place}.', params: { place: tr(place(aim).name), what: tr(g.text, g.params) }, got: { lamp: 1 } };
    },
    hood(id) {
      const c = this.may(id), s = S(); if (!c.ok) return c;
      if (!isLamp(id) || s.hood[id]) return no('There is no hood to put on.', {}, at(G.objects[id]));
      s.turns = s.turned === G.day ? s.turns + 1 : 1; s.turned = G.day;
      point(id, null);
      return { ok: true, say: 'The hood is on. It goes on burning inside, on its own account.', params: {} };
    },
    // [{ id, lamp, name, x, y, yours, hood, aim, aims: [{ id, name, x, y }], gets: does light come here now }] and what every gate is now
    state() {
      if (!on()) return null;
      const sh = shapes(), t = tiles || new Uint8Array(World.w * World.h), one = (id) => { const o = G.objects[id]; return { id, lamp: isLamp(id), name: o.name, x: o.x, y: o.y, seen: Fog.seen('you', o.x, o.y, 0), yours: mine(id), hood: !!S().hood[id], aim: S().aim[id] || null, aims: node(id).aims.map((a) => { const p = place(a); return { id: a, name: p.name, x: p.x, y: p.y }; }), gets: isLamp(id) ? mine(id) && !S().hood[id] : sh.rounds.some((r) => r.of === id) }; };
      return { left: left(), lamps: Object.keys(def().lamps).map(one), glasses: Object.keys(def().glasses).map(one), gates: def().gates.map((g) => ({ ...g, open: open(g, t) })) };
    },
    start() {
      if (!on()) return;
      G.light = { aim: {}, hood: {}, lit: {}, turned: 0, turns: 0 };
      for (const id of Object.keys(def().lamps).concat(Object.keys(def().glasses))) { const o = G.objects[id]; o.by = ['regent']; o.owner = null; o.state = def().lamps[id] ? 'dark' : 'dusty'; }
      shine('light', true);
      for (const n of def().first || []) Turn.news(n, {}, 'regent');
    },
    // the ground of a saved game (World.load)
    ground() { of = null; tiles = null; if (on() && G.light) shine('light', true); },
    // whoever stands in the light is seen by everybody, and everybody in it sees the rest of it (sim/fog.js)
    show(seen, lit) { if (!on() || !tiles) return; for (let i = 0; i < tiles.length; i++) if (tiles[i]) { seen[i] = 1; lit[i] = 1; } }
  };
})();

// ── where the rules of the others meet these ──
(() => {
  const { load, lets } = World, { setup } = Fights, { sight } = Heroes, { setPlan, words } = Regent, { turnDial } = Castles;
  World.load = function (mission) { const b = load.call(World, mission); if (G && G.mission === b.id) Light.ground(); return b; };
  World.lets = function (o, hero) { return lets.call(World, o, hero) || (Light.on() && o.t === 'guards' && o.owner === hero.side); };
  Fights.setup = function (h, target, step) {
    const F = setup.call(Fights, h, target, step);
    if (h.l || !(Light.noon(target.x, target.y) || (step && Light.noon(step.x, step.y)))) return F;
    F.phase = 'noon';
    for (const p of [F.att, F.def]) p.mods = [...(p.mods || []), { people: 'regency', stat: 'hit', add: LIGHT.glare }];
    return F;
  };
  Heroes.sight = function (h) { return sight.call(Heroes, h) + (Light.noon(h.x, h.y, h.l) ? SIGHT.noon - Sky.sight() : 0); };
  Visits.greatlamp = Visits.lookingglass = function (h, o, choice) { return Light.visit(h, o, choice); };
  // he wants them dark, and says so
  const light = (p) => Light.on() && p.target.obj && G.objects[p.target.obj] && (G.objects[p.target.obj].t === 'greatlamp' || G.objects[p.target.obj].t === 'lookingglass') ? G.objects[p.target.obj] : null;
  Regent.setPlan = function (h, kind, target, oil) {
    const old = Regent.plan(h), told = old && light(old) && old.known && old.target.obj === target.obj, p = setPlan.call(Regent, h, kind, target, oil);
    if (light(p) && !p.known) { p.known = true; if (!told) { const w = Regent.words(p); Turn.news(w.text, w.params); } }
    return p;
  };
  Regent.words = function (p) {
    const w = words.call(Regent, p), o = light(p);
    if (o) w.text = o.t === 'greatlamp' ? (w.days < 1 ? '{name} puts out {place} today, by order.' : '{name} is on the way to put out {place}: {days} day.|{name} is on the way to put out {place}: {days} days.') : w.days < 1 ? '{name} hangs a coat over {place} today.' : '{name} is on the way to {place} with a coat to hang over it: {days} day.|{name} is on the way to {place} with a coat to hang over it: {days} days.';
    return w;
  };
  Castles.turnDial = function (c, step) {
    if (!Light.on()) return turnDial.call(Castles, c, step);
    const o = G.objects[Object.keys(MISSIONS[G.mission].light.lamps).find((id) => !(G.objects[id].owner === 'you')) || Object.keys(MISSIONS[G.mission].light.lamps)[0]];
    return { ok: false, why: 'The dial will not move: this eclipse has been screwed on from the other side. A great lamp does better.', params: {}, go: { screen: 'map', x: o.x, y: o.y, l: 0 } };
  };
})();
