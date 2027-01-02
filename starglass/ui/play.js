'use strict';

// Starglass — the running mission on the map: a tap becomes a way, a way becomes a walk (Heroes.move), its end a visit, a
// fight or a meeting; the end of the day and the Regent's turn. The rules are in sim/, the picture in MapView, the panels in
// ui/hud.js. Used by game.js, ui/.
//   Play.start({ mission, difficulty }) · load(slot) · leave() · on → is a mission on the screen · busy → nobody may act now
//   select(heroId, look) · tap(hit) · go() · endDay(sure) · sync() · todo() → what is left to do today, [{ hero | castle | open (a window), text, … }]
//   look(x, y, l, smooth) → the map shows this place, on its layer (render/layers.js); everything that leads somewhere goes through it

const Play = (() => {
  const VIEW_T = { mine: 'working', guards: 'guard', keeper: 'tower' };   // names of the rules → names of the pictures
  const TALKS = ['sign', 'tower', 'keeper', 'person', 'council', 'captive', 'find', 'link', 'twin', 'page', 'siegecamp', 'snowmen'];   // their words stand in a window until read
  let on = false, busy = null, sel = null, way = null, seen = null, view = [], skip = false, result = null;

  const mine = () => G.heroes.filter((h) => h.side === 'you');
  const home = () => G.castles.filter((c) => c.side === 'you');
  const hero = () => (sel ? World.hero(sel) : null);
  const canAct = () => on && !busy && !G.over && !Layers.busy;

  // ---- what MapView draws ----
  function lookOf() {
    const by = {};
    for (const t of MISSIONS[G.mission].things) if (t.id) by[t.id] = t;
    const list = G.castles.map((c) => ({ id: c.id, t: 'castle', x: c.x, y: c.y, l: c.l, owner: c.side, name: c.name, style: (by[c.id] || {}).style || (by[c.id] && (by[c.id].owner || by[c.id].side) === 'you' ? 'observatory' : 'regency') }));
    for (const id in G.objects) { const o = G.objects[id]; list.push({ ...o, t: VIEW_T[o.t] || o.t, owner: o.owner || (o.t === 'mine' ? null : undefined), lit: undefined }); }
    return list;
  }
  const fogOf = (l = MapView.l || 0) => Layers.fog(l);
  // the view goes to a place, through the ice when it lies on the other layer
  function look(x, y, l = MapView.l, smooth) { if (l !== MapView.l) Layers.show(l, x, y); else MapView.centre(x, y, smooth); }
  // the other layer is on the screen: its fog, and the marks of the way that lie there
  addEventListener('layer', () => { if (!on) return; seen = fogOf(); HUD.refresh(); });
  function people() {
    view = G.heroes.map((h) => { const old = view.find((v) => v.id === h.id); return Object.assign(old || { id: h.id, who: h.who, side: h.side, facing: 1 }, { x: h.x, y: h.y, l: h.l }); });
    return view;
  }
  // the whole picture again after something has changed
  function sync() {
    if (!on) return;
    seen = fogOf();
    MapView.update({ things: lookOf(), heroes: people(), seen });
    if (sel && !hero()) { sel = null; way = null; }
    if (!sel && mine().length) sel = mine()[0].id;
    HUD.refresh();
  }

  // ---- begin and leave ----
  function enter(first) {
    on = true; busy = null; sel = null; way = null; aim = null; view = []; result = null; asked.clear();
    UI.clear(); UI.hold = false;
    document.body.classList.add('playing');
    const h = mine()[0] || home()[0], l = h ? h.l : 0;
    MapView.open({ canvas: document.getElementById('map'), build: World.build, l, things: lookOf(), heroes: people(), seen: fogOf(l),
      on: { tap, info, hover, camera() {}, keys: () => !UI.busy && !busy } });
    HUD.open();
    fit();
    if (h) MapView.centre(h.x + 3, h.y - 1);
    if (mine()[0]) select(mine()[0].id); else sync();
    Guide.start(first);
    levels();
  }
  function start(o) { Turn.newGame({ ...o, seed: o.seed || 1 + Math.floor(Math.random() * 1e6) }); Save.write('week'); Save.write('day'); enter(true); }
  function load(slot) { const r = Save.read(slot); if (r.ok) enter(false); return r; }
  function leave() { if (!on) return; on = false; UI.clear(); UI.hush(); UI.hold = false; HUD.close(); Guide.stop(); MapView.close(); document.body.classList.remove('playing'); StartScreen.open(); }

  // the farthest zoom still covers the screen: a small map shows no empty rim
  function fit(e) {
    if (!on || !World.w) return;
    const least = clamp(Math.max(innerWidth / (World.w * TILE), innerHeight / (World.h * TILE)), ZOOM_MIN, ZOOM_MAX);
    if (MapView.zoom < least - 1e-4) MapView.setZoom(least, e && e.type === 'wheel' ? e.clientX : undefined, e && e.type === 'wheel' ? e.clientY : undefined);
  }

  // ---- heroes and ways ----
  function select(id, go) {
    const h = World.hero(id);
    if (!h || h.side !== 'you') return;
    sel = id; way = null; aim = null;
    MapView.trail(null); MapView.ring(null);
    if (go) look(h.x, h.y, h.l, true);
    if (h.path) plan(h.path.x, h.path.y, true, h.path.l);
    sync();
  }
  const stepsFrom = (h, steps) => [{ x: h.x, y: h.y, l: h.l, day: 1 }].concat(steps.map((s) => ({ x: s.x, y: s.y, l: s.l === undefined ? h.l : s.l, day: s.day + 1 })));
  // the way to a place: the trail, the ring and the card; quiet = no word when there is none
  function plan(x, y, quiet, l) {
    const h = hero();
    if (!h) return false;
    if (l === undefined) l = h.l;
    const p = Path.find(h, x, y, l);
    if (!p || !p.steps.length) {
      way = null; h.path = null;
      MapView.trail(null); MapView.ring(null); HUD.refresh();
      if (!quiet && !(h.x === x && h.y === y && h.l === l)) UI.toast(UiSea.noWay(h, x, y) || tr(!Fog.seen('you', x, y, l) ? 'Nobody has been there yet. Walk to the edge of the known land first.' : l === h.l ? 'No way leads there.' : l ? 'That is under the ice, and no open ring you know leads down to it.' : 'That is above the ice, and no open ring you know leads up to it.'), 'no');
      return false;
    }
    const last = p.steps[p.steps.length - 1];
    if (!quiet && p.shut) closed(p.shut);
    way = { ...p, x, y, l, at: last };
    h.path = { x, y, l };
    MapView.trail(stepsFrom(h, p.steps));
    MapView.ring({ x, y, l, thing: thingAt(x, y, l) });
    HUD.refresh();
    return true;
  }
  const thingAt = (x, y, l) => lookOf().find((o) => o.x === x && o.y === y && (o.l || 0) === l) || null;
  // the way meets ground that is closed on the day he would come there (Path.find: shut)
  function closed(s) { UI.toast(tr('The ice will not hold on day {day}.', { day: s.day }), 'no'); }
  // the way to a place somebody spoke of, with the hero and the place on the screen
  function show(o) {
    const h = hero(), l = o.l || 0, p = h && Fog.seen('you', o.x, o.y, l) && Path.find(h, o.x, o.y, l), here = h && h.x === o.x && h.y === o.y && h.l === l;
    touched = null;
    if (!p || !p.steps.length) {
      // no way yet: at least the place itself, with its ring
      drop(); look(o.x, o.y, l, true);
      MapView.ring({ x: o.x, y: o.y, l, thing: thingAt(o.x, o.y, l) });
      if (h && !here) UI.toast(tr('It is here. The way there is not known yet: walk towards it.'), 'no');
      return;
    }
    // both on the screen when they fit, else the place: the trail leads to it
    const far = l !== h.l || Math.abs(h.x - o.x) * TILE * MapView.zoom > innerWidth * 0.7 || Math.abs(h.y - o.y) * TILE * MapView.zoom > innerHeight * 0.55;
    if (far) look(o.x, o.y, l); else look((h.x + o.x) / 2, (h.y + o.y) / 2, l);
    plan(o.x, o.y, false, l);
  }
  // a spell of the map (sim/spells/mapspells.js): the Beacon works at once, the lamp asks where it should float (`aim`)
  let aim = null;
  function cast(heroId, id) {
    if (!canAct()) return;
    if (sel !== heroId) select(heroId);
    if (id === 'guidingLamp') { drop(); aim = id; HUD.refresh(); return; }
    done(MapSpells.cast(hero(), id));
  }
  function done(r) {
    UI.toast(UiParts.say(r), r.ok ? 'good' : 'no');
    if (!r.ok) return;
    aim = null; drop(); sync();
    if (hero()) look(r.x, r.y, hero().l, true);
  }
  function drop() { aim = null; way = null; if (hero()) hero().path = null; MapView.trail(null); MapView.ring(null); HUD.refresh(); }

  // the ground under the last touch: a tall figure also covers the land behind it
  let touched = null;
  addEventListener('pointerdown', (e) => { touched = [e.clientX, e.clientY]; }, true);
  function behind(h) {
    if (!touched || h.l !== MapView.l) return null;
    const [ox, oy] = MapView.toScreen(0, 0), k = TILE * MapView.zoom, x = Math.round((touched[0] - ox) / k), y = Math.round((touched[1] - oy) / k);
    // he stands right before a thing: a touch on its foot, behind his hat, means the thing
    return (y < h.y - 1 || x !== h.x || (y === h.y - 1 && World.objectAt(x, y, h.l))) && x >= 0 && y >= 0 && x < World.w && y < World.h ? { x, y, kind: 'ground', id: null, thing: null } : null;
  }
  function tap(hit) {
    if (UI.busy || !on) return;
    if (busy) { if (busy === 'regent') skipDay(); return; }
    if (G.over || Layers.busy) return;
    HUD.fold();
    if (aim) { if (hit.l !== hero().l) { UI.toast(tr('{name} is on the other side of the ice.', { name: UiParts.name(hero()) }), 'no'); return; } done(MapSpells.cast(hero(), aim, { x: hit.x, y: hit.y })); return; }
    if (hit.kind === 'hero' && hit.id === sel) hit = behind(hero()) || hit;
    const h = hero(), own = hit.kind === 'hero' && World.hero(hit.id) && World.hero(hit.id).side === 'you' ? World.hero(hit.id) : null;
    if (own && (!h || own === h)) { if (!h) select(own.id); else UI.open('hero', { hero: own.id }).then(sync); return; }
    const c = hit.thing && hit.thing.t === 'castle' ? World.castle(hit.id) : null;
    if (c && c.side === 'you' && (!h || (h.x === c.x && h.y === c.y && h.l === c.l))) { openCastle(c.id); return; }
    if (!h) { UI.toast(tr('Choose a hero first, or hire one in the castle.'), 'no'); return; }
    if (way && way.x === hit.x && way.y === hit.y && way.l === hit.l) { go(); return; }
    // the thing he stands at already: it is visited again, no step needed
    if (hit.thing && hit.x === h.x && hit.y === h.y && hit.l === h.l && G.objects[hit.id]) { visited(h, hit.id, Heroes.visit(h, G.objects[hit.id])).then(() => { sync(); levels(); ending(); }); return; }
    plan(hit.x, hit.y, false, hit.l);
  }
  function info(hit) { if (on && !busy && !UI.busy) { const t = hit.id && (World.castle(hit.id) || World.hero(hit.id) || G.objects[hit.id]); if (t || hit.kind === 'ground') UI.open('what', { id: t ? t.id : null, x: hit.x, y: hit.y, l: hit.l }); } }
  function hover(hit) { HUD.hover(on && !busy && hit && hit.kind !== 'ground' ? hit : null); }

  // ---- the walk ----
  // the hero of the rules is there at once; the picture follows and lifts the fog step by step
  function walkPicture(h, from, tiles) {
    return new Promise((done) => {
      const v = view.find((q) => q.id === h.id);
      if (!v || !tiles.length) { done(); return; }
      const r = Heroes.sight(h), lift = (cx, cy) => {
        let fresh = false;
        for (let y = Math.max(0, cy - r); y <= Math.min(World.h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(World.w - 1, cx + r); x++) {
          const i = y * World.w + x;
          if (seen[i] < 2 && (x - cx) ** 2 + (y - cy) ** 2 <= (r + 0.4) ** 2) { seen[i] = 2; fresh = true; }
        }
        if (fresh && h.side === 'you') MapView.update({ seen });
      };
      let last = '', going = true;
      const watch = () => {
        if (!going || v.px === undefined) { if (going) requestAnimationFrame(watch); return; }
        const x = Math.floor(v.px / TILE), y = Math.floor(v.py / TILE);
        if (x + ':' + y !== last) { last = x + ':' + y; if (h.side === 'you') lift(x, y); follow(v.px / TILE, v.py / TILE); }
        requestAnimationFrame(watch);
      };
      const end = () => { if (!going) return; going = false; clearTimeout(late); delete v.px; delete v.py; v.walk = 0; v.x = h.x; v.y = h.y; v.l = h.l; done(); };
      // a hidden page draws nothing: the game goes on all the same
      const late = setTimeout(end, tiles.length * HERO_STEP_MS + 1500);
      MapView.walk(h.id, [{ x: from.x, y: from.y, l: from.l, day: 1 }].concat(tiles.map((t) => ({ ...t, day: 1 }))), end);
      requestAnimationFrame(watch);
    });
  }
  // the map goes along when the walker comes near the edge of the screen
  function follow(x, y) {
    const [sx, sy] = MapView.toScreen(x, y), mx = innerWidth * 0.2, my = innerHeight * 0.24;
    if (sx < mx || sx > innerWidth - mx || sy < my || sy > innerHeight - my) MapView.centre(x, y, true);
  }
  // what a call of the rules moved: { hero: [tiles in order] }
  function recorded(fn) {
    const log = {}, f = GameEvents.on('moved', (e) => { (log[e.hero] = log[e.hero] || []).push({ x: e.x, y: e.y, l: e.l, seen: Fog.inSight('you', e.x, e.y, e.l) }); });
    try { return { r: fn(), log }; } finally { GameEvents.off('moved', f); }
  }

  async function go() {
    const h = hero();
    if (!canAct() || !h || !way) return;
    const w = way, from = { x: h.x, y: h.y, l: h.l };
    if (h.oil + 1e-9 < w.steps[0].cost) { UI.toast(tr('{name} has too little oil for the next step. A new day brings more.', { name: UiParts.name(h) }), 'no'); return; }
    if (h.l !== MapView.l) look(h.x, h.y, h.l);
    busy = 'walk'; UI.hold = true; way = null;
    HUD.refresh();
    const { r, log } = recorded(() => Heroes.move(h, w.steps));
    MapView.ring(null);
    await walkPicture(h, from, log[h.id] || []);
    MapView.trail(null);
    busy = null;
    if (!on) return;
    if (r.end !== 'oil' && r.end !== 'seen') h.path = null;
    sync();
    await arrive(h, r);
    UI.hold = false;
    if (!on) return;
    sync();
    // the rest of the way stays on the map for tomorrow
    if (World.hero(h.id) && h.path && sel === h.id) plan(h.path.x, h.path.y, true, h.path.l);
    levels();
    ending();
  }
  async function arrive(h, r) {
    if (r.end === 'oil' && r.wait) UI.toast(tr('{name} waits here for the ice.', { name: UiParts.name(h) }), 'good');
    else if (r.end === 'oil') UI.toast(tr('The oil of today is used up. {name} goes on tomorrow.', { name: UiParts.name(h) }));
    else if (r.end === 'seen') UI.toast(tr('{name} is in sight.', { name: UiParts.name(World.hero(r.hero)) }), 'no');
    else if (r.end === 'meet') await UI.open('meet', { a: h.id, b: r.hero });
    else if (r.end === 'fight') await FightFlow.attack(h, r.fight);
    else if (r.end === 'visit') { if (World.castle(r.thing)) { told(r.visit); await openCastle(r.thing); } else await visited(h, r.thing, r.visit); }
  }

  // the answer of a place: a short line, a card or a question
  function told(v) { if (v && (v.say || v.why)) UI.toast(UiParts.say(v), v.ok ? 'good' : 'no'); }
  async function visited(h, id, v, t) {
    if (!v) return;
    const o = G.objects[id] || UiSea.gone(id), kind = t || (o && o.t), name = o && UiThing.name(o);
    if (kind === 'citygate' && v.ok) { await UI.open('gate', { gate: id }); sync(); return; }      // its window does all by itself (ui/siege.js)
    while (v && v.ok && v.ask) {
      const choice = await UI.open('visit', { hero: h.id, thing: id, ask: v.ask, kind });
      if (choice === undefined) return;
      v = Heroes.visit(h, G.objects[id], choice);
    }
    if (!v) return;
    if (v.ok && (v.got && (v.got.artifact || v.got.spell || v.got.plan) || (TALKS.includes(kind) && v.say) || UiSea.talks(kind, v))) await UI.open('found', { visit: v, kind, name, thing: id });
    else told(v);
    sync();
    // a deed below has changed the land above: the view goes there and comes back (render/layers.js), and all else waits
    while (on && Layers.busy) await new Promise((r) => setTimeout(r, 80));
    if (on) HUD.refresh();
  }
  function openCastle(id, args = {}) { return UI.open('castle', { castle: id, tab: null, show: null, ...args }).then(sync); }

  // open levels of the player's heroes, one after the other
  const asked = new Set();
  function levels() {
    for (const h of mine()) {
      const last = h.offers.length ? h.offers[h.offers.length - 1].level : 0;
      if (!last || asked.has(h.id) || h.later === last) continue;
      asked.add(h.id);
      UI.queue('level', { hero: h.id }).then(() => { asked.delete(h.id); sync(); if (World.hero(h.id) && h.offers.length && h.later !== last) levels(); });
    }
  }

  // ---- the end of the day ----
  // what could still be done: [{ hero | castle, text }]
  function todo() {
    const list = [], bare = home().find((c) => CastleAdvice.lead(c));
    if (bare) list.push({ castle: bare.id, tab: 'tavern', warn: true, text: tr('You have no hero now. {name} waits in the tavern.', { name: tr(HEROES[CastleAdvice.lead(bare)].name) }) });
    list.push(...UiSiege.evening());
    // whoever stands on ice that breaks tomorrow is told first
    for (const h of mine()) { const w = Thaw.warn(h); if (w) list.push({ hero: h.id, warn: true, text: tr(w.text, UiParts.trParams(w.params)) }); }
    for (const h of mine()) {
      if (h.oil < IDLE_OIL) continue;
      const reach = Path.flood(h, h.oil), near = (o) => { let v = reach(o.x, o.y, o.l || 0); for (let d = 0; d < 9 && o.guard; d++) v = Math.min(v, reach(o.x + d % 3 - 1, o.y + Math.floor(d / 3) - 1, o.l || 0)); return v; };
      let best = null;
      if (h.path) best = { name: null, oil: 0 };
      else for (const id in G.objects) {
        const o = G.objects[id], used = o.by && (o.by.includes ? o.by.includes(h.id) || o.by.includes('you') : o.by[h.id] === G.day);
        if (!World.rule(o).worth || o.owner === 'you' || used || !Fog.knows('you', o) || (o.t === 'dwelling' && !o.pool) || (o.t === 'shrine' && h.spells.includes(o.spell))) continue;
        if (Fights.guarded(h, o) && Heroes.power(h) < Fights.guess(h, o) * 1.1) continue;
        const v = near(o);
        if (v <= h.oil && (!best || v < best.oil)) best = { name: UiThing.name(o), oil: v, x: o.x, y: o.y, l: o.l || 0 };
      }
      if (best) list.push({ hero: h.id, x: best.x, y: best.y, l: best.l, text: best.name ? tr('{hero} has {n} oil left; near by: {name}.', { hero: UiParts.name(h), n: Math.floor(h.oil), name: best.name }) : tr('{hero} has {n} oil left and is on the way.', { hero: UiParts.name(h), n: Math.floor(h.oil) }) });
    }
    for (const c of home()) { const m = CastleAdvice.buy(c), b = !c.builtToday && CastleAdvice.build(c) || m && m.id; if (b) list.push({ castle: c.id, text: tr('{castle} can build today: {name}.', { castle: tr(c.name), name: tr(BUILDINGS[b].name) }) }); }
    return list;
  }
  async function endDay(sure) {
    if (!canAct()) return;
    if (!sure) {
      const list = todo();
      if (list.length) {
        const a = await UI.open('evening', { list });
        if (a !== 'end') { const it = list[+a]; if (it) { if (it.open) UI.open(it.open, { gate: it.gate }).then(sync); else if (it.hero) { select(it.hero, true); if (it.x !== undefined) show(it); } else openCastle(it.castle, { tab: it.tab || 'build' }); } return; }
        if (!canAct()) return;
      }
    }
    await regentTurn();
  }
  function skipDay() { skip = true; }
  // what is told while the Regent moves waits for the morning: one line over the map, or a window when there is more
  let heard = [], taken = [];
  function hear(n) { if (busy !== 'regent') return false; heard.push(n); return true; }
  GameEvents.on('captured', (e) => { if (busy === 'regent' && e.t === 'castle' && e.from === 'you') taken.push(e.id); });
  const breath = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 50); });

  async function regentTurn() {
    aim = null;
    busy = 'regent'; skip = false; UI.hold = true; heard = []; taken = [];
    UI.evening();
    MapView.trail(null); MapView.ring(null); way = null;
    HUD.refresh();
    GameEvents.emit('hisTurn');
    const it = Turn.endDaySteps(), was = G.day, eye = { l: MapView.l, x: MapView.cam.x / TILE - 0.5, y: MapView.cam.y / TILE - 0.5 };
    let answer, t0 = performance.now(), news = null;
    const f = GameEvents.on('dayEnd', (e) => { news = e; });
    for (;;) {
      const from = {};
      for (const h of G.heroes) from[h.id] = { x: h.x, y: h.y, l: h.l };
      const { r, log } = recorded(() => it.next(answer));
      answer = undefined;
      if (r.done || !on) break;
      for (const id in log) {
        const h = World.hero(id), shown = log[id].filter((p) => p.seen);
        if (h && shown.length && !skip) await watchCaptain(h, from[id], log[id]);
      }
      if (r.value.t === 'fight') { sync(); answer = await FightFlow.defend(r.value.fight); }
      if (r.value.t === 'fought') sync();
      if (performance.now() - t0 > SLICE_MS) { await breath(); t0 = performance.now(); }
    }
    GameEvents.off('dayEnd', f);
    busy = null;
    if (!on) return;
    // a captain was shown on the other side of the ice: back to where the player was
    if (MapView.l !== eye.l) look(eye.x, eye.y, eye.l);
    sync();
    if (G.day > was && !G.over) dawn(news);
    UI.hold = false;
    const h = hero();
    if (h && h.path) plan(h.path.x, h.path.y, true, h.path.l);
    levels();
    ending();
  }
  async function watchCaptain(h, from, tiles) {
    // only the part of the walk the player can see
    const i = tiles.findIndex((p) => p.seen), part = tiles.slice(i), at = i ? tiles[i - 1] : from, v = view.find((q) => q.id === h.id);
    if (!v) people();
    look(part[0].x, part[0].y, part[0].l, true);
    MapView.update({ heroes: view });
    await Promise.race([walkPicture(h, at, part), new Promise((r) => setTimeout(r, REGENT_WALK_MS + 400))]);
    people(); MapView.update({ heroes: view });
  }
  function dawn(e) {
    const got = (e && e.income) || {}, gains = RESOURCES.filter((r) => got[r]).map((r) => tr('+{n} {res}', { n: fmtNum(got[r]), res: tr(RES[r].name) })).join(', ');
    // a castle taken in the night and taken back the same night is only a line of the news
    const lost = taken.filter((id) => World.castle(id).side !== 'you');
    heard = UiSiege.dawn(heard);
    if (lost.length) UI.queue('lostCastle', { castle: lost[lost.length - 1], news: heard }).then((a) => { if (a === 'show') { const c = World.castle(lost[lost.length - 1]); show(c); } });
    else if (heard.length > 1) UI.queue('news', { news: heard });
    else if (heard.length) UI.news(UiParts.news(heard[0]));
    if ((G.day - 1) % WEEK === 0) UI.queue('week', { income: got }).then(sync);
    else UI.toast(gains ? tr('Day {day}.', { day: G.day }) + ' ' + gains : tr('Day {n}', { n: G.day }), gains ? 'good' : '');
  }
  // the mission is over: the last window
  function ending() {
    if (!on || !G.over || result) return;
    result = Turn.result();
    Campaign.record(result);
    if (result.over === 'won') Save.finish();
    UI.queue('over', { result }).then((a) => { if (a === 'week') load('week'); else if (a === 'again') start({ mission: G.mission, difficulty: G.difficulty, carry: Campaign.carry(G.mission) }); else { const next = a === 'next' && Campaign.next(G.mission); leave(); if (next) Campaign.brief(next); } });
  }

  // the nearest working of a kind that is not the player's yet
  function findMine(res) {
    const h = hero() || home()[0], list = Object.values(G.objects).filter((o) => o.t === 'mine' && o.res === res && o.owner !== 'you' && Fog.knows('you', o));
    list.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    if (!list.length) { UI.toast(tr('No free {name} is known yet. Scout the land, or trade on the Market Steps.', { name: tr(RES[res].working) }), 'no'); return; }
    look(list[0].x, list[0].y, list[0].l, true);
    MapView.ring({ x: list[0].x, y: list[0].y, l: list[0].l, thing: lookOf().find((o) => o.id === list[0].id) });
  }

  return { start, load, leave, fit, look, select, tap, info, plan, show, cast, drop, go, endDay, skipDay, hear, sync, todo, visited, openCastle, levels, ending, findMine, mine, home, hero, canAct,
    get on() { return on; }, get busy() { return busy; }, get way() { return way; }, get aim() { return aim; }, get sel() { return sel; }, get touched() { return touched; } };
})();
