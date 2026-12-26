'use strict';

// City Builder — screenshots of the game at its stages, and an audit of every picture. The menu, a new city with its first
// steps, a street nobody wants to live in, then a village, a town, a city and a metropolis played by the bot (tools/bot.js,
// the `careful` profile, medium, seed 3) and put into the page as a saved game, so the pictures show a real game, not a cheat:
// on a desktop (English), phones in landscape (844 × 390 and 740 × 360, Russian and Swedish) and in portrait (390 × 844),
// with the cards of a house and of buildings to upgrade and the budget and People cards open.
// A steps file for tools/cdp.js — run it from the repo's root and read every PNG:
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/stage-shots.js <out-dir> --port 9341 --limit 240
//   SETS=desktop,phone,small,portrait …    (only some of the groups)
//   SHOTS=fails …    every screen is checked, but only one that breaks a rule is saved as a picture: a picture takes Chrome
//                    over a second here, its check 70 ms. For a merge; all of them (over two minutes) when you change a screen
//
// The page saves its city when it is left or hidden, so the steps set `state = 'menu'; preview = true` before every reload.
// Per picture it prints: the smallest tap target (px, as a finger finds it: the points round its middle that press it), the
// texts that are cut, the parts that are off the screen and the panels that cover each other; "FAIL" for a target under
// 40 px and for any of the others, and the number of fails at the end. It also checks the budget card's sum against the month
// the game works out (sim/city.js).

const { saveAt } = require('./bot');

const STAGES = [['village', 7], ['town', 24], ['city', 66], ['metropolis', 155], ['late', 175]];
const SETS = (process.env.SETS || 'desktop,phone,small,portrait').split(',');
const MIN_TARGET = 40;
const ONLY_FAILS = process.env.SHOTS === 'fails';

const AUDIT = `(() => {
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; };
  const label = (e) => (e.id || e.dataset.tool || e.dataset.act || e.dataset.speed || e.textContent || e.className).toString().trim().slice(0, 24);
  // the part of e that is not scrolled out of its card, panel or bar
  const whole = (e) => { const r = e.getBoundingClientRect(); let b = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX + getComputedStyle(p).overflowY)) { const q = p.getBoundingClientRect(); b = { left: Math.max(b.left, q.left), top: Math.max(b.top, q.top), right: Math.min(b.right, q.right), bottom: Math.min(b.bottom, q.bottom) }; }
    return r.left >= b.left - 1 && r.top >= b.top - 1 && r.right <= b.right + 1 && r.bottom <= b.bottom + 1; };
  let min = 999, who = '';
  for (const b of document.querySelectorAll('button, input[type=range]')) {
    if (!shown(b) || !whole(b) || getComputedStyle(b).pointerEvents === 'none') continue;
    // a tool under the arrow of a bar that scrolls is one scrolled out
    if (b.classList.contains('tool') && [...document.querySelectorAll('.moreTools:not([hidden])')].some((m) => { const p = m.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.left < q.right && q.left < p.right; })) continue;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = (px, py) => { const e = document.elementFromPoint(px, py); return !!e && (e === b || b.contains(e)); };
    if (!hit(x, y)) { if (!document.elementFromPoint(x, y)?.closest('#overlay')) { min = 0; who = label(b) + ' is covered'; } continue; }
    const reach = (dx, dy) => { let n = 0; while (n < 30 && hit(x + dx * (n + 0.5), y + dy * (n + 0.5))) n += 0.5; return n; };
    const m = Math.min(reach(1, 0) + reach(-1, 0), reach(0, 1) + reach(0, -1));
    if (m < min) { min = m; who = label(b); }
  }
  const cut = [];
  for (const e of document.querySelectorAll('button, .row, .row span, li span, td, h2, p, .chip, .alert, .alert span, #banner, #tip, .tool .name, .tool .price')) if (shown(e) && getComputedStyle(e).display !== 'inline' && (e.scrollWidth > e.clientWidth + 1 || (e.tagName === 'BUTTON' && e.scrollHeight > e.clientHeight + 6))) cut.push((e.textContent || '').trim().slice(0, 30));
  const boxes = ['hud', 'alerts', 'toolbar', 'info', 'budget', 'people', 'steps', 'confirmBar'].map((id) => document.getElementById(id)).filter((e) => e && shown(e) && e.childElementCount);
  const rect = (e) => e.getBoundingClientRect(), off = [], over = [];
  for (const e of boxes) { const r = rect(e); if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) off.push(e.id); }
  for (const a of boxes) for (const b of boxes) { if (a.id >= b.id) continue; const p = rect(a), q = rect(b); if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) over.push(a.id + ' / ' + b.id); }
  const card = document.querySelector('.card:not([hidden])');
  return { min: Math.round(min), who, cut: cut.slice(0, 6), off, over, scroll: card ? Math.max(0, card.scrollHeight - card.clientHeight) : 0 };
})()`;

