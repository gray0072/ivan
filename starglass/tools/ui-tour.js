'use strict';

// Starglass — every screen by real taps, at 1280 × 720 (mouse) and 873 × 393 (a phone lying down): opens it, measures it, takes
// a picture. Reports overlapping buttons, cut text, targets under 40 px, text off the screen, undefined and NaN. A steps file:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-tour.js <out-dir> --port 9344 --limit 240
// Which languages: TOUR=en,ru,sv (en when it is not given); in Russian every Latin word left on a screen is a fault.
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
  if (top.id === 'hud') { const parts = [...top.querySelectorAll('.stores, .sky, .hint, .way, .turn, .lens, .dock, .dusk, .round[data-hud=menu]')].filter((e) => e.offsetWidth && !e.hidden); for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = parts[i].getBoundingClientRect(), b = parts[j].getBoundingClientRect(); if (parts[i].contains(parts[j]) || parts[j].contains(parts[i])) continue; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) bad.push('overlap: .' + parts[i].className + ' / .' + parts[j].className); } }
  for (const el of top.querySelectorAll('*')) { const o = getComputedStyle(el); if (o.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 2 && el.textContent.trim() && el !== top) bad.push('cut text: ' + label(el)); }
  const say = document.querySelector('#toasts .toast');
  if (say) { const a = say.getBoundingClientRect(); if (a.left < 0 || a.right > W || a.top < 0 || a.bottom > H) bad.push('the message is off the screen'); for (const el of top.id === 'hud' ? top.querySelectorAll('.stores, .sky, .hint, .way, .turn, .lens, .dock, .dusk, .round[data-hud=menu]') : top.querySelectorAll('button, input')) { if (!el.offsetWidth || el.hidden) continue; const b = clip(el); if (Math.min(a.right, b.r) - Math.max(a.left, b.l) > 2 && Math.min(a.bottom, b.b) - Math.max(a.top, b.t) > 2) bad.push('the message "' + label(say) + '" covers ' + label(el)); } }
  if (I18N.lang === 'ru') { const w = (top.innerText + ' ' + (say ? say.innerText : '')).replace(/Starglass|English|Svenska|\\b(EN|RU|SV|Esc|E|H|C)\\b/g, '').match(/[A-Za-z][A-Za-z ]+/); if (w) bad.push('not in Russian: ' + w[0]); }
  const wide = top.querySelector('.body'); if (wide && wide.scrollWidth > wide.clientWidth + 2) bad.push('wider than its window');
  const t = top.innerText; for (const w of ['undefined', 'NaN', '[object', 'Infinity']) if (t.includes(w)) bad.push('says ' + w);
  if (/\\{\\w+\\}/.test(t)) bad.push('open parameter');
  return bad;
})()`;

async function tour(api, tag, W, H, touch, lang) {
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

module.exports = async (api) => {
  const all = [], langs = (process.env.TOUR || 'en').split(',');
  // the mouse first in every language: once a phone was emulated, this Chrome no longer answers a mouse click
  for (const lang of langs) all.push(...await tour(api, lang + '-d', 1280, 720, false, lang));
  for (const lang of langs) all.push(...await tour(api, lang + '-p', 873, 393, true, lang));
  api.log(all.length ? 'TOUR: ' + all.length + ' faults' : 'TOUR OK');
};
