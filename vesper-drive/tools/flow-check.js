'use strict';

// Vesper Drive — the way through the shell: title → drive → pause → settings → drive in EN, RU and SV at 1280 × 720 (mouse and keys),
// 873 × 393 and 740 × 360 (fingers), and in each state a look at the layout: texts cut off or outside the window, things that cover each
// other, tap targets under 40 px. Then the keys, two fingers at once, the race block, a talk, the cheats, a broken save, a hidden
// page. A steps file for tools/cdp.js; it opens tools/stub.html, where missing parts of the game are played by tools/stubs.js:
//
//   bash vesper-drive/tools/cpu4.sh node --experimental-websocket tools/cdp.js vesper-drive/tools/flow-check.js <out-dir> --port 9354 --wait 1800
//   SHOTS=all   a picture of every state in every language (else a few)
//
// The last line is "flow: N checks, 0 failed"; it ends with an error when one failed.

const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

// ---------- in the page: what is wrong with the layout now ----------
function layout(minTap) {
  const out = [], seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0.05; };
  const name = (e) => (e.id ? '#' + e.id : e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : e.nodeName) + ' "' + (e.textContent || '').trim().slice(0, 28) + '"';
  const layer = UI.hasDialog ? '#dialog' : UI.name ? '#screen' : '#hud', root = document.querySelector(layer), W = innerWidth, H = innerHeight;
  const inScroll = (e) => !!e.closest('.scroll, .pausePanel');
  for (const e of root.querySelectorAll('*')) {
    if (e.closest('svg, g-ico') || !seen(e)) continue;
    const text = [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (!text) continue;
    const range = document.createRange(); range.selectNodeContents(e);
    const r = range.getBoundingClientRect(), box = e.closest('button, .chip, .panel, .box, #hudRace, #radio') || null, b = (box || document.documentElement).getBoundingClientRect();
    if (r.left < -1 || r.right > W + 1 || (!inScroll(e) && (r.top < -1 || r.bottom > H + 1))) out.push('outside the window: ' + name(e));
    else if (box) { if (r.left < b.left - 2 || r.right > b.right + 2 || (box.nodeName === 'BUTTON' && r.height > b.height + 1)) out.push('cut by its box: ' + name(e)); }
    if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible') out.push('cut: ' + name(e));
  }
  const panel = root.querySelector('.panel, .box');
  if (panel) { const r = panel.getBoundingClientRect(); if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) out.push('the panel does not fit'); }
  const things = [...root.querySelectorAll(layer === '#hud' ? '#hudMap, #hudSpeed, .chip, #hudGoal, #hudRace, #camBtn, #pauseBtn, #radio, #actBtn, .tb, #hudBig, #hudMsg, #hudDistrict' : 'button, h1, h2, h3, p, .set .name, .setPanel .ctl')].filter(seen);
  const visible = (e) => { const s = e.closest('.scroll'); if (!s) return true; const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(); return r.top >= q.top - 1 && r.bottom <= q.bottom + 1; };
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const a = things[i], b = things[j];
    if (a.contains(b) || b.contains(a) || !visible(a) || !visible(b)) continue;
    const box = (e) => { if (e.nodeName !== 'P' && !/^H\d$/.test(e.nodeName)) return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
    const p = box(a), q = box(b), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (x > 3 && y > 3) out.push('overlap ' + Math.round(x) + '×' + Math.round(y) + ': ' + name(a) + ' and ' + name(b));
  }
  if (minTap) for (const b of root.querySelectorAll('button, .tb')) { if (!seen(b)) continue; const r = b.getBoundingClientRect(); if (r.width < minTap || r.height < minTap) out.push('small ' + Math.round(r.width) + '×' + Math.round(r.height) + ': ' + name(b)); }
  return out;
}

