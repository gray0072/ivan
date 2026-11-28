'use strict';

// Dev Life — tools/look-frame.js: the look frame's screenshots (spec/plan.md › Session 1 · B): the dorm of the
// `dorm-2010` fixture drawn by render/scene.js at several hours (morning tea, the golden evening, the night with the
// lamps and the screen, the late night by the screen's light only, everyone asleep), at a phone's two shapes and a
// desktop; the hero's pose and look sheet; the other fixtures drawn once (they must draw something neutral, with no
// page errors). game.js is not driven: the steps load a fixture, set the hour and what the hero does, and call
// Scene.frame(S, 0) on #scene. A steps file for tools/cdp.js (docs/testing.md):
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/look-frame.js dev-life/docs/look     (from the repo root)
//
// It prints the page's errors (there must be none) and writes desktop-*.png (1440 × 900 saved at 0.8), phone-*.png
// (390 × 844, portrait) and land-*.png (844 × 390) — phones at 1×, so the files stay small — and hero-sheet.png into
// the out-dir; the other fixtures' fixture-*.png go to dev-life-fixtures in the system temp folder (a check, not the
// look). dev-life/docs/look/ holds the approved set. Look at every picture. Session 2 · track C keeps it working as
// the scene grows.

const fs = require('fs');
const path = require('path');

const FIX = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name + '.js'), 'utf8');

// the moments: [name, hour, minute, what the hero does (S.now), weather (null = the day's own)]
const MOMENTS = [
  ['1-morning', 8, 10, { act: 'chores', place: 'home', detail: null }, 'clear'],
  ['2-evening', 18, 20, { act: 'hobby', place: 'home', detail: 'reading' }, 'clear'],
  ['3-night', 21, 30, { act: 'study', place: 'home', detail: 'prog-basics' }, null],
  ['4-late', 0, 40, { act: 'study', place: 'home', detail: 'prog-basics' }, 'clear'],
  ['5-asleep', 3, 0, { act: 'sleep', place: 'home', detail: null }, 'rain']
];
const PHONE_MOMENTS = ['1-morning', '2-evening', '3-night'];

