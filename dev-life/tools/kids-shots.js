'use strict';
// Dev Life — tools/kids-shots.js: a look at the 🏠 tab's 🧸 Kids view of session 8 (spec/life.md › Kids › How they
// grow; spec/screens.md › The tabs) on a desktop and a phone: a family with a one-year-old (who looks after them by
// day), a family of 2038 with a teen and a schoolkid (the school, a tutor, a club; a nanny's and a tutor's ▲▼), the
// view with a grown child who left home (where to, the help), the cards *{kid} turns one* and *{kid} leaves home*,
// the 💰 tab's fixed costs with the kids' lines. It prints the page's errors and exits non-zero on one
// (tools/cdp.js). A steps file for tools/cdp.js:
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/kids-shots.js <out-dir> --limit 200
//
// It writes desk-*.png and phone-*.png into the out-dir. Look at every one. Owner: session 8 (group 5).
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const FIX = (name) => fs.readFileSync(path.join(root, 'tools', 'fixtures', name + '.js'), 'utf8');

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log }) => {
  const check = async (what) => { const r = await ev(what); if (typeof r === 'string' && r.startsWith('EXC')) log(r); return r; };
  const scrollTo = (sel) => check(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)}); const x = e[e.length - 1]; if (x) x.scrollIntoView({ block: 'start' }); return !!x; })()`);
  await desktop(1440, 900);
  await page('dev-life', 1500);
  await check(`document.getElementById('start').hidden = true; I18N.set('en'); 'ok'`);
  for (const f of ['family-2025', 'house-2038']) await check(FIX(f));
  for (const [size, fn, w, h] of [['desk', desktop, 1440, 900], ['phone', phone, 390, 844]]) {
    await fn(w, h);
    // a one-year-old: who looks after them by day
    await check(`I18N.set('en'); Cards.clear(); Tabs.close(); Game.continueLife(FIXTURES['family-2025']()); Clock.ensure(); Game.setSpeed(0); LifeTab.open('kids'); 'ok'`);
    await sleep(500);
    await shot(size + '-kids-little');
    await scrollTo('.kdGroup');
    await sleep(200);
    await shot(size + '-kids-little-choices');
    // a teen and a schoolkid in 2038: Leo with a maths tutor, Mia at a private school with music
    await check(`(() => { Tabs.close(); Game.continueLife(FIXTURES['house-2038']()); Clock.ensure(); Game.setSpeed(0); const [m, l] = S.people.kids;
      Kids.set(l.id, 'tutor', 'maths'); Kids.set(m.id, 'school', 'private'); Kids.set(m.id, 'club', 'music'); LifeTab.open('kids'); return 'ok'; })()`);
    await sleep(500);
    await shot(size + '-kids-school');
    await scrollTo('.kdKid');
    await sleep(200);
    await shot(size + '-kids-second');
    // Mia leaves home tomorrow: the card, then the view with a grown child
    await check(`(() => { const k = S.people.kids[0], t = Cal.at(S.hour + 24); k.born = { y: t.y - KID_LEAVES_AGE, m: t.m, d: t.d }; k.grow.learn = 63; S.autopilot.on = false; Tabs.close();
      for (let i = 0; i < 30 && !S.events.open; i++) Clock.step(); return S.events.open ? S.events.open.id : 'none'; })()`);
    await sleep(600);
    await shot(size + '-card-leaves');
    await check(`(() => { const o = S.events.open; if (o && o.id === 'kid-uni') Events.choose(o.iid, 'monthly', false); Cards.clear(); LifeTab.open('kids'); return 'ok'; })()`);
    await sleep(500);
    await scrollTo('.lfRow');
    await sleep(200);
    await shot(size + '-kids-grown');
    // the 💰 tab's fixed costs with the kids' lines
    await check(`Tabs.open('money'); 'ok'`);
    await sleep(400);
    await check(`(() => { const h = [...document.querySelectorAll('h3')].find((x) => /Every month/.test(x.textContent)); if (h) h.scrollIntoView({ block: 'start' }); return !!h; })()`);
    await sleep(200);
    await shot(size + '-money-kids');
    // the card at one
    await check(`(() => { Tabs.close(); Game.continueLife(FIXTURES['family-2025']()); Clock.ensure(); Game.setSpeed(0); const k = S.people.kids[0]; S.autopilot.on = false;
      Events.offer('kid-care', { kid: k.name, kidId: k.id, pub: 1750, priv: 5100, nanny: 12100 }); return S.events.open ? S.events.open.id : 'queued'; })()`);
    await sleep(600);
    await shot(size + '-card-one');
  }
};
