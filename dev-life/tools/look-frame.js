'use strict';

// Dev Life — tools/look-frame.js: the scene's screenshots (spec/plan.md › Session 1 · B, Session 2 · C): the dorm of
// the `dorm-2010` fixture drawn by render/scene.js at several hours (morning tea, the golden evening, the night with
// the lamps and the screen, the late night by the screen's light only, everyone asleep), the hero walking; the
// places out of home laid over the room (render/vignettes.js: a lecture, an exam in the January session, the campus
// café, the IT club in the evening) with the effects' pop-ups; a snowy winter morning; the shared flat at evening
// (the hero cooking, Max and the third flatmate in the kitchen); the hero's pose and look sheet; the other fixtures
// drawn once (they must draw something neutral, with no page errors). Desktop 1440 × 900 and phone 390 × 844 (and a
// phone in landscape for the dorm). game.js is not driven: the steps load a fixture, set the date, the hour and
// what the hero does (S.now), and call Scene.frame(S, 0) on #scene. A steps file for tools/cdp.js (docs/testing.md):
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/look-frame.js <out-dir> --limit 300   (from the repo root)
//   … --places   only the work and life places of session 3 · track D (desktop and phone), the cards, no errors
//
// It prints the page's errors (there must be none) and writes desktop-*.png (1440 × 900 saved at 0.8), phone-*.png
// (390 × 844, portrait) and land-*.png (844 × 390) — phones at 1×, so the files stay small — and hero-sheet.png into
// the out-dir; the other fixtures' fixture-*.png go to dev-life-fixtures in the system temp folder (a check, not the
// look). dev-life/docs/look/ holds a chosen few (keep that folder under about 2.5 MB: replace, do not add). Look at
// every picture. The work and life places (session 3 · track D) come from the other fixtures at their moments: the
// office by era and company kind (2016's open space, a bank, a startup, 2025, the 2030s, late at night), the meeting
// (a stand-up, at the table, a call from home, holograms), the gym and the pool, the park (a run in autumn 2038 and in
// the snow, a bike in a summer dusk, football), the town café, the conference (and the hero's talk), the kindergarten
// gate, the tram of 2010 / 2016 / 2038 and the doctor; a few of them also as place-*.png, the panel alone and small
// (those are the ones kept in docs/look/). Owner: session 1 · track B, session 2 · track C, session 3 ·
// track D (the places).

const fs = require('fs');
const path = require('path');

const FIX = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name + '.js'), 'utf8');

