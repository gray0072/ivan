'use strict';

// Starglass — the language tables against everything the game can say (docs/languages.md). tools/i18n-check.js sees only
// a text written inside tr( ); this check also knows the texts that come through a variable: the names and lines of data/, the answers and
// refusals of sim/, the words chosen inside a tr(…), and what the windows of checks/ui-text.js really ask for.
// It fails on: a text without a translation · a lost or invented {parameter} · a wrong number of plural forms · Latin
// letters left in Russian · a translation equal to the English one (SAME lists the right ones) · an entry nobody uses.
// A data file nobody loads yet, a mission outside RELEASED and what only such missions use (WAITS, kinds of places) are read
// too: what is missing there is a warning, not a fault.
//   SHOW=1 prints the missing texts as lines for the tables.
const fs = require('fs'), path = require('path'), vm = require('vm');
const probe = require('./ui-text');
const root = path.resolve(__dirname, '../..');

// what may read the same as in English
const SAME = { ru: ['Starglass', 'Esc', 'E', 'H, C', 'L'], sv: null };      // sv: many short words are the same, SAME_SV says how long at most
const SAME_SV = 12;
const WAITS = { 'sim/wayside.js': 'm2', 'sim/thaw.js': 'm2', 'sim/siege.js': 'm5', 'data/siege.js': 'm5', 'data/artifacts-m5.js': 'm5', 'sim/sea.js': 'm6', 'data/sea.js': 'm6', 'data/artifacts-m6.js': 'm6', 'sim/forges.js': 'm7', 'data/forges.js': 'm7', 'data/artifacts-m7.js': 'm7', 'data/units-cinder.js': 'm7', 'sim/light.js': 'm8', 'data/light.js': 'm8', 'data/artifacts-m8.js': 'm8' };       // files whose texts a player meets from this mission on
const LATIN_RU = /^(Starglass|Esc|E|H, C|L)$/;

// the first argument of every tr( and trIn( in a file: its string literals, but not those something is compared with
function literals(src) {
  const out = [];
  for (const m of src.matchAll(/\btr(In)?\(/g)) {
    let i = m.index + m[0].length, depth = 0, arg = m[1] ? -1 : 0, last = '';
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === "'") {
        let j = i + 1; while (src[j] !== "'") j += src[j] === '\\' ? 2 : 1;
        const s = vm.runInNewContext(src.slice(i, j + 1)), next = src.slice(j + 1).trimStart()[0];
        if (arg === 0 && !/[=!]==?\s*$/.test(last) && next !== ']' && next !== '=' && !/\w\($/.test(last)) out.push(s);
        i = j; last = ''; continue;
      }
      if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) { if (!depth) break; depth--; }
      else if (c === ',' && !depth) { arg++; if (arg > 0) break; }
      last = (last + c).slice(-40);
    }
  }
  return out;
}

const DATA = `(() => {
  const L = [], put = (...a) => { for (const s of a) if (s) L.push(s); };
  const each = (o, f) => { for (const k in o) f(o[k], k); };
  each(DIFFICULTY, (d) => put(d.name)); for (const [, w] of GUARD_WORDS) put(w);
  each(RES, (r) => put(r.name, r.working)); each(TERRAIN, (t) => 0);
  each(UNITS, (u) => put(u.name, u.name + ' [many]')); each(ABILITIES, (a) => put(a.name, a.text));
  each(SCHOOLS, (s) => 0); each(SPELLS, (s) => put(s.name, s.text));
  each(BUILDINGS, (b) => put(b.name, b.text)); each(BLESSINGS, (b) => put(b.name, b.text));
  each(HERO_ABILITIES, (a) => put(a.name, a.text)); each(CLASSES, (c) => put(c.name)); each(HEROES, (h) => put(h.name, h.says)); each(CAPTAINS, (c) => put(c.name)); each(SKILLS, (s) => put(s.name, s.text));
  each(RANKS, (r) => put(r.name)); each(ARTIFACTS, (a) => put(a.name, a.text)); each(HeroText.BONUS, (s) => put(s)); each(HeroText.SLOT, (s) => put(s));
  { const kinds = new Set(RELEASED.flatMap((id) => MISSIONS[id].things.map((t) => OBJECT_ALIAS[t.t] || t.t))); each(OBJECT_RULES, (o, k) => kinds.has(k) && put(o.name)); } each(PHASES, (p) => put(p.name, p.text)); each(REGENT_LINES, (s) => put(s)); each(TERRAIN_BELOW, (s) => put(s)); each(UiThing.ODDS, (s) => put(s));
  each(TREATY.steps, (s) => put(s.name, s.gives, s.loses));
  for (const id of RELEASED) { const M = MISSIONS[id]; if (M) { put(M.name, M.brief); for (const k of M.links || []) put(k.name, k.at.name, k.gives, k.hint, k.ask, k.deed, k.done, k.after); if (M.sea) put(...((M.sea.tide || {}).joins || [])); for (const t of M.things) put(t.name, t.text); for (const q of Object.values(M.quests || {})) put(q.who, q.title, ...Object.values(q.text)); for (const s of M.script || []) put(s.say, s.text); } }
  return L;
})()`;

