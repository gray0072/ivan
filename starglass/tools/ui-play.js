'use strict';

// Starglass — a mission from the title to the win by real clicks or taps only: a script in the page looks and thinks (BRAIN,
// with the player's fog; the first two weeks go to the land, then to his castles), every act goes through the mouse or a finger. It leads the first fight by hand (three turns, then
// Auto), the others by the quick result. A steps file, about 5 minutes:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-play.js <out-dir> --port 9344 --limit 590
// MISSION=m2|m3|m4|m5|m6 (m1 when it is not given) begins on the campaign screen, as if the missions before were won; TIME=900 seconds of play
// at most (565; give --limit a little more). After the win it goes on to the next mission and looks at what Ilva has brought along.
// PLAY=phone plays at 873 × 393 with taps · LEVEL=easy|medium|hard (medium) · FIGHT=quick never leads by hand
// PLAYLANG=ru plays in Russian (the pictures of a release: map, castle, hero, plans, forecast, battle)
// STEPS=10 photographs every window and every step of the first ten days and stops there: what a child sees who has read nothing
// TRACE=1 prints every fight and hiring · The last line: "PLAY OK: won on day n …" or "PLAY FAIL: …".

const siege = require('./ui-siege');

const BRAIN = `window.Brain = { skip: new Set(), day: 0, was: -9, stood: 0, saw: {}, tried: {},
  // a player cannot tap land he has not seen: then the known place nearest to the castle, from there he sees further
  known(t, h, c, reach) {
    if (!t || Fog.seen('you', t.x, t.y, c.l)) return t && { ...t, l: c.l };
    let best = null;
    for (let y = 0; y < World.h; y++) for (let x = 0; x < World.w; x++) {
      const d = Math.hypot(x - c.x, y - c.y);
      if ((best && d >= best.d) || (x === h.x && y === h.y && c.l === h.l) || !Fog.seen('you', x, y, c.l) || reach(x, y, c.l) === Infinity || this.skip.has('to' + x + ':' + y)) continue;
      best = { x, y, l: c.l, d };
    }
    return best;
  },
  // the rim of the known land on both layers; with a castle c: where new land is found on the way to it, not where it is nearest
  rim(h, reach, c) {
    let best = null;
    for (let l = 0; l < World.depth; l++) for (let y = 1; y < World.h - 1; y++) for (let x = 1; x < World.w - 1; x++) {
      const oil = reach(x, y, l), v = oil + (c ? 1.6 * Math.hypot(x - c.x, y - c.y) : 0);
      if (oil === Infinity || oil < 3 || v >= (best ? best.v : Infinity) || !Fog.seen('you', x, y, l) || !World.passable(x, y, l, h) || World.guardNear(x, y, l) || this.skip.has(this.edge(x, y, l)) || this.tried[this.edge(x, y, l)] > 1) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => Fog.seen('you', x + a, y + b, l))) continue;
      best = { x, y, l, oil, v };
    }
    return best;
  },
  // the strength to go for a castle: from afar nobody knows its watch, so she goes to look; what she saw counts for ten days
  need(h, c) {
    const g = Fights.guess(h, c), m = this.saw[c.id];
    if (Fog.inSight('you', c.x, c.y, c.l)) { this.saw[c.id] = { day: G.day, g }; return 1.3 * g; }
    return m && G.day - m.day < 10 ? 1.4 * m.g : Math.min(1.5 * g, 2600);
  },
  // the known plan of a captain who comes for this castle and is stronger than its watch
  threat(c) { return Regent.plans().find((p) => p.target.castle === c.id && World.hero(p.hero) && Heroes.power(World.hero(p.hero)) > 0.8 * Army.power(c.garrison)); },
  // mission 6: a ship first, lamps on the way, the guards before the castle she sails for (every landing is watched), the dam once its keeper is beaten
  sea(h, o, power) {
    if (o.t === 'harbour') return h.ship || Economy.short('you', SEA.price) ? 0 : 9000;
    if (o.t === 'sealamp') return o.owner === 'you' || h.oil < SEA.light + 1 ? 0 : 900;
    if (o.t === 'stopgap') return G.objects[MISSIONS[G.mission].sea.tide.keeper] || Links.done('dam') || h.oilMax < 8 ? 0 : 5000;
    if (o.t === 'guards') { const c = G.castles.filter((k) => k.side === 'regent').sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; return c && G.day > 14 && power > this.need(h, c) && Math.hypot(c.x - o.x, c.y - o.y) < 12 ? 9000 : 1100; }
    return null;
  },
  edge: (x, y, l) => 'e' + (l ? 'b' : '') + x + ':' + y,
  // mission 4: a link that opens a castle, a ring nobody has gone through, a page
  ice(h, o) {
    if (o.t === 'link') { const k = Links.def(o.link), { oil = 0, ...res } = k.cost || {}, c = World.castle({ door: 'sealwax', bell: 'sealwax', dam: 'countersign' }[k.id]); return Links.done(k.id) || !Links.list().some((q) => q.id === k.id) || Economy.short('you', res) || oil > h.oilMax || (c && c.side === 'you') ? 0 : c ? 6000 : 1500; }
    if (o.t === 'portal') { const p = Gates.other(o); return !Gates.awake(o) ? 0 : Fights.guarded(h, o) ? 2500 : p && Gates.open(o, h).ok && !Fog.seen('you', p.x, p.y, p.l) ? 2600 : 0; }
    return o.t === 'page' && !(o.by || []).includes('you') ? 1000 : 0;
  },
  next() {
    if (this.day !== G.day) { this.day = G.day; this.skip.clear(); if (G.day % 7 === 1) this.tried = {}; }
    const heroes = Play.mine().slice().sort((a, b) => Heroes.power(b) - Heroes.power(a)), h = heroes[0];
    if (!h) return null;
    if (this.city && Siege.on()) return this.city(heroes);
    if (h.id !== Play.sel) return { choose: h.id };
    // she stands in the gate while he is near, four evenings at most
    const post = G.castles.find((c) => c.side === 'you' && c.guest === h.id), foe = post && this.threat(post);
    if (!foe) this.stood = 0; else if (foe.due - G.day <= 2 && this.stood < 4) { this.stood++; return null; }
    const reach = Path.flood(h), power = Heroes.power(h), list = [];
    const near = (o) => { const l = o.l || 0; let v = reach(o.x, o.y, l); for (let d = 0; d < 9; d++) v = Math.min(v, reach(o.x + d % 3 - 1, o.y + Math.floor(d / 3) - 1, l)); return v; };
    const put = (o, value, id) => { const oil = near(o); if (oil < Infinity && !this.skip.has(id) && (G.castles.some((c) => c.id === id) || !(this.tried[id] > 4))) list.push({ x: o.x, y: o.y, l: o.l || 0, id, score: value / (1.5 + oil / h.oilMax) }); };
    for (const c of G.castles) {
      if (c.side === 'regent') { const seen = Fog.seen('you', c.x, c.y, c.l), far = near(c) === Infinity; if (far && !seen) { const t = this.rim(h, reach, c); if (t) put(t, G.day < 15 ? 600 : 3000, this.edge(t.x, t.y, t.l)); } else if (power > this.need(h, c) || !Play.home().length) { const t = far && World.depth < 2 ? this.known(Regent.toward(h, c, reach), h, c, reach) : null; if (t) put(t, G.day < 15 ? 600 : 5000, 'to' + t.x + ':' + t.y); else put(c, Play.home().length ? 14000 : 90000, c.id); } }
      else if (c.guest === h.id) this.was = G.day; else if (!c.guest) {
        // troops that wait at home are worth the way, the more the better (over the sea it is long, and every island is guarded); a castle he marches on needs her there in time
        const wait = Army.power(c.garrison) + Castles.hirelings(c).reduce((s, r) => s + Army.unitPower(r.unit) * Castles.most(c, r.unit), 0), part = wait / power, p = this.threat(c);
        put(c, p && p.due - G.day <= Math.ceil(near(c) / h.oilMax) + 2 ? 40000 : part > 0.35 && G.day - this.was > 5 ? (4000 + 16000 * Math.min(1, part)) * (Sea.on() ? 3 : 1) : 0.1, c.id);
      }
    }
    for (const f of G.heroes) if (f.side === 'regent' && Fog.inSight('you', f.x, f.y, f.l) && power > 1.4 * Heroes.power(f)) put(f, 6000, f.id);
    // the wood of mission 3: a notice comes down first, groves are greeted, persons are heard and get what they asked for
    const wood = (o) => {
      const q = o.quest && Quests.at(o.quest), aim = (id) => Object.entries(Quests.all()).some(([k, Q]) => Q.aim.obj === id && Quests.at(k).s === 'taken');
      if (o.t === 'grove') return o.state !== 'stands' ? 0 : o.falls ? 7000 : o.owner === 'you' ? 0 : 1600;
      if (o.t === 'person') return q.s === 'new' ? 2500 : q.s === 'taken' && Quests.ready(o.quest) ? 5000 : 0;
      if (o.t === 'council') return Treaty.state().bands.length && h.army.filter(Boolean).length < ARMY_SLOTS - 1 ? 6000 : 0;
      return (o.t === 'find' || o.t === 'captive') && aim(o.id) ? 2500 : 0;
    };
    for (const id in G.objects) {
      const o = G.objects[id], special = wood(o);
      if (special) { if (Fog.knows('you', o) && !(Fights.guarded(h, o) && power < 1.6 * Fights.guess(h, o))) put(o, special, id); continue; }
      if (['grove', 'person', 'council', 'rootway', 'find', 'captive'].includes(o.t) || Treaty.on() && Treaty.refuse(o)) continue;
      if (['link', 'portal', 'page', 'twin', 'shaft'].includes(o.t)) { const v = Fog.knows('you', o) ? this.ice(h, o) : 0; if (v && !(Fights.guarded(h, o) && power < 1.6 * Fights.guess(h, o))) put(o, v, id); continue; }
      if (Sea.on()) { const v = this.sea(h, o, power); if (v !== null) { if (v && Fog.knows('you', o) && !(Fights.guarded(h, o) && power < 1.6 * Fights.guess(h, o))) put(o, v, id); continue; } }
      const worth = o.t === 'keeper' ? 4000 : o.t === 'guards' ? 1100 : World.rule(o).worth;
      if (!worth || o.owner === 'you' || !Fog.knows('you', o) || (o.t === 'dwelling' && !o.pool) || (o.by && o.by.includes && (o.by.includes(h.id) || o.by.includes('you')))) continue;
      if (Fights.guarded(h, o) && power < 1.6 * Fights.guess(h, o)) continue;
      if (o.t === 'shrine' && h.spells.includes(o.spell)) continue;
      put(o, worth, id);
    }
    // mission 6: the first hint shows the way to the harbour, before anybody has seen it
    const quay = Sea.on() && !h.ship && G.objects.quay1;
    if (quay && !Fog.knows('you', quay) && !Economy.short('you', SEA.price)) { const t = this.known(quay, h, { x: quay.x, y: quay.y, l: 0 }, reach); if (t) put(t, 9000, 'to' + t.x + ':' + t.y); }
    const e = this.rim(h, reach); if (e) put(e, 500, this.edge(e.x, e.y, e.l));
    const best = list.sort((a, b) => b.score - a.score)[0] || null;
    if (best) this.tried[best.id] = (this.tried[best.id] || 0) + 1;
    return best;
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
  await ev(BRAIN); if (process.env.MISSION === 'm5') await ev(siege.BRAIN);
  // in Russian and Swedish: every text the game asks for in this play and the table does not hold (English on the screen)
  await ev(`window.__plain = new Set(); { const t0 = tr; tr = (s, p) => { const t = I18N.lang === 'en' ? null : I18N.tables()[I18N.lang], k = String(s || ''); if (t && /[A-Za-z]{2}/.test(k.replace(/\\{\\w+\\}/g, '')) && !Object.prototype.hasOwnProperty.call(t, k) && !Object.values(t).includes(k)) __plain.add(k); return t0(s, p); }; } 1`);
  if (process.env.TRACE) await ev(TRACE);
  let hand = process.env.FIGHT !== 'quick', acts = 0, stuck = 0, trouble = '', day = 0, who = 'battle';
  const mission = process.env.MISSION || 'm1', LONG = 1000 * (process.env.TIME || 565), count = {}, once = new Set(), shown = new Set(), tag = (mission === 'm1' ? '' : mission + '-') + (touch ? 'play-p-' : 'play-'), pic = async (n) => { if (!once.has(n)) { once.add(n); await shot(tag + n); } };
  const hit = async (x, y) => { acts++; await (touch ? tap(x, y) : click(x, y)); await sleep(110); };
  const press = async (sel) => {
    const p = await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.offsetWidth && e.getAttribute('aria-disabled') !== 'true' && !e.disabled); if (!el) return null; el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return t && el.contains(t) ? { x, y } : null; })()`);
    if (!p || p.x === undefined) return false;
    await hit(p.x, p.y);
    return true;
  };
  // the words of persons, posts and groves: each kind is photographed once
  const said = async (n) => { const k = await ev(`(UI.args && UI.args.kind) || ''`); if (['post', 'lodge', 'village', 'toll', 'grove', 'person', 'council', 'rootway', 'captive', 'find', 'portal', 'link', 'page', 'twin', 'work', 'siegecamp', 'snowmen', 'harbour', 'stopgap', 'bottle', 'mast', 'attic', 'wreck', 'sleeper'].includes(k)) { count[k] = (count[k] || 0) + 1; await pic(n + '-' + k); } };
  const steps = +process.env.STEPS || 0; let step = 0;
  const walked = async () => { if (steps) { await sleep(250); await shot(tag + 'step' + String(++step).padStart(3, '0')); } };
  const skip = (id) => ev(`Brain.skip.add(${JSON.stringify(id)}); 1`);

  // answers whatever window is open; true = there was one
  async function answer() {
    const n = await ev('UI.name');
    if (!n) return false;
    count[n] = (count[n] || 0) + 1; await walked();
    if (n === 'visit' || n === 'found') await said(n);
    if (await siege.answer(n, { press, pic, sleep })) return true;
    if (n === 'castle') {
      for (let i = 0; i < 12; i++) {
        if (!await ev(`(() => { const b = document.querySelector('.best .main'); return !!b && b.dataset.do !== 'close'; })()`) || !await press('.best .main')) break;
        if (await ev(`UI.args.tab === 'lens'`)) await press('.list .main');
      }
      await pic('castle');
      await press('.win .x');
    } else if (n === 'fight') {
      await pic('forecast');
      // a fight with the people of the wood on one side is led by hand too, once
      if (mission === 'm3' && !once.has('rootfolk') && await ev(`UI.args.F.att.army.concat(UI.args.F.def.army).some((s) => s && UNITS[s.u].people === 'rootfolk')`)) { hand = true; once.add('rootfolk'); who = 'battle-rootfolk'; }
      const f = await ev(`({ word: UI.args.F.say && UI.args.F.say.word, defend: !!UI.args.defend, id: UI.args.F.target })`);
      if (await press('.talk .btn')) count.talk = (count.talk || 0) + 1;
      else if (f.defend || f.word === 'easy' || f.word === 'fair') { if (hand && await press('[data-result="hand"]')) { hand = false; await battle(who); who = 'battle'; } else await press('[data-result="quick"]'); }
      else { await skip(f.id); await press('[data-result="leave"]'); }
    } else if (n === 'visit') { if (!await press('.win .main')) await press('.win [data-safe]'); }
    else if (n === 'level') { await pic('level'); await press('[data-do="ability"]'); await press('[data-do="skill"]'); await press('[data-do="learn"]'); }
    else if (n === 'evening') await press('[data-result="end"]');
    else if (!await press('.win [data-safe]')) await press('.win .x');
    return true;
  }
  // the battle: three strokes on the first enemy by two taps each (or Defend), then Auto
  async function battle(as) {
    await sleep(1200); await pic(as);
    for (let turn = 0; turn < 3; turn++) {
      const s = await ev(`(() => { const B = BattleView.state && BattleView.state.B, s = B && !B.result && Battle.active(B); if (!s) return null; const foe = B.stacks.find((k) => k.side !== s.side && k.n > 0); return foe ? BattleView.spot(foe.id) : null; })()`);
      if (s && s.x !== undefined) { await hit(s.x, s.y); await sleep(250); await pic(as + '-aim'); await hit(s.x, s.y); await sleep(1500); }
      await press('#battle .acts [data-id="defend"]'); await sleep(1200); if (turn === 1) await pic(as + '-met');
    }
    if (!await press('#battle .acts [data-id="auto"]')) log('  no Auto button to press');
    for (let i = 0; i < 240 && !await ev(`!!document.querySelector('#battle .over .foot button')`); i++) await sleep(250);
    await pic(as + '-end'); count.byHand = (count.byHand || 0) + 1;
    for (let i = 0; i < 10 && !await ev(`document.getElementById('battle').hidden`); i++) { await press('#battle .over .foot button:last-child'); await sleep(400); }
    if (!await ev(`document.getElementById('battle').hidden`)) trouble = 'the battle does not close';
  }
  // brings a place into the middle with the small map, then taps it: the way; then again or Go: the walk
  async function walk(t) {
    // the place lies on the other side of the ice: the button over the small map turns the map over
    if (await ev(`Layers.two && MapView.l !== ${t.l || 0}`)) { if (!await press('.flip')) return 'no button turns the map over to ' + t.x + ',' + t.y; count.flip = (count.flip || 0) + 1; for (let i = 0; i < 60 && await ev('Layers.busy'); i++) await sleep(60); await sleep(150); }
    const on = () => ev(`(() => { const [x, y] = MapView.toScreen(${t.x}, ${t.y}), e = document.elementFromPoint(x, y); return { x: Math.round(x), y: Math.round(y), ok: !!e && e.id === 'map', by: e && e.id !== 'map' ? ((e.closest('#hud > *, .win, #toasts, body > *') || e).className || e.tagName) + ' / ' + e.className : UI.name || '' }; })()`);
    let p = await on();
    // twice, because the lens itself steps up in the corner of the land
    for (let i = 0; i < 3 && (!p.ok || p.x < 60 || p.x > W - 60 || p.y < 60 || p.y > H - 60); i++) {
      const m = await ev(`(() => { const r = document.querySelector('.lens').getBoundingClientRect(), k = Math.min(r.width / World.w, r.height / World.h); const in_ = (v, a) => Math.min(a * 0.92, Math.max(a * 0.08, v)); return { x: r.left + in_((r.width - World.w * k) / 2 + (${t.x} + 0.5) * k, r.width), y: r.top + in_((r.height - World.h * k) / 2 + (${t.y} + 0.5) * k, r.height) }; })()`);      // its corners are round
      await hit(m.x, m.y); await sleep(260); p = await on();
    }
    if (!p.ok) return 'under a panel: ' + t.x + ',' + t.y + ' at ' + p.x + ':' + p.y + ' (' + p.by + ')';
    // the way of yesterday is still set: then the first tap already goes
    const set = await ev(`!!Play.way && Play.way.x === ${t.x} && Play.way.y === ${t.y} && (Play.way.l || 0) === ${t.l || 0}`), where = 'Play.hero() ? JSON.stringify([Play.hero().x, Play.hero().y, Play.hero().l, Play.hero().oil]) : ""', from = await ev(where);
    await hit(p.x, p.y);
    const w = set ? t.x + ':' + t.y : await ev('Play.way ? Play.way.x + ":" + Play.way.y : null');
    if (w !== t.x + ':' + t.y) return 'the tap on ' + t.x + ',' + t.y + ' made the way ' + w + ' (' + await ev(`(() => { const q = MapView.hitAt(${p.x}, ${p.y}), s = MapView.toScreen(${t.x}, ${t.y}); return 'hit ' + q.kind + ' ' + q.id + ' ' + q.x + ',' + q.y + ', the place is ' + Math.round(Math.hypot(s[0] - ${p.x}, s[1] - ${p.y})) + ' px off; ' + (document.querySelector('.toast:last-child') || {}).textContent; })()`) + ')';
    await pic('way');
    if (!set) { if (acts % 2) await press('.way .main'); else { p = await on(); await hit(p.x, p.y); } }
    for (let i = 0; i < 90 && await ev(`Play.busy === 'walk'`); i++) await sleep(90);
    if (from === await ev(where) || await ev('UI.busy')) await skip(t.id);
    return '';
  }

  // the missions before count as won; Ilva begins fresh (the chain with her satchel is the run of the mission before)
  if (mission !== 'm1') await ev(`(() => { const d = { missions: {} }; for (const id of CAMPAIGN.slice(0, CAMPAIGN.indexOf('${mission}'))) d.missions[id] = { lamps: 3, day: 24, difficulty: '${level}', ilva: null }; Store.setJSON(STORE_KEYS.campaign, d); UI.refresh(); return 1; })()`);
  await ev(`if (!RELEASED.includes('${mission}')) RELEASED.push('${mission}'); UI.refresh(); 1`);
  await press('.levels [data-id="' + level + '"]');
  if (mission === 'm1') await press('[data-do="fresh"]'); else { await press('[data-do="missions"]'); await sleep(300); await pic('campaign'); await press('.star[data-id="' + mission + '"]'); await press('[data-do="play"]'); await sleep(200); await pic('briefing'); }
  await press('[data-do="begin"]'); await sleep(1500);
  if (await ev('G.mission') !== mission) trouble = 'another mission begins: ' + await ev('G.mission');
  if (!await ev('Play.on')) trouble = 'the mission does not begin';
  while (Date.now() - t0 < LONG && !trouble) {
    if (await ev('UI.name') === 'over') break;
    if (await answer()) { if (++stuck > 60) trouble = 'stuck in the window ' + await ev('UI.name'); continue; }
    if (await ev('!!Play.busy || !!G.over || Layers.busy')) { await sleep(120); continue; }
    const d = await ev('G.day');
    if (steps && d > steps) { log('STEPS: ' + step + ' pictures of ' + steps + ' days'); return; }
    if (d !== day) {
      day = d; stuck = 0;
      if (d % 7 === 1 || d < 3) log('day ' + d + ': ' + await ev(`(() => { const h = Play.mine()[0]; return (h ? 'level ' + h.level + ', power ' + Math.round(Heroes.power(h)) : 'no hero') + ', gold ' + Economy.stock('you').gold + ', workings ' + Object.values(G.objects).filter((o) => o.t === 'mine' && o.owner === 'you').length; })()`));
      if (d === 8 || d === 15) await pic('day' + d);
      if (mission === 'm2' && d > 5 && !once.has('eclipse') && await ev(`Sky.phase() === 'eclipse' && !!Play.hero() && !UI.busy`)) { await ev('UI.hush(); { const c = Play.home()[0]; MapView.centre(c.x + 6, c.y); } 1'); await sleep(400); for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); await pic('eclipse'); }
      // the pictures of a release: the ground painted, no message standing
      if ((d === 12 || d === 18 || d === 30) && await ev('!!Play.hero() && !UI.busy')) {
        await ev('UI.hush(); { const h = Play.hero(); MapView.centre(h.x, h.y); } 1'); await sleep(5000); await pic('map' + d);
        await press('.dock .face.on'); if (await ev(`UI.name === 'hero'`)) { await sleep(400); await pic('hero' + d); await press('.win .x'); }
        if (await press('.dock .plans')) { await sleep(400); await pic('plans' + d); await press('.win .x'); }
        await press('.dock .keep'); if (await ev(`UI.name === 'castle'`)) { await sleep(500); await pic('castle' + d); }
      }
      for (const id of await ev(`Play.home().map((c) => c.id)`)) if (!await ev('UI.busy || !!Play.busy')) { await press('.dock .keep[data-id="' + id + '"]'); await answer(); }
      if (mission === 'm5' && await ev('UiSiege.now() && !UI.busy && !Play.busy')) { if (!await press('.treaty [data-hud="city"]')) log('  day ' + d + ': the window of the city does not open'); await answer(); }
      continue;
    }
    // under the ice for the first time, and the links he knows of
    if (mission === 'm4' && !once.has('below') && await ev('MapView.l === 1 && !!Play.hero() && Play.hero().l === 1 && !UI.busy')) { await ev('UI.hush(); { const h = Play.hero(); MapView.centre(h.x, h.y); } 1'); for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); await pic('below'); }
    if (mission === 'm4' && !once.has('links') && await ev('UiLinks.open().length > 1 && !UI.busy') && await press('.dock .links')) { await sleep(400); await pic('links'); await press('.win [data-safe]'); }
    // the first evening somebody storms, and the friends by the lamps
    if (mission === 'm5' && !once.has('tonight') && await ev(`UiSiege.now() && !UI.busy && Siege.storms().some((p) => p.due <= G.day)`)) { await ev(`UI.hush(); { const o = G.objects[Siege.storms()[0].target.gate || 'noon']; MapView.centre(o.x, o.y); } 1`); for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); await sleep(300); await pic('tonight'); }
    // at sea for the first time by lamplight, the chip and its window, the day after the sea has fallen
    if (mission === 'm6' && !shown.has('sea') && await ev(`!!Play.hero() && Sea.afloat(Play.hero()) && Sea.light()[Play.hero().y * World.w + Play.hero().x] === 1 && !UI.busy`)) { shown.add('sea'); await ev('UI.hush(); { const h = Play.hero(); MapView.centre(h.x, h.y); } 1'); for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); await pic('sea'); }
    if (mission === 'm6' && !shown.has('tide') && await ev('!!Sea.tide() && !UI.busy') && await press('.treaty .chip')) { shown.add('tide'); await sleep(400); await pic('tide'); await press('.win [data-safe]'); }
    if (mission === 'm6' && !shown.has('dry') && await ev(`Links.done('dam') && !UI.busy && !!Play.hero()`)) { shown.add('dry'); await ev('UI.hush(); MapView.centre(48, 31); 1'); for (let i = 0; i < 80 && !await ev('Ground.ready'); i++) await sleep(150); await sleep(4000); await pic('dry'); }
    const t = await ev('Brain.next()');
    if (t && t.choose) { await press('.dock .face[data-id="' + t.choose + '"]'); if (++stuck > 60) trouble = 'a hero cannot be chosen'; continue; }
    if (t && t.x !== undefined && await ev('Play.hero().oil >= 3')) { const e = await walk(t); if (e) { count.miss = (count.miss || 0) + 1; await skip(t.id); if (count.miss < 8) log('  ' + e); } await walked(); continue; }
    if (!await press('.dusk')) { await sleep(200); if (++stuck > 60) trouble = 'End day cannot be pressed'; }
  }
  await sleep(500); await shot(tag + 'end');
  const r = await ev('({ over: G.over, day: G.day, lamps: Turn.result().lamps, fights: Turn.result().fights, record: (Campaign.data().missions || {})[G.mission] || null, err: __err })');
  log(JSON.stringify(count));
  if (process.env.TRACE) log((await ev('__log.join("\\n")')));
  const plain = await ev('[...__plain]'); if (plain.length) log('NOT TRANSLATED: ' + JSON.stringify(plain));
  if (r.err && r.err.length) trouble = trouble || 'errors: ' + r.err.slice(0, 3).join(' | ');
  if (r.over === 'won' && !trouble) {
    // on to the next mission by its button: the campaign, the briefing, the first day with what was carried
    const next = await ev(`Campaign.next('${mission}')`);
    if (typeof next === 'string') {
      const had = await ev(`Campaign.kept('${next}')`);
      await press('[data-result="next"]'); await sleep(500); if (await ev('UI.name') !== 'campaign') trouble = 'Next does not lead to the campaign'; await pic('next-campaign');
      await press('[data-do="play"]'); await sleep(200); await press('[data-do="begin"]'); await sleep(2000); await pic('next-begins');
      const b = await ev(`({ m: G.mission, day: G.day, level: Play.hero() && Play.hero().level, cap: Carry.cap(G.mission), spells: Play.hero() && Play.hero().spells.length, gear: Play.hero() && Object.values(Play.hero().gear).filter(Boolean).length + Play.hero().bag.length })`);
      log('  had ' + JSON.stringify(had && { level: had.level, spells: had.spells.length, gear: had.gear.length }) + ', begins ' + JSON.stringify(b));
      if (b.m !== next || b.day !== 1 || (had && b.level !== Math.min(had.level, b.cap) && b.level < 1) || (had && b.spells < Math.min(6, had.spells.length))) trouble = trouble || 'the next mission begins wrong';
    } else { await press('[data-result="title"]'); await sleep(300); if (await ev('UI.name') !== 'title') trouble = 'the end does not lead to the title'; }
  }
  log(r.over === 'won' && !trouble ? 'PLAY OK: won on day ' + r.day + ', lamps ' + r.lamps + ', fights ' + r.fights + ', ' + acts + (touch ? ' taps' : ' clicks') + ', record ' + JSON.stringify(r.record) + ', ' + Math.round((Date.now() - t0) / 1000) + ' s' : 'PLAY FAIL: ' + (trouble || r.over || 'time is over') + ' on day ' + r.day);
};
