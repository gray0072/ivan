'use strict';

// Vesper Drive — the way through the game as a player goes it, in Chrome. Four tabs at a time:
//   three windows (1280 × 720 mouse and keys, 873 × 393 and 667 × 375 fingers): every screen in EN, RU and SV, and in each a look at the layout:
//     texts cut off or outside the window, things that cover each other, tap targets under 44 px, texts under 12 px, and on a phone nothing over the car or under the left thumb; then keys, two fingers, cheats, a broken save;
//   the career: a new game, the first race from its card, won by a bot, the result, a part bought, the map, an own route, the Board, a duel, a
//     job, a hidden thing, reload and Continue with nothing lost.
// A steps file for tools/cdp.js; it opens tools/stub.html, where only the 3D scene is a stand-in (tools/stubs.js):
//
//   bash vesper-drive/tools/cpu4.sh node --experimental-websocket tools/cdp.js vesper-drive/tools/flow-check.js <out-dir> --port 9361 --wait 1800 --limit 170
//   SHOTS=all      a picture of every state in every language (else a few)
//   ONLY=career    one part: career, 1280, 873 or 667
//
// The last line is "flow: N checks, 0 failed"; it ends with an error when one failed.

const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

// ---------- in the page: what is wrong with the layout now ----------
function layout(minTap) {
  const out = [], seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0.05; };
  const name = (e) => (e.id ? '#' + e.id : e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : e.nodeName) + ' "' + (e.textContent || '').trim().slice(0, 28) + '"';
  const layer = UI.hasDialog ? '#dialog' : UI.name ? '#screen' : '#hud', root = document.querySelector(layer), W = innerWidth, H = innerHeight;
  const inScroll = (e) => !!e.closest('.scroll, .pausePanel, .sliders');
  for (const e of root.querySelectorAll('*')) {
    if (e.closest('svg, g-ico') || !seen(e)) continue;
    const text = [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (!text) continue;
    const range = document.createRange(); range.selectNodeContents(e);
    const r = range.getBoundingClientRect(), box = e.closest('button, .chip, .panel, .box, .deal, .mapCard, #hudRace, #radio') || null, b = (box || document.documentElement).getBoundingClientRect();
    if (r.left < -1 || r.right > W + 1 || (!inScroll(e) && (r.top < -1 || r.bottom > H + 1))) out.push('outside the window: ' + name(e));
    else if (box) { if (r.left < b.left - 2 || r.right > b.right + 2 || (box.nodeName === 'BUTTON' && r.height > b.height + 1)) out.push('cut by its box: ' + name(e)); }
    if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible') out.push('cut: ' + name(e));
  }
  const panel = root.querySelector('.panel, .box');
  if (panel) { const r = panel.getBoundingClientRect(); if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) out.push('the panel does not fit'); }
  const things = [...root.querySelectorAll(layer === '#hud' ? '#hudMap, #hudSpeed, #flair, .chip, #hudGoal, #hudRace, #camBtn, #pauseBtn, #radio, #goalFold, #actBtn, .tb, #hudBig, #hudMsg, #hudDistrict' : 'button, h1, h2, h3, p, .set .name, .setPanel .ctl, .credits, .chip, .mapCard, .facts')].filter(seen);
  const visible = (e) => { const s = e.closest('.scroll'); if (!s) return true; const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(); return r.top >= q.top - 1 && r.bottom <= q.bottom + 1; };
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const a = things[i], b = things[j];
    if (a.contains(b) || b.contains(a) || !visible(a) || !visible(b)) continue;
    const box = (e) => { if (e.nodeName !== 'P' && !/^H\d$/.test(e.nodeName)) return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
    const p = box(a), q = box(b), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (x > 3 && y > 3) out.push('overlap ' + Math.round(x) + '×' + Math.round(y) + ': ' + name(a) + ' and ' + name(b));
  }
  // a phone: the car stands in the middle below the horizon, the left thumb lies at the lower left
  if (minTap && layer === '#hud') {
    const zones = [['the car', W * 0.4, H * 0.47, W * 0.6, H], ['the left thumb', 0, H * 0.58, W * 0.4, H]];
    for (const e of things) { const q = e.getBoundingClientRect(); for (const [what, x0, y0, x1, y1] of zones) if (Math.min(q.right, x1) - Math.max(q.left, x0) > 3 && Math.min(q.bottom, y1) - Math.max(q.top, y0) > 3 && !/^(hudBig|hudMsg|hudDistrict)$/.test(e.id)) out.push('over ' + what + ': ' + name(e)); }
  }
  if (minTap) for (const e of root.querySelectorAll('*')) if (!e.closest('svg') && seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12) out.push('a text of ' + getComputedStyle(e).fontSize + ': ' + name(e));
  if (minTap) for (const b of root.querySelectorAll('button, .tb')) { if (!seen(b)) continue; const r = b.getBoundingClientRect(); if (r.width < minTap || r.height < minTap) out.push('small ' + Math.round(r.width) + '×' + Math.round(r.height) + ': ' + name(b)); }
  return out;
}

