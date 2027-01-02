'use strict';

// Starglass — every screen by real taps, at 1280 × 720 (mouse) and 873 × 393 (a phone lying down): opens it, measures it, takes
// a picture. Reports overlapping buttons, cut text, targets under 40 px, text off the screen, undefined and NaN. A steps file:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-tour.js <out-dir> --port 9344 --limit 240
// Which languages: TOUR=en,ru,sv (en when it is not given); in Russian every Latin word left on a screen is a fault.
// PART=1 the screens of mission 1 · PART=2 the campaign and the screens of missions 2 and 3 · PART=3 mission 4, above and below · PART=4 mission 5, the siege (ui-tour-siege.js) · PART=6 mission 6, the sea (tour-sea.js) · PART=gear found things and the shelf (ui-tour-gear.js) (all when it is not given).
// The last line is "TOUR OK" or "TOUR: n faults". Only the rare windows (a meeting, a level, the end) are set up by a script.

const AUDIT = `(() => {
  const bad = [], W = innerWidth, H = innerHeight, top = document.querySelector('#screens .win') || document.querySelector('#hud');
  const clip = (el) => { let r = el.getBoundingClientRect(), b = { l: r.left, t: r.top, r: r.right, b: r.bottom }; for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (o.overflowX !== 'visible' || o.overflowY !== 'visible') { const q = p.getBoundingClientRect(); b = { l: Math.max(b.l, q.left), t: Math.max(b.t, q.top), r: Math.min(b.r, q.right), b: Math.min(b.b, q.bottom) }; } } return b; };
  const label = (el) => (el.textContent.trim() || el.getAttribute('aria-label') || el.className).slice(0, 40).replace(/\\s+/g, ' ');
  const seen = [];
  for (const el of top.querySelectorAll('button, input')) {
    const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.width < 39.5 || r.height < 39.5) bad.push('small ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + label(el));
    const c = clip(el); if (c.r - c.l < 4 || c.b - c.t < 4) continue;
    if (c.l < -1 || c.t < -1 || c.r > W + 1 || c.b > H + 1) bad.push('off the screen: ' + label(el));
    if (el.scrollWidth > el.clientWidth + 2 && el.tagName === 'BUTTON') bad.push('cut: ' + label(el));
    if (r.left < c.l - 2 || r.right > c.r + 2) bad.push('cut at the side: ' + label(el));
    if (el.tagName === 'BUTTON' && !el.textContent.trim() && !el.getAttribute('aria-label')) bad.push('no name: ' + el.outerHTML.slice(0, 60));
    if (!el.closest('.foot')) seen.push([el, c]);
  }
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) { const [a, p] = seen[i], [b, q] = seen[j]; if (a.contains(b) || b.contains(a)) continue; const w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (w > 2 && h > 2) bad.push('overlap: ' + label(a) + ' / ' + label(b)); }
  if (top.id === 'hud') { const parts = [...top.querySelectorAll('.stores, .sky, .hint, .treaty:not(.away), .way, .turn, .lens, .flip, .dock, .dusk, .round[data-hud=menu]')].filter((e) => e.offsetWidth && !e.hidden); for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = parts[i].getBoundingClientRect(), b = parts[j].getBoundingClientRect(); if (parts[i].contains(parts[j]) || parts[j].contains(parts[i])) continue; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) bad.push('overlap: .' + parts[i].className + ' / .' + parts[j].className); } }
  for (const el of top.querySelectorAll('*')) { const o = getComputedStyle(el); if (o.overflow === 'hidden' && el.tagName !== 'G-ICO' && el.scrollWidth > el.clientWidth + 2 && el.textContent.trim() && el !== top) bad.push('cut text: ' + label(el)); }
  const say = document.querySelector('#toasts .toast');
  if (say) { const a = say.getBoundingClientRect(); if (a.left < 0 || a.right > W || a.top < 0 || a.bottom > H) bad.push('the message is off the screen'); for (const el of top.id === 'hud' ? top.querySelectorAll('.stores, .sky, .hint, .treaty:not(.away), .way, .turn, .lens, .flip, .dock, .dusk, .round[data-hud=menu]') : top.querySelectorAll('button, input')) { if (!el.offsetWidth || el.hidden) continue; const b = clip(el); if (Math.min(a.right, b.r) - Math.max(a.left, b.l) > 2 && Math.min(a.bottom, b.b) - Math.max(a.top, b.t) > 2) bad.push('the message "' + label(say) + '" covers ' + label(el)); } }
  if (I18N.lang === 'ru') { const w = (top.innerText + ' ' + (say ? say.innerText : '')).replace(/Starglass|English|Svenska|\\b(EN|RU|SV|Esc|E|H|C|L)\\b/g, '').match(/[A-Za-z][A-Za-z ]+/); if (w) bad.push('not in Russian: ' + w[0]); }
  const wide = top.querySelector('.body'); if (wide && wide.scrollWidth > wide.clientWidth + 2) bad.push('wider than its window');
  const t = top.innerText; for (const w of ['undefined', 'NaN', '[object', 'Infinity']) if (t.includes(w)) bad.push('says ' + w);
  if (/\\{\\w+\\}/.test(t)) bad.push('open parameter');
  return bad;
})()`;

