'use strict';

// Starglass — the spells through the real screens at 1280 × 720 and 873 × 393: the two of the map from the hero's page (the lamp
// is aimed by a tap on the map, the Beacon brings the hero home, grey with a reason when it cannot), the full book of a battle
// (its Close button always on the screen), and the end of a mission after which the next one is not released. A steps file, 1 minute:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-spells.js <out-dir> --port 9346 --limit 200
// PLAYLANG=ru in Russian. The last line: "SPELLS OK" or "SPELLS: n faults".

module.exports = async ({ page, desktop, phone, ev, shot, tap, click, sleep, log }) => {
  const faults = [], fault = (s) => { faults.push(s); log('  FAULT ' + s); };
  // the mouse first: once a phone was emulated, this Chrome no longer answers a mouse click
  for (const touch of [false, true]) {
    const tag = touch ? 'p-' : 'd-', hit = async (x, y) => { await (touch ? tap(x, y) : click(x, y)); await sleep(350); };
    const press = async (sel) => {
      const p = await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.offsetWidth); if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, ok: !!t && el.contains(t) && r.bottom <= innerHeight + 1 }; })()`);
      if (!p || p.x === undefined) { fault(tag + 'nothing to press: ' + sel); return; }
      if (!p.ok) fault(tag + 'covered or cut: ' + sel);
      await hit(p.x, p.y);
    };
    await (touch ? phone : desktop)(touch ? 873 : 1280, touch ? 393 : 720);
    await page('starglass', 1500);
    await ev(`localStorage.clear(); I18N.set('${process.env.PLAYLANG || 'en'}'); Settings.set('hints', false); UI.refresh(); window.__err = []; addEventListener('error', (e) => __err.push(e.message)); Play.start({ mission: 'm1', difficulty: 'easy', seed: 5 }); 1`);
    await sleep(1800);
    await ev(`{ const h = Play.hero(); h.spells = Object.keys(SPELLS); h.glow = 60; const c = Play.home()[0]; Heroes.place(h, c.x, c.y); Play.sync(); UI.open('hero', { hero: h.id, tab: 'spells' }); } 1`);
    await sleep(300); await shot(tag + 'page');
    if (await ev(`!document.querySelector('[data-do="cast"][data-id="beacon"][aria-disabled]')`)) fault(tag + 'the Beacon is not grey at home');
    // the lamp: aim, refuse what is too far, cast
    await press('[data-do="cast"][data-id="guidingLamp"]');
    if (!await ev(`Play.aim === 'guidingLamp' && !UI.busy`)) fault(tag + 'the lamp cannot be aimed');
    await shot(tag + 'aim');
    const at = await ev(`(() => { const h = Play.hero(), s = MapView.toScreen(h.x + 4, h.y - 3); return { x: s[0], y: s[1] }; })()`), seen = `(() => { let n = 0; for (let y = 0; y < World.h; y++) for (let x = 0; x < World.w; x++) n += Fog.seen('you', x, y, 0) ? 1 : 0; return n; })()`;
    const before = await ev(seen), glow = await ev('Play.hero().glow'); await hit(at.x, at.y);
    if (await ev(seen) <= before || await ev('Play.hero().glow') >= glow || await ev('!!Play.aim')) fault(tag + 'the lamp shows nothing new');
    await sleep(900); await shot(tag + 'lamp');
    // the Beacon from a place on the road
    await ev(`{ const h = Play.hero(); Heroes.place(h, h.x + 3, h.y + 1); h.oil = h.oilMax; Play.sync(); UI.open('hero', { hero: h.id, tab: 'spells' }); } 1`); await sleep(250);
    await press('[data-do="cast"][data-id="beacon"]'); await sleep(400);
    if (!await ev(`(() => { const h = Play.hero(), c = Play.home()[0]; return h.x === c.x && h.y === c.y && h.oil === 0 && c.guest === h.id; })()`)) fault(tag + 'the Beacon does not bring him home');
    await shot(tag + 'beacon');
    // the full book of a battle
    await ev(`{ const h = Play.hero(), o = Object.values(G.objects).find((k) => k.t === 'guards'); h.glow = 60; h.spells = Object.keys(SPELLS); window.__fight = FightFlow.attack(h, Fights.setup(h, o)); } 1`); await sleep(500);
    await press('[data-result="hand"]');
    for (let i = 0; i < 80 && !await ev(`!!document.querySelector('#battle .acts [data-id="spells"]')`); i++) await sleep(150);
    await press('#battle .acts [data-id="spells"]'); await shot(tag + 'book');
    const foot = await ev(`(() => { const f = document.querySelector('#battle .panel .foot button').getBoundingClientRect(), p = document.querySelector('#battle .panel').getBoundingClientRect(), all = [...document.querySelectorAll('#battle [data-spell]')], n = all.length; return { ok: f.bottom <= p.bottom - 6 && p.bottom <= innerHeight, n, spill: all.filter((b) => b.scrollHeight > b.clientHeight + 2).length }; })()`);
    if (!foot.ok || foot.n < 15 || foot.spill) fault(tag + 'the book: ' + JSON.stringify(foot));
    await press('#battle .panel .foot button'); if (await ev(`!!document.querySelector('#battle .panel')`)) fault(tag + 'the book does not close');
    // the end of the last released mission
    await ev(`{ document.getElementById('battle').hidden = true; UI.clear(); UI.open('over', { result: { over: 'won', day: 26, lost: 3400, fights: 9, lamps: 2, cheated: false } }); } 1`); await sleep(300); await shot(tag + 'over');
    const e = await ev('__err'); if (e.length) fault(tag + 'errors ' + e.join(' | '));
  }
  log(faults.length ? 'SPELLS: ' + faults.length + ' faults' : 'SPELLS OK');
};
