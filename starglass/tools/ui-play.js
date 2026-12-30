'use strict';

// Starglass — mission 1 from the title to the win by real clicks or taps only: a script in the page looks and thinks (BRAIN,
// with the player's fog), every act goes through the mouse or a finger. It leads the first fight by hand (three turns, then
// Auto), the others by the quick result. A steps file, about 5 minutes:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-play.js <out-dir> --port 9344 --limit 590
// PLAY=phone plays at 873 × 393 with taps · LEVEL=easy|medium|hard (medium) · FIGHT=quick never leads by hand
// PLAYLANG=ru plays in Russian (the pictures of a release: map, castle, hero, plans, forecast, battle)
// TRACE=1 prints every fight and hiring · The last line: "PLAY OK: won on day n …" or "PLAY FAIL: …".

const BRAIN = `window.Brain = { skip: new Set(), day: 0,
  next() {
    if (this.day !== G.day) { this.day = G.day; this.skip.clear(); }
    const heroes = Play.mine().slice().sort((a, b) => Heroes.power(b) - Heroes.power(a)), h = heroes[0];
    if (!h) return null;
    if (h.id !== Play.sel) return { choose: h.id };
    const reach = Path.flood(h), power = Heroes.power(h), list = [];
    const near = (o) => { let v = reach(o.x, o.y); for (let d = 0; d < 9; d++) v = Math.min(v, reach(o.x + d % 3 - 1, o.y + Math.floor(d / 3) - 1)); return v; };
    const put = (o, value, id) => { const oil = near(o); if (oil < Infinity && !this.skip.has(id)) list.push({ x: o.x, y: o.y, id, score: value / (1.5 + oil / h.oilMax) }); };
    for (const c of G.castles) {
      if (c.side === 'regent') { if (power > 1.5 * Fights.guess(h, c)) { const t = near(c) === Infinity ? Regent.toward(h, c, reach) : null; if (t) put(t, 5000, 'to' + t.x + ':' + t.y); else put(c, 14000, c.id); } }
      else if (!c.guest) { const wait = Army.power(c.garrison) + Castles.hirelings(c).reduce((s, r) => s + Army.unitPower(r.unit) * Castles.most(c, r.unit), 0); put(c, wait > power * 0.35 ? 4000 : 0.1, c.id); }
    }
    for (const f of G.heroes) if (f.side === 'regent' && Fog.inSight('you', f.x, f.y, f.l) && power > 1.4 * Heroes.power(f)) put(f, 6000, f.id);
    for (const id in G.objects) {
      const o = G.objects[id], worth = o.t === 'keeper' ? 4000 : o.t === 'guards' ? 1100 : World.rule(o).worth;
      if (!worth || o.owner === 'you' || !Fog.knows('you', o) || (o.t === 'dwelling' && !o.pool) || (o.by && o.by.includes && (o.by.includes(h.id) || o.by.includes('you')))) continue;
      if (Fights.guarded(h, o) && power < 1.6 * Fights.guess(h, o)) continue;
      if (o.t === 'shrine' && h.spells.includes(o.spell)) continue;
      put(o, worth, id);
    }
    const e = Regent.edge(h, reach); if (e) put(e, 500, 'e' + e.x + ':' + e.y);
    return list.sort((a, b) => b.score - a.score)[0] || null;
  } }; 1`;