// opens the page and gives the hands and eyes of a tour
async function begin(api, tag, W, H, touch, lang) {
  const { page, desktop, phone, ev, shot, tap, click, sleep, log, send } = api, faults = [];
  const fault = (s) => { faults.push(tag + ' ' + s); log('  FAULT ' + tag + ' ' + s); };
  await (touch ? phone : desktop)(W, H);
  await page('starglass', 1200);
  await ev(`localStorage.clear(); I18N.set('${lang}'); Settings.load(); UI.refresh(); 1`);
  await sleep(200);
  const hit = async (x, y) => { await (touch ? tap(x, y) : click(x, y)); await sleep(140); };
  // the middle of the element, when it is really what a finger would reach
  const press = async (sel, must = true) => {
    const p = await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.offsetWidth); if (!el) return null; el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, ok: !!t && (el.contains(t) || t.contains(el)), by: t && (t.className || t.tagName) }; })()`);
    if (!p) { if (must) fault('nothing to press: ' + sel); return false; }
    if (!p.ok) fault('covered by ' + p.by + ': ' + sel);
    await hit(p.x, p.y);
    return true;
  };
  const look = async (name, pic = true) => { await sleep(220); const bad = await ev(AUDIT); for (const b of Array.isArray(bad) ? bad : [String(bad)]) fault(name + ': ' + b); if (pic) await shot(tag + '-' + name); };
  const name = () => ev('UI.name');
  const want = async (w) => { const n = await name(); if (n !== w) fault('expected window ' + w + ', there is ' + n); };
  const close = async () => { await press('.win .x, .win [data-safe]'); };

  return { ...api, faults, fault, hit, press, look, name, want, close, W, H, touch, tag };
}

async function tour(...args) {
  const { ev, sleep, send, faults, fault, hit, press, look, name, want, close, W, H, touch } = await begin(...args);

  // the title, the briefing
  await look('title'); await press('[data-do="help"]'); await want('help'); await look('help'); await close();
  await press('.levels [data-id="easy"]'); await press('[data-do="fresh"]'); await want('briefing'); await look('briefing');
  await press('[data-do="begin"]'); await sleep(2600); await look('map');
  // over the map
  await press('.stores'); await want('income'); await look('income'); await close();
  await press('.top .sky'); await want('sky'); await look('sky'); await close();
  await press('[data-hud="menu"]'); await want('pause'); await look('pause');
  await press('[data-do="save"]'); await want('saves'); await press('[data-do="save"][data-id="own1"]'); await look('saves'); await close(); await want('pause'); await close();
  await press('.dock .face'); await want('hero'); await look('hero-army');
  await press('.slot'); await look('hero-stack'); await press('.acts [data-do="about"]', false); if (await name() === 'unit') { await look('unit'); await close(); }
  for (const t of ['gear', 'spells']) { await press('.tabs [data-id="' + t + '"]'); await look('hero-' + t); }
  await close();
  // the castle: build, hire, move
  await press('.dock .keep'); await want('castle'); await look('castle-build'); await press('.best .main'); await sleep(1500); await look('castle-built');
  if (!await ev(`Play.home()[0].builtToday`)) fault('the best act did not build');
  await press('.tabs [data-id="hire"]'); await look('castle-hire'); const n0 = await ev(`Army.count(World.hero(Play.sel).army) + Army.count(Play.home()[0].garrison)`);
  if (await press('.list [data-do="hire"].main', false) && await ev(`Army.count(World.hero(Play.sel).army) + Army.count(Play.home()[0].garrison)`) <= n0) fault('hiring did not add');
  await press('.tabs [data-id="troops"]'); await look('castle-troops'); await press('.tabs [data-id="tavern"]', false); await look('castle-tavern');
  await close();
  if (await name()) fault('the castle does not close');
  // the map: a tap shows the way, a second one walks; a drag moves the map, a long press asks
  const at = (dx, dy) => ev(`(() => { const h = Play.hero(); for (const [x, y] of [[h.x + ${dx}, h.y + ${dy}], [h.x + 2, h.y + 1], [h.x + 1, h.y + 1]]) { const p = Path.find(h, x, y); if (p && p.steps.length && !p.days) { const s = MapView.toScreen(x, y); return { x: s[0], y: s[1] }; } } return null; })()`);
  const p = await at(3, 0), was = await ev('Play.hero().x + ":" + Play.hero().y');
  if (p) { await hit(p.x, p.y); if (!await ev('!!Play.way')) fault('a tap shows no way'); await look('way'); await hit(p.x, p.y); await sleep(1800); if (was === await ev('Play.hero().x + ":" + Play.hero().y')) fault('the hero did not walk'); }
  while (await name()) { await close(); await sleep(150); }
  // the ground behind the hero's figure can be tapped, the figure itself opens his window
  const back = await ev(`(() => { const h = Play.hero(); Play.drop(); MapView.centre(h.x, h.y); const s = MapView.toScreen(h.x, h.y - 2), p = Path.find(h, h.x, h.y - 2), f = MapView.toScreen(h.x, h.y); return { x: s[0], y: s[1], way: !!p && p.steps.length > 0, fx: f[0], fy: f[1] }; })()`);
  if (back.way) { await hit(back.x, back.y); if (await name() || !await ev('!!Play.way')) fault('the ground behind the hero cannot be tapped'); await ev('UI.clear(); Play.drop(); 1'); }
  await hit(back.fx, back.fy); if (await name() !== 'hero') fault('a tap on the hero does not open him'); await ev('UI.clear(); 1');
  const cam = await ev('MapView.cam.x'), kind = touch ? ['touchStart', 'touchMove', 'touchEnd'] : ['mousePressed', 'mouseMoved', 'mouseReleased'];
  const point = (i, x, y) => touch ? send('Input.dispatchTouchEvent', { type: kind[i], touchPoints: i === 2 ? [] : [{ x, y }] }) : send('Input.dispatchMouseEvent', { type: kind[i], x, y, button: 'left', buttons: 1, clickCount: 1 });
  await point(0, W * 0.6, H * 0.5); for (let i = 1; i <= 8; i++) { await point(1, W * 0.6 - i * 20, H * 0.5); await sleep(16); } await point(2, W * 0.6 - 160, H * 0.5); await sleep(400);
  if (Math.abs(await ev('MapView.cam.x') - cam) < 40) fault('a drag does not move the map');
  if (await ev('!!Play.way')) fault('a drag made a way');
  if (touch) { const c = await ev(`MapView.toScreen(Play.home()[0].x, Play.home()[0].y - 1)`); await ev(`MapView.centre(Play.home()[0].x + 3, Play.home()[0].y - 1)`); await sleep(200); const q = await ev(`MapView.toScreen(Play.home()[0].x, Play.home()[0].y)`); await point(0, q[0], q[1]); await sleep(700); await point(2); await sleep(200); if (await name() !== 'what') fault('a long press asks nothing' + (c ? '' : '')); else { await look('what'); await close(); } }
  // the smallest zoom: the map still covers the screen
  const rim = await ev(`(() => { for (let i = 0; i < 9; i++) { MapView.setZoom(MapView.zoom * 0.7); Play.fit(); } return MapView.zoom * World.w * TILE >= innerWidth - 1 && MapView.zoom * World.h * TILE >= innerHeight - 1; })()`);
  if (rim !== true) fault('the farthest zoom shows a rim ' + rim);
  await sleep(700); await look('far'); await ev('MapView.setZoom(1); 1');
  // the end of the day
  await press('.dusk'); if (await name() === 'evening') { await look('evening'); await press('[data-result="end"]'); }
  for (let i = 0; i < 40 && await ev('Play.busy'); i++) await sleep(150);
  if (await ev('G.day') !== 2) fault('the day did not end');
  await sleep(300); await look('day2');
  // the rare windows, set up by a script
  const set = async (what, js) => { const r = await ev(`(() => { UI.clear(); ${js}; return UI.name; })()`); if (typeof r !== 'string' || /^EXC/.test(r)) { fault(what + ' did not open: ' + r); return; } await sleep(200); await look(what); };
  await set('visit', `const h = Play.hero(), o = Object.values(G.objects).find((k) => k.t === 'dwelling'), v = Heroes.visit(h, o); UI.open('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t })`);
  await set('chest', `const h = Play.hero(), o = Object.values(G.objects).find((k) => k.t === 'chest'), v = Heroes.visit(h, o); if (v.ask) UI.open('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t }); else UI.open('found', { visit: v, kind: o.t })`);
  await set('found', `UI.open('found', { visit: { ok: true, say: ARTIFACTS[Object.keys(ARTIFACTS)[0]].text, got: { artifact: Object.keys(ARTIFACTS)[0] } }, kind: 'chest' })`);
  await set('fight', `const h = Play.hero(), o = Object.values(G.objects).find((k) => k.t === 'guards'); UI.open('fight', { F: Fights.setup(h, o), hero: h.id, hand: true })`);
  await set('fought', `const h = Play.hero(), o = Object.values(G.objects).find((k) => k.t === 'guards'), F = Fights.setup(h, o), B = Fights.begin(F); UI.open('fought', { F, R: Battle.auto(deepCopy(B)), side: 'att', redo: true })`);
  await set('level', `const h = Play.hero(); Heroes.gainXp(h, 2000); UI.open('level', { hero: h.id })`);
  await set('meet', `const c = Play.home()[0]; Economy.give('you', { gold: 9000 }); let b = Play.mine()[1]; if (!b) { c.guest = null; Castles.hireHero(c, G.tavern.offer[0]); b = Play.mine()[1]; } UI.open('meet', { a: Play.mine()[0].id, b: b.id })`);
  await set('plans', `UI.open('plans')`);
  await set('week', `UI.open('week', { income: { gold: 900, timber: 2, stone: 2 } })`);
  const told = `[{ kind: 'regent', text: '{name} will call at {place} for a fee: {days} day. Leave troops in the castle and build a wall.|{name} will call at {place} for a fee: {days} days. Leave troops in the castle and build a wall.', params: { name: 'Captain Hedda Crane', place: 'Vesper Height', days: 3 } }, { kind: 'loss', text: '{name} has taken the {place} from you.', params: { name: 'Captain Hedda Crane', place: 'Sawmill' } }, { kind: 'loss', text: '{name} has taken {place}.', params: { name: 'Captain Hedda Crane', place: 'Vesper Height' } }]`;
  await set('news', `UI.open('news', { news: ${told} })`);
  await set('lost-castle', `UI.open('lostCastle', { castle: Play.home()[0].id, news: ${told}.slice(2) })`);
  await set('won', `UI.open('over', { result: { over: 'won', day: 26, lost: 3400, fights: 9, lamps: 2, cheated: false } })`);
  await set('lost', `UI.open('over', { result: { over: 'lost', day: 26, lost: 3400, fights: 9, lamps: 0, cheated: false } })`);
  await set('sure', `UI.open('sure', { text: 'The mission begins again on day 1. The automatic saves of this game are written over.', yes: 'Begin again' })`);
  for (const t of ['market', 'dial', 'lens', 'hire', 'build']) await set('full-' + t, `const c = Play.home()[0]; for (const b in BUILDINGS) if (b !== 'home7b') c.built[b] = true; c.builtToday = false; if (!c.lens || !c.lens.length) c.lens = Object.keys(BLESSINGS).slice(0, 3); UI.open('castle', { castle: c.id, tab: '${t}', want: 'glass', from: 'gold' })`);
  await set('all-built', `const c = Play.home()[0]; for (const b in BUILDINGS) c.built[b] = true; UI.open('castle', { castle: c.id, tab: 'build' })`);
  // back to the title: the game of yesterday is offered
  await ev('UI.clear(); Save.write("day"); Play.leave(); 1'); await sleep(300); await look('title-again');
  await press('[data-do="last"]'); await sleep(600); if (!await ev('Play.on')) fault('Continue does not load');
  return faults;
}

