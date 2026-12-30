'use strict';

// The slides of docs/showcase.gif (node --experimental-websocket tools/showcase.js hill-courier [slide …], see the header of
// tools/showcase.js and docs/testing.md): the story of the post from the first letter to the lamp. A drive is brought to its moment by
// the bot with a machine that suits the road and goes on by itself while the picture is taken. The save is set in the page, nothing is
// a cheat key, so no banner is seen.
// The Moon is not in it: it is a secret of the game.

const SETUP = `window.toMoment = async (n, id, at, build, o = {}) => {
  I18N.set('en'); const d = Save.data, all = Progress.list();
  Object.assign(d, { difficulty: 'easy', coins: 60 + n * 37, done: {}, seen: { intro: true, pull: true, 'tip.pedals': true, 'tip.cow': true }, parts: START_PARTS.slice(), album: ['dachshund', 'bull', 'kangaroo'].slice(0, Math.ceil(n / 5)) });
  all.slice(0, n).forEach((x, i) => { d.done[x.id] = { easy: { stars: [true, i % 3 !== 1, i % 4 !== 2], time: 41.5 } }; });
  for (const k in PARTS) for (const p in PARTS[k]) Progress.givePart(p);
  Progress.sync(); d.build = Build.fix(Object.assign(Build.default(), build), d.parts); Save.write();
  if (!id) return 1;
  Flow.start(id); while (Flow.mode === 'load') await new Promise((r) => setTimeout(r, 60));
  const r = Flow.run; let k = 0; while (!r.over && r.car.body.x < at && k++ < 120 * 90) Sim.step(r, Bot.drive(r));
  Input.read = () => (o.still ? { gas: 0, brake: 0 } : Bot.drive(Flow.run)); return [r.car.body.x.toFixed(0), r.over, r.cause].join(' ');
}; 1`;
const open = async (h) => { await h.page('hill-courier', 1500); for (let i = 0; i < 60 && await h.ev(`typeof Flow === 'object' && UI.name`) !== 'title'; i++) await h.sleep(250); await h.ev(SETUP); };
// n deliveries done, the road, the place (m), the machine, how long it goes on (ms)
const drive = (name, n, id, at, build, ms = 700) => ({ name, take: async (h) => { await open(h); h.log(name, await h.ev(`toMoment(${n}, '${id}', ${at}, ${JSON.stringify(build)})`)); await h.sleep(ms); } });
const screen = (name, n, js, build = {}, ms = 900) => ({ name, take: async (h) => { await open(h); await h.ev(`toMoment(${n}, null, 0, ${JSON.stringify(build)})`); await h.ev(js + '; 1'); await h.sleep(ms); } });

module.exports = {
  viewport: [1280, 720],
  limit: 150,
  slides: [
    screen('01-title', 0, `UI.show('title')`, {}, 2600),
    drive('02-first', 0, 'valley-1', 40, {}),
    screen('03-garage', 3, `Flow.garage('valley-4')`, { length: 4, clearance: 1, wheelF: 2, wheelR: 2, engine: 'diesel', paint: 'orange' }, 1400),
    drive('05-bridge', 4, 'valley-5', 236, { length: 3, paint: 'yellow' }, 500),
    drive('06-race', 9, 'forest-10', 24, { clearance: 3, wheelF: 3, wheelR: 3, paint: 'blue' }),
    drive('07-wall', 12, 'canyon-13', 81, { gear: 'sticky', length: 3, clearance: 2, engine: 'diesel', paint: 'violet' }),
    drive('08-lake', 17, 'snow-18', 142, { length: 1, clearance: 2, wheelF: 3, wheelR: 3, gear: 'studs', paint: 'green' }),
    drive('09-lava', 24, 'volcano-25', 100, { length: 1, clearance: 1, wheelF: 4, wheelR: 1, engineAt: 'rear', engine: 'electric', energy: 'batLight', gear: 'fast', gadget: 'magnet' }),
    drive('10-skydrop', 28, 'summit-29', 90, { length: 2, clearance: 2, wheelF: 3, wheelR: 3, gear: 'fast', engine: 'diesel', paint: 'yellow' }),
    screen('11-lamp', 30, `UI.show('ending')`, { length: 3, clearance: 3, wheelF: 3, wheelR: 3 }, 1500)
  ]
};