module.exports = async ({ page, phone, desktop, ev, shot, tap, sleep, log }) => {
  const saves = {};
  for (const [name, months] of STAGES) saves[name] = saveAt('careful', 'medium', 3, months).save;
  let fails = 0;
  const fail = (text) => { fails++; log('FAIL ' + text); };

  const take = async (name, { fits = false } = {}) => {
    if (!ONLY_FAILS) await shot(name);
    const r = await ev(AUDIT);
    if (typeof r === 'string') { fail(name + ': ' + r); if (ONLY_FAILS) await shot(name); return; }
    const bad = [];
    if (r.min < MIN_TARGET) bad.push('a target of ' + r.min + ' px (' + r.who + ')');
    if (r.cut.length) bad.push('cut: ' + r.cut.join(' | '));
    if (r.off.length) bad.push('off screen: ' + r.off.join(', '));
    if (r.over.length) bad.push('covers: ' + r.over.join(', '));
    if (fits && r.scroll > 0) bad.push('the card is ' + r.scroll + ' px too long');
    const text = name + ': smallest target ' + (r.min > 60 ? '60+' : r.min) + ' px (' + r.who + ')' + (r.scroll ? '; the card scrolls ' + r.scroll + ' px' : '');
    if (bad.length) { fail(text + ' — ' + bad.join('; ')); if (ONLY_FAILS) await shot(name); } else log(text + ', nothing cut');
  };
  // the page opened again and ready: its scripts have run and it has drawn (no fixed wait)
  const load = async () => {
    await page('city-builder', 50);
    for (let k = 0; k < 100; k++) {
      if (await ev(`document.readyState === 'complete' && typeof uiT !== 'undefined' && Screens.current === 'menu'`) === true) break;
      await sleep(50);
    }
    await ev(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))`);
  };
  const menu = async (lang) => {
    await ev(`state = 'menu'; preview = true; localStorage.removeItem('cityBuilder.save.v1'); localStorage.setItem('cityBuilder.lang', '${lang}')`);
    await load();
    await ev(`I18N.set('${lang}')`);
  };
  const start = async (lang) => {
    await menu(lang);
    await ev(`document.getElementById('newBtn').click(); run.speed = 0`);
    await sleep(500);
  };
  const open = async (stage, lang) => {
    await ev(`state = 'menu'; preview = true; localStorage.setItem('cityBuilder.save.v1', ${JSON.stringify(saves[stage])}); localStorage.setItem('cityBuilder.lang', '${lang}')`);
    await load();
    await ev(`I18N.set('${lang}'); document.getElementById('continueBtn').click(); run.speed = 0`);
    await sleep(500);
  };
  const house = `city.buildings.filter((b) => b.type === 'house').sort((a, b) => b.level - a.level)[0]`;
  const card = async (what) => { await ev(`Budget.close(); People.close(); Info.open(${what})`); await sleep(300); };
  const people = async () => { await ev(`Info.close(); Budget.close(); People.open()`); await sleep(300); };
  const budget = async () => { await ev(`Info.close(); People.close(); Budget.open()`); await sleep(300); };
  // the first building of a kind not upgraded yet; with money enough and every title, so its table and button show
  const toUpgrade = (type) => `(city.cheatUnlockAll = true, city.buildings.find((b) => b.type === '${type}' && !b.up) || ${house})`;
  // a street as a beginner builds it: six houses with three factories across the road; nobody comes
  const deadStreet = async () => {
    await ev(`(() => { const y = city.highwayY, x = HIGHWAY_LEN; applyLine('road', lineTiles(x, y, x + 7, y));
      for (let k = 0; k < 6; k++) placeBuilding('house', x + k, y - 1);
      for (const k of [0, 2, 4]) placeBuilding('factory', x + k, y + 1); refreshStats(); })()`);
    await sleep(500);
  };

  if (SETS.includes('desktop')) {
    await desktop(1366, 800);
    await load();
    await menu('en');
    await take('d-menu');
    await ev(`document.getElementById('newBtn').click(); run.speed = 0`);
    await sleep(600);
    await take('d-start');
    await deadStreet();
    await card(`city.buildings.find((b) => b.type === 'house')`);
    await take('d-nobody');
    await ev(`Info.close(); Toolbar.pick('factory'); (() => { const [x, y] = Renderer.mapToScreen(HIGHWAY_LEN + 4, city.highwayY - 3); Input.handlers.hover(x, y); })()`);
    await sleep(400);
    await take('d-smoke');
    for (const [stage] of STAGES) {
      await open(stage, 'en');
      await take('d-' + stage);
      if (stage === 'town' || stage === 'late') {
        await card(house);
        await take('d-' + stage + '-house');
        await card(toUpgrade('park'));
        await take('d-' + stage + '-park');
        await budget();
        await take('d-' + stage + '-budget');
        await people();
        await take('d-' + stage + '-people');
        await budget();
        // the sum of the budget card is the one the month ended with
        const sum = await ev(`(() => { const real = monthDisasters; monthDisasters = () => {}; monthStep(); monthDisasters = real; Budget.refresh(); return [document.querySelector('#budget .taxEffect .row b').textContent, (city.stats.income > city.stats.expense ? '+' : '') + money(city.stats.income - city.stats.expense)]; })()`);
        if (sum[0] !== sum[1]) fail('the budget card says ' + sum[0] + ' a month, the month was ' + sum[1]); else log('budget: ' + sum[0] + ' a month, as the month came out');
      }
      if (stage === 'metropolis' || stage === 'late') {
        await ev(`Budget.close(); Renderer.centerOn(22, city.highwayY, 0.42)`);
        await sleep(400);
        await take('d-' + stage + '-far');
      }
    }
  }

  // a phone in landscape: name prefix, size, the languages of the start and of the stages
  const landscape = async (p, w, h, lang, stages) => {
    await phone(w, h);
    await menu(lang);
    await take(p + '-menu');
    await ev(`document.getElementById('newBtn').click(); run.speed = 0`);
    await sleep(600);
    await take(p + '-start');
    await ev(`GameEvents.emit('debt', {}); city.money = -50; city.debtMonths = 1`);
    await sleep(400);
    await take(p + '-start-debt');
    await ev(`city.money = 5000; city.debtMonths = 0`);
    await deadStreet();
    await take(p + '-nobody-map');
    await card(`city.buildings.find((b) => b.type === 'house')`);
    await take(p + '-nobody', { fits: true });
    for (const stage of stages) {
      await open(stage, lang);
      await take(p + '-' + stage);
      await card(house);
      await take(p + '-' + stage + '-house', { fits: true });
      for (const type of ['fireStation', 'factory', 'park']) { await card(toUpgrade(type)); await take(p + '-' + stage + '-' + type); }
      await budget();
      await take(p + '-' + stage + '-budget');
      await people();
      await take(p + '-' + stage + '-people');
    }
    // twice as many tools: the bar scrolls and says there is more on either side
    await ev(`Budget.close(); People.close(); (() => { const bar = document.getElementById('toolbar'); for (const t of [...bar.children]) bar.appendChild(t.cloneNode(true)); bar.scrollLeft = 200; })()`);
    await sleep(300);
    await take(p + '-many-tools');
    if (await ev(`document.querySelectorAll('.moreTools:not([hidden])').length`) !== 2) fail(p + '-many-tools: no sign that there are more tools');
    // every alert at once beside an open card
    await ev(`Budget.close(); city.money = -9000; city.debtMonths = 1; city.buildings.slice(3, 9).forEach((b) => { b.damaged = b.type !== 'embankment'; }); startFire(${house}); startFlood(); run.happyDirty = true`);
    await card(house);
    await sleep(3500);
    await take(p + '-alerts');
  };
  if (SETS.includes('phone')) await landscape('p', 844, 390, 'ru', ['town', 'late']);
  if (SETS.includes('small')) await landscape('s', 740, 360, 'sv', ['town']);

  if (SETS.includes('portrait')) {
    await phone(390, 844);
    for (const [p, lang] of [['v', 'sv'], ['r', 'ru']]) {
      await start(lang);
      await take(p + '-start');
      await ev(`GameEvents.emit('debt', {}); city.money = -50; city.debtMonths = 1`);
      await sleep(400);
      await take(p + '-start-debt');
      await open('city', lang);
      await take(p + '-city');
      await ev(`document.getElementById('toolbar').scrollLeft = 1e4`);
      await take(p + '-city-tools');
      await card(house);
      await take(p + '-city-house', { fits: true });
      await card(toUpgrade('fireStation'));
      await take(p + '-city-card', { fits: true });
      await budget();
      await take(p + '-city-budget');
      await people();
      await take(p + '-city-people');
    }
  }
  log(fails ? 'FAIL: ' + fails + ' pictures break the rules' : 'ok: every target is ' + MIN_TARGET + ' px or more, nothing cut, nothing covered');
};