// TRACE=1 prints every fight, step of an army and spending of the game itself
const TRACE = `(() => {
  window.__log = []; const say = (...a) => __log.push(a.join(' ')), army = (a) => a.filter(Boolean).map((s) => s.u + ' ' + s.n).join(', ');
  const f = Fights.finish; Fights.finish = function (F, R) { const h = World.hero(F.hero), before = Heroes.power(h), r = f.call(this, F, R); say('day ' + G.day, h.who, F.kind, F.target, 'power ' + Math.round(before) + ' vs ' + Math.round(Army.power(F.def.army)), '(' + army(F.att.army) + ' / ' + army(F.def.army) + ')', F.say ? F.say.word + ' ' + F.say.ratio.toFixed(2) : '', '->', R.winner, 'left ' + army(R.left.att)); return r; };
  const c = Castles.hire; Castles.hire = function (k, u, n, to) { const g = Economy.stock('you').gold, r = c.call(this, k, u, n, to); if (k.side === 'you') say('day ' + G.day, 'hire', u, n, r.ok, 'gold ' + g + ' -> ' + Economy.stock('you').gold); return r; };
  GameEvents.on('dayEnd', () => { const h = Play.mine()[0]; say('-- day ' + G.day, h ? h.x + ':' + h.y + ' oil ' + h.oil.toFixed(1) + '/' + h.oilMax + ' ' + army(h.army) : 'no hero', '| his:', G.castles.filter((k) => k.side === 'regent').map((k) => k.id + ' ' + army(k.garrison) + ' = ' + Math.round(Army.power(k.garrison))).join(' '), G.heroes.filter((q) => q.side === 'regent').map((q) => q.who + ' ' + q.x + ':' + q.y + ' ' + Math.round(Heroes.power(q))).join(' ')); });
  return 1; })()`;

