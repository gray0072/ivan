'use strict';

// Starglass — the Regent attacks the player, through the real screens: the announced raid of mission 1 on Easy day by day, a
// castle without and with walls, a hero on the road, a working taken, an empty castle, a guest who loses. Each case is set up
// by a script (a captain is put near his goal, with a real plan); the evening, the battle and the windows are played by
// clicks or taps. A steps file, about 3 minutes:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-defend.js <out-dir> --port 9347 --limit 420
// PLAY=phone: 873 × 393 with taps · CASE=raid,walls plays only these. The last line: "DEFEND OK" or "DEFEND: n faults".

const CASES = {
  // level, day, setup (c = the castle, h = the player's hero, f = the captain), what must hold afterwards
  castle: { level: 'medium', hand: true, setup: `clear(); put(h, 4, 37); c.garrison = Army.from([['lamplighter', 16], ['clockworkRam', 3]]); f.army = Army.from([['duskPage', 26], ['inkCrow', 8]]); put(f, 11, 42); plan(f, 'besiege', { castle: c.id, x: c.x, y: c.y });`, want: `true` },
  walls:  { level: 'medium', hand: true, setup: `clear(); c.built.wall1 = c.built.wall2 = true; h.army = Army.from([['paperKite', 10], ['clockworkRam', 6]]); put(h, c.x, c.y); c.garrison = Army.from([['lamplighter', 24], ['stargazer', 3]]); f.army = Army.from([['duskPage', 50], ['sealbearer', 22], ['inkCrow', 16]]); put(f, 11, 42); plan(f, 'besiege', { castle: c.id, x: c.x, y: c.y });`, want: `true` },
  road:   { level: 'medium', hand: true, setup: `clear(); h.army = Army.from([['lamplighter', 20], ['paperKite', 8]]); put(h, 14, 39); f.army = Army.from([['duskPage', 34], ['sealbearer', 4]]); put(f, 18, 36); G.regent.seen.ilva = { x: 14, y: 39, l: 0, day: G.day, power: Heroes.power(h) }; plan(f, 'hunt', { hero: 'ilva', x: 14, y: 39 });`, want: `true` },
  mine:   { level: 'medium', setup: `clear(); G.objects.saw1.owner = 'you'; G.objects.saw1.lit = 1; put(h, 4, 37); f.army = Army.from([['duskPage', 12]]); put(f, 19, 34); plan(f, 'retake', { obj: 'saw1', x: 17, y: 32 });`, want: `G.objects.saw1.owner === 'regent' && __news.some((n) => n.includes('has taken the Sawmill from you'))` },
  empty:  { level: 'medium', setup: `clear(); c.garrison = Army.empty(); put(h, 4, 37); f.army = Army.from([['duskPage', 30]]); put(f, 11, 42); plan(f, 'besiege', { castle: c.id, x: c.x, y: c.y });`, want: `c.side === 'regent' && G.homeless === 1 && !G.over && __news.some((n) => n.includes('has taken Vesper Height')) && __news[__news.length - 1].includes('6 days are left')` },
  beaten: { level: 'medium', setup: `clear(); h.army = Army.from([['lamplighter', 3]]); put(h, c.x, c.y); c.garrison = Army.empty(); f.army = Army.from([['duskPage', 40], ['sealbearer', 12]]); put(f, 11, 42); plan(f, 'besiege', { castle: c.id, x: c.x, y: c.y });`, want: `c.side === 'regent' && !World.hero('ilva') && G.tavern.out.length === 1` }
};
const SETUP = (code) => `(() => { try {
  G.day = 22;   // his war has begun on every level
  const c = World.castle('vesper'), h = World.hero('ilva'), f = World.hero('rusk'), put = (o, x, y) => { Heroes.place(o, x, y); };
  const clear = () => { for (const id in G.objects) if (G.objects[id].t === 'guards') delete G.objects[id]; G.heroes = [h, f]; G.plans = []; World.touch(); for (let y = 25; y < 48; y += 4) for (let x = 0; x < 32; x += 4) Fog.reveal('regent', x, y, 0, 5); };
  const plan = (o, kind, target) => { const p = Regent.setPlan(o, kind, target); p.known = true; };
  ${code}
  Heroes.morning(h, true); Heroes.morning(f, true); World.touch(); Fog.touch(); Play.sync(); return 'ok'; } catch (e) { return String(e.stack); } })()`;

