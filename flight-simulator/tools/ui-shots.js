'use strict';

// The screens and the HUD in headless Chrome, a steps file for tools/cdp.js:
//   node --experimental-websocket tools/cdp.js flight-simulator/tools/ui-shots.js <out-dir> [--port N]
// Shoots the title, map, workshop, pause, results and the flight at 873 × 393 (EN, RU), 740 × 360 (RU, SV) and
// 1280 × 720 (EN); every size in a tab of its own, two at the same time. At each picture `look` checks that every button and
// text is inside the window, buttons are at least 40 px, no two buttons cover each other and no text is cut off: it prints
// BAD lines and at the end "ui: ok" or "ui: N bad". UI_ONLY=873,1280 takes only these widths. Then one whole start by real
// taps: the title's button, steering, pause, back.

// runs in the page: what is wrong on the screen now
const LOOK = `(() => {
  const bad = [], W = innerWidth, H = innerHeight, seen = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 1 && r.height > 1 && +s.opacity > 0.05 && el.offsetParent !== undefined; };
  const label = (el) => (el.dataset && el.dataset.id || el.className || el.tagName) + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '"';
  const buttons = [...document.querySelectorAll('button')].filter((b) => seen(b) && !b.closest('[hidden]'));
  const box = (b) => { const r = b.getBoundingClientRect(), k = b.closest('.lang') ? 4 : 0; return { l: r.left, r: r.right, t: r.top - k, b: r.bottom + k }; };
  for (const b of buttons) {
    const r = box(b);
    if (r.l < -1 || r.t < -1 || r.r > W + 1 || r.b > H + 1) bad.push('outside: ' + label(b));
    if (r.r - r.l < 39.5 || r.b - r.t < 39.5) bad.push('small ' + Math.round(r.r - r.l) + 'x' + Math.round(r.b - r.t) + ': ' + label(b));
  }
  for (let i = 0; i < buttons.length; i++) for (let j = i + 1; j < buttons.length; j++) {
    const a = box(buttons[i]), b = box(buttons[j]);
    if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) bad.push('overlap: ' + label(buttons[i]) + ' / ' + label(buttons[j]));
  }
  const texts = [...document.querySelectorAll('#screens *, #langSwitch *, #hud *')].filter((e) => seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()) && !e.closest('.float, .mark'));
  for (const e of texts) {
    const r = e.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) bad.push('text outside: ' + label(e));
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== 'inline' && e.tagName !== 'G-ICO') bad.push('text cut: ' + label(e));
    const p = e.closest('button, .paper, .item'); if (p) { const q = p.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) bad.push('text over the edge: ' + label(e)); }
  }
  // nothing lies on the title's name, on the map's stops or on a panel's text
  const hit = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1; };
  const solid = [...document.querySelectorAll('.logo h1, .paper h2, .paper.card, #langSwitch, .stop, .corner > *, .s-missions .bar > *, .s-title .row, .s-title .level, .nextBuy')].filter(seen);
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) if (!solid[i].contains(solid[j]) && !solid[j].contains(solid[i]) && hit(solid[i], solid[j])) bad.push('covered: ' + label(solid[i]) + ' / ' + label(solid[j]));
  for (const p of document.querySelectorAll('.paper, .brief')) if (p.scrollHeight > p.clientHeight + 2) bad.push('scrolls by ' + (p.scrollHeight - p.clientHeight) + ': ' + p.className + ' of ' + document.body.dataset.screen);
  // the parts of the HUD must not cover each other
  const parts = ['.left', '.task.on', '#radio.on', '.right', '.hint.on', '.signal.on', '.land.on', '.meters.on', '.boostBtn', '.action.on', '.joyHome.on', '.bigWord.on'].map((s) => [s, document.querySelector('#hud ' + s)]).filter(([, e]) => e && seen(e)).map(([s, e]) => [s, e.getBoundingClientRect()]);
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const [s, a] = parts[i], [q, b] = parts[j];
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) bad.push('HUD overlap: ' + s + ' / ' + q);
  }
  // in the air the sky ahead stays free, the goal and the big word take one line each
  if (G.mode === 'play' && P.state === 'fly') for (const [s, r] of parts) if (Math.min(r.right, W * 0.72) - Math.max(r.left, W * 0.28) > 1 && Math.min(r.bottom, H * 0.72) - Math.max(r.top, H * 0.24) > 1) bad.push('in the sky ahead: ' + s + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
  const em = parseFloat(getComputedStyle(document.getElementById('hud')).fontSize);
  for (const s of ['.task.on', '.bigWord.on']) { const e = document.querySelector('#hud ' + s); if (e && seen(e) && e.offsetHeight > em * 2.7) bad.push('two lines: ' + label(e)); }
  return bad;
})()`;
// the sentences of every step, from the sources
const TASKS = (() => {
  const fs = require('fs'), path = require('path'), list = new Set(), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    if (e.isDirectory()) return walk(path.join(d, e.name));
    const s = fs.readFileSync(path.join(d, e.name), 'utf8');
    for (const m of s.matchAll(/^ *progress\([^)]*\) \{[\s\S]*?\}(?=,?\r?\n)(?:[\s\S]*?^ {2,4}\},?$)?/gm)) for (const q of m[0].matchAll(/'([A-Z][^']{3,})'/g)) list.add(q[1]);
  });
  walk(process.env.UI_SIM || path.join(__dirname, '..', 'sim'));
  return [...list];
})();
// a projection for the first simple scene, until the renderer has its own
const PROJECT = `if (!Scene3D.project) Scene3D.project = (x, y, z) => {
  const dx = x - P.x, dy = y - P.y, dz = z - P.z, sh = Math.sin(P.heading), ch = Math.cos(P.heading), sp = Math.sin(P.pitch), cp = Math.cos(P.pitch), sr = Math.sin(P.roll), cr = Math.cos(P.roll);
  const f = dx * sh * cp + dy * sp - dz * ch * cp, r0 = dx * ch + dz * sh, u0 = -dx * sh * sp + dy * cp + dz * ch * sp;
  const r = r0 * cr - u0 * sr, u = r0 * sr + u0 * cr, k = innerHeight / 2 / Math.tan(34 * Math.PI / 180) / Math.max(1, Math.abs(f));
  return { x: innerWidth / 2 + r * k, y: innerHeight / 2 - u * k, front: f > 1 };
}; 1`;
// the simulation goes on for s seconds at once (the first telegram has been read), with nobody at the stick or flown by the marker
const run = (s, fly) => `(() => { P.hold = false; for (let i = 0; i < ${s} * 30 && G.mode === 'play'; i++) { ${fly ? `{ const n = Mission.nav(), g = n && (n.aim || n); if (g && P.state === 'fly') { CTRL.turn = clamp(angDiff(headingTo(P.x, P.z, g.x, g.z), P.heading) * 2.5, -1, 1); CTRL.climb = clamp((Math.atan2(g.y - P.y, Math.max(30, Math.hypot(g.x - P.x, g.z - P.z))) - P.pitch) * 5, -1, 1); } }` : ''} Sim.update(1 / 30); HUD.update(1 / 30); } Input.release(); return G.mode + ' ' + P.state; })()`;
const save = (o) => `Object.assign(Progress.data, ${JSON.stringify(o)}); Progress.mend(); 1`;