// the moments: name → { date: [y, m, d, h, min], now: S.now's fields, weather (null = the day's own), home, more }
// (more: a line of JS run on S before drawing, e.g. the university's phase)
const HOME = (act, detail) => ({ act, place: 'home', vignette: null, detail: detail || null });
const OUT = (act, vignette, detail) => ({ act, place: 'out', vignette: vignette || null, detail: detail || null });
const MOMENTS = {
  '1-morning': { date: [2010, 10, 13, 8, 10], now: HOME('chores'), weather: 'clear' },
  '2-evening': { date: [2010, 10, 13, 18, 20], now: HOME('hobby', 'reading'), weather: 'clear' },
  '3-night': { date: [2010, 10, 13, 21, 30], now: HOME('study', 'prog-basics'), weather: null },
  '4-late': { date: [2010, 10, 14, 0, 40], now: HOME('study', 'prog-basics'), weather: 'clear' },
  '5-asleep': { date: [2010, 10, 14, 3, 0], now: HOME('sleep'), weather: 'rain' },
  // out of home: the place is S.now.vignette, as the sim sets it (sim/routine.js › vignette, University.nowAt)
  'lecture': { date: [2010, 10, 13, 10, 15], now: OUT('classes', 'lecture'), weather: 'cloudy' },
  'exam': { date: [2011, 1, 18, 10, 40], now: OUT('classes', 'exam', 'calculus'), weather: 'snow', more: "S.uni.phase = 'session'" },
  'cafe': { date: [2010, 10, 15, 16, 30], now: OUT('friends', 'campus-cafe'), weather: 'clear' },
  'club': { date: [2010, 10, 14, 19, 10], now: OUT('hobby', 'it-club', 'it-club'), weather: 'rain' },
  'winter': { date: [2011, 1, 22, 11, 0], now: HOME('hobby', 'reading'), weather: 'snow' },
  'spring': { date: [2011, 4, 27, 17, 40], now: HOME('study', 'web'), weather: 'clear' },
  'flat-evening': { date: [2012, 10, 17, 19, 20], now: HOME('chores'), weather: 'clear', home: 'shared-flat' },
  'flat-night': { date: [2012, 10, 17, 22, 30], now: HOME('study', 'web'), weather: null, home: 'shared-flat' },
  // session 3 · track D: the work and life places, each from the fixture of its years (fix), the job's kind by more
  'office-open': { fix: 'flat-2016', date: [2016, 3, 14, 11, 0], now: OUT('work', 'office'), weather: 'clear' },
  'office-bank': { fix: 'flat-2016', date: [2013, 11, 20, 10, 0], now: OUT('work', 'office'), weather: 'rain', more: "S.job.kind = 'bank'" },
  'office-startup': { fix: 'flat-2016', date: [2019, 5, 15, 17, 30], now: OUT('work', 'office'), weather: 'clear', more: "S.job.kind = 'startup'" },
  'office-modern': { fix: 'family-2025', date: [2025, 6, 18, 14, 0], now: OUT('work', 'office'), weather: 'cloudy' },
  'office-2035': { fix: 'family-2025', date: [2035, 9, 10, 10, 30], now: OUT('work', 'office'), weather: 'clear' },
  'office-late': { fix: 'flat-2016', date: [2016, 11, 24, 20, 40], now: OUT('work', 'office'), weather: 'rain' },
  'meeting': { fix: 'flat-2016', date: [2016, 3, 15, 9, 30], now: OUT('work', 'meeting'), weather: 'clear' },
  'meeting-table': { fix: 'family-2025', date: [2025, 6, 18, 15, 0], now: OUT('work', 'meeting'), weather: 'clear' },
  // (the fixtures' job lines lose `where` to a comment: set it)
  'meeting-call': { fix: 'house-2038', date: [2024, 2, 7, 11, 0], now: OUT('work', 'meeting'), weather: 'snow', more: "S.job.where = 'remote'" },
  'meeting-holo': { fix: 'house-2038', date: [2038, 10, 1, 14, 0], now: OUT('work', 'meeting'), weather: 'clear', more: "S.job.where = 'remote'" },
  'gym': { fix: 'flat-2016', date: [2016, 3, 16, 19, 0], now: OUT('sport', 'gym', 'gym'), weather: 'clear' },
  'pool': { fix: 'family-2025', date: [2025, 6, 19, 7, 30], now: OUT('sport', 'gym', 'swimming'), weather: 'clear' },
  'park': { fix: 'house-2038', date: [2038, 10, 2, 10, 24], now: OUT('sport', 'park', 'running'), weather: 'clear' },
  'park-winter': { fix: 'flat-2016', date: [2017, 1, 15, 13, 0], now: OUT('sport', 'park', 'running'), weather: 'snow' },
  'park-bike': { fix: 'family-2025', date: [2025, 7, 5, 21, 10], now: OUT('sport', 'park', 'cycling'), weather: 'clear' },
  'park-football': { fix: 'flat-2016', date: [2016, 5, 21, 11, 0], now: OUT('sport', 'park', 'football'), weather: 'cloudy' },
  'city-cafe': { fix: 'flat-2016', date: [2016, 3, 18, 20, 30], now: OUT('friends', 'cafe'), weather: 'rain' },
  'conference': { fix: 'family-2025', date: [2025, 6, 19, 11, 0], now: OUT('other', 'conference'), weather: 'clear' },
  'conference-talk': { fix: 'house-2038', date: [2038, 5, 14, 15, 0], now: OUT('other', 'conference', 'talk'), weather: 'clear' },
  'kindergarten': { fix: 'family-2025', date: [2027, 2, 10, 8, 15], now: OUT('family', 'kindergarten'), weather: 'snow' },
  'kindergarten-autumn': { fix: 'family-2025', date: [2026, 9, 15, 8, 20], now: OUT('family', 'kindergarten'), weather: 'clear' },
  'train': { fix: 'flat-2016', date: [2016, 3, 14, 8, 10], now: OUT('commute', 'train'), weather: 'clear' },
  'train-2010': { date: [2010, 11, 3, 15, 0], now: OUT('commute', 'train'), weather: 'rain' },
  'train-2038': { fix: 'house-2038', date: [2038, 10, 1, 21, 0], now: OUT('commute', 'train'), weather: 'clear' },
  'hospital': { fix: 'family-2025', date: [2025, 11, 12, 10, 0], now: OUT('other', 'hospital'), weather: 'cloudy' }
};
const PLACES_D = ['office-open', 'office-bank', 'office-startup', 'office-modern', 'office-2035', 'office-late', 'meeting', 'meeting-table',
  'meeting-call', 'meeting-holo', 'gym', 'pool', 'park', 'park-winter', 'park-bike', 'park-football', 'city-cafe', 'conference',
  'conference-talk', 'kindergarten', 'kindergarten-autumn', 'train', 'train-2010', 'train-2038', 'hospital'];