module.exports = async ({ page, phone, desktop, ev, shot, key, tap, click, send, sleep, log }) => {
  let n = 0, bad = 0;
  const is = (ok, text) => { n++; if (!ok) { bad++; log('FAIL ' + text); } };
  const url = 'file:///' + path.join(root, 'tools', 'stub.html').replace(/\\/g, '/'), all = process.env.SHOTS === 'all';
  const scripts = (f) => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !s.includes('stubs.js')).join('\n');
  is(scripts('index.html') === scripts('tools/stub.html'), 'index.html and tools/stub.html load the same scripts');

  const open = async () => { await page(url, 300); for (let i = 0; i < 80 && await ev(`typeof UI === 'object' && UI.name`) !== 'title'; i++) await sleep(100); };
  const until = async (js) => { for (let i = 0; i < 60; i++) { if (await ev(js) === true) return true; await sleep(50); } return false; };
  const at = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  let touch = false;
  const press = async (sel) => { const p = await at(sel); if (!p) { is(false, 'no ' + sel); return; } await (touch ? tap : click)(...p); await sleep(40); };
  const look = async (where, pic) => { await sleep(60); const l = await ev(`(${layout})(${touch ? 40 : 0})`); is(Array.isArray(l) && !l.length, where + ': ' + (Array.isArray(l) ? l.join('; ') : l)); if (pic || all) await shot(where.replace(/[ ×]+/g, '-')); };
  const state = () => ev(`Flow.state`);

  for (const [w, h, isPhone] of [[1280, 720, false], [873, 393, true], [740, 360, true]]) {
    touch = isPhone;
    await (isPhone ? phone : desktop)(w, h);
    if (!isPhone) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
    await open();
    await ev(`localStorage.removeItem('vesperDrive.v1'); Save.load(); Save.data.sound = 'off'; Save.write(); 1`);
    for (const lang of ['en', 'ru', 'sv']) {
      const on = w + '×' + h + ' ' + lang + ' ';
      await ev(`if (Flow.state !== 'title') Flow.toTitle(); 1`);
      await press('.langPick [data-lang="' + lang + '"]');
      is(await ev(`I18N.lang`) === lang, on + 'the switcher');
      await look(on + 'title', lang !== 'sv' || !isPhone);
      await press(lang === 'en' ? '[data-act="fresh"]' : '[data-act="go"]');
      is(await until(`Flow.state === 'drive' && document.getElementById('curtain').hidden`), on + 'the start button starts the drive');
      await sleep(260);
      await look(on + 'drive', lang === 'en');
      await ev(`HUD.atPlace({ id: 'r1', type: 'race' }); Events.emit('radio', { who: 'pelle', text: 'The city wakes up …' }); HUD.message(tr('You found something!'), 'good'); 1`); await sleep(400);
      await look(on + 'place and radio', lang === 'ru');
      await ev(`HUD.atPlace(null); Dialog.clear(); Stub.race('circuit'); Flow.world.race.left = 1.4; 1`); await sleep(850);
      await look(on + 'race', lang === 'en');
      await ev(`Flow.world.race.kind = 'drift'; Flow.world.race.cars.find((c) => c.car === Flow.player()).score = 12480; 1`); await sleep(900);
      await look(on + 'drift race');
      await ev(`Flow.world.race = null; 1`);
      if (isPhone) await press('#pauseBtn'); else await key('Escape', 'Escape');
      is(await until(`UI.name === 'pause'`), on + 'the pause opens');
      const x0 = await ev(`Flow.player().x + Flow.player().z`); await sleep(100);
      is(await ev(`Flow.player().x + Flow.player().z`) === x0, on + 'the car stands in the pause');
      await look(on + 'pause', lang === 'ru');
      await press('#screen [data-act="settings"]');
      is(await ev(`UI.name`) === 'settings', on + 'the settings open');
      await look(on + 'settings', lang === 'ru');
      await ev(`{ const s = document.querySelector('.scroll'); s.scrollTop = 9999; } 1`);
      await look(on + 'settings, the end');
      if (isPhone) await press('#screen [data-act="close"]'); else await key('Escape', 'Escape');
      is(await ev(`UI.name`) === 'pause', on + 'back to the pause');
      if (isPhone) await press('#screen [data-act="go"]'); else await key(' ', 'Space');
      is(await until(`Flow.state === 'drive' && !UI.name`), on + 'and the drive goes on');
      await ev(`Dialog.talk([{ who: 'mira', text: 'One city. A hundred drivers. One night a year.' }, { who: 'noor', text: 'Continue', mood: 'glad' }]); 1`);
      await look(on + 'talk', lang === 'en');
      await ev(`UI.closeDialog(); 1`);
    }
    if (isPhone && w === 873) {
      // the stick and a button at the same time; the gas is automatic
      const t = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }), hand = await at('#tHand');
      await t('touchStart', [[200, 250, 1]]); await t('touchMove', [[250, 252, 1]]); await sleep(60);
      let i = await ev(`Object.assign({}, Input.read())`);
      is(i.steer > 0.5 && i.gas === 1 && !i.hand, 'the thumb steers to the right, the gas is automatic: ' + JSON.stringify(i));
      await t('touchStart', [[250, 252, 1], [...hand, 2]]); await sleep(60); await shot('fingers');
      i = await ev(`Object.assign({}, Input.read())`);
      is(i.steer > 0.5 && i.hand, 'steering and the handbrake together');
      await t('touchEnd', []); await sleep(60);
      await t('touchStart', [[600, 150, 3]]); await sleep(60);
      is(await ev(`Input.read().nitro`) === true, 'a finger held in the right half is nitro'); await t('touchEnd', []); await sleep(40);
      i = await ev(`Object.assign({}, Input.read())`); is(i.steer === 0 && !i.hand && !i.nitro, 'all fingers up');
    }
    if (!isPhone) {
      const down = (k, code) => send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code }), up = (k, code) => send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code });
      await ev(`I18N.set('en'); 1`);
      const v0 = await ev(`Flow.player().speed`);
      await down('w', 'KeyW'); await down('d', 'KeyD'); await sleep(500);
      is(await ev(`Flow.player().speed`) > v0 + 1, 'W is gas'); const i = await ev(`Object.assign({}, Input.read())`); is(i.steer > 0.8, 'D steers to the right');
      await up('w', 'KeyW'); await up('d', 'KeyD');
      await key('c', 'KeyC'); is(await until(`Flow.cam === 'far'`), 'C changes the camera');
      const c0 = await ev(`Save.data.credits`); await key('7', 'Digit7', 1); is(await ev(`Save.data.credits`) === c0 + 100000 && await ev(`Save.data.cheated`) === true, 'Alt+7 gives credits and marks the game'); await shot('cheat');
      const h0 = await ev(`Flow.world.clock.hour`); await key('0', 'Digit0', 1); is(Math.abs((await ev(`Flow.world.clock.hour`) - h0 + 24) % 24 - 3) < 0.2, 'Alt+0: three hours later');
      // the keys in the menus: a new game costs the old one, so Enter does not press it
      await key('Escape', 'Escape'); await until(`UI.name === 'pause'`); await key('ArrowDown', 'ArrowDown'); await key('ArrowDown', 'ArrowDown'); await sleep(60); await shot('focus');
      is(await ev(`document.activeElement.dataset.act`) === 'settings', 'the arrows move the focus: ' + await ev(`document.activeElement.dataset.act`)); await key('Enter', 'Enter'); await sleep(60); is(await ev(`UI.name`) === 'settings', 'Enter presses it');
      await key('Escape', 'Escape'); await ev(`Flow.toTitle(); 1`); await sleep(60); await press('[data-act="fresh"]'); is(await ev(`UI.hasDialog`), 'New game asks first'); await look('1280×720 en question', true);
      await key('Enter', 'Enter'); await sleep(60); is(await ev(`!UI.hasDialog && UI.name === 'title' && Save.data.credits > 100000`), 'Enter is the safe answer');
      await key(' ', 'Space'); is(await until(`Flow.state === 'drive'`), 'Space continues');
      await ev(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); 1`); is(await state() === 'pause', 'a hidden page pauses the drive');
      await ev(`delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); 1`);
      for (const s of ['{', '[]', '{"cars":[{"car":"pip","parts":{"engine":99}},7],"now":5,"hour":"x","pos":{"x":1},"credits":-4,"story":3,"board":{"rows":5}}']) {
        const r = await ev(`(() => { localStorage.setItem('vesperDrive.v1', ${JSON.stringify(s)}); const d = Save.load(); return [d.cars.every((c) => c.car === 'pip' && c.parts.engine <= 3), d.now < d.cars.length, d.hour >= 0 && d.hour < 24, d.pos === null, d.credits >= 0, d.board === null].every(Boolean); })()`);
        is(r === true, 'a broken save is repaired: ' + s.slice(0, 20));
      }
    }
  }
  log('flow: ' + n + ' checks, ' + bad + ' failed');
  if (bad) throw new Error(bad + ' failed');
};