module.exports = async ({ page, desktop, phone, ev, shot, tap, click, sleep, log }) => {
  const touch = process.env.PLAY === 'phone', level = process.env.LEVEL || 'medium', W = touch ? 873 : 1280, H = touch ? 393 : 720, t0 = Date.now();
  await (touch ? phone : desktop)(W, H);
  await page('starglass', 1500);
  await ev(`localStorage.clear(); I18N.set('${process.env.PLAYLANG || 'en'}'); UI.refresh(); window.__err = []; addEventListener('error', (e) => __err.push(e.message)); addEventListener('unhandledrejection', (e) => __err.push(String(e.reason && e.reason.stack || e.reason))); 1`);
  await ev(BRAIN);
  if (process.env.TRACE) await ev(TRACE);
  let hand = process.env.FIGHT !== 'quick', acts = 0, stuck = 0, trouble = '', day = 0;
  const count = {}, once = new Set(), tag = touch ? 'play-p-' : 'play-', pic = async (n) => { if (!once.has(n)) { once.add(n); await shot(tag + n); } };
  const hit = async (x, y) => { acts++; await (touch ? tap(x, y) : click(x, y)); await sleep(110); };
  const press = async (sel) => {
    const p = await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.offsetWidth && e.getAttribute('aria-disabled') !== 'true' && !e.disabled); if (!el) return null; el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return t && el.contains(t) ? { x, y } : null; })()`);
    if (!p || p.x === undefined) return false;
    await hit(p.x, p.y);
    return true;
  };
  const skip = (id) => ev(`Brain.skip.add(${JSON.stringify(id)}); 1`);

  // answers whatever window is open; true = there was one
  async function answer() {
    const n = await ev('UI.name');
    if (!n) return false;
    count[n] = (count[n] || 0) + 1;
    if (n === 'castle') {
      for (let i = 0; i < 6; i++) {
        if (!await ev(`(() => { const b = document.querySelector('.best .main'); return !!b && b.dataset.do !== 'close'; })()`) || !await press('.best .main')) break;
        if (await ev(`UI.args.tab === 'lens'`)) await press('.list .main');
      }
      await pic('castle');
      await press('.win .x');
    } else if (n === 'fight') {
      await pic('forecast');
      const f = await ev(`({ word: UI.args.F.say && UI.args.F.say.word, defend: !!UI.args.defend, id: UI.args.F.target })`);
      if (await press('.talk .btn')) count.talk = (count.talk || 0) + 1;
      else if (f.defend || f.word === 'easy' || f.word === 'fair') { if (hand && await press('[data-result="hand"]')) { hand = false; await battle(); } else await press('[data-result="quick"]'); }
      else { await skip(f.id); await press('[data-result="leave"]'); }
    } else if (n === 'visit') { if (!await press('.win .main')) await press('.win [data-safe]'); }
    else if (n === 'level') { await pic('level'); await press('[data-do="ability"]'); await press('[data-do="skill"]'); await press('[data-do="learn"]'); }
    else if (n === 'evening') await press('[data-result="end"]');
    else if (!await press('.win [data-safe]')) await press('.win .x');
    return true;
  }
  // the battle: three strokes on the first enemy by two taps each (or Defend), then Auto
  async function battle() {
    await sleep(1200); await pic('battle');
    for (let turn = 0; turn < 3; turn++) {
      const s = await ev(`(() => { const B = BattleView.state && BattleView.state.B, s = B && !B.result && Battle.active(B); if (!s) return null; const foe = B.stacks.find((k) => k.side !== s.side && k.n > 0); return foe ? BattleView.spot(foe.id) : null; })()`);
      if (s && s.x !== undefined) { await hit(s.x, s.y); await sleep(250); await pic('battle-aim'); await hit(s.x, s.y); await sleep(1500); }
      await press('#battle .acts [data-id="defend"]'); await sleep(1200);
    }
    if (!await press('#battle .acts [data-id="auto"]')) log('  no Auto button to press');
    for (let i = 0; i < 240 && !await ev(`!!document.querySelector('#battle .over .foot button')`); i++) await sleep(250);
    await pic('battle-end'); count.byHand = 1;
    for (let i = 0; i < 10 && !await ev(`document.getElementById('battle').hidden`); i++) { await press('#battle .over .foot button:last-child'); await sleep(400); }
    if (!await ev(`document.getElementById('battle').hidden`)) trouble = 'the battle does not close';
  }
  // brings a place into the middle with the small map, then taps it: the way; then again or Go: the walk
  async function walk(t) {
    const on = () => ev(`(() => { const [x, y] = MapView.toScreen(${t.x}, ${t.y}), e = document.elementFromPoint(x, y); return { x, y, ok: !!e && e.id === 'map' }; })()`);
    let p = await on();
    if (!p.ok || p.x < 60 || p.x > W - 60 || p.y < 60 || p.y > H - 60) {
      const m = await ev(`(() => { const r = document.querySelector('.lens').getBoundingClientRect(), k = Math.min(r.width / World.w, r.height / World.h); return { x: r.left + (r.width - World.w * k) / 2 + (${t.x} + 0.5) * k, y: r.top + (r.height - World.h * k) / 2 + (${t.y} + 0.5) * k }; })()`);
      await hit(m.x, m.y); await sleep(120); p = await on();
    }
    if (!p.ok) return 'under a panel: ' + t.x + ',' + t.y;
    // the way of yesterday is still set: then the first tap already goes
    const set = await ev(`!!Play.way && Play.way.x === ${t.x} && Play.way.y === ${t.y}`), where = 'Play.hero() ? JSON.stringify([Play.hero().x, Play.hero().y, Play.hero().oil]) : ""', from = await ev(where);
    await hit(p.x, p.y);
    const w = set ? t.x + ':' + t.y : await ev('Play.way ? Play.way.x + ":" + Play.way.y : null');
    if (w !== t.x + ':' + t.y) return 'the tap on ' + t.x + ',' + t.y + ' made the way ' + w + ' (' + await ev(`(() => { const q = MapView.hitAt(${p.x}, ${p.y}), s = MapView.toScreen(${t.x}, ${t.y}); return 'hit ' + q.kind + ' ' + q.id + ' ' + q.x + ',' + q.y + ', the place is ' + Math.round(Math.hypot(s[0] - ${p.x}, s[1] - ${p.y})) + ' px off; ' + (document.querySelector('.toast:last-child') || {}).textContent; })()`) + ')';
    await pic('way');
    if (!set) { if (acts % 2) await press('.way .main'); else { p = await on(); await hit(p.x, p.y); } }
    for (let i = 0; i < 90 && await ev(`Play.busy === 'walk'`); i++) await sleep(90);
    if (from === await ev(where) || await ev('UI.busy')) await skip(t.id);
    return '';
  }

  await press('.levels [data-id="' + level + '"]'); await press('[data-do="fresh"]'); await press('[data-do="begin"]'); await sleep(1500);
  if (!await ev('Play.on')) trouble = 'the mission does not begin';
  while (Date.now() - t0 < 565000 && !trouble) {
    if (await ev('UI.name') === 'over') break;
    if (await answer()) { if (++stuck > 60) trouble = 'stuck in the window ' + await ev('UI.name'); continue; }
    if (await ev('!!Play.busy || !!G.over')) { await sleep(120); continue; }
    const d = await ev('G.day');
    if (d !== day) {
      day = d; stuck = 0;
      if (d % 7 === 1 || d < 3) log('day ' + d + ': ' + await ev(`(() => { const h = Play.mine()[0]; return (h ? 'level ' + h.level + ', power ' + Math.round(Heroes.power(h)) : 'no hero') + ', gold ' + Economy.stock('you').gold + ', workings ' + Object.values(G.objects).filter((o) => o.t === 'mine' && o.owner === 'you').length; })()`));
      if (d === 8 || d === 15) await pic('day' + d);
      // the pictures of a release: the ground painted, no message standing
      if ((d === 12 || d === 18 || d === 30) && await ev('!!Play.hero() && !UI.busy')) {
        await ev('UI.hush(); { const h = Play.hero(); MapView.centre(h.x, h.y); } 1'); await sleep(5000); await pic('map' + d);
        await press('.dock .face.on'); if (await ev(`UI.name === 'hero'`)) { await sleep(400); await pic('hero' + d); await press('.win .x'); }
        if (await press('.dock .plans')) { await sleep(400); await pic('plans' + d); await press('.win .x'); }
        await press('.dock .keep'); if (await ev(`UI.name === 'castle'`)) { await sleep(500); await pic('castle' + d); }
      }
      await press('.dock .keep'); continue;
    }
    const t = await ev('Brain.next()');
    if (t && t.choose) { await press('.dock .face[data-id="' + t.choose + '"]'); if (++stuck > 60) trouble = 'a hero cannot be chosen'; continue; }
    if (t && t.x !== undefined && await ev('Play.hero().oil >= 3')) { const e = await walk(t); if (e) { count.miss = (count.miss || 0) + 1; await skip(t.id); if (count.miss < 8) log('  ' + e); } continue; }
    if (!await press('.dusk')) { await sleep(200); if (++stuck > 60) trouble = 'End day cannot be pressed'; }
  }
  await sleep(500); await shot(tag + 'end');
  const r = await ev('({ over: G.over, day: G.day, lamps: Turn.result().lamps, fights: Turn.result().fights, record: Campaign.data().missions.m1 || null, err: __err })');
  log(JSON.stringify(count));
  if (process.env.TRACE) log((await ev('__log.join("\\n")')));
  if (r.err && r.err.length) trouble = trouble || 'errors: ' + r.err.slice(0, 3).join(' | ');
  if (r.over === 'won' && !trouble) { await press('[data-result="title"]'); await sleep(300); if (await ev('UI.name') !== 'title') trouble = 'the end does not lead to the title'; }
  log(r.over === 'won' && !trouble ? 'PLAY OK: won on day ' + r.day + ', lamps ' + r.lamps + ', fights ' + r.fights + ', ' + acts + (touch ? ' taps' : ' clicks') + ', record ' + JSON.stringify(r.record) + ', ' + Math.round((Date.now() - t0) / 1000) + ' s' : 'PLAY FAIL: ' + (trouble || r.over || 'time is over') + ' on day ' + r.day);
};
