'use strict';

// Dev Life — tools/homes-sheet.js: the sheets of session 4 · track D's art — every home in the cut-away at evening
// with the family in it, the people (art/people.js), the hero aging (art/hero.js) and the furniture
// (art/furniture.js) — to look at the drawings and catch page errors. A steps file for tools/cdp.js
// (docs/testing.md; one Chrome at a time — a run may wait for another track's), from the repo root:
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/homes-sheet.js dev-life/docs/look --limit 200
//
// It opens dev-life/index.html, hides the start screen, keeps game.js's loop idle (S = null between the steps) and
// draws into canvases of its own:
//   homes-evening.png   the fixtures' homes through the scene at evening: flat-2016 (the rented studio, studying),
//                       family-2025 (the own 3-room flat: the hero, Sam and Mia at play, Byte), house-2038 (the
//                       house on a Saturday evening: the family, the kids' rooms, the office, the garden)
//   homes-more.png      the other homes from the fixtures moved in time: a rented room (the flatmate), a rented
//                       two-room flat (living together), an own two-room flat with a baby (Sam carries her), the
//                       parents' flat at Christmas
//   people-sheet.png    every kind of person × ages × poses: the partner by era, the baby, the toddler, the
//                       schoolkid, the teen, the parents aging, Max, Dana, colleagues, Byte (young, old) and a dog
//   aging-sheet.png     the hero at 18, 25, 32, 40 and 50 in four rows of looks (the last row alternates two),
//                       the clothes of each age's era, and the faces at 3×
//   home-<id>-<day|evening|night>.png   with --all only (and nothing else): every home of data/homes.js drawn by the
//                       stock scene from a fixture that fits it (the dorm's for the dorm and the shared flat, the
//                       family's for a home for 3 or more, else the 2016 flat's), to check that none is empty or broken
//   furniture-sheet.png every FurnitureArt id, and the home office by S.desk across the eras (into dev-life-homes in
//                       the system temp folder: a check, not one of the committed pictures)
// The homes are drawn by render/scene.js with the family placed by PeopleArt.household: the steps load a copy of
// render/scene.js patched the way the integrator should wire it (the partner-and-kids block of Scene.view replaced
// by PeopleArt.household; person() passing `who` and `baby`) — when the patch no longer applies the stock scene
// draws them, and the log says so. Every home is also drawn once by the stock Scene (no page errors allowed).
// Prints the page's errors (there must be none) and each file's size. dev-life/docs/look/ holds the committed set
// (keep that folder under about 2.5 MB). Look at every picture. Owner: session 4 · track D.

const fs = require('fs');
const path = require('path');
const os = require('os');

const DL = path.join(__dirname, '..');
const FIX = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name + '.js'), 'utf8');

