'use strict';

// City Builder — screenshots of the game at its stages, and an audit of every picture. The menu, a new city with its first
// steps, a street nobody wants to live in, then a village, a town, a city, a big city and a metropolis played by the bot (tools/bot.js,
// the `careful` profile, medium, seed 3) and put into the page as a saved game, so the pictures show a real game, not a cheat:
// on a desktop (English), phones in landscape (844 × 390 and 740 × 360, Russian and Swedish) and in portrait (390 × 844),
// with the cards of a house and of buildings to upgrade and the budget and People cards open. The group `troubles` makes
// every trouble of spec/plan-2.md § 7.2 in a city and opens its way-out card, and the cards of a building that is closed,
// burnt, flooded, smoking, new or crowded, a house and the People card that name the crowd, in EN, RU and SV at 740 × 360 and 390 × 844.
// A steps file for tools/cdp.js — run it from the repo's root and read every PNG:
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/stage-shots.js <out-dir> --port 9341 --limit 240
//   SETS=desktop,phone,small,portrait,troubles,ways,titles,earn,tall,wishes,land,fires,festivals,stars,fair,station,places …    (only some of the groups)
//   tools: every tool of the bar is pressed in a new city and in a late one, by mouse and by finger, and must be in the hand
//   earn (session E1): the cards of a harbour, a hotel, an office and a factory in every state, the ghosts with what they would earn, the
//   shore and a university's reach tinted, the budget with its two rows; and by hand: a harbour from its tool to the money
//   land (session S3): the row of maps in the menu and in the question, each kind of map as a new city and as a late one, the House
//   tool with its tint, the shore for a beach, the announced flood; and by hand: a flood walled off from its card, trees planted
//   tall: an apartment block in every state on its way to a tower, a tower, the clinic and the hospital, a clinic's ghost, the People card of a
//   city whose land is full, the end with its towers, in EN, RU and SV at 740 × 360 and 390 × 844; and by hand the buttons of the block's card
//   fires (session S5): the Fire Station in the hand with its signs, its ghost, a city that needs none, a fire with no station near and one with,
//   their cards, the banner that counts, the card of what burned; and by hand: a station placed from the signs, both fires to their end
//   titles: the Next title card at every stage and in every state of a project, the dialog of a title, the end of the game, the
//   toolbar with every tool and after a title, in EN, RU and SV at 740 × 360 and 390 × 844; and by hand: one window at a time,
//   a project started from the card, a key builds nothing, the new tools
//   wishes: the residents' wish beside two ⚠ signs, the goal and a message, folded, with the tool in the hand, met and thanked, every text of it, in
//   EN, RU and SV at 740 × 360 and 390 × 844; and by hand: no key presses it, a tap leads to the place, the card, the ghost
//   festivals (session F1): the hall's card in every state of a festival, each of the five on the map, the People card that tells of them, in
//   EN, RU and SV at 740 × 360 and 390 × 844; and by hand: no key holds one, one tap does, and the map goes to its place
//   stars (session S6): the other side of the title card in every state of the five stars, the line under the bar, the messages, the dialog of
//   the Metropolis, the end, the records table of the menu full and with one city, in EN, RU and SV at 740 × 360 and 390 × 844; and by hand
//   fair (session G2): the World Fair on the map with no hall, one, three and six, closed, burning and burnt; its card in every state; the title card
//   and the line with the residents' money box; the Old Town Square's ghost and card, a house it keeps small; a lot that has to be cleared, in
//   EN, RU and SV at 740 × 360 and 390 × 844; and by hand: a hall picked, opened and undone, no key opens one; homes pulled down and put back
//   station (session G3): the Central Station on the map with both trains, standing and moving, its card in every state, its ghost; the budget and the
//   People card of a high tax, the budget's lines of the trains and the inventors' show; the list of what can be upgraded at every title, in EN, RU and SV at
//   740 × 360 and 390 × 844; and by hand: a train turned, no key turns it, a level found in the list, a percent of tax
//   places: on an upright phone a tall card, an alert and a message each have their place: a flood, a festival's words, a trouble's sign
//   ways: the way-out card by hand, with a mouse and with a finger: it opens by itself once and over nothing, a key spends
//   nothing, a tap does what the button says, also on credit; a building is moved, undone, closed; Show it leads to the crowded service
//   TABS=6 …         so many tabs of the one Chrome check the parts of the groups at the same time (1: one after the other)
//   SHOTS=fails …    every screen is checked, but only one that breaks a rule is saved as a picture: a picture takes Chrome
//                    over a second here, its check 70 ms. For a merge; all of them (over two minutes) when you change a screen
//
// The page saves its city when it is left or hidden, so the steps set `state = 'menu'; preview = true` before every reload.
// Per picture it prints: the smallest tap target (px, as a finger finds it: the points round its middle that press it), the
// texts that are cut, the parts that are off the screen and the panels that cover each other; "FAIL" for a target under
// 40 px and for any of the others, and the number of fails at the end. It also checks the budget card's sum against the month
// the game works out (sim/city.js).

const { saveAt } = require('./bot');
const { placeHarbour } = require('./sim-load');

