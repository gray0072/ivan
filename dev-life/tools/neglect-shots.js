'use strict';
// Dev Life — tools/neglect-shots.js: a look at "When a warning is ignored" (spec/life.md › When a warning is ignored,
// session 8 group 6) on a desktop and a phone: the meter's Why? sheet with its step (Back & Eyes: 2 of 3 warnings
// ignored), the 🏠 Health view's Warnings, a warning card (*The optician warns you*, its *Why now* line and its fixes'
// effects), the love's second warning (*{partner} talks about divorce*), a consequence card (*Your eyes need help
// now*), and the evening at home during *A time apart* (the partner not in the scene). It prints the page's errors and
// exits non-zero on one (tools/cdp.js). A steps file for tools/cdp.js:
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/neglect-shots.js <out-dir> --limit 200
//
// It writes desk-*.png and phone-*.png into the out-dir. Look at every one. Owner: session 8 (group 6).
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const FIX = (name) => fs.readFileSync(path.join(root, 'tools', 'fixtures', name + '.js'), 'utf8');

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log }) => {
  const check = async (what) => { const r = await ev(what); if (typeof r === 'string' && r.startsWith('EXC')) log(r); return r; };
  await desktop(1440, 900);
  await page('dev-life', 1500);
  await check(`document.getElementById('start').hidden = true; I18N.set('en'); 'ok'`);
  await check(FIX('house-2038'));
  // a life of 2038 with Back & Eyes low for 5 weeks (2 hints) and Love warned once
  const SETUP = `I18N.set('en'); Cards.clear(); Tabs.close(); Why.close(); Game.continueLife(FIXTURES['house-2038']()); Clock.ensure(); Game.setSpeed(0);
    S.autopilot.on = false; Neglect.ensure(); S.meters.back = 22; S.meters.love = 24;
    Object.assign(S.neglect.areas.back, { step: 'low', since: S.hour - 24 * 35, weeks: 5, hints: 2, ignored: 2, way: 'eyes' });
    Object.assign(S.neglect.areas.love, { step: 'warned', since: S.hour - 24 * 70, weeks: 10, hints: 0, ignored: 4, warn: 1, next: S.hour + 24 * 25 }); 'ok'`;
  const card = (id, params) => check(`(() => { Cards.clear(); S.events.open = null; S.events.queue = []; Events.offer(${JSON.stringify(id)}, Object.assign(${JSON.stringify(params)},
    { partner: S.people.partner.name }), 'fx'); Cards.show(S.events.open); return 'ok'; })()`);
  for (const [size, fn, w, h] of [['desk', desktop, 1440, 900], ['phone', phone, 390, 844]]) {
    await fn(w, h);
    await check(SETUP);
    await check(`Why.open('meter', 'back'); 'ok'`);
    await sleep(400);
    await shot(size + '-why-back');
    await check(`Why.close(); LifeTab.open('health'); 'ok'`);
    await sleep(400);
    await check(`(() => { const e = document.querySelector('.lfWarns'); if (e) e.scrollIntoView({ block: 'start' }); return !!e; })()`);
    await sleep(200);
    await shot(size + '-health-warnings');
    await check(`Tabs.close(); 'ok'`);
    await card('neglect-eyes-warn', { nArea: 'back', nStep: 'warn', meter: 'back', weeks: 6, warned: 3 });
    await sleep(600);
    await shot(size + '-card-eyes-warn');
    await card('neglect-love-divorce', { counselling: 4800, nArea: 'love', nStep: 'warn', meter: 'love', weeks: 12, warned: 4 });
    await sleep(600);
    await shot(size + '-card-love-divorce');
    await card('neglect-eyes-cons', { laser: 16000, eyeCourse: 2400, nArea: 'back', nStep: 'cons', meter: 'back', weeks: 14, warned: 4 });
    await sleep(600);
    await shot(size + '-card-eyes-cons');
    // a time apart: the partner away, the evening at home without them
    await check(`(() => { Cards.clear(); S.events.open = null; S.events.queue = []; const st = S.neglect.areas.love; st.step = 'warned'; st.warn = 2;
      Events.offer('neglect-love-apart', { partner: S.people.partner.name, counselling: 4800, nArea: 'love', nStep: 'cons', meter: 'love', weeks: 18, warned: 5 }, 'fx');
      const i = S.events.open; Cards.show(i); return 'ok'; })()`);
    await sleep(600);
    await shot(size + '-card-love-apart');
    await check(`(() => { const i = S.events.open; Cards.clear(); Events.choose(i.iid, 'wait'); S.hour = Math.floor(S.hour / 24) * 24 + 48 + 21; Clock.now();
      Scene.frame(S, 0); return JSON.stringify(S.people.partner.away) + ' ' + Neglect.status('love').text; })()`).then((r) => log('apart: ' + r));
    await sleep(500);
    await shot(size + '-apart-evening');
  }
};