module.exports = async (first) => {
  const { log, sleep, tab } = first;
  let bad = 0;
  const only = (process.env.UI_ONLY || '').split(',').filter(Boolean);

  async function size(api, w, H, phone, lang, all) {
    const { ev, shot, page, tap } = api, name = w + '-' + lang + '-';
    const look = async (what, wait) => {
      await sleep(wait === undefined ? 350 : wait);
      await shot(name + what);
      const r = await ev(LOOK);
      if (!Array.isArray(r)) { bad++; log('BAD ' + name + what + ' ' + r); return; }
      for (const s of r) { bad++; log('BAD ' + name + what + ' ' + s); }
    };
    const go = async (js) => { const r = await ev(js); if (/^EXC/.test(String(r))) { bad++; log('BAD ' + name + r + ' in ' + js.slice(0, 80)); } return r; };
    await (phone ? api.phone(w, H) : api.desktop(w, H));
    await page('flight-simulator', 2500);
    await go(PROJECT);
    await go(`Lang.set('${lang}'); 1`);
    const ids = JSON.parse(await go('JSON.stringify(MISSIONS.map((m) => m.id))'));
    await go(`Flow.menu(); 1`);
    await look('title-new');

    // one whole start by real taps
    if (phone) {
      const at = async (q) => JSON.parse(await go(`(() => { const r = document.querySelector('${q}').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
      await tap(...await at('[data-id=fly]'));
      await sleep(500);
      const mode = await go('G.mode');
      if (mode !== 'play') { bad++; log('BAD ' + name + 'one tap did not start: ' + mode); }
      await look('telegram', 700);
      { const m = await go('P.state + P.hold'); if (m !== 'groundtrue') { bad++; log('BAD ' + name + 'the plane does not wait for the reader: ' + m); } }
      await tap(w * 0.6, H * 0.5);
      { const m = await go('String(P.hold)'); if (m !== 'false') { bad++; log('BAD ' + name + 'a tap does not start the plane: ' + m); } }
      await go(run(7));
      const send = (type, x, y) => api.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await send('touchStart', w * 0.2, H * 0.7);
      await send('touchMove', w * 0.2 + 45, H * 0.7 - 20);
      await sleep(400);
      const turn = await go('CTRL.turn');
      if (!(turn > 0.3)) { bad++; log('BAD ' + name + 'the joystick does not turn: ' + turn); }
      await look('fly', 100);
      // the thumb stays on the joystick, another finger taps; after the pause the thumb steers again
      const thumb = { x: w * 0.2 + 45, y: H * 0.7 - 20, id: 1 }, two = async (q) => {
        const [x, y] = await at(q), points = (type, touchPoints) => api.send('Input.dispatchTouchEvent', { type, touchPoints });
        await points('touchStart', [thumb, { x, y, id: 2 }]); await sleep(60); await points('touchEnd', [{ x, y, id: 2 }]); await sleep(300);      // (touchEnd: the finger that is lifted)
      };
      await send('touchEnd');
      await api.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb] });
      await two('.pause');
      if (await go('G.mode') !== 'pause') { bad++; log('BAD ' + name + 'the pause button does not pause beside a thumb'); }
      await look('pause');
      await two('[data-id=resume]');
      if (await go('G.mode') !== 'play') { bad++; log('BAD ' + name + 'the flight does not go on beside a thumb'); }
      for (const dx of [5, 45]) { await api.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [Object.assign({}, thumb, { x: thumb.x + dx })] }); await sleep(120); }
      { const m = await go('CTRL.turn'); if (!(m > 0.2)) { bad++; log('BAD ' + name + 'the resting thumb does not steer after the pause: ' + m); } }
      await send('touchEnd');
      await tap(...await at('.pause')); await sleep(300);
      if (await go('G.mode') !== 'pause') { bad++; log('BAD ' + name + 'the pause button does not pause'); }
      await tap(...await at('[data-id=resume]')); await sleep(300);
      if (await go('G.mode') !== 'play') { bad++; log('BAD ' + name + 'the flight does not go on'); }
    } else {
      await api.key('Enter', 'Enter'); await sleep(500);
      if (await go('G.mode') !== 'play') { bad++; log('BAD ' + name + 'Enter did not start'); }
      await look('telegram', 700);
      await api.key('ArrowUp', 'ArrowUp'); await sleep(100);
      { const m = await go('String(P.hold)'); if (m !== 'false') { bad++; log('BAD ' + name + 'a key does not start the plane: ' + m); } }
      await go(run(7));
      await look('fly');
      await api.key('Escape', 'Escape'); await sleep(300);
      if (await go('G.mode') !== 'pause') { bad++; log('BAD ' + name + 'Esc does not pause'); }
      await look('pause');
      await api.key('Escape', 'Escape'); await sleep(300);
      if (await go('G.mode') !== 'play') { bad++; log('BAD ' + name + 'Esc does not go on'); }
      const want = async (what, js, ok) => { const v = await go(js); if (v !== ok) { bad++; log('BAD ' + name + what + ': ' + v); } };
      await want('the sound engine', 'Snd.state()', 'running');
      // the page hidden and shown again: a pause, the loop goes on once
      await go(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hid }); window.__hid = true; document.dispatchEvent(new Event('visibilitychange')); 1`);
      await want('a hidden page pauses', 'G.mode', 'pause');
      await go(`window.__hid = false; document.dispatchEvent(new Event('visibilitychange')); 1`);
      await sleep(400);
      await want('the sound comes back', 'Snd.state()', 'running');
      // the menus by keys: to the menu, down to the missions, back; the cheats
      for (const k of ['ArrowDown', 'ArrowDown', 'Enter']) { await api.key(k, k); await sleep(60); }
      await want('arrows and Enter to the menu', 'UI.name', 'title');
      for (const k of ['ArrowDown', 'ArrowLeft', 'Enter']) { await api.key(k, k); await sleep(60); }
      await want('arrows and Enter to the missions', 'UI.name', 'missions');
      await api.key('Escape', 'Escape'); await sleep(60);
      await want('Esc back', 'UI.name', 'title');
      await api.key('2', 'Digit2', 1); await sleep(100);
      await want('Alt+2', 'G.mode + MISSIONS.indexOf(G.mission) + G.cheated', 'play1true');
      await api.key('n', 'KeyN', 1); await sleep(60);
      await want('Alt+N', 'G.stepIndex', 1);
      await go(`Flow.mission(MISSIONS[0].id); 1`); await go(run(7));
    }

    // the HUD with everything on
    await go(`GameEvents.emit('radio', { who: 'baron', text: 'Baron Puff never loses! He only lets the others arrive a little earlier, out of kindness.' }); G.noGuns = false; G.score = 1240; G.combo = 4; P.hp = 5; P.hpMax = 9;
      targets.length = 0; { const f = Plane.forward(); P.lock = Targets.add('drone', P.x + f.x * 160 + 12, P.y + f.y * 160 + 10, P.z + f.z * 160); P.lock.hp = 2; }
      { const old = Mission.progress; window.__old = old; Mission.progress = () => ({ text: 'Rings: {n} of {of}', n: 2, of: 5, timeLeft: 12, action: 'Drop', signal: 0.6, bearing: 0.7 }); } G.mode = 'pause'; 1`);
    await go(`G.mode = 'play'; for (let i = 0; i < 24; i++) HUD.update(1 / 30); GameEvents.emit('pop', { target: P.lock, points: 40, combo: 4 }); GameEvents.emit('hint', { text: 'Keep firing while the frame is on a balloon', teach: 'fire' }); HUD.update(0.01); HUD.update(0.01); 1`);
    await look('hud-full', 60);
    // the boss with everything at once: a word, a line, a hint, the bar
    await go(`Mission.progress = () => ({ text: 'Cannons: {n} of {of}', n: 2, of: 5, bar: { v: 0.6, text: 'The Colossus' } }); GameEvents.emit('stepStart', {}); GameEvents.emit('hint', { text: 'Keep firing while the frame is on a balloon', teach: 'fire' });
      GameEvents.emit('radio', { who: 'baron', text: 'Baron Puff never loses! He only lets the others arrive a little earlier, out of kindness.' }); GameEvents.emit('gust', {}); GameEvents.emit('bossPart', { left: 0 }); for (let i = 0; i < 40; i++) HUD.update(1 / 30); 1`);
    await look('boss-new', 250);
    await go(`for (let i = 0; i < 100; i++) HUD.update(1 / 30); 1`);
    await look('boss', 250);
    // every step's sentence fits between the hearts and the clock
    for (const s of await go(`(() => { const bad = [], a = document.querySelector('#hud .left').getBoundingClientRect(), old = G.stepIndex; for (const text of ${JSON.stringify(TASKS)}) { const list = /\\{field\\}/.test(text) ? Object.values(AIRFIELDS).map((f) => f.name) : ['']; for (const field of list) { Mission.progress = () => ({ text, n: 88, of: 88, params: { field }, timeLeft: 100 }); G.stepIndex++; HUD.update(0.001); const e = document.querySelector('#hud .task'), r = e.getBoundingClientRect(), c = document.querySelector('#hud .right').getBoundingClientRect(); if (r.left < a.right + 4 || r.right > c.left - 4 || r.height > 44) bad.push(e.textContent + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); } } G.stepIndex = old; return bad; })()`)) { bad++; log('BAD ' + name + 'the sentence does not fit: ' + s); }
    await go(`Mission.progress = window.__old; 1`);
    // the landing
    await go(`Flow.mission('first-mail', { read: true }); Mission.endStep(); while (G.step.type !== 'land') Mission.endStep(); { const f = AIRFIELDS[G.step.field], h = f.heading; Plane.reset({ x: f.x - Math.sin(h) * 900 + 25, y: f.elev + 95, z: f.z + Math.cos(h) * 900, heading: h, speed: V_LAND }); } 1`);
    await go(run(3.5, true));
    await look('landing', 60);

    // the race and the fire as they are
    if (ids.includes('race') && all) {
      await go(`Flow.mission('race', { read: true }); 1`); await go(run(9, true)); await look('race', 60);
      await go(`Flow.mission('fire', { read: true }); 1`); await go(run(14, true)); await go(`P.cargo && (P.cargo.fill = 0.6); HUD.update(0.01); 1`); await look('fire', 60);
    }
    // the busy steps of the later missions and the two other modes, as they are
    if (all) for (const type of ['stealth', 'search', 'escort', 'boss', 'rescue', 'endless', 'free']) {
      await go(type === 'endless' || type === 'free' ? `Flow.other('${type}'); 1` : `Flow.mission(MISSIONS.find((m) => m.steps.some((s) => s.type === '${type}')).id, { read: true, cheat: true }); while (G.step.type !== '${type}') Mission.endStep(); 1`);
      for (const [n, sec] of [[1, 3], [2, 12]]) { await go(run(sec, true)); await look(type + n, 80); }
    }
    if (all) {
      // the last step of a mission ended by hand: its two goals met or not
      const res = (met, id, level) => `(() => { Settings.set('difficulty', '${level || 'easy'}'); Flow.mission('${id || ids[0]}', { read: true }); const m = G.mission, s = G.stats, met = ${JSON.stringify(met)};
        while (G.stepIndex < m.steps.length - 1) Mission.endStep();
        G.score = 640; G.time = 96; s.pops = 8; s.landing = 'perfect';
        m.goals.forEach((g, i) => { if (g.type === 'time') G.time = g.s * G.D.time * (met[i] ? 0.7 : 1.3); else if (g.type === 'landing') s.landing = met[i] ? 'perfect' : 'bumpy'; else s[g.type === 'damage' ? 'damage' : g.key] = g.type === 'stat' ? (met[i] ? g.n : 0) : (met[i] ? g.n : g.n + 1); });
        Mission.endStep(); Radio.clear(); return 1; })()`;
      await go(save({ stars: {}, log: {}, coins: 0, upgrades: {}, paints: ['yellow'], paint: 'yellow' }));
      await go(res([false, true])); await look('result-1', 4800);
      await go(`Object.assign(Progress.data.log['first-mail'].easy, { score: 700, time: 120 }); 1`);
      // the next mission: first its card with the briefing, then the flight
      await go(`document.querySelector('[data-id=next]').click(); 1`); await sleep(250);
      { const m = await go(`UI.name + UI.arg.at + !!document.querySelector('.card .brief')`); if (m !== 'missions1true') { bad++; log('BAD ' + name + 'Next does not open the briefing: ' + m); } }
      await go(res([true, false])); await look('result-3', 4800);
      // on Hard: a flight without records that earns a paint
      await go(save({ log: Object.fromEntries(ids.map((id) => [id, { hard: { stars: 2, met: [false, true], score: 4230, time: 71 } }])) }));
      await go(`Progress.winPaints(); Progress.data.paints = ['yellow', 'silver']; 1`);
      await go(res([true, false], 'medicine', 'hard')); await look('result-paint', 4800);
      // the last words after the last landing: only the radio over the picture; a tap goes on to the end of the story
      await go(save({ log: {}, stars: Object.fromEntries(ids.map((id) => [id, 1])) })); await go(res([true, false], 'great-storm') + `; GameEvents.emit('radio', { who: 'kid', text: 'We found your letter, the one to "Anybody". This is the answer: come in!' }); 1`); await look('last-words', 2600);
      { const m = await go(`UI.name + ''`); if (m === 'result') { bad++; log('BAD ' + name + 'the result did not wait for the radio'); } }
      await go(`dispatchEvent(new Event('pointerdown')); 1`); await sleep(200);
      { const m = await go('UI.name'); if (m !== 'result') { bad++; log('BAD ' + name + 'a tap does not open the result: ' + m); } }
      await look('ending', 3600);
      await go(`Flow.mission(MISSIONS[1].id, { read: true }); GameEvents.emit('sceneLost', {}); 1`); await look('scene-lost'); await go(`GameEvents.emit('sceneBack', {}); 1`);
      { const m = await go(`G.mode + document.querySelectorAll('#sceneLost').length`); if (m !== 'pause0') { bad++; log('BAD ' + name + 'after a lost picture: ' + m); } }
      await go(`Flow.mission(MISSIONS[0].id, { read: true }); GameEvents.emit('crash', { water: true }); Mission.fail('The Swift needs a day in the workshop.'); 1`); await look('failed', 1800);
      await go(`GameEvents.emit('endlessDone', { score: 3240, record: false, best: 5100, legs: 7, coins: 54 }); 1`); await look('endless', 2200);
      // endless mail asks for the next letter: the longest cards; the world waits; the answer flies on
      await go(`Flow.other('endless'); 1`); await go(run(4, true));
      await go(`(() => { const o = (id, to) => ({ letter: LETTERS.find((l) => l.id === id), to, dist: 3000, seconds: 74, points: 2670 }), list = [o('party', 'west'), o('glass', 'north')]; G.s.choice = list; GameEvents.emit('letterChoice', { list, leg: 5, neat: 3, stamp: true }); return 1; })()`); await look('letters', 800);
      { const m = await go(`G.mode + UI.name`); if (m !== 'chooseletters') { bad++; log('BAD ' + name + 'no choice of letters: ' + m); } }
      if (phone) { const r = JSON.parse(await go(`(() => { const r = document.querySelector('[data-id=letter1]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`)); await tap(...r); }
      else for (const k of ['ArrowRight', 'Enter']) { await api.key(k, k); await sleep(60); }
      await sleep(300);
      { const m = await go(`G.mode + G.s.letter.id`); if (m !== 'playglass') { bad++; log('BAD ' + name + 'the second letter is not taken: ' + m); } }
      await go(`Progress.data.daily = undefined; Flow.menu('mail'); 1`); await look('mail-new');
      await go(`{ const day = Daily.today(); Progress.data.daily = { stamps: Array.from({ length: 14 }, (_, i) => Daily.today(new Date(Date.now() - (i + 1) * 864e5))), best: {} }; Flow.other('daily'); G.mode = 'over'; Daily.stamp(day, 5); Daily.done(day, G.difficulty, 12340); GameEvents.emit('endlessDone', { score: 12340, record: true, best: 12340, legs: 5, coins: 112, day, stamp: true, paints: [PAINTS.find((p) => p.id === 'bee')] }); } 1`); await look('daily-done', 2600);
      await go(`Flow.menu('mail'); 1`); await look('mail');
      const some = {}; ids.slice(0, Math.max(1, Math.min(5, ids.length - 1))).forEach((id, i) => { some[id] = 1 + (i * 2) % 3; });
      const book = { 'first-mail': { easy: { stars: 3, met: [true, true], score: 775, time: 68 }, medium: { stars: 2, met: [false, true], score: 640, time: 83 } }, balloons: { easy: { stars: 3, met: [true, true], score: 3410, time: 141 }, medium: { stars: 3, met: [true, true], score: 3820, time: 133 }, hard: { stars: 3, met: [true, true], score: 4105, time: 128 } }, parcels: { medium: { stars: 3, met: [true, true], score: 1100, time: 92 } } };
      await go(`Settings.set('difficulty', 'medium'); 1`);
      await go(save({ stars: some, log: book, coins: 135, upgrades: { engine: 1, boost: 3 }, paints: ['yellow', 'sky'], paint: 'sky' }));
      await go(`Flow.menu(); 1`); await look('title');
      await go(`UI.open('missions'); 1`); await look('map');
      for (const [n, i] of [['map-log', 0], ['map-hard', 1], ['map-old', 3], ['map-locked', ids.length - 1]]) {
        await go(`document.querySelectorAll('.stop')[${i}].click(); 1`);
        if (n === 'map-hard') await go(`document.querySelector('[data-id=level-hard]').click(); 1`);
        await look(n);
      }
      await go(`UI.open('workshop'); 1`); await look('workshop');
      await go(`document.querySelector('[data-id=tab-paints]').click(); 1`); await look('paints');
      // the shop at its fullest: everything earned, every kind of paint
      await go(save({ log: Object.fromEntries(ids.map((id, i) => [id, { hard: { stars: 3, met: [true, true], score: 1, time: 1 } }])), paint: 'gold', feathers: [0, 1, 2, 3], daily: { stamps: Array.from({ length: 11 }, (_, i) => '2027-01-' + (i + 10)), best: {} } }));
      await go(`UI.redraw(); 1`); await look('paints-full');
      await go(`Flow.menu(); 1`); await look('title-gold');
      // the card and the result of every mission: only what `look` finds, no pictures
      for (const what of ['new', 'log', 'paint']) for (const id of ids) {
        const l = { easy: { stars: 1, met: [false, false], score: 4230, time: 171 } };
        await go(save({ stars: Object.fromEntries(ids.map((x) => [x, what === 'new' && x === id ? 0 : 1])), log: what === 'new' ? {} : { [id]: l }, upgrades: what === 'paint' ? { engine: 3, boost: 3, guns: 3, aim: 3, armour: 3 } : {}, paints: ['yellow'], paint: 'yellow' }));
        await go(`Settings.set('difficulty', 'easy'); Flow.menu('missions', { at: ${ids.indexOf(id)} }); 1`);
        const check = async (where) => { const r = await ev(LOOK); for (const s of Array.isArray(r) ? r : [r]) { bad++; log('BAD ' + name + where + ' ' + what + ' ' + id + ' ' + s); } };
        await check('card');
        await go(`(() => { const m = MISSIONS.find((x) => x.id === '${id}'), was = ${what === 'new'} ? null : Progress.logOf(m.id, 'easy'); Object.assign(G, { difficulty: 'easy', D: DIFFICULTY.easy, cheated: false, mode: 'over' });
          UI.open('result', { mission: m, level: 'easy', stars: 1, coins: 115, played: true, score: 4120, time: 168, was, newScore: false, newTime: !!was, paints: ${what === 'paint'} ? [PAINTS[6]] : [],
            goals: m.goals.map((goal, i) => ({ goal, met: false, had: !!i && !!was })), bonus: [{ key: 'landing', grade: 'perfect', n: 300 }, { key: 'hits', hits: ${what === 'new' ? 0 : 2}, n: 300 }, { key: 'time', n: 415 }] }); return 1; })()`);
        await check('result');
        await go(`Flow.menu(); 1`);
      }
    }
  }

  const sizes = [[873, 393, true, 'en', true], [873, 393, true, 'ru', true], [740, 360, true, 'ru', true], [740, 360, true, 'sv', true], [1280, 720, false, 'en', true]]
    .filter(([w, , , l]) => !only.length || only.includes(String(w)) || only.includes(w + '-' + l));
  let next = 0;
  const lane = async () => { while (next < sizes.length) { const i = next++; await size(i ? await tab() : first, ...sizes[i]); } };
  await Promise.all([lane(), lane()]);
  log(bad ? 'ui: ' + bad + ' bad' : 'ui: ok');
};