const STAGES = [['village', 7], ['town', 40], ['city', 100], ['bigcity', 170], ['metropolis', 225], ['late', 285]];
const SETS = (process.env.SETS || 'tools,desktop,phone,small,portrait,troubles,ways,titles,earn,tall,wishes,land,fires,festivals,stars,fair,station,places').split(',');
const LANGS = (process.env.LANGS || 'en,ru,sv').split(',');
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
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = (px, py) => { const e = document.elementFromPoint(px, py); return !!e && (e === b || b.contains(e)); };
    if (!hit(x, y)) { if (!document.elementFromPoint(x, y)?.closest('#overlay')) { min = 0; who = label(b) + ' is covered'; } continue; }
    const reach = (dx, dy) => { let n = 0; while (n < 30 && hit(x + dx * (n + 0.5), y + dy * (n + 0.5))) n += 0.5; return n; };
    const m = Math.min(reach(1, 0) + reach(-1, 0), reach(0, 1) + reach(0, -1));
    if (m < min) { min = m; who = label(b); }
  }
  const cut = [];
  for (const e of document.querySelectorAll('button, .row, .row span, li span, td, h2, p, .chip, .alert, .alert span, #banner, #tip, .tool .name, .tool .price')) if (shown(e) && getComputedStyle(e).display !== 'inline' && (e.scrollWidth > e.clientWidth + 1 || (e.tagName === 'BUTTON' && e.scrollHeight > e.clientHeight + 6))) cut.push((e.textContent || '').trim().slice(0, 30));
  const boxes = ['hud', 'alerts', 'toolbar', 'info', 'budget', 'people', 'wayout', 'title', 'upgrades', 'steps', 'wish', 'confirmBar', 'legend'].map((id) => document.getElementById(id)).filter((e) => e && shown(e) && e.childElementCount);
  const rect = (e) => e.getBoundingClientRect(), off = [], over = [];
  for (const e of boxes) { const r = rect(e); if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) off.push(e.id); }
  for (const a of boxes) for (const b of boxes) { if (a.id >= b.id) continue; const p = rect(a), q = rect(b); if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) over.push(a.id + ' / ' + b.id); }
  const card = document.querySelector('.card:not([hidden])');
  // the message: as high as its words, and not under or over a card
  const banner = document.getElementById('banner'), said = banner && shown(banner) && getComputedStyle(banner).opacity !== '0' && banner.textContent.trim() ? rect(banner) : null;
  if (said && said.height > 150) over.push('the banner is ' + Math.round(said.height) + ' px high');
  if (said && card) { const q = rect(card); if (said.left < q.right - 1 && q.left < said.right - 1 && said.top < q.bottom - 1 && q.top < said.bottom - 1) over.push('banner / ' + card.id); }
  if (said) for (const e of boxes.filter((q) => ['alerts', 'steps', 'hud'].includes(q.id))) { const q = rect(e); if (said.left < q.right - 1 && q.left < said.right - 1 && said.top < q.bottom - 1 && q.top < said.bottom - 1) over.push('banner / ' + e.id); }
  // a greyed tool says why (🔒 and a title, or no place): with a price on it, it can be built and must not look closed
  const grey = [...document.querySelectorAll('.tool.locked')].filter((e) => shown(e) && e.querySelector('.price').textContent.includes('$')).map((e) => e.dataset.tool || e.textContent.trim().slice(0, 20));
  return { min: Math.round(min), who, grey: grey.slice(0, 6), cut: cut.slice(0, 6), off, over, scroll: card ? Math.max(0, card.scrollHeight - card.clientHeight) : 0 };
})()`;

// one job (a group, or a part of one) in one tab; the number of its fails
const run = async ({ page, phone, desktop, ev, shot, tap, click, key, sleep, log, send }, saves, job) => {
  const SETS = [job.split('/')[0]], part = (name) => job === name;
  let fails = 0;
  const fail = (text) => { fails++; log('FAIL ' + text); };

  const take = async (name, { fits = false, quiet = false } = {}) => {      // quiet: a picture only of a fail
    const few = ONLY_FAILS || quiet;
    if (!few) await shot(name);
    const r = await ev(AUDIT);
    if (typeof r === 'string') { fail(name + ': ' + r); if (few) await shot(name); return; }
    const bad = [];
    if (r.min < MIN_TARGET) bad.push('a target of ' + r.min + ' px (' + r.who + ')');
    if (r.cut.length) bad.push('cut: ' + r.cut.join(' | '));
    if (r.grey.length) bad.push('greyed though it can be built: ' + r.grey.join(', '));
    if (r.off.length) bad.push('off screen: ' + r.off.join(', '));
    if (r.over.length) bad.push('covers: ' + r.over.join(', '));
    if (fits && r.scroll > 0) bad.push('the card is ' + r.scroll + ' px too long');
    const text = name + ': smallest target ' + (r.min > 60 ? '60+' : r.min) + ' px (' + r.who + ')' + (r.scroll ? '; the card scrolls ' + r.scroll + ' px' : '');
    if (bad.length) { fail(text + ' — ' + bad.join('; ')); if (few) await shot(name); } else if (!quiet) log(text + ', nothing cut');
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
    // (what the town's month happened to bring, a flood announced or a festival, is not on every picture of it: the groups make their own)
    await ev(`I18N.set('${lang}'); document.getElementById('continueBtn').click(); run.speed = 0; city.floodNext = null; delete city.festival; run.statsDirty = true; refreshStats()`);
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
    for (const b of city.buildings.slice()) { b.fire = 0; b.damaged = false; delete b.mends; if (b.ruin) removeBuilding(b); } refreshStats();`;
  // one park and one shop for a whole city, no big sight, and work for everybody: the crowd is the strongest cause
  const CROWDED = `city.money = 1e6; city.buildings.filter((q) => ['stadium', 'amusement', 'zoo', 'tvTower'].includes(q.type)).forEach(removeBuilding); for (const t of ['park', 'shop', 'school']) near(city.buildings.filter((q) => q.type === t)).slice(1).forEach(removeBuilding); near(city.buildings.filter((q) => q.type === 'factory')).slice(0, 6).forEach(removeBuilding); updateLinks(); for (let k = 0; k < 40; k++) { refreshStats(); if (city.stats.jobs >= city.stats.workforce) break; const c = [[0, 0], [MAP_SIZE - 2, 0], [0, MAP_SIZE - 2], [MAP_SIZE - 2, MAP_SIZE - 2]]; const f = city.buildings.find((q) => q.type === 'factory' && q.up === 0); if (f) f.up = 1; else if (!put('factory')) break; run.happyDirty = true; } for (const q of city.buildings) q.builtAt = 0; run.happyDirty = true; refreshStats();`;
  const kindOf = (name) => (name === 'crowd' || name === 'desks' ? 'leaving' : name === 'hotels' || name === 'port' ? 'loss' : name.replace(/Poor|Credit/, ''));
  const TROUBLES = {
    loss: `city.money = 1e6; for (const t of ["stadium", "school", "airport"]) if (!taken(t)) put(t); while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 420) if (!put('fireStation')) break; for (const b of city.buildings) if (b.type === 'fireStation' && moneyAt(city.tax).income > moneyAt(city.tax).expense - 420) b.up = 1; for (const b of city.buildings) b.builtAt = 0; city.money = 740;`,
    debt: `city.money = 1e6; put('airport'); refreshStats(); put('stadium'); while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 90) if (!put('fireStation')) break; for (const b of city.buildings) b.builtAt = 0; city.money = -640; city.debtMonths = 1;`,
    burned: `houses().slice(0, 9).forEach(burnDown); burnDown(city.buildings.find((b) => b.type === 'shop')); city.money = 4000;`,
    burnedPoor: `houses().slice(0, 9).forEach(burnDown); city.money = 180;`,
    damaged: `near(city.buildings.slice()).slice(0, 22).forEach((b) => { b.damaged = b.wet = true; }); city.money = 900;`,
    // session R2: nobody can pay for one home, and the people wait
    damagedCredit: `const hit = near(city.buildings.slice()).slice(0, 22); hit.forEach((b) => { b.damaged = b.wet = true; }); run.happyDirty = true; monthDisasters = () => {}; monthStep(); city.money = 20;`,
    burnedCredit: `houses().slice(0, 9).forEach(burnDown); monthDisasters = () => {}; monthStep(); city.money = 20;`,
    leaving: `city.tax = 13; run.happyDirty = true; refreshStats(); const n = city.stats.population; city.pops = [n + 160, n + 100, n + 60, n]; city.money = 3000;`,
    crowd: `${CROWDED} const n = city.stats.population; city.pops = [n + 160, n + 100, n + 60, n]; city.money = 3000;`,
    empty: `city.money = 1e6; for (let k = 0; k < 14; k++) put('house'); city.buildings.filter((b) => b.type === 'park' || b.type === 'shop').slice(3).forEach(removeBuilding); city.tax = 11; city.emptyMonths = 7; city.money = 2600;`,
    helped: `city.money = 1e6; put('airport'); put('stadium'); while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 90) if (!put('fireStation')) break; refreshStats(); city.money = -2400; regionHelps();`,
    // session E1: offices with no university, more grand hotels than guests, a port closed while the city loses money
    desks: `city.money = 1e6; city.tax = 9; city.buildings.filter((q) => q.type === 'factory').forEach(removeBuilding); const s = near(city.buildings.filter((q) => q.type === 'school'))[0]; for (const q of city.buildings) if (q.type === 'school') q.up = 0; updateLinks(); refreshStats(); for (let y = s.y - 9; y < s.y + 11; y++) for (let x = s.x - 9; x < s.x + 11 && city.stats.jobs < city.stats.workforce * 0.75; x++) if (inMap(x, y) && placeCheck('office', x, y).ok && roadsAround({ type: 'office', x, y }).some((i) => run.linked[i])) { const o = placeBuilding('office', x, y); o.up = 1; o.builtAt = 0; refreshStats(); } run.happyDirty = true; refreshStats(); const n = city.stats.population; city.pops = [n + 160, n + 100, n + 60, n]; city.money = 9000;`,
    hotels: `city.money = 1e7; let q; while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 420 && (q = put('hotel'))) { q.up = 1; q.builtAt = 0; refreshStats(); } while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 420 && city.tax) city.tax--; run.happyDirty = true; city.money = 900;`,
    port: `city.money = 1e6; const h = city.buildings.find((q) => q.type === 'harbour'); h.up = 1; h.closed = true; run.happyDirty = true; refreshStats(); while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 420) if (!put('fireStation')) break; while (moneyAt(city.tax).income > moneyAt(city.tax).expense - 420 && city.tax) city.tax--; for (const b of city.buildings) b.builtAt = 0; city.money = 3000;`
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
    for (const lang of LANGS) {
      if (part('troubles/t-' + lang)) await troublesAt('t-' + lang, 740, 360, lang, only);
      if (part('troubles/u-' + lang)) await troublesAt('u-' + lang, 390, 844, lang, only);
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
    // session R2: no money for one home: its people come home on credit, and the city is in debt until they have paid it
    await ev(`(() => { ${PUT} ${TROUBLES.damagedCredit} refreshStats(); window.WET = city.buildings.filter((b) => b.damaged && b.away); window.OWES = 20 - wayOut(troubles().find((t) => t.kind === 'damaged'))[0].cost; run.speed = 0; Hud.update(); })()`);
    await sleep(300);                // the signs follow a frame after the bar
    await on('.wayChip');
    await is('nothing in hand: the first sign is the homes people wait for, its first way is on credit', `WayOut.kind === 'damaged' && /on credit/.test(document.querySelector('#wayout .way.first').textContent)`);
    await on('#wayout .way.first');
    await is('a tap repairs them, and the city owes it', `city.money === OWES && city.money < 0 && !city.buildings.some((b) => b.away && b.damaged)`);
    await ev(`monthStep(); refreshStats(); WayOut.close()`);
    await is('a month later they are home', `WET.length > 5 && WET.every((b) => b.residents > 0 && (!b.away || b.level < b.was))`);      // a house that burnt before is a level lower: the rest of its people wait until it grows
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
    await ev(`(() => { ${PUT} ${CROWDED} city.money = 9000; const h = houses().find((q) => q.residents && !q.away && houseHappiness(q).value < wantsHappy(q) && houseHappiness(q).parts.some((r) => r.crowded)); Info.open(h); })()`);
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
  if (part('ways/mouse')) await waysByHand(false);
  if (part('ways/touch')) await waysByHand(true);

  // ----- the titles: what the next one asks for, its dialog, the last one, the bar -----
  // [stage, what is done to the city]: every state a project's button can be in
  const ASKS = {
    school: ['village', 'city.money = 900;'],
    far: ['town', 'city.money = 1200; delete city.goal;'],
    ready: ['town', 'city.money = 9000;'],
    landmarks: ['city', 'city.money = 31000; for (const b of city.buildings.filter((q) => ["amusement", "zoo", "tvTower"].includes(q.type))) removeBuilding(b); setGoal({ type: "zoo", up: 0 });'],
    nolot: ['city', 'city.money = 31000; for (const b of city.buildings.filter((q) => ["amusement", "zoo", "tvTower"].includes(q.type))) removeBuilding(b); for (let i = 0; i < city.road.length; i += 2) if (!run.occ[i] && city.terrain[i] !== T_WATER) city.road[i] = 1; updateLinks();'],
    never: ['bigcity', 'city.money = 20; city.tax = 0; run.happyDirty = true; for (const b of city.buildings.filter((q) => q.type === "airport" || q.type === "stadium")) b.closed = true;'],
    last: ['metropolis', 'city.money = 60000; const z = city.buildings.find((q) => q.type === "worldFair"); if (z) burnDown(z);']
  };
  const titlesAt = async (p, w, h, lang) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    for (const name in ASKS) {
      await open(ASKS[name][0], lang);
      await ev(`(() => { closeCards(); for (const b of city.buildings.slice()) if (b.damaged) b.damaged = false; else if (b.ruin) removeBuilding(b); ${ASKS[name][1]} refreshStats(); Hud.update(); Steps.refresh(); })()`);
      await sleep(400);
      if (name === 'landmarks' || name === 'ready') await take(p + '-' + name + '-goal');
      await ev(`closeCards(); Title.open()`);
      await sleep(350);
      await take(p + '-' + name, { fits: true });
    }
    // the residents are there, the project is not
    await open('city', lang);
    await ev(`(() => { for (const b of city.buildings.filter((q) => ["amusement", "zoo", "tvTower"].includes(q.type))) removeBuilding(b); MILESTONES[4].pop = 1000; refreshStats(); Hud.refresh(); Hud.update(); Steps.refresh(); })()`);
    await sleep(400);
    await take(p + '-needs');
    // the dialog of a title, of the last one, and what became of the city
    for (const [stage, index] of [['village', 2], ['city', 4], ['late', 5]]) {
      await open(stage, lang);
      await ev(`city.milestone = ${index}; city.titledAt[${index}] = city.month; GameEvents.emit('milestone', { index: ${index}, months: city.month, record: { best: city.month, isNew: true } })`);
      await sleep(400);
      await take(p + '-title-' + index);
      if (await ev(`(() => { const q = document.getElementById('milestonePanel'); return q.scrollHeight - q.clientHeight; })()`) > 1) fail(p + '-title-' + index + ': the dialog scrolls');
      await ev(`document.getElementById('msContinue').click()`);
      await sleep(500);
      if (index !== 5) await take(p + '-title-' + index + '-tools');
    }
    await open('late', lang);
    await ev(`(() => { ${PUT} for (const t of ['hall', 'amusement', 'zoo', 'tvTower']) if (!taken(t)) { city.money = 1e6; put(t); } const q = standing('hall'); q.up = 2; for (const h of city.buildings.filter((b) => b.level === 3).slice(0, 12)) h.level = 4; refreshStats(); city.milestone = 6; city.titledAt[6] = city.month; GameEvents.emit('milestone', { index: 6, months: city.month, record: { best: city.month, isNew: true } }); })()`);
    await sleep(2300);
    await take(p + '-headline');
    await ev(`Screens.pressDefault()`);
    await sleep(1500);
    await take(p + '-capital');
    if (await ev(`(() => { const q = document.getElementById('capitalPanel'); return Math.max(q.scrollHeight - q.clientHeight, q.scrollWidth - q.clientWidth); })()`) > 1) fail(p + '-capital: the panel scrolls');
    await ev(`document.getElementById('capContinue').click()`);
    await sleep(2500);
    await ev(`closeCards(); Title.open()`);
    await sleep(300);
    await take(p + '-after', { fits: true });
    // every tool of the game open and none built yet: the longest bar there is
    await start(lang);
    await ev(`city.cheatUnlockAll = true; city.stepsDone = true; Toolbar.refresh()`);
    for (const [k, x] of [['a', 0], ['b', 330], ['c', 1e4]]) { await ev(`document.getElementById('tools').scrollLeft = ${x}`); await sleep(250); await take(p + '-bar-' + k); }
  };
  // by hand: one window at a time, and a project from its button to the building
  const titlesByHand = async (touch) => {
    const press = touch ? tap : click, p = touch ? 'n-touch' : 'n-mouse';
    if (touch) await phone(740, 360); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    await menu('en');
    await open('town', 'en');
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail(p + ': ' + what + ' (' + JSON.stringify(got) + ')'); else log(p + ': ' + what); };
    const on = async (sel) => { await press(...await ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); await sleep(250); };
    const count = `[...document.querySelectorAll('.card:not([hidden])')].length + (Screens.current ? 1 : 0)`;
    await ev(`(() => { monthDisasters = () => {}; for (const b of city.buildings.filter((q) => q.type === 'stadium' || q.type === 'school' && q.up)) removeBuilding(b); city.money = 900; delete city.goal; run.speed = 0; refreshStats(); })()`);
    await sleep(400);
    await is('the line says that a project waits', `/Choose a project/.test(document.getElementById('steps').textContent)`);
    await on('#steps .goal');
    await is('a tap on it opens the card', `Title.isOpen`);
    await on('#title .proj[data-k="0"]');
    await is('a tap on a project too dear yet saves for it, and builds nothing', `Title.isOpen && !pending && city.goal.type === 'stadium' && city.money === 900`);
    await ev(`Title.close()`);
    await sleep(400);
    await is('the line says what for', `/Saving for: Stadium/.test(document.getElementById('steps').textContent)`);
    await ev(`city.money = 20000`);
    await sleep(400);
    await on('#msBtn');
    await is('the title in the bar opens the card too', `Title.isOpen`);
    await key('Enter', 'Enter');
    await key(' ', 'Space');
    await sleep(200);
    await is('Enter and Space build nothing', `Title.isOpen && !pending && city.money === 20000`);
    await ev(`run.speed = 0`);
    await on('#title .proj[data-k="0"]');
    await sleep(300);
    await is('the money is there: its ghost waits on a free lot by a road', `!Title.isOpen && !!pending && pending.type === 'stadium' && ghostOn('stadium', pending.x, pending.y).ok`);
    await take(p + '-ghost');
    await on('#placeOk');
    await sleep(400);
    await is('✔ builds it, by a road', `!!standing('stadium') && city.money === 20000 - BUILDINGS.stadium.price - (20000 - BUILDINGS.stadium.price - city.money) && isWorking(standing('stadium')) && !Toolbar.tool`);
    // the month of the title, with a debt and an open card: one window, then the next (no fire of the saved town or of chance: the card waits until it is out)
    await ev(`(() => { run.chance = monthDisasters; monthDisasters = () => {}; for (const b of city.buildings) b.fire = 0; MILESTONES[3].pop = city.stats.population - 40; city.money = -5000; city.debtMonths = 1; city.tax = 0; city.told = {}; run.happyDirty = true; Info.open(city.buildings[0]); run.speed = 3; })()`);
    for (let k = 0; k < 60 && await ev(`state`) !== 'milestone'; k++) await sleep(100);
    await sleep(400);
    await is('the month of a title: its dialog and nothing else', `Screens.current === 'milestone' && !cardOpen() && ${count} === 1 && getComputedStyle(document.getElementById('alerts')).visibility === 'hidden' && getComputedStyle(document.getElementById('steps')).visibility === 'hidden'`);
    await take(p + '-one-window');
    await on('#msContinue');
    await sleep(100);
    await is('after it one window at most', `${count} <= 1`);
    await is('the new tools pulse, the first one is in sight', `(() => { const l = [...document.querySelectorAll('.tool.fresh')], r = l[0] && l[0].getBoundingClientRect(), q = document.getElementById('tools').getBoundingClientRect(); return l.length > 2; })()`);
    await sleep(900);
    await is('then the ⚠ card alone', `WayOut.isOpen && ${count} === 1`);
    // a landmark leaves the bar while it stands
    await ev(`(() => { monthDisasters = run.chance; closeCards(); run.speed = 0; city.tax = 9; city.money = 1e6; city.told = {}; const at = bestLot('zoo'); Toolbar.pick('zoo'); placeBuilding('zoo', at.x, at.y); })()`);
    await sleep(500);
    await is('one zoo in the city: its tool is gone from the bar and from the hand', `document.querySelector('[data-tool="zoo"]').hidden && !Toolbar.tool`);
    await ev(`demolish(standing('zoo'))`);
    await sleep(500);
    await is('the zoo is sold: its tool is back', `!document.querySelector('[data-tool="zoo"]').hidden`);
    // the Capital with the cheat key: the city first, then the panel; the game goes on
    await ev(`closeCards()`);
    await key('3', 'Digit3');
    await sleep(700);
    await is('the end of the game shows the city first', `Screens.current === 'headline' && getComputedStyle(document.getElementById('overlay')).backgroundImage === 'none'`);
    await sleep(5000);
    await is('then what became of it', `Screens.current === 'capital'`);
    await take(p + '-end');
    await on('#capContinue');
    await sleep(300);
    await is('and the city goes on', `state === 'playing' && !Screens.current`);
  };
  if (SETS.includes('titles')) {
    for (const lang of LANGS) {
      if (part('titles/a-' + lang)) await titlesAt('a-' + lang, 740, 360, lang);
      if (part('titles/b-' + lang)) await titlesAt('b-' + lang, 390, 844, lang);
      if (part('titles/c-' + lang)) await titlesAt('c-' + lang, 1366, 800, lang);
    }
    if (part('titles/mouse')) await titlesByHand(false);
    if (part('titles/touch')) await titlesByHand(true);
  }

  // ----- session E1: what the city lives on -----
  const EARN = `const harbour = () => city.buildings.find((q) => q.type === 'harbour') || (${placeHarbour})({ MAP_SIZE, BUILDINGS, run, city, updateLinks, isRoad, placeCheck, applyLine, placeBuilding });
    const all = (type) => city.buildings.filter((q) => q.type === type); const old = () => { for (const q of city.buildings) q.builtAt = 0; run.happyDirty = true; refreshStats(); };
    const far = () => { all('school').forEach((q) => { q.up = 0; }); return put('office'); }; city.money = 1e6;`;
  // [what is done, the building whose card opens]
  const EARNERS = {
    harbour: `const b = harbour(); b.up = 0; old(); city.money = 60000;`,
    harbourIdle: `const b = harbour(); b.up = 0; all('factory').forEach((q) => { q.closed = true; }); old(); city.money = 60000;`,
    port: `const b = harbour(); b.up = 1; old(); city.money = 60000;`,
    hotel: `all('hotel').forEach(removeBuilding); const b = put('hotel'); old(); city.money = 9000;`,
    hotelsMany: `all('hotel').forEach(removeBuilding); let b; for (let k = 0; k < 10; k++) b = put('hotel'); for (const t of ['stadium', 'amusement', 'zoo', 'tvTower']) all(t).forEach(removeBuilding); old(); city.money = 90000;`,
    grand: `all('hotel').forEach(removeBuilding); const b = put('hotel'); b.up = 1; old(); city.money = 9000;`,
    office: `const b = far(); old(); city.money = 9000;`,
    officeNone: `all('school').forEach(removeBuilding); const b = put('office'); old(); city.money = 9000;`,
    officeNear: `const s = all('school')[0]; s.up = 1; s.closed = false; updateEffects(); const at = goodTiles('office').find(([x, y]) => placeCheck('office', x, y).ok && roadsAround({ type: 'office', x, y }).some((i) => run.linked[i])); const b = placeBuilding('office', at[0], at[1]); b.up = 1; old(); city.money = 9000;`,
    skyscraper: `const s = all('school')[0]; s.up = 1; updateEffects(); const at = goodTiles('office').find(([x, y]) => placeCheck('office', x, y).ok && roadsAround({ type: 'office', x, y }).some((i) => run.linked[i])); const b = placeBuilding('office', at[0], at[1]); b.up = 2; old();`,
    factory: `harbour(); const b = all('factory')[0]; b.up = 0; old(); city.money = 9000;`,
    modern: `harbour().up = 1; const b = all('factory')[0]; b.up = 1; old(); city.money = 9000;`,
    plant: `harbour(); const b = all('factory')[0]; b.up = 2; old();`,
    school: `all('school').forEach((q) => { q.up = 0; }); const b = all('school')[0]; for (let y = b.y - 5, n = 0; y < b.y + 7; y++) for (let x = b.x - 5; x < b.x + 7 && n < 8; x++) if (placeCheck('office', x, y).ok && roadsAround({ type: 'office', x, y }).some((i) => run.linked[i])) { placeBuilding('office', x, y); n++; } old(); city.money = 9000;`
  };
  // the ghost of a tool waiting on a phone, or under the mouse
  const GHOSTS = {
    hotelFirst: `all('hotel').forEach(removeBuilding); const at = bestLot('hotel'), type = 'hotel';`,
    hotelMore: `for (let k = 0; k < 6; k++) put('hotel'); const at = bestLot('hotel'), type = 'hotel';`,
    officeFar: `all('school').forEach((q) => { q.up = 0; }); run.happyDirty = true; const at = bestLot('office'), type = 'office';`,
    officeGood: `const s = all('school')[0]; s.up = 1; run.happyDirty = true; updateEffects(); const l = goodTiles('office').find(([x, y]) => placeCheck('office', x, y).ok), at = { x: l[0], y: l[1] }, type = 'office';`,
    harbourShore: `const q = harbour(), at = { x: q.x, y: q.y }, type = 'harbour'; removeBuilding(q); updateLinks();`,
    harbourInland: `const q = all('harbour')[0]; if (q) removeBuilding(q); updateLinks(); let at = null; const type = 'harbour'; for (let y = 2; y < MAP_SIZE - 2 && !at; y++) for (let x = 2; x < MAP_SIZE - 2 && !at; x++) if (placeCheck('factory', x, y).ok && !onShore(BUILDINGS.harbour, x, y)) at = { x, y };`
  };
  const earnAt = async (p, w, h, lang) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    const only = process.env.ONLY && process.env.ONLY.split(',');
    for (const name in EARNERS) {
      if (only && !only.includes(name)) continue;
      await open('city', lang);
      const r = await ev(`(() => { ${PUT} ${EARN} ${EARNERS[name]} refreshStats(); Info.open(b); Hud.update(); Renderer.centerOn(b.x, b.y); return b.type; })()`);
      if (typeof r !== 'string' || /Error/.test(r)) fail(p + '-' + name + ': ' + r);
      await sleep(400);
      await take(p + '-' + name, { fits: true });
    }
    for (const name in GHOSTS) {
      if (only && !only.includes(name)) continue;
      await open('city', lang);
      const r = await ev(`(() => { ${PUT} ${EARN} ${GHOSTS[name]} refreshStats(); city.money = 60000; closeCards(); Toolbar.pick(type); Renderer.centerOn(at.x, at.y); if (${w > 1000}) { const [x, y] = Renderer.mapToScreen(at.x + 0.5, at.y + 0.5); setTimeout(() => Input.handlers.hover(x, y), 100); } else pending = { type, x: at.x, y: at.y }; Hud.update(); return type; })()`);
      if (typeof r !== 'string' || /Error/.test(r)) fail(p + '-' + name + ': ' + r);
      await sleep(500);
      await take(p + '-' + name);
    }
    if (only && !only.includes('budget')) return;
    await open('city', lang);
    await ev(`(() => { ${PUT} ${EARN} harbour(); if (!all('hotel').length) { put('hotel'); put('hotel'); } old(); monthDisasters = () => {}; monthStep(); refreshStats(); })()`);
    await budget();
    await take(p + '-budget');
    // a map whose shore is full: the tool says so before anybody saves for it
    await ev(`(() => { closeCards(); for (const q of city.buildings.filter((b) => b.type === 'harbour')) removeBuilding(q); for (const [x, y] of goodTiles('harbour')) city.road[idx(x, y)] = 1; run.linksDirty = true; run.rev++; updateLinks(); Toolbar.refresh(); document.querySelector('[data-tool="harbour"]').scrollIntoView({ inline: 'center' }); Toolbar.pick('harbour'); })()`);
    await sleep(500);
    await take(p + '-noshore');
  };
  // by hand: the tool, a lot on the shore, the money of the month
  const harbourByHand = async (touch) => {
    const press = touch ? tap : click, p = touch ? 'h-touch' : 'h-mouse';
    if (touch) await phone(740, 360); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    await menu('en');
    await open('city', 'en');
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail(p + ': ' + what + ' (' + JSON.stringify(got) + ')'); else log(p + ': ' + what); };
    const on = async (sel) => { await press(...await ev(`(() => { const e = document.querySelector('${sel}'); if (e.closest('#tools')) e.scrollIntoView({ inline: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); await sleep(300); };
    await ev(`(() => { ${PUT} ${EARN} const q = harbour(); window.AT = [q.x, q.y]; removeBuilding(q); updateLinks(); refreshStats(); city.money = 9000; monthDisasters = () => {}; run.speed = 0; Toolbar.refresh(); Renderer.centerOn(AT[0] + 1, AT[1] + 1); })()`);
    await sleep(500);
    await on('[data-tool="harbour"]');
    await is('the harbour is in the hand and the shore is tinted', `Toolbar.tool === 'harbour' && goodTiles('harbour').length > 0`);
    await ev(`window.SAYS = earnsMore(BUILDINGS.harbour, 'harbour')`);
    const [x, y] = await ev(`Renderer.mapToScreen(AT[0] + 1, AT[1] + 1)`);
    if (!touch) { await ev(`Input.handlers.hover(${x}, ${y})`); await sleep(200); await is('its ghost says what it would earn', `document.getElementById('tip').textContent.includes(money(SAYS))`); await take(p + '-tip'); }
    await press(x, y);
    await sleep(300);
    if (touch) { await is('the ghost waits, and says what it would earn', `!!pending && document.getElementById('tip').textContent.includes(money(SAYS))`); await take(p + '-tip'); await on('#placeOk'); }
    await is('it stands on the shore', `!!standing('harbour') && !Toolbar.tool`);
    await ev(`refreshStats(); monthStep(); Budget.open()`);
    await sleep(300);
    await is('the month brings what the ghost said', `city.stats.earnHarbour === earnings().harbour && city.stats.earnHarbour === SAYS && document.getElementById('budget').textContent.includes(money(SAYS))`);
    // an office with empty desks leads to its school
    await ev(`(() => { ${PUT} ${EARN} const s = all('school')[0]; all('school').forEach((q) => { q.up = 0; }); refreshStats(); let b = null; for (let r = 1; !b && r < 9; r++) for (let j = s.y - r; j <= s.y + r && !b; j++) for (let i = s.x - r; i <= s.x + r && !b; i++) if (placeCheck('office', i, j).ok && roadsAround({ type: 'office', x: i, y: j }).some((k) => run.linked[k])) b = placeBuilding('office', i, j); refreshStats(); closeCards(); Info.open(b); })()`);
    await sleep(500);
    await on('#info [data-act="uni"]');
    await is('Show it: from the office to the school that can be its university', `!!Info.building && Info.building.type === 'school' && /University/.test(document.getElementById('info').textContent)`);
    await take(p + '-school');
  };
  if (SETS.includes('earn')) {
    for (const lang of LANGS) {
      if (part('earn/e-' + lang)) await earnAt('e-' + lang, 740, 360, lang);
      if (part('earn/f-' + lang)) await earnAt('f-' + lang, 390, 844, lang);
      if (part('earn/g-' + lang)) await earnAt('g-' + lang, 1366, 800, lang);
    }
    if (part('earn/mouse')) await harbourByHand(false);
    if (part('earn/touch')) await harbourByHand(true);
  }

  // every tool of the bar, pressed as a player does: it is in the hand after it (or says that there is no place for it)
  const everyTool = async (touch) => {
    const p = 'x-' + (touch ? 'finger' : 'mouse');
    if (touch) await phone(844, 390); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }      // a phone may have been in this tab
    for (const stage of ['new', 'late']) {
      if (stage === 'new') await start('en'); else await open(stage, 'en');
      const tools = await ev(`TOOLS.filter((t) => unlocked(t) && !taken(t) && !(BUILDINGS[t] && noShore(t)))`);
      if (!Array.isArray(tools) || !tools.includes('road') || !tools.includes('bulldoze')) { fail(p + '-' + stage + ': the tools cannot be read: ' + tools); continue; }
      const bad = [];
      for (const t of tools) {
        await ev(`Toolbar.pick(null); document.querySelector('.tool[data-tool="${t}"]').scrollIntoView({ inline: 'center', block: 'nearest' })`);
        await sleep(60);
        const [x, y] = await ev(`(() => { const r = document.querySelector('.tool[data-tool="${t}"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
        if (touch) await tap(x, y); else await click(x, y);
        await sleep(60);
        if (await ev(`Toolbar.tool`) !== t) bad.push(t);
      }
      if (bad.length) fail(p + '-' + stage + ': pressed, but not in the hand: ' + bad.join(', ')); else log(p + '-' + stage + ': all ' + tools.length + ' tools can be picked');
    }
  };
  if (part('tools/mouse')) await everyTool(false);
  if (part('tools/touch')) await everyTool(true);
  // ----- session S3: the land -----
  const KINDS = ['river', 'lakes', 'forest', 'plain'];
  const newLand = async (kind, lang) => {
    await ev(`localStorage.setItem('cityBuilder.map', '${kind}')`);
    await menu(lang);
    await ev(`newCity('medium', 6, '${kind}'); preview = false; focusCamera(); refreshStats(); startPlaying(); run.speed = 0`);
    await sleep(500);
  };
  // a first street with a shop and a factory, and the House tool in the hand
  const firstStreet = `(() => { const y = city.highwayY; applyLine('road', lineTiles(7, y, 17, y)); applyLine('road', lineTiles(12, y - 6, 12, y + 6)); placeBuilding('shop', 11, y - 1); placeBuilding('factory', 13, y + 5); refreshStats(); })()`;
  const inDangerNow = `(() => { city.flood = null; for (const b of city.buildings) { b.damaged = b.wet = false; b.fire = 0; } const d = floodDist(3); city.money = 9000; city.cheatUnlockAll = true; let n = 0; for (let y = 0; y < MAP_SIZE && n < 9; y++) for (let x = 0; x < MAP_SIZE && n < 9; x++) if (d[idx(x, y)] === 1 && placeCheck('house', x, y).ok && placeBuilding('house', x, y)) n++;
    for (const b of city.buildings) b.builtAt = 0; city.told = {}; city.floodNext = { month: city.month + 1, reach: 3 }; refreshStats(); })()`;
  const landAt = async (p, w, h, lang, late) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await newLand('lakes', lang);
    await ev(`Screens.show('menu'); state = 'menu'`);
    await sleep(300);
    await take(p + '-menu');
    await ev(`document.getElementById('menu').scrollIntoView({ block: 'end' }); document.getElementById('newBtn').click()`);
    await ev(`Storage.saveCity(city); newGame('menu')`);
    await sleep(300);
    await take(p + '-question');
    for (const kind of late ? KINDS : ['forest']) {
      await newLand(kind, lang);
      await take(p + '-new-' + kind);
      await ev(firstStreet);
      await ev(`Toolbar.pick('house')`);
      if (w > 1000) await ev(`Input.handlers.hover(innerWidth / 2 + 40, innerHeight / 2 - 60)`);
      await sleep(400);
      await take(p + '-house-' + kind);
      if (!late) continue;
      if (!saves['late-' + kind]) saves['late-' + kind] = saveAt('careful', 'medium', 6, 285, kind).save;
      await open('late-' + kind, lang);
      await ev(`city.told = { rising: { at: 1e6, on: true } }; closeCards(); Renderer.centerOn(24, 24, ${w > 1000 ? 0.5 : 0.3})`);
      await sleep(1500);
      await take(p + '-late-' + kind);
    }
    await open('city', lang);
    await ev(`city.told = Object.fromEntries(['debt', 'loss', 'burned', 'damaged', 'leaving', 'empty', 'helped', 'rising'].map((k) => [k, { at: 1e6, on: true }])); closeCards(); city.flood = null; city.money = 9000; Toolbar.pick('beach')`);
    await ev(`(() => { const l = goodTiles('beach'); l.slice(0, 8).forEach(([x, y]) => placeBuilding('beach', x, y)); const t = l[12]; applyLine('trees', lineTiles(t[0] - 3, t[1] - 3, t[0] + 1, t[1] - 3)); refreshStats(); Renderer.centerOn(l[4][0], l[4][1], 1); })()`);
    await sleep(700);
    await take(p + '-beach');
    await ev(`Toolbar.pick(null); Info.open(city.buildings.find((b) => b.type === 'beach'))`);
    await sleep(300);
    await take(p + '-beach-card', { fits: true });
    await ev(`closeCards(); ${inDangerNow}`);
    await ev(`WayOut.close(); Hud.update()`);
    await sleep(400);
    await take(p + '-rising-chip');
    await ev(`Hud.onTrouble('rising')`);
    await sleep(400);
    await take(p + '-rising', { fits: true });
    await ev(`closeCards(); city.buildings.filter((b) => floodable(b) && inDanger().includes(b)).forEach(removeBuilding); refreshStats()`);
    await sleep(400);
    await take(p + '-flood-harmless');
    await ev(`city.milestone = 1; Screens.showMilestone({ index: 1, months: 9, record: null })`);
    await sleep(300);
    await take(p + '-village');
  };
  // by hand: the card opens by itself, a tap builds the wall, the flood comes and nothing is wet; trees with a drag; the kind is remembered
  const landByHand = async (finger) => {
    if (finger) await phone(390, 844); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    const press = finger ? tap : click, name = finger ? 'finger' : 'mouse';
    const is = async (text, js) => { const r = await ev(js); if (r === true) log(name + ': ' + text); else fail(name + ': ' + text + ' (' + JSON.stringify(r) + ')'); };
    const on = async (css) => { const at = await ev(`(() => { const e = document.querySelector(${JSON.stringify(css)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (!at) { fail(name + ': no ' + css); return; } await press(at[0], at[1]); await sleep(400); };
    await menu('en');
    await on('#menuMap [data-map="forest"]');
    await is('the kind of map is picked and remembered', `Storage.mapKind() === 'forest' && document.querySelector('#menuMap .on').dataset.map === 'forest' && city.mapKind === 'forest'`);
    await on('#newBtn');
    await is('a new city stands on it, and its first steps say so', `city.mapKind === 'forest' && !preview && /Forest/.test(document.querySelector('#steps .land').textContent)`);
    await open('city', 'en');
    await ev(`${inDangerNow}; WayOut.close(); run.speed = 1; GameEvents.emit('month', { income: 0, expense: 0 })`);
    await sleep(900);
    await is('the card of the announced flood opens by itself, once, and the time stands still', `WayOut.kind === 'rising' && run.speed === 0`);
    const homes = `city.buildings.filter((b) => b.wet).length`;
    // what stands at the very water has no room for a wall before it: the button says how many
    const left = await ev(`wayOut(troubles().find((t) => t.kind === 'rising'))[0].n`);
    await is('the wall keeps most of them dry', `${left} < inDanger().length / 2`);
    await on('#wayout [data-way="0"]');
    await is('its first button builds the wall', `city.buildings.some((b) => b.type === 'embankment') && inDanger().length === ${left} && WayOut.isOpen === ${left > 0}`);
    await ev(`monthDisasters = () => {}; startFlood(3); delete city.floodNext; for (let k = 0; k < 40; k++) cityUpdate(0.25)`);
    await is('the flood comes, and only those the button named get wet', `!!city.flood && ${homes} === ${left}`);
    await ev(`city.flood = null; city.told = {}; closeCards(); run.speed = 0; city.money = 9000; run.happyDirty = true; Toolbar.pick('trees'); var plantAt = (() => { for (let y = 8; y < 40; y++) for (let x = 8; x < 36; x++) if ([0, 1, 2, 3].every((k) => lineTileCost('trees', x + k, y).ok)) return [x, y]; })(); Renderer.centerOn(plantAt[0] + 2, plantAt[1], 1)`);
    await sleep(300);
    const [a, b] = [await ev(`Renderer.mapToScreen(plantAt[0] + 0.5, plantAt[1] + 0.5)`), await ev(`Renderer.mapToScreen(plantAt[0] + 3.5, plantAt[1] + 0.5)`)];
    await ev(`Input.handlers.dragStart(${a[0]}, ${a[1]}, ${finger}); Input.handlers.dragMove(${b[0]}, ${b[1]}); Input.handlers.dragEnd()`);
    await sleep(500);
    await is('a drag plants a line of four trees for $80', `city.planted && city.planted.length === 4 && city.money === 8920`);
    await take('h-' + name + '-trees');
    // the figure of the tip is the happiness of the house
    await ev(`Toolbar.pick('house'); var lotAt = homeLots().find((l) => placeCheck('house', l[0], l[1]).ok); Renderer.centerOn(lotAt[0] + 0.5, lotAt[1] + 0.5, 1.2)`);
    await sleep(200);
    const c = await ev(`Renderer.mapToScreen(lotAt[0] + 0.5, lotAt[1] + 0.5)`);
    if (!finger) { await ev(`Input.handlers.hover(${c[0]}, ${c[1]})`); await sleep(300); await take('h-tip'); await is('the tip says the happiness of the lot', `document.getElementById('tip').textContent.includes(tr('Happiness of a house here: {n}', { n: lotAt[3] }))`); }
    await press(c[0], c[1]);
    await sleep(400);
    await is('and the house built there has it', `(() => { const b = buildingAt(lotAt[0], lotAt[1]); return !!b && b.type === 'house' && b.happy === lotAt[3]; })()`);
  };
  // ----- session S5: the fires -----
  // a town with a station in one half only; bareHome: a home that touches others and that no station would come to
  const halfCovered = `(() => { monthDisasters = () => {}; WayOut.watch = () => {}; closeCards(); city.flood = null; city.money = 9000; delete city.firesTold; city.burnt = []; delete city.wishes; run.speed = 0;
    for (const b of city.buildings.slice()) { b.fire = 0; b.damaged = false; delete b.mends; if (b.ruin || b.type === 'fireStation') removeBuilding(b); } refreshStats(); })()`;
  const bareHome = `unprotected().filter((b) => b.type === 'house' && !b.fire).sort((a, b) => touching(b).filter(canBurn).length - touching(a).filter(canBurn).length)[0]`;
  const firesAt = async (p, w, h, lang) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    await open('town', lang);
    await ev(`${halfCovered}; Toolbar.pick('fireStation'); Renderer.centerOn(${bareHome}.x, ${bareHome}.y, 0.7)`);
    await sleep(700);
    await take(p + '-hand');
    await ev(`var spotAt = bestStation(unprotected()); propose('fireStation', spotAt.x, spotAt.y); Renderer.centerOn(spotAt.x + 1, spotAt.y + 1, 0.55)`);
    await sleep(700);
    await take(p + '-ghost');
    await ev(`document.getElementById('placeOk').click(); Toolbar.pick(null); clearPlacing(); refreshStats(); var bare = ${bareHome}; Renderer.centerOn(bare.x, bare.y, 1.1); startFire(bare); run.speed = 1`);
    await sleep(1500);
    await take(p + '-alarm');
    await ev(`run.speed = 0; Info.open(bare)`);
    await sleep(300);
    await take(p + '-burning-card', { fits: true });
    await ev(`closeCards(); for (const b of touching(bare).filter(canBurn).slice(0, 3)) { startFire(b); burnDown(b); } burnDown(bare); run.trucks = []; refreshStats()`);
    await sleep(400);
    await take(p + '-burnt');
    await ev(`Hud.onTrouble('burned')`);
    await sleep(400);
    await take(p + '-burnt-card', { fits: true });
    // in the cover of the station
    await ev(`closeCards(); city.told = { burned: { at: 1e6, on: true } }; var safe = city.buildings.find((b) => b.type === 'house' && isProtected(b) && roadPath(roadsAround(city.buildings.find((s) => s.type === 'fireStation')), roadsAround(b))); Renderer.centerOn(safe.x, safe.y, 1.1); startFire(safe); run.speed = 1; Info.open(safe)`);
    await sleep(700);
    await take(p + '-safe-card', { fits: true });
    await ev(`run.speed = 0; for (let k = 0; k < 400 && safe.fire; k++) fireUpdate(0.05); Info.open(safe)`);
    await sleep(400);
    await take(p + '-mends', { fits: true });
    await ev(`closeCards(); unprotected().forEach(removeBuilding); refreshStats(); Toolbar.pick('fireStation')`);
    await sleep(400);
    await take(p + '-none');
  };
  // by hand: the tool shows the signs, a station takes away as many as its tip said, a fire near it asks for nothing, one with no station near does
  const firesByHand = async (finger) => {
    if (finger) await phone(390, 844); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    const press = finger ? tap : click, name = finger ? 'finger' : 'mouse';
    const is = async (text, js) => { const r = await ev(js); if (r === true) log(name + ': ' + text); else fail(name + ': ' + text + ' (' + JSON.stringify(r) + ')'); };
    await menu('en');
    await open('town', 'en');
    await ev(`${halfCovered}; Toolbar.pick('fireStation'); var spotAt = bestStation(unprotected()), before = unprotected().length; Renderer.centerOn(spotAt.x + 1, spotAt.y + 1, 1)`);
    await sleep(400);
    await is('the strip says what the sign means', `/No fire station would come/.test(document.getElementById('legend').textContent)`);
    const c = await ev(`Renderer.mapToScreen(spotAt.x + 1, spotAt.y + 1)`);
    if (finger) await press(c[0], c[1]); else await ev(`Input.handlers.hover(${c[0]}, ${c[1]})`);
    await sleep(400);
    await is('the tip counts what the station would protect', `(() => { const m = /protect: (\\d+)/.exec(document.getElementById('tip').textContent); window.promised = m && +m[1]; return !!m && promised > 10; })()`);
    if (finger) { const q = await ev(`(() => { const r = document.getElementById('placeOk').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); await press(q[0], q[1]); } else await press(c[0], c[1]);
    await sleep(500);
    await is('and so many are protected when it stands', `city.buildings.some((b) => b.type === 'fireStation') && before - unprotected().length === promised`);
    await ev(`Toolbar.pick(null); clearPlacing(); city.told = {}; var safe = city.buildings.find((b) => b.type === 'house' && isProtected(b)), cash = city.money; startFire(safe); run.speed = 1`);
    await sleep(500);
    await is('a fire near a station is no alarm', `!!safe.fire && !/Burning/.test(document.getElementById('alerts').textContent)`);
    await ev(`run.speed = 0; for (let k = 0; k < 400 && safe.fire; k++) fireUpdate(0.05)`);
    await is('it is put out and mended for nothing', `safe.mends > 0 && !troubles().some((t) => t.kind === 'damaged') && city.money === cash && (monthStep(), !safe.damaged && !safe.mends)`);
    await ev(`closeCards(); var bare = ${bareHome}; Renderer.centerOn(4, 40, 1); startFire(bare); run.speed = 1`);
    await sleep(500);
    await is('a fire with no station near is', `/no fire station near/.test(document.getElementById('alerts').textContent)`);
    const g = await ev(`(() => { const r = document.querySelector('#alerts [data-act="fire"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await press(g[0], g[1]);
    await sleep(300);
    await is('Show me leads to it', `(() => { const p = Renderer.mapToScreen(bare.x + 0.5, bare.y + 0.5); return Math.hypot(p[0] - innerWidth / 2, p[1] - innerHeight / 2) < 60; })()`);
    await ev(`run.speed = 0; for (let k = 0; k < 2000 && city.buildings.some((b) => b.fire); k++) fireUpdate(0.05); refreshStats()`);
    await is('it burns down, and what it took is counted', `bare.ruin && city.burnt.length === ruins().length`);
  };
  if (part('fires/q-en')) await firesAt('q-en', 1366, 800, 'en');
  if (part('fires/q-ru')) await firesAt('q-ru', 844, 390, 'ru');
  if (part('fires/r-ru')) await firesAt('r-ru', 390, 844, 'ru');
  if (part('fires/r-sv')) await firesAt('r-sv', 740, 360, 'sv');
  if (part('fires/w-ru')) await firesAt('w-ru', 740, 360, 'ru');
  if (part('fires/mouse')) await firesByHand(false);
  if (part('fires/touch')) await firesByHand(true);
  if (part('land/n-en')) await landAt('n-en', 1366, 800, 'en', true);
  if (part('land/m-en')) await landAt('m-en', 390, 844, 'en', true);
  if (part('land/m-ru')) await landAt('m-ru', 390, 844, 'ru', false);
  if (part('land/o-ru')) await landAt('o-ru', 740, 360, 'ru', false);
  if (part('land/o-sv')) await landAt('o-sv', 740, 360, 'sv', false);
  if (part('land/mouse')) await landByHand(false);
  if (part('land/touch')) await landByHand(true);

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
    await ev(`Budget.close(); People.close(); (() => { const bar = document.getElementById('tools'); for (const t of [...bar.children]) bar.appendChild(t.cloneNode(true)); bar.scrollLeft = 200; })()`);
    await sleep(300);
    await take(p + '-many-tools');
    if (await ev(`[...document.querySelectorAll('.moreTools')].filter((e) => getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth).length`) !== 2) fail(p + '-many-tools: no sign that there are more tools');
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
      await ev(`document.getElementById('tools').scrollLeft = 1e4`);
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
  // ----- H1: tall: the block's way to a tower, the clinic, the hospital, the land -----
  // the apartment blocks of a big city round its best clinic, a hospital or not
  const TALL = `${PUT} city.money = 90000; city.tax = 9; const all = () => city.buildings.filter((q) => q.type === 'clinic'), one = all()[0] || put('clinic'); all().filter((q) => q !== one).forEach(removeBuilding);
    one.builtAt = 0; one.up = 1; one.closed = one.damaged = false; const at = (l) => city.buildings.filter((q) => q.type === 'house' && q.level === l && homesInReach(one).includes(q));
    at(4).forEach((q) => { q.level = 3; }); at(3).slice(0, 4).forEach((q) => { q.level = 4; q.residents = 95; }); for (const q of at(3)) { q.residents = 40; q.happyMonths = 0; } monthDisasters = () => {}; refreshStats();`;
  const BLOCKS = {
    none: ['removeBuilding(one);', 'house3()'],
    noneYet: ['early(); removeBuilding(one); city.cheatUnlockAll = false; city.milestone = 1;', 'house3()'],
    clinicNear: ['one.up = 0;', 'house3()'],
    clinicEarly: ['early(); one.up = 0; city.cheatUnlockAll = false; city.milestone = 2;', 'house3()'],
    broken: ['closeBuilding(one);', 'house3()'],
    line: ['refreshStats(); for (const q of at(3)) { q.happyMonths = 9; q.happy = 95; } ', 'towerQueue(one).pop()'],
    sad: ['city.tax = 12;', 'house3()'],
    wantsMore: ["city.buildings.filter((q) => ['stadium', 'tvTower', 'amusement', 'zoo'].includes(q.type)).forEach(removeBuilding); city.buildings.forEach((q) => { if (['park', 'shop', 'school'].includes(q.type)) q.up = 0; });", 'house3()'],
    tower: ['', 'at(4)[0]'],
    clinic: ['one.up = 0;', 'one'],
    hospital: ['', 'one']
  };
  const tallAt = async (p, w, h, lang, only) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    for (const name in BLOCKS) {
      if (only && !only.includes(name)) continue;
      await open('bigcity', lang);
      const r = await ev(`(() => { ${TALL} const early = () => city.buildings.filter((q) => ['amusement', 'zoo', 'tvTower', 'airport', 'fireStation'].includes(q.type)).forEach(removeBuilding); const house3 = () => at(3).sort((a, b) => a.happy - b.happy)[0]; const h0 = house3(); ${BLOCKS[name][0].replace('house3()', 'h0')} run.happyDirty = true; refreshStats(); const b = ${name === 'none' || name === 'noneYet' ? 'h0' : BLOCKS[name][1]}; Info.open(b); Renderer.centerOn(b.x, b.y); Hud.update(); return b.type; })()`);
      if (typeof r !== 'string' || /Error/.test(r)) fail(p + '-' + name + ': ' + r);
      await sleep(400);
      await take(p + '-' + name, { fits: true });
    }
    if (only) return;
    // the ghost of a clinic says what its hospital would bring
    await open('bigcity', lang);
    await ev(`(() => { ${TALL} removeBuilding(one); updateLinks(); const p = bestLot('clinic'); Info.close(); propose('clinic', p.x, p.y); })()`);
    await sleep(500);
    await take(p + '-ghost');
    const at = await ev(`(() => { const r = document.getElementById('tip').getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth && r.top >= 0, document.getElementById('tip').textContent]; })()`);
    if (!at[0]) fail(p + '-ghost: the tip is off the screen'); else log(p + '-ghost: ' + at[1]);
    // the land is used up: taller, or over the water
    for (const [name, js, stage] of [['full', 'all().forEach(removeBuilding);', 'city'], ['fullClinic', 'one.up = 0;', 'bigcity']]) {
      await open(stage, lang);
      const r = await ev(`(() => { ${TALL} ${js} for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (!run.occ[idx(x, y)] && !city.road[idx(x, y)] && city.terrain[idx(x, y)] !== T_WATER && (x + y) % 5) city.road[idx(x, y)] = 1;
        run.linksDirty = run.happyDirty = true; refreshStats(); for (const q of city.buildings) if (q.type === 'house') { q.residents = HOUSE_CAPACITY[q.level]; q.happy = 80; } city.stats.turnedAway = 23; const o = outOfRoom(); closeCards(); People.open(); return JSON.stringify(o && [o.tall > 0, !!o.clinic, o.wide]); })()`);
      log(p + '-' + name + ': ' + r);
      if (!/^\[true/.test(r)) fail(p + '-' + name + ': the card does not know that the land is full (' + r + ')');
      await sleep(400);
      await take(p + '-' + name);
    }
    // … both ways at once, the longest text of the card
    await ev(`outOfRoom = () => ({ tall: 9, clinic: null, wide: true }); hasLot = () => false; People.close(); People.open()`);
    await sleep(400);
    await take(p + '-fullBoth');
  };
  // by hand: the block's button leads to what helps
  const tallByHand = async () => {
    await phone(740, 360);
    await menu('en');
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail('tall: ' + what + ' (' + JSON.stringify(got) + ')'); else log('tall: ' + what); };
    const on = async (sel) => { await tap(...await ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); await sleep(300); };
    const go = async (js) => { await open('bigcity', 'en'); await ev(`(() => { ${TALL} window.C = one; const h = window.H = at(3).sort((a, b) => a.happy - b.happy)[0]; ${js} run.happyDirty = true; refreshStats(); Info.open(h); })()`); await sleep(500); };
    await go('one.up = 0;');
    await on('#info [data-act="near"]');
    await is('Show it opens the clinic that can become a hospital', `Info.building === C`);
    await on('#info [data-act="upgrade"]');
    await is('Upgrade makes it a hospital', `C.up === 1 && city.money === 70000`);
    await go('removeBuilding(one);');
    await on('#info [data-act="tool:clinic"]');
    await is('Build a clinic puts one in the hand', `Toolbar.tool === 'clinic' && !Info.building`);
    await go('for (const q of city.buildings) if (q.type === "park" || q.type === "shop") q.up = 0; for (const q of city.buildings.filter((q) => ["stadium", "amusement", "zoo", "tvTower"].includes(q.type))) removeBuilding(q);');
    await is('a block that is not happy enough has a button', `!!document.querySelector('#info .full button')`);
    log('tall: ' + await ev(`document.querySelector('#info .full').textContent`));
    await on('#info .full button');
    await is('and it leads somewhere', `Info.building !== H || !!Toolbar.tool`);
  };
  if (SETS.includes('tall')) {
    const only = process.env.ONLY && process.env.ONLY.split(',');
    for (const lang of LANGS) {
      if (part('tall/h-' + lang)) await tallAt('h-' + lang, 740, 360, lang, only);
      if (part('tall/i-' + lang)) await tallAt('i-' + lang, 390, 844, lang, only);
    }
    if (part('tall/hand')) await tallByHand();
  }

  // ----- the wishes: the chip with everything that can stand beside it, every text of it, the hearts; and by hand -----
  // a city whose houses have never had a park, saving for its zoo, with a wish of that kind (and two troubles)
  const WISH = (troubles) => `${PUT} city.told = {}; monthDisasters = () => {}; for (const q of city.buildings.filter((b) => ['amusement', 'zoo', 'tvTower', 'park'].includes(b.type))) removeBuilding(q); setGoal({ type: 'zoo', up: 0 });
    for (const b of city.buildings) { delete b.had; b.builtAt = 0; } city.money = 31000; city.pops = []; city.emptyMonths = 0; city.debtMonths = 0; run.happyDirty = true; refreshStats(); updateLinks(); wishState().now = null; city.wishes.last = 'smoke'; city.wishes.next = 1e9; troubles = () => []; askWish(); troubles = TROUBLES0;
    ${troubles ? `near(city.buildings.slice()).slice(0, 6).forEach((b) => { b.damaged = b.wet = true; }); city.money = -640; city.debtMonths = 1; city.told = Object.fromEntries(['debt', 'loss', 'burned', 'damaged', 'leaving', 'empty', 'helped'].map((k) => [k, { at: 1e6, on: true }])); refreshStats();` : ''}`;
  const wishCity = async (lang, troubles) => { await open('city', lang); await ev(`(() => { window.TROUBLES0 = troubles; ${WISH(troubles)} Renderer.centerOn(...((w) => [w.x, w.y])(city.wishes.now || { x: 20, y: 20 })); })()`); await sleep(700); if (await ev(`!city.wishes.now || city.wishes.now.kind !== 'park' || document.getElementById('wish').hidden`)) fail('no wish for a park to show'); };
  const wishesAt = async (p, w, h, lang) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    await wishCity(lang, true);
    await take(p + '-troubles');
    if (await ev(`document.querySelectorAll('.wayChip').length < 2 || !document.querySelector('#steps .goal')`)) fail(p + ': two signs, the goal and the wish are not all there');
    await ev(`Hud.showBanner(tr('The water has gone down. Nothing was damaged!'))`);
    await sleep(500);
    if (await ev(`(() => { const a = document.getElementById('banner').getBoundingClientRect(); return ['wish', 'steps', 'alerts'].some((id) => { const b = document.getElementById(id).getBoundingClientRect(); return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }); })()`)) fail(p + ': the banner covers something');
    await take(p + '-banner');
    await wishCity(lang, false);
    await take(p + '-wish');
    await ev(`city.wishes.now.shut = true`);
    await sleep(400);
    await take(p + '-folded');
    await ev(`delete city.wishes.now.shut`);
    await sleep(400);
    await ev(`document.querySelector('#wish .ask').click()`);
    await sleep(600);
    if (await ev(`Toolbar.tool !== 'park'`)) fail(p + ': the tap does not pick the park');
    await take(p + '-tool');
    await ev(`(() => { const w = city.wishes.now, at = wishSpot('park', wishLeft(w)); placeBuilding('park', at.x, at.y); Toolbar.pick(null); for (const b of wishLeft(w)) if (!effectMaps.park[idx(b.x, b.y)]) { const q = wishSpot('park', [b]); if (q) placeBuilding('park', q.x, q.y); } refreshStats(); })()`);
    await sleep(500);
    await take(p + '-met');
    await ev(`(() => { monthStep(); refreshStats(); })()`);
    await sleep(900);
    await take(p + '-thanks');
    await ev(`closeCards(); People.open()`);
    await sleep(300);
    await ev(`document.getElementById('people').scrollTop = 1e4`);
    if (await ev(`!document.getElementById('people').textContent.includes(tr('Good news travels'))`)) fail(p + ': no good news on the People card');
    await take(p + '-people');
    // every wish there is, its words and its thanks
    await ev(`closeCards()`);
    const all = await ev(`(() => { const out = []; for (const k of WISHES) { const t = typeof k.face === 'object' ? Object.keys(k.face) : [{ fire: 'fireStation', smoke: 'factory', festival: 'hall' }[k.id] || k.id];
      for (const q of t) { const type = q.replace(/\\d$/, ''), up = /\\d$/.test(q) ? +q.slice(-1) : k.id === 'full' ? 1 : 0; out.push([k.id, type, up]); } } return out; })()`);
    for (const [kind, type, up] of all) {
      await ev(`(() => { const b = city.buildings.find((q) => q.type === '${type}'); city.wishes.now = { kind: '${kind}', type: '${type}', up: ${up}, b: '${kind}' === 'big' || !b ? 0 : b.id, from: city.buildings.filter((q) => q.type === 'house').slice(0, 12).map((q) => q.id), at: city.month, pay: 1000, x: 20, y: 20 }; window.LAST = city.wishes.now; })()`);
      await sleep(330);
      await take(p + '-say-' + kind + '-' + type + up, { quiet: true });
      await ev(`GameEvents.emit('wishDone', { wish: LAST, pay: 1000, homes: [] }); city.wishes.now = null`);
      await sleep(330);
      await take(p + '-thanks-' + kind + '-' + type + up, { quiet: true });
      await ev(`document.querySelector('#wish .x').click()`);
    }
  };
  const wishesByHand = async (touch) => {
    const press = touch ? tap : click, p = touch ? 'q-touch' : 'q-mouse';
    if (touch) await phone(740, 360); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    await menu('en');
    await wishCity('en', false);
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail(p + ': ' + what + ' (' + JSON.stringify(got) + ')'); else log(p + ': ' + what); };
    const on = async (sel) => { await press(...await ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); await sleep(350); };
    const spent = `JSON.stringify([city.money, city.tax, city.buildings.length, Toolbar.tool])`;
    await is('one house asks on the map', `(Wishes.signs(null) || { list: [] }).list.length === 1`);
    await on('#wish .x');
    await is('✖ folds it', `!!document.querySelector('#wish .fold') && city.wishes.now.shut === true && !Wishes.signs(null)`);
    const was = await ev(spent);
    await key('Enter', 'Enter');
    await sleep(200);
    await is('Enter does not press it', `!!document.querySelector('#wish .fold')`);
    await on('#wish .fold');
    await is('a tap brings it back', `!!document.querySelector('#wish .ask')`);
    await key(' ', 'Space'); await key('Enter', 'Enter'); await key(' ', 'Space');
    await ev(`run.speed = 0`);
    await sleep(200);
    await is('Enter and Space spend nothing and pick nothing', spent, was);
    await on('#wish .ask');
    await is('a tap on it picks the park and goes to the place', `Toolbar.tool === 'park' && Math.abs(Renderer.screenToMap(innerWidth / 2, innerHeight / 2).u - wishSpot('park', wishLeft(city.wishes.now)).x) < 6`);
    await is('and marks every house that waits', `Wishes.signs('park').list.length === wishLeft(city.wishes.now).length`);
    const xy = await ev(`(() => { const s = wishSpot('park', wishLeft(city.wishes.now)); return Renderer.mapToScreen(s.x + 0.5, s.y + 0.5); })()`);
    const n = await ev(`wishLeft(city.wishes.now).length`);
    if (!touch) await ev(`Input.handlers.hover(${xy[0]}, ${xy[1]})`);
    await press(xy[0], xy[1]);
    await sleep(500);
    await is('a park there helps', `wishLeft(city.wishes.now).length < ${n}`);
    await ev(`(() => { for (const b of wishLeft(city.wishes.now)) if (!effectMaps.park[idx(b.x, b.y)]) { const q = wishSpot('park', [b]); if (q) placeBuilding('park', q.x, q.y); } Toolbar.pick(null); refreshStats(); window.HAD = city.money; window.PAY = city.wishes.now.pay; })()`);
    await sleep(400);
    await is('the chip says that it is done', `document.getElementById('wish').classList.contains('met')`);
    await ev(`(() => { window.PAID = 0; GameEvents.on('wishDone', (e) => { PAID = e.pay; }); monthStep(); refreshStats(); })()`);
    await sleep(500);
    await is('the month ends: the thanks and the money', `PAID === PAY && document.getElementById('wish').classList.contains('done') && !city.wishes.now`);
    await take(p + '-hearts');
    await ev(`Info.open(city.buildings[0])`);
    await sleep(300);
    await is('a card hides it', `getComputedStyle(document.getElementById('wish')).display === 'none'`);
    await ev(`closeCards()`);
    await sleep(8200);
    await is('and later it goes', `document.getElementById('wish').hidden`);
    // the other ways a tap leads: a building's card, a ghost, the Next title card
    const wish = (js) => ev(`(() => { wishState().now = Object.assign({ from: city.buildings.filter((q) => q.type === 'house').slice(0, 8).map((q) => q.id), at: city.month, pay: 100, x: 9, y: 9, b: 0, up: 0 }, (${js})); })()`);
    await wish(`((b) => ({ kind: 'nicer', type: 'shop', up: 1, b: b.id }))(window.T = city.buildings.find((q) => q.type === 'shop' && !q.up))`);
    await sleep(400);
    await on('#wish .ask');
    await is('a better shop: its card', `Info.building === T`);
    await ev(`closeCards(); city.money = 1e6; const h0 = standing('hall'); if (h0) removeBuilding(h0)`);
    await wish(`{ kind: 'big', type: 'hall', up: 0 }`);
    await sleep(400);
    await on('#wish .ask');
    await is('a hall: its ghost waits for ✔', `!!pending && pending.type === 'hall' && !taken('hall')`);
    await take(p + '-ghost');
    await on('#placeNo');
    await ev(`city.money = 500; delete city.goal; if (city.milestone > 3) city.milestone = 3`);
    await wish(`{ kind: 'big', type: 'zoo', up: 0 }`);
    await sleep(400);
    await on('#wish .ask');
    await is('a zoo that is too dear: the Next title card', `Title.isOpen`);
    await ev(`closeCards(); pauseGame()`);
    await sleep(300);
    await is('a dialog hides it', `getComputedStyle(document.getElementById('wish')).visibility === 'hidden'`);
    await ev(`resume(); run.speed = 0`);
  };
  if (SETS.includes('wishes')) {
    for (const lang of LANGS) {
      if (part('wishes/x-' + lang)) await wishesAt('x-' + lang, 740, 360, lang);
      if (part('wishes/y-' + lang)) await wishesAt('y-' + lang, 390, 844, lang);
    }
    if (part('wishes/z-ru')) await wishesAt('z-ru', 844, 390, 'ru');
    if (part('wishes/d-en')) await wishesAt('d-en', 1366, 800, 'en');
    if (part('wishes/mouse')) await wishesByHand(false);
    if (part('wishes/touch')) await wishesByHand(true);
  }

  // ----- the festivals: the hall's card in every state, the three on the map, the People card; and by hand -----
  const FEST = `city.told = {}; monthDisasters = () => {}; delete city.festival; city.floodNext = null; for (const b of city.buildings) { b.fire = 0; b.damaged = false; b.closed = false; } wishState().now = null; city.wishes.next = 1e9; city.money = 2e5; run.happyDirty = true; refreshStats();`;
  const festivalsAt = async (p, w, h, lang) => {
    await phone(w, h);
    await menu(lang);
    const hall = async (name, js) => { await ev(`(() => { closeCards(); ${js} refreshStats(); Info.open(standing('hall')); })()`); await sleep(350); await take(p + '-' + name, { fits: true });
      if (h < 500) { await ev(`document.querySelector('#info .festBtn').click()`); await sleep(250); await take(p + '-' + name + '-fests', { fits: true }); } };
    await open('town', lang);
    await ev(`(() => { ${FEST} })()`);
    await hall('town', '');
    await hall('town-poor', 'city.money = 400;');
    // the hall with its longest table: the next level of it in a Metropolis
    await open('metropolis', lang);
    await ev(`(() => { ${FEST} standing('hall').up = 1; run.happyDirty = true; })()`);
    await hall('metropolis', '');
    await hall('metropolis-poor', 'city.money = 9000;');
    await hall('rest', "city.festival = { kind: 'fair', b: standing('hall').id, from: city.month - FEST_MONTHS, came: 9, over: true };");
    await ev(`delete city.festival; city.money = 2e5; closeCards(); People.open()`);
    await sleep(300);
    if (await ev(`freeHomes().open >= 2 * city.stats.draw && !document.querySelector('#people [data-act="hall"]') && !document.querySelector('#people .lead.bad')`)) fail(p + ': the People card does not tell of a festival');
    await take(p + '-people');
    for (const id of ['fair', 'show', 'concert', 'games', 'cityDay']) {
      if (id === 'show' || id === 'games') await ev(`for (const b of city.buildings) if (b.type === '${id === 'show' ? 'school' : 'stadium'}') b.up = 1; run.happyDirty = true; refreshStats()`);
      await ev(`(() => { delete city.festival; city.money = 2e5; closeCards(); holdFestival('${id}'); Renderer.cam.zoom = 1.1; Festivals.onHeld(run.byId.get(city.festival.b)); run.time += 7.4; })()`);
      await sleep(500);
      await take(p + '-map-' + id);
      if (id !== 'fair' && id !== 'concert') await hall('now-' + id, '');
    }
    await ev(`(() => { closeCards(); city.month += FEST_MONTHS; festivalMonth(120); refreshStats(); })()`);
    await sleep(900);
    await take(p + '-over');
  };
  const festivalsByHand = async (touch) => {
    const press = touch ? tap : click, p = touch ? 'l-touch' : 'l-mouse';
    if (touch) await phone(740, 360); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    await menu('en');
    await open('metropolis', 'en');
    await ev(`(() => { ${FEST} })()`);
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail(p + ': ' + what + ' (' + JSON.stringify(got) + ')'); else log(p + ': ' + what); };
    const on = async (sel) => { await press(...await ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); await sleep(400); };
    await ev(`People.open()`);
    await sleep(300);
    await on('#people [data-act="hall"]');
    await is('the People card leads to the hall', `!!Info.building && Info.building.type === 'hall'`);
    const was = await ev(`JSON.stringify([city.money, city.festival || null])`);
    await key(' ', 'Space'); await key('Enter', 'Enter'); await key(' ', 'Space');
    await ev(`run.speed = 0`);
    await sleep(200);
    await is('Space and Enter hold no festival', `JSON.stringify([city.money, city.festival || null])`, was);
    if (await ev(`Info.building === null`)) await ev(`Info.open(standing('hall'))`);
    const cost = await ev(`festivalPrice(festivalKind('concert'))`), had = await ev(`city.money`), drew = await ev(`city.stats.draw`);
    await on('#info [data-act="fest:concert"]');
    await is('one tap holds the concert', `!!festivalNow() && city.festival.kind === 'concert' && city.money === ${had - cost}`);
    await is('it brings more people', `city.stats.draw === ${drew} + festivalKind('concert').draw`);
    await is('the map goes to the stadium, the card makes room', `(() => { const b = run.byId.get(city.festival.b), c = Renderer.screenToMap(innerWidth / 2, innerHeight / 2); return b.type === 'stadium' && Math.hypot(c.u - b.x - 1.5, c.v - b.y - 1.5) < 3 && Info.building === null; })()`);
    await take(p + '-concert');
    await ev(`Info.open(standing('hall'), true)`);
    await sleep(300);
    await is('no second one beside it', `!document.querySelector('#info [data-act^="fest:"]')`);
    await ev(`(() => { for (let k = 0; k < FEST_MONTHS; k++) monthStep(); refreshStats(); Info.refresh(); })()`);
    await sleep(400);
    await is('after its months the city rests', `!festivalNow() && [...document.querySelectorAll('#info [data-act^="fest:"]')].every((b) => b.disabled)`);
  };
  if (SETS.includes('festivals')) {
    for (const lang of LANGS) {
      if (part('festivals/j-' + lang)) await festivalsAt('j-' + lang, 740, 360, lang);
      if (part('festivals/k-' + lang)) await festivalsAt('k-' + lang, 390, 844, lang);
    }
    if (part('festivals/mouse')) await festivalsByHand(false);
    if (part('festivals/touch')) await festivalsByHand(true);
  }

  // ----- session S6: the five stars -----
  // every kind of map and level with its longest figures
  const RECORDS = `JSON.stringify(Object.fromEntries(MAP_KINDS.map((k, i) => [k, Object.fromEntries(DIFFICULTY_ORDER.map((d, j) => [d, Object.assign(Object.fromEntries(MILESTONES.slice(1, (i + j) % 3 === 2 ? 4 : 7).map((m, n) => [m.id, [5, 23, 71, 143, 227, 347][n] + j])), { maxPop: 21433 }, (i + j) % 3 === 2 ? {} : { stars: 1 + (i + j) % 5, helped: { capital: 1 } })]))])))`;
  // the five as they are to be shown: [met, stop] of each
  const five = (list) => `starStates = () => { const lim = DIFFICULTY[city.difficulty].stars; return ${JSON.stringify(list)}.map(([now, met, stop], i) => ({ star: STARS[i], now, met: !!met, stop: stop || '', need: [lim.fast, STAR_HAPPY, STAR_TREES, STAR_SAFE_MONTHS, lim.rich][i] })); }`;
  const STATES = {
    none: [[239, 0, 'late'], [79, 0], [124, 0], [0, 0], [-12480, 0, 'tax']],
    some: [[211, 1], [88, 1], [377, 0], [44, 0], [23870, 0]],
    all: [[211, 1], [93, 1], [1402, 1], [60, 1], [124400, 1]],
    helped: [[299, 0, 'helped'], [88, 1], [377, 0], [44, 0], [23870, 0, 'helped']]
  };
  const starsAt = async (p, w, h, lang) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    for (const [name, recs] of [['records', RECORDS], ['record', `'{"river":{"medium":{"village":5,"maxPop":77}}}'`]]) {
      await ev(`localStorage.setItem(RECORDS_KEY, ${recs}); Screens.renderMenu(); document.getElementById('records').scrollIntoView({ block: 'start' })`);
      await sleep(300);
      await take(p + '-' + name);
      if (await ev(`(() => { const a = document.getElementById('menu'); return a.scrollWidth > a.clientWidth + 1; })()`)) fail(p + '-' + name + ': the table is wider than the menu');
    }
    await ev(`localStorage.removeItem(RECORDS_KEY)`);
    for (const stage of ['metropolis', 'capital']) {
      await open('metropolis', lang);
      if (stage === 'capital') await ev(`city.milestone = 6; city.titledAt[6] = city.month`);
      for (const name in STATES) {
        await ev(`closeCards(); ${five(STATES[name])}; city.stars = { held: starStates().filter((s) => s.met).map((s) => s.star.id), told: {} }; city.month++; Hud.refresh(); Title.open('stars')`);
        await sleep(300);
        await take(p + '-' + stage + '-' + name, { fits: true });
        if (name !== 'none' && name !== 'all') continue;
        await ev(`closeCards(); GameEvents.emit('${name === 'all' ? 'star' : 'starLost'}', { star: STARS[3], n: 4 })`);
        await sleep(500);
        await take(p + '-' + stage + '-' + name + '-told');
        if (stage === 'capital' && await ev(`(document.querySelector('#steps .goal') === null || document.getElementById('steps').hidden) !== ${name === 'all'}`)) fail(p + ': the line of the next star, ' + name);
      }
      await ev(`Title.open('title')`);
      await sleep(300);
      await take(p + '-' + stage + '-title', { fits: true });
    }
    await ev(`closeCards(); Screens.showMilestone({ index: 5, months: 211, record: { best: 211, isNew: true } })`);
    await sleep(400);
    await take(p + '-dialog');
    await ev(`Screens.showCapital({ index: 6, months: 281, record: { best: 281, isNew: true } }); document.getElementById('overlay').click()`);
    await sleep(500);
    await take(p + '-end');
    if (await ev(`(() => { const b = document.getElementById('capContinue').getBoundingClientRect(); return b.bottom > innerHeight; })()`)) fail(p + '-end: its button is below the screen');
  };
  // by hand: from the title to the stars and back, each star to its place, a cell of the records
  const starsByHand = async (finger) => {
    if (finger) await phone(390, 844); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    const press = finger ? tap : click, p = 'stars ' + (finger ? 'finger' : 'mouse');
    const is = async (text, js) => { const r = await ev(js); if (r === true) log(p + ': ' + text); else fail(p + ': ' + text + ' (' + JSON.stringify(r) + ')'); };
    const on = async (css) => { const at = await ev(`(() => { const e = document.querySelector(${JSON.stringify(css)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (!at) { fail(p + ': no ' + css); return; } await press(at[0], at[1]); await sleep(350); };
    await menu('en');
    await ev(`localStorage.setItem(RECORDS_KEY, ${RECORDS}); Screens.renderMenu()`);
    await on('#recordCells [data-record="plain hard"]');
    await is('a tap on a city of the records shows its figures', `/Plain · Hard/i.test(document.getElementById('recordName').textContent) && document.querySelectorAll('#recordList li').length === Object.keys(Storage.records().plain.hard).filter((k) => k !== 'helped').length`);
    await ev(`localStorage.removeItem(RECORDS_KEY)`);
    await open('metropolis', 'en');
    await on('#msBtn');
    await is('the title opens the next title', `Title.isOpen && !document.querySelector('#title .star')`);
    await on('#title .turn');
    await is('its button turns the card to the five stars', `document.querySelectorAll('#title .star').length === 5`);
    const was = await ev(`JSON.stringify([city.money, city.buildings.length])`);
    await key(' ', 'Space'); await key('Enter', 'Enter');
    await ev(`run.speed = 0`);
    await is('a key presses none of them', `Title.isOpen && JSON.stringify([city.money, city.buildings.length]) === ${JSON.stringify(was)}`);
    await on('#title [data-star="green"]');
    await is('Green puts the trees in the hand', `Toolbar.tool === 'trees' && !Title.isOpen`);
    for (const [id, text, js] of [['happy', 'Happy opens the residents', `People.isOpen`], ['rich', 'Rich opens the budget', `Budget.isOpen`], ['safe', 'Safe puts a station or a wall in the hand', `['fireStation', 'embankment'].includes(Toolbar.tool)`]]) {
      await ev(`Toolbar.pick(null); closeCards(); Title.open('stars')`);
      await sleep(200);
      await on('#title [data-star="' + id + '"]');
      await is(text, js);
    }
    await ev(`Toolbar.pick(null); closeCards(); city.milestone = 6; city.titledAt[6] = city.month; ${five(STATES.some)}; run.rev++; Hud.refresh()`);
    await sleep(500);
    await is('a Capital sees its next star under the bar', `/Next star/.test(document.getElementById('steps').textContent)`);
    await on('#steps .goal');
    await is('a tap on it opens the stars', `document.querySelectorAll('#title .star').length === 5`);
  };
  if (SETS.includes('stars')) {
    if (part('stars/v-en')) await starsAt('v-en', 1366, 800, 'en');
    for (const lang of LANGS) {
      if (part('stars/s-' + lang)) await starsAt('s-' + lang, 740, 360, lang);
      if (part('stars/p-' + lang)) await starsAt('p-' + lang, 390, 844, lang);
    }
    if (part('stars/mouse')) await starsByHand(false);
    if (part('stars/touch')) await starsByHand(true);
  }

  // ----- session G2: the World Fair, the Old Town Square, the residents' money box -----
  // the bot's last city as a Metropolis again, whose fair is as asked: `halls` open, or none at all (null)
  const FAIR = (halls) => `closeCards(); Toolbar.pick(null); monthDisasters = () => {}; city.milestone = 5; delete city.titledAt[6]; city.flood = null; city.stalled = 0; delete city.goal; delete city.box; city.money = 260000;
    city.told = Object.fromEntries(['debt', 'loss', 'burned', 'damaged', 'leaving', 'empty', 'helped', 'rising'].map((k) => [k, { at: 1e6, on: true }]));
    for (const b of city.buildings) { b.damaged = false; b.fire = 0; } let F = standing('worldFair') || city.buildings.find((b) => b.type === 'worldFair');
    if (${!!halls} && !F) { for (const t of ['worldFair']) { const at = bestLot(t) || clearingFor(t); F = hasLot(t) ? placeBuilding(t, at.x, at.y) : placeCleared(t, at.x, at.y); } }
    if (F) { F.ruin = F.closed = false; delete F.gone; delete F.fresh; F.builtAt = 0; F.halls = ${JSON.stringify(halls || [])}; F.up = F.halls.length; F.level = 0; }
    if (${!halls} && F) removeBuilding(F); run.linksDirty = run.happyDirty = true; run.rev++; refreshStats();`;
  const show = `refreshStats(); Hud.refresh(); Hud.update(); Steps.refresh();`;
  // six buildings of every free place taken: no lot of 6 × 2 is left
  const FULL = `for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x += 4) { const i = idx(x, y); if (!run.occ[i] && !city.road[i] && city.terrain[i] !== T_WATER) { city.terrain[i] = T_GRASS; const b = placeBuilding('house', x, y); if (b) { b.builtAt = 0; b.residents = 3; } } } run.rev++; refreshStats();`;
  const FAIRS = {
    card0: [[], `Info.open(F)`], card2: [['machines', 'guests'], `Info.open(F)`],
    picked: [['machines'], `Info.open(F); document.querySelector('#info .hallTile:not(.open):not(.few)').click()`],
    poor: [['machines'], `city.money = 4000; Info.open(F); document.querySelector('#info .hallTile:not(.open):not(.few)').click()`],
    few: [[], `city.stats.halls.gardens = 1; const was = countSights; Info.open(F); (document.querySelector('#info .hallTile.few') || document.querySelector('#info .hallTile')).click()`],
    fresh: [['machines'], `openHall(F, hallsLeft(F)[0].id); refreshStats(); Info.open(F)`],
    all6: [['machines', 'ideas', 'guests', 'towers', 'shores', 'gardens'], `Info.open(F)`],
    closed: [['machines', 'ideas'], `closeBuilding(F); refreshStats(); Info.open(F)`],
    ruin: [['machines', 'ideas'], `burnDown(F); refreshStats(); Info.open(F)`],
    title: [null, `Title.open()`], titlePoor: [null, `city.money = 3000; city.box = 7000; Title.open()`], titleGrounds: [['machines'], `city.money = 9000; city.box = 12000; Title.open()`],
    titleFull: [null, `${FULL} Title.open()`], titleHall: [['machines'], `Title.open()`],
    goalBox: [null, `city.money = 900; city.box = 8000; setGoal({ type: 'worldFair', up: 3 }); ${show}`], goalNone: [null, `city.money = 900; city.box = 8000; ${show}`],
    goalStall: [null, `city.money = 900; city.box = 8000; city.stalled = 9; stallNow = () => ({ kind: 'empty', tool: 'factory', n: 2400 }); ${show}`], goalReady: [null, `setGoal({ type: 'worldFair', up: 3 }); ${show}`],
    boxSaid: [null, `city.money = 900; city.box = 5000; ${show} GameEvents.emit('box', { each: 5000 })`],
    people: [['machines'], `People.open()`]
  };
  const fairAt = async (p, w, h, lang) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    await open('late', lang);
    const only = process.env.ONLY && process.env.ONLY.split(',');
    const see = async (js) => { const r = await ev(`(() => { WayOut.watch = () => {}; run.speed = 0; ${js}; return 0; })()`); if (r) fail(p + ': ' + r); await sleep(450); };
    // on the map
    for (const [name, halls, js] of [['map0', [], ''], ['map1', ['machines'], ''], ['map3', ['machines', 'guests', 'towers'], ''], ['map6', ['machines', 'ideas', 'guests', 'towers', 'shores', 'gardens'], ''],
      ['mapClosed', ['machines', 'guests', 'towers'], 'closeBuilding(F);'], ['mapFire', ['machines', 'guests', 'towers'], 'F.fire = 3;'], ['mapRuin', ['machines', 'guests'], 'burnDown(F);']]) {
      if (only && !only.includes(name)) continue;
      await see(`${FAIR(halls)} ${js} ${show} Renderer.centerOn(F.x + 3, F.y + 1, 1.3)`);
      await take(p + '-' + name);
    }
    for (const name in FAIRS) {
      if (only && !only.includes(name)) continue;
      await open('late', lang);
      await see(`${FAIR(FAIRS[name][0])} ${FAIRS[name][1]}`);
      await take(p + '-' + name, { fits: !/goal|Said|people/.test(name) });
    }
    if (!only || only.includes('clear')) {
      await open('late', lang);
      await see(`${FAIR(null)} ${FULL} Title.onPlace({ type: 'worldFair', x: clearingFor('worldFair').x, y: clearingFor('worldFair').y, clear: true })`);
      await sleep(400);
      await take(p + '-clear');
    }
    if (!only || only.includes('square')) {
      const SQUARE = `const s = standing('oldTown'); if (s) removeBuilding(s); refreshStats(); let best = null, n = -1; for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (placeCheck('oldTown', x, y).ok && ghostOn('oldTown', x, y).ok) { const q = squareHomes(x, y).lived; if (q > n) { n = q; best = [x, y]; } }`;
      await open('bigcity', lang);
      await see(`closeCards(); city.money = 90000; ${SQUARE} Title.onPlace({ type: 'oldTown', x: best[0], y: best[1] })`);
      await sleep(400);
      await take(p + '-squareGhost');
      await see(`Toolbar.pick(null); pending = null; const b = placeBuilding('oldTown', best[0], best[1]); refreshStats(); Info.open(b)`.replace('Toolbar.pick', SQUARE + ' Toolbar.pick'));
      await take(p + '-square', { fits: true });
      await see(`const s = standing('oldTown'); s.builtAt = 0; run.happyDirty = true; refreshStats(); const h = squareHomes(s.x, s.y).homes.find((q) => q.level === TOWER_LEVEL - 2) || squareHomes(s.x, s.y).homes[0]; closeCards(); Info.open(h)`);
      await take(p + '-squareHouse', { fits: true });
    }
  };
  const fairByHand = async (finger) => {
    if (finger) await phone(740, 360); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    const press = finger ? tap : click, p = 'fair ' + (finger ? 'finger' : 'mouse');
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail(p + ': ' + what + ' (' + JSON.stringify(got) + ')'); else log(p + ': ' + what); };
    const on = async (sel) => { await press(...await ev(`(() => { const e = document.querySelector('${sel}'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); await sleep(300); };
    await menu('en');
    await open('late', 'en');
    await ev(`(() => { WayOut.watch = () => {}; run.speed = 0; ${FAIR(['machines'])} window.F = F; Info.open(F); })()`);
    await sleep(400);
    await is('the card shows six halls and picks none', `document.querySelectorAll('#info .hallTile').length === 6 && !document.querySelector('#info .picked') && document.querySelectorAll('#info .hallTile.best').length === 1`);
    await on('#info .hallTile.best');
    await is('a tap picks one and opens nothing yet', `!!document.querySelector('#info .picked') && F.halls.length === 1 && city.money === 260000`);
    await key(' ', 'Space'); await key('Enter', 'Enter');
    await ev(`run.speed = 0`);
    await is('no key opens it', `F.halls.length === 1 && city.money === 260000`);
    if (await ev(`!Info.building`)) { await ev(`Info.open(F)`); await sleep(200); }
    if (await ev(`!document.querySelector('#info .picked')`)) await on('#info .hallTile.best');
    await on('#info [data-act="openHall"]');
    await is('its button opens it, for the price of the second hall', `F.halls.length === 2 && city.money === 260000 - FAIR_PRICES[1]`);
    await on('#info [data-act="undoHall"]');
    await is('Undo gives all of it back', `F.halls.length === 1 && city.money === 260000`);
    // no lot is free: the card, the ghost, ✔, Undo
    await open('late', 'en');
    await ev(`(() => { WayOut.watch = () => {}; run.speed = 0; ${FAIR(null)} ${FULL} city.money = 300000; Title.open(); window.N = city.buildings.length; })()`);
    await sleep(400);
    await on('#title .proj[data-k="1"]');
    await sleep(500);
    await is('the project shows the lot that must be cleared, and pulls nothing down', `!!pending && pending.clear && city.buildings.length === N && city.money === 300000 && document.getElementById('confirmBar').classList.contains('said')`);
    await on('#placeNo');
    await is('✖ leaves everything', `!pending && city.buildings.length === N && city.money === 300000`);
    await ev(`Toolbar.pick('worldFair')`);
    await sleep(400);
    await is('the tool in the bar shows the same lot', `!!pending && pending.clear`);
    await on('#placeOk');
    await sleep(300);
    await is('✔ builds it there', `!!city.buildings.find((b) => b.type === 'worldFair') && city.buildings.length < N + 1`);
    await ev(`closeCards(); Info.open(city.buildings.find((b) => b.type === 'worldFair'))`);
    await sleep(300);
    await on('#info [data-act="demolish"]');
    await is('Undo puts the homes back, and the money', `city.buildings.length === N && city.money === 300000`);
  };
  if (SETS.includes('fair')) {
    if (part('fair/f-en')) await fairAt('fair-l-en', 1366, 800, 'en');
    for (const lang of LANGS) {
      if (part('fair/s-' + lang)) await fairAt('fair-s-' + lang, 740, 360, lang);
      if (part('fair/p-' + lang)) await fairAt('fair-p-' + lang, 390, 844, lang);
    }
    if (part('fair/mouse')) await fairByHand(false);
    if (part('fair/touch')) await fairByHand(true);
  }

  // ----- session G3: the Central Station, one percent of tax, what can be upgraded -----
  // the bot's last city as a Metropolis again with a station whose trains are as asked, and so many free jobs (null: as they are)
  const TRAINS = (kind, free = null) => FAIR(['machines', 'guests', 'towers']) + ` let S = standing('station') || city.buildings.find((b) => b.type === 'station');
    if (!S) { const at = bestLot('station') || clearingFor('station'); S = hasLot('station') ? placeBuilding('station', at.x, at.y) : placeCleared('station', at.x, at.y); }
    S.closed = S.ruin = false; S.builtAt = 0; delete S.gone; ${kind === 'day' ? "city.trains = 'day';" : 'delete city.trains;'} run.linksDirty = run.happyDirty = true; refreshStats(); ${free === null ? '' : 'freeJobs = () => ' + free + ';'} run.happyDirty = true; run.rev++; refreshStats();`;
  const SHOWN = {
    live: ['live', null, 'Info.open(S)'], day: ['day', null, 'Info.open(S)'], none: ['live', 40, 'Info.open(S)'], full: ['day', 3400, 'Info.open(S)'],
    homes: ['live', null, 'homesShort = () => true; Info.open(S)'], fresh: ['live', null, 'S.builtAt = city.month; Info.open(S)'], shut: ['live', null, 'closeBuilding(S); refreshStats(); Info.open(S)'],
    budget: ['day', null, 'Budget.open()'], budgetTax: ['day', null, "for (const h of city.buildings) if (h.type === 'house' && h.id % 2) h.residents = Math.round(h.residents * 0.2); city.tax = 14; city.milestone = 5; city.money = 400000; homesHeld = () => 38; run.happyDirty = true; refreshStats(); Budget.open()"],
    budgetShow: ['day', null, "city.festival = { kind: 'show', b: standing('school').id, from: city.month - 1, came: 0 }; for (const s of city.buildings) if (s.type === 'school') s.up = 1; run.happyDirty = true; refreshStats(); monthStep(); refreshStats(); Budget.open()"],
    peopleTax: ['day', null, 'for (const h of city.buildings) if (h.type === "house" && h.id % 2) h.residents = Math.round(h.residents * 0.2); city.tax = 14; run.happyDirty = true; refreshStats(); People.open()'],
    title: ['live', null, 'Title.open()'], upgrades: ['live', null, 'Upgrades.open()'], upgradesPoor: ['live', null, 'city.money = 900; Upgrades.open()'], upgradesNone: ['live', null, 'upgradable = () => []; Upgrades.open()']
  };
  const stationAt = async (p, w, h, lang) => {
    if (w > 1000) await desktop(w, h); else await phone(w, h);
    await menu(lang);
    const only = process.env.ONLY && process.env.ONLY.split(',');
    const see = async (js, ms = 450) => { const r = await ev(`(() => { WayOut.watch = () => {}; run.speed = 0; ${js}; return 0; })()`); if (r) fail(p + ': ' + r); await sleep(ms); };
    await open('late', lang);
    for (const [name, kind, time] of [['mapLive', 'live', 3], ['mapDay', 'day', 3], ['mapOut', 'day', 17.6], ['mapIn', 'live', 24.4]]) {
      if (only && !only.includes(name)) continue;
      await see(`${TRAINS(kind)} run.time = 2600 + ${time}; Renderer.centerOn(S.x + 2, S.y + 1, 1.6)`);
      await take(p + '-' + name);
    }
    for (const name in SHOWN) {
      if (only && !only.includes(name)) continue;
      await open('late', lang);
      const [kind, free, js] = SHOWN[name];
      await see(`${TRAINS(kind, free)} ${js}`, /upgrades/.test(name) ? 1500 : 450);
      await take(p + '-' + name, { fits: !/people|budget|title/.test(name) });
    }
    if (!only || only.includes('ghost')) {
      await open('late', lang);
      await see(`${TRAINS('live')} removeBuilding(S); refreshStats(); const at = bestLot('station') || clearingFor('station'); Title.onPlace({ type: 'station', x: at.x, y: at.y, clear: !hasLot('station') })`);
      await take(p + '-ghost');
    }
    // the levels a city has before that: the list of a Town, of a City
    for (const stage of ['town', 'city', 'bigcity']) {
      if (only && !only.includes('up-' + stage)) continue;
      await open(stage, lang);
      await see('closeCards(); Upgrades.open()', 1500);
      await take(p + '-up-' + stage, { fits: true });
    }
  };
  const stationByHand = async (finger) => {
    if (finger) await phone(390, 844); else { await desktop(1366, 800); await send('Emulation.setEmitTouchEventsForMouse', { enabled: false }); }
    const press = finger ? tap : click, p = 'station ' + (finger ? 'finger' : 'mouse');
    const is = async (what, js, want = true) => { const got = await ev(js); if (got !== want) fail(p + ': ' + what + ' (' + JSON.stringify(got) + ')'); else log(p + ': ' + what); };
    const on = async (sel) => { await press(...await ev(`(() => { const e = document.querySelector('${sel}'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)); await sleep(300); };
    await menu('en');
    await open('late', 'en');
    await ev(`(() => { WayOut.watch = () => {}; run.speed = 0; ${TRAINS('live')} window.S1 = S; Info.open(S); })()`);
    await sleep(400);
    await is('two trains, the one in use is pressed', `document.querySelectorAll('#info .train').length === 2 && document.querySelector('#info .train.on').dataset.act === 'train:live' && document.querySelectorAll('#info [aria-pressed="true"]').length === 1`);
    const income = await ev('city.stats.draw'), money = await ev('monthBalance()');
    await key(' ', 'Space'); await key('Enter', 'Enter');
    await ev('run.speed = 0');
    await is('no key turns them', 'trainsFor()', 'live');
    if (await ev('!Info.building')) { await ev('Info.open(S1)'); await sleep(200); }
    const says = await ev(`[trainPeople(), trainPay()]`);
    await on('#info .train[data-act="train:day"]');
    await is('a tap turns them: their people come for the day', `trainsFor() === 'day' && document.querySelector('#info .train.on').dataset.act === 'train:day'`);
    await is('and bring what the button said, for the newcomers of the other', `JSON.stringify([city.stats.draw, monthBalance()])`, JSON.stringify([income - says[0], money + says[1]]));
    await is('the picture on the map is the other one', `Scene.lookOf(S1)`, 'stationDay');
    // the list of the levels, from the title's card to the card of a building
    await ev('closeCards(); Title.open()');
    await sleep(300);
    await on('#title .upgrades');
    await sleep(1200);
    await is('the title card opens the list, one card at a time', `Upgrades.isOpen && !Title.isOpen && document.querySelectorAll('#upgrades .up').length > 1`);
    await key('Enter', 'Enter');
    const up = await ev(`upgradeList()[1].b.id`);
    await on('#upgrades .up[data-k="1"]');
    await is('a tap shows the building with its next level', `!!Info.building && Info.building.id === ${up} && !!document.querySelector('#info [data-act="upgrade"]') && !Upgrades.isOpen`);
    // one percent of tax
    await ev('closeCards(); city.tax = 12; run.happyDirty = true; refreshStats(); Budget.open()');
    await sleep(300);
    const left = await ev('monthBalance() + taxStep(-1).month'), draw = await ev('city.stats.draw + taxStep(-1).draw');
    await on('#budget [data-tax="11"]');
    await is('one percent less is set by a tap, and does what it said', `JSON.stringify([city.tax, Math.abs(monthBalance() - (${left})) < 2, city.stats.draw, document.getElementById('taxSlider').value])`, JSON.stringify([11, true, draw, '11']));
    await ev('closeCards(); city.tax = 14; run.happyDirty = true; refreshStats(); People.open()');
    await sleep(300);
    await on('#people [data-act="budget"]');
    await is('the People card names the tax and leads to it', 'Budget.isOpen && !People.isOpen');
  };
  if (SETS.includes('station')) {
    if (part('station/f-en')) await stationAt('station-l-en', 1366, 800, 'en');
    for (const lang of LANGS) {
      if (part('station/s-' + lang)) await stationAt('station-s-' + lang, 740, 360, lang);
      if (part('station/p-' + lang)) await stationAt('station-p-' + lang, 390, 844, lang);
    }
    if (part('station/mouse')) await stationByHand(false);
    if (part('station/touch')) await stationByHand(true);
  }

  // ----- an upright phone: a tall card, an alert and a message, each in its place -----
  const placesAt = async (p, w, h, lang) => {
    await phone(w, h);
    await menu(lang);
    await open('late', lang);
    await ev(`(() => { ${PUT} city.told = Object.fromEntries(['debt', 'loss', 'burned', 'damaged', 'leaving', 'empty', 'helped', 'rising'].map((k) => [k, { at: 1e6, on: true }])); WayOut.watch = () => {}; })()`);
    const cards = { people: `People.open()`, budget: `Budget.open()`, clinic: `Info.open(city.buildings.find((b) => b.type === 'clinic'))`, hall: `Info.open(standing('hall'))`, stars: `Title.open('stars')` };
    // what goes on, and what is said of it
    const cases = {
      flood: ['startFlood(2);', `tr('Closed: no upkeep until it opens again.')`],
      festival: ['', `tr('The street fair is over. The cakes are all eaten!') + ' ' + tr('New residents: {n}.', { n: 1234 })`],
      trouble: ['city.money = -640; city.debtMonths = 1;', `tr('Burnt down in a year: {n}. No fire station is near them.', { n: 12 })`]
    };
    for (const name in cards) for (const c in cases) {
      await ev(`closeCards(); city.flood = null; city.money = 90000; city.debtMonths = 0; run.speed = 0; ${cases[c][0]} run.happyDirty = true; refreshStats(); Hud.refresh(); ${cards[name]}; Hud.showBanner(${cases[c][1]}, true)`);
      await sleep(500);
      if (await ev(`getComputedStyle(document.getElementById('banner')).opacity !== '1' || !document.querySelector('.card:not([hidden])')`)) fail(p + '-' + name + '-' + c + ': the card or the message is not there');
      await take(p + '-' + name + '-' + c);
    }
  };
  if (part('places/s-ru')) await placesAt('places-s-ru', 390, 844, 'ru');
  if (part('places/s-sv')) await placesAt('places-s-sv', 390, 844, 'sv');
  if (part('places/l-en')) await placesAt('places-l-en', 360, 640, 'en');
  if (part('places/l-ru')) await placesAt('places-l-ru', 360, 640, 'ru');
  return fails;
};

// what each group is made of. A new group is one more line here; `part()` in run() asks for the pieces.
const JOBS = {
  tools: ['mouse', 'touch'],
  troubles: LANGS.flatMap((l) => ['t-' + l, 'u-' + l]),
  ways: ['mouse', 'touch'],
  titles: ['mouse', 'touch', ...LANGS.flatMap((l) => (l === 'en' ? ['a-en', 'b-en', 'c-en'] : ['a-' + l, 'b-' + l]))],
  earn: [...(process.env.ONLY ? [] : ['mouse', 'touch']), ...LANGS.flatMap((l) => (l === 'en' ? ['e-en', 'f-en', 'g-en'] : ['e-' + l, 'f-' + l]))],
  tall: [...(process.env.ONLY ? [] : ['hand']), ...LANGS.flatMap((l) => ['h-' + l, 'i-' + l])],
  wishes: ['mouse', 'touch', ...LANGS.flatMap((l) => ['x-' + l, 'y-' + l]), ...(process.env.LANGS ? [] : ['z-ru', 'd-en'])],
  fires: ['mouse', 'touch', 'q-en', 'q-ru', 'r-ru', 'r-sv', 'w-ru'],
  festivals: ['mouse', 'touch', ...LANGS.flatMap((l) => ['j-' + l, 'k-' + l])],
  land: ['n-en', 'm-en', 'm-ru', 'o-ru', 'o-sv', 'mouse', 'touch'],
  stars: ['mouse', 'touch', 'v-en', ...LANGS.flatMap((l) => ['s-' + l, 'p-' + l])],
  fair: [...(process.env.ONLY ? [] : ['mouse', 'touch']), 'f-en', ...LANGS.flatMap((l) => ['s-' + l, 'p-' + l])],
  station: [...(process.env.ONLY ? [] : ['mouse', 'touch']), 'f-en', ...LANGS.flatMap((l) => ['s-' + l, 'p-' + l])],
  places: ['s-ru', 's-sv', 'l-en', 'l-ru']
};

module.exports = async (api) => {
  const saves = {}, t0 = Date.now();
  for (const [name, months] of STAGES) saves[name] = saveAt('careful', 'medium', 3, months).save;
  const jobs = SETS.flatMap((set) => (JOBS[set] ? JOBS[set].map((j) => set + '/' + j) : [set]));
  const all = jobs.length;
  let fails = 0, done = 0;
  const worker = async (t) => {
    for (let job; (job = jobs.shift());) { const n = await run(t, saves, job); fails += n; done++; }     // not `fails += await`: that adds to the sum of before the wait, and another tab's fails are lost
  };
  const tabs = [api];
  while (tabs.length < Math.min(+(process.env.TABS || 6), all)) tabs.push(await api.tab());
  await Promise.all(tabs.map(worker));
  if (done !== all) { fails++; api.log('FAIL only ' + done + ' of ' + all + ' parts were checked'); }
  api.log(all + ' parts in ' + tabs.length + ' tabs, ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (fails) throw new Error('FAIL: ' + fails + ' pictures or taps break the rules');      // tools/cdp.js then ends with exit code 1
  api.log('ok: every target is ' + MIN_TARGET + ' px or more, nothing cut, nothing covered');
};
