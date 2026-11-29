'use strict';

// Dev Life — tools/showcase-slides.js: the slides of docs/showcase.gif, one life through its chapters (node
// --experimental-websocket tools/showcase.js dev-life [slide ...], see the header of tools/showcase.js and
// docs/testing.md), and the gallery card's screenshot.png (screenshot() below). Every slide starts the same hero (Alex,
// seed SEED, Medium) on 1 September 2010 and lives a TYPICAL life up to its moment in one go — Cheats.forward /
// forwardStep, the sim of Shift+2…7 without the key, so no cheat banner and the life is not marked — then pauses on
// the hour and draws the scene: the dorm with Max and the old laptop (2010), the first PC put together (2012), the
// first job and a shared flat (2015), the crypto years in a flat of their own with the partner (2018), the home office
// in the pandemic with a baby (2020), the AI era with the kids (2024), a birthday report (2031), the house with the
// garden (2033), the 50th birthday's Memoir (2042). A caption in English sits in the free corner under the meters.
// The pandemic slide sets the job remote: the sim keeps a job's place through the lockdown (spec/contracts.md › §17).
// Owner: session 7 (release).
//
//   node --experimental-websocket tools/showcase.js dev-life              all the slides → dev-life/docs/showcase.gif
//   node --experimental-websocket tools/cdp.js dev-life/tools/showcase-slides.js <out-dir> --limit 200
//       the gallery card's picture alone: <out-dir>/screenshot.png (1280 × 720), copied to dev-life/screenshot.png

const fs = require('fs'), path = require('path');

const SEED = 9;          // a life with a shared flat in 2015, an own flat in 2018, a baby in 2020, a house by 2028

// the page with a clean life of its own (devLife.* keys only), in English
async function boot(h) {
  await h.page('dev-life', 1500);
  await h.ev(`Object.keys(localStorage).filter((k) => k.indexOf('devLife.') === 0).forEach((k) => localStorage.removeItem(k));
    I18N.set('en'); 1`);
  await h.ev(`Game.continueLife(State.newLife({ seed: ${SEED}, name: 'Alex', dreams: ['home', 'family', 'dream-pc'] })); Game.pause(); 1`);
}

// a typical life up to y-m-d hh:00 (the next weekday when `weekday`), paused there with the screens drawn again
async function live(h, [y, m, d, hh], weekday = true, home = false) {
  const r = await h.ev(`(() => {
    let t = Cal.hourOf(${y}, ${m}, ${d}, ${hh});
    while (${weekday} && Cal.isWeekend(Cal.dayOfHour(t))) t += 24;
    if (t > S.hour) { const j = Cheats.forward(t); let n = 0; while (!Cheats.forwardStep(j, 600000) && n++ < 100); }
    for (let i = 0; ${home} && i < 12; i++) { const v = Scene.view(S); if (!v.out && v.now.act !== 'sleep') break; Cheats.fastForward(1); }
    Cards.clear(); S.events.open = null; S.events.queue = []; Game.cardIid = null; Game.birthdayDue = false;
    S.frac = 0.5; Clock.now(); Tabs.rerender(); Scene.frame(S, 0);
    return fmtDate(S.hour) + ' · ' + S.home.id + ' · ' + (S.job ? S.job.title + '@' + S.job.where : '-') + ' · partner ' +
      (S.people.partner ? S.people.partner.stage : '-') + ' · kids ' + S.people.kids.length + ' · ' + (S.now && S.now.act);
  })()`);
  h.log('  ' + r);
}

// the caption in the free corner under the meters; the banner and any bubble hidden
async function caption(h, title, text, wait = 900) {
  await h.ev(`(() => {
    const b = document.getElementById('banner'); if (b) b.hidden = true;
    if (typeof Glossary !== 'undefined') Glossary.closeBubble();
    let c = document.getElementById('showcaseCap');
    if (!c) { c = document.createElement('div'); c.id = 'showcaseCap'; document.body.appendChild(c); }
    c.style.cssText = 'position:fixed;z-index:99;left:14px;bottom:14px;width:246px;padding:11px 13px;border-radius:16px;' +
      'background:rgba(20,24,44,0.92);border:1px solid rgba(255,255,255,0.14);color:#f4efe6;font:15px/1.3 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.35)';
    c.innerHTML = '<div style="font-weight:800;font-size:18px;color:#f6b75a;margin-bottom:4px">' + ${JSON.stringify(title)} + '</div>' + ${JSON.stringify(text)};
    return 1;
  })()`);
  await h.sleep(wait);
}

// a scene slide: the life up to the moment, the scene drawn, the caption
const scene = (when, title, text, setup, home) => async (h) => {
  await boot(h);
  await live(h, when, true, home);
  if (setup) h.log('  ' + await h.ev(setup));
  await caption(h, title, text);
};

// a mouse click at a point
async function click(h, p) {
  await h.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', buttons: 1, clickCount: 1 });
  await h.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', buttons: 0, clickCount: 1 });
  await h.sleep(80);
}

// the mouse: a part dragged from the tray to its place (as tools/pc-shots.js does), left held when `hold` is 'keep'
async function drag(h, from, to, hold) {
  const m = (type, p) => h.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  await h.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from.x, y: from.y });
  await m('mousePressed', from);
  const n = 8, end = hold === 'keep' ? 0.62 : 1;
  for (let i = 1; i <= n; i++) {
    await m('mouseMoved', { x: Math.round(from.x + (to.x - from.x) * end * i / n), y: Math.round(from.y + (to.y - from.y) * end * i / n) });
    await h.sleep(16);
  }
  if (hold === 'keep') return;
  if (hold) await h.sleep(hold);
  await m('mouseReleased', to);
  await h.sleep(150);
}