module.exports = { name: 'lang', run() {
  const need = new Map(), later = new Map(), words = (s) => /[A-Za-z]/.test(s.replace(/\{\w+\}/g, '')), waits = (f) => WAITS[f] && !ctxReleased.has(WAITS[f]), add = (s, where) => { if (s && s !== 'you' && !need.has(s)) (waits(where) || early.has(s.replace(/ \[\w+\]$/, '')) ? later : need).set(s, where); };
  let ctxReleased = new Set();
  const early = new Set();      // what the data files of a mission not released yet say
  // the windows, with a tr that writes down what it is asked for (the English text or the entry of a place)
  const ctx = probe.load('var asked = new Set(); { const t0 = tr; tr = (s, p) => { if (s) asked.add(String(s)); return t0(s, p); }; trIn = (place, s, p) => { if (place === "many") asked.add(s + " [many]"); else tr(s, p); return t0(s, p); }; }');
  probe.states(ctx);
  ctxReleased = new Set(ctx.run('[...RELEASED]'));
  for (const id of ctx.run('CAMPAIGN')) if (!ctxReleased.has(id)) for (const s of ctx.run(`(((MISSIONS['${id}'] || {}).sea || {}).tide || {}).joins || []`)) later.set(s, 'data/maps/' + id + '.js');      // names the screens put together
  for (const f in WAITS) if (f.startsWith('data/') && waits(f)) for (const m of fs.readFileSync(path.join(root, f), 'utf8').replace(/(^|\s)\/\/.*$/gm, '').matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g)) { const s = vm.runInNewContext(m[0]); if (/[A-Z ]/.test(s)) early.add(s); }
  // a text already put together from other texts comes back through tr nowhere: what is asked for is a key
  for (const s of ctx.run('[...asked]')) add(s, 'a window');
  for (const s of ctx.run(DATA)) add(s, 'data/');
  for (const s of ctx.run('Object.values(OBJECT_RULES).map((o) => o.name)')) if (!need.has(s)) later.set(s, 'data/objectrules.js');
  for (const dir of ['sim', 'sim/spells', 'ui', 'render', '.']) for (const f of fs.readdirSync(path.join(root, dir))) {
    if (!f.endsWith('.js') || f === 'constants.js') continue;
    const src = fs.readFileSync(path.join(root, dir, f), 'utf8'), at = (dir === '.' ? '' : dir + '/') + f, str = "'((?:\\\\.|[^'\\\\])*)'", un = (s) => vm.runInNewContext("'" + s + "'");
    for (const s of literals(src)) add(s, at);
    if (dir.startsWith('sim')) {
      for (const m of src.matchAll(new RegExp('\\bno\\(' + str, 'g'))) add(un(m[1]), at);
      for (const m of src.matchAll(new RegExp('(?:\\b(?:why|say|text): |refuse\\(|used\\(|news\\()' + str, 'g'))) add(un(m[1]), at);
      for (const m of src.matchAll(new RegExp('\\bnews\\([^;\\n]*?\\? ' + str + ' : ' + str, 'g'))) { add(un(m[1]), at); add(un(m[2]), at); }
      for (const m of src.matchAll(new RegExp('\\bsay: [^\',]*\\? ' + str, 'g'))) add(un(m[1]), at);
      for (const m of src.matchAll(new RegExp('refuse\\([^;\\n]*?\\? ' + str + ' : ' + str, 'g'))) { add(un(m[1]), at); add(un(m[2]), at); }
      for (const m of src.matchAll(new RegExp('\\btext: [^\',]*\\? ' + str + ' : ' + str, 'g'))) { add(un(m[1]), at); add(un(m[2]), at); }
      for (const m of src.matchAll(new RegExp('\\bchange\\(o, \'\\w+\', ' + str, 'g'))) add(un(m[1]), at);      // the groves
      // the answers a place offers: { id, name: '…' } and put(id, '…')
      if (/treaty|quests|wayside|visits|^sea\.js/.test(f)) for (const m of src.matchAll(new RegExp('(?:\\bname: |\\bput\\(\'\\w+\', )' + str, 'g'))) add(un(m[1]), at);
      // and every sentence chosen by a condition there
      if (/treaty|quests|wayside|visits|thaw|gates|links/.test(f)) for (const m of src.matchAll(new RegExp('[?:] ' + str, 'g'))) if (/^[A-Z+].*[a-z] /.test(m[1])) add(un(m[1]), at);
      // a siege and a forge say much through variables: everything there that reads like a sentence
      if (f === 'siege.js' || f === 'forges.js') for (const m of src.replace(/(^|\s)\/\/.*$/gm, '').matchAll(new RegExp(str, 'g'))) if (/^[A-Z{].* /.test(m[1])) add(un(m[1]), at);
      // the light of mission 8: its sentences, and the pieces a line about a turn is put together from
      if (f === 'light.js' && dir === 'sim') for (const m of src.replace(/(^|\s)\/\/.*$/gm, '').matchAll(new RegExp(str, 'g'))) if (/^([A-Z{].* |(opens|shuts|nothing|still|as soon|noon at) )/.test(m[1])) add(un(m[1]), at);
      if (f === 'battle.js') for (const m of src.matchAll(new RegExp("\\badd\\(" + str, 'g'))) add(un(m[1]), at);
      if (f === 'regent.js') for (const m of src.slice(src.indexOf('words(p)'), src.indexOf('reveal(quiet)')).matchAll(new RegExp(str, 'g'))) if (/\{name\}/.test(m[1])) add(un(m[1]), at);
    }
    if (f === 'battleview.js') { for (const m of src.slice(src.indexOf('const EFFECT'), src.indexOf('async function play')).matchAll(new RegExp('\\[' + str + ', ', 'g'))) add(un(m[1]), at); for (const m of src.matchAll(/const title = ([^;]*);/g)) for (const q of m[1].matchAll(new RegExp('[?:] ' + str, 'g'))) add(un(q[1]), at); for (const m of src.matchAll(new RegExp('cell\\(' + str, 'g'))) add(un(m[1]), at); }
    if (dir === 'ui') for (const m of src.matchAll(new RegExp('\\b(?:part|row|cell)\\(' + str + '(?:, ' + str + ')?', 'g'))) { if (!m[1].endsWith(':')) add(un(m[1]), at); if (m[2]) add(un(m[2]), at); }
    if (f === 'hero.js') for (const m of src.matchAll(/, '(Put on|Take off)'\)/g)) add(m[1], at);
  }

  // every file of data/, loaded or not: a later session is caught although this check does not know its tables
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), released = new Set(ctx.run('[...RELEASED]')), silent = new Set(ctx.run('Object.values(SCHOOLS).map((x) => x.name)'));
  const files = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(dir + '/' + e.name) : /\.js$/.test(e.name) ? [dir + '/' + e.name] : []));
  for (const f of files('data')) {
    if (/\/(lang-\w+|icons|terrain|objects)\.js$/.test(f)) continue;      // the kinds of ground, the pictures of things and the schools of spells are never named on a screen
    const src = fs.readFileSync(path.join(root, f), 'utf8').replace(/^\s*\/\/.*$/gm, ''), mission = /maps\/(\w+)\.js$/.exec(f), now = html.includes('"' + f) && (!mission || released.has(mission[1]));
    for (const m of src.matchAll(/\b(?:name|text|say|says|brief|ask|title|hint|deed|done|after|late|gives|short|road|way|aim|news|dark):\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/g)) { const s = vm.runInNewContext(m[1]); if (/^[a-z]\w*$/.test(s) || silent.has(s) || later.has(s)) continue; if (now) add(s, f); else if (!need.has(s)) later.set(s, f); }
  }

  // what the two sides of a choice say (MISSIONS[…].forges), what lamps and glasses say (MISSIONS[…].light): every text there
  for (const [id, F] of Object.entries(JSON.parse(ctx.run('JSON.stringify(Object.fromEntries(Object.values(MISSIONS).filter((m) => m.forges || m.light).map((m) => [m.id, [m.forges, m.light]])))')))) (function walk(o) {
    if (typeof o === 'string') { if (/^[^a-z]/.test(o) && !need.has(o)) { if (released.has(id)) add(o, 'data/maps/' + id + '.js'); else later.set(o, 'data/maps/' + id + '.js'); } } else if (o && typeof o === 'object') Object.values(o).forEach(walk);
  })(F);

  const T = ctx.run('({ ru: TEXT_RU, sv: TEXT_SV })'), bad = [], params = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join(' ');
  if (process.env.SHOW) for (const [s, where] of need) if (words(s) && !(s in T.ru && s in T.sv)) console.log(JSON.stringify(s) + '   // ' + where);
  for (const lang of ['ru', 'sv']) {
    for (const [s, where] of need) if (words(s) && !(s in T[lang])) bad.push(lang + ', no translation (' + where + '): ' + s);
    for (const [k, v] of Object.entries(T[lang])) {
      const key = k.replace(/ \[\w+\]$/, ''), forms = v.split('|');
      if (!need.has(k) && !need.has(key) && !later.has(key)) bad.push(lang + ', nobody uses: ' + k);
      if (!v.trim()) bad.push(lang + ', empty: ' + k);
      for (const f of forms) { const a = params(key), b = params(f); if (a !== b) bad.push(lang + ', parameters ' + (a || 'none') + ' became ' + (b || 'none') + ': ' + f); }
      if (v.includes('|') && forms.length !== (lang === 'ru' ? 3 : 2)) bad.push(lang + ', ' + forms.length + ' plural forms: ' + v);
      if (lang === 'ru' ? v === k && words(k) && !SAME.ru.includes(k) : v === k && k.length > SAME_SV && /[a-z] [a-z]/.test(k)) bad.push(lang + ', still English: ' + k);
      if (lang === 'ru' && /[A-Za-z]/.test(v.replace(/\{\w+\}|^Shift(?=:)/g, '')) && !LATIN_RU.test(v)) bad.push('ru, Latin letters: ' + v);
      if (/ {2}|^\s|\s$/.test(v)) bad.push(lang + ', spaces: "' + v + '"');
    }
  }
  if (bad.length) throw new Error(bad.length + ' faults\n  ' + bad.slice(0, +process.env.MAX || 40).join('\n  '));
  const wait = [...later].filter(([s]) => words(s) && !(s in T.ru && s in T.sv));
  if (process.env.SHOW) for (const [s, where] of wait) console.log('later: ' + JSON.stringify(s) + '   // ' + where);
  return need.size + ' texts of the game, all in Russian and Swedish' + (wait.length ? '; WARNING: ' + wait.length + ' texts of files not released yet wait for a translation (' + [...new Set(wait.map((w) => w[1]))].join(', ') + ')' : '');
} };