module.exports = async ({ page, desktop, phone, ev, shot, tap, click, sleep, log }) => {
  const touch = process.env.PLAY === 'phone', tag = touch ? 'p-' : '', want = (process.env.CASE || 'raid,open,' + Object.keys(CASES).join(',')).split(','), faults = [];
  const fault = (s) => { faults.push(s); log('  FAULT ' + s); };
  const hit = async (x, y) => { await (touch ? tap(x, y) : click(x, y)); await sleep(140); };
  const press = async (sel) => {
    const p = await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.offsetWidth && e.getAttribute('aria-disabled') !== 'true' && !e.disabled); if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, ok: !!t && el.contains(t) }; })()`);
    if (!p || p.x === undefined) return false;
    if (!p.ok) { fault('covered: ' + sel); return false; }
    await hit(p.x, p.y); return true;
  };
  const until = async (js, ms = 9000) => { for (let t = 0; t < ms; t += 120) { if (await ev(js)) return true; await sleep(120); } return false; };
  const begin = async (level) => {
    await (touch ? phone(873, 393) : desktop(1280, 720));
    await page('starglass', 1300);
    await ev(`localStorage.clear(); I18N.set('en'); UI.refresh(); Settings.set('hints', false); window.__err = []; window.__news = []; addEventListener('error', (e) => __err.push(e.message)); addEventListener('unhandledrejection', (e) => __err.push(String(e.reason && e.reason.stack || e.reason))); GameEvents.on('planNews', (n) => __news.push('day ' + G.day + ': ' + tr(n.text, UiParts.trParams(n.params)))); 1`);
    await press('.levels [data-id="' + level + '"]'); await press('[data-do="fresh"]'); await press('[data-do="begin"]'); await sleep(1500);
    if (!await ev('Play.on')) fault('the mission does not begin');
  };
  // End day; what stands in the way is answered; stops at the forecast of an attack
  const met = new Set();
  const evening = async () => {
    const day = await ev('G.day');
    await press('.dusk'); await sleep(200);
    for (let i = 0; i < 160; i++) {
      const n = await ev('UI.name');
      if (n === 'evening') await press('[data-result="end"]');
      else if (n === 'fight') return 'fight';
      else if (n === 'over') return 'over';
      else if (n) { if (!met.has(n)) { met.add(n); await sleep(250); await shot(tag + 'window-' + n); } if (!await press('.win [data-safe]')) await press('.win .x'); }
      else if (await ev('!Play.busy && G.day > ' + day)) return 'day';
      await sleep(120);
    }
    fault('the evening of day ' + day + ' does not end: ' + await ev('UI.name + " " + Play.busy'));
    return 'stuck';
  };
  // the battle by hand from the defender's side: two strokes on the first enemy in reach, a defence, then Auto
  const battle = async (name) => {
    await sleep(1300); await shot(tag + name + '-2battle');
    const who = await ev(`(() => { const B = BattleView.state.B; return { you: B.stacks.filter((s) => s.side === 'def').length, stage: B.stage || '', walls: B.castle && B.castle.walls }; })()`);
    log('  battle: ' + JSON.stringify(who));
    let mine = 0;
    for (let turn = 0; turn < 8 && mine < 4; turn++) {
      if (!await until(`(() => { const B = BattleView.state && BattleView.state.B, s = B && !B.result && Battle.active(B); return !!B && (!!B.result || B.stage === 'deploy' || (!!s && s.side === 'def' && !BattleView.busy)); })()`, 12000)) { fault(name + ': the turn of the defender does not come'); break; }
      if (await ev(`!!Battle.done(BattleView.state.B)`)) break;
      await press('#battle .acts [data-id="ready"]');
      const s = await ev(`(() => { const B = BattleView.state.B, s = Battle.active(B); if (!s || s.side !== 'def') return null; const a = Battle.actions(B), foe = B.stacks.find((k) => k.side === 'att' && k.n > 0 && a.some((q) => (q.t === 'shoot' || q.t === 'strike') && q.target === k.id)); return foe ? { ...BattleView.spot(foe.id), id: foe.id, n: foe.n, u: s.u } : { u: s.u, none: true }; })()`);
      if (!s) continue;
      mine++;
      if (s.none) { await press('#battle .acts [data-id="defend"]'); await sleep(500); continue; }
      await hit(s.x, s.y); await sleep(300); if (mine === 1) await shot(tag + name + '-3aim'); await hit(s.x, s.y); await sleep(1300);
      const n = await ev(`(BattleView.state.B.stacks.find((k) => k.id === ${JSON.stringify(s.id)}) || {}).n`);
      log('  ' + s.u + ' hits ' + s.id + ': ' + s.n + ' -> ' + n);
      if (n === s.n) await press('#battle .acts [data-id="defend"]');
    }
    if (!mine) fault(name + ': the player never had a turn');
    await press('#battle .acts [data-id="auto"]');
    if (!await until(`!!document.querySelector('#battle .over .foot button')`, 90000)) { fault(name + ': the battle does not end'); return; }
    await shot(tag + name + '-4end');
    for (let i = 0; i < 10 && !await ev(`document.getElementById('battle').hidden`); i++) { await press('#battle .over .foot button:last-child'); await sleep(400); }
  };
  const settle = async (name, hand) => {
    await shot(tag + name + '-1forecast');
    log('  forecast: ' + (await ev(`document.querySelector('#screens .win').innerText`)).replace(/\s+/g, ' ').slice(0, 260));
    if (hand) { if (!await press('[data-result="hand"]')) fault(name + ': no Lead the fight'); else await battle(name); }
    else { await press('[data-result="quick"]'); if (await until(`UI.name === 'fought'`, 4000)) { await shot(tag + name + '-2result'); await press('[data-result="ok"]'); } }
    if (!await until(`!Play.busy || UI.name === 'over' || UI.name === 'fight'`, 12000)) fault(name + ': the evening does not go on after the fight');
    // the same captain may go on to the next goal with the oil he has left
    if (await ev(`UI.name === 'fight'`)) { log('  a second attack in the same evening'); await settle(name + '-b', false); }
  };
  const after = async (name) => {
    await sleep(500); await shot(tag + name + '-5after');
    log('  after: ' + JSON.stringify(await ev(`({ day: G.day, castle: World.castle('vesper').side, garrison: Army.count(World.castle('vesper').garrison), heroes: G.heroes.map((h) => h.id + ' ' + h.x + ',' + h.y + ' ' + Army.count(h.army)), window: UI.name, news: __news, toasts: [...document.querySelectorAll('.toast')].map((t) => t.textContent) })`)));
    const e = await ev('__err'); if (e.length) fault(name + ': errors ' + e.join(' | '));
  };

  for (const name of want) {
    log('== ' + name);
    if (name === 'raid' || name === 'open') {
      await begin('easy');
      if (name === 'open') await ev(`(() => { const c = World.castle('vesper'), h = World.hero('ilva'); Army.merge(c.garrison, h.army); Heroes.place(h, 4, 37); Play.sync(); return 1; })()`);
      else await ev(`(() => { Heroes.place(World.hero('ilva'), 4, 37); Play.sync(); return 1; })()`);
      let came = '';
      for (let d = 1; d < 15 && !came; d++) {
        const r = await evening(), day = await ev('G.day');
        if (day === 9 && r === 'day') { await sleep(400); await shot(tag + name + '-0told'); const p = await ev(`Regent.plans().length`); if (!p) fault('the plan is not known on day 9'); }
        if (r === 'fight') { came = 'fight'; await settle(name, name === 'raid'); }
        else if (await ev(`(G.orders.inspection || {}).out === 'open'`)) came = 'open';
      }
      await after(name);
      const o = await ev('G.orders.inspection'), side = await ev(`World.castle('vesper').side`);
      if (side !== 'you') fault(name + ': the castle is lost');
      if (o.out !== (name === 'raid' ? 'held' : 'open')) fault(name + ': the raid ended as ' + o.out);
      continue;
    }
    const C = CASES[name];
    await begin(C.level);
    const s = await ev(SETUP(C.setup)); if (s !== 'ok') { fault(name + ': ' + s); continue; }
    await sleep(500);
    const r = await evening();
    if (r === 'fight') await settle(name, C.hand); else if (C.hand) fault(name + ': no attack came (' + r + ')');
    await after(name);
    if (name === 'empty' && !met.has('lostCastle') && await ev('UI.name') !== 'lostCastle') fault('empty: no window tells of the lost castle');
    if (!await ev(`(() => { const c = World.castle('vesper'); return ${C.want}; })()`)) fault(name + ': not as it should be: ' + C.want);
  }
  log(faults.length ? 'DEFEND: ' + faults.length + ' faults' : 'DEFEND OK: ' + want.join(', '));
};
