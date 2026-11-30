'use strict';

// Dev Life — tools/trip-shots.js: a look at the vacation (session 8, spec/life.md › Special days, spec/screens.md ›
// The main screen): a sheet of the trips' places (render/vignettes-trips.js) — by the sea and at a cabin, each
// activity of the vacation's day (rest, sport, family, friends, sleep) at day, evening and night, alone (flat-2016)
// and with the family (family-2025), the cabin in summer and in winter — then the game itself on the family-2025
// fixture on a desktop and a phone: the 💼 job view with *Paid vacation* and *Plan time off*, the *Time off* card
// with each trip's pay (*Paid: 7 of your 25 days left* …), a week by the sea taken (the scene's panel and the HUD's
// "now" line *By the sea*), the cold's card with its sick pay, and a freelancer's job view and offer comparison. It
// prints the page's errors and exits non-zero on one (tools/cdp.js). A steps file for tools/cdp.js:
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/trip-shots.js <out-dir> --limit 240
//
// It writes sheet-beach.png, sheet-cabin.png, desk-*.png and phone-*.png into the out-dir. Look at every one: the
// hours' light, nobody standing in the air, the family there is. Owner: session 8.

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const FIX = (name) => fs.readFileSync(path.join(root, 'tools', 'fixtures', name + '.js'), 'utf8');

const ACTS = ['hobby', 'sport', 'family', 'friends', 'sleep'];
const HOURS = [[11, 'day'], [19.2, 'evening'], [22.5, 'night']];

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send }) => {
  const check = async (what) => { const r = await ev(what); if (typeof r === 'string' && r.startsWith('EXC')) log(r); return r; };
  const sheet = async (name, w, h) => {
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 0.75 }, captureBeyondViewport: false });
    fs.writeFileSync(path.join(process.argv[3] || '.', name + '.png'), Buffer.from(r.result.data, 'base64'));
  };

  await desktop(1440, 900);
  await page('dev-life', 1500);
  await check(`document.getElementById('start').hidden = true; I18N.set('en'); 'ok'`);
  for (const f of ['flat-2016', 'family-2025']) await check(FIX(f));

  // the sheet: a column per activity, a row per hour and company (alone / the family), on an overlay canvas
  for (const [id, trip, seasons] of [['beach', 'sea', [[7, 'summer']]], ['cabin', 'cabin', [[7, 'summer'], [1, 'winter']]]]) {
    const rows = [];
    for (const [m, season] of seasons) for (const fx of ['flat-2016', 'family-2025']) for (const [h] of HOURS) rows.push({ fx, m, h, season });
    const TW = 480, TH = 210, W = 20 + ACTS.length * (TW + 10), Hh = 20 + rows.length * (TH + 10);
    await desktop(Math.min(W, 2500), Math.min(Hh, 2400));
    await check(`(() => {
      let c = document.getElementById('tripSheet');
      if (!c) { c = document.createElement('canvas'); c.id = 'tripSheet'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;background:#222'; document.body.appendChild(c); }
      c.width = ${W}; c.height = ${Hh}; c.style.width = '${W}px'; c.style.height = '${Hh}px';
      const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, ${W}, ${Hh});
      const rows = ${JSON.stringify(rows)}, acts = ${JSON.stringify(ACTS)};
      rows.forEach((r, j) => acts.forEach((act, i) => {
        S = FIXTURES[r.fx]();
        S.hour = Cal.hourOf(S.hour ? Cal.at(S.hour).y : 2016, r.m, 15, Math.floor(r.h)); S.frac = r.h % 1;
        S.now = { act, until: S.hour + 2, place: 'out', vignette: '${id}', detail: null, trip: '${trip}' };
        Scene.debug.weather = 'clear'; Scene.debug.season = r.season;
        const v = Scene.view(S);
        Vignettes.draw(g, { x: 10 + i * ${TW + 10}, y: 10 + j * ${TH + 10}, w: ${TW}, h: ${TH} }, '${id}', v, 1.5 + i);
        g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(r.fx + ' · ' + r.season + ' · ' + r.h + ' h · ' + act, 14 + i * ${TW + 10}, 24 + j * ${TH + 10});
      }));
      Scene.debug.season = null; Scene.debug.weather = null;
      return 'ok';
    })()`);
    await sleep(200);
    await sheet('sheet-' + id, Math.min(W, 2500), Math.min(Hh, 2400));
  }
  await check(`document.getElementById('tripSheet').remove(); 'ok'`);

  // the game on family-2025: the job view, the Time off card, a week by the sea, the cold's card
  for (const [size, fn, w, h] of [['desk', desktop, 1440, 900], ['phone', phone, 390, 844]]) {
    await fn(w, h);
    await check(`I18N.set('en'); Cards.clear(); Tabs.close(); Game.continueLife(FIXTURES['family-2025']()); S.hour = Cal.hourOf(2025, 6, 9, 11); Clock.ensure(); Game.setSpeed(0); 'ok'`);
    await sleep(400);
    await check(`CareerTab.open('job'); 'ok'`);
    await sleep(300);
    await check(`(document.querySelector('[data-timeoff]') || {}).scrollIntoView && document.querySelector('[data-timeoff]').scrollIntoView({ block: 'center' }); 'ok'`);
    await sleep(200);
    await shot(size + '-job');
    await check(`Tabs.close(); Events.offer('time-off'); 'ok'`);
    await sleep(900);
    await shot(size + '-timeoff');
    log(size + ' time-off chips: ' + await ev(`[...document.querySelectorAll('.cardWrap .choice')].map((b) => b.textContent).join(' | ')`));
    await check(`Events.choose(S.events.open.iid, 'sea'); Cards.clear(); 'ok'`);
    for (const [hh, tag] of [[14, 'day'], [19, 'evening'], [23, 'night']]) {
      await check(`S.hour = Cal.hourOf(2025, 6, 11, ${hh}); Clock.now(); 'ok'`);
      await sleep(tag === 'day' ? 3000 : 1200);
      await shot(size + '-sea-' + tag);
    }
    log(size + ' now: ' + await ev(`JSON.stringify(S.now) + ' · ' + document.querySelector('.nowLine').textContent`));
    log(size + ' special: ' + await ev(`JSON.stringify(S.routine.special) + ' · cut ' + S.job.cut + ' · vacation ' + JSON.stringify(S.career.vacation)`));
    await check(`S.routine.special = null; S.autopilot.on = false; Clock.now(); Events.offer('adult-cold'); 'ok'`);
    await sleep(900);
    await shot(size + '-cold');
    log(size + ' cold chips: ' + await ev(`[...document.querySelectorAll('.cardWrap .choice')].map((b) => b.textContent).join(' | ')`));
    await check(`Cards.clear(); S.events.open = null; S.events.queue = []; Career.goFreelance(); CareerTab.open('job'); 'ok'`);
    await sleep(500);
    await shot(size + '-freelance-job');
    await check(`Tabs.close(); (() => { const of = Offers.roll(); Offers.receive(of); OfferCompare.open(of.id); })(); 'ok'`);
    await sleep(900);
    await check(`(document.querySelector('.oc-cover') || {}).scrollIntoView && document.querySelector('.oc-cover').scrollIntoView({ block: 'center' }); 'ok'`);
    await sleep(200);
    await shot(size + '-freelance-compare');
    await check(`Cards.clear(); 'ok'`);
  }
};
