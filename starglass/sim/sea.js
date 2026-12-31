'use strict';

// Starglass — the sea (session 6a, MISSIONS[…].sea): paper ships, the lamps that light their way, the things in the water, the day the sea falls.
// A hero who has a ship (hero.ship; every captain of the Regent has one: his ministry folds its own) may stand on the water of the upper layer. He is
// afloat when his tile is water: nothing else is saved of a ship. The oil of a step is Sea.step (Heroes.move, sim/seapath.js); on every map without
// `sea` all of this answers 0, false or null and nothing changes. Numbers and things: data/sea.js.
//   the mission: sea: { tide: { link, keeper, tell: { easy, medium, hard }, days, text, done, late } }: `link` = the dam (sim/links.js: the player's own way to
//     open it), `keeper` = the guards who hold it for the Regent. From the day `tell` on he opens it himself after `days` days, unless the keeper is beaten.
//   the state: G.sea = { told, due, by } (days; by: who has opened the dam)
// For the screens: Sea.afloat(h) · Sea.tide() → { day, days, link } | null · Sea.preview() → { link, tiles, lost: [names], joins: [names], wrecks } what the fall of the sea will change

const Sea = (() => {
  let of = null, wet = null, key = '', lit = null, oils = null;
  const def = () => (G && MISSIONS[G.mission] ? MISSIONS[G.mission].sea || null : null), on = () => !!def();

  // the water of today, 1 a tile; made again when a link has changed the ground
  function water() {
    const L = World.build.layers[0];
    if (of !== L.t) { of = L.t; key = '?'; wet = new Uint8Array(L.t.length); for (let i = 0; i < wet.length; i++) wet[i] = !L.pass[i] && (L.t[i] === T_WATER || L.t[i] === T_SHALLOW) ? 1 : 0; }
    return wet;
  }
  const at = (x, y, l = 0) => on() && !l && World.inside(x, y, 0) && water()[y * World.w + x] === 1;
  const has = (h) => on() && (h.side === 'regent' || !!h.ship);
  const sails = (h, x, y, l = 0) => has(h) && at(x, y, l);
  const lamps = () => Object.values(G.objects).filter((o) => o.t === 'sealamp' && o.owner === 'you');
  // where the player's lamps shine, 1 a tile
  function light() {
    water();
    const now = lamps().map((o) => o.id).join();
    if (now !== key) {
      key = now; lit = new Uint8Array(wet.length); oils = null;
      const R = SEA.radius, W = World.w;
      for (const o of lamps()) for (let y = Math.max(0, o.y - R); y <= Math.min(World.h - 1, o.y + R); y++) for (let x = Math.max(0, o.x - R); x <= Math.min(W - 1, o.x + R); x++) if (Math.hypot(x - o.x, y - o.y) <= R + 0.4) lit[y * W + x] = 1;
    }
    return lit;
  }
  // the oil of a step onto each tile of water for this hero, 0 = land
  function costs(h) {
    const L = light();
    if (!oils) { oils = { you: new Float32Array(wet.length), regent: new Float32Array(wet.length) }; for (let i = 0; i < wet.length; i++) if (wet[i]) { oils.you[i] = L[i] ? SEA.lit : SEA.dark; oils.regent[i] = SEA.dark; } }
    return oils[h.side === 'regent' ? 'regent' : 'you'];
  }
  const quay = (x, y) => { const o = World.objectAt(x, y, 0); return !!o && o.t === 'harbour'; };

  return {
    on, at, has, sails, water, light, costs, quay,
    afloat: (h) => on() && at(h.x, h.y, h.l),
    // the oil of the step from where he stands to a tile beside it: onto the water, on it or off it; 0 = no step of a ship
    step(h, x, y) {
      if (!on() || h.l) return 0;
      const a = at(h.x, h.y), b = at(x, y);
      if ((!a && !b) || (b && !has(h))) return 0;
      const c = b ? costs(h)[y * World.w + x] : Heroes.ground(h)(World.cost(x, y, 0));
      return c ? c * (x !== h.x && y !== h.y ? DIAGONAL : 1) + (a === b || quay(a ? x : h.x, a ? y : h.y) ? 0 : SEA.fold) : 0;
    },
    // the field of a battle: both on the water, he comes ashore, or he goes out from the shore
    field(h, x, y) { if (!on() || h.l) return null; const a = at(h.x, h.y), b = at(x, y); return a && b ? 'deck' : a ? 'landing' : b ? 'sally' : null; },

    start() {
      if (!on()) return;
      G.sea = { told: 0, due: 0, by: null };
      for (const id in G.objects) {
        const o = G.objects[id];
        if (o.t === 'harbour') o.by = ['regent'];                                  // his captains bring their own paper
        if (o.t === 'sealamp' && !o.owner) o.owner = 'regent';                     // dark, and nobody's: he has written them off
        if (o.t === 'crate' && !o.n) o.n = RES[o.res].pile[1];
      }
    },
    morning() {
      const d = def(), t = d && d.tide;
      if (!d) return;
      if ((G.day - 1) % WEEK === 0) for (const id in G.objects) if (G.objects[id].t === 'attic') G.objects[id].by = [];
      if (!t || Links.done(t.link)) return;
      const held = !!G.objects[t.keeper], dam = G.objects[Links.def(t.link).from];
      if (!held) { if (G.sea.due) { G.sea.due = 0; Turn.news(t.late, {}, 'link'); } return; }      // the player holds the dam: it is his to decide
      if (!G.sea.due && G.day >= t.tell[G.difficulty]) {
        G.sea.told = G.day; G.sea.due = G.day + t.days;
        Fog.reveal('you', dam.x, dam.y, dam.l, 4);
        Turn.news(t.text, { n: t.days }, 'link');
        GameEvents.emit('tide', { day: G.sea.due });
      } else if (G.sea.due && G.day >= G.sea.due) { G.sea.by = 'regent'; Links.apply(t.link); Turn.news(t.done, {}, 'link'); }
    },
    tide() { return on() && G.sea.due && !Links.done(def().tide.link) ? { day: G.sea.due, days: G.sea.due - G.day, link: def().tide.link } : null; },
    preview() {
      const t = def() && def().tide; if (!t || Links.done(t.link)) return null;
      const k = Links.def(t.link), L = World.build.layers[0]; let tiles = 0;
      for (const v of L.t) if (v === T_SHALLOW) tiles++;
      const lost = (k.leave || []).map((id) => G.objects[id]).filter((o) => o && World.rule(o).worth).map((o) => (o.t === 'mine' ? RES[o.res].working : o.name || World.rule(o).name));
      // what comes up again under the same name is not lost (the town that stood in the water)
      const back = (k.things || []).map((o) => o.name);
      return { link: k.id, tiles, lost: lost.filter((n) => !back.includes(n)), joins: t.joins || [], wrecks: (k.things || []).filter((o) => o.t === 'wreck').length };
    }
  };
})();

