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
    for (const n of ['title', 'help', 'pause', 'income', 'sky', 'plans']) win(n);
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
    for (const tab of ['army', 'gear', 'spells']) win('hero', { hero: h.id, tab });
    for (const k in ARTIFACTS) win('found', { visit: { ok: true, say: 'A Clear Window', got: { artifact: k } }, kind: 'chest' });
    for (const k in SPELLS) win('found', { visit: { ok: true, say: 'A Clear Window', got: { spell: k } }, kind: 'shrine' });
    for (const o of Object.values(G.objects)) if (o.t === 'guards') { const F = Fights.setup(h, o); for (const hand of [true, false]) win('fight', { F, hero: h.id, hand }); if (!Army.isEmpty(h.army)) { const B = Fights.begin(F); win('fought', { F, R: Battle.auto(deepCopy(B)), side: 'att', redo: true }); } }
    const his = G.heroes.find((k) => k.side === 'regent'), town = c && !Army.isEmpty(c.garrison) && c;
    if (his && town) win('fight', { F: Fights.setup(his, town), defend: true, hand: true });
    const other = Play.mine()[1]; if (other) win('meet', { a: h.id, b: other.id });
    if (h.offers.length) win('level', { hero: h.id });
  }
  // the visits that ask, on a copy of the game
  function visits() {
    const save = JSON.stringify(G), h = Play.mine()[0];
    if (!h) return;
    for (const o of Object.values(G.objects)) {
      if (o.t === 'guards' || o.t === 'mine') continue;
      const v = Heroes.visit(h, o);
      if (v && v.ask) { win('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t }); const pick = v.ask.hire ? { n: 1 } : v.ask.options[0].id, w = Heroes.visit(h, o, pick); if (w && (w.say || w.why)) text('visit ' + o.t, UiParts.say(w)); }
      else if (v && (v.say || v.why)) { text('visit ' + o.t, UiParts.say(v)); if (v.ok && G.objects[o.id]) win('found', { visit: v, kind: o.t }); }
    }
    G = JSON.parse(save);
  }
  return { all, visits, errors, seen };
})()`;

// the game's logic with its windows, without a browser; `before` runs after the files (checks/lang.js puts its own tr there)
function load(before) {
  const ctx = world(), root = path.resolve(__dirname, '../..');
  ctx.run('var window = { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 }, document = { getElementById: () => null, addEventListener() {} }, matchMedia = () => ({ matches: false }), performance = { now: () => 0 }, setTimeout = () => 0, clearTimeout = () => 0, addEventListener = () => {};');
  for (const f of ['core/settings.js', 'ui/ui.js', 'ui/parts.js', 'ui/hud.js', 'ui/start.js', 'ui/castlescene.js', 'ui/castle.js', 'ui/hero.js', 'ui/dialogs.js', 'ui/fights.js', 'ui/guide.js', 'ui/play.js']) ctx.run(fs.readFileSync(path.join(root, f), 'utf8'));
  ctx.run('Play.hero = () => Play.mine()[0] || null;');
  ctx.run(before);
  ctx.run('var UiProbe = ' + CODE + ';');
  return ctx;
}
// every window in the first days, the middle and a rich castle of a game
function states(ctx) {
  let games = 0;
  for (const [difficulty, seed, days] of [['easy', 1, 1], ['medium', 2, 9], ['easy', 3, 17]]) {
    if (days === 1) ctx.run('Turn.newGame({ mission: "m1", difficulty: "easy", seed: 1 })'); else play(ctx, { mission: 'm1', difficulty, seed, style: 'careful', days });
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