const PLACES_P = ['office-open', 'office-2035', 'meeting', 'meeting-call', 'gym', 'pool', 'park', 'city-cafe', 'conference-talk',
  'kindergarten', 'train', 'hospital'];
const PLACES_CROP = ['office-startup', 'meeting-call', 'park', 'conference-talk', 'kindergarten-autumn', 'train-2038'];   // docs/look/place-*.png
const ONLY_PLACES = process.argv.includes('--places');      // only the work and life places (a quick look)
const DESKTOP = ['1-morning', '2-evening', '3-night', '4-late', '5-asleep', 'lecture', 'exam', 'cafe', 'club', 'winter', 'spring', 'flat-evening', 'flat-night'];
const PHONE = ['1-morning', '3-night', 'lecture', 'exam', 'cafe', 'club', 'winter', 'flat-evening'];
const LAND = ['1-morning', '3-night', 'flat-evening'];

module.exports = async ({ page, desktop, phone, ev, send, sleep, log }) => {
  const out = process.argv.slice(2).find((a, i) => i > 0 && !a.startsWith('--') && !/^\d+$/.test(a)) || path.join(require('os').tmpdir(), 'cdp-out');
  // a screenshot at the CSS size × zoom (a phone's 2× pixels halved, so the files stay small)
  const shot = async (name, w, h, zoom, dir) => {
    const k = (zoom || 1) / ((await ev('window.devicePixelRatio')) || 1);
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: k }, captureBeyondViewport: false });
    fs.writeFileSync(path.join(dir || out, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  // the vignette's panel alone, small (place-*.png: the pictures kept in docs/look/); its rect is the last one
  // Vignettes.draw was given (recorded by a wrapper set up below)
  const crop = async (name, zoom) => {
    const r0 = JSON.parse(await ev('JSON.stringify(window.__vigRect || null)'));
    if (!r0) return;
    const k = zoom / ((await ev('window.devicePixelRatio')) || 1);
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: r0[0], y: r0[1], width: r0[2], height: r0[3], scale: k }, captureBeyondViewport: false });
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const DESK_ZOOM = 0.8;
  const fixDir = path.join(require('os').tmpdir(), 'dev-life-fixtures');
  fs.mkdirSync(fixDir, { recursive: true });
  const check = async (what) => { const r = await ev(what); if (typeof r === 'string' && r.startsWith('EXC')) log(r); return r; };

  await desktop(1440, 900);
  await page('dev-life', 1500);
  // the start screen stays (no life is played): game.js would draw its backdrop over every frame of the steps
  await check(`document.getElementById('start').hidden = true; I18N.set('en'); if (typeof Game !== 'undefined') Game.backdrop = () => null;
    const vd = Vignettes.draw; Vignettes.draw = function (c, r) { window.__vigRect = [r.x, r.y, r.w, r.h]; return vd.apply(this, arguments); }; 'ok'`);
  for (const f of ['dorm-2010', 'flat-2016', 'family-2025', 'house-2038']) await check(FIX(f));

  // put the dorm fixture at a moment; the steps call Scene.frame themselves (game.js keeps drawing the same S)
  const at = (name) => {
    const m = MOMENTS[name];
    const [y, mo, d, h, mi] = m.date;
    return check(`(() => {
      S = FIXTURES['${m.fix || 'dorm-2010'}']();
      S.hour = Cal.hourOf(${y}, ${mo}, ${d}, ${h}); S.frac = ${mi} / 60;
      S.now = Object.assign({ until: S.hour + 2 }, ${JSON.stringify(m.now)});
      ${m.home ? `S.home.id = '${m.home}';` : ''}
      ${m.more || ''};
      Scene.debug.weather = ${JSON.stringify(m.weather)};
      Scene.frame(S, 0); return 'ok';
    })()`);
  };

  for (const name of PLACES_D) {
    await at(name); await sleep(120); await shot('desktop-' + name, 1440, 900, DESK_ZOOM);
    if (PLACES_CROP.includes(name)) await crop('place-' + name, 0.55);
  }
  if (!ONLY_PLACES) for (const name of DESKTOP) { await at(name); await sleep(150); await shot('desktop-' + name, 1440, 900, DESK_ZOOM); }

  // the steps below move the time themselves: the life is kept in L and S is null, so game.js's loop does not draw
  // (and age the pop-ups, finish the walks) between a step and its screenshot
  const hold = () => check(`window.L = S; S = null; 'ok'`);
  const release = () => check(`S = window.L; 'ok'`);

  // the effects' pop-ups over the hero: at home, in a lecture, at the office
  for (const name of ONLY_PLACES ? ['office-open'] : ['3-night', 'lecture', 'office-open']) {
    await at(name);
    await hold();
    await check(`Bus.emit('pop', { kind: 'skill', id: 'fund', sign: 1 }); Bus.emit('pop', { kind: 'meter', id: 'energy', sign: -1 });
      Bus.emit('pop', { kind: 'money', id: 'parents', sign: 1 }); Scene.frame(L, 0.4); 'ok'`);
    await shot('desktop-pops-' + name, 1440, 900, DESK_ZOOM);
    await release();
  }

  // the hero gets up from the bed and walks to the desk (the walk pose in the room); then leaves for a lecture: the
  // walk to the door, the fade, the picture of the place
  if (!ONLY_PLACES) {
  await at('2-evening');
  await hold();
  await check(`L.now = { act: 'study', until: L.hour + 2, place: 'home', vignette: null, detail: 'prog-basics' };
    for (let i = 0; i < 9; i++) Scene.frame(L, 0.12); 'ok'`);
  await shot('desktop-6-walk', 1440, 900, DESK_ZOOM);
  await check(`L.now = { act: 'classes', until: L.hour + 2, place: 'out', vignette: null, detail: null };
    for (let i = 0; i < 7; i++) Scene.frame(L, 0.12); 'ok'`);
  await shot('desktop-7-leaving', 1440, 900, DESK_ZOOM);
  await check(`for (let i = 0; i < 20; i++) Scene.frame(L, 0.12); 'ok'`);
  await shot('desktop-8-out', 1440, 900, DESK_ZOOM);
  await release();
  }

  // every place id draws (the neutral stand-ins of session 3 · track D too), into a card-sized box: no errors
  await check(`(() => {
    S = FIXTURES['dorm-2010'](); S.hour = Cal.hourOf(2010, 10, 13, 12);
    const v = Scene.view(S); S = null;       // game.js stops drawing the scene over the cards
    const c = document.getElementById('scene'), ctx = c.getContext('2d'), d = window.devicePixelRatio || 1;
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#1d2233'; ctx.fillRect(0, 0, 1440, 900);
    const ids = Vignettes.IDS.concat(['dorm', 'party', 'hospital', 'unknown-place']);
    ids.forEach((id, i) => { const x = 20 + (i % 4) * 350, y = 20 + Math.floor(i / 4) * 140; Vignettes.draw(ctx, { x, y, w: 330, h: 124 }, id, v, 1.5); });
    return 'ok';
  })()`);
  await sleep(100);
  await shot('cards', 1440, 900, 0.5, fixDir);

  // the other fixtures: something neutral, no errors
  for (const f of ONLY_PLACES ? [] : ['flat-2016', 'family-2025', 'house-2038']) {
    await check(`S = FIXTURES['${f}'](); Scene.debug.weather = null; Scene.frame(S, 0); 'ok'`);
    await sleep(100);
    await shot('fixture-' + f, 1440, 900, 0.5, fixDir);
  }

  // a phone in portrait and in landscape
  await phone(390, 844);
  await sleep(300);
  for (const name of PLACES_P) { await at(name); await sleep(120); await shot('phone-' + name, 390, 844); }
  if (ONLY_PLACES) { log('errors above, if any; shots in ' + out + ', the cards in ' + fixDir); return; }
  for (const name of PHONE) { await at(name); await sleep(150); await shot('phone-' + name, 390, 844); }
  await phone(844, 390);
  await sleep(300);
  for (const name of LAND) { await at(name); await sleep(150); await shot('land-' + name, 844, 390); }

  // the hero sheet: every pose (the places' poses in the second row, with the holds), then looks by age, weight,
  // clothes, glasses; Max and the third flatmate
  await desktop(1440, 900);
  await sleep(300);
  await check(`(() => {
    S = null;
    const c = document.getElementById('scene'), ctx = c.getContext('2d'), d = window.devicePixelRatio || 1;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const pal = Palette.at(13, 'autumn');
    ctx.fillStyle = pal.wall; ctx.fillRect(0, 0, 1440, 900);
    for (const y of [270, 565, 860]) { ctx.fillStyle = '#8fa79a'; ctx.fillRect(0, y - 110, 1440, 110); ctx.fillStyle = pal.floor; ctx.fillRect(0, y, 1440, 40); }
    ctx.font = '600 13px Segoe UI, Arial'; ctx.fillStyle = '#4a3f3a'; ctx.textAlign = 'center';
    const base = { t: 1.7, facing: 1, age: 18, heightCm: 180, weightKg: 71, look: { body: 'a', skin: 2, hair: 'short', hairColor: 1, eyes: 0, beard: false },
      glasses: false, clothes: 'hoodie', mood: 0.45, seed: 3 };
    const row = (items, y, sc) => items.forEach(([label, o], i) => {
      const x = 70 + i * 128;
      HeroArt.draw(ctx, x, y, sc, Object.assign({}, base, o, { look: Object.assign({}, base.look, o.look || {}) }));
      ctx.fillStyle = '#4a3f3a'; ctx.fillText(label, x + (o.pose === 'sleep' ? 10 : 0), y + 24);
    });
    row(['stand', 'walk', 'run', 'sit', 'desk', 'play', 'eat', 'read', 'sleep', 'cheer', 'phone']
      .map((pose) => [pose, { pose, clothes: pose === 'sleep' ? 'pyjamas' : pose === 'run' ? 'sport' : 'hoodie' }]), 270, 150);
    const maxC = { top: Palette.TOPS[1], top2: Palette.shade(Palette.TOPS[1], -0.12), bottom: '#46506a', shoes: '#3a3f4a' };
    row([
      ['write', { pose: 'write', t: 1.0 }], ['write · think', { pose: 'write', t: 8.6 }], ['talk', { pose: 'talk', clothes: 'suit', age: 54, look: { beard: true, hairColor: 1 }, glasses: true }],
      ['board', { pose: 'board', facing: -1, clothes: 'suit', age: 54, look: { beard: true }, glasses: true }], ['cook', { pose: 'cook' }],
      ['sit · mug', { pose: 'sit', hold: 'mug', t: 0.2 }], ['sit · sip', { pose: 'sit', hold: 'mug', t: 4.0 }],
      ['Max · guitar', { pose: 'sit', hold: 'guitar', heightCm: 176, weightKg: 74, look: { skin: 1, hair: 'curly', hairColor: 0 }, colors: maxC }],
      ['flatmate', { pose: 'stand', heightCm: 166, weightKg: 58, look: { body: 'b', skin: 3, hair: 'long', hairColor: 1 }, colors: { top: Palette.TOPS[3] } }],
      ['mood −', { pose: 'write', mood: -0.9 }], ['tired', { pose: 'desk', tired: true, mood: -0.4 }]
    ], 565, 150);
    row([
      ['18, hoodie', {}],
      ['23, shirt, glasses', { age: 23, clothes: 'shirt', glasses: true, weightKg: 74 }],
      ['28, sweats, 95 kg', { age: 28, clothes: 'sweats', weightKg: 95, mood: -0.2 }],
      ['30, suit, beard', { age: 30, clothes: 'suit', weightKg: 78, look: { hair: 'buzz', beard: true } }],
      ['46, coat, grey', { age: 46, clothes: 'coat', glasses: true, weightKg: 82, look: { beard: true } }],
      ['sport, 64 kg', { age: 25, clothes: 'sport', weightKg: 64 }],
      ['Max', { heightCm: 176, weightKg: 74, look: { skin: 1, hair: 'curly', hairColor: 0 }, colors: maxC }],
      ['long hair', { heightCm: 168, weightKg: 60, look: { body: 'b', skin: 3, hair: 'long', hairColor: 3 }, colors: { top: Palette.TOPS[3] }, mood: 1 }],
      ['bun, low mood', { heightCm: 165, weightKg: 58, clothes: 'shirt', look: { body: 'b', skin: 0, hair: 'bun', hairColor: 5 }, mood: -1 }],
      ['kid, 7', { age: 7, heightCm: 130, weightKg: 26, look: { body: 'b', skin: 3, hair: 'ponytail', hairColor: 3 }, colors: { top: Palette.TOPS[4] } }],
      ['toddler, 1', { age: 1, heightCm: 76, weightKg: 10, clothes: 'sweats', look: { skin: 3, hair: 'buzz', hairColor: 1 } }]
    ].map(([l, o]) => [l, Object.assign({ pose: 'stand' }, o)]), 860, 150);
    return 'ok';
  })()`);
  await sleep(100);
  await shot('hero-sheet', 1440, 900, DESK_ZOOM);
  log('errors above, if any; shots in ' + out + ', the cards and the other fixtures in ' + fixDir);
};