Object.assign(Visits, {
  // a ship for this hero; for whoever has one the harbour is a quay
  harbour(h, o, choice) {
    if (h.side !== 'you') return { ok: true, say: '', params: {} };
    if (h.ship) return { ok: true, say: 'A quay with real steps. Here a ship opens and folds without any oil.', params: {} };
    const { gold, timber } = SEA.price, short = Economy.short('you', SEA.price);
    if (choice !== 'fold') return { ok: true, ask: { text: 'No wind, no tide, and still they build ships here: out of his old forms, folded and waxed. Paper is light, so it goes where the light is.', params: {}, options: [{ id: 'fold', name: 'A ship: {gold} gold, {n} timber', params: { gold, n: timber }, ok: !short }] } };
    if (short) return Economy.refuse('you', short);
    Economy.pay('you', SEA.price);
    h.ship = true; (o.by = o.by || []).push(h.id);
    GameEvents.emit('ship', { hero: h.id });
    return { ok: true, say: 'Folded along the dotted line. {name} carries it under one arm: it opens on any shore, and folds up again on the next.', params: { name: Heroes.name(h) }, got: { ship: 1, plan: 'ship' } };
  },
  sealamp(h, o) {
    if (h.side === 'regent') {
      if (o.owner !== 'you') return { ok: true, say: '', params: {} };
      o.owner = 'regent'; Fog.touch();
      Turn.news('{name} has put out a sea lamp: "Unnecessary. I can see the form perfectly well."', { name: Heroes.name(h) }, 'loss');
      GameEvents.emit('captured', { id: o.id, t: o.t, side: 'regent', from: 'you' });
      return { ok: true, say: '', params: {} };
    }
    if (o.owner === 'you') return { ok: true, say: 'It burns. Round it the sea costs half the oil.', params: {} };
    if (h.oil + 1e-9 < SEA.light) return { ok: false, why: 'To light it takes {n} oil. Choose the lamp once more tomorrow.', params: { n: SEA.light }, go: { screen: 'hero', hero: h.id } };
    h.oil -= SEA.light; o.owner = 'you'; o.lit = 1; Fog.touch();
    GameEvents.emit('captured', { id: o.id, t: o.t, side: 'you', from: 'regent' });
    return { ok: true, say: 'The lamp is lit out of your own: {n} oil. Round it the sea costs your ships half.', params: { n: SEA.light }, got: { lamp: 1 } };
  },
  stopgap(h, o, choice) { return Links.visit(h, o, choice); },
  crate(h, o) { return this.pile(h, o); },
  // a message; it may show a place on the map (`to`: { x, y, r })
  bottle(h, o) {
    Fights.removeThing(o);
    if (h.side !== 'you') { Economy.give(h.side, { gold: SEA.bottle }); return { ok: true, say: '', params: {} }; }
    if (o.to) { Fog.reveal('you', o.to.x, o.to.y, 0, o.to.r || 5); return { ok: true, say: o.text, params: {}, got: { plan: 'page', seen: 1 } }; }
    Economy.give('you', { gold: SEA.bottle });
    return { ok: true, say: o.text, params: {}, also: { say: '+{n} {res}', params: { n: SEA.bottle, res: RES.gold.name } }, got: { gold: SEA.bottle, plan: 'page' } };
  },
  mast(h, o) { return { ok: true, say: h.side === 'you' ? o.text || 'Somebody\'s ship. The best part of it is down there.' : '', params: {} }; },
  attic(h, o, choice) { return this.village(h, o, choice); },
  wreck(h, o) {
    if ((o.by || []).length) return { ok: false, why: 'Somebody has been here with a wheelbarrow.', params: {}, go: { screen: 'map', hero: h.id } };
    o.by = ['you', 'regent']; o.state = 'done';
    const res = o.res || 'copper', got = { gold: SEA.wreck.gold, [res]: SEA.wreck.n };
    Economy.give(h.side, got);
    return { ok: true, say: 'Three winters under water, and everything in it is dry.', params: {}, got };
  },
  // whoever sits down beside it for a moment is awake afterwards
  sleeper(h, o) {
    o.by = o.by || [];
    if (o.by.includes(h.id)) return this.used('It is asleep. {name} has sat here once already and knows how warm it is.', { name: Heroes.name(h) }, h);
    o.by.push(h.id);
    if (h.side !== 'you') return { ok: true, say: '', params: {} };
    const n = Heroes.gainXp(h, 600); h.glow = Heroes.glowMax(h);
    return { ok: true, say: o.text || '+{n} experience', params: { n }, got: { xp: n } };
  }
});
