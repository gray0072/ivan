'use strict';

// Starglass — the words of every window, without a browser: on day 1 and in the middle of a game each window is asked for its
// HTML with every kind of argument. No undefined, NaN, open {name} or empty button, and every word goes through tr (tr is
// marked here; a word outside the marks would never be translated). The HUD and the look are tools/ui-tour.js.
const fs = require('fs'), path = require('path');
const world = require('../testworld'), play = require('../botplayer');

const CODE = `(() => {
  const errors = new Set(), seen = new Set();
  const bare = (s) => { let o; do { o = s; s = s.replace(/\\u27e6[^\\u27e6\\u27e7]*\\u27e7/g, ' '); } while (o !== s); return s; };
  function text(where, s) {
    if (/undefined|\\bNaN\\b|\\bnull\\b|\\[object|Infinity/.test(s)) errors.add(where + ': ' + s.slice(0, 90));
    if (/\\{\\w+\\}/.test(s)) errors.add(where + ', open parameter: ' + s.slice(0, 90));
    const left = bare(s).replace(/&\\w+;|&#\\d+;/g, ' ').match(/[A-Za-z]{2,}/);
    if (left) errors.add(where + ', not through tr: "' + left[0] + '" in ' + s.slice(0, 90));
  }
  function html(where, h) {
    // a page of the day book is one text over several lines, with a hole in it
    h = h.replace(/<div class="leaf"[\\s\\S]*?<\\/div>/g, (m) => { text(where, m.replace(/<[^>]*>/g, ' ')); return ''; });
    for (const m of h.matchAll(/ (?:aria-label|title)="([^"]*)"/g)) { text(where, m[1]); if (!m[1].trim()) errors.add(where + ': empty label'); }
    for (const m of h.matchAll(/<button([^>]*)>([\\s\\S]*?)<\\/button>/g)) if (!/aria-label="[^"]/.test(m[1]) && !m[2].replace(/<[^>]*>/g, '').trim() && !/aria-label="[^"]/.test(m[2])) errors.add(where + ': a button without a name: ' + m[0].slice(0, 90));
    for (const t of h.replace(/<[^>]*>/g, '\\n').split('\\n')) if (t.trim()) text(where, t);
    for (const m of h.matchAll(/(?:<h3>|<b>|<p>|<td>|<small>)\\s*(?=<\\/(?:h3|b|p|td|small)>)/g)) errors.add(where + ': empty ' + m[0]);
  }
  function win(name, args = {}) {
    const d = UI.defs[name], where = name + (args.tab ? '.' + args.tab : '');
    try { if (d.title) { const t = d.title(args); text(where, t); if (!t.trim()) errors.add(where + ': no title'); } if (d.head) html(where, d.head(args)); html(where, d.html(args)); } catch (e) { errors.add(where + ' threw: ' + e.message + ' ' + String(e.stack).split('\\n')[1]); }
    seen.add(name);
  }
  function all() {
    const h = Play.mine()[0], c = Play.home()[0];
    for (const n of ['title', 'help', 'pause', 'income', 'sky', 'plans', 'tasks']) win(n);
    if (World.depth > 1) { win('links'); for (const l of [0, 1]) win('what', { x: 20, y: 20, l }); for (const k of UiLinks.open()) for (const l of [0, 1]) text('card', UiLinks.through({ x: 18, y: 55, l })); }
    if (Sea.on()) sea(h);
    if (Treaty.on()) { win('treaty'); for (const f of [true, false]) { Settings.data.treatyFolded = f; html('treaty panel', TreatyPanel.html()); } }
    if (G.siege) siege();
    campaign(h);
    for (const m of RELEASED) if (MISSIONS[m] && MISSIONS[m].things) win('briefing', { mission: m });
    win('sure', { text: 'The mission begins again on day 1. The automatic saves of this game are written over.', yes: 'Begin again' });
    win('saves', { load: true }); Save.write('own1'); win('saves', { load: true }); win('saves', { load: false });
    for (const u in UNITS) win('unit', { unit: u });
    for (const o of Object.values(G.objects)) win('what', { id: o.id });
    for (const o of G.castles.concat(G.heroes)) win('what', { id: o.id });
    win('what', { x: 1, y: 1 }); win('what', { x: 20, y: 20 });
    for (const over of ['won', 'lost']) for (const lamps of [1, 3]) win('over', { result: { over, day: 30, lost: 1200, fights: 5, lamps: over === 'won' ? lamps : 0, cheated: lamps === 1 } });
    win('week', { income: { gold: 500, timber: 2 } }); win('evening', { list: Play.todo() });
    const news = [{ kind: 'regent', text: '{name} is on the way home.', params: { name: 'Captain Hedda Crane' } }, { kind: 'loss', text: '{name} has taken {place}.', params: { name: 'The Regent', place: 'Vesper Height' } }];
    win('news', { news }); for (const g of G.castles) win('lostCastle', { castle: g.id, news });
    if (c) { for (const b in BUILDINGS) text('castle.text', CastleText.build(c, b)); for (const tab of Object.keys(CastleTabs)) if (tab !== 'deal') win('castle', { castle: c.id, tab, want: 'glass', from: 'gold' }); }
    if (!h) return;
    for (const tab of ['army', 'gear', 'spells']) win('hero', { hero: h.id, tab }); for (const ability in HERO_ABILITIES) win('hero', { hero: h.id, ability });
    for (const k in ARTIFACTS) win('found', { visit: { ok: true, say: 'A Clear Window', got: { artifact: k } }, kind: 'chest' });
    for (const k in SPELLS) win('found', { visit: { ok: true, say: 'A Clear Window', got: { spell: k } }, kind: 'shrine' });
    for (const o of Object.values(G.objects)) if (o.t === 'guards') { const F = Fights.setup(h, o); for (const hand of [true, false]) win('fight', { F, hero: h.id, hand }); if (!Army.isEmpty(h.army)) { const B = Fights.begin(F); win('fought', { F, R: Battle.auto(deepCopy(B)), side: 'att', redo: true }); } }
    const his = G.heroes.find((k) => k.side === 'regent'), town = c && !Army.isEmpty(c.garrison) && c;
    if (his && town) win('fight', { F: Fights.setup(his, town), defend: true, hand: true });
    const other = Play.mine()[1]; if (other) win('meet', { a: h.id, b: other.id });
    if (h.offers.length) win('level', { hero: h.id });
  }
  // a city under siege: the panel, the city, each gate, the evening of a storm; then the same city in a bad way: a gate broken, one on its hinges, a
  // hero in it, a lamp out, a work pulled down, a captain in the streets, the masons done
  function siege() {
    if (G.siege.broke) { win('relief'); return; }
    if (!Siege.on()) return;
    const save = JSON.stringify(G), h = Play.mine()[0], look = () => {
      for (const f of [true, false]) { Settings.data.siegeFolded = f; html('siege panel', SiegePanel.html()); }
      win('city'); for (const id in G.siege.gates) { win('gate', { gate: id }); win('what', { id }); } win('evening', { list: UiSiege.evening() }); html('income', UI.defs.income.html());
      for (const p of Siege.storms()) { if (p.kind !== 'storm') continue; const F = Siege.fight(World.hero(p.hero), p); for (const hand of [true, false]) win('fight', { F, defend: true, hand }); for (const winner of ['att', 'def']) win('fought', { F, R: { winner, lost: { att: [], def: [] } }, side: 'def', redo: true }); }
    };
    look();
    const S = G.siege, W = Siege.data().works; S.gates.noon.worn = 1; S.gates.four.open = true; S.gates.four.watch = Army.empty(); G.objects.yard.owner = 'regent'; G.objects.lane.state = 'down'; delete G.objects.lane.owner;
    if (h) { const o = G.objects.four; h.x = o.x; h.y = o.y; World.touch(); } look();
    for (const p of Siege.storms()) p.due = G.day; look();
    S.job = G.day; if (h) { h.x = G.objects.noon.x; h.y = G.objects.noon.y; } const p = Siege.storms()[0], c = Play.home()[0]; if (p && c) Object.assign(p, { kind: 'inside', target: { castle: c.id, x: c.x, y: c.y } }); look();
    Economy.stock('you').gold = 0; Economy.stock('you').timber = 0; S.job = 0; look();
    G = JSON.parse(save); World.touch();
  }
  // the sea (ui/sea.js): the chip and its window with the dam unknown, held, counted and his own; water with and without a ship, a way over it
  function sea(h) {
    const T = MISSIONS[G.mission].sea.tide, was = JSON.stringify(G), wet = Sea.water().indexOf(1), at = { x: wet % World.w, y: Math.floor(wet / World.w), l: 0 };
    for (const due of [0, G.day + 1, G.day + 5, G.day]) { G.sea.due = due; html('chip', UiSea.chip()); win('tide'); }
    if (h) { for (const ship of [true, false]) { h.ship = ship; win('what', at); text('no way', UiSea.noWay(h, at.x, at.y)); for (const o of Object.values(G.objects)) if (o.t === 'harbour') win('what', { id: o.id }); } h.ship = true; html('card', UiSea.way({ steps: [{ ...at, sea: true, fold: true }, { x: h.x, y: h.y, fold: true }] })); }
    delete G.objects[T.keeper]; html('chip', UiSea.chip()); win('tide');
    if (!Links.done(T.link)) { Links.apply(T.link); World.derive(); win('tide'); html('chip', UiSea.chip()); for (const k of Links.def(T.link).things) win('what', { id: k.id }); if (h) { const v = Heroes.visit(h, G.objects.wreck1); win('found', { visit: v, kind: 'wreck', name: UiThing.name(G.objects.wreck1), thing: 'wreck1' }); win('what', { id: 'wreck1' }); } }
    G = JSON.parse(was); Save.use(G);
  }
  // the campaign: nothing won, mission by mission, a full satchel
  function campaign(h) {
    Store.setJSON(STORE_KEYS.campaign, { missions: {} }); win('campaign', { pick: 'm1' });
    if (!h) return;
    const was = G.mission, spells = h.spells, bag = h.bag; h.spells = Object.keys(SPELLS).slice(0, 9); h.bag = Object.keys(ARTIFACTS).slice(0, 5);
    for (const id of RELEASED) { G.mission = id; Campaign.record({ over: 'won', day: 30, lamps: 2 }); for (const m of RELEASED) win('campaign', { pick: m }); const n = Campaign.next(id); if (n && Campaign.kept(n)) win('pack', { mission: n, take: Campaign.take(n) }); win('title'); }
    G.mission = was; h.spells = spells; h.bag = bag; shelf(h);
  }
  // the gear of a hero with every place full, empty and picked, a find worn and in the bag, the shelf with everything dark and everything lit
  const shelves = new Set();      // once a mission: these windows hang on the mission, not on the day
  function shelf(h) {
    if (shelves.has(G.mission)) return; shelves.add(G.mission);
    const gear = h.gear, bag = h.bag, rec = Store.getJSON(STORE_KEYS.campaign, null), ids = Object.keys(ARTIFACTS), at = () => { for (const slot in GEAR_SLOTS) win('hero', { hero: h.id, tab: 'gear', piece: { slot } }); };
    h.gear = {}; h.bag = []; at(); for (const id of ids) Heroes.takeArtifact(h, id); at(); for (const id of h.bag) win('hero', { hero: h.id, tab: 'gear', piece: { id } });
    for (const id of ids) win('found', { visit: { ok: true, say: 'Found: {name}.', params: { name: ARTIFACTS[id].name }, got: { artifact: id, antlerRunner: 4 } }, kind: 'artifact' }); win('spoils', { list: ids.slice(0, 3), hero: h.id });
    const whole = { things: Object.fromEntries(ids.map((id) => [id, 1])), people: Object.fromEntries(SHELF_PEOPLE.map((p) => [p.id, 1])) }, ilva = null;
    for (const s of [undefined, whole]) for (const won of [false, true]) { Store.setJSON(STORE_KEYS.campaign, { missions: Object.fromEntries((won ? CAMPAIGN : []).map((m) => [m, { lamps: 1, day: 9, ilva }])), shelf: s }); win('shelf', { now: G.mission }); for (const m of Shelf.boards()) for (const key of ['l:' + m, ...Shelf.finds(m).map((id) => 'a:' + id), ...Shelf.people(m).map((p) => 'p:' + p.id)]) win('shelf', { now: m, land: m, pick: key }); }
    Store.setJSON(STORE_KEYS.campaign, rec); h.gear = gear; h.bag = bag;
  }
  // the visits that ask, on a copy of the game: every answer, and what is asked after it
  function visits() {
    const save = JSON.stringify(G);
    if (!Play.mine()[0]) return;
    for (const at of Object.values(G.objects)) {
      if (at.t === 'guards' || at.t === 'mine' || !G.objects[at.id]) continue;
      const o = G.objects[at.id], h = Play.mine()[0], v = Heroes.visit(h, o);
      if (v && v.ask) { win('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t }); for (const pick of v.ask.hire ? [{ n: 1 }] : v.ask.options.map((k) => k.id)) { const here = JSON.stringify(G), w = Heroes.visit(World.hero(h.id), G.objects[o.id], pick); if (w && w.ask) win('visit', { hero: h.id, thing: o.id, ask: w.ask, kind: o.t }); else if (w && (w.say || w.why)) { text('visit ' + o.t, UiParts.say(w)); if (w.ok && w.say && G.objects[o.id]) win('found', { visit: w, kind: o.t, name: UiThing.name(o), thing: o.id }); } G = JSON.parse(here); World.touch(); } }
      else if (v && (v.say || v.why)) { text('visit ' + o.t, UiParts.say(v)); if (v.ok && G.objects[o.id]) win('found', { visit: v, kind: o.t, thing: o.id }); }
    }
    G = JSON.parse(save);
  }
  return { all, visits, errors, seen };
})()`;