// the first PC from parts: the mid build of the year ordered and delivered, the bench open, every step done by the
// mouse up to the graphics card (the board in the case, the drives, the power supply and its cables), the card on its
// way to its slot
async function assembly(h) {
  await boot(h);
  await live(h, [2012, 11, 14, 20]);
  const box = await h.ev(`(() => { if (S.money.cash < 20000) S.money.cash += 20000;
    Shop.open('build'); Shop.takeBuild('mid', true); S.computer.orders.forEach((o) => { o.arrives = S.hour; });
    Computer.deliver(); Shop.close(); return S.computer.boxes.length ? S.computer.boxes[0].id : 'none'; })()`);
  if (box === 'none') throw new Error('no box was delivered');
  await h.ev(`AssemblyUI.open(${JSON.stringify(box)}); 1`);
  await h.sleep(600);
  const where = (id) => h.ev(`AssemblyUI.where(${JSON.stringify(id)})`);
  const zone = async (id) => { const acc = await h.ev(`AssemblyUI.accepts(${JSON.stringify(id)})`); return acc && acc.length ? acc.find((z) => z === 'ram1' || z === 'ram3') || acc[0] : null; };
  for (let guard = 0; guard < 12; guard++) {
    const step = await h.ev(`AssemblyUI.step()`);
    if (step === 'gpu' || step === 'close') break;
    for (let k = 0; k < 10; k++) {
      const items = await h.ev(`AssemblyUI.items()`);
      if (!items.length || (await h.ev(`AssemblyUI.step()`)) !== step) break;
      const id = items[0];
      if ((await h.ev(`(() => { const e = AssemblyUI.state().parts.find((p) => 'part:' + p.k === ${JSON.stringify(id)}); return !!e && e.kind === 'cpu'; })()`))) {
        for (let i = 0; i < 4 && (await h.ev(`AssemblyUI.state().rot`)) !== 0; i++) await click(h, await where(id));
      }
      const z = await zone(id);
      if (!z) break;
      await drag(h, await where(id), await where(z), id === 'tube' ? 520 : 0);
    }
    await h.sleep(800);
    if ((await h.ev(`AssemblyUI.step()`)) === step) await h.ev(`AssemblyUI.next(); 1`);
  }
  const items = await h.ev(`AssemblyUI.items()`);
  h.log('  step ' + await h.ev(`AssemblyUI.step()`) + ', tray ' + JSON.stringify(items));
  if (items.length && await zone(items[0])) await drag(h, await where(items[0]), await where(await zone(items[0])), 'keep');
  await caption(h, '2012 · Your first PC', 'Built from parts with saved money, step by step', 400);
}

// a birthday: the life up to the evening of it, the report open, the candles blown
async function birthday(h) {
  await boot(h);
  await live(h, [2031, 8, 30, 21], false);
  h.log('  ' + await h.ev(`Game.pause(); Birthday.open() ? 'the report' : 'no report'`));
  await h.sleep(900);
  await h.ev(`(() => { const b = document.querySelector('.rpCakeBtn'); if (b) b.click(); return 1; })()`);
  await caption(h, '2031 · A birthday', 'Every year: the cake, the photo, the wheel of life', 1200);
}

// the end: the 50th birthday, its Memoir open on the cover
async function memoir(h) {
  await boot(h);
  await live(h, [2042, 8, 30, 21], false);
  h.log('  ' + await h.ev(`Game.pause(); Memoir.open() ? 'the Memoir, ' + Memoir.pages + ' pages' : 'no Memoir'`));
  await caption(h, '2042 · Legacy', 'The 50th birthday: the Memoir of the life as it was played', 1400);
}

const SLIDES = [
  { name: '1-2010-dorm', take: scene([2010, 9, 1, 20], '2010 · Hello, World', 'The first day at university: a dorm room with Max and an old laptop') },
  { name: '2-2012-first-pc', take: assembly },
  { name: '3-2015-first-flat', take: scene([2015, 3, 4, 20], '2015 · Stack Overflow', 'The first job and a flat shared with a friend', null, true) },
  { name: '4-2018-own-flat', take: scene([2018, 2, 7, 20], '2018 · Merge Request', 'The crypto years: a flat of your own and someone to share it') },
  { name: '5-2020-home-office', take: scene([2020, 4, 15, 11], '2020 · Work From Home', 'The pandemic: the office moves home, and a baby is here',
    `(() => { if (S.job) S.job.where = 'remote'; Clock.now(); Tabs.rerender(); Scene.frame(S, 0); return 'remote: ' + (S.now && S.now.act); })()`) },
  { name: '6-2024-ai-era', take: scene([2024, 10, 9, 19], '2024 · The AI Era', 'AI assistants at work, family evenings at home') },
  { name: '7-2031-birthday', take: birthday },
  { name: '8-2033-house', take: scene([2033, 5, 11, 19], '2033 · The Long Game', 'A house with a garden, the kids at school') },
  { name: '9-2042-memoir', take: memoir },
];

// the gallery card's picture: the house of 2033 at evening, the family together, no caption
async function screenshot(h) {
  await h.desktop(1280, 720);
  await boot(h);
  await live(h, [2033, 5, 11, 19]);
  await h.sleep(1200);
  const file = await h.shot('screenshot');
  fs.copyFileSync(file, path.join(__dirname, '..', 'screenshot.png'));
  h.log('screenshot.png ← ' + file);
}

module.exports = { viewport: [1280, 720], gif: ['--no-dither'], limit: 240, slides: SLIDES };

// run by tools/cdp.js itself (not through tools/showcase.js): the screenshot
if (!process.env.SHOWCASE_FOLDER && /cdp\.js$/.test(process.argv[1] || '')) module.exports = screenshot;