module.exports = async ({ page, desktop, phone, ev, send, sleep, log }) => {
  const out = process.argv.slice(2).find((a, i) => i > 0 && !a.startsWith('--')) || path.join(require('os').tmpdir(), 'cdp-out');
  // a screenshot at the CSS size × zoom (a phone's 2× pixels halved, so the files stay small)
  const shot = async (name, w, h, zoom, dir) => {
    const k = (zoom || 1) / ((await ev('window.devicePixelRatio')) || 1);
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: k }, captureBeyondViewport: false });
    fs.writeFileSync(path.join(dir || out, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const DESK_ZOOM = 0.8;
  const fixDir = path.join(require('os').tmpdir(), 'dev-life-fixtures');
  fs.mkdirSync(fixDir, { recursive: true });
  const check = async (what) => { const r = await ev(what); if (typeof r === 'string' && r.startsWith('EXC')) log(r); return r; };

  await desktop(1440, 900);
  await page('dev-life', 1500);
  await check(`document.getElementById('start').hidden = true; I18N.set('en'); 'ok'`);
  for (const f of ['dorm-2010', 'flat-2016', 'family-2025', 'house-2038']) await check(FIX(f));

  // put the dorm at a moment; the steps call Scene.frame themselves (game.js keeps drawing the same S meanwhile)
  const at = (m) => check(`(() => {
    S = FIXTURES['dorm-2010']();
    S.hour = Cal.hourOf(2010, 10, ${m[1] < 6 ? 14 : 13}, ${m[1]}); S.frac = ${m[2]} / 60;
    S.now = Object.assign({ until: S.hour + 1, vignette: null }, ${JSON.stringify(m[3])});
    Scene.debug.weather = ${JSON.stringify(m[4])};
    Scene.frame(S, 0); return 'ok';
  })()`);

  for (const m of MOMENTS) { await at(m); await sleep(150); await shot('desktop-' + m[0], 1440, 900, DESK_ZOOM); }

  // the hero gets up from the bed and walks to the desk (the walk pose in the room)
  await at(['walk', 18, 20, { act: 'hobby', place: 'home', detail: 'reading' }, 'clear']);
  await check(`S.now = { act: 'study', until: S.hour + 2, place: 'home', vignette: null, detail: 'prog-basics' };
    for (let i = 0; i < 9; i++) Scene.frame(S, 0.12); 'ok'`);
  await shot('desktop-6-walk', 1440, 900, DESK_ZOOM);

  // the other fixtures: something neutral, no errors
  for (const f of ['flat-2016', 'family-2025', 'house-2038']) {
    await check(`S = FIXTURES['${f}'](); Scene.debug.weather = null; Scene.frame(S, 0); 'ok'`);
    await sleep(100);
    await shot('fixture-' + f, 1440, 900, 0.5, fixDir);
  }

  // a phone in portrait and in landscape
  await phone(390, 844);
  await sleep(300);
  for (const name of PHONE_MOMENTS) { await at(MOMENTS.find((m) => m[0] === name)); await sleep(150); await shot('phone-' + name, 390, 844); }
  await phone(844, 390);
  await sleep(300);
  for (const name of PHONE_MOMENTS) { await at(MOMENTS.find((m) => m[0] === name)); await sleep(150); await shot('land-' + name, 844, 390); }

  // the hero sheet: every pose, then looks by age, weight, clothes, glasses; Max
  await desktop(1440, 900);
  await sleep(300);
  await check(`(() => {
    S = null;
    const c = document.getElementById('scene'), ctx = c.getContext('2d'), d = window.devicePixelRatio || 1;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const pal = Palette.at(13, 'autumn');
    ctx.fillStyle = pal.wall; ctx.fillRect(0, 0, 1440, 900);
    ctx.fillStyle = '#8fa79a'; ctx.fillRect(0, 230, 1440, 150); ctx.fillRect(0, 650, 1440, 150);
    ctx.fillStyle = pal.floor; ctx.fillRect(0, 380, 1440, 40); ctx.fillRect(0, 800, 1440, 100);
    ctx.font = '600 13px Segoe UI, Arial'; ctx.fillStyle = '#4a3f3a'; ctx.textAlign = 'center';
    const base = { t: 1.7, facing: 1, age: 18, heightCm: 180, weightKg: 71, look: { body: 'a', skin: 2, hair: 'short', hairColor: 1, eyes: 0, beard: false },
      glasses: false, clothes: 'hoodie', mood: 0.45, seed: 3 };
    const poses = ['stand', 'walk', 'run', 'sit', 'desk', 'play', 'eat', 'read', 'sleep', 'cheer', 'phone'];
    poses.forEach((pose, i) => {
      const x = 75 + i * 128;
      HeroArt.draw(ctx, x, 380, 190, Object.assign({}, base, { pose, clothes: pose === 'sleep' ? 'pyjamas' : pose === 'run' ? 'sport' : 'hoodie' }));
      ctx.fillText(pose, x + (pose === 'sleep' ? 10 : 0), 405);
    });
    const looks = [
      ['18, hoodie', {}],
      ['23, shirt, glasses', { age: 23, clothes: 'shirt', glasses: true, weightKg: 74 }],
      ['28, sweats, 95 kg', { age: 28, clothes: 'sweats', weightKg: 95, mood: -0.2 }],
      ['30, suit, beard', { age: 30, clothes: 'suit', weightKg: 78, look: { hair: 'buzz', beard: true } }],
      ['46, coat, grey', { age: 46, clothes: 'coat', glasses: true, weightKg: 82, look: { beard: true } }],
      ['sport, 64 kg', { age: 25, clothes: 'sport', weightKg: 64 }],
      ['Max', { heightCm: 176, weightKg: 74, look: { skin: 1, hair: 'curly', hairColor: 0 }, colors: { top: Palette.TOPS[1], top2: Palette.shade(Palette.TOPS[1], -0.12), bottom: '#46506a', shoes: '#3a3f4a' } }],
      ['long hair', { heightCm: 168, weightKg: 60, look: { body: 'b', skin: 3, hair: 'long', hairColor: 3 }, colors: { top: Palette.TOPS[3] }, mood: 1 }],
      ['bun, low mood', { heightCm: 165, weightKg: 58, clothes: 'shirt', look: { body: 'b', skin: 0, hair: 'bun', hairColor: 5 }, mood: -1 }],
      ['kid, 7', { age: 7, heightCm: 130, weightKg: 26, look: { body: 'b', skin: 3, hair: 'ponytail', hairColor: 3 }, colors: { top: Palette.TOPS[4] } }],
      ['toddler, 1', { age: 1, heightCm: 76, weightKg: 10, clothes: 'sweats', look: { skin: 3, hair: 'buzz', hairColor: 1 } }]
    ];
    looks.forEach(([label, o], i) => {
      const x = 75 + i * 128;
      HeroArt.draw(ctx, x, 800, 190, Object.assign({}, base, { pose: 'stand' }, o, { look: Object.assign({}, base.look, o.look || {}) }));
      ctx.fillStyle = '#f4efe6'; ctx.fillText(label, x, 830);
    });
    return 'ok';
  })()`);
  await sleep(100);
  await shot('hero-sheet', 1440, 900, DESK_ZOOM);
  log('errors above, if any; shots in ' + out + ', the other fixtures in ' + fixDir);
};