module.exports = async (first) => {
  let n = 0, bad = 0;
  const { log, sleep } = first, is = (ok, text) => { n++; if (!ok) { bad++; log('FAIL ' + text); } };
  const url = 'file:///' + path.join(root, 'tools', 'stub.html').replace(/\\/g, '/'), all = process.env.SHOTS === 'all', only = process.env.ONLY;
  const scripts = (f) => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !s.includes('stubs.js')).join('\n');
  is(scripts('index.html') === scripts('tools/stub.html'), 'index.html and tools/stub.html load the same scripts');

  // the hands of one tab
  function hands(api, touch) {
    const { page, ev, shot, tap, click } = api, H = { touch };
    H.open = async (keep) => { await page(url, 300); for (let i = 0; i < 100 && await ev(`typeof UI === 'object' && UI.name`) !== 'title'; i++) await sleep(100); if (!keep) await ev(`Save.forget().then(() => 1)`), await ev(`Save.data.sound = 'off'; Save.data.music = 'off'; Save.write(); 1`); };
    H.until = async (js, s = 8) => { for (let i = 0; i < s * 20; i++) { if (await ev(js) === true) return true; await sleep(50); } return false; };
    H.press = async (sel) => { const p = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetParent !== null || getComputedStyle(x).position === 'fixed'); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (!Array.isArray(p)) { is(false, 'nothing to press: ' + sel); return false; } await (touch ? tap : click)(...p); await sleep(60); return true; };
    H.look = async (where, pic) => { await sleep(60); const l = await ev(`(${layout})(${touch ? 44 : 0})`); is(Array.isArray(l) && !l.length, where + ': ' + (Array.isArray(l) ? l.slice(0, 6).join('; ') : l)); if (pic || all) await shot(where.replace(/[ ×,']+/g, '-')); };
    // the drive after a load: the talks that wait are read
    H.drive = async (what) => { is(await H.until(`(Flow.state === 'talk' || Flow.state === 'drive') && document.getElementById('curtain').hidden`, 20), what); await ev(`Stub.quiet()`); is(await H.until(`Flow.state === 'drive' && !UI.hasDialog`), what + ', the wheel is free'); };
    return H;
  }

  // ---------- every screen in one window ----------
  async function tour(api, w, h, isPhone) {
    const { ev, key, send, phone, desktop, shot } = api, H = hands(api, isPhone), { press, look, until } = H;
    await (isPhone ? phone : desktop)(w, h);
    if (!isPhone) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
    await H.open();
    for (const lang of ['en', 'ru', 'sv']) {
      const on = w + '×' + h + ' ' + lang + ' ', pic = lang === 'ru' || (lang === 'en' && !isPhone);
      await ev(`if (Flow.state !== 'title') Flow.toTitle(); 1`);
      await press('.langPick [data-lang="' + lang + '"]'); is(await ev(`I18N.lang`) === lang, on + 'the switcher');
      await look(on + 'title', lang === 'ru');
      if (lang === 'en') {
        await press('[data-act="fresh"]'); is(await until(`UI.name === 'start'`), on + 'a new game asks for a car'); await look(on + 'start', true);
        for (const l of ['ru', 'sv']) { await ev(`I18N.set('${l}')`); await look(w + '×' + h + ' ' + l + ' start', l === 'ru'); } await ev(`I18N.set('en')`);
        await press('[data-act="pick"][data-arg="civet"]'); await press('[data-act="take"]');
        await until(`UI.hasDialog`, 20); await look(on + 'first talk', true);
      } else await press('[data-act="go"]');
      await H.drive(on + 'the button starts the drive'); await sleep(250);
      await look(on + 'drive', pic);
      await ev(`HUD.atPlace({ id: 'race-old', type: 'race' }); Events.emit('radio', { who: 'pelle', text: 'The city wakes up …' }); HUD.message(tr('You found something!'), 'good'); Save.data.career.runs['old-lamplighter'] = Save.data.career.runs['old-lamplighter'] || { n: 1, wins: 0, lost: 0, tired: 0, day: 1 }; FLAIR.calm = 1e5; Object.assign(Flow.world.flair, { open: true, points: 28480, n: 6, mult: 5, last: 'clean', share: 1, calm: 100 }); 1`); await sleep(300); is(await ev(`!document.getElementById('flair').hidden && document.getElementById('flair').textContent.includes('×5')`), on + 'the line of the city score is there');
      await look(on + 'place and radio', pic); await ev(`Flair.empty(Flow.world.flair); Events.emit('flairBank', { points: 142400, credits: 1186, nitro: 0.3, race: false }); 1`); await sleep(160); await look(on + 'the score is banked', false);
      await ev(`Save.data.score = false; Object.assign(Flow.world.flair, { points: 300, n: 1, mult: 1, last: 'miss', calm: 100 }); Streets.clear(); 1`); await sleep(260); is(await ev(`document.getElementById('flair').hidden`), on + 'the score is off when the player wants it'); await ev(`Save.data.score = true; Flair.empty(Flow.world.flair); HUD.atPlace(null); Dialog.clear(); 1`);
      for (const k of ['circuit', 'drift', 'drag', 'chase']) { is(await ev(`Stub.race('${k}')`) === 'run', on + 'a race runs: ' + k); if (k === 'circuit' || k === 'chase') { await until(`Flow.world.race.t > 1.6 && document.getElementById('hudBig').hidden`); await ev(`Object.assign(Flow.world.flair, { points: 8480, n: 6, mult: 5, last: 'clean', share: 1, calm: 100 }); 1`); } await sleep(250); await look(on + 'race ' + k, pic && k !== 'chase'); }
      await ev(`Flow.leaveRace(); Stub.quiet(); FLAIR.calm = 3; 1`);
      // a result: won and lost, with what is near and one button that leads there
      for (const won of [true, false]) {
        await ev(`(() => { const def = Trips.races('old').find((r) => r.kind === 'circuit'); Save.data.career.runs[def.id] = Save.data.career.runs[def.id] || { n: 1, wins: 0, lost: 0, tired: 0, day: 1 }; const rivals = Trips.field(def), cars = rivals.map((q, i) => ({ place: i + 2, name: q.name, id: q.id, time: 101 + i * 2 })), me = { place: 1, me: true, time: 99 }; Flow.open('result', { type: 'race', def, rule: Trips.rule(def), rivals, out: { ok: true, was: 100, place: ${won ? 96 : 100}, credits: ${won ? 980 : 240}, points: 47, first: ${won} }, result: { kind: 'circuit', place: ${won ? 1 : 6}, won: ${won}, best: 48, cars: ${won} ? [me, ...cars] : [...cars.map((c, i) => ({ ...c, place: i + 1 })), { ...me, place: 6, time: 130 }] } }); return 1; })()`);
        is(await ev(`document.querySelectorAll('.near li').length >= 2 && document.querySelectorAll('#screen .btn.go').length === 1`), on + 'the result shows what is near and one main button'); is(await ev(`(() => { const L = Career.nearest(Save.data), n = L && L.needs.find((x) => !x.ok), li = [...document.querySelectorAll('.near li')].pop(); if (!n) return true; const p = parseInt(li.querySelector('.fill i').style.getPropertyValue('--p')); return p === Math.round(Math.min(1, n.why === 'place' ? n.need / n.have : n.have / n.need) * 100); })()`), on + 'the bar of the next district says the same as its words'); await look(on + 'result ' + (won ? 'won' : 'lost'), pic || lang === 'sv');
        if (won) { await ev(`document.querySelector('.resultPage').classList.add('replay'); 1`); await look(on + 'last look', lang === 'ru'); }
      }
      await ev(`Flow.drive(); Stub.quiet(); 1`);
      if (isPhone) await press('#pauseBtn'); else await key('Escape', 'Escape');
      is(await until(`UI.name === 'pause'`), on + 'the pause opens');
      const x0 = await ev(`Flow.player().x + Flow.player().z`); await sleep(80); is(await ev(`Flow.player().x + Flow.player().z`) === x0, on + 'the car stands in the pause');
      await look(on + 'pause', pic); await ev(`Scene.renderer = Scene.renderer || { domElement: document.querySelector('canvas') }; 1`); await press('#screen [data-act="photo"]'); is(await ev(`UI.name === 'photo' && Photo.on`), on + 'the photo mode opens'); await look(on + 'photo', pic); await press('#screen [data-act="close"]'); is(await ev(`UI.name === 'pause' && !Photo.on`), on + 'and leads back to the pause');
      await press('#screen [data-act="settings"]'); is(await ev(`UI.name`) === 'settings', on + 'the settings open'); await look(on + 'settings', lang === 'ru');
      await ev(`Save.data.radio = 'night'; UI.refresh(true); document.querySelector('[data-act="songNext"]').scrollIntoView({ block: 'center' }); 1`); await look(on + 'settings with a station', pic); await ev(`Save.data.radio = 'own'; UI.refresh(true); 1`);      // the music is off here: nothing is loaded
      await ev(`document.querySelector('.scroll').scrollTop = 9999; 1`); await look(on + 'settings, the end');
      if (isPhone) await press('#screen [data-act="close"]'); else await key('Escape', 'Escape'); is(await ev(`UI.name`) === 'pause', on + 'back to the pause');
      await press('#screen [data-act="go"]'); await H.drive(on + 'the drive goes on');
      // the screens over the city
      const see = async (name, data, what, p) => { const r = await ev(`Stub.quiet(); Flow.open('${name}', ${JSON.stringify(data)}); Stub.quiet(); UI.name`); is(r === name, on + what + ' opens: ' + r); await look(on + what, p); };
      for (const [t, sel] of [['parts', 'turbo'], ['look', 'pattern'], ['tune'], ['cars'], ['time']]) { await see('garage', { focus: null }, 'garage ' + t, false); await ev(`UI.press('tab', '${t}'); 1`); if (sel) await ev(`UI.press('sel', '${sel}'); ${t === 'parts' ? "UI.press('level', 1)" : "UI.press('try', PATTERNS[2].id)"}; 1`); await look(on + 'garage ' + t, pic); await ev(`Flow.drive(); 1`); }
      await ev(`Save.data.credits += 9000; UI.press; 1`);
      for (const [t, js] of [['number', `UI.press('livStep', 1)`], ['plate', `UI.press('liv', 'plate')`], ['sticker', `Save.data.stickers = ['gull']; UI.press('liv', '0'); UI.press('livPick', 'gull')`], ['sticker to earn', `UI.press('liv', '0'); UI.press('livPick', 'lantern')`], ['sticker to buy', `UI.press('liv', '1'); UI.press('livPick', 'crab')`]]) { await see('garage', { focus: { id: 'mine' } }, 'garage mine', false); await ev(`${js}; 1`); await look(on + 'garage mine ' + t, pic); await ev(`Flow.drive(); 1`); }
      await see('card', { race: await ev(`Trips.races('old').find((r) => r.kind === 'trial').id`) }, 'card trial', pic); await ev(`Flow.drive(); 1`);
      for (const [d, what, p] of [[{ district: 'old' }, 'card', 1], [{ district: 'glass' }, 'card locked', 1], [{ leader: 'tomas-quill' }, 'card leader', 0], [{ race: 'old-seven-corners' }, 'card race', 0], [{ lap: true }, 'card last lap', 1]]) { await see('card', d, what, pic && p); await ev(`Flow.drive(); 1`); }
      await see('card', { duel: await ev(`Board.around(Save.data.board, YOU, 1).find((x) => x.row.id !== YOU).row.id`) }, 'card duel', pic); await ev(`Flow.drive(); 1`);
      await ev(`for (const d of Dares.ready(Flow.world.city)) Flair.ready(Save.data).seen[d.id] = 1; Save.data.flair.best[DARES[0].id] = DARES[0].marks[1]; 1`); await see('map', { aim: null }, 'map', pic); { const d = await ev(`(() => { const d = Dares.ready(Flow.world.city)[0]; UI.data.seen = false; UI.data.aim = { x: d.x, z: d.z, id: d.id }; UI.refresh(true); return document.querySelectorAll('.mapCard tr.good').length; })()`); is(d === 2, on + 'the card of a dare shows its marks: ' + d); await look(on + 'map dare', pic); }
      for (const [id, what] of [['race-old', 'map race'], ['low-west', 'map tide'], ['garage', 'map garage']]) { const p = await ev(`(() => { const m = Flow.world.city.places.find((x) => x.id === '${id}'); UI.data.seen = false; UI.data.aim = { to: 'map', id: m.id, x: m.x, z: m.z }; UI.refresh(true); return true; })()`); is(p === true, on + what + ' ' + p); await sleep(60); await look(on + what, pic && id === 'low-west'); }
      await ev(`Flow.drive(); 1`);
      await see('board', {}, 'board', pic); await press('.lines .line:not(.me)'); await look(on + 'board driver', pic); await ev(`Flow.drive(); 1`);
      await see('job', { id: 0 }, 'job', pic && lang === 'ru'); await ev(`Flow.drive(); 1`);
    }
    if (isPhone) {                                                      // the gas waits for the player, the car stops where the goal is
      await ev(`I18N.set('en'); Flow.toTitle(); Save.data.pos = null; Flow.begin('pip'); 1`); await H.drive(w + ' a second new game'); await sleep(700);
      is(await ev(`Input.waiting && Math.abs(Flow.player().speed) < 0.3 && document.getElementById('stick').classList.contains('wait')`), w + ': the car waits for the first finger and the stick shows the place of the thumb'); await look(w + ' en waiting', true);
      is(await ev(`Story.hint(Save.data, 'start', {}) === null && document.querySelector('#radio.hint') !== null`), w + ': the first words say how to drive');
      const at0 = await ev(`(() => { const a = Guide.ahead(40), p = Flow.world.route.pts; return [Math.round(a.far), Math.round(a.turn * 57.3)]; })()`); is(at0[0] > 200 && Math.abs(at0[1]) < 45, w + ': the way to the first race lies in front of the car: ' + at0);
      const door = await ev(`(() => { const c = Flow.player(), g = Flow.world.city.places.find((p) => p.id === 'race-old'), P = City.route(Flow.world.city, c, g).pts, p = P.slice().reverse().find((q) => { const d = Math.hypot(q.x - g.x, q.z - g.z); return d > 15 && d < 25; }) || { x: g.x + 20, y: g.y, z: g.z }; Car.place(c, { x: p.x, y: p.y, z: p.z, a: g.a, speed: 0 }); for (let i = 0; i < 40; i++) Flow.step(1 / 60); return [!Flow.world.at, HUD.place && HUD.place.type]; })()`); is(door[0] && door[1] === 'race', w + ': the button of the first race is there before the car stands on the spot: ' + door);
      const stop = await ev(`(() => { const c = Flow.player(), g = Flow.world.city.places.find((p) => p.id === 'race-old'), P = City.route(Flow.world.city, Flow.world.city.places.find((p) => p.id === 'garage'), g).pts; let k = P.length - 1, s = 0; while (k > 1 && s < 90) { s += Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z); k--; } Car.place(c, { x: P[k].x, y: P[k].y, z: P[k].z, a: Math.atan2(P[k + 1].x - P[k].x, P[k + 1].z - P[k].z), speed: 15 }); Input.go(); let t = 0; for (; t < 60 && !(Input.waiting && Flow.world.at); t += 1 / 60) { let b = 0, e = 1e9; P.forEach((p, i) => { const m = Math.hypot(p.x - c.x, p.z - c.z); if (m < e) { e = m; b = i; } }); const to = P[Math.min(P.length - 1, b + 2)], end = Math.hypot(g.x - c.x, g.z - c.z) < 30 ? g : to; Input.joy.id = 9; Input.joy.x0 = 0; Input.joy.x = -Utils.clamp(Utils.angle(Math.atan2(end.x - c.x, end.z - c.z) - c.a) * 90, -60, 60); Flow.step(1 / 60); if (Flow.state !== 'drive') break; } Input.joy.id = null; return [Math.round(t), Math.round(Math.hypot(g.x - c.x, g.z - c.z)), !!Flow.world.at, +c.speed.toFixed(1), Flow.state]; })()`);
      is(stop[2] === true && Math.abs(stop[3]) < 1.5, w + ': with one thumb the car stops at the first race by itself: ' + JSON.stringify(stop)); await ev(`Stub.quiet(); 1`);
    }
    if (w === 873) {                                                    // the stick and a button at the same time; the gas is automatic
      const t = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }), at = await ev(`(() => { const r = document.getElementById('tHand').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
      await ev(`Stub.quiet()`); await t('touchStart', [[250, 250, 1]]); await t('touchMove', [[300, 252, 1]]); await sleep(60);
      let i = await ev(`Object.assign({}, Input.read())`); is(i.steer > 0.5 && i.gas === 1 && !i.hand, 'the thumb steers to the right, the gas is automatic: ' + JSON.stringify(i));
      await t('touchStart', [[300, 252, 1], [...at, 2]]); await sleep(60); await shot('fingers'); i = await ev(`Object.assign({}, Input.read())`); is(i.steer > 0.5 && i.hand, 'steering and the handbrake together'); await t('touchEnd', []); await sleep(60);
      await t('touchStart', [[600, 150, 3]]); await sleep(60); is(await ev(`Input.read().nitro`) === true, 'a finger held in the right half is nitro'); await t('touchEnd', []); await sleep(40);
      i = await ev(`Object.assign({}, Input.read())`); is(i.steer === 0 && !i.hand && !i.nitro, 'all fingers up');
      await press('#hudMap'); is(await until(`UI.name === 'map'`), 'a tap on the small map opens the big one'); await ev(`Flow.drive(); 1`);
      await ev(`Stub.race('drag'); 1`); await sleep(120); is(await ev(`!document.getElementById('tUp').hidden && !document.getElementById('tDown').hidden`), 'a drag race shows the gear buttons'); const g = await ev(`Flow.player().gear`); await press('#tUp'); await sleep(200); is(await ev(`Flow.player().gear`) > g, 'the button changes the gear up'); await ev(`Flow.leaveRace(); 1`);
    }
    if (!isPhone) {
      const down = (k, code) => send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code }), up = (k, code) => send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code });
      await ev(`I18N.set('en'); Stub.quiet(); 1`); await down('w', 'KeyW'); await down('d', 'KeyD'); await sleep(600);
      const i = await ev(`Object.assign({}, Input.read())`); is(i.steer > 0.8 && i.gas === 1, 'W is gas, D steers to the right'); is(await ev(`Math.abs(Flow.player().speed) > 0.5`), 'and the car goes'); await up('w', 'KeyW'); await up('d', 'KeyD');
      await key('c', 'KeyC'); is(await until(`Flow.cam === 'far'`), 'C changes the camera');
      const c0 = await ev(`Save.data.credits`); await key('7', 'Digit7', 1); is(await ev(`Save.data.credits`) === c0 + 100000 && await ev(`Save.data.cheated`) === true, 'Alt+7 gives credits and marks the game');
      const h0 = await ev(`Flow.world.clock.hour`); await key('0', 'Digit0', 1); is(Math.abs((await ev(`Flow.world.clock.hour`) - h0 + 24) % 24 - 3) < 0.2, 'Alt+0: three hours later');
      await ev(`Stub.quiet(); Flow.drive(); Stub.quiet(); 1`); await key('Escape', 'Escape'); await until(`UI.name === 'pause'`); await key('ArrowDown', 'ArrowDown'); await sleep(60); is(await ev(`document.activeElement.nodeName`) === 'BUTTON', 'the arrows move the focus');
      await ev(`Flow.toTitle(); 1`); await sleep(60); await press('[data-act="fresh"]'); is(await ev(`UI.hasDialog`), 'New game asks first'); await look('1280×720 en question', true);
      await key('Enter', 'Enter'); await sleep(60); is(await ev(`!UI.hasDialog && UI.name === 'title' && Save.data.credits > 100000`), 'Enter is the safe answer');
      await key(' ', 'Space'); await H.drive('Space continues');
      await ev(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); 1`); is(await ev(`Flow.state`) === 'pause', 'a hidden page pauses the drive'); await ev(`delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); 1`);
      const kept = await ev(`(() => { const a = Save.clean({ v: 1, credits: 7 }), b = Save.clean({ v: 1, score: false, flair: { purse: 0.2, best: { x: 101, y: 'no' }, seen: { x: 1 }, got: { bus: 2 } } }), c = Save.clean({ flair: 5 }); return [a.score, a.flair === undefined, b.score, b.flair.purse, JSON.stringify(b.flair.best), b.flair.seen.x, b.flair.got.bus, c.flair === undefined].join(); })()`); is(kept === 'true,true,false,0.2,{"x":101},1,2,true', 'an old save opens, the dares and the city score are kept: ' + kept);
      for (const s of ['{', '[]', '{"cars":[{"car":"pip","parts":{"engine":99}},7],"now":5,"hour":"x","pos":{"x":1},"credits":-4,"story":3,"board":{"rows":5}}']) {
        const r = await ev(`(() => { localStorage.setItem('vesperDrive.v1', ${JSON.stringify(s)}); const d = Save.load(); return [d.cars.every((c) => c.car === 'pip' && c.parts.engine <= 3), d.now < d.cars.length, d.hour >= 0 && d.hour < 24, d.pos === null, d.credits >= 0, d.board === null].every(Boolean); })()`); is(r === true, 'a broken save is repaired: ' + s.slice(0, 20));
      }
    }
  }

  // ---------- the first evenings of a career ----------
  async function career(api) {
    const { ev, desktop, key, shot, send, click } = api, H = hands(api, false), { press, look, until } = H;
    await desktop(1280, 720); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); await H.open(); await ev(`I18N.set('en'); Save.data.difficulty = 'easy'; Save.write(); 1`);
    const win = async (what) => { let over = false; for (let i = 0; i < 60 && !over; i++) { over = await ev(`Stub.run(1, 700)`); if (typeof over === 'string') { is(false, what + ': ' + over); return; } } is(over, what + ' ends'); is(await until(`UI.name === 'result'`), what + ': the result opens'); };
    await press('[data-act="fresh"]'); await until(`UI.name === 'start'`); await ev(`UI.press('difficulty', 'easy'); 1`); await press('[data-act="take"]'); await H.drive('a new game');
    is(await ev(`Save.data.difficulty`) === 'easy', 'the difficulty of the first screen stays'); is(await ev(`/Wallgate/.test(document.getElementById('goalText').textContent)`), 'the first goal is the first race'); is(await until(`!!Flow.world.route && Flow.world.route.pts.length > 5`), 'the way to it is on the small map');
    // to the gate: the bot has better things to do, the car is put there
    await ev(`(() => { const p = Trips.gateOf('old'); Car.place(Flow.player(), { x: p.x, y: p.y, z: p.z, a: p.a }); })()`); is(await until(`!document.getElementById('actBtn').hidden`), 'the button of the place comes'); await sleep(500); await ev(`Stub.quiet()`);
    await key('Enter', 'Enter'); is(await until(`UI.name === 'card'`), 'it opens the race card'); await look('career first card', true);
    await press('[data-act="start"]'); await ev(`Stub.quiet()`); is(await until(`Flow.state === 'drive' && !!Flow.world.race`), 'the race is on the road'); const c0 = await ev(`Save.data.credits`), p0 = await ev(`Career.place(Save.data)`);
    is(await ev(`Career.range(Trips.now.def)[0] <= Career.rating(Career.car(Save.data)) + 15`), 'the first race suits the car: ' + await ev(`Trips.now.def.id`));
    await win('the first race'); let tries = 1; for (; tries < 4 && await ev(`UI.data.result.place`) !== 1; tries++) { await press('[data-act="again"]'); await win('the race again'); }
    is(await ev(`UI.data.result.place`) === 1, 'the bot wins the first race: place ' + await ev(`UI.data.result.place`)); log('the first race is won at try ' + tries); await look('career result', true);
    is(await ev(`Save.data.credits`) > c0, 'the prize is paid'); is(await ev(`Career.place(Save.data)`) <= p0, 'the place on the Board: ' + p0 + ' to ' + await ev(`Career.place(Save.data)`));
    const to = await ev(`Guide.next().go.to`); await press('[data-act="onward"]'); await ev(`Stub.quiet()`); is(await until(`Flow.state === 'garage'`) && to === 'garage', 'the main button of the result leads to the goal: ' + to + ', ' + await ev(`Flow.state`)); await look('career result to the garage', true); await ev(`Flow.drive(); Stub.quiet(); 1`); is(await until(`Flow.state === 'drive' && !Flow.world.race`), 'and the drive goes on');
    // a part
    await ev(`(() => { const p = Flow.world.city.places.find((x) => x.type === 'garage'); Car.place(Flow.player(), { x: p.x, y: p.y, z: p.z, a: p.a }); })()`); await until(`HUD.place && HUD.place.type === 'garage'`); await ev(`Stub.quiet()`); await key('Enter', 'Enter'); is(await until(`UI.name === 'garage'`), 'the garage opens'); await ev(`Stub.quiet(); Save.data.credits += 3000; UI.press('sel', 'engine'); 1`);
    const r0 = await ev(`Career.rating(Career.car(Save.data))`), l0 = await ev(`Career.car(Save.data).parts.engine`), m0 = await ev(`Save.data.credits`); await press('[data-act="level"][data-arg="1"]'); await look('career part tried'); await key('Enter', 'Enter'); is(await ev(`Save.data.credits`) === m0, 'Enter does not spend money'); await press('[data-act="buy"]');
    is(await ev(`Career.car(Save.data).parts.engine`) === l0 + 1 && await ev(`Save.data.credits`) < m0 && await ev(`Career.rating(Career.car(Save.data))`) > r0, 'the engine is bought, the car is stronger'); is(await ev(`Flow.player().build === Career.car(Save.data) || Flow.player().build.parts.engine === 1`), 'and it is in the car on the road'); is(await ev(`!!document.querySelector('.deal [data-act="buy"]') || Save.data.credits < Career.advice(Save.data).price`), 'after a part the next one that can be bought is shown, not a locked level'); await ev(`Stub.quiet()`); await shot('career-part');
    const d0 = await ev(`Flow.world.clock.day + (Flow.world.clock.hour >= 12 ? 1 : 0)`); await press('[data-act="tab"][data-arg="time"]'); await press('[data-act="wait"][data-arg="12"]'); { const r = await ev(`[Save.data.day, +Save.data.hour.toFixed(1), Trips.jobsNow().length].join()`); is(r === d0 + ',12,3', 'waiting for noon of day ' + d0 + ' brings three jobs: ' + r); } await ev(`Stub.quiet()`); await press('[data-act="close"]'); await H.drive('out of the garage');
    // the map and an own route
    await key('m', 'KeyM'); is(await until(`UI.name === 'map'`), 'M opens the map'); await ev(`Stub.quiet()`); await press('[data-act="draw"]');
    await ev(`(() => { const V = UI.def('map').view, c = Flow.world.city, D = c.nodes.filter((n) => n.kind === 'cross' && City.districtAt(c, n.x, n.z) === 'old' && n.roads.some((k) => ['street', 'avenue'].includes(c.roads[k].kind))), a = D[0], far = (l) => D.slice().sort((p, q) => Math.min(...l.map((n) => Math.hypot(q.x - n.x, q.z - n.z))) - Math.min(...l.map((n) => Math.hypot(p.x - n.x, p.z - n.z))))[0], l = [a]; l.push(far(l)); l.push(far(l)); window._gates = l; V.k = 0.3; V.x = l.reduce((s, n) => s + n.x / 3, 0); V.z = l.reduce((s, n) => s + n.z / 3, 0); UI.press('me'); V.x = l.reduce((s, n) => s + n.x / 3, 0); V.z = l.reduce((s, n) => s + n.z / 3, 0); UI.refresh(true); return 1; })()`);
    for (let i = 0; i < 3; i++) { const p = await ev(`(() => { const V = UI.def('map').view, r = document.getElementById('bigMap').getBoundingClientRect(), n = window._gates[${i}]; return [r.left + r.width / 2 + (n.x - V.x) * V.k, r.top + r.height / 2 + (n.z - V.z) * V.k]; })()`); if (!Array.isArray(p)) { is(false, 'the gates: ' + p); break; } await click(...p); await sleep(120); }
    is(await ev(`UI.def('map').draft && UI.def('map').draft.gates.length === 3 && !!UI.def('map').draft.line`), 'three gates make a route: ' + await ev(`JSON.stringify(UI.def('map').draft && [UI.def('map').draft.gates, UI.def('map').draft.error])`)); await sleep(250); await look('career own route', true); await press('[data-act="keepRoute"]'); is(await ev(`Save.data.routes.length`) === 1, 'the route is kept');
    await press('[data-act="ownRace"]'); is(await until(`UI.name === 'card'`), 'it has a race card'); await look('career own card', true); await press('[data-act="close"]'); is(await ev(`UI.name`) === 'map', 'back to the map'); await press('[data-act="board"]'); is(await until(`UI.name === 'board'`), 'the Board opens'); is(await ev(`document.querySelectorAll('.lines .line').length`) === 100, 'a hundred rows');
    // a duel with a neighbour
    const id = await ev(`Save.data.board.rows.find((r) => r.id !== YOU && !Board.isLeader(r.id) && Board.mayAsk(Save.data.board, r.id)).id`); await ev(`UI.press('row', '${id}'); 1`); await press('[data-act="duel"]'); await until(`UI.name === 'card'`); await look('career duel card'); await press('[data-act="start"]'); await ev(`Stub.quiet()`); is(await until(`!!Flow.world.race && Flow.world.race.kind === 'duel'`), 'a duel starts where the car is'); await win('the duel'); await look('career duel result', true); await press('[data-act="on"]'); await ev(`Stub.quiet()`); await H.drive('after the duel');
    // a job and a hidden thing
    const job = await ev(`(() => { const j = Trips.jobsNow().find((x) => x.kind !== 'test'); if (!j) return 'no job'; const c0 = Save.data.credits; Trips.take(j); const t = Trips.job.to; Car.place(Flow.player(), { x: t.x, y: t.y, z: t.z, a: t.a }); Trips.step(0.01); return Save.data.credits > c0 && !Trips.job; })()`); is(job === true || job === 'no job', 'a job is done and paid: ' + job);
    const hid = await ev(`(() => { const s = Save.data, f = Career.findsOpen(s).find((x) => Career.canFind(s, x.id, { tide: Flow.world.tide.open, dark: Flow.world.dark }).ok); if (!f) return 'none open'; return Trips.find(f.id) && !Career.findsOpen(s).some((x) => x.id === f.id); })()`); is(hid === true || hid === 'none open', 'a hidden thing is found: ' + hid); await ev(`Stub.quiet()`);
    // a leader and the Last Lap: the lines are there and both races start
    for (const t of ['leader', 'lap']) { const r = await ev(`(() => { const L = '${t}' === 'leader', def = L ? Trips.leaderDef('tomas-quill') : Trips.lapDef(); Trips.start({ type: '${t}', leader: 'tomas-quill', def, rule: Trips.rule(def), rivals: L ? Trips.leaderField('tomas-quill') : Trips.lapField() }); const n = Flow.world.race.cars.length; for (let i = 0; i < 1500; i++) World.step(Flow.world, {}, PHYS.dt); const s = Flow.world.race.state; Flow.leaveRace(); Stub.quiet(); return n + ' ' + s; })()`); is(r === (t === 'leader' ? '2 run' : '6 run'), t + ': cars and state ' + r); }
    // reload
    await ev(`Flow.keep(); 1`); const pic = `(() => { const d = Save.data; return JSON.stringify([d.credits, d.day, Math.floor(d.hour), d.cars, d.routes, d.career.runs, d.board.rows.map((r) => r.id), d.seen['gate-old'], d.difficulty]); })()`, was = await ev(pic); await H.open(true); is(await ev(pic) === was, 'after a reload the save is the same'); await press('[data-act="go"]'); await H.drive('Continue'); is(await ev(pic) === was, 'and Continue changes nothing');
  }

  const parts = [['career', (a) => career(a)], ['1280', (a) => tour(a, 1280, 720, false)], ['873', (a) => tour(a, 873, 393, true)], ['667', (a) => tour(a, 667, 375, true)]].filter(([k]) => !only || only === k);
  await Promise.all(parts.map(async ([k, run], i) => { const t = Date.now(); try { await run(i ? await first.tab() : first); } catch (e) { is(false, k + ' stopped: ' + (e && e.stack || e)); } log(k + ': ' + ((Date.now() - t) / 1000).toFixed(0) + ' s'); }));
  log('flow: ' + n + ' checks, ' + bad + ' failed');
  if (bad) throw new Error(bad + ' failed');
};