// the game's logic with its windows, without a browser; `before` runs after the files (checks/lang.js puts its own tr there)
function load(before) {
  const ctx = world(), root = path.resolve(__dirname, '../..');
  ctx.run('var window = { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 }, document = { getElementById: () => null, addEventListener() {} }, matchMedia = () => ({ matches: false }), performance = { now: () => 0 }, setTimeout = () => 0, clearTimeout = () => 0, addEventListener = () => {};');
  for (const f of ['core/settings.js', 'ui/ui.js', 'ui/parts.js', 'ui/hud.js', 'ui/start.js', 'ui/campaign.js', 'ui/gear.js', 'ui/shelf.js', 'ui/treaty.js', 'ui/castlescene.js', 'ui/castle.js', 'ui/hero.js', 'ui/links.js', 'ui/siege.js', 'ui/dialogs.js', 'ui/sea.js', 'ui/fights.js', 'ui/guide.js', 'ui/play.js']) ctx.run(fs.readFileSync(path.join(root, f), 'utf8'));
  ctx.run('Play.hero = () => Play.mine()[0] || null;');
  ctx.run(before);
  ctx.run('var UiProbe = ' + CODE + ';');
  return ctx;
}
// every window in the first days, the middle and a rich castle of a game
function states(ctx) {
  let games = 0;
  for (const [difficulty, seed, days, mission = 'm1'] of [['easy', 1, 1], ['medium', 2, 9], ['easy', 3, 17], ['medium', 1, 1, 'm2'], ['easy', 2, 12, 'm2'], ['medium', 1, 1, 'm3'], ['easy', 2, 14, 'm3'], ['medium', 1, 1, 'm4'], ['easy', 2, 12, 'm4'], ['medium', 1, 1, 'm5'], ['easy', 2, 7, 'm5'], ['medium', 3, 12, 'm5'], ['easy', 1, 14, 'm5'], ['easy', 2, 8, 'm6']]) {
    if (days === 1) ctx.run('Turn.newGame({ mission: "' + mission + '", difficulty: "' + difficulty + '", seed: ' + seed + ' })'); else play(ctx, { mission, difficulty, seed, style: 'careful', days });
    if (mission === 'm3') ctx.run('Fog.lift("you"); Object.values(G.objects).filter((o) => o.t === "grove" && o.state === "stands").slice(0, 1).forEach((o) => Treaty.notice(o)); for (const id of Object.keys(Quests.all()).slice(0, 3)) G.quests[id] = { s: "taken", day: G.day, due: G.day + 5 };');
    // mission 4: all of it seen, no guards at the links, one link done, a captain who follows below
    if (mission === 'm4') ctx.run('Fog.lift("you"); for (const o of Object.values(G.objects)) if (o.t === "link" || o.t === "portal") o.guard = null; Economy.give("you", { frostsalt: 9, timber: 9 }); Play.mine().forEach((h) => { h.oil = 30; }); if (Play.hero()) Heroes.visit(Play.hero(), G.objects.lamp7, "do"); G.below = G.below || { day: G.day - 1, hero: G.heroes[0].id, x: 18, y: 55 }; G.orders = {}; Orders.morning();');
    if (mission === 'm5') ctx.run('if (!Siege.on()) Fog.lift("you");');
    if (mission === 'm6') ctx.run('Fog.lift("you"); for (const o of Object.values(G.objects)) if (o.t !== "guards") o.guard = null; Economy.give("you", { gold: 5000, timber: 9 }); Play.mine().forEach((h) => { h.oil = 30; h.ship = false; });');
    ctx.run('UiProbe.all(); UiProbe.visits();');
    // everything built, a second hero, an open level
    ctx.run('(() => { const c = Play.home()[0]; if (!c) return; for (const b in BUILDINGS) c.built[b] = true; Economy.give("you", { gold: 30000 }); if (!c.guest && G.tavern.offer.length) Castles.hireHero(c, G.tavern.offer[0]); const h = Play.mine()[0]; if (h && !h.offers.length) Heroes.gainXp(h, 5000); UiProbe.all(); })()');
    games++;
  }
  return games * 2;
}

module.exports = { name: 'ui-text', load, states, run() {
  const ctx = load('var tr0 = tr; tr = (s, p) => { const t = tr0(s, p); return t === "" ? "" : "\\u27e6" + t + "\\u27e7"; };'), n = states(ctx);
  const errors = ctx.run('[...UiProbe.errors]'), left = ctx.run('Object.keys(UI.defs).filter((n) => !UiProbe.seen.has(n))');
  if (left.length) errors.push('windows never opened: ' + left.join(', '));
  if (errors.length) throw new Error(errors.length + ' faults\n  ' + errors.slice(0, 40).join('\n  '));
  return ctx.run('UiProbe.seen.size') + ' windows in ' + n + ' states, every word through tr';
} };
