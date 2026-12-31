'use strict';

// Vesper Drive — the save and its copy: a game must survive a reload, also when the storage of the browser comes back empty, broken, old or
// refuses to write; and an old game must not come back after a new one has begun. Muted, through tools/cdp.js, about half a minute:
//   bash vesper-drive/tools/cpu4.sh node --experimental-websocket tools/cdp.js vesper-drive/tools/save-check.js <folder for pictures> --wait 3000
const path = require('path'), { pathToFileURL } = require('url');
module.exports = async (h) => {
  const { ev, sleep, send, log } = h, url = process.env.GAMEURL || pathToFileURL(path.join(__dirname, '../index.html')).href; let n = 0, bad = 0;
  const is = (ok, text) => { n++; if (!ok) bad++; log((ok ? 'ok   ' : 'FAIL ') + text); };
  const until = async (js, s = 20) => { for (let i = 0; i < s * 20; i++) { if (await ev(js) === true) return true; await sleep(50); } return false; };
  const open = async () => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url }); await until(`typeof UI === 'object' && UI.name === 'title'`, 30); await sleep(700); };
  // a game without a drive: a place and a sum that nobody else has
  const game = (credits) => ev(`(() => { Save.data.pos = { x: 1, y: 2, z: 3, a: 0 }; Save.data.credits = ${credits}; Save.data.sound = Save.data.music = 'off'; Save.data.lang = 'sv'; return Save.write(); })()`);
  const copied = `Save.rescue(() => false).then(() => 1)`, now = `[Save.hasGame(), Save.data.credits, Save.data.lang, !!document.querySelector('[data-act="go"]')].join()`;
  await h.desktop(800, 450); await open(); await ev(`Save.forget().then(() => 1)`); await ev(`Save.data.sound = Save.data.music = 'off'; Save.write(); 1`); await open();
  is(await ev(`!Save.hasGame() && !document.querySelector('[data-act="go"]')`), 'a new player has no game to continue');
  const lose = [['is empty', `localStorage.clear()`], ['is broken', `localStorage.setItem('vesperDrive.v1', '{"v":1,"cre')`], ['has only settings', `localStorage.setItem('vesperDrive.v1', '{"v":1,"lang":"en","sound":"off","music":"off"}')`]]; let sum = 7000;
  for (const [what, js] of [['is whole', '1'], ...lose]) { sum += 11; await game(sum); await ev(copied); await ev(`removeEventListener('pagehide', Flow.keep); ${js}; 1`); await open(); const r = await ev(now); is(r === `true,${sum},sv,true`, `the storage ${what}: the game is there after a reload (${r})`); is(await ev(`(JSON.parse(localStorage.getItem('vesperDrive.v1')) || {}).credits`) === sum, '… and in the storage again'); }
  // an older game in the storage than in the copy
  const old = await ev(`localStorage.getItem('vesperDrive.v1')`); await sleep(20); await game(9000); await ev(copied); await ev(`localStorage.setItem('vesperDrive.v1', ${JSON.stringify(old)}); 1`); await open(); is(await ev(`Save.data.credits`) === 9000, 'the later of two games counts');
  // the storage refuses: the copy keeps the game and nobody is alarmed
  await ev(`Storage.prototype.setItem = () => { throw new Error('full'); }; 1`); await game(9100); await ev(copied); await sleep(100); is(await ev(`Save.lost`) === false, 'a full storage is no loss while the copy works'); await open(); is(await ev(`Save.data.credits`) === 9100, 'the game of a full storage is there after a reload');
  // settings touched on the title, a new game
  await ev(`localStorage.clear(); Save.data.pos = null; Save.write(); 1`); await ev(copied); await open(); is(await ev(`Save.data.credits`) === 9100, 'settings do not go over the copy of a game');
  await ev(`Save.reset(); 1`); await ev(copied); await open(); is(await ev(`!Save.hasGame()`), 'after a new game the old one does not come back');
  // a game from before the ghosts and the stickers; and one with ghosts and a look of the car, whole and broken
  const put = async (js) => { await ev(`Save.reset(); Save.data.pos = { x: 1, y: 2, z: 3, a: 0 }; Save.data.credits = 9150; Save.write(); 1`); await ev(copied); await ev(`removeEventListener('pagehide', Flow.keep); (() => { const d = JSON.parse(localStorage.getItem('vesperDrive.v1')); (${js})(d); d.at = Date.now() + 5; localStorage.setItem('vesperDrive.v1', JSON.stringify(d)); })(); 1`); await open(); };
  await put(`(d) => { delete d.ghost; delete d.ghosts; delete d.stickers; for (const b of d.cars) { delete b.look.num; delete b.look.plate; delete b.look.stickers; } d.cars[0].parts.engine = 2; d.done = { 'old-seven-corners': { place: 2, time: 71 } }; }`);
  { const r = await ev(`JSON.stringify([Save.data.credits, Save.data.cars[0].parts.engine, Save.data.done['old-seven-corners'], Save.data.ghost, Save.data.ghosts, Save.data.stickers, Livery.has(Save.data.cars[0].look)])`); is(r === JSON.stringify([9150, 2, { place: 2, time: 71 }, true, {}, [], false]), 'an old game loads and loses nothing: ' + r); }
  { const r = await ev(`(() => { const b = Career.car(Save.data), l = { num: { n: 7, c: '#ffffff' }, plate: 'ELIO', stickers: [{ id: 'gull', at: 'roof', c: '#2f5fd0', s: 2 }] }; const same = (look) => { Object.assign(b.look, look); const t = JSON.stringify(Save.data.cars); return JSON.stringify(Save.clean(JSON.parse(JSON.stringify(Save.data))).cars) === t; }; return [same({}), same(l), same({ num: null, plate: '', stickers: [] })].join(); })()`); is(r === 'true,true,true', 'a car comes back from the save as it went in, without and with its number: ' + r); }
  const ghost = `{ k: 'abc', t: 60.5, n: 20, c: 'pip', d: 'x'.repeat(63), g: '##', u: 1, w: 0 }`;
  await put(`(d) => { d.ghost = false; d.stickers = ['gull', 'nobody', 5]; d.ghosts = { whole: ${ghost}, bad: 7, worse: { k: 1, t: 'x' } }; Object.assign(d.cars[0].look, { num: { n: 42, c: '#ffffff' }, plate: 'BЙÖ', stickers: [{ id: 'gull', at: 'door', c: null, s: 1 }, { id: 'nobody', at: 'door' }, { id: 'gull', at: 'moon', c: 'url(x)', s: 9 }] }); }`);
  { const r = await ev(`JSON.stringify([Save.data.credits, Save.data.ghost, Save.data.stickers, Object.keys(Save.data.ghosts), Save.data.cars[0].look.num, Save.data.cars[0].look.plate, Save.data.cars[0].look.stickers])`), q = JSON.parse(r); is(q[0] === 9150 && q[1] === false && q[2].join() === 'gull' && q[3].join() === 'whole' && q[4].n === 42 && q[5] === 'BЙÖ' && q[6][0].id === 'gull' && q[6].every((x) => x.id === 'gull' && ['door', 'bonnet', 'roof', 'rear'].includes(x.at) && [0, 1, 2].includes(x.s) && !/url/.test(x.c)), 'ghosts and the look of the car are kept, what is broken goes alone: ' + r); }
  await put(`(d) => { d.ghosts = 'no'; d.stickers = 4; d.ghost = 'maybe'; Object.assign(d.cars[0].look, { num: 'x', plate: ['<img>'], stickers: {} }); }`); is(await ev(`Save.data.credits === 9150 && JSON.stringify(Save.data.ghosts) === '{}' && Save.data.stickers.length === 0 && !/[<>]/.test(Save.data.cars[0].look.plate)`), 'nonsense in the new fields costs nothing else');
  // no database at all
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(window, 'indexedDB', { configurable: true, get() { throw new Error('blocked'); } });` }); await open(); await game(9200); await open(); is(await ev(`Save.data.credits`) === 9200, 'without a database the storage does it alone');
  await ev(`Storage.prototype.setItem = () => { throw new Error('full'); }; Save.write(); 1`); await sleep(200); is(await ev(`Save.lost`) === true, 'both refuse: the player is told');
  log(`save-check: ${n} checks, ${bad} failed`); if (bad) process.exitCode = 1;
};