// the campaign, the river of mission 2, the treaty of mission 3
async function tour2(...args) {
  const { ev, sleep, faults, fault, hit, press, look, name, want, close } = await begin(...args);
  const set = async (what, js) => { const r = await ev(`(() => { UI.clear(); ${js}; return UI.name; })()`); if (typeof r !== 'string' || /^EXC/.test(r)) { fault(what + ' did not open: ' + r); return; } await sleep(200); await look(what); };
  const calm = async () => { for (let i = 0; i < 60 && await ev('Play.busy'); i++) await sleep(120); };
  // mission 1 is won: Ilva knows eight spells and has two pieces of gear; Next leads to the campaign
  await ev(`(() => { Play.start({ mission: 'm1', difficulty: 'easy' }); const h = Play.hero(); Heroes.gainXp(h, 9000); while (h.offers.length && Heroes.pickLevel(h, { ability: h.offers[0].abilities[0], skill: h.offers[0].skills[0] }).ok); h.spells = Object.keys(SPELLS).slice(0, 8); h.bag.push(...Object.keys(ARTIFACTS).slice(0, 3)); G.day = 26; G.over = 'won'; Play.ending(); return 1; })()`);
  await sleep(400); await sleep(300);
  await want('over'); await look('over-next'); await press('[data-result="next"]'); await sleep(400); await want('briefing'); await look('briefing-next'); await close(); await want('campaign'); await look('campaign');
  if (await press('[data-do="pack"]')) { await want('pack'); await look('pack'); await press('.picks [data-do="spell"][aria-pressed="false"]'); await look('pack-full'); await press('.picks [data-do="piece"][aria-pressed="false"]'); await close(); }
  await want('campaign'); await press('.star[data-id="m1"]'); await look('campaign-m1'); await press('.star[data-id="m2"]'); await press('[data-do="play"]'); await want('briefing'); await look('briefing-m2');
  await press('[data-do="begin"]'); await sleep(2600);
  const c = await ev(`({ m: G.mission, level: Play.hero().level, spells: Play.hero().spells.length, gear: Object.values(Play.hero().gear).filter(Boolean).length + Play.hero().bag.length })`);
  if (c.m !== 'm2' || c.level !== 4 || c.spells < 6 || c.gear < 1) fault('mission 2 begins with ' + JSON.stringify(c));
  await look('m2-map');
  // things of the river: what their windows and cards say
  const thing = (t, i = 0) => `const h = Play.hero(), o = Object.values(G.objects).filter((k) => k.t === '${t}')[${i}], v = Heroes.visit(h, o)`, ask = `UI.open('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t })`, tell = `UI.open('found', { visit: v, kind: o.t, name: UiThing.name(o), thing: o.id })`;
  const show = (t) => `${thing(t)}; if (v.ask) ${ask}; else ${tell}`;
  await set('m2-post', show('post')); await set('m2-lodge', show('lodge')); await set('m2-village', show('village')); await set('m2-toll', show('toll')); await set('m2-tasks', `UI.open('tasks')`);
  await set('m2-what', `const o = Object.values(G.objects).find((k) => k.t === 'post'); UI.open('what', { id: o.id, kind: 'thing', x: o.x, y: o.y })`);
  // in the eclipse the hero stands on the river the evening before the thaw
  await ev(`(() => { UI.clear(); let last = 0; for (let d = 1; d < 15; d++) if (Sky.phase(d) === 'eclipse') { last = d; if (Sky.phase(d + 1) !== 'eclipse') break; } G.day = last; const h = Play.hero(); let best = null; for (let y = 0; y < World.h; y++) for (let x = 0; x < World.w; x++) { if (!World.costOn(x, y, h.l, last) || World.costOn(x, y, h.l, last + 1)) continue; const q = Math.abs(x - h.x) + Math.abs(y - h.y); if (!best || q < best.q) best = { x, y, q }; } Heroes.place(h, best.x, best.y); World.turn(); Fog.step(h); World.touch(); Play.sync(); MapView.centre(h.x, h.y); return 1; })()`);
  for (let i = 0; i < 60 && !await ev('Ground.ready'); i++) await sleep(150); await look('m2-ice'); await press('.dusk'); if (await name() !== 'evening') fault('no evening window on the ice'); else { await look('m2-evening'); await close(); }
  // mission 3: the panel, its windows, a grove, the persons
  await ev(`UI.clear(); Play.leave(); Play.start({ mission: 'm3', difficulty: 'easy' }); 1`); await sleep(2600); await calm(); while (await name()) await close();
  await look('m3-map'); await press('[data-hud="treatyFold"]'); await look('m3-fold');
  await ev(`(() => { const all = Treaty.groves(); for (const o of all) Fog.reveal('you', o.x, o.y, o.l, 3); const st = all.filter((o) => o.state === 'stands'); st[0].falls = G.day + 3; st[1].falls = G.day + 1; Play.sync(); return 1; })()`);
  await look('m3-notice'); await press('[data-hud="treatyFold"]'); await look('m3-notice-2'); await ev('TreatyPanel.folded && TreatyPanel.fold(); Play.sync(); 1');
  await press('[data-hud="treaty"]'); await want('treaty'); await look('m3-treaty'); await close();
  await set('m3-grove', `const h = Play.hero(), o = Treaty.groves().filter((k) => k.state === 'stands')[2], v = Heroes.visit(h, o); ${ask}`);
  await set('m3-grove-notice', `const h = Play.hero(), o = Treaty.groves().find((k) => k.falls), v = Heroes.visit(h, o); ${ask}`);
  await set('m3-cut', `const h = Play.hero(), o = Treaty.groves().filter((k) => k.state === 'stands')[2], v = Heroes.visit(h, o, 'cut'); ${ask}`);
  await set('m3-watch', `const h = Play.hero(), o = Treaty.groves().filter((k) => k.state === 'stands')[2], v = Heroes.visit(h, o, 'post'); ${ask}`);
  await set('m3-stumps', `const h = Play.hero(), o = Treaty.groves().find((k) => k.state === 'felled'), v = Heroes.visit(h, o); ${ask}`);
  for (let i = 0; i < 5; i++) await set('m3-person' + i, `${thing('person', i)}; if (v.ask) ${ask}; else ${tell}`);
  await set('m3-council', show('council')); await set('m3-rootway', show('rootway'));
  await ev(`(() => { UI.clear(); for (const o of Object.values(G.objects)) if (o.t === 'person') Heroes.visit(Play.hero(), o, 'yes'); Play.sync(); return 1; })()`);
  await set('m3-tasks', `UI.open('tasks')`); await ev('UI.clear(); 1'); await look('m3-dock');
  // the fullest dock: a second hero, both castles taken, plans of the Regent and tasks
  await ev(`(() => { for (const c of G.castles) c.side = 'you'; const p = Regent.plans; Regent.plans = () => [1, 2]; Play.sync(); Regent.plans = p; return 1; })()`); await look('m3-dock-full');
  await ev(`UI.open('briefing', { mission: 'm3' }); 1`); await look('briefing-m3');
  return faults;
}

