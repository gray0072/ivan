#!/usr/bin/env node
'use strict';

// Hill Courier — are all texts of the data translated? tools/i18n-check.js sees only the literal texts in the code; this one also walks the
// data tables whose texts reach tr() through a variable: the regions, the parts, the cargo, the surfaces, the paints, the upgrades,
// the shapes, the story and the names of the deliveries. It also names every key of a table that nothing uses any more, and every
// {placeholder} that is missing in a translation. Exit code 1 when something is wrong.
//   node hill-courier/tools/texts-check.js          check
//   node hill-courier/tools/texts-check.js --list   print every English text, one JSON string a line

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const box = { console };
vm.createContext(box);
const files = ['constants.js', 'data/parts.js', 'data/blueprints.js', 'data/cargo.js', 'data/regions.js', 'data/part-texts.js', 'data/story.js', 'data/hints.js', 'data/special.js', 'data/lang-ru.js', 'data/lang-sv.js',
  ...fs.readdirSync(path.join(root, 'data/tracks')).map((f) => 'data/tracks/' + f)];
vm.runInContext(files.map(read).join('\n;\n') + `
;this.D = { REGIONS, PART_TEXT, CARGO_TEXT, SURFACE_TEXT, BLUEPRINT_TEXT, PAINT_SHOP, UPGRADE_TEXT, STORY, SPECIAL, TRACKS, PARTS, CARGO, BLUEPRINTS, TEXT_RU, TEXT_SV };`, box);
const D = box.D, keys = new Map();
const add = (s, where) => { if (typeof s === 'string' && s && !keys.has(s)) keys.set(s, where); };

for (const r of D.REGIONS) { add(r.name, 'regions'); add(r.weatherText, 'regions'); }
for (const [id, t] of [...Object.entries(D.PART_TEXT), ...Object.entries(D.UPGRADE_TEXT), ...Object.entries(D.BLUEPRINT_TEXT)]) for (const k of ['name', 'good', 'bad', 'line', 'riddle']) add(t[k], 'part-texts ' + id);
for (const t of [D.CARGO_TEXT, D.SURFACE_TEXT]) for (const k in t) add(t[k], 'part-texts ' + k);
D.PAINT_SHOP.forEach((p) => add(p.name, 'part-texts ' + p.id));
const S = D.STORY;
for (const [id, p] of Object.entries(S.people)) { add(p.name, 'story ' + id); add(p.role, 'story ' + id); }
[S.intro, ...Object.values(S.regions), ...Object.values(S.letters)].forEach((l) => l.lines.forEach((t) => add(t, 'story letter')));
Object.values(S.before).forEach((b) => add(b.text, 'story before'));
for (const [id, f] of Object.entries(S.fails)) { add(f.title, 'story fail ' + id); add(f.text, 'story fail ' + id); }
for (const [id, l] of Object.entries(S.hints)) l.forEach((h) => add(h.text, 'story hint ' + id));
for (const [id, o] of Object.entries(S.drive)) o.say.concat(o.plain).forEach((h) => add(h.text, 'story drive ' + id));
for (const v of Object.values(S.needs)) for (const t of typeof v === 'string' ? [v] : Object.values(v)) add(t, 'story needs');
for (const [n, o] of Object.entries(S.clues)) for (const k in o) o[k].say.concat(o[k].plain || []).forEach((t) => add(t, 'story clue ' + n));
for (const l of Object.values(S.calls)) l.forEach((c) => add(c.text, 'story call'));
Object.values(S.tips).forEach((t) => add(t, 'story tip'));
S.ending.forEach((t) => add(t, 'story ending'));
for (const r in D.TRACKS) D.TRACKS[r].deliveries.forEach((d) => add(d.name, d.id));

// the special delivery: the letter that opens it, the customers, the questions, the two names of such a road (core/daily.js)
D.SPECIAL.letter.lines.concat('Special delivery', 'Practice road').forEach((t) => add(t, 'special'));
for (const [id, c] of Object.entries(D.SPECIAL.customers)) { add(c.order, 'special ' + id); add(c.thanks, 'special ' + id); }
for (const [id, a] of Object.entries(D.SPECIAL.asks)) a.say.concat(a.clue || []).forEach((t) => add(t, 'special ask ' + id));

// every part, cargo and shape of the sim has its words
let bad = 0;
const fail = (t) => { bad++; console.log(t); };
for (const id in D.SPECIAL.customers) if (!S.people[id]) fail('nobody is called ' + id);
for (const kind in D.PARTS) for (const id in D.PARTS[kind]) if (!D.PART_TEXT[id]) fail('no PART_TEXT for ' + id);
for (const id in D.CARGO) if (!D.CARGO[id].extra && !D.CARGO_TEXT[id]) fail('no CARGO_TEXT for ' + id);
for (const b of D.BLUEPRINTS) if (!D.BLUEPRINT_TEXT[b.id]) fail('no BLUEPRINT_TEXT for ' + b.id);
// a letter and a word before it for every delivery of the plan, and everybody who writes is known
for (let n = 1; n <= 33; n++) { if (!S.letters[n]) fail('no letter for No. ' + n); if (!S.before[n]) fail('no words before No. ' + n); }
for (const l of [S.intro, ...Object.values(S.regions), ...Object.values(S.letters), ...Object.values(S.before)]) if (!S.people[l.who]) fail('nobody is called ' + l.who);

// the literal texts of the code
const re = /\btr\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g, attr = /data-i18n-title="([^"]*)"/g;
for (const dir of ['', 'core', 'ui', 'render', 'art']) {
  const d = path.join(root, dir);
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d)) {
    if (!/\.(js|html)$/.test(f)) continue;
    const src = read(path.join(dir, f));
    let m;
    while ((m = re.exec(src))) add(vm.runInNewContext(m[1] + m[2] + m[1]), f);
    while ((m = attr.exec(src))) add(m[1], f);
  }
}
if (process.argv.includes('--list')) { for (const k of keys.keys()) console.log(JSON.stringify(k)); process.exit(0); }

for (const [lang, t] of [['ru', D.TEXT_RU], ['sv', D.TEXT_SV]]) {
  for (const [k, where] of keys) {
    if (!Object.hasOwn(t, k)) { fail(lang + ' misses ' + JSON.stringify(k) + '  (' + where + ')'); continue; }
    const want = [...new Set(k.match(/\{\w+\}/g) || [])];
    for (const w of want) if (!t[k].includes(w)) fail(lang + ' lost ' + w + ' in ' + JSON.stringify(k));
  }
  for (const k in t) if (!keys.has(k)) fail(lang + ' has a key nobody uses: ' + JSON.stringify(k));
}
console.log(keys.size + ' texts, ru + sv: ' + (bad ? bad + ' problems' : 'all translated, no spare keys'));
process.exit(bad ? 1 : 0);
