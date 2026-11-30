'use strict';

// Dev Life — tools/garage-shots.js: a look at the homes and the garage of session 8 (spec/life.md › Home, The garage;
// spec/screens.md › The tabs): a sheet of the 🚗 Garage view's picture (render/garage.js) — a flat without a car
// (the bus stop, the bike), each car at the kerb, a family car and two cars by a flat, the house with a garden, the
// terraced house and the big house with their cars — at day, evening and night; then the game on a desktop and a
// phone: the Garage view before a car (the way now and the first step), after one (the cars to swap for, a second
// car), the 🏠 Home view with a home kept and rented out (the rent, what is left), the Move list with the new houses
// and their upkeep, and the scene of the big house with the car in its garage. It prints the page's errors and
// exits non-zero on one (tools/cdp.js). A steps file for tools/cdp.js:
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/garage-shots.js <out-dir> --limit 200
//
// It writes sheet-garage.png, desk-*.png and phone-*.png into the out-dir. Look at every one. Owner: session 8.

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const FIX = (name) => fs.readFileSync(path.join(root, 'tools', 'fixtures', name + '.js'), 'utf8');

// [label, fixture, year, home id | null, cars, means]
const ROWS = [
  ['flat, no car: tram and bus', 'flat-2016', 2016, null, [], 'transit'],
  ['flat, no car: the bike', 'flat-2016', 2016, null, [], 'bike'],
  ['flat: a used small car', 'flat-2016', 2016, null, ['used-small'], 'car'],
  ['flat: a new small car', 'flat-2016', 2018, null, ['new-small'], 'car'],
  ['own flat: a family car', 'family-2025', 2025, null, ['family'], 'car'],
  ['own flat: electric + premium', 'family-2025', 2025, null, ['premium', 'electric'], 'car'],
  ['house with a garden: family car', 'family-2025', 2025, 'house-garden', ['family'], 'car'],
  ['terraced house: on foot', 'family-2025', 2025, 'town-house', [], 'walk'],
  ['big house: premium + electric', 'family-2025', 2030, 'villa', ['premium', 'electric'], 'car']
];
const HOURS = [[11, 'day'], [19.4, 'evening'], [23, 'night']];

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send }) => {
  const check = async (what) => { const r = await ev(what); if (typeof r === 'string' && r.startsWith('EXC')) log(r); return r; };
  const sheet = async (name, w, h) => {
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: false });
    fs.writeFileSync(path.join(process.argv[3] || '.', name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  await desktop(1440, 900);
  await page('dev-life', 1500);
  await check(`document.getElementById('start').hidden = true; I18N.set('en'); 'ok'`);
  for (const f of ['flat-2016', 'family-2025']) await check(FIX(f));

  // the sheet: a row per case, a column per hour
  const TW = 460, TH = 230, W = 20 + HOURS.length * (TW + 10), H = 20 + ROWS.length * (TH + 10);
  await desktop(W, Math.min(H, 2400));
  await check(`(() => {
    const c = document.createElement('canvas'); c.id = 'grSheet'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;background:#222';
    document.body.appendChild(c); c.width = ${W}; c.height = ${H}; c.style.width = '${W}px'; c.style.height = '${H}px';
    const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, ${W}, ${H});
    const rows = ${JSON.stringify(ROWS)}, hours = ${JSON.stringify(HOURS)};
    rows.forEach((r, j) => hours.forEach(([h, tag], i) => {
      S = FIXTURES[r[1]]();
      S.hour = Cal.hourOf(r[2], 6, 12, Math.floor(h)); S.frac = h % 1;
      if (r[3]) S.home.id = r[3];
      S.home.cars = r[4].map((id) => ({ id, since: S.hour, paid: 100000 }));
      S.home.commute.means = r[5];
      g.save(); g.translate(10 + i * ${TW + 10}, 10 + j * ${TH + 10});
      GarageScene.draw(g, { x: 0, y: 0, w: ${TW}, h: ${TH} }, S, 0);
      g.restore();
      g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(r[0] + ' · ' + tag, 14 + i * ${TW + 10}, 24 + j * ${TH + 10});
    }));
    return 'ok';
  })()`);
  await sleep(200);
  await sheet('sheet-garage', W, Math.min(H, 2400));
  await check(`document.getElementById('grSheet').remove(); 'ok'`);

  for (const [size, fn, w, h] of [['desk', desktop, 1440, 900], ['phone', phone, 390, 844]]) {
    await fn(w, h);
    // the garage before a car: the way now and the first step
    await check(`I18N.set('en'); Cards.clear(); Tabs.close(); Game.continueLife(FIXTURES['flat-2016']()); S.hour = Cal.hourOf(2016, 6, 9, 11); Clock.ensure(); Game.setSpeed(0); S.money.cash = 60000; LifeTab.open('garage'); 'ok'`);
    await sleep(500);
    await shot(size + '-garage-first');
    // a car bought, money for more: the showroom, a second car with a partner who works
    await check(`S.money.cash = 900000; Garage.buy('used-small'); S.people.partner = S.people.partner || { name: 'Sam', stage: 'living', since: S.hour, look: {}, job: { field: 'design', salary: 30000, hours: 8 } }; S.people.partner.stage = 'living'; LifeTab.redraw(); 'ok'`);
    await sleep(500);
    await shot(size + '-garage-car');
    await check(`document.querySelector('.sheetBody') && (document.querySelector('.sheetBody').scrollTop = 900); 'ok'`);
    await sleep(300);
    await shot(size + '-garage-showroom');
    await check(`Garage.swap(0, 'family'); Garage.buy('electric'); LifeTab.redraw(); 'ok'`);
    await sleep(400);
    await shot(size + '-garage-two');
    // a home kept and rented out; the Move list with the houses
    await check(`(() => { Tabs.close(); Game.continueLife(FIXTURES['family-2025']()); S.hour = Cal.hourOf(2027, 3, 9, 11); Clock.ensure(); Game.setSpeed(0);
      S.money.cash = 9e6; S.job.salary = 160000; const ok = Home.move('villa', false, true); Home.kept().forEach((r) => Home.letOut(r.id));
      for (let i = 0; i < 24 * 25; i++) Clock.step(); LifeTab.open('home'); return String(ok) + ' ' + Home.tenants().length; })()`);
    await sleep(500);
    await check(`(document.querySelector('.lfKept') || {}).scrollIntoView && document.querySelector('.lfKept').scrollIntoView({ block: 'start' }); 'ok'`);
    await sleep(200);
    await shot(size + '-home-rented');
    await check(`(document.querySelector('.lfMoves') || {}).scrollIntoView && document.querySelector('.lfMoves').scrollIntoView({ block: 'start' }); 'ok'`);
    await sleep(200);
    await shot(size + '-moves');
    // the big house in the scene at evening, the car in the garage
    await check(`Tabs.close(); Garage.buy('premium'); S.hour = Cal.hourOf(2027, 3, 12, 19); Clock.ensure(); 'ok'`);
    await sleep(900);
    await shot(size + '-villa-scene');
    log(size + ' money car line: ' + await ev(`JSON.stringify(S.money.fixed.find((f) => f.id === 'car'))`));
  }
};