// mission 4: the button that turns the map over, the ring, what hangs together, the page, the captain who follows
async function tour3(...args) {
  const { ev, sleep, faults, fault, hit, press, look, name, want, close } = await begin(...args);
  const calm = async () => { for (let i = 0; i < 160 && await ev('!!Play.busy || Layers.busy || MapView.walking'); i++) await sleep(120); };
  const set = async (what, js) => { const r = await ev(`(() => { UI.clear(); ${js}; return UI.name; })()`); if (typeof r !== 'string' || /^EXC/.test(r)) { fault(what + ' did not open: ' + r); return; } await sleep(200); await look(what); };
  const ground = async () => { for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); };
  await ev(`(() => { UI.clear(); Play.start({ mission: 'm4', difficulty: 'easy' }); return 1; })()`); await sleep(2600); while (await name()) await close();
  await look('m4-map'); if (await ev(`!!document.querySelector('.flip').offsetWidth`)) fault('the button of the layers is there before anything below is known');
  // the ring: a tap shows its card, the guard is gone, the hero goes down by real taps
  await ev(`(() => { const o = G.objects.ringHome; o.guard = null; const h = Play.hero(); Fog.reveal('you', o.x, o.y, 0, 5); Heroes.place(h, o.x - 2, o.y + 1); h.oil = h.oilMax; Play.sync(); MapView.centre(o.x, o.y); return 1; })()`); await sleep(500); await ground();
  const ring = await ev('MapView.toScreen(G.objects.ringHome.x, G.objects.ringHome.y)'); await hit(ring[0], ring[1]); await look('m4-ring-card'); await press('.way .main'); await calm(); await sleep(300);
  await want('visit'); await look('m4-ring'); await press('.win .main'); await sleep(600); await calm(); await sleep(400);
  if (await ev('MapView.l') !== 1 || await ev('Play.hero().l') !== 1) fault('the hero did not go down, or the view stayed above');
  while (await name()) { await look('m4-down-window'); await close(); await sleep(150); }
  await ground(); await look('m4-below'); await press('.flip'); await calm(); if (await ev('MapView.l') !== 0) fault('the button does not turn the map over'); await look('m4-flipped');
  // a place above from below: the way goes through the ring and says so
  await ev(`(() => { const o = G.objects.ringHome; MapView.centre(o.x, o.y); return 1; })()`); await sleep(300); const up = await ev('MapView.toScreen(G.objects.ringHome.x - 2, G.objects.ringHome.y + 1)'); await hit(up[0], up[1]);
  if (!await ev('!!Play.way && Play.way.l === 0 && !!Play.way.gate')) fault('no way up through the ring'); await look('m4-way-up'); await ev('Play.drop(); 1');
  // every link he can hear of: the dock, the window, both ends, the questions, the answers
  await ev(`(() => { for (const id of ['doorRoot', 'dam', 'bell', 'lamp7', 'lamp8', 'boiler']) { const o = G.objects[id]; o.guard = null; Fog.reveal('you', o.x, o.y, o.l, 3); } Fog.touch('you'); Play.sync(); return 1; })()`); await sleep(300); while (await name()) await close();
  if (await ev('UiLinks.open().length') < 6) fault('links known: ' + await ev('UiLinks.open().length')); await look('m4-dock');
  await press('.dock .links'); await want('links'); await look('m4-links'); await press('[data-do="show"]'); await sleep(300); await calm(); if (await name()) fault('Show does not close the window'); await look('m4-links-show');
  await press('.dock .links'); await press('[data-do="other"]'); await sleep(300); await calm(); await look('m4-links-other');
  const ask = (id) => `const h = Play.hero(), o = G.objects['${id}'], v = Heroes.visit(h, o); UI.open('visit', { hero: h.id, thing: o.id, ask: v.ask, kind: o.t })`, tell = (id) => `const h = Play.hero(), o = G.objects['${id}'], v = Heroes.visit(h, o, 'do'); UI.open('found', { visit: v, kind: o.t, name: UiThing.name(o), thing: o.id })`;
  await set('m4-ask-short', 'Economy.stock("you").frostsalt = 0; ' + ask('doorRoot'));
  await ev(`Economy.give('you', { frostsalt: 9, timber: 20 }); 1`);
  for (const id of ['doorRoot', 'dam', 'bell', 'lamp7', 'boiler']) await set('m4-ask-' + id, 'Play.hero().oil = 30; ' + ask(id));
  await set('m4-told-dam', tell('dam')); await press('.win .main'); await sleep(900); await calm(); await look('m4-after-dam'); await sleep(3000); await calm();
  await set('m4-twin', `const h = Play.hero(), o = G.objects.lamp7top, v = Heroes.visit(h, o); UI.open('found', { visit: v, kind: o.t, name: UiThing.name(o), thing: o.id })`);
  await set('m4-page', `const h = Play.hero(), o = Object.values(G.objects).find((k) => k.t === 'page'), v = Heroes.visit(h, o); UI.open('found', { visit: v, kind: o.t, name: UiThing.name(o), thing: o.id })`);
  await set('m4-links-done', `UI.open('links')`);
  for (const id of ['ringIsleB', 'coldHomeB', 'shaft', 'lamp8', 'lamp8top']) await set('m4-what-' + id, `const o = G.objects['${id}']; Fog.reveal('you', o.x, o.y, o.l, 2); UI.open('what', { id: o.id, kind: 'thing', x: o.x, y: o.y, l: o.l })`);
  await set('m4-what-ground', `UI.open('what', { kind: 'ground', x: 13, y: 58, l: 1 })`);
  // the captain who follows, the fullest dock on the side below
  await ev(`(() => { UI.clear(); G.orders = {}; G.day = 2; Orders.morning(); Play.sync(); return 1; })()`);
  if (!await ev(`Regent.plans().some((p) => p.kind === 'follow')`)) fault('no captain follows');
  await set('m4-plans', `UI.open('plans')`); await ev('UI.clear(); if (!MapView.l) HUD.flip(); 1'); await calm();
  await ev(`(() => { const c = Play.home()[0]; c.guest = null; Economy.give('you', { gold: 9000 }); if (Play.mine().length < 2) Castles.hireHero(c, G.tavern.offer[0]); for (const k of G.castles) k.side = 'you'; Play.sync(); return 1; })()`); await sleep(300); if (await ev('Play.mine().length') < 2) fault('no second hero for the dock'); await look('m4-dock-full'); await press('.flip'); await calm(); await look('m4-dock-full-above');
  await set('m4-battle', `const h = Play.hero(); h.army = Army.from([['choirMoth', 20], ['iceAngler', 9], ['deepAngler', 5], ['mirrorStag', 3], ['secondStag', 2]]); UI.open('hero', { hero: h.id })`);
  await ev(`UI.open('briefing', { mission: 'm4' }); 1`); await look('briefing-m4');
  return faults;
}

module.exports = async (api) => {
  const PARTS = [tour, tour2, tour3, require('./ui-tour-siege')(begin)], GEAR = require('./ui-tour-gear')(begin);
  if (process.env.PART === 'gear') PARTS.splice(0, 9, GEAR); else { PARTS[5] = require('./tour-sea')(begin); PARTS[6] = GEAR; }
  const all = [], part = process.env.PART === 'gear' ? '' : process.env.PART, langs = (process.env.TOUR || 'en').split(',');
  // the mouse first in every language: once a phone was emulated, this Chrome no longer answers a mouse click
  for (const lang of langs) for (const t of PARTS) if (t && (!part || +part === PARTS.indexOf(t) + 1)) all.push(...await t(api, lang + '-d', 1280, 720, false, lang));
  for (const lang of langs) for (const t of PARTS) if (t && (!part || +part === PARTS.indexOf(t) + 1)) all.push(...await t(api, lang + '-p', 873, 393, true, lang));
  api.log(all.length ? 'TOUR: ' + all.length + ' faults' : 'TOUR OK');
};
