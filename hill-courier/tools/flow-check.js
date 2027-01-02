'use strict';

// Hill Courier — does the way through the game work with real touches, clicks and keys? The first start to the first drive, the
// pedals with two fingers, a failure and the next try (one press, under a second), a failure → the garage → the start (two
// presses), a handle pulled with a finger and with the mouse, − / + and the keyboard, undo, a part, a paint that no key buys, two
// levels bought with two presses at the same place, a price that is too high, the dot of the workshop, the
// test hill and back, delivery 1 driven to its end by the bot with the result, the letter and the save, every language and level,
// the special delivery over some days, a broken save, the sound switch, the pause of a hidden page. A steps file for tools/cdp.js:
//
//   bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/flow-check.js <out-dir> --port 9413 --limit 300
//   GAME=<url of another copy of index.html>
//
// The last line is "flow: N checks, 0 failed"; it ends with an error when one failed.

module.exports = async ({ page, phone, desktop, ev, shot, tap, click, key, send, sleep, log }) => {
  let n = 0, bad = 0;
  const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s  ';
  const is = (ok, text) => { n++; if (!ok) { bad++; log(sec() + 'FAIL ' + text); } else log(sec() + 'ok   ' + text); };
  const at = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const press = async (sel) => { const p = await at(sel); if (!p) { is(false, 'no ' + sel); return; } await tap(...p); await sleep(60); };
  const touch = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  // the first start of a road paints its pictures behind the curtain
  const ready = async () => { for (let k = 0; k < 120 && await ev(`Flow.mode === 'load'`); k++) await sleep(100); await sleep(60); };
  const state = () => ev(`({ screen: UI.name, dialog: UI.hasDialog, mode: Flow.mode, t: Flow.run ? Flow.run.t : 0, x: Flow.run ? Flow.run.car.body.x : 0, kind: Flow.ctx && Flow.ctx.kind })`);
  const game = process.env.GAME || 'hill-courier';
  // a busy computer loads the page slowly
  const open = async (ms) => { await page(game, ms); for (let i = 0; i < 80 && await ev(`typeof Flow === 'object' && UI.name`) !== 'title'; i++) await sleep(250); };

  await phone(873, 393);
  await open(1500);
  await ev(`Object.keys(localStorage).filter((k) => k.startsWith('hillCourier.')).forEach((k) => localStorage.removeItem(k)); Save.load(); I18N.set('en'); UI.show('title'); 1`);
  await sleep(500);
  let s = await state();
  is(s.screen === 'title', 'the title is shown');
  await press('[data-act="play"]');
  is(await ev(`!!document.querySelector('.letter')`), 'Play opens Grandpa\'s letter');
  await ev(`(() => { const c = document.getElementById('curtain'), t0 = performance.now(); let up = 0; window.veil = {}; new MutationObserver(() => { if (!c.hidden && !up) { up = performance.now(); veil.at = up; } else if (c.hidden && up) { veil.gone = performance.now(); } }).observe(c, { attributes: true }); document.addEventListener('pointerup', () => { if (!up) veil.press = performance.now(); }, true); })(); 1`);
  await press('[data-act="ok"]');
  await ready();
  const veil = await ev(`veil`);
  is(veil.at - veil.press < 100, 'the curtain is there ' + Math.round(veil.at - veil.press) + ' ms after the press, the road ' + Math.round(veil.gone - veil.press) + ' ms after it');
  s = await state();
  is(s.mode === 'drive' && s.screen === null, 'after the letter the first delivery starts at once');

  // the pedals: a finger on the gas, a second one on the horn, sliding to the brake
  const gas = await at('#padGas'), brake = await at('#padBrake'), horn = await at('#padHorn');
  await touch('touchStart', [[...gas, 1]]);
  await sleep(700);
  let i = await ev(`Object.assign({}, Input.read())`);
  is(i.gas === 1 && i.brake === 0, 'a finger on the right pedal is gas');
  await touch('touchStart', [[...gas, 1], [...horn, 2]]);
  await sleep(80);
  i = await ev(`Object.assign({}, Input.read())`);
  is(i.gas === 1 && i.horn === true, 'gas and horn together');
  await touch('touchEnd', [[...gas, 1]]);
  await touch('touchMove', [[...brake, 1]]);
  await sleep(80);
  i = await ev(`Object.assign({}, Input.read())`);
  is(i.brake === 1 && i.gas === 0, 'the finger slides to the brake');
  await touch('touchEnd', []);
  await sleep(80);
  i = await ev(`Object.assign({}, Input.read())`);
  is(!i.gas && !i.brake && !i.horn, 'all fingers up: no pedal');
  is((await state()).x > 1, 'the machine moved');

  // a failure and the next try
  await ev(`Flow.start('valley-1'); Flow.run.t = 5; Sim.fail(Flow.run, 'tipBack', 40); 1`);
  await ready(); await sleep(1900);
  is(await ev(`UI.hasDialog && !!document.querySelector('.fail')`), 'a failure shows its card');
  await ev(`window.t0 = performance.now(); 1`);
  await press('[data-act="again"]');
  let ms = 1e9;
  for (let k = 0; k < 40; k++) { const r = await ev(`Flow.mode === 'drive' && !UI.hasDialog && Flow.run.t > 0 ? performance.now() - t0 : 0`); if (r) { ms = r; break; } await sleep(20); }
  is(ms < 1000, 'one press later it drives again: ' + Math.round(ms) + ' ms');
  await ev(`Flow.run.t = 5; Sim.fail(Flow.run, 'tipBack', 40); 1`);
  await sleep(1900);
  await press('[data-act="garage"]');
  is((await state()).screen === 'garage', 'one press to the garage');
  await press('[data-act="go"]'); await ready();
  s = await state();
  is(s.mode === 'drive' && s.screen === null, 'a second press and it drives');

  // what the card says: a load that is spoilt in the bed is not "lost"; and nobody pays with time for reading it
  await ev(`Flow.start('canyon-11'); 1`); await ready();
  await ev(`{ const r = Flow.run; r.t = 30; r.mailbox = 0; r.saved = { x: 60, energy: 1, cargo: null }; for (let i = 0; i < 40; i++) Cargo.harm(r, r.cargo[0], 1); } 1`); await sleep(1900);
  const said = await ev(`document.querySelector('.fail h2').textContent`), t1 = await ev(`Flow.run.t`); await sleep(1500);
  is(said === 'Low tide', 'a spoilt aquarium that is still in the bed: "' + said + '"');
  is(await ev(`Flow.run.t`) === t1 && Math.abs(t1 - 30) < 0.1, 'the clock stands while the card is read');
  await ev(`Flow.start('canyon-11'); 1`); await ready();
  await ev(`{ const r = Flow.run; r.t = 30; Cargo.lose(r, r.cargo[0]); } 1`); await sleep(1900);
  is(await ev(`document.querySelector('.fail h2').textContent`) === 'The cargo went for a walk', 'an aquarium on the road is lost');

  await ev(`Flow.start('valley-4'); 1`); await ready();
  await ev(`{ const r = Flow.run; r.t = 30; r.distance = r.track.finishX - 16; Sim.fail(r, 'tipBack', 190); } 1`); await sleep(1900);
  is(await ev(`!document.querySelector('.fail .failTop .new:not(.good)') && /^190 /.test(document.querySelector('.fail .why small').textContent)`), 'from a mailbox the card tells how far this try came, not the last one');

  // the garage: pull a handle with a finger
  await ev(`Save.data.build = Build.default(); Flow.garage('valley-1'); 1`);
  await sleep(200);
  const pull = async (item, dx, dy, how = 'touch') => {
    const p = await at('[data-item="' + item + '"]');
    const steps = 8;
    if (how === 'touch') { await touch('touchStart', [[...p, 1]]); for (let k = 1; k <= steps; k++) await touch('touchMove', [[p[0] + dx * k / steps, p[1] + dy * k / steps, 1]]); await touch('touchEnd', []); } else {
      const m = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      await m('mousePressed', ...p); for (let k = 1; k <= steps; k++) await m('mouseMoved', p[0] + dx * k / steps, p[1] + dy * k / steps); await m('mouseReleased', p[0] + dx, p[1] + dy);
    }
    await sleep(80);
  };
  const b = () => ev(`Object.assign({}, Garage.build)`);
  await pull('length', 62, 0); is((await b()).length === 4, 'the length pulled to 4');
  await pull('clearance', 0, -50); is((await b()).clearance === 4, 'the height pulled to 4');
  await pull('wheelF', 32, 32); is((await b()).wheelF >= 3, 'the front wheel pulled bigger');
  await pull('bed', 0, -28); is((await b()).bed === 2, 'the bed pulled deeper');
  // the engine to the back: onto the place of the energy, then away
  const slot = await ev(`(() => { const a = document.querySelector('[data-item=wheelR]').getBoundingClientRect(), e = document.querySelector('[data-item=engine]').getBoundingClientRect(); return [a.left - e.left, a.top - e.top]; })()`);
  await pull('engine', slot[0], slot[1] - 10); is((await b()).engineAt === 'rear', 'the engine carried to the back');
  await shot('flow-pulled');
  const steps = await ev(`document.querySelector('[data-act="undo"]').disabled`);
  is(steps === false, 'undo is open');
  // where every finger really comes down: a touch that Chrome gets while it still puts the page back after a screenshot lands at
  // half its place (seen: 380, 150 for 760, 300), so no picture is taken right before a press
  await ev(`window.downs = []; document.addEventListener('pointerdown', (e) => { downs.push(Math.round(e.clientX) + ',' + Math.round(e.clientY)); }, true); 1`);
  await sleep(250);
  const undoAt = (await at('[data-act="undo"]')).map(Math.round).join(',');
  for (let k = 0; k < 5; k++) await press('[data-act="undo"]');
  const now = JSON.stringify(await b()), start = JSON.stringify(await ev(`Build.default()`));
  is(now === start, 'five times undo is the start' + (now === start ? '' : ' ' + now + ', the button at ' + undoAt + ', the fingers at ' + await ev(`downs.join(' ')`)));
  // a finger that rests, slides a little, or comes down on a button that is drawn anew under it still presses, and only once
  const slow = async (sel, ms, dx, js) => { const p = await at(sel); await touch('touchStart', [[...p, 1]]); await sleep(ms); if (js) await ev(js); if (dx) await touch('touchMove', [[p[0] + dx, p[1] + 3, 1]]); await touch('touchEnd', []); await sleep(120); };
  await ev(`Save.data.build = Build.default(); Flow.garage('valley-1'); 1`); await sleep(150);
  await slow('[data-act="more"]', 900, 0); is((await b()).length === 3, 'a finger that rests on + for a second presses once');
  await slow('[data-act="more"]', 60, 11); is((await b()).length === 4, 'a finger that slides 11 px on + presses once');
  await slow('[data-act="less"]', 60, 0, 'Garage.update(); 1'); is((await b()).length === 3, 'a press on a button that is drawn anew meanwhile is not lost');
  await slow('[data-act="less"]', 60, 300); is((await b()).length === 3, 'a finger that goes up elsewhere presses nothing');
  await ev(`Save.data.build = Build.default(); Flow.garage('valley-1'); 1`); await sleep(150);
  await press('[data-item="length"]'); await press('[data-act="more"]'); is((await b()).length === 3, 'the + button');
  await press('[data-act="less"]'); is((await b()).length === 2, 'the − button');

  // the test hill and back
  await press('[data-act="test"]'); await ready(); s = await state(); is(s.kind === 'test' && s.mode === 'drive', 'the test hill');
  await sleep(200); await press('#testBack'); is((await state()).screen === 'garage', 'and back to the garage');

  // the workshop: a dot that calls once, a green price buys with one press and the next press buys the next level, a grey one says what is missing
  await ev(`Save.data.coins = UPGRADE_PRICES[0] + UPGRADE_PRICES[1]; Save.data.shop = {}; for (const k in UPGRADES) Save.data.upgrades[k] = 0; Flow.garage('valley-1'); 1`); await sleep(150);
  const dot = () => ev(`document.querySelector('[data-act="shop"]').classList.contains('has')`), level = () => ev(`[Save.data.upgrades.engine, Save.data.coins, JSON.parse(localStorage.getItem('hillCourier.v1')).upgrades.engine].join()`);
  is(await dot(), 'the workshop calls with a dot when something can be bought');
  await press('[data-act="shop"]'); await press('[data-arg="engine"][data-act="up"]'); const one = await level(); await press('[data-arg="engine"][data-act="up"]'); const two = await level();
  is(one === '1,' + await ev(`UPGRADE_PRICES[1]`) + ',1' && two === '2,0,2', 'two presses at the same place buy two levels: ' + one + ' and ' + two);
  await press('[data-arg="grip"][data-act="up"]'); is(await level() === '2,0,2' && await ev(`!document.getElementById('toast').hidden && /90/.test(document.getElementById('toast').textContent) && Save.data.upgrades.grip === 0`), 'a grey price buys nothing and says how much is missing');
  await press('[data-act="tab"][data-arg="paint"]'); is(await ev(`document.querySelectorAll('.paint').length > 5`), 'the second tab has the paints'); await press('[data-act="close"]');
  await ev(`Save.data.coins = 1000; Flow.garage('valley-1'); 1`); await sleep(100); const lit = await dot(); await press('[data-act="shop"]'); await press('[data-act="close"]'); const out = await dot(); await ev(`Flow.garage('valley-1'); 1`); await sleep(100);
  is(lit && !out && !await dot(), 'the dot is out after a look, also with coins left');

  // the mouse and the keyboard on a desktop
  await desktop(1366, 768);
  await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });      // phone() turned it on; the mouse would hang
  await open(1200);
  await ev(`I18N.set('en'); Save.data.coins = 500; Save.data.build = Build.default(); Save.data.seen.intro = true; Flow.garage('valley-1'); 1`);
  await sleep(200);
  await pull('length', -34, 0, 'mouse'); is((await b()).length === 1, 'the mouse pulls the length to 1');
  await key('ArrowRight', 'ArrowRight'); await sleep(50); is((await b()).length === 2, '→ makes it longer');
  await key('ArrowDown', 'ArrowDown'); await key('ArrowRight', 'ArrowRight'); await sleep(50); is((await b()).clearance === 3, '↓ → makes it higher');
  await key('z', 'KeyZ'); await sleep(50); is((await b()).clearance === 2, 'Z takes it back');
  await click(...await at('[data-act="shop"]')); await sleep(80);
  await key('Enter', 'Enter'); await sleep(80);
  is(await ev(`!UI.hasDialog && Save.data.coins === 500`), 'Enter in the workshop closes it and buys nothing');
  await key(' ', 'Space'); await sleep(120); await ready(); is((await state()).mode === 'drive', 'Space starts, though the workshop button was clicked last');
  await key('Escape', 'Escape'); await sleep(80); is((await state()).mode === 'paused', 'Esc: the pause');
  await key('Escape', 'Escape'); await sleep(80); is((await state()).mode === 'drive', 'Esc: on');
  await ev(`Flow.run.t = 30; 1`); await key('r', 'KeyR'); await sleep(80); await ready(); is((await state()).t < 10, 'R: again from the start');

  // the bot delivers No. 1, as fast as the page can step
  const done = await ev(`(() => { Flow.start('valley-1'); const r = Flow.run; let n = 0; while (!r.over && n++ < 120 * 120) Sim.step(r, Bot.drive(r)); return r.over + ' ' + (r.cause || '') + ' ' + r.t.toFixed(1); })()`);
  is(/^delivered/.test(done), 'the bot delivers No. 1: ' + done);
  await sleep(4200);
  is(await ev(`UI.name === 'result' && Save.isDone('valley-1') && JSON.parse(localStorage.getItem('hillCourier.v1')).done['valley-1'].easy.stars[0] === true`), 'the result is shown and saved');
  await shot('flow-result');
  await key('Enter', 'Enter'); await sleep(150); is(await ev(`UI.name === 'scout' && UI.arg === 'valley-2'`), 'Enter leads to delivery 2');

  // the scouting: Start is the main button, the last one, and Enter; the garage stands plain before it, with a dot while there is something to see
  is(await ev(`[...document.querySelectorAll('.screen footer [data-act], #screen footer [data-act]')].map((b) => b.dataset.act).filter((a, i, l) => l.indexOf(a) === i).slice(-2).join() === 'garage,go' && document.querySelector('[data-act="go"]').classList.contains('go') && !document.querySelector('[data-act="garage"]').classList.contains('go')`), 'on the scouting the garage is plain, Start green and last');
  is(await ev(`(() => { const d = Save.data, was = d.seen; const dot = (seen) => { d.seen = { intro: true, ...seen }; Flow.scout('valley-2'); return document.querySelector('[data-act="garage"]').classList.contains('has'); }; const r = [dot({}), dot({ pull: true }), dot({ pull: true, 'new.petrol': true })].join(); d.seen = was; Flow.scout('valley-2'); return r; })()`) === 'true,false,true', 'the garage has a dot until a machine was shaped, and when a new part waits');
  await key('Enter', 'Enter'); await sleep(120); await ready(); s = await state(); is(s.mode === 'drive' && await ev(`Flow.run.track.id === 'valley-2'`), 'Enter on the scouting starts the drive');
  await ev(`Flow.scout('valley-2'); 1`); await sleep(150); await click(...await at('[data-act="garage"]')); await sleep(150); is(await ev(`UI.name === 'garage' && Garage.id === 'valley-2'`), 'its garage button leads to the garage');

  // the Moon: an engine that burns says why it goes less far, a battery does not
  const air = await ev(`(() => { const d = Save.data, was = JSON.stringify(d.build), parts = d.parts.slice(), out = []; d.parts.push('electric', 'batHeavy'); const look = (id, b) => { d.build = Build.fix(Object.assign(Build.default(), b), d.parts); Flow.garage(id); out.push(Garage.build.engine + ':' + document.querySelector('.gauges').textContent.includes(tr('Goes with its air'))); }; look('moon-31', {}); look('moon-31', { engine: 'electric', energy: 'batHeavy' }); look('valley-2', {}); d.parts = parts; d.build = JSON.parse(was); Flow.garage('valley-2'); return out.join(' '); })()`);
  is(air === 'petrol:true electric:false petrol:false', 'the garage on the Moon names the air of an engine that burns, and only there: ' + air);

  // the story: a region begins with Grandpa's letter, once; its last delivery leads to the map, where the villages wake up once
  await ev(`Progress.list().slice(0, 5).forEach((d) => { Save.data.done[d.id] = { easy: { stars: [true, true, true], time: 40 } }; }); Progress.sync(); Flow.scout('forest-6'); 1`); await sleep(150);
  is(await ev(`UI.hasDialog && !!document.querySelector('.letter')`), 'a new region begins with a letter');
  await key('Enter', 'Enter'); await sleep(100); is(await ev(`!UI.hasDialog && UI.name === 'scout' && UI.arg === 'forest-6'`), 'then its first delivery');
  await ev(`Flow.scout('forest-6'); 1`); is(await ev(`!UI.hasDialog`), 'the letter comes once');
  await ev(`Flow.onward(Progress.get('valley-5'), Progress.get('forest-6')); 1`); await sleep(100);
  is(await ev(`UI.name === 'map' && document.querySelectorAll('.village.fresh').length === 5`), 'after the last delivery of a region the map, five villages wake up');
  await ev(`Flow.map(); 1`); is(await ev(`!document.querySelector('.village.fresh') && document.querySelectorAll('.village.on').length === 5`), 'they wake up once');

  // the endless road: the same road, the record, the ghost of the best run, the next try at once
  const far = await ev(`(() => { Flow.start('endless:valley'); const r = Flow.run; let k = 0; while (!r.over && k++ < 20 * 120) { Sim.step(r, Bot.drive(r)); if (k % 12 === 0) Flow.ctx.trace.push([r.car.body.x, r.car.body.y, r.car.body.a]); } const m = r.distance; if (!r.over) Sim.fail(r, 'energy'); return m; })()`);
  await ready(); await sleep(1900);
  is(await ev(`UI.hasDialog && Progress.record('valley') === ${Math.round(far)} && !!document.querySelector('#fFlags')`), 'the endless road writes down its record: ' + Math.round(far) + ' m');
  await ev(`window.t0 = performance.now(); 1`); await key('Enter', 'Enter'); ms = 1e9;
  for (let k = 0; k < 40; k++) { const r = await ev(`Flow.mode === 'drive' && Flow.run.t > 0 ? performance.now() - t0 : 0`); if (r) { ms = r; break; } await sleep(20); }
  is(ms < 1000 && await ev(`Flow.ctx.best === ${Math.round(far)} && Flow.ctx.ghost.length > 20`), 'the next try starts in ' + Math.round(ms) + ' ms, with the ghost of the best one');

  // the spare wheels: a button at a mailbox, by touch and with E
  await ev(`(() => { for (const g in PARTS.gear) Progress.givePart(g); Save.data.build = Build.fix(Object.assign(Build.default(), { length: 3, spare: 'tracks' }), Save.data.parts); Flow.start('valley-5'); return 1; })()`);
  await ready(); is(await ev(`document.getElementById('swapBtn').hidden`), 'on the road no button for the spare wheels');
  await ev(`(() => { const r = Flow.run, i = r.things.findIndex((q) => q.type === 'mailbox'), b = r.things[i]; Sim._place(r, b.x, null); Sim.checkpoint(r, b); return 1; })()`); await sleep(500);
  await press('#swapBtn'); is(await ev(`Flow.run.build.gear === 'tracks' && Flow.run.build.spare === 'plain'`), 'at a mailbox a press changes the wheels');
  await key('e', 'KeyE'); await sleep(100); is(await ev(`Flow.run.build.gear === 'plain' && Flow.run.build.spare === 'tracks'`), 'and E changes them back');

  // the end of the story
  await ev(`Flow.onward({ n: LAMP, id: 'summit-30', region: 'summit' }, null); 1`); await sleep(400);
  is(await ev(`UI.name === 'ending'`), 'after the lamp the lighthouse');
  for (let k = 0; k < 4; k++) { await key('Enter', 'Enter'); await sleep(250); }
  is(await ev(`UI.name === 'map'`), 'four lines later the map');

  await ev(`Save.data.done['moon-33'] = { easy: { stars: [true, false, false], time: 90 } }; Flow.scout('moon-33'); 1`); await press('[data-act="letter"]'); await sleep(400); await key('Enter', 'Enter'); await sleep(600);
  is(await ev(`UI.name === 'telescope'`), 'the letter of No. 33 shows the signed Moon again');
  await key('Enter', 'Enter'); await sleep(250); is(await ev(`UI.name === 'map'`), 'and then the map');

  // the special delivery: an old save without a word of it, the envelope, the letter, the road, the stamp, one more, the next day, a wrong clock
  await ev(`(() => { const done = {}; Progress.list().slice(0, 10).forEach((d) => { done[d.id] = { easy: { stars: [true, true, false], time: 50 } }; }); localStorage.setItem('hillCourier.v1', JSON.stringify({ v: 1, coins: 70, difficulty: 'easy', sound: true, done, parts: ['petrol'], seen: { intro: true, pull: true }, upgrades: {} })); Save.load(); Progress.sync(); I18N.set('en');
    const R = Date; window.shift = 0; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + window.shift * 864e5); } static now() { return R.now() + window.shift * 864e5; } }; Flow.map(); return 1; })()`); await sleep(200);
  const day = () => ev(`(() => { const s = Save.data.special; return { id: s.id, count: s.count, coins: Save.data.coins, stamps: Object.values(s.stamps).join(), state: SpecialUI.state(), pair: s.id.split(' ')[1].replace(/\\d+/g, '').split('+').sort().join(), open: !!document.querySelector('.special.' + SpecialUI.state()) }; })()`);
  const bring = async () => { await ev(`{ const r = Flow.run; r.t = 30; r.coins = 20; r.over = 'delivered'; r.stars = [true, true, true]; } 1`); await sleep(4300); };
  let a = await day();
  is(a.state === 'new' && a.open && a.count === 0 && a.coins === 70, 'an old save with ten deliveries: the red envelope is on the map, nothing else has changed');
  await press('.special'); is(await ev(`/red envelope/.test((document.querySelector('.letter') || {}).textContent)`), 'the first time Greta tells what it is');
  await press('[data-act="ok"]'); is(await ev(`UI.name === 'scout' && UI.arg === Save.data.special.id && !!document.querySelector('.say')`), 'then the road of today: ' + a.id);
  await press('[data-act="garage"]'); is(await ev(`UI.name === 'garage' && !!document.querySelector('#gStrip')`), 'its garage with the road');
  await press('[data-act="go"]'); await ready(); is(await ev(`Flow.mode === 'drive' && Flow.ctx.id === Save.data.special.id`), 'and off it goes');
  await ev(`Sim.fail(Flow.run, Object.values(STORY.clues[Flow.ctx.id])[0].on.split(' ')[0], 40); 1`); await sleep(1900); is(await ev(`!!document.querySelector('.fail')`), 'a failure has its card here too'); await press('[data-act="again"]'); await ready();
  await bring(); let c = await day();
  const first = c.coins - a.coins;
  is(await ev(`UI.name === 'result' && !!document.querySelector('.letter .mark') && !!document.querySelector('.tomorrow [data-act="stamps"]')`) && c.count === 1 && c.stamps === '1', 'delivered: the letter of the customer and the first stamp, ' + first + ' coins');
  is(await ev(`!Save.data.builds[Save.data.special.id] && !Save.data.done[Save.data.special.id] && Save.totalStars() === 20 && Progress.next().n === 11`), 'the story does not notice: the same stars, the same next delivery');
  await press('.tomorrow [data-act="stamps"]'); is(await ev(`document.querySelectorAll('.stampPage .got').length === 1`), 'the stamp lies on its page'); await press('[data-act="close"]');
  await press('[data-act="again"]'); await ready(); await bring(); let e2 = await day();
  is(e2.count === 1 && e2.coins - c.coins < first * 0.75 && e2.coins > c.coins, 'the same road once more pays less: ' + (e2.coins - c.coins) + ' coins, no second stamp');
  await press('[data-act="more"]'); const one1 = await ev(`UI.arg`); is(/^practice:/.test(one1) && await ev(`UI.name`) === 'scout', '"One more" gives another road: ' + one1);
  await press('[data-act="go"]'); await ready(); await bring(); c = await day();
  is(c.count === 1 && c.id === a.id && c.coins - e2.coins < first * 0.75 && c.coins > e2.coins, 'it pays like a known road: ' + (c.coins - e2.coins) + ' coins, and today\'s stays what it was');
  await press('[data-act="next"]'); await sleep(200); c = await day(); is(c.state === 'sent' && c.open, 'on the map the envelope is ticked');
  await press('.special'); is(await ev(`/Tomorrow there is a new one/.test(document.getElementById('dialog').textContent)`), 'a press says that tomorrow there is a new one'); await press('[data-act="close"]');
  let fine = true, prev = c.pair; const seenRoads = new Set([c.id]);
  for (let k = 1; k <= 12; k++) { await ev(`window.shift = ${k}; Flow.map(); 1`); const q = await day(); fine = fine && q.state === 'new' && q.pair !== prev; prev = q.pair; seenRoads.add(q.id); }
  is(fine && seenRoads.size > 11, 'twelve days later: a new road every morning, never the same two questions on two days, ' + seenRoads.size + ' roads');
  c = await day(); is(c.count === 1 && c.stamps === '1', 'the days without a drive have cost nothing');
  await ev(`window.shift = 0; Flow.map(); 1`); c = await day(); await ev(`Flow.start(Save.data.special.id); 1`); await ready(); await bring(); e2 = await day();
  is(c.state === 'sent' && e2.count === 1 && e2.coins - c.coins < first * 0.75, 'the clock goes back to a day that was paid: it is not paid twice');
  for (const k of [-30000, 400000]) await ev(`window.shift = ${k}; Flow.map(); 1`).then(async () => { const q = await day(); is(q.state === 'new' && await ev(`UI.name === 'map' && !!Flow.track(Save.data.special.id)`), 'a clock that is wrong by ' + k + ' days: there is a road, nothing breaks'); });
  const was = await ev(`window.shift = 0; Object.assign(Save.data.special, { id: 'special:nobody bog+x - 1 5.60' }); Flow.map(); Save.data.special.id`); is(/^special:/.test(was) && !/nobody/.test(was), 'a road that does not exist any more is replaced');

  // broken saves
  for (const bad of ['{', '[]', '{"coins":"x","build":{"length":99,"engine":"rocket"},"done":{"valley-1":5},"parts":[7],"saved":[{"build":null}]}', '{"done":null,"seen":3,"upgrades":[9],"endless":{"valley":2}}', '{"special":{"day":"x","id":7,"days":{"a":1},"stamps":[2],"count":-3}}']) {
    const r = await ev(`localStorage.setItem('hillCourier.v1', ${JSON.stringify(bad)}); Save.load(); Progress.sync(); Flow.map(); Flow.garage('valley-1'); JSON.stringify([Build.check(Garage.build, Save.data.parts), Save.data.coins, Save.data.parts])`);
    is(typeof r === 'string' && r.startsWith('[[],0,["petrol"'), 'a broken save is repaired: ' + bad.slice(0, 24));
  }

  // the sound and a hidden page
  await click(...await at('[data-act="back"]')); await sleep(200);
  await ev(`Sound.set(false); 1`); is(await ev(`Save.data.sound === false`), 'the sound is off and saved');
  await ev(`Sound.set(true); Flow.start('valley-1'); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); 1`);
  await sleep(80); await ready(); is((await state()).mode === 'paused', 'a hidden page pauses the drive');
  const played = await ev(`(() => { try { Sound.names.forEach((n) => Sound.play(n, 0.6)); for (const e of ['petrol', 'diesel', 'electric', 'turbo']) Sound.engine(e, 0.5, 1); Sound.engine(null); return 'fine'; } catch (e) { return String(e); } })()`);
  is(played === 'fine', 'every sound plays without an error: ' + played);

  log('flow: ' + n + ' checks, ' + bad + ' failed');
  if (bad) throw new Error(bad + ' failed');
};
