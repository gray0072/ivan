'use strict';

// City Builder — screenshots of the game at its stages, and an audit of every picture. The menu, a new city with its first
// steps, a street nobody wants to live in, then a village, a town, a city and a metropolis played by the bot (tools/bot.js,
// the `careful` profile, medium, seed 3) and put into the page as a saved game, so the pictures show a real game, not a cheat:
// on a desktop (English), phones in landscape (844 × 390 and 740 × 360, Russian and Swedish) and in portrait (390 × 844),
// with the cards of a house and of buildings to upgrade and the budget and People cards open. The group `troubles` makes
// every trouble of spec/plan-2.md § 7.2 in a city and opens its way-out card, and the cards of a building that is closed,
// burnt, flooded, smoking, new or crowded, a house and the People card that name the crowd, in EN, RU and SV at 740 × 360 and 390 × 844.
// A steps file for tools/cdp.js — run it from the repo's root and read every PNG:
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/stage-shots.js <out-dir> --port 9341 --limit 240
//   SETS=desktop,phone,small,portrait,troubles,ways …    (only some of the groups)
//   ways: the way-out card by hand, with a mouse and with a finger: it opens by itself once and over nothing, a key spends
//   nothing, a tap does what the button says; a building is moved, undone, closed; Show it leads to the crowded service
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
const SETS = (process.env.SETS || 'desktop,phone,small,portrait,troubles,ways').split(',');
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
  const boxes = ['hud', 'alerts', 'toolbar', 'info', 'budget', 'people', 'wayout', 'steps', 'confirmBar'].map((id) => document.getElementById(id)).filter((e) => e && shown(e) && e.childElementCount);
  const rect = (e) => e.getBoundingClientRect(), off = [], over = [];
  for (const e of boxes) { const r = rect(e); if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) off.push(e.id); }
  for (const a of boxes) for (const b of boxes) { if (a.id >= b.id) continue; const p = rect(a), q = rect(b); if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) over.push(a.id + ' / ' + b.id); }
  const card = document.querySelector('.card:not([hidden])');
  return { min: Math.round(min), who, cut: cut.slice(0, 6), off, over, scroll: card ? Math.max(0, card.scrollHeight - card.clientHeight) : 0 };
})()`;

module.exports = async ({ page, phone, desktop, ev, shot, tap, click, key, sleep, log, send }) => {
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
  const card = async (what) => { await ev(`closeCards(); Info.open(${what})`); await sleep(300); };
  const people = async () => { await ev(`closeCards(); People.open()`); await sleep(300); };
  const budget = async () => { await ev(`closeCards(); Budget.open()`); await sleep(300); };
  // the first building of a kind not upgraded yet; with money enough and every title, so its table and button show
  const toUpgrade = (type) => `(city.cheatUnlockAll = true, city.buildings.find((b) => b.type === '${type}' && !b.up) || ${house})`;
  // a street as a beginner builds it: six houses with three factories across the road; nobody comes
  const deadStreet = async () => {
    await ev(`(() => { const y = city.highwayY, x = HIGHWAY_LEN; applyLine('road', lineTiles(x, y, x + 7, y));
      for (let k = 0; k < 6; k++) placeBuilding('house', x + k, y - 1);
      for (const k of [0, 2, 4]) placeBuilding('factory', x + k, y + 1); refreshStats(); })()`);
    await sleep(500);
  };

  // ----- the troubles: what is done to a city, and the kind whose card opens (or the building whose card does) -----
  const PUT = `const put = (type) => { const d = BUILDINGS[type]; updateLinks(); for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (placeCheck(type, x, y).ok && (type === 'airport' || roadsAround({ type, x, y }).some((i) => run.linked[i]))) return placeBuilding(type, x, y); };
    const near = (list) => { const c = city.buildings.filter((b) => b.type === 'house').sort((a, b) => b.residents - a.residents)[0]; return list.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)); };
    const houses = () => near(city.buildings.filter((b) => b.type === 'house'));
    city.cheatUnlockAll = true; closeCards(); city.flood = null; city.told = Object.fromEntries(['debt', 'loss', 'burned', 'damaged', 'leaving', 'empty', 'helped'].map((k) => [k, { at: 1e6, on: true }]));
    for (const b of city.buildings.slice()) { b.fire = 0; b.damaged = false; if (b.ruin) removeBuilding(b); } refreshStats();`;
  // one park and one shop for a whole city, and work for everybody: the crowd is the strongest cause
  const CROWDED = `city.money = 1e6; for (const t of ['park', 'shop', 'school']) near(city.buildings.filter((q) => q.type === t)).slice(1).forEach(removeBuilding); near(city.buildings.filter((q) => q.type === 'factory')).slice(0, 6).forEach(removeBuilding); updateLinks(); for (let k = 0; k < 40; k++) { refreshStats(); if (city.stats.jobs >= city.stats.workforce) break; const c = [[0, 0], [MAP_SIZE - 2, 0], [0, MAP_SIZE - 2], [MAP_SIZE - 2, MAP_SIZE - 2]]; const f = city.buildings.find((q) => q.type === 'factory' && q.up === 0); if (f) f.up = 1; else if (!put('factory')) break; run.happyDirty = true; } for (const q of city.buildings) q.builtAt = 0; run.happyDirty = true; refreshStats();`;
  const kindOf = (name) => (name === 'crowd' ? 'leaving' : name.replace('Poor', ''));
  const TROUBLES = {
    loss: `city.money = 1e6; put('stadium'); put('school'); put('airport'); while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 90) if (!put('fireStation')) break; for (const b of city.buildings) b.builtAt = 0; city.money = 740;`,
    debt: `city.money = 1e6; put('airport'); refreshStats(); put('stadium'); while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 90) if (!put('fireStation')) break; for (const b of city.buildings) b.builtAt = 0; city.money = -640; city.debtMonths = 1;`,
    burned: `houses().slice(0, 9).forEach(burnDown); burnDown(city.buildings.find((b) => b.type === 'shop')); city.money = 4000;`,
    burnedPoor: `houses().slice(0, 9).forEach(burnDown); city.money = 180;`,
    damaged: `near(city.buildings.slice()).slice(0, 22).forEach((b) => { b.damaged = b.wet = true; }); city.money = 900;`,
    leaving: `city.tax = 13; run.happyDirty = true; refreshStats(); const n = city.stats.population; city.pops = [n + 160, n + 100, n + 60, n]; city.money = 3000;`,
    crowd: `${CROWDED} const n = city.stats.population; city.pops = [n + 160, n + 100, n + 60, n]; city.money = 3000;`,
    empty: `city.money = 1e6; for (let k = 0; k < 14; k++) put('house'); city.buildings.filter((b) => b.type === 'park' || b.type === 'shop').slice(3).forEach(removeBuilding); city.tax = 11; city.emptyMonths = 7; city.money = 2600;`,
    helped: `city.money = 1e6; put('airport'); put('stadium'); while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 90) if (!put('fireStation')) break; refreshStats(); city.money = -2400; regionHelps();`
  };
  // the cards of single buildings: [what is done, the building]
  const CARDS = {
    closed: [`const b = city.buildings.find((q) => q.type === 'fireStation'); closeBuilding(b);`, 'b'],
    ruin: [`const b = houses().find((q) => q.level > 1); burnDown(b);`, 'b'],
    wetHouse: [`const b = houses()[0]; b.damaged = b.wet = true; monthDisasters = () => {}; monthStep();`, 'b'],
    grownBack: [`const b = houses().find((q) => q.level === 3 || q.level === 2); b.residents = HOUSE_CAPACITY[b.level]; burnDown(b); rebuild([b]); monthDisasters = () => {}; monthStep(); refreshStats();`, 'b'],
    smoke: [`const h = houses()[0]; let b = null; near(city.buildings.filter((q) => q.type === 'house')).slice(6, 30).forEach(removeBuilding); updateLinks(); for (let r = 1; !b && r < 9; r++) for (let y = h.y - r; y <= h.y + r && !b; y++) for (let x = h.x - r; x <= h.x + r && !b; x++) if (placeCheck('factory', x, y).ok && roadsAround({ type: 'factory', x, y }).some((i) => run.linked[i])) b = placeBuilding('factory', x, y); b.builtAt = 0;`, 'b'],
    fresh: [`const b = put('school');`, 'b'],
    crowdPark: [`${CROWDED} const b = city.buildings.find((q) => q.type === 'park'); b.up = 0; run.happyDirty = true; city.money = 6000;`, 'b'],
    crowdPoor: [`${CROWDED} const b = city.buildings.find((q) => q.type === 'shop'); b.up = 0; run.happyDirty = true; city.money = 90;`, 'b'],
    crowdTop: [`${CROWDED} const b = city.buildings.find((q) => q.type === 'school'); b.up = 1; run.happyDirty = true; city.money = 9000;`, 'b'],
    crowdHouse: [`${CROWDED} city.buildings.find((q) => q.type === 'park').up = 0; run.happyDirty = true; refreshStats(); const b = houses().filter((q) => houseHappiness(q).parts.some((r) => r.crowded)).sort((p, q) => q.level - p.level || q.residents - p.residents)[0]; b.happy = houseHappiness(b).value; city.money = 6000;`, 'b'],
    crowdPeople: [`${CROWDED} const b = houses()[0]; city.money = 6000;`, 'b); closeCards(); People.open('],
    third: [`const b = put('park'); b.up = 2; b.builtAt = 0; run.happyDirty = true;`, 'b'],
    lonelyPark: [`let b = null; for (let y = 1; y < MAP_SIZE && !b; y++) for (let x = MAP_SIZE - 2; x > 0 && !b; x--) if (placeCheck('park', x, y).ok) b = placeBuilding('park', x, y); b.builtAt = 0;`, 'b']
  };
  const troublesAt = async (p, w, h, lang, only) => {
    await phone(w, h);
    await menu(lang);
    for (const name in TROUBLES) {
      if (only && !only.includes(name)) continue;
      await open('city', lang);
      const kind = await ev(`(() => { ${PUT} ${TROUBLES[name]} refreshStats(); const k = '${kindOf(name)}'; const t = troubles().map((x) => x.kind); return t.includes(k) ? k : 'none of ' + t.join(); })()`);
      if (kind !== kindOf(name)) { fail(p + '-' + name + ': the trouble did not come up (' + kind + ')'); continue; }
      await ev(`Hud.update()`);
      if (name === 'loss') { await sleep(300); await take(p + '-' + name + '-chip'); }
      await ev(`Hud.onTrouble('${kind}')`);
      await sleep(400);
      await take(p + '-' + name, { fits: true });
    }
    for (const name in CARDS) {
      if (only && !only.includes(name)) continue;
      await open('city', lang);
      const r = await ev(`(() => { city.money = 6000; ${PUT} ${CARDS[name][0]} refreshStats(); Info.open(${CARDS[name][1]}); Hud.update(); return b.type; })()`);
      if (typeof r !== 'string' || /Error/.test(r)) fail(p + '-' + name + ': ' + r);
      await sleep(400);
      await take(p + '-' + name, { fits: name !== 'crowdPeople' });      // a list to scroll: what is wrong and its button are on top
    }
  };
  if (SETS.includes('troubles')) {
    const only = process.env.ONLY && process.env.ONLY.split(',');
    for (const lang of (process.env.LANGS || 'en,ru,sv').split(',')) {
      await troublesAt('t-' + lang, 740, 360, lang, only);
      await troublesAt('u-' + lang, 390, 844, lang, only);
    }
  }

  // ----- the way out by hand: it opens by itself once, a key never presses a way, a tap does; a building is moved -----
  const waysByHand = async (touch) => {
    const press = touch ? tap : click, p = touch ? 'w-touch' : 'w-mouse';
    if (touch) await phone(740, 360); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }      // a click after a phone's pictures is a click
    await menu('en');
    await open('city', 'en');
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail(p + ': ' + what + ' (' + JSON.stringify(got) + ')'); else log(p + ': ' + what); };
    const at = (sel) => ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    const on = async (sel) => { await press(...await at(sel)); await sleep(200); };
    const spent = `JSON.stringify([city.money, city.tax, city.buildings.map((b) => [b.x, b.y, b.closed, b.ruin])])`;
    await ev(`(() => { ${PUT} ${TROUBLES.burned} city.told = {}; refreshStats(); run.speed = 1; Info.open(city.buildings[0]); monthDisasters = () => {}; })()`);
    await sleep(900);
    await is('the card does not come over an open one', `!WayOut.isOpen && !!Info.building`);
    await ev(`closeCards(); Toolbar.pick('park')`);
    await sleep(700);
    await is('nor while something is being built', `!WayOut.isOpen && Toolbar.tool === 'park'`);
    await ev(`Toolbar.pick(null)`);
    await sleep(700);
    await is('it opens by itself, and time stands still', `WayOut.isOpen && run.speed === 0`);
    await is('and it says so', `/Time stands still/.test(document.getElementById('wayout').textContent)`);
    await take(p + '-burned');
    const was = await ev(spent);
    await key('Enter', 'Enter');
    await key(' ', 'Space');
    await sleep(200);
    await is('Enter and Space spend nothing', spent, was);
    await key(' ', 'Space');
    await ev(`run.speed = 0; WayOut.close(); run.speed = 1`);
    await sleep(900);
    await is('once told, it does not open again', `!WayOut.isOpen && document.querySelectorAll('.wayChip').length === 1`);
    await on('.wayChip');
    await is('a tap on the sign opens it', `WayOut.isOpen && run.speed === 0`);
    await on('#wayout .way.first');
    await sleep(400);
    await is('its first way rebuilds them all, the card goes and time runs again', `!ruins().length && !WayOut.isOpen && run.speed === 1`);
    // a building is moved
    await ev(`(() => { run.speed = 0; city.money = 5000; const b = window.T = city.buildings.find((q) => q.type === 'school' && !moveBlocked(q)); b.builtAt = 0; Info.open(b); })()`);
    await sleep(500);
    await on('#info [data-act="move"]');
    await is('Move: the card goes, the building is in the hand', `moving === T && !Info.building`);
    const spot = `(() => { for (let r = 3; r < 16; r++) for (let y = T.y - r; y <= T.y + r; y++) for (let x = T.x - r; x <= T.x + r; x++) if (moveCheck(T, x, y).ok) return [x, y]; })()`;
    const xy = await ev(`(() => { const s = window.SPOT = ${spot}; window.COST = moveCheck(T, s[0], s[1]).cost; Renderer.centerOn(s[0] + 1, s[1] + 1); return s; })()`);
    await sleep(300);
    const [mx, my] = await ev(`Renderer.mapToScreen(SPOT[0] + BUILDINGS.school.w / 2, SPOT[1] + BUILDINGS.school.h / 2)`);
    if (!touch) await ev(`Input.handlers.hover(${mx}, ${my})`);
    if (touch) { await press(mx, my); await sleep(200); await is('a finger picks the place, it is not moved yet', `!!pending && T.x + ',' + T.y !== SPOT.join()`); }
    await sleep(200);
    await take(p + '-move');
    if (touch) await on('#placeOk'); else { await press(mx, my); await sleep(200); }
    await is('it stands in its new place, paid', `T.x + ',' + T.y === '${xy}' && !moving && city.money === 5000 - COST`);
    await take(p + '-moved');
    // a crowded service: the house leads to it, the People card too; a new one says how full it would be
    await ev(`(() => { ${PUT} ${CROWDED} city.money = 9000; const h = houses().find((q) => q.residents && !q.away && houseHappiness(q).value < (GROW_AT[q.level] || UNHAPPY_CITY) && houseHappiness(q).parts.some((r) => r.crowded)); Info.open(h); })()`);
    await sleep(500);
    await is('the house names the crowded service', `!!document.querySelector('#info [data-act="crowd"]')`);
    await on('#info [data-act="crowd"]');
    await is('Show it opens the crowded one', `!!Info.building && !!crowdOf(Info.building) && crowdOf(Info.building).crowded`);
    await take(p + '-crowded');
    await ev(`closeCards(); city.stats.turnedAway = 0; People.open()`);
    await sleep(300);
    await is('the People card names the crowd', `!!document.querySelector('#people [data-act="crowd"]')`);
    await on('#people [data-act="crowd"]');
    await is('and leads to it', `!!Info.building && crowdOf(Info.building).crowded`);
    const plus = await ev(`(() => { closeCards(); Toolbar.pick('park'); const h = city.buildings.filter((q) => q.type === 'house' && q.residents > 10)[0]; for (let r = 1; r < 6; r++) for (let y = h.y - r; y <= h.y + r; y++) for (let x = h.x - r; x <= h.x + r; x++) if (placeCheck('park', x, y).ok) { Renderer.centerOn(x, y); return [x, y]; } })()`);
    await sleep(300);
    if (!touch) { await ev(`(() => { const [x, y] = Renderer.mapToScreen(${plus[0]} + 0.5, ${plus[1]} + 0.5); Input.handlers.hover(x, y); })()`); await sleep(300); await is('a new park says how full it would be', `/Visitors here: \\d/.test(document.getElementById('tip').textContent)`); await take(p + '-visitors-tip'); }
    await ev(`Toolbar.pick(null)`);
    // undone
    await ev(`(() => { ${PUT} closeCards(); city.money = 3000; window.T = put('school'); Info.open(T); })()`);
    await sleep(500);
    await on('#info [data-act="demolish"]');
    await is('Undo gives the whole price back', `city.money === 3000 && !run.byId.has(T.id)`);
    await ev(`(() => { closeCards(); window.T = city.buildings.find((q) => q.type === 'fireStation'); T.builtAt = 0; T.wait = 0; Info.open(T); })()`);
    await sleep(500);
    await on('#info [data-act="shut"]');
    await is('Close: the building is closed and its card says so', `T.closed && /Closed/.test(document.getElementById('info').textContent)`);
    await ev(`closeCards(); Renderer.centerOn(T.x + 1, T.y + 1)`);
    await sleep(300);
    await take(p + '-closed-map');
    await ev(`overlayOn = true; Renderer.centerOn(T.x + 1, T.y + 1, 0.42)`);
    await sleep(400);
    await take(p + '-closed-far');
    await ev(`overlayOn = false`);
  };
  if (SETS.includes('ways')) { await waysByHand(false); await waysByHand(true); }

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
      for (const type of ['fireStation', 'factory', 'park']) { await card(toUpgrade(type)); await take(p + '-' + stage + '-' + type, { fits: true }); }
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