// render/scene.js with the household wired in (what the integrator should change), as window.ScenePreview
function previewScene() {
  let src = fs.readFileSync(path.join(DL, 'render', 'scene.js'), 'utf8');
  const notes = [];
  const rep = (re, to, what) => { if (re.test(src)) src = src.replace(re, to); else notes.push(what); };
  rep(/const Scene = \(\(\) => \{/, 'window.ScenePreview = (() => {', 'the Scene global');
  rep(/    if \(!L\.shared && S\.people && !out\) \{[\s\S]*?\n    \}\n(?=    \/\/ the machine at home)/,
    '    for (const o of PeopleArt.household(S, L, { spot, hourF, dow: at.dow, day: at.day })) others.push(o);\n', 'the partner-and-kids block of view()');
  rep(/  function person\(o, t\) \{\n/, '  function person(o, t) {\n    P.who = o.who; P.baby = o.baby || null;\n', 'person()');
  return { src, notes };
}

// the homes and their moments: [label, fixture, home id, date [y, m, d, h, min], S.now, extra JS on S]
const HOME = (act, detail) => ({ act, place: 'home', vignette: null, detail: detail || null });
const EVENING = [
  ['flat-2016 · rented studio · Mon 21:40, learning', 'flat-2016', null, null, null, ''],
  ['family-2025 · own 3-room flat · Wed 19:12, family time', 'family-2025', null, null, null, ''],
  ['house-2038 · house with a garden · Sat 19:30, family time', 'house-2038', null, [2038, 10, 2, 19, 30], HOME('family', 'play'), '']
];
const MORE = [
  ['a rented room · 2011, 19:30 (the flatmate at supper)', 'dorm-2010', 'room', [2011, 10, 12, 19, 30], HOME('hobby', 'reading'), "S.uni.status = 'studying'"],
  ['rented two-room flat · 2014, 20:30, living together', 'flat-2016', 'rented-flat-2', [2014, 11, 5, 20, 30], HOME('study', 'backend'),
    "S.people.partner.stage = 'living'; S.people.pet = { kind: 'cat', name: 'Byte', since: Cal.hourOf(2014, 2, 1) }"],
  ['own two-room flat · 2024, 19:30, a baby (Sam carries Mia)', 'family-2025', 'own-flat-2', [2024, 9, 18, 19, 30], HOME('chores'), ''],
  ['parents-home · Christmas 2010, 18:40, the hero visits', 'dorm-2010', 'parents-home', [2010, 12, 24, 18, 40], HOME('family'), '']
];

// the page side: drawing helpers, returned as PNG data URLs
const LIB = `
window.__hs = {
  canvas(w, h, bg) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg || '#efe8dc'; g.fillRect(0, 0, w, h); return [c, g]; },
  label(g, text, x, y, o) { g.font = (o && o.font) || '600 12px Segoe UI, Arial'; g.fillStyle = (o && o.color) || '#4a3f3a'; g.textAlign = (o && o.align) || 'left'; g.fillText(text, x, y); },
  // a PNG kept small: the colours rounded to 5 bits a channel (4 for the flat sheets of people)
  png(c, bits) {
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, m = bits === 4 ? 0xF0 : 0xF8;
    for (let i = 0; i < d.length; i += 4) { d[i] &= m; d[i + 1] &= m; d[i + 2] &= m; }
    g.putImageData(im, 0, 0);
    return c.toDataURL('image/png');
  },
  // the canvas the scene draws a home into: the home's box at s px per metre, the HUD's insets small
  stage(L, s) {
    let c = document.getElementById('hs-stage');
    if (!c) { c = document.createElement('canvas'); c.id = 'hs-stage'; document.body.appendChild(c); }
    const w = Math.ceil((L.w + 0.4) * s) + 8, h = Math.ceil((L.h + 0.78) * s) + 8;
    c.style.cssText = 'position:fixed;left:0;top:0;width:' + w + 'px;height:' + h + 'px;z-index:-1';
    return c;
  },
  // a fixture at a moment, in a home
  state(f, home, date, now, more) {
    const s = FIXTURES[f]();
    if (home) s.home.id = home;
    if (date) { s.hour = Cal.hourOf(date[0], date[1], date[2], date[3]); s.frac = date[4] / 60; }
    if (now) s.now = Object.assign({ until: s.hour + 2 }, now);
    if (more) { const S0 = S; S = s; try { (new Function(more))(); } finally { S = S0; } }
    return s;
  },
  // the homes stacked on one sheet, each W px wide
  homes(list, W, title) {
    const SC = window.ScenePreview || Scene, s = 100, tiles = [];
    for (const [label, f, home, date, now, more] of list) {
      const st = __hs.state(f, home, date, now, more);
      const L = RoomsArt.layout(st.home.id);
      const c = __hs.stage(L, s);
      SC.attach(c); SC.setInsets(() => ({ top: 4, right: 4, bottom: 4, left: 4 }));
      SC.debug.weather = 'clear';
      S = st;                    // (RoomsArt reads S.desk.extras through it; game.js's loop cannot run inside this step)
      SC.frame(st, 0);
      const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; t.getContext('2d').drawImage(c, 0, 0);
      tiles.push([label, t]);
      // the stock scene too (it must draw every home without an error)
      Scene.attach(c); Scene.setInsets(() => ({ top: 4, right: 4, bottom: 4, left: 4 })); Scene.debug.weather = 'clear'; Scene.frame(st, 0);
      S = null;
    }
    const hs = tiles.map(([, t]) => Math.round(t.height * W / t.width));
    const [c, g] = __hs.canvas(W + 20, 34 + hs.reduce((a, h) => a + h + 26, 0), '#262b3d');
    __hs.label(g, title, 12, 22, { font: '600 15px Segoe UI, Arial', color: '#efe8dc' });
    let y = 34;
    tiles.forEach(([label, t], i) => {
      __hs.label(g, label, 12, y + 14, { color: '#d9cfc0' });
      g.imageSmoothingQuality = 'high'; g.drawImage(t, 10, y + 20, W, hs[i]);
      y += hs[i] + 26;
    });
    return __hs.png(c);
  }
};`;

// the people sheet: rows of [label, [cells: { p (PeopleArt params), cap, lift (the support above the band's floor) }]]
const SAM = { body: 'b', skin: 3, hair: 'long', hairColor: 3, eyes: 1, beard: false };
const MIA = { body: 'b', skin: 3, hair: 'long', hairColor: 3, eyes: 1 }, LEO = { body: 'a', skin: 3, hair: 'short', hairColor: 1 };
const PEOPLE = [
  ['partner (Sam) by era', [
    { p: { who: 'partner', age: 23, look: SAM, pose: 'stand', clothes: 'hoodie', colors: { top: '#8a72a8', top2: '#76609a', bottom: '#3d4a63' } }, cap: '2016, stand' },
    { p: { who: 'partner', age: 23, look: SAM, pose: 'walk', clothes: 'hoodie', colors: { top: '#8a72a8', top2: '#76609a', bottom: '#3d4a63' }, t: 0.3 }, cap: 'walk' },
    { p: { who: 'partner', age: 32, look: SAM, pose: 'sit', year: 2025, clothes: 'tee' }, cap: '2025, sit (tee)', lift: 0.44 },
    { p: { who: 'partner', age: 32, look: SAM, pose: 'cook', year: 2025, clothes: 'knit' }, cap: 'cook (knit)' },
    { p: { who: 'partner', age: 32, look: SAM, pose: 'eat', year: 2025, clothes: 'hoodie' }, cap: 'eat', lift: 0.44 },
    { p: { who: 'partner', age: 32, look: SAM, pose: 'stand', year: 2025, clothes: 'hoodie', hold: 'baby', baby: { age: 0.5, look: MIA, colors: { top: '#e5704f' } } }, cap: 'holding Mia' },
    { p: { who: 'partner', age: 46, look: SAM, pose: 'phone', year: 2038, clothes: 'knit' }, cap: '2038, phone' },
    { p: { who: 'partner', age: 46, look: SAM, pose: 'read', year: 2038, clothes: 'pyjamas' }, cap: 'read in bed', lift: 0.52 },
    { p: { who: 'partner', age: 46, look: SAM, pose: 'sleep', year: 2038, clothes: 'pyjamas' }, cap: 'sleep', lift: 0.52, wide: true }]],
  ['baby (0–1) and toddler (1–3)', [
    { p: { who: 'kid', age: 0.3, look: MIA, pose: 'sleep', colors: { blanket: '#a9c7d8' } }, cap: 'baby, sleep' },
    { p: { who: 'kid', age: 0.6, look: MIA, pose: 'sit', colors: { top: '#f2d58a' }, t: 1.2 }, cap: 'baby, sit' },
    { p: { who: 'kid', age: 0.9, look: LEO, pose: 'crawl', colors: { top: '#a9cbe0' }, t: 0.4 }, cap: 'baby, crawl' },
    { p: { who: 'kid', age: 0.7, look: MIA, pose: 'arms', colors: { top: '#e5704f' } }, cap: 'baby, arms', lift: 0.3 },
    { p: { who: 'kid', age: 1.4, look: MIA, pose: 'stand', colors: { top: '#e5704f' } }, cap: 'toddler 1, stand' },
    { p: { who: 'kid', age: 1.6, look: MIA, pose: 'walk', colors: { top: '#e5704f' }, t: 0.2 }, cap: 'walk' },
    { p: { who: 'kid', age: 2.2, look: LEO, pose: 'play', colors: { top: '#5f9ac8', bottom: '#c84f43' }, t: 0.7 }, cap: '2, play' },
    { p: { who: 'kid', age: 2.5, look: MIA, pose: 'eat', colors: { top: '#e3b04a' } }, cap: '2, eat (high chair)', lift: 0.8 },
    { p: { who: 'kid', age: 3.2, look: LEO, pose: 'cheer', colors: { top: '#6b9a7a' }, t: 0.1 }, cap: '3, cheer' },
    { p: { who: 'kid', age: 2.8, look: MIA, pose: 'sleep', colors: { blanket: '#e8b7b0' } }, cap: '3, sleep', lift: 0.42 }]],
  ['schoolkid (7, 11) and teen (14, 17)', [
    { p: { who: 'kid', age: 7, look: MIA, pose: 'stand', clothes: 'hoodie', colors: { top: '#e5704f', bottom: '#5f7fa8' } }, cap: '7, stand' },
    { p: { who: 'kid', age: 7, look: MIA, pose: 'walk', clothes: 'tee', colors: { top: '#e3b04a', bottom: '#5f7fa8' }, t: 0.25 }, cap: '7, walk' },
    { p: { who: 'kid', age: 11, look: LEO, pose: 'play', clothes: 'hoodie', colors: { top: '#5f9ac8', bottom: '#3d4a63' } }, cap: '11, play', lift: 0.32 },
    { p: { who: 'kid', age: 11, look: LEO, pose: 'write', clothes: 'tee', colors: { top: '#6b9a7a', bottom: '#3d4a63' } }, cap: '11, homework', lift: 0.32 },
    { p: { who: 'kid', age: 11, look: LEO, pose: 'sleep', clothes: 'pyjamas', colors: { top: '#a9cbe0', bottom: '#a9cbe0', blanket: '#5f9ac8' } }, cap: '11, sleep', lift: 0.4, wide: true },
    { p: { who: 'kid', age: 14, look: MIA, pose: 'phone', clothes: 'hoodie', colors: { top: '#8a72a8', bottom: '#3d4a63' } }, cap: '14, phone' },
    { p: { who: 'kid', age: 14, look: MIA, pose: 'desk', clothes: 'tee', colors: { top: '#e5704f', bottom: '#3d4a63' } }, cap: '14, desk', lift: 0.4 },
    { p: { who: 'kid', age: 17, look: LEO, pose: 'read', clothes: 'hoodie', colors: { top: '#4f6f80', bottom: '#33405a' } }, cap: '17, read', lift: 0.4 },
    { p: { who: 'kid', age: 17, look: LEO, pose: 'walk', clothes: 'tee', colors: { top: '#e9e6df', bottom: '#55606a' }, t: 0.5 }, cap: '17, walk' }]],
  ['parents, friends', [
    { p: { who: 'parent', age: 45, look: 'mum', pose: 'stand', clothes: 'knit', colors: { top: '#a86a7a', top2: '#94586a' } }, cap: 'mum 45' },
    { p: { who: 'parent', age: 62, look: 'mum', pose: 'cook', clothes: 'knit', colors: { top: '#a86a7a', top2: '#94586a' }, glasses: true }, cap: 'mum 62' },
    { p: { who: 'parent', age: 78, look: 'mum', pose: 'sit', clothes: 'knit', colors: { top: '#a86a7a', top2: '#94586a' }, glasses: true }, cap: 'mum 78', lift: 0.44 },
    { p: { who: 'parent', age: 47, look: 'dad', pose: 'stand', clothes: 'shirt' }, cap: 'dad 47' },
    { p: { who: 'parent', age: 64, look: 'dad', pose: 'read', clothes: 'knit', colors: { top: '#6b7f96', top2: '#5a6d84' }, glasses: true }, cap: 'dad 64', lift: 0.5 },
    { p: { who: 'parent', age: 80, look: 'dad', pose: 'walk', clothes: 'coat', glasses: true, t: 0.4 }, cap: 'dad 80' },
    { p: { who: 'max', age: 32, look: 'max', pose: 'talk', clothes: 'hoodie', colors: { top: '#6b9a7a', top2: '#5d8a6b', bottom: '#46506a' }, t: 0.8 }, cap: 'Max' },
    { p: { who: 'dana', age: 34, look: 'dana', pose: 'stand', clothes: 'shirt', year: 2025 }, cap: 'Dana' },
    { p: { who: 'colleague', age: 29, look: 0, pose: 'stand', clothes: 'hoodie', year: 2025 }, cap: 'colleague' },
    { p: { who: 'colleague', age: 41, look: 3, pose: 'desk', clothes: 'shirt', year: 2018 }, cap: 'colleague', lift: 0.46 },
    { p: { who: 'colleague', age: 36, look: 5, pose: 'talk', clothes: 'knit', year: 2034, t: 1.3 }, cap: 'colleague' }]],
  ['Byte the cat, a dog', [
    { p: { who: 'cat', age: 2, pose: 'sleep', look: { kind: 'cat', fur: 'tabby' } }, cap: 'cat, sleep' },
    { p: { who: 'cat', age: 2, pose: 'sit', look: { kind: 'cat', fur: 'tabby' } }, cap: 'sit' },
    { p: { who: 'cat', age: 2, pose: 'walk', look: { kind: 'cat', fur: 'tabby' }, t: 0.3 }, cap: 'walk' },
    { p: { who: 'cat', age: 2, pose: 'loaf', look: { kind: 'cat', fur: 'tabby' } }, cap: 'loaf' },
    { p: { who: 'cat', age: 2, pose: 'keyboard', look: { kind: 'cat', fur: 'tabby' }, facing: -1 }, cap: 'on the keyboard', lift: 0.76 },
    { p: { who: 'cat', age: 17, pose: 'sit', look: { kind: 'cat', fur: 'tabby' } }, cap: 'old Byte, 17' },
    { p: { who: 'cat', age: 4, pose: 'sit', look: { kind: 'cat', fur: 'ginger' } }, cap: 'ginger' },
    { p: { who: 'cat', age: 4, pose: 'sleep', look: { kind: 'cat', fur: 'black' } }, cap: 'black' },
    { p: { who: 'dog', age: 4, pose: 'sit' }, cap: 'dog, sit' },
    { p: { who: 'dog', age: 4, pose: 'walk', t: 0.2 }, cap: 'walk' },
    { p: { who: 'dog', age: 4, pose: 'sleep' }, cap: 'sleep' }]]
];

// the aging sheet: looks × the ages (a row's second look at the odd ones); each age wears its era (the year the hero
// born in 1992 is that age)
const AGES = [18, 25, 32, 40, 50];
const LOOKS = [
  ['default', { body: 'a', skin: 2, hair: 'short', hairColor: 1 }],
  ['beard, thinning', { body: 'a', skin: 1, hair: 'short', hairColor: 2, beard: true, thin: true }],
  ['long hair, greys early', { body: 'b', skin: 0, hair: 'long', hairColor: 4, grey: 'early' }],
  ['curly, goatee, crown; bun, greys late', { body: 'a', skin: 4, hair: 'curly', hairColor: 0, beard: 'goatee', thin: 'crown' }, { body: 'b', skin: 3, hair: 'bun', hairColor: 5, grey: 'late' }]
];
const AGE_CLOTHES = { 18: 'hoodie', 25: 'shirt', 32: 'tee', 40: 'knit', 50: 'knit' };
const AGE_WEIGHT = { 18: 70, 25: 73, 32: 77, 40: 80, 50: 82 };

module.exports = async ({ page, desktop, ev, sleep, log }) => {
  const out = process.argv.slice(2).find((a, i) => i > 0 && !a.startsWith('--') && !/^\d+$/.test(a)) || path.join(os.tmpdir(), 'dev-life-homes');
  fs.mkdirSync(out, { recursive: true });
  const tmp = path.join(os.tmpdir(), 'dev-life-homes');
  fs.mkdirSync(tmp, { recursive: true });
  const save = async (name, js, dir) => {
    const url = await ev(js);
    if (typeof url !== 'string' || !url.startsWith('data:image/png')) { log('FAILED ' + name + ': ' + String(url).slice(0, 400)); return; }
    const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    fs.writeFileSync(path.join(dir || out, name + '.png'), buf);
    log(path.join(dir || out, name + '.png') + ' ' + Math.round(buf.length / 1024) + ' KB');
  };
  const check = async (js) => { const r = await ev(js); if (typeof r === 'string' && r.startsWith('EXC')) log(r); return r; };

  await desktop(1280, 800);
  await page('dev-life', 1500);
  await check(`document.getElementById('start').hidden = true; I18N.set('en'); S = null; 'ok'`);
  for (const f of ['dorm-2010', 'flat-2016', 'family-2025', 'house-2038']) await check(FIX(f));
  await check(LIB);
  // --all: every home of data/homes.js through the stock scene at day, evening and night, one PNG each (home-<id>-<when>)
  if (process.argv.indexOf('--all') >= 0) {
    const ids = await ev(`HOMES.map((h) => h.id)`);
    for (const id of ids) {
      for (const [tag, hh, act, detail] of [['day', 11, 'hobby', 'reading'], ['evening', 20, 'study', 'backend'], ['night', 2, 'sleep', null]]) {
        await save('home-' + id + '-' + tag, `(() => {
          const id = ${JSON.stringify(id)}, h = HOMES.find((x) => x.id === id);
          const fx = id === 'dorm' || id === 'shared-flat' ? 'dorm-2010' : h.fits >= 3 ? 'family-2025' : 'flat-2016';
          const y = Math.max(+h.from, fx === 'dorm-2010' ? 2012 : fx === 'family-2025' ? 2025 : 2016);
          const st = __hs.state(fx, id, [y, 10, 8, ${hh}, 18], { act: ${JSON.stringify(act)}, place: 'home', vignette: null, detail: ${JSON.stringify(detail)} });
          const c = __hs.stage(RoomsArt.layout(id), 100);
          Scene.attach(c); Scene.setInsets(() => ({ top: 4, right: 4, bottom: 4, left: 4 })); Scene.debug.weather = 'clear';
          S = st;
          try { Scene.frame(st, 0); } finally { S = null; }
          return c.toDataURL('image/png');
        })()`);
      }
    }
    log('page errors above, if any; every home in ' + out);
    return;
  }
  const pv = previewScene();
  if (pv.notes.length) log('render/scene.js changed: the household patch did not apply (' + pv.notes.join(', ') + '); the stock scene draws the family');
  else log('render/scene.js patched for the preview: ' + (await check(pv.src + '\n;typeof ScenePreview.frame')));

  // the homes at evening
  await save('homes-evening', `__hs.homes(${JSON.stringify(EVENING)}, 720, 'The homes at evening — the fixtures through the scene, the family placed by PeopleArt.household')`);
  await save('homes-more', `__hs.homes(${JSON.stringify(MORE)}, 460, 'More homes — the fixtures moved in time')`);
  await check(`S = null; 'ok'`);

  // the people
  await save('people-sheet', `(() => {
    const rows = ${JSON.stringify(PEOPLE)};
    const sc = 92, CW = 88, RH = 200, LW = 104, cols = 11;
    const [c, g] = __hs.canvas(LW + cols * CW + 10, 40 + rows.length * RH);
    __hs.label(g, 'PeopleArt — who × age × pose (scale ' + sc + ' px per metre)', 12, 24, { font: '600 15px Segoe UI, Arial' });
    rows.forEach(([title, cells], r) => {
      const y0 = 40 + r * RH, fy = y0 + RH - 38;
      g.fillStyle = '#e2d6c2'; g.fillRect(0, y0, c.width, RH - 30);
      g.fillStyle = '#8fa79a'; g.fillRect(0, fy - 0.9 * sc, c.width, 0.9 * sc);
      g.fillStyle = '#b98a5e'; g.fillRect(0, fy, c.width, 12);
      __hs.label(g, title, 8, y0 + 16, { font: '600 11px Segoe UI, Arial' });
      let x = LW;
      cells.forEach((cell) => {
        const p = Object.assign({}, cell.p);
        if (typeof p.look === 'string' || typeof p.look === 'number') p.look = PeopleArt.lookOf(p.who, { hero: { look: { skin: 2, hairColor: 1 } } }, p.look === 'mum' ? 0 : p.look === 'dad' ? 1 : p.look);
        const w = cell.wide ? CW * 1.7 : CW;
        const lift = (cell.lift || 0) * sc;
        if (lift) { g.fillStyle = 'rgba(110, 74, 49, 0.35)'; g.fillRect(x + w * 0.18, fy - lift, w * 0.64, lift); }
        PeopleArt.draw(g, x + w * 0.42, fy - lift, sc, p);
        __hs.label(g, cell.cap, x + w / 2, fy + 24, { align: 'center', font: '10px Segoe UI, Arial', color: '#5a4c48' });
        x += w;
      });
    });
    return __hs.png(c, 4);
  })()`);

  // the hero aging
  await save('aging-sheet', `(() => {
    const ages = ${JSON.stringify(AGES)}, looks = ${JSON.stringify(LOOKS)}, clothes = ${JSON.stringify(AGE_CLOTHES)}, kg = ${JSON.stringify(AGE_WEIGHT)};
    const sc = 90, CW = 112, RH = 208, LW = 118, FACE = 92;
    const [c, g] = __hs.canvas(LW + ages.length * (CW + FACE) + 10, 60 + looks.length * RH);
    __hs.label(g, 'HeroArt — aging 18 → 50 and the clothes of each age\\'s era (born 1992: 2010, 2017, 2024, 2032, 2042); the face at 3×', 12, 24, { font: '600 15px Segoe UI, Arial' });
    ages.forEach((a, i) => __hs.label(g, a + ' · ' + (1992 + a) + ' · ' + clothes[a], LW + i * (CW + FACE) + (CW + FACE) / 2, 48, { align: 'center' }));
    looks.forEach(([name, look0, look1], r) => {
      const y0 = 58 + r * RH, fy = y0 + RH - 26;
      g.fillStyle = '#e9dcc6'; g.fillRect(0, y0, c.width, RH - 12);
      g.fillStyle = '#8fa79a'; g.fillRect(0, fy - 0.9 * sc, c.width, 0.9 * sc);
      g.fillStyle = '#b98a5e'; g.fillRect(0, fy, c.width, 10);
      __hs.label(g, name, 8, y0 + 20, { font: '600 12px Segoe UI, Arial' });
      ages.forEach((a, i) => {
        const look = look1 && i % 2 ? look1 : look0;
        const p = { pose: 'stand', t: 0.6, facing: 1, age: a, heightCm: 178, weightKg: kg[a], look, glasses: a >= 40 && r % 2 === 0, clothes: clothes[a], mood: 0.3, year: 1992 + a, seed: 3 };
        const x = LW + i * (CW + FACE);
        HeroArt.draw(g, x + CW * 0.45, fy, sc, p);
        // the face at 3×: the puppet drawn large, clipped round the head
        const big = 3 * sc, M = HeroArt.measures(p), hx = x + CW + FACE / 2 - 6;
        const top = HeroArt.bounds(0, 0, big, p).y;
        g.save(); g.beginPath(); g.arc(hx, y0 + 80, FACE / 2 - 4, 0, 2 * Math.PI); g.fillStyle = '#f6efe4'; g.fill(); g.clip();
        HeroArt.draw(g, hx - 0.09 * big, y0 + 80 - top - M.headR * big * 1.05, big, Object.assign({}, p, { shadow: false }));
        g.restore();
      });
    });
    return __hs.png(c, 4);
  })()`);

  // the furniture, and the home office by era
  await save('furniture-sheet', `(() => {
    const ids = FurnitureArt.IDS.filter((id) => id !== 'workplace');
    const sc = 62, CW = 150, CH = 170, cols = 9, rows = Math.ceil(ids.length / cols);
    const offices = [
      ['2010: small desk, stool', { desk: 'small-desk', chair: 'stool', lamp: 'ceiling-light' }, []],
      ['2016: office chair, lamp, a plant, a poster', { desk: 'small-desk', chair: 'office-chair-basic', lamp: 'desk-lamp' }, ['plant-small', 'poster-space']],
      ['2025: standing desk, ergonomic, plants, photo, cat bed, shelf', { desk: 'standing-desk', chair: 'ergonomic-chair', lamp: 'desk-lamp' }, ['plant-big', 'plant-small', 'family-photo', 'cat-bed', 'shelf-books']],
      ['2038: top chair, whiteboard, panels', { desk: 'standing-desk', chair: 'top-ergonomic-chair', lamp: 'window-place' }, ['plant-big', 'plant-big', 'family-photo', 'cat-bed', 'shelf-books', 'whiteboard', 'acoustic-panels']]
    ];
    const OW = 330, OH = 300, osc = 92;
    const [c, g] = __hs.canvas(cols * CW + 20, 40 + rows * CH + 40 + OH);
    __hs.label(g, 'FurnitureArt — every id (scale ' + sc + ' px per metre); the home office by S.desk', 12, 24, { font: '600 15px Segoe UI, Arial' });
    ids.forEach((id, i) => {
      const x = 10 + (i % cols) * CW, y = 40 + Math.floor(i / cols) * CH;
      g.fillStyle = '#e9dcc6'; g.fillRect(x, y, CW - 8, CH - 8);
      g.fillStyle = '#b98a5e'; g.fillRect(x, y + CH - 40, CW - 8, 6);
      const s = FurnitureArt.size(id);
      const k = Math.min(sc, (CW - 30) / Math.max(0.3, s.w + (id === 'toy-box' ? 0.3 : 0)), (CH - 60) / Math.max(0.3, s.h));
      g.save(); g.beginPath(); g.rect(x, y, CW - 8, CH - 8); g.clip();
      FurnitureArt.draw(g, id, x + (CW - 8 - s.w * k) / 2, y + CH - 40, k, { seed: 2, year: id === 'tv' ? 2016 : id === 'car' ? 2025 : undefined });
      g.restore();
      __hs.label(g, id, x + (CW - 8) / 2, y + CH - 16, { align: 'center', font: '11px Segoe UI, Arial', color: '#5a4c48' });
    });
    const y1 = 40 + rows * CH + 30;
    offices.forEach(([name, items, extras], i) => {
      const x = 10 + i * (OW + 8);
      g.fillStyle = '#e6dccb'; g.fillRect(x, y1, OW, OH);
      g.fillStyle = '#a9b6c0'; g.fillRect(x, y1 + OH - 40 - 1.05 * osc, OW, 1.05 * osc);
      g.fillStyle = '#b98a5e'; g.fillRect(x, y1 + OH - 40, OW, 40);
      g.save(); g.beginPath(); g.rect(x, y1, OW, OH); g.clip();
      FurnitureArt.draw(g, 'workplace', x + 0.9 * osc, y1 + OH - 40, osc, { w: FurnitureArt.size(items.desk).w > 1.3 ? 1.3 : FurnitureArt.size(items.desk).w, items, extras, room: { x0: -0.85, x1: 2.6 } });
      g.restore();
      __hs.label(g, name, x + 6, y1 + 16, { font: '11px Segoe UI, Arial' });
    });
    return __hs.png(c);
  })()`, tmp);

  await check(`S = null; 'ok'`);
  log('page errors above, if any; sheets in ' + out);
};
