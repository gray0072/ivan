'use strict';

// Vesper Drive — the texts of the data that the screens show (places, races, cars, parts, paints) are in Russian and Swedish, none is unused, every
// {param} of the shell's tables is kept, every race of a leader and the Last Lap has a line through the city. Seconds:
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/screens-check.js

const fs = require('fs'), path = require('path'), vm = require('vm'), { load, ROOT } = require('./lib.js');
const G = load(), read = (f) => fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'), T = vm.runInNewContext(['lang-ru.js', 'lang-sv.js', 'texts-career.js', 'texts-story.js', 'texts-screens.js', 'texts-streets.js', 'texts-look.js', 'texts-radio.js'].map(read).join('\n').replace(/'use strict';/g, '') + '\n;({ ru: TEXT_RU, sv: TEXT_SV, own: SCREEN_TEXT, street: STREET_TEXT, look: LOOK_TEXT })');
let n = 0, bad = 0; const is = (ok, text) => { n++; if (!ok) { bad++; console.log('FAIL ' + text); } };
const used = new Set(['Drive to Wallgate: your first race starts there.']), add = (...l) => l.forEach((s) => s && used.add(s));
G.CITY.places.forEach((p) => add(p.name)); G.RACES.forEach((r) => add(r.name)); G.CAR_IDS.forEach((id) => add(G.CARS[id].kind, G.CARS[id].text));
for (const P of Object.values(G.PARTS)) { add(P.name, P.text, ...P.levels.map((l) => l.name)); if (P.electric) add(P.electric.name, P.electric.text, ...P.electric.levels); }
for (const k of Object.values(G.KINDS)) for (const x of Object.values(k)) add(x.name, x.text);
for (const t of Object.values(G.TUNE)) add(t.name, t.low, t.high);
for (const l of Object.values(G.LOOK)) add(l.name, ...l.items.map((x) => x.name));
add(...Object.values(G.PAINT_KINDS).map((p) => p.name), ...G.PAINTS.map((p) => p.name), ...G.PATTERNS.map((p) => p.name), ...Object.values(G.WHEN_NAMES), ...G.CITY.districts.map((d) => d.name));
// the stickers, the refusals that belong to them, and every word of data/texts-look.js in use somewhere
add(...Object.values(G.STICKERS).map((q) => q.name), ...Object.keys(G.REFUSALS).filter((k) => k.startsWith('sticker')).map((k) => G.REFUSALS[k]));
const code = ['ui/ghosts.js', 'ui/livery.js', 'ui/photo.js', 'ui/result.js', 'ui/pause.js', 'ui/garage.js'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
for (const lang of ['ru', 'sv']) for (const s in T.look[lang]) is(used.has(s) || code.includes('(\'' + s + '\''), lang + ' has an unused text: ' + s);
for (const lang of ['ru', 'sv']) for (const s in T.look[lang]) is(T[lang][s] === T.look[lang][s], lang + ' has two different texts for: ' + s);
for (const lang of ['ru', 'sv']) {
  for (const s of used) is(typeof T[lang][s] === 'string', lang + ' misses: ' + s);
  for (const s in T.own[lang]) is(used.has(s), lang + ' has an unused text: ' + s);
  for (const s in T[lang]) { const p = (x) => (x.match(/\{\w+\}/g) || []).sort().join(); if (p(s) !== p(T[lang][s])) is(false, lang + ' changes the params: ' + s); }
}
// the streets: what Dusk FM says about them, their names, the words of ui/flair.js; every surprise and every kind of dare has its lines
const words = [...Object.values(G.Dares.KINDS).map((k) => k.name), ...(fs.readFileSync(path.join(ROOT, 'ui/flair.js'), 'utf8').match(/HERE = .*|WHAT = .*/g) || []).join(' ').match(/'[A-Z][^']+'/g).map((s) => s.slice(1, -1)), ...Object.values(G.STREET_SAY).flat(), ...new Set(G.City.compile(G.CITY).roads.map((r) => (r.name || '').split(':')[0]).filter(Boolean))];
for (const lang of ['ru', 'sv']) { for (const s of words) is(typeof T[lang][s] === 'string', lang + ' misses: ' + s); for (const s in T.street[lang]) is(words.includes(s), lang + ' has an unused text of the streets: ' + s); }
for (const k of [...G.Surprise.RARE, ...G.Surprise.ALWAYS]) is(G.STREET_SAY[k + ' on'] && G.STREET_SAY[k + ' won'], 'Dusk FM tells about the surprise ' + k);
for (const k in G.Dares.KINDS) is(!!G.STREET_SAY['dare ' + k], 'Dusk FM explains the dare ' + k);
// two names of the city never become one name in another language (Bell Bridge and Clock Bridge are both "klock-" in Swedish)
for (const lang of ['ru', 'sv']) {
  const was = {}, name = (s) => /^([A-Z][a-z']+ )+(Bridge|Street|Road|Gate|Quay|Hill|Square|Tower|Pier|Steps|Lane|Market|Yard|Tunnel|Park)$/.test(s);
  for (const s in T[lang]) if (name(s)) { const x = T[lang][s].toLowerCase(); is(!was[x], lang + ': "' + s + '" and "' + was[x] + '" have one name: ' + T[lang][s]); was[x] = s; }
}
// the lines ui/trips.js asks for
const city = G.City.compile(G.CITY), src = fs.readFileSync(path.join(ROOT, 'ui/trips.js'), 'utf8'), lead = vm.runInNewContext('(' + /LEADER_RACE = (\{[^}]+\})/.exec(src)[1] + ')'), at = (id) => { const p = city.places.find((x) => x.id === id); return [p.x, p.z]; };
for (const id of [...G.LEADER_IDS, G.CHAMPION.id]) { const r = G.RACES.find((x) => x.leader === id) || G.RACES.find((x) => x.id === lead[id]); is(!!r && G.Race.build(city, r).length > 600, 'the race against ' + id); }
const gates = JSON.parse(/gates: (\['race-coast[^\]]+\])/.exec(src)[1].replace(/'/g, '"')).map((id) => (city.places.some((p) => p.id === id) ? at(id) : id)), L = G.Race.build(city, { id: 'last-lap', gates, laps: 0 }), seen = new Set(L.pts.map((p) => G.City.districtAt(city, p.x, p.z)));
{ let sharp = 0; for (let i = 8; i < L.pts.length - 8; i++) { const a = L.pts[i - 2], b = L.pts[i], c = L.pts[i + 2]; sharp = Math.max(sharp, Math.abs(G.Utils.angle(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z)))); } is(sharp < 2, 'nowhere on the Last Lap must a car turn round: the sharpest bend is ' + Math.round(sharp * 57.3) + ' degrees'); }
is(seen.size === 6, 'the Last Lap passes all six districts: ' + [...seen]);
is(L.pts.some((p) => Math.hypot(p.x - at('low-west')[0], p.z - at('low-west')[1]) < 60), 'the Last Lap passes the harbour gate');
console.log('the Last Lap: ' + (L.length / 1000).toFixed(1) + ' km, ' + [...seen].join(' > '));
console.log('screens: ' + n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
