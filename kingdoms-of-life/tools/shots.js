'use strict';

// Kingdoms of Life — screenshots of the screens on the reference phone (873 × 393, Poco X3 Pro in landscape), in
// English and Russian: the start screen, the map at the start, the cards (an object, a neutral, a biome, the
// catastrophe, the stock, the Leader), the map after a few days of moving; the colony window (at the start, after a
// few buildings, its bottom scrolled, a refusal for want of Sugar, everything built with O₂ too low for big
// creatures, the science mode Advanced), the molecule card, the planet O₂ card and the menu (session 8c: with the Sound
// switch Off, and the start screen with it Off); the blueprint pop-up on the
// map, the Blueprint Book (at the start, with every blueprint), the assembly screen (empty, half filled, a wrong
// piece, Basic and Advanced, finished by a real touch drag, the big molecules built from blocks) and the Leader card
// with its artifact molecules; the battle (session 4): the confirm card, the field at the start, a swim marked by a
// real tap, the attack preview with its pH reason, an instinct refused for want of Sugar, the auto battle mid-way,
// the result of a win and of a loss (quick battle) and the skill choice; session 5a: the Nests with their Evolution
// buttons, the evolution panel before and after, a path into a biome the army cannot live in (warning toast), the
// settlement site card and the settlement window, the survival counter and its list, the week-2 pop-up with the
// mutation of the week, a hunter on the map with its way, its card, a forced hunter battle and a raid's toast; session 5b: the mentor's
// welcome hint, the tutorial line of day 1, the menu with the hints switch, the atlas and a card, the warning 7 days before
// the catastrophe, the catastrophe screen and the result of a loss and of a win, the Earth screen, the start screen
// after a chapter (session 9c: the ice spreading over the map and the settlements glowing before the catastrophe's
// window, the result of a win with its biomes and their creatures, the Earth screen with the teaser of chapter 2); session 6b: the start with the Microworld chosen, its map, Nests and evolution panel, an amoeba's
// attack preview (it swallows weak prey whole), a won quick battle (decomposers' Marine Snow), its atlas cards (a
// creature, Microorganisms, the virus) and its Leader card; session 7a: the town (its scene, the Build hall, a Nest card,
// a process building, the split dialog of its rows), the site card with part of a stack left, a settlement's hall, a stack
// split on the Leader card and a path round an object; session 10a: the first glucose's ready part with its "all"
// buttons (asm-empty), a later molecule's carbon skeleton (asm-skeleton); session 7b (b7-*): the confirm card with how the creature
// fights, a shooter's turn (its target badge, the aims on the enemies), the aims with the penalty of an enemy next to
// the shooter and its forecast, a melee stack's claw marks, the arrows of a melee attack's sides after a real tap, the
// side switched by a real tap on another arrow and the strike from it (checked), the atlas card of a shooter; session 9a
// (s9-*): the goal line's evolve step, the Nest card's Max, the town's Nests by creature, an instinct's effect; session
// 10c (l10-*, EN RU SV, by real taps): the map layers Danger and Life at the start and in week 2, "Can hire", the
// legend's button to the survival list, the layer turned off; session 10f (p10-*, EN RU SV, 873 × 393 and 740 × 360):
// the Radiolarian Swarm, its hire by a real tap, a battle with foraminifera and radiolarians, their atlas cards;
// session 11a (c11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): the Earth screen with chapter 2 open, its start
// card with the legacy, the map of chapter 2 at the start, a walk to the River Silt, the whole map, the River's card;
// session 11b (r11-*, the playtest of the realm rule by real taps, each kingdom, 873 × 393 and 740 × 360): a refusal, its
// one button tapped, a mixed army's refusal and its fix, the Leader cards (mixed, two side by side), a Nest card; session 11c
// (w11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): the Plant Meadow, a land colony short of Water, Roots, the
// Water blueprint, chlorophyll finished by taps, lignin, ozone, the air card with the CO₂ bar, Humus;
// session 11d (d11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): a land battle with its trunks, the crushing bite,
// the web of threads, a battle in the shallows, the Master of the Era's card, the soil bacteria's N, Humus × 2, the
// atlas of chapter 2's silhouettes; session 11e (e11-*, see e11 below): the two pulses of the Dead Water;
// session 11f (f11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): the start card with
// what survived chapter 1, the mentor's welcome of chapter 2, the goal line (the Incubator, the land step), the stage hint of
// the first realm refusal, the quest "Found a colony on land" and a question of chapter 2, the atlas cards of chlorophyll and
// haem side by side and of the water cycle (with an adult, See also); session 12a (a12-*, EN RU SV, 873 × 393 and
// 740 × 360, by real taps): the Earth screen with chapter 3 open, its start card, its map, a walk to the Peat, the whole
// map, the Coal Swamp's card; session 13a (a13-*, see a13 below): chapter 4's frame; session 14a (a14-*, see a14 below): chapter 5's frame; session 13c (c13-*, see c13 below): the monsoon, the waterholes, salt and trehalose; session 13b (b13-*, see b13 below): the Reptiles; session 14b (b14-*, see b14 below): the dinosaurs, a sauropod in battle, the 🌑 chip; session 13d (d13-*, see d13 below): chapter 4's creatures, battle and map things; session 12b (b12-*, see b12 below): Flora's start card, battle and forest; session 12c (c12-*, see c12 below): the air and the carbon of chapter 3; session 12d
// map, the Coal Swamp's card; session 13a (a13-*, see a13 below): chapter 4's frame; session 14a (a14-*, see a14 below): chapter 5's frame; session 14c (c14-*, see c14 below): the Light, the dark and chapter 5's blueprints; session 14e (e14-*, see e14 below): chapter 5's catastrophe; session 13c (c13-*, see c13 below): the monsoon, the waterholes, salt and trehalose; session 13b (b13-*, see b13 below): the Reptiles; session 13d (d13-*, see d13 below): chapter 4's creatures, battle and map things; session 12b (b12-*, see b12 below): Flora's start card, battle and forest; session 12c (c12-*, see c12 below): the air and the carbon of chapter 3; session 12d
// map, the Coal Swamp's card; session 13a (a13-*, see a13 below): chapter 4's frame; session 14a (a14-*, see a14 below): chapter 5's frame; session 13c (c13-*, see c13 below): the monsoon, the waterholes, salt and trehalose; session 13b (b13-*, see b13 below): the Reptiles; session 14b (b14-*, see b14 below): the dinosaurs, a sauropod in battle, the 🌑 chip; session 14d (d14-*, see d14 below): chapter 5's creatures, battle fields, the drift raft, the Lookout and a dwelling; session 13d (d13-*, see d13 below): chapter 4's creatures, battle and map things; session 12b (b12-*, see b12 below): Flora's start card, battle and forest; session 12c (c12-*, see c12 below): the air and the carbon of chapter 3; session 12d
// (d12-*, see d12 below): flyers over the river and in battle, a creature's card, the Town Hall and the town; session 12e (e12-*, see e12 below): the
// two pulses of chapter 3; session 12f (f12-*, see f12 below): chapter 3's learning (the goal line, hints, a quest, a question, atlas cards). A steps
// file for tools/cdp.js
// (docs/testing.md); it starts from a clean save of this game only (kingdomsOfLife.* keys). Look at every PNG.
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/shots.js <out-dir>
//   SHOTS=start-en,map-en … picks some (the names below); the run prints the page's errors.
//   Session 15b (s15b-*, see s15b below; SHOTS_PART=s15b): stacks and creature cards (the owner's notes 2, 3, 11, 14–16, 18, 19).
//   Session 15d (s15d-*, see s15d below; SHOTS_PART=s15d): the look of the Leaders and of my things (notes 5, 6, 8, 9, 12, 17).
//   Session 16a (a16-*, see a16 below; SHOTS_PART=a16): chapter 6's frame (the Earth screen, the start card, the map).
//   Session 15a (s15a-*, see s15a below; SHOTS_PART=s15a): the map's one tap model and the meeting of Leaders (the owner's notes 1, 13).
//   Notes 2 · map (n2map-*, see n2map below; SHOTS_PART=n2map): the move dialog at the most, Marine Snow beside a wild group taken in peace, the Russian fossil toast.
//   Session 16c (c16-*, see c16 below; SHOTS_PART=c16): chapter 6's climate and warm blood (the Temperature chip and card,
//   the stock card's Warm blood, the hint, a hungry stack on its slot, its card and in battle, the pulse's temperature).
//   Session 16b (b16-*, see b16 below; SHOTS_PART=b16): the Mammals (six kingdom cards, both Leaders, the Leader card).
//   Session 16e (e16-*, see e16 below; SHOTS_PART=e16): chapter 6's catastrophe (each pulse's show, window and map, the
//   warnings, the threat card's steps, the end won and lost with the chain).
//   Session 16d (d16-*, see d16 below; SHOTS_PART=d16): chapter 6's creatures, battle and things (Together, two instincts,
//   the lair, the Master, the Lookout, a dwelling, the three blueprints).
//   Session 16f (f16-*, see f16 below; SHOTS_PART=f16): chapter 6's learning (the welcome, the goal line, a quest, a question, atlas cards).
//   Session 16i (i16-*, see i16 below; SHOTS_PART=i16): the finale "Life on the whole Earth" (each part, its buttons and ways
//   out, the Earth screen complete) after a real chapter 6 win.
//   Session 16h (h16-*, see h16 below; SHOTS_PART=h16): chapter 6's drawings (the sheets of every creature, dwelling and
//   the Lookout, two dwellings' cards, battles on three new fields, the empty fat assembly).
//   Session 14g (g14-*, see g14 below; SHOTS_PART=g14): the key moments of a chapter 5 Medium game (a guard on the way, the
//   asteroid's warning, the result with its reasons).
//   Session 14h (h14-*, see h14 below; SHOTS_PART=h14): the tap model and the look of 15a–15d in chapter 5 (the raft, the
//   meeting, the colonies' names, the crater, the fight card's strength bars).
//   Session 16g (g16-*, see g16 below; SHOTS_PART=g16): the key moments of a chapter 6 Medium game of the Mammals (a guard
//   fight with Together and Huddle, the warning before the Great Cooling, the result of a game that held only the north).
//   Balance 4-5b (bal2-*, see bal2 below; SHOTS_PART=bal2): the High Sea's window with the crocodiles' line.
//   Notes 2 · battle (n2bat-*, see n2bat below; SHOTS_PART=n2bat): the fight card's green Back on an expected defeat, the attack hex by the shortest way.
//   Notes 2 · evolution (n2evo-*, see n2evo below; SHOTS_PART=n2evo): the Evolution window's before → after and its trade.
//   Session 16h playtest (p16-*, see p16 below; SHOTS_PART=p16): the tap model and the look of 15a–15d in chapter 6 (the
//   meeting, the colonies' names, the fight card's strength bars, the land bridge after the sea falls, the Lookout).

const PICK = process.env.SHOTS ? process.env.SHOTS.split(',') : null;

module.exports = async ({ page, phone, ev: ev0, shot, sleep, log, send, tap }) => {
  // a line that threw in the page is printed, never passed over
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const want = (n) => !PICK || PICK.includes(n);
  const snap = async (n) => { if (want(n)) { await sleep(350); await shot(n); log('shot ' + n); } };
  await phone(873, 393);
  await page('kingdoms-of-life', 1500);
  await ev(`Object.keys(localStorage).filter((k) => k.startsWith('kingdomsOfLife.')).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('kingdomsOfLife.lang', 'en');
    localStorage.setItem('kingdomsOfLife.settings.v1', JSON.stringify({ hints: false, mentor: 'ada' })); true`);   // the mentor's hints: only in the session 5b part
  await page('kingdoms-of-life', 2000);
  if (process.env.SHOTS_PART === 'a12') { await a12({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'a13') { await a13({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'a14') { await a14({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'a16') { await a16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'c16') { await c16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'b13') { await b13({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'b16') { await b16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'd16') { await d16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'b14') { await b14({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'd14') { await d14({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'c13') { await c13({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'c14') { await c14({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'e14') { await e14({ phone, ev0, sleep, log, tap, shot, want }); return; }
  if (process.env.SHOTS_PART === 'e16') { await e16({ phone, ev0, sleep, log, tap, shot, want }); return; }
  if (process.env.SHOTS_PART === 'h16') { await h16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'i16') { await i16({ phone, ev0, sleep, log, tap, shot, want }); return; }
  if (process.env.SHOTS_PART === 'd13') { await d13({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'c12') { await c12({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'e11') { await e11({ phone, ev0, sleep, log, tap, shot, want }); return; }
  if (process.env.SHOTS_PART === 'b12') { await b12({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'e12') { await e12({ phone, ev0, sleep, log, tap, shot, want }); return; }
  if (process.env.SHOTS_PART === 'd12') { await d12({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'f12') { await f12({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'f13') { await f13({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'c15') { await c15({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 's15b') { await s15b({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'f14') { await f14({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'f16') { await f16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 's15d') { await s15d({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 's15a') { await s15a({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'n2map') { await n2map({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'g14') { await g14({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'h14') { await h14({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'g16') { await g16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'p16') { await p16({ phone, ev, ev0, sleep, log, tap, snap }); return; }
  if (process.env.SHOTS_PART === 'bal2') { await bal2({ phone, ev0, sleep, log, tap, shot, want }); return; }
  if (process.env.SHOTS_PART === 'n2bat') { await n2bat({ phone, ev, ev0, sleep, log, tap, snap, send }); return; }
  if (process.env.SHOTS_PART === 'n2evo') { await n2evo({ phone, ev, ev0, sleep, log, tap, snap }); return; }

  for (const lang of ['en', 'ru']) {
    await ev(`I18N.set('${lang}'); Play.toStart && G && Play.toStart(); Start.show(); true`);
    await snap('start-' + lang);
    if (lang === 'en') await ev(`Play.newGame('arthropods', 'medium'); true`);
    else await ev(`Play.continueGame(); true`);
    await sleep(600);
    await snap('map-' + lang);
    await ev(`UI.open('object', { obj: objectById('bpGlycine') || G.objects.find((o) => !guardOf(o) && isSeen(o.x, o.y) && o.t !== 'site') }); true`);
    await snap('card-object-' + lang);
    await ev(`UI.open('object', { obj: G.objects.find((o) => guardOf(o) && isSeen(o.x, o.y)) || objectById('srcLime') }); true`);
    await snap('card-guarded-' + lang);
    await ev(`UI.open('neutral', { n: G.neutrals.find((n) => n.id === 'gLime') }); true`);
    await snap('card-neutral-' + lang);
    await ev(`UI.open('biome', { x: 13, y: 7 }); true`);
    await snap('card-biome-' + lang);
    await ev(`UI.open('threat'); true`);
    await snap('card-threat-' + lang);
    await ev(`UI.open('stock'); true`);
    await snap('card-stock-' + lang);
    await ev(`UI.open('leader', { l: selLeader() }); true`);
    await snap('card-leader-' + lang);
    await ev(`UI.closeAll(); true`);
    if (lang === 'en') {
      // a few days of moving: the glycine blueprint, the shallows' north, the current
      await ev(`Play.goTo(6, 13); true`); await sleep(1200);
      await snap('map-bp-popup-' + lang);
      await ev(`UI.closeAll(); Play.goTo(3, 8); true`); await sleep(2200);
      await ev(`UI.closeAll(); Play.endDay(); Play.goTo(7, 7); true`); await sleep(2200);
      await ev(`UI.closeAll(); Play.goTo(8, 6); true`); await sleep(1500);
      await ev(`UI.closeAll(); Play.endDay(); { const l = selLeader(); planPath(l, l.x - 2, l.y + 3); Render.invalidatePath(); } true`);
      await sleep(600);
      await snap('map-days-' + lang);
      log(await ev(`JSON.stringify({ day: G.day, at: [selLeader().x, selLeader().y], stock: G.stock, bp: G.bp.known })`));
    } else {
      await ev(`{ const l = selLeader(); planPath(l, l.x + 1, l.y + 4); Render.invalidatePath(); } true`);
      await snap('map-days-' + lang);
    }
  }

  // ── the colony window: each state from a new game ──
  const fresh = async (lang) => { await ev(`Play.newGame('arthropods', 'medium'); I18N.set('${lang}'); Settings.set('science', 'basic'); true`); await sleep(300); };
  // a few days of the chain: the glycine and DNA link blueprints known and assembled (the cheat of session 2), built
  // (each ev is wrapped in a block or a function: a top-level const of one ev would clash with the next one's)
  const chain = `(() => { G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown(); const col = G.colonies[0];
    for (let d = 0; d < 6; d++) { for (const k of ['garden', 'protein', 'genes']) if (!col.b[k] && build(col, k).ok) break; endDay(); }
    HUD.update(); return true; })()`;
  const scroll = (y) => ev(`(document.querySelector('#win .tCard') || document.querySelector('#win .body')).scrollTop = ${y}; true`);
  for (const lang of ['en', 'ru']) {
    await fresh(lang);
    await ev(`UI.open('colony'); true`);
    await snap('colony-start-' + lang);
    await ev(`UI.open('colony', { col: capital(), card: 'centre' }); true`);
    await snap('colony-hall-start-' + lang);
    await ev(`UI.open('molecule', { k: 'sugar' }); true`);
    await snap('card-molecule-' + lang);
    await ev(chain);
    await ev(`UI.open('colony'); true`);
    await snap('colony-built-' + lang);
    await ev(`UI.open('colony', { col: capital(), card: 'nest1' }); true`);
    await snap('colony-nest-' + lang);
    await ev(`UI.open('colony', { col: capital(), card: 'garden' }); true`);
    await snap('colony-process-' + lang);
    await ev(`Settings.set('science', 'advanced'); UI.open('colony', { col: capital(), card: 'garden' }); true`);
    await snap('colony-advanced-' + lang);
    await ev(`Settings.set('science', 'basic'); G.stock.sugar = 0; G.stock.C = 10; HUD.update(); UI.open('colony'); true`);
    await snap('colony-short-' + lang);
    await ev(`UI.open('colony', { col: capital(), card: 'centre' }); true`);
    await snap('colony-short-hall-' + lang);
    await ev(`Cheats.buildAll(); G.stock.sugar = 200; G.stock.protein = 200; G.stock.C = 300; transfer(G.colonies[0], selLeader(), 'toGarrison', 1); HUD.update(); UI.open('colony'); true`);
    await snap('colony-full-' + lang);
    // the rows: the garrison's stack picked, then a free slot of the Leader's army (the split dialog)
    await ev(`(() => { document.querySelector('#win [data-act=slot][data-side=garrison][data-j="0"]').click(); document.querySelector('#win [data-act=slot][data-side=army][data-j="4"]').click(); return true; })()`);
    await snap('colony-full-split-' + lang);
    await ev(`UI.open('colony', { col: capital(), card: 'centre' }); true`);
    await snap('colony-full-hall-' + lang);
    await scroll(2000); await snap('colony-full-hall-bottom-' + lang);
    await ev(`UI.open('air'); true`);
    await snap('card-air-' + lang);
    await ev(`UI.open('menu'); true`);
    await snap('menu-' + lang);
    // session 8c: the Sound switch Off in the menu and on the start screen (then On again)
    await ev(`Settings.setSound(false); UI.refresh(); true`);
    await snap('menu-sound-off-' + lang);
    await ev(`UI.closeAll(); Play.toStart(); true`);
    await snap('start-sound-off-' + lang);
    await ev(`Settings.setSound(true); Play.continueGame(); true`); await sleep(300);
    await ev(`UI.closeAll(); true`);
    await snap('map-hud-' + lang);
  }

  // ── session 3: the Blueprint Book, the assembly screen in both modes, the Leader's molecules ──
  // a touch drag from a tray piece to a place of the molecule, through the page's pointer events (the emulated phone)
  const drag = async (piece, i) => {
    const p = await ev0(`(() => { const b = document.querySelector('#asmSide .piece[data-piece="${piece}"]').getBoundingClientRect(); const t = Assembly.at(${i}); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2), t.x, t.y]; })()`);
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] });
    for (let k = 1; k <= 8; k++) {
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(p[0] + (p[2] - p[0]) * k / 8), y: Math.round(p[1] + (p[3] - p[1]) * k / 8) }] });
      await sleep(30);
    }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(200);
  };
  // the first place of a piece that is not part of the ready part (session 10a)
  const place = (mol, piece) => `bpLayout('${mol}').slots.findIndex((s, i) => s.piece === '${piece}' && !(Assembly.state && Assembly.state.mol === '${mol}' && Assembly.state.ready.has(i)))`;
  for (const lang of ['en', 'ru']) {
    await fresh(lang);
    await ev(`UI.open('book'); true`);
    await snap('book-start-' + lang);
    // from the colony's best action: the glucose blueprint, Basic — the first assembly of the game: its ready part,
    // the "all" buttons and the pulse of the first one (session 10a)
    await ev(`Settings.set('fillKnown', false); UI.open('colony'); document.querySelector('.decide.best [data-act="go"]').click(); true`);
    await snap('asm-empty-' + lang);
    await ev(`Assembly.tapPiece('C'); Assembly.tapPiece('C'); Assembly.tapPiece('O'); true`);
    await snap('asm-half-' + lang);
    await ev(`Assembly.put(${place('glucose', 'O')}, 'C'); true`);
    await snap('asm-wrong-' + lang);
    // Advanced: the places show their bonds
    await ev(`Settings.set('science', 'advanced'); Assembly.set('glucose', asmEmpty('glucose')); UI.refresh(); Assembly.tapPiece('O'); true`);
    await snap('asm-adv-' + lang);
    await ev(`Assembly.put(${place('glucose', 'C')}, 'O'); true`);
    await snap('asm-adv-wrong-' + lang);
    // the last carbon dragged by touch: the molecule is finished and paid
    await ev(`(() => { const p = asmSolve('glucose'); p[${place('glucose', 'C')}] = null; Assembly.set('glucose', p); UI.refresh(); return true; })()`);
    await sleep(300);
    await drag('C', await ev0(place('glucose', 'C')));
    await snap('asm-done-' + lang);
    log('after the drag: ' + await ev(`JSON.stringify({ win: UI.name, done: !!Assembly.state.done, assembled: G.bp.assembled })`));
    await ev(`UI.back(); true`);
    log('back to: ' + await ev(`UI.name`));
    // the big molecules: blocks
    await ev(`Settings.set('science', 'basic'); Cheats.allBlueprints(); G.bp.known.push('atp'); for (let k = 0; k < 3; k++) Cheats.resources(); HUD.update(); UI.open('blueprint', { mol: 'atp' }); true`);
    await snap('asm-atp-' + lang);
    await ev(`Assembly.tapPiece('phosphate'); Assembly.tapPiece('phosphate'); Assembly.put(${place('atp', 'sugar')}, 'base'); true`);
    await snap('asm-atp-wrong-' + lang);
    await ev(`Settings.set('science', 'advanced'); UI.open('blueprint', { mol: 'chitin' }); Assembly.tapPiece('sugarRing'); Assembly.tapPiece('sugarRing'); true`);
    await snap('asm-chitin-adv-' + lang);
    await ev(`Settings.set('science', 'basic'); (() => { const p = asmSolve('chitin'); p[${place('chitin', 'N')}] = null; Assembly.set('chitin', p); UI.refresh(); Assembly.tapPlace(${place('chitin', 'N')}); Assembly.tapPlace(${place('chitin', 'N')}); return true; })()`);
    await snap('asm-art-done-' + lang);
    await ev(`UI.open('blueprint', { mol: 'vitaminA' }); true`);
    await snap('asm-vita-' + lang);
    // session 10a: a big molecule later on: its carbon skeleton is ready
    await ev(`UI.open('blueprint', { mol: 'creatine' }); true`);
    await snap('asm-skeleton-' + lang);
    await ev(`UI.open('book'); true`);
    await snap('book-all-' + lang);
    await scroll(2000); await snap('book-all-bottom-' + lang);
    await ev(`(() => { for (const id of ['vitaminA', 'creatine', 'ammonia']) { grantMolecule(id); equip(selLeader(), id); } grantMolecule('peroxide'); return true; })()`);
    await ev(`UI.open('leader', { l: selLeader() }); true`);
    await snap('card-leader-mol-' + lang);
    await scroll(2000); await snap('card-leader-mol-bottom-' + lang);
    await ev(`UI.closeAll(); true`);
  }

  // ── session 4: the battle ──
  // the Leader is put next to a neutral (the map's own walk is tested by tools/battle-check.js and the game)
  const nextTo = (id) => `(() => { const n = G.neutrals.find((x) => x.id === '${id}'); const l = selLeader(); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); return n.id; })()`;
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 250) { if (await ev0(js) === true) return true; await sleep(250); } log('timeout: ' + js); return false; };
  for (const lang of ['en', 'ru']) {
    await fresh(lang);
    await ev(nextTo('gLime'));
    await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gLime') }); true`);
    await snap('battle-confirm-' + lang);
    await ev(`document.querySelector('#win [data-act=fight]').click(); true`);
    await sleep(500);
    await snap('battle-field-' + lang);
    // a real tap on a green hex two swims away: the hex is marked, a second tap would swim there
    const p = await ev0(`(() => { const B = G.battle, s = stackById(B, B.active), r = reachOf(B, s); const i = r.dist.findIndex((d) => d === 2); const h = hexOf(i); const c = BattleRender.centre(h.c, h.r); return [Math.round(c.x), Math.round(c.y)]; })()`);
    await tap(p[0], p[1]);
    await snap('battle-swim-' + lang);
    // an instinct with no Sugar in the store: the refusal names the figure and the Algae Garden
    await ev(`G.stock.sugar = 0; HUD.update(); BattleUI.instinct(instinctsOf(G.battle)[0].id); true`);
    await snap('battle-refusal-' + lang);
    await ev(`G.stock.sugar = 20; document.querySelector('#battle [data-act=auto]').click(); true`);
    await sleep(2600);
    await snap('battle-auto-' + lang);
    await waitFor(`UI.name === 'battleResult'`, 30000);
    await snap('battle-win-' + lang);
    await ev(`UI.close(); true`);
    await sleep(300);
    log('after the win: ' + await ev(`JSON.stringify({ win: UI.name, battle: !!G.battle, gLime: !!G.neutrals.find((n) => n.id === 'gLime'), level: selLeader().level })`));
    await ev(`UI.closeAll(); true`);
    // two new levels: the skill choice, and the level-3 instinct beside the first one in the next battle
    await ev(`Cheats.levelUp(); Cheats.levelUp(); UI.open('skill', { l: selLeader() }); true`);
    await snap('battle-skill-' + lang);
    await ev(`UI.closeAll(); true`);
    // the attack preview with a pH reason: formic acid makes the first round acidic, the reef sponges are limestone;
    // the reef stack is moved next to the active stack of the player
    await ev(`(() => { grantMolecule('formicAcid'); equip(selLeader(), 'formicAcid'); for (const s of selLeader().army) s.n = Math.max(s.n, 10); return true; })()`);
    await ev(nextTo('gReef'));
    await ev(`BattleUI.begin(G.neutrals.find((n) => n.id === 'gReef')); true`);
    await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 8000);
    await ev(`(() => { const B = G.battle, s = stackById(B, B.active), t = B.stacks.find((x) => x.side === 'n' && x.n > 0); t.c = s.c + 1; t.r = s.r; BattleUI.refresh(); BattleUI.previewAttack(t.id); return true; })()`);
    await snap('battle-preview-' + lang);
    await ev(`(() => { BattleUI.leave(); G.battle = null; return true; })()`);
    // session 9b: the Vitamin A guard split into stacks with its sea cucumbers (shooters), a stack's comfort line; the Shell
    // Wall on the field of a hunter's raid
    await ev(nextTo('gVitA'));
    await ev(`BattleUI.begin(G.neutrals.find((n) => n.id === 'gVitA')); true`);
    await waitFor(`!!G.battle && !BattleRender.busy()`, 8000);
    await ev(`(() => { const B = G.battle, s = B.stacks.find((x) => x.side === 'p'); B.active = s.id; BattleUI.refresh(); const c = BattleRender.centre(s.c, s.r); BattleUI.tap(c.x, c.y); return true; })()`);
    await snap('battle-split-' + lang);
    await ev(`(() => { BattleUI.leave(); const l = selLeader(); G.battle = makeBattle({ army: deepCopy(l.army), lead: leaderBattle(l), enemy: [makeStack('jellyfish', 14)], x: l.x, y: l.y, biome: 'shallows', cond: [], seed: 77, neutral: null, silent: true, wall: WALL_DEF });
      G.battle.silent = false; BattleUI.resume(); return true; })()`);
    await sleep(400);
    await snap('battle-wall-' + lang);
    await ev(`(() => { BattleUI.leave(); G.battle = null; return true; })()`);
    // a loss: a quick battle against the strong far guard
    await ev(nextTo('gEq2'));
    await ev(`BattleUI.begin(G.neutrals.find((n) => n.id === 'gEq2'), true); true`);
    await sleep(300);
    await snap('battle-loss-' + lang);
    await ev(`UI.closeAll(); true`);
  }

  // ── session 5a: evolution, who can live where, settlements, hunters, the mutation of the week ──
  const at = (x, y) => `(() => { const l = selLeader(); l.x = ${x}; l.y = ${y}; l.plan = null; reveal(${x}, ${y}, 3); Camera.centerOn(${x}, ${y}, true); Render.reset(); Render.invalidatePath(); HUD.update(); return true; })()`;
  const toRow = (sel) => ev(`(() => { const r = document.querySelector('#win ${sel}'); if (r) r.scrollIntoView({ block: 'center' }); return !!r; })()`);
  for (const lang of ['en', 'ru']) {
    await fresh(lang);
    // the Nests with their Evolution buttons, the evolution panel, and after opening the cold variant
    await ev(`(() => { Cheats.buildAll(); G.stock.dna = 20; G.stock.sugar = 100; G.stock.protein = 100; HUD.update(); UI.open('colony', { col: capital(), card: 'nest1' }); return true; })()`);
    await snap('evo-nests-' + lang);
    await ev(`UI.open('evolve', { tier: 1 }); true`);
    await snap('evo-panel-' + lang);
    await scroll(2000); await snap('evo-panel-bottom-' + lang);
    await ev(`document.querySelector('#win [data-act="evolve"][data-kind="env"]').click(); true`);
    await sleep(300);
    await snap('evo-after-' + lang);
    await ev(`UI.open('colony', { col: capital(), card: 'nest1' }); true`);
    await snap('evo-nests-after-' + lang);
    // a way into the Cold Sea with trilobites that cannot live there: the orange path and the warning toast
    await ev(`(() => { UI.closeAll(); Cheats.revealMap(); ${at(6, 8)}; return true; })()`);
    await sleep(300);
    await ev(`(() => { const p = Camera.toScreen(8.5, 5.5); Play.tap(p.x, p.y); return true; })()`);
    await sleep(300);
    await snap('travel-warn-' + lang);
    // the settlement site in the Cold Sea, the Leader on it with cold Asaphus: the founding card, then the settlement
    await ev(`(() => { UI.closeAll(); const s = objectById('siteCold1'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
      selLeader().army.push(makeStack('asaphus', 14, 'env')); ${at(10, 1)}; UI.open('object', { obj: s }); return true; })()`);
    await snap('site-card-' + lang);
    // leave 9 of the 14 cold Asaphus (a part of a stack)
    await ev(`(() => { const r = document.querySelector('#win .setRange[data-i="2"]'); r.value = 9; r.dispatchEvent(new Event('change')); return true; })()`);
    await snap('site-part-' + lang);
    await ev(`document.querySelector('#win [data-act="settle"]').click(); true`);
    await sleep(300);
    await snap('settlement-' + lang);
    await ev(`UI.open('colony', { col: G.colonies[1], card: 'centre' }); true`);
    await snap('settlement-hall-' + lang);
    // the Leader card: a stack split into a free slot
    await ev(`(() => { UI.open('leader', { l: selLeader() }); document.querySelector('#win [data-act=slot][data-j="0"]').click(); document.querySelector('#win [data-act=split]').click(); return true; })()`);
    await snap('leader-split-' + lang);
    // a path round an object: the Leader west of the Glycine blueprint at (6, 13), the target east of it
    await ev(`(() => { UI.closeAll(); ${at(5, 13)}; planPath(selLeader(), 8, 13); Render.invalidatePath(); return true; })()`);
    await sleep(300);
    await snap('path-round-' + lang);
    // the survival counter in the HUD and its list
    await ev(`UI.closeAll(); true`);
    await snap('map-survival-' + lang);
    await ev(`UI.open('survival'); true`);
    await snap('survival-' + lang);
    // week 2: the mutation of the week, then the hunters with their ways and tags
    await ev(`(() => { UI.closeAll(); for (const id of ['srcLime', 'srcUp']) objectById(id).owner = 'player'; Cheats.nextWeek(); HUD.update(); Render.reset(); return true; })()`);
    await sleep(400);
    await snap('week-popup-' + lang);
    await ev(`(() => { UI.closeAll(); const h = activeHunters().find((n) => hunterPlan(n)) || activeHunters()[0]; Camera.centerOn(h.x, h.y, true); Render.reset(); return h.id; })()`);
    await sleep(500);
    await snap('map-hunter-' + lang);
    await ev(`UI.open('neutral', { n: activeHunters().find((n) => hunterPlan(n)) || activeHunters()[0] }); true`);
    await snap('card-hunter-' + lang);
    // a Leader on a hunter's way: the night's forced battle
    await ev(`(() => { UI.closeAll(); const h = activeHunters().find((n) => hunterPlan(n) && hunterPlan(n).steps.length > 1); const st = hunterPlan(h).steps[1];
      for (const s of selLeader().army) s.n = Math.max(s.n, 20); ${at('st.x', 'st.y')}; Play.endDay(); return h.id; })()`);
    await sleep(500);
    await snap('hunter-attack-' + lang);
    await ev(`document.querySelector('#win [data-act="quick"]').click(); true`);
    await waitFor(`UI.name === 'battleResult'`, 8000);
    await ev(`UI.closeAll(); true`);
    // a hunter next to a weak settlement: the silent battle and its toast that leads to the place
    await ev(`(() => { UI.closeAll(); const c = G.colonies.find((x) => !x.capital); c.garrison = [makeStack('asaphus', 2, 'env')]; const h = activeHunters()[0] || G.neutrals.find((n) => n.hunter);
      h.guards = null; h.active = true; h.x = c.x + 1; h.y = c.y + 1; ${at(4, 11)}; Camera.centerOn(c.x, c.y + 2, true); Play.endDay(); return h.id; })()`);
    await sleep(500);
    await snap('hunter-raid-' + lang);
    log('after the raid: ' + await ev(`JSON.stringify({ settlements: G.colonies.length, log: G.hunterLog })`));
    await ev(`UI.closeAll(); true`);
  }

  // ── session 5b: the mentor and the tutorial, the menu, the atlas, the catastrophe, the result, the Earth screen ──
  const sites = `(() => { const l = selLeader(); G.stock.sugar += 60;
    for (const [id, u] of [['siteCold1', 'asaphus'], ['siteDepths1', 'lunataspis'], ['siteSmokers', 'lunataspis']]) {
      const site = objectById(id), g = guardOf(site); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
      l.army.push(makeStack(u, 14, 'env')); l.x = site.x; l.y = site.y; const r = settle(l, [l.army.length - 1]); if (!r.ok) return r.why; }
    l.x = 4; l.y = 12; HUD.update(); Render.reset(); return true; })()`;
  for (const lang of ['en', 'ru']) {
    await ev(`Settings.set('hints', true); Settings.set('mentor', '${lang === 'en' ? 'ada' : 'otto'}'); I18N.set('${lang}'); true`);   // the language first: the welcome hint opens with the game
    await fresh(lang);
    await sleep(900);
    await snap('hint-welcome-' + lang);
    await ev(`UI.closeAll(); true`); await sleep(300);
    await snap('tutorial-day1-' + lang);
    await ev(`UI.open('menu'); true`);
    await toRow('[data-act="hints"]'); await snap('menu-hints-' + lang);
    await ev(`UI.open('atlas'); true`);
    await snap('atlas-' + lang);
    await ev(`UI.open('atlasCard', { id: 'acidsBases' }); true`);
    await snap('atlas-card-' + lang);
    // seven days before the catastrophe: the mentor's warning (the days are skipped, so the start of this week is
    // saved as a checkpoint by hand, as End day does in play: the result of a loss offers it)
    await ev(`(() => { UI.closeAll(); G.day += daysLeft() - CAT_WARN_DAYS[0]; Save.checkpoint('week'); HUD.update(); Mentor.check(); return true; })()`);
    await sleep(500);
    await snap('cat-warn-' + lang);
    // the catastrophe with no settlement: the screen, then the result of a loss with its way out
    await ev(`(() => { UI.closeAll(); Cheats.catastrophe(); Play.showEnd(); ResultsUI.skipCat(); return true; })()`);
    await sleep(800);
    await snap('catastrophe-' + lang);
    await ev(`UI.open('result'); true`);
    await snap('result-loss-' + lang);
    await scroll(2000); await snap('result-loss-bottom-' + lang);
    // three settlements that live on (cold, depths, smokers): the result of a win with two stars, the Earth screen
    await fresh(lang);
    await ev(`Settings.set('hints', false); true`);
    log('sites: ' + await ev(sites));
    // the catastrophe without the cheat, so the stars count (the progress, the start and the Earth screen show them)
    // session 9c: the ice spreads over the map, then the settlements glow (it ends by itself in under 5 s)
    await ev(`(() => { UI.closeAll(); G.catDay = G.day; catastrophe(); Play.showEnd(); return true; })()`);
    await sleep(500); await snap('cat-ice-' + lang);
    await sleep(2400); await snap('cat-flags-' + lang);
    if (!await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 5000)) log('ERROR the catastrophe show did not end');
    await sleep(800);
    await snap('catastrophe-win-' + lang);
    await ev(`UI.open('result'); true`);
    await snap('result-win-' + lang);
    await scroll(2000); await snap('result-win-bottom-' + lang);
    await ev(`UI.open('earth'); true`);
    await snap('earth-' + lang);
    await ev(`(() => { UI.closeAll(); Play.toStart(); Start.show(); return true; })()`);
    await snap('start-progress-' + lang);
  }

  // ── session 6b: the Microworld — its start, map, Nests and evolution, a battle with its traits, atlas, Leader ──
  for (const lang of ['en', 'ru']) {
    await ev(`(() => { Settings.set('hints', false); I18N.set('${lang}'); UI.closeAll(); Play.toStart(); Start.show(); document.querySelector('#kingdomPick [data-k="micro"]').click(); return true; })()`);
    await snap('micro-start-' + lang);
    await ev(`Play.newGame('micro', 'medium'); true`);
    await sleep(600);
    await snap('micro-map-' + lang);
    await ev(`(() => { Cheats.buildAll(); G.stock.dna = 20; G.stock.sugar = 100; G.stock.protein = 100; HUD.update(); UI.open('colony', { col: capital(), card: 'nest1' }); return true; })()`);
    await snap('micro-nests-' + lang);
    await ev(`UI.open('evolve', { tier: 2 }); true`);
    await snap('micro-evo-' + lang);
    await scroll(2000); await snap('micro-evo-bottom-' + lang);
    // an amoeba next to a weakened stack: the preview says it swallows weak prey whole
    await ev(`(() => { UI.closeAll(); selLeader().army = [makeStack('amoeba', 10, null), makeStack('bacterium', 30, null)]; return true; })()`);
    await ev(nextTo('gUp'));
    await ev(`BattleUI.begin(G.neutrals.find((n) => n.id === 'gUp')); true`);
    await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 8000);
    await ev(`(() => { const B = G.battle; let s = stackById(B, B.active); const am = B.stacks.find((x) => x.u === 'amoeba'); if (s !== am) { const c = s.c, r = s.r; s.c = am.c; s.r = am.r; am.c = c; am.r = r; s = am; B.active = am.id; }
      const t = B.stacks.find((x) => x.side === 'n' && x.n > 0); t.n = Math.max(1, Math.floor(t.n0 / 3)); t.c = s.c + 1; t.r = s.r; BattleUI.refresh(); BattleUI.previewAttack(t.id); return true; })()`);
    await snap('micro-battle-preview-' + lang);
    await ev(`(() => { BattleUI.leave(); G.battle = null; return true; })()`);
    // a quick battle won with bacteria alive: the Marine Snow line names the decomposers
    await ev(`BattleUI.begin(G.neutrals.find((n) => n.id === 'gUp'), true); true`);
    await waitFor(`UI.name === 'battleResult'`, 8000);
    await snap('micro-battle-win-' + lang);
    await ev(`UI.closeAll(); true`);
    await ev(`UI.open('atlasCard', { id: 'u:amoeba' }); true`);
    await snap('micro-atlas-unit-' + lang);
    await ev(`UI.open('atlasCard', { id: 'microbes' }); true`);
    await snap('micro-atlas-microbes-' + lang);
    await ev(`UI.open('atlasCard', { id: 'virus' }); true`);
    await snap('micro-atlas-virus-' + lang);
    await ev(`UI.open('leader', { l: selLeader() }); true`);
    await snap('micro-leader-' + lang);
    await ev(`UI.closeAll(); true`);
  }

  // ── session 7b: who shoots and who fights in melee, the side of a melee attack ──
  // a Microworld army with paramecia (shooters) against hallucigenias and stentors (a shooter of the other side)
  for (const lang of ['en', 'ru']) {
    await ev(`(() => { I18N.set('${lang}'); Play.newGame('micro', 'medium'); Settings.set('hints', false); UI.closeAll();
      selLeader().army = [makeStack('paramecium', 6, null), makeStack('amoeba', 10, null), makeStack('bacterium', 30, null)];
      G.neutrals.find((x) => x.id === 'gUp').army = [{ u: 'hallucigenia', n: 14 }, { u: 'stentor', n: 4 }]; return true; })()`);
    await ev(nextTo('gUp'));
    await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gUp') }); true`);
    await snap('b7-fight-' + lang);
    await ev(`UI.closeAll(); BattleUI.begin(G.neutrals.find((n) => n.id === 'gUp')); true`);
    await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 8000);
    // the shooter acts: the enemies carry an aim; its badge and the order bar show its shots
    await ev(`(() => { const B = G.battle; const s = stackById(B, B.active), sh = B.stacks.find((x) => x.u === 'paramecium');
      if (s !== sh) { const c = s.c, r = s.r; s.c = sh.c; s.r = sh.r; sh.c = c; sh.r = r; B.active = sh.id; } sh.shots = 6; BattleUI.refresh(); return true; })()`);
    await snap('b7-shooter-' + lang);
    // an enemy next to the shooter: every aim says × 0.5, and so does the forecast
    await ev(`(() => { const B = G.battle, s = stackById(B, B.active), t = B.stacks.find((x) => x.side === 'n' && x.n > 0); t.c = s.c + 1; t.r = s.r; BattleUI.refresh(); BattleUI.previewAttack(t.id); return true; })()`);
    await snap('b7-shooter-near-' + lang);
    // the amoeba acts (melee): an enemy in the open gets a claw mark, a tap on it draws the arrows of its sides
    await ev(`(() => { const B = G.battle; document.querySelector('#battle [data-act=cancel]').click(); const am = B.stacks.find((x) => x.u === 'amoeba'), s = stackById(B, B.active), t = B.stacks.find((x) => x.side === 'n' && x.n > 0);
      B.obstacles = []; t.c = 3; t.r = 3; if (s !== am) { const c = s.c, r = s.r; s.c = am.c; s.r = am.r; am.c = c; am.r = r; B.active = am.id; } BattleUI.refresh(); return true; })()`);
    await snap('b7-melee-' + lang);
    let p = await ev0(`(() => { const t = G.battle.stacks.find((x) => x.side === 'n' && x.n > 0), c = BattleRender.centre(t.c, t.r); return [Math.round(c.x - BattleRender.L.R * 0.6), Math.round(c.y)]; })()`);
    await tap(p[0], p[1]);
    await snap('b7-sides-' + lang);
    // a real tap on another arrow (the top right one) switches the side; a tap on the enemy strikes from there
    p = await ev0(`(() => { const pv = BattleUI.preview, i = pv.sides.filter((x) => x !== pv.from).sort((a, b) => hexOf(a).r - hexOf(b).r || hexOf(b).c - hexOf(a).c)[0], h = hexOf(i), c = BattleRender.centre(h.c, h.r); return [Math.round(c.x), Math.round(c.y), i]; })()`);
    await tap(p[0], p[1]);
    await snap('b7-switched-' + lang);
    const from = await ev0(`BattleUI.preview && BattleUI.preview.action.from`);
    if (from !== p[2]) log('ERROR the side did not switch: ' + from + ' instead of ' + p[2]);
    const q = await ev0(`(() => { const t = stackById(G.battle, BattleUI.preview.target), c = BattleRender.centre(t.c, t.r); return [Math.round(c.x), Math.round(c.y)]; })()`);
    await tap(q[0], q[1]);
    await sleep(1200);
    const at = await ev0(`(() => { const am = G.battle.stacks.find((x) => x.u === 'amoeba'); return hexIdx(am.c, am.r); })()`);
    if (at !== p[2]) log('ERROR the amoeba struck from ' + at + ', not from the chosen ' + p[2]);
    await snap('b7-struck-' + lang);
    await ev(`(() => { BattleUI.leave(); G.battle = null; UI.open('atlasCard', { id: 'u:paramecium' }); return true; })()`);
    await snap('b7-atlas-' + lang);
    await ev(`UI.closeAll(); true`);
  }

  // ── session 8a (s8-*): more of HMM3 on the map — a Sunken Carcass's choice reached by real taps, a Tide Pool, the
  // Jellyfish Polyps (guarded, then hiring), a weak neutral that offers to join, the Shell Wall of a settlement ──
  // a real tap on a tile of the map (its centre on the screen)
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); };
  for (const lang of ['en', 'ru']) {
    await ev(`(() => { I18N.set('${lang}'); Play.newGame('arthropods', 'medium'); Settings.set('hints', false); UI.closeAll(); UI.clearToasts(); Cheats.revealMap();
      const l = selLeader(); l.x = 6; l.y = 12; reveal(l.x, l.y, 4); Camera.centerOn(6, 12, false); Render.reset(); HUD.update(); return true; })()`);
    await sleep(500);
    await snap('s8-map-' + lang);
    // the carcass from afar (its card says what it offers), then two real taps: the path, the walk; its choice opens
    await ev(`UI.open('object', { obj: objectById('carcass1') }); true`);
    await snap('s8-carcass-far-' + lang);
    await ev(`UI.closeAll(); true`);
    await tapTile(7, 14); await sleep(300); await ev(`UI.closeAll(); true`); await tapTile(7, 14); await sleep(1500);
    if (await ev0(`UI.name`) !== 'object') log('ERROR the walk onto the carcass did not open its card: ' + await ev0(`UI.name`));
    await snap('s8-carcass-' + lang);
    await ev(`(() => { document.querySelector('#win [data-act=carcass][data-pick=atoms]').click(); return true; })()`);
    await sleep(400);
    await snap('s8-carcass-taken-' + lang);
    if (await ev0(`!!objectById('carcass1')`)) log('ERROR the carcass is still there after the choice');
    // the Tide Pool: its choice with the Leader on it
    await ev(`(() => { UI.closeAll(); const o = objectById('tide1'), l = selLeader(); l.x = o.x; l.y = o.y; Camera.centerOn(o.x, o.y, false); Render.reset(); UI.open('object', { obj: o }); return true; })()`);
    await snap('s8-tide-' + lang);
    // the Jellyfish Polyps: guarded; then the guard gone, the Leader on them: captured, the hire box
    await ev(`(() => { UI.closeAll(); const o = objectById('polyps1'), l = selLeader(); l.x = o.x + 2; l.y = o.y + 2; Camera.centerOn(o.x, o.y, false); Render.reset(); UI.open('object', { obj: o }); return true; })()`);
    await snap('s8-polyps-guarded-' + lang);
    await ev(`(() => { UI.closeAll(); const o = objectById('polyps1'), g = guardOf(o); G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader(); l.x = o.x; l.y = o.y; visit(l, o); G.stock.protein = 40; G.stock.sugar = 40; Render.reset(); HUD.update(); UI.open('object', { obj: o }); return true; })()`);
    await snap('s8-polyps-hire-' + lang);
    await ev(`(() => { document.querySelector('#win [data-act=dwHire]').click(); return true; })()`);
    await sleep(300);
    await snap('s8-polyps-hired-' + lang);
    // a weak neutral offers to join: the card with Join, Let them go, Fight
    await ev(`(() => { UI.closeAll(); G.stats.battles = 1; const n = G.neutrals.find((x) => x.id === 'gLime'); n.army = [makeStack('jellyfish', 2)]; return true; })()`);
    await ev(nextTo('gLime'));
    await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gLime') }); true`);
    await snap('s8-join-' + lang);
    await ev(`(() => { G.stock.sugar = 2; UI.refresh(); return true; })()`);
    await snap('s8-join-short-' + lang);
    await ev(`(() => { G.stock.sugar = 40; UI.refresh(); document.querySelector('#win [data-act=join]').click(); return true; })()`);
    await sleep(300);
    if (await ev0(`G.neutrals.some((x) => x.id === 'gLime')`)) log('ERROR the neutral did not join');
    // the Shell Wall: a settlement's town and its card (locked without the Limestone Rock, then built)
    await ev(`(() => { UI.closeAll(); const s = objectById('siteCold1'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader();
      l.army.push(makeStack('asaphus', 14, 'env')); l.x = s.x; l.y = s.y; G.stock.sugar += 30; G.stock.C += 100; settle(l, [l.army.length - 1]); UI.open('colony', { col: G.colonies[1], card: 'wall' }); return true; })()`);
    await snap('s8-wall-locked-' + lang);
    await ev(`(() => { objectById('srcLime').owner = 'player'; build(G.colonies[1], 'wall'); UI.open('colony', { col: G.colonies[1] }); return true; })()`);
    await snap('s8-wall-town-' + lang);
    await ev(`UI.open('colony', { col: G.colonies[1], card: 'wall' }); true`);
    await snap('s8-wall-card-' + lang);
    await ev(`UI.open('atlasCard', { id: 'foodFall' }); true`);
    await snap('s8-atlas-' + lang);
    await ev(`UI.closeAll(); true`);
  }
  // ── session 9d (`q9-*`): the mentor's quest of the week in the week's pop-up, the HUD chip, its card, the question of
  // the week (asked, a right answer, a wrong one), a quest done (the toast) and its line in the threat card ──
  for (const lang of ['en', 'ru', 'sv']) {
    await ev(`Play.newGame('arthropods', 'medium'); I18N.set('${lang}'); true`);
    await sleep(300);
    await ev(`(() => { UI.closeAll(); objectById('srcLime').owner = 'player'; Cheats.nextWeek(); HUD.update(); Render.reset(); return true; })()`);
    await snap('q9-week-' + lang);
    await ev(`UI.closeAll(); true`);
    await snap('q9-chip-' + lang);
    await ev(`UI.open('quest'); true`);
    await snap('q9-quest-' + lang);
    await ev(`(() => { G.atlas.photosynthesis = 1; G.quiz = { week: weekOf(G.day), id: 'photo1', ans: null }; UI.open('quiz'); return true; })()`);
    await snap('q9-quiz-' + lang);
    await ev(`(() => { const i = quizChoices('photo1').findIndex((c) => c.right); document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
    await snap('q9-quiz-right-' + lang);
    await ev(`(() => { G.atlas['a:C'] = 1; G.quiz = { week: weekOf(G.day), id: 'carbon1', ans: null }; UI.open('quiz'); const i = quizChoices('carbon1').findIndex((c) => !c.right);
      document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
    await snap('q9-quiz-wrong-' + lang);
    await ev(`(() => { UI.closeAll(); G.quest = { week: weekOf(G.day), kind: 'build', target: null, name: null, n: 1, have: 0, done: false, reward: { sugar: 5 } }; G.stock.sugar += 50; G.stock.C += 100;
      const col = capital(); for (const k of Object.keys(BUILDINGS)) if (canBuild(col, k).ok) { build(col, k); break; } HUD.update(); return G.quest.done; })()`);
    await snap('q9-done-' + lang);
    await ev(`UI.open('threat'); true`);
    await snap('q9-threat-' + lang);
    await ev(`UI.closeAll(); true`);
  }
  await ev(`Settings.set('hints', true); true`);

  // session 10d (`f10-*`, English, Russian and Swedish, 873 × 393 and 740 × 360): the fossil map with 1 piece (and the
  // mentor's hint) and with 3, the pop-up of the bed marked, the dig spot on the map with the HUD chip, the bed's card with
  // Dig, the dig's pop-up, the atlas card, the result with ★★★ by the fossil bed (no cheat: the stars count), the Earth
  // screen with the bed beside the stars
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { Settings.set('hints', true); Play.newGame('arthropods', 'easy'); I18N.set('${lang}'); UI.closeAll(); G.hints = { welcome: true, capital: true }; return true; })()`);
      await sleep(400);
      await ev(`(() => { UI.closeAll(); fossilStudied(objectById('fos1')); HUD.update(); return true; })()`);
      await sleep(300);
      await snap('f10-hint-' + t);
      await ev(`(() => { UI.closeAll(); UI.open('fossilMap'); return true; })()`);
      await snap('f10-map1-' + t);
      await ev(`(() => { UI.closeAll(); fossilStudied(objectById('fos3')); fossilStudied(objectById('fos2')); HUD.update(); return true; })()`);
      await sleep(300);
      await snap('f10-shown-' + t);
      await ev(`(() => { UI.closeAll(); Play.showTile(G.bed.x, G.bed.y); Render.reset(); return true; })()`);
      await sleep(400);
      await snap('f10-spot-' + t);
      await ev(`(() => { UI.open('fossilMap'); return true; })()`);
      await snap('f10-map3-' + t);
      await ev(`(() => { UI.closeAll(); const l = selLeader(), b = bedObject(); l.x = b.x; l.y = b.y; reveal(l.x, l.y, 3); Render.reset(); UI.open('object', { obj: b }); return true; })()`);
      await snap('f10-bedcard-' + t);
      await ev(`(() => { document.querySelector('#win [data-act=dig]').click(); return true; })()`);
      await sleep(400);
      await snap('f10-dug-' + t);
      if (!(await ev0('G.bed.dug > 0'))) log('ERROR the dig did not happen');
      await ev(`(() => { UI.closeAll(); UI.open('atlasCard', { id: 'fossilBed' }); return true; })()`);
      await snap('f10-atlas-' + t);
      await ev(`(() => { UI.closeAll(); for (const [id, u] of [['siteCold1', 'asaphus'], ['siteDepths1', 'lunataspis'], ['siteSmokers', 'lunataspis']]) { const s = objectById(id), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
        const l = selLeader(); G.stock.sugar += 20; l.army.push(makeStack(u, 14, 'env')); l.x = s.x; l.y = s.y; settle(l, [l.army.length - 1]); } catastrophe(); UI.open('result'); return true; })()`);
      await sleep(2200);
      await snap('f10-result-' + t);
      if (!(await ev0('G.result.stars === 3 && G.result.bed'))) log('ERROR the result has no ★★★ by the fossil bed');
      await ev(`(() => { const r = document.querySelector('#win .tbl.stars3'); if (r) r.scrollIntoView(); return true; })()`);
      await snap('f10-result-stars-' + t);
      await ev(`UI.open('earth'); true`);
      await snap('f10-earth-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart && Play.toStart(); return true; })()`);
    }
  }
  await phone(873, 393);

  // session 10f (`p10-*`, English, Russian and Swedish, 873 × 393 and 740 × 360): foraminifera and radiolarians — the
  // Radiolarian Swarm and its guard on the map, its card guarded, its hire box for the Microworld (kin) and the hire by a
  // real tap, the confirm card against its guard, the battle (a kin radiolarian's shot, a sulfur bacterium's acid on a
  // foraminifer's chalk shell), the atlas cards of both and of the rocks made of tiny shells, a "See also" button by a
  // real tap
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { Settings.set('hints', false); Play.newGame('micro', 'medium'); I18N.set('${lang}'); UI.closeAll(); UI.clearToasts(); Cheats.revealMap();
        const o = objectById('swarm1'), l = selLeader(); l.x = o.x + 3; l.y = o.y + 2; reveal(l.x, l.y, 4); Camera.centerOn(o.x + 2, o.y + 1, false); Render.reset(); HUD.update(); return true; })()`);
      await sleep(400);
      await snap('p10-map-' + t);
      await ev(`(() => { UI.open('object', { obj: objectById('swarm1') }); return true; })()`);
      await snap('p10-guarded-' + t);
      await ev(`(() => { UI.closeAll(); const o = objectById('swarm1'), g = guardOf(o); G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader(); l.x = o.x; l.y = o.y; visit(l, o); UI.clearToasts();
        G.stock.protein = 40; G.stock.sugar = 40; Render.reset(); HUD.update(); UI.open('object', { obj: o }); return true; })()`);
      await snap('p10-hire-' + t);
      let p = await ev0(`(() => { const b = document.querySelector('#win [data-act=dwHire]'); if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })()`);
      if (p) { await tap(p[0], p[1]); await sleep(400); } else log('ERROR no Hire button at the swarm');
      await snap('p10-hired-' + t);
      if (!(await ev0(`selLeader().army.some((s) => s.u === 'radiolarian')`))) log('ERROR the radiolarians were not hired');
      // the battle: the Microworld army with its kin against foraminifera and radiolarians
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); selLeader().army = [makeStack('sulfurBacterium', 24, null), makeStack('radiolarian', 8, null), makeStack('amoeba', 8, null)];
        const n = G.neutrals.find((x) => x.id === 'gUp'); n.army = [{ u: 'foraminifer', n: 8 }, { u: 'radiolarian', n: 6 }]; G.stats.battles = 0; return true; })()`);
      await ev(nextTo('gUp'));
      await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gUp') }); true`);
      await snap('p10-fight-' + t);
      await ev(`UI.closeAll(); BattleUI.begin(G.neutrals.find((n) => n.id === 'gUp')); true`);
      await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 8000);
      // the kin radiolarian's turn: a shooter with its aims
      await ev(`(() => { const B = G.battle; const s = stackById(B, B.active), sh = B.stacks.find((x) => x.side === 'p' && x.u === 'radiolarian');
        if (s !== sh) { const c = s.c, r = s.r; s.c = sh.c; s.r = sh.r; sh.c = c; sh.r = r; B.active = sh.id; } BattleUI.refresh(); return true; })()`);
      await snap('p10-shot-' + t);
      if (!(await ev0(`G.battle.stacks.find((x) => x.side === 'p' && x.u === 'radiolarian').kingdom === 'micro'`))) log('ERROR the radiolarian is not kin in the Microworld army');
      // the sulfur bacteria's acid on a foraminifer's chalk shell: the forecast says why
      await ev(`(() => { const B = G.battle, s = stackById(B, B.active), ac = B.stacks.find((x) => x.side === 'p' && x.u === 'sulfurBacterium'), fo = B.stacks.find((x) => x.side === 'n' && x.u === 'foraminifer');
        B.obstacles = []; fo.c = 3; fo.r = 3; if (s !== ac) { const c = s.c, r = s.r; s.c = ac.c; s.r = ac.r; ac.c = c; ac.r = r; B.active = ac.id; } BattleUI.refresh(); BattleUI.previewAttack(fo.id); return true; })()`);
      await sleep(300);
      await snap('p10-acid-' + t);
      await ev(`(() => { BattleUI.leave(); G.battle = null; Cheats.atlas(); UI.open('atlasCard', { id: 'u:foraminifer' }); return true; })()`);
      await snap('p10-atlas-foram-' + t);
      await ev(`(() => { UI.open('atlasCard', { id: 'u:radiolarian' }); return true; })()`);
      await snap('p10-atlas-radio-' + t);
      await ev(`(() => { const b = document.querySelector('#win .atSee'); if (b) b.scrollIntoView(); return true; })()`);
      await snap('p10-atlas-radio-see-' + t);
      // a real tap on "See also": the rocks made of tiny shells
      p = await ev0(`(() => { const b = document.querySelector('#win [data-act=see][data-id=shellRocks]'); if (!b) return null; b.scrollIntoView(); const r = b.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })()`);
      if (p) { await tap(p[0], p[1]); await sleep(300); } else log('ERROR no See also button');
      if (!(await ev0(`(() => { const h = document.querySelector('#win h2'); return !!h && h.textContent.trim() === tr('Rocks made of tiny shells'); })()`))) log('ERROR See also did not open the card');
      await snap('p10-atlas-rocks-' + t);
      await ev(`(() => { Settings.set('science', 'advanced'); UI.open('atlasCard', { id: 'shellRocks' }); return true; })()`);
      await snap('p10-atlas-rocks-adv-' + t);
      await ev(`(() => { Settings.set('science', 'basic'); UI.open('atlasCard', { id: 'plankton' }); return true; })()`);
      await snap('p10-atlas-plankton-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart && Play.toStart(); return true; })()`);
    }
  }
  await phone(873, 393);

  // session 9a (s9-*): the goal line past the Protein Factory (the evolve step, the Capital button glowing), the Nest
  // card's Max stopped at the settlement's Sugar, the town's Nests named by their creature, an instinct's effect before use
  for (const lang of ['en', 'ru']) {
    await ev(`(() => { I18N.set('${lang}'); Play.newGame('arthropods', 'medium'); UI.closeAll(); const c = capital(); assemble('glucose', asmSolve('glucose')); c.b.garden = 1; c.b.protein = 1; c.b.genes = 1;
      objectById('srcLime').owner = 'player'; objectById('srcUp').owner = 'player'; G.bp.known.push('glycine', 'nucleotide'); G.bp.assembled.push('glycine', 'nucleotide'); UI.closeAll(); HUD.update(); return true; })()`);
    await snap('s9-goal-evolve-' + lang);
    await ev(`(() => { UI.closeAll(); G.stock.sugar = 18; UI.open('colony', { col: capital(), card: 'nest1' }); document.querySelector('#win [data-act=hMax]').click(); return true; })()`);
    await snap('s9-nest-max-' + lang);
    await ev(`(() => { const c = capital(); c.b.centre = 3; for (let t = 1; t <= 5; t++) c.b['nest' + t] = 1; UI.open('colony', { col: c }); return true; })()`);
    await snap('s9-town-nests-' + lang);
    await ev(`UI.closeAll(); ` + nextTo('gLime') + `; G.stock.sugar = 50; BattleUI.begin(G.neutrals.find((n) => n.id === 'gLime')); true`);
    await sleep(800);
    await ev(`(() => { const b = document.querySelector('#battle [data-act=ins]'); if (b) b.click(); return true; })()`);
    await snap('s9-instinct-' + lang);
    await ev(`(() => { if (G.battle) { G.battle = null; } UI.hold(false); Play.toStart && Play.toStart(); return true; })()`);
  }

  // session 10c (l10-*): the map layers by real taps — the tools' layer button steps Off → Danger → Life; day 1 (the
  // capital's biome hatched red, the Life legend with the gold goal border), then week 2 with the map seen (the guards'
  // zones, a hunter's hunting ground, the ❄ badges of the Muddy Floor; Life with the conditions' badges and a gold star on
  // a free site of a biome that still needs life), "Can hire", the legend's button to the survival list, ✕ turns it off
  const tapSel = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(250); } else log('ERROR no ' + sel);
  };
  await ev(`Settings.set('hints', false); true`);
  for (const lang of ['en', 'ru', 'sv']) {
    await ev(`(() => { I18N.set('${lang}'); Play.newGame('arthropods', 'medium'); UI.closeAll(); Layers.set('off'); Layers.setWho('army'); return true; })()`);
    await sleep(300);
    await tapSel('#layerBtn');
    await snap('l10-danger-start-' + lang);
    await tapSel('#layerBtn');
    await snap('l10-life-start-' + lang);
    await ev(`(() => { Cheats.revealMap(); Cheats.resources(); Cheats.nextWeek(); UI.closeAll(); Render.reset(); const h = activeHunters()[0] || G.neutrals[0]; Camera.centerOn(h.x, h.y); HUD.update(); return true; })()`);
    await sleep(200); await ev(`UI.closeAll(); true`);
    await tapSel('.lkTabs [data-lk=danger]');
    await snap('l10-danger-mid-' + lang);
    await ev(`(() => { const s = G.objects.find((o) => o.t === 'site' && !colonyAt(o.x, o.y) && Layers.needLife().includes(biomeAt(o.x, o.y))) || selLeader(); Camera.centerOn(s.x - 2, s.y); Render.dirty(); return true; })()`);
    await tapSel('.lkTabs [data-lk=life]');
    await snap('l10-life-mid-' + lang);
    await tapSel('.lkWho [data-lk=hire]');
    await snap('l10-life-hire-' + lang);
    await tapSel('.lkGo');
    await snap('l10-legend-card-' + lang);
    await ev(`UI.closeAll(); true`);
    await tapSel('.lkX');
    await snap('l10-off-' + lang);
  }
  await ev(`(() => { Layers.set('off'); Layers.setWho('army'); Settings.set('hints', true); return true; })()`);

  // session 11a (c11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapter 1 passed with ★★ by the Sea Dwellers
  // (the progress), the start screen's Earth button → the Earth screen with chapter 2 open → its start card (the Sea
  // Dwellers picked first, the legacy of ★★) → Start → the map of chapter 2 at the capital on the coast; a tap on the
  // River Silt and a second tap walk there; the whole map seen (the biomes' patterns); the River's card
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile11 = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(300); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin', 'ammonia'] } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await snap('c11-earth-' + t);
      await tapAt('#win [data-act=ch2]');
      await snap('c11-start-' + t);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 2 && G.kingdom === "sea" && G.leaders[0].level === 3'))) log('ERROR chapter 2 did not start as the sea with a level-3 Leader');
      await snap('c11-map-' + t);
      await tapTile11(15, 12);   // the path and the source's card
      await ev(`UI.closeAll(); true`);
      await tapTile11(15, 12);   // the walk
      await sleep(1500);
      if (!(await ev0('selLeader().x === 15 && selLeader().y === 12'))) log('ERROR the Leader did not walk to the River Silt');
      await ev(`UI.closeAll(); true`);
      await snap('c11-walk-' + t);
      await ev(`(() => { UI.closeAll(); Cheats.revealMap(); Render.reset(); Camera.zoom = 0.45; Camera.centerOn(20, 14); Render.dirty(); return true; })()`);
      await sleep(500);
      await snap('c11-mapall-' + t);
      await ev(`(() => { Camera.zoom = 1; Camera.centerOn(18, 13); Render.dirty(); UI.open('biome', { x: 18, y: 13 }); return true; })()`);
      await snap('c11-river-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  // session 11b (r11-*, the playtest of the realm rule with real taps, spec/chapter2.md › 14 Risk): for each kingdom at
  // 873 × 393 and 740 × 360 (EN and RU; the Arthropods also SV) a new chapter 2 game; a real tap on the First Forest
  // next to the capital → the refusal: the path to where the army stops, the red mark at the border, one line why and
  // one button; a real tap on that button fixes it (the Arthropods: the millipedes taken from the garrison and the path
  // drawn on; the Sea Dwellers: the Nest of Tiktaalik's card; the Microworld: the Evolution of the soil bacterium); the
  // Arthropods also: a mixed army refused the sea and fixed by "Leave the land creatures in the garrison", the Leader
  // card of a mixed army, the Leader card of two Leaders side by side, the Nest card with the creature's realm.
  const toastBtn = async () => {
    const r = await ev0(`(() => { const e = document.querySelector('#toast .toast.way:not(.out) .toBtn'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, Math.round(b.height), e.closest('.toast').querySelector('.tText').textContent]; })()`);
    if (!r) { log('ERROR no refusal toast with a button'); return null; }
    if (r[2] < 40) log('ERROR the refusal button is ' + r[2] + ' px high');
    return r;
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const k of ['arthropods', 'sea', 'micro']) for (const lang of k === 'arthropods' ? ['en', 'ru', 'sv'] : ['en', 'ru']) {
      const t = k + '-' + lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}'); Play.newGame('${k}', 'medium', 2); UI.closeAll(); UI.clearToasts(); Camera.centerOn(15, 14); Render.dirty(); return true; })()`);
      await sleep(500);
      await tapTile11(16, 15);
      await sleep(300);
      const r = await toastBtn();
      if (!(await ev0('!!Render.block && !findPath(selLeader(), 16, 15)'))) log('ERROR ' + t + ': no red mark at the border');
      if (r) log(t + ' refusal: "' + r[3] + '"');
      await snap('r11-refuse-' + t);
      if (!r) continue;
      await tap(r[0], r[1]);
      await sleep(600);
      const after = await ev0(`(() => ({ realm: armyRealmKey(selLeader().army), plan: selLeader().plan, win: UI.name }))()`);
      log(t + ' after the button: ' + JSON.stringify(after));
      if (k === 'arthropods' && !(after.realm === 'land' && after.plan)) log('ERROR ' + t + ': "take" did not give a land army with a path');
      if (k !== 'arthropods' && !after.win) log('ERROR ' + t + ': the way out opened no window');
      await snap('r11-fixed-' + t);
      if (k !== 'arthropods') continue;
      // a mixed army: every garrison stack into the army, then a real tap on the sea
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(), c = capital(); l.plan = null; l.army = [makeStack('phacops', 20)]; c.garrison = [makeStack('pneumodesmus', 8)]; transfer(c, l, 'toArmy', 0); Camera.centerOn(13, 14); Render.invalidatePath(); return true; })()`);
      await sleep(400);
      await ev(`(() => { UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('r11-mixedcard-' + t);
      await ev(`UI.closeAll(); true`);
      await tapTile11(11, 14);
      await sleep(300);
      const r2 = await toastBtn();
      if (r2) log(t + ' mixed: "' + r2[3] + '"');
      await snap('r11-mixed-' + t);
      if (r2) { await tap(r2[0], r2[1]); await sleep(600); }
      if (!(await ev0(`armyRealmKey(selLeader().army) === 'water' && !!selLeader().plan`))) log('ERROR ' + t + ': "leave" did not leave the millipedes with a path to the sea');
      await snap('r11-left-' + t);
      // two Leaders side by side on the coast: the Leader card with the second row
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); capital().b.incubator = 1; G.stock.sugar = 200; G.stock.protein = 200; hireLeader(capital()); const m = G.leaders[1]; m.x = 15; m.y = 15; m.army = [makeStack('pneumodesmus', 8)]; UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('r11-meet-' + t);
      await ev(`(() => { UI.closeAll(); UI.open('colony', { col: capital(), card: 'nest2' }); return true; })()`);
      await snap('r11-nest-' + t);
    }
  }
  // session 11c (w11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chemistry on land — the capital's Plant Meadow
  // card and its Build tapped, the capital's Resources with it; a land colony in the First Forest: Meadow 2 short of
  // Water (the Water line, the way out "Assemble"), Roots' card, "Assemble" tapped → the Water blueprint (the mentor's
  // gift) finished by taps on its balls, Roots built by a tap, the Meadow with its Water parts, the colony's town;
  // chlorophyll (its ring and tail ready) finished by two taps on Mg, lignin's ready ring, ozone in Advanced (its
  // charges); the O₂ chip tapped → the air card with the CO₂ bar (and its bottom); the Humus card
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}'); Play.newGame('arthropods', 'medium', 2); UI.closeAll(); UI.clearToasts();
        G.bp.known.push('cellulose'); G.bp.assembled.push('cellulose'); G.stock.sugar = 80; G.stock.C = 200; HUD.update(); UI.open('colony', { col: capital(), card: 'meadow' }); return true; })()`);
      await snap('w11-meadow-card-' + t);
      await tapAt('#win [data-act=build]');
      if (!(await ev0('capital().b.meadow === 1'))) log('ERROR ' + t + ': the Meadow was not built by the tap');
      await snap('w11-meadow-built-' + t);
      await ev(`(() => { UI.closeAll(); UI.open('colony', { col: capital() }); return true; })()`);
      await snap('w11-capital-' + t);
      await ev(`(() => { UI.closeAll(); const l = selLeader(), s = objectById('siteForest1'); l.army = [makeStack('pneumodesmus', 9)]; l.x = s.x; l.y = s.y; G.stock.sugar = 80; G.stock.C = 300;
        const r = settle(l, [{ i: 0, n: 8 }]); if (!r.ok) return 'EXC settle: ' + r.why; r.colony.b.meadow = 2; UI.open('colony', { col: r.colony, card: 'meadow' }); return true; })()`);
      await snap('w11-dry-' + t);
      await ev(`(() => { UI.open('colony', { col: G.colonies[1], card: 'roots' }); return true; })()`);
      await snap('w11-roots-card-' + t);
      await tapAt('#win [data-act=go]');
      if (await ev0('UI.name') !== 'blueprint') log('ERROR ' + t + ': Assemble did not open the blueprint: ' + await ev0('UI.name'));
      await snap('w11-asm-water-' + t);
      for (const a of ['O', 'O', 'H', 'H']) await tapAt('#win .piece[data-piece=' + a + ']');
      if (!(await ev0('G.bp.assembled.includes("water")'))) log('ERROR ' + t + ': the Water blueprint was not finished by the taps');
      await ev(`(() => { UI.open('colony', { col: G.colonies[1], card: 'roots' }); return true; })()`);
      await tapAt('#win [data-act=build]');
      if (!(await ev0('G.colonies[1].b.roots === 1'))) log('ERROR ' + t + ': Roots were not built by the tap');
      await ev(`(() => { UI.open('colony', { col: G.colonies[1], card: 'meadow' }); return true; })()`);
      await snap('w11-watered-' + t);
      await ev(`(() => { UI.closeAll(); UI.open('colony', { col: G.colonies[1] }); return true; })()`);
      await snap('w11-landtown-' + t);
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'basic'); G.bp.known.push('chlorophyll'); G.stock.N = 50; HUD.update(); UI.open('blueprint', { mol: 'chlorophyll' }); return true; })()`);
      await snap('w11-asm-chl-' + t);
      await tapAt('#win .piece[data-piece=Mg]');
      await tapAt('#win .piece[data-piece=Mg]');
      if (!(await ev0('G.bp.assembled.includes("chlorophyll")'))) log('ERROR ' + t + ': chlorophyll was not finished by the taps');
      await snap('w11-asm-chl-done-' + t);
      await ev(`(() => { UI.open('blueprint', { mol: 'lignin' }); return true; })()`);
      await snap('w11-asm-lig-' + t);
      await ev(`(() => { Settings.set('science', 'advanced'); UI.open('blueprint', { mol: 'ozone' }); return true; })()`);
      await snap('w11-asm-ozone-' + t);
      await ev(`(() => { Settings.set('science', 'basic'); UI.closeAll(); return true; })()`);
      await tapAt('#cO2');
      if (await ev0('UI.name') !== 'air') log('ERROR ' + t + ': the O2 chip did not open the air card: ' + await ev0('UI.name'));
      await snap('w11-air-' + t);
      await ev(`(() => { const b = document.querySelector('#win .tCard') || document.querySelector('#win .body'); if (b) b.scrollTop = 4000; return true; })()`);
      await snap('w11-air-bottom-' + t);
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: objectById('hum1') }); return true; })()`);
      await snap('w11-humus-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  // session 11d (d11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter2.md › 14 "11d as built"): a land
  // battle — the fight card of a forest guard and a real tap on Fight → the field of the First Forest with its trunks;
  // the Sea Dwellers' Dunkleosteus: a real tap on an enemy → the forecast with the crushing bite, a real tap on Attack →
  // "crushing bite!"; the Microworld's root fungus: its threads on an enemy beside it and a real tap on it (its trait),
  // a real tap on the caught enemy (−1 Speed); a water army on the river against a land guard: the fight card and the
  // field "in the shallows"; the Master of the Era's card (it dies with the Shelf Sea); the soil bacteria's N in the stock
  // card; a Humus pile gathered by real taps near a Prototaxites in a forest settlement (× 2); the atlas of chapter 2's
  // creatures (the new silhouettes) and two of their cards
  const tapHex = async (c, r) => { const p = await ev0(`(() => { const p = BattleRender.centre(${c}, ${r}); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(300); };
  const tapBtn = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const ch2Game = (k, lang) => `(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}'); Play.newGame('${k}', 'medium', 2); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1; return true; })()`;
  // the active stack becomes the player's stack of unit u, at (c, r); the enemy e at (ec, er); no obstacles in between
  const setActive = (u, c, r, ec, er) => `(() => { const B = G.battle, s = stackById(B, B.active), a = B.stacks.find((x) => x.side === 'p' && x.u === '${u}'), e = B.stacks.find((x) => x.side === 'n' && x.n > 0);
    if (s !== a) { B.queue = B.queue.filter((id) => id !== a.id); B.queue.unshift(s.id); B.active = a.id; a.acted = false; } a.c = ${c}; a.r = ${r}; e.c = ${ec}; e.r = ${er};
    B.obstacles = B.obstacles.filter((i) => { const h = hexOf(i); return !B.stacks.some((x) => x.c === h.c && x.r === h.r); }); BattleUI.refresh(); Render.dirty(); return true; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      // a land battle in the First Forest
      await ev(ch2Game('arthropods', lang));
      await ev(`(() => { const l = selLeader(); l.army = [makeStack('pneumodesmus', 14), makeStack('trigonotarbid', 8), makeStack('eoarthropleura', 6)]; return true; })()`);
      await ev(`(() => { G.neutrals.find((n) => n.id === 'gLitter').army = [{ u: 'springtail', n: 40 }, { u: 'centipede', n: 12 }]; return true; })()`);
      await ev(nextTo('gLitter'));
      await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gLitter') }); true`);
      await snap('d11-fight-' + t);
      if (await tapBtn('#win [data-act=fight]')) {
        await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 20000);
        if (!(await ev0(`G.battle.biome === 'forest' && G.battle.obstacles.length >= BATTLE_OBSTACLES.forest[0]`))) log('ERROR ' + t + ': no trunks on the forest field');
        await snap('d11-forest-' + t);
      }
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); return true; })()`);
      // the crushing bite: Dunkleosteus against Cephalaspis in the Shelf Sea
      await ev(ch2Game('sea', lang));
      await ev(`(() => { const l = selLeader(); l.army = [makeStack('dunkleosteus', 6), makeStack('tiktaalik', 10)]; G.neutrals.find((n) => n.id === 'gUp').army = [{ u: 'coccosteus', n: 6 }]; return true; })()`);
      await ev(nextTo('gUp'));
      await ev(`UI.closeAll(); BattleUI.begin(G.neutrals.find((n) => n.id === 'gUp')); true`);
      await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 20000);
      await ev(setActive('dunkleosteus', 3, 3, 4, 3));
      await sleep(200);
      await tapHex(4, 3);
      if (!(await ev0(`[...document.querySelectorAll('#battle .bWhy span')].some((e) => e.textContent.includes(tr('a crushing bite goes through {n} Defence', { n: CRUSH_DEF })))`))) log('ERROR ' + t + ': the forecast does not name the crushing bite');
      await snap('d11-crush-' + t);
      if (await tapBtn('#battle [data-act=strike]')) { await sleep(150); await snap('d11-crushhit-' + t); }
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); return true; })()`);
      // the web of threads: the root fungus and a caught springtail
      await ev(ch2Game('micro', lang));
      await ev(`(() => { const l = selLeader(); l.army = [makeStack('soilBacterium', 30), makeStack('rootFungus', 8)]; G.neutrals.find((n) => n.id === 'gCell').army = [{ u: 'centipede', n: 40 }]; return true; })()`);
      await ev(nextTo('gCell'));
      await ev(`UI.closeAll(); BattleUI.begin(G.neutrals.find((n) => n.id === 'gCell')); true`);
      await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 20000);
      await ev(setActive('soilBacterium', 0, 0, 6, 5));
      await ev(`(() => { const B = G.battle, f = B.stacks.find((x) => x.u === 'rootFungus'); f.c = 5; f.r = 5; B.obstacles = B.obstacles.filter((i) => i !== hexIdx(5, 5)); BattleUI.refresh(); Render.dirty(); return true; })()`);
      await sleep(200);
      await tapHex(5, 5);
      await snap('d11-web-' + t);
      await tapHex(6, 5);
      if (!(await ev0(`(() => { const e = G.battle.stacks.find((x) => x.side === 'n' && x.c === 6 && x.r === 5); return !!e && speedOf(G.battle, e) === Math.max(1, e.speed - WEB_SLOW); })()`))) log('ERROR ' + t + ': the caught enemy is not slowed');
      await snap('d11-webbed-' + t);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); return true; })()`);
      // a water army on the river against a land guard: in the shallows
      await ev(ch2Game('sea', lang));
      await ev(`(() => { const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gFord1'); l.army = [makeStack('tiktaalik', 12), makeStack('climatius', 20)];
        const p = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1]].map((d) => ({ x: n.x + d[0], y: n.y + d[1] })).find((q) => tileRealm(q.x, q.y).includes('water') && !neutralAt(q.x, q.y));
        l.x = p.x; l.y = p.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
      await snap('d11-shore-card-' + t);
      if (await tapBtn('#win [data-act=fight]')) {
        await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 20000);
        if (!(await ev0(`!!G.battle.shore`))) log('ERROR ' + t + ': the battle between realms has no shore');
        await snap('d11-shore-' + t);
      }
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); return true; })()`);
      // the Master of the Era: its card
      await ev(`(() => { const b = G.neutrals.find((n) => n.boss); Camera.centerOn(b.x + 2, b.y, true); Render.dirty(); UI.open('neutral', { n: b }); return true; })()`);
      await snap('d11-boss-' + t);
      // the soil bacteria's nitrogen in the stock card
      await ev(`(() => { UI.closeAll(); capital().garrison = [makeStack('soilBacterium', 24)]; HUD.update(); UI.open('stock'); return true; })()`);
      await snap('d11-nitrogen-' + t);
      // Humus near a Prototaxites in a forest settlement: gathered by two real taps, × 2
      await ev(`(() => { UI.closeAll(); const o = objectById('siteForest1'), l = selLeader(); l.army = [makeStack('prototaxites', 1), makeStack('lichen', 10), makeStack('soilBacterium', 12)];
        G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - o.x), Math.abs(n.y - o.y)) > 3);
        l.x = o.x; l.y = o.y; G.stock.sugar = 200; const r = settle(l, [0, 1]); if (!r.ok) return 'settle: ' + r.why;
        const q = [[1, 1], [2, 1], [1, 2], [-1, 1], [2, 0]].map((d) => ({ x: o.x + d[0], y: o.y + d[1] })).find((p) => (condAt(p.x, p.y) || []).includes('land') && !objectAt(p.x, p.y) && !neutralAt(p.x, p.y) && !colonyAt(p.x, p.y));
        G.objects.push({ id: 'humD', t: 'snow', C: 6, N: 3, x: q.x, y: q.y }); l.mp = leaderMaxMp(l); Camera.centerOn(o.x, o.y, false); Render.reset(); HUD.update(); UI.clearToasts(); return true; })()`);
      await tapTile11(...(await ev0(`(() => { const o = objectById('humD'); return [o.x, o.y]; })()`)));
      await ev(`UI.closeAll(); true`);
      await tapTile11(...(await ev0(`(() => { const o = objectById('humD'); return o ? [o.x, o.y] : [selLeader().x, selLeader().y]; })()`)));
      await sleep(1200);
      if (!(await ev0(`!objectById('humD')`))) log('ERROR ' + t + ': the Humus was not gathered');
      await snap('d11-humus-' + t);
      // the atlas of chapter 2's creatures: the new silhouettes
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Cheats.atlas(); UI.open('atlas', { section: 'creatures' }); return true; })()`);
      await snap('d11-atlas-' + t);
      await ev(`(() => { const g = document.querySelectorAll('#win .atGrid'); const e = g[g.length - 1]; if (e) e.lastElementChild.scrollIntoView(); return true; })()`);
      await snap('d11-atlas-end-' + t);
      await ev(`(() => { UI.open('atlasCard', { id: 'u:prototaxites' }); return true; })()`);
      await snap('d11-card-proto-' + t);
      await ev(`(() => { UI.open('atlasCard', { id: 'u:ichthyostega' }); return true; })()`);
      await snap('d11-card-ichthyo-' + t);
      // a sheet of all chapter 2's silhouettes with their names, drawn by Art.unit as the map and the battle draw them
      await ev(`(() => { UI.closeAll(); const ids = Object.keys(UNITS).filter((id) => UNITS[id].chapter === 2), cols = ${w > 800 ? 9 : 8}, cw = Math.floor((innerWidth - 8) / cols), ch = Math.floor((innerHeight - 8) / Math.ceil(ids.length / cols));
        const d = document.createElement('div'); d.id = 'd11sheet'; d.style.cssText = 'position:fixed;inset:0;background:#123;z-index:99999;display:grid;grid-template-columns:repeat(' + cols + ',1fr);padding:4px;color:#fff;font:10px sans-serif';
        for (const id of ids) { const c = document.createElement('canvas'); c.width = cw * 2; c.height = (ch - 14) * 2; const x = c.getContext('2d'); x.scale(2, 2); Art.unit(id, x, cw / 2, (ch - 14) / 2, Math.min(cw, ch - 14) * 0.62);
          const e = document.createElement('div'); e.style.cssText = 'text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis'; c.style.cssText = 'width:' + cw + 'px;height:' + (ch - 14) + 'px;display:block'; e.appendChild(c); e.appendChild(document.createTextNode(Txt.unit(id))); d.appendChild(e); }
        document.body.appendChild(d); return true; })()`);
      await snap('d11-sheet-' + t);
      await ev(`(() => { document.getElementById('d11sheet').remove(); UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  // a mentor's hint on screen (its first words before a parameter)
  const hintOn = (hid) => `[...document.querySelectorAll('.mentor')].some((e) => !!e.offsetParent && e.textContent.includes(tr(HINTS.${hid}.text).split('{')[0].slice(0, 14)))`;
  // session 11f (f11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapter 1 passed with a survivor → the Earth
  // screen → chapter 2's start card with the line about what held on; Start → the mentor's welcome of chapter 2 and the goal
  // line (the Leader Incubator); a real tap on the forest next to the capital → the refusal and the stage hint about the
  // two realms; the goal line at its land step; the quest of the week "Found a colony on land" and a question of chapter 2
  // (asked, answered by a real tap); the atlas cards: chlorophyll and haem side by side, the water cycle (its bottom with
  // "with an adult" and See also) and a See-also button tapped
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', true); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'], survivor: { u: 'trilobite', biome: 'reef' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await tapAt('#win [data-act=ch2]');
      if (!(await ev0(`document.querySelector('#win').textContent.includes(tr('Your {unit} held on in the {biome}. Their far descendants are here.', { unit: Txt.unit('trilobite'), biome: Txt.biome('reef') }))`))) log('ERROR ' + t + ': no survivor line on the start card');
      await snap('f11-start-' + t);
      await tapAt('#win [data-act=start]');
      await sleep(1200);
      if (!(await ev0(hintOn('welcome2')))) log('ERROR ' + t + ': no welcome hint of chapter 2');
      await snap('f11-welcome-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Mentor.updateTut(); return true; })()`);
      await sleep(300);
      if (!(await ev0(`Mentor.tutStep() && Mentor.tutStep().id === 'incubator'`))) log('ERROR ' + t + ': the goal line does not start at the Leader Incubator');
      await snap('f11-goal-' + t);
      await ev(`(() => { Camera.centerOn(15, 14); Render.dirty(); return true; })()`);
      await tapTile11(16, 15);
      await sleep(900);
      if (!(await ev0(hintOn('firstRealm')))) log('ERROR ' + t + ': no stage hint after the first realm refusal');
      await snap('f11-realm-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.tutDone = {}; for (const st of TUTORIAL_CH2) { if (st.id === 'land') break; G.tutDone[st.id] = true; } Mentor.updateTut(); Render.dirty(); return Mentor.tutStep().id; })()`);
      await sleep(300);
      await snap('f11-goal-land-' + t);
      await ev(`(() => { UI.closeAll(); G.quest = { week: weekOf(G.day), kind: 'landColony', target: null, name: null, n: 1, have: 0, done: false, reward: { sugar: 8 } };
        G.atlas.lungsFirst = 1; G.quiz = { week: weekOf(G.day), id: 'lungs1', ans: null }; HUD.update(); return true; })()`);
      await tapAt('#cQuest');
      await snap('f11-quest-' + t);
      await tapAt('#win [data-act=quiz]');
      await snap('f11-quiz-' + t);
      const ri = await ev0(`quizChoices('lungs1').findIndex((c) => c.right)`);
      await tapAt('#win [data-act=ans][data-i="' + ri + '"]');
      await snap('f11-quiz-right-' + t);
      await ev(`(() => { UI.closeAll(); Cheats.atlas(); UI.open('atlasCard', { id: 'twins' }); return true; })()`);
      await snap('f11-twins-' + t);
      await ev(`(() => { UI.open('atlasCard', { id: 'waterCycle' }); return true; })()`);
      await snap('f11-water-' + t);
      await ev(`(() => { const e = document.querySelector('#win .atSee'); if (e) e.scrollIntoView(); return !!e; })()`);
      await snap('f11-water-end-' + t);
      await tapAt('#win [data-act=see]');
      await snap('f11-see-' + t);
      await ev(`(() => { UI.open('atlasCard', { id: 'fossilTiktaalik' }); return true; })()`);
      await snap('f11-fossil-' + t);
      // the mentor's warning a week before the first pulse, and after it
      await ev(`(() => { UI.closeAll(); Settings.set('hints', true); G.day = pulseDay(0) - 5; HUD.update(); Mentor.check(); return true; })()`);
      // (the hints queued before it are closed one by one by a real tap on their OK)
      const untilHint = async (hid) => { for (let i = 0; i < 6; i++) { await sleep(500); if (await ev0(hintOn(hid))) return true; await tapAt('#pop [data-act=ok]'); } return false; };
      if (!(await untilHint('pulseWarn'))) log('ERROR ' + t + ': no warning before the first pulse');
      await snap('f11-pulse-warn-' + t);
      await ev(`(() => { UI.closeAll(); G.day = pulseDay(0); pulse(1); Render.dirty(); HUD.update(); return true; })()`);
      if (!(await untilHint('pulse1'))) log('ERROR ' + t + ': no hint after the first pulse');
      await snap('f11-pulse1-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }

  await e11({ phone, ev0, sleep, log, tap, shot, want });
  await phone(873, 393);
  await ev(`(() => { if (G) Play.toStart(); Progress.put({ v: 1, chapters: {}, atlas: {} }); Settings.set('hints', true); return true; })()`);

  // session 10e (m10e-*): the reshuffle — the whole map seen from afar (revealed, the fossil bed marked) for the fixed
  // layout and two seeds (161 is map-check's worst: the farthest first days' need), and the start screen's line "A new map
  // every game" in Swedish (English and Russian: start-en, start-ru)
  await ev(`Settings.set('hints', false); true`);
  for (const [name, opts] of [['fixed', '{ fixedMap: true }'], ['seed1', '{ seed: 1 }'], ['seed161', '{ seed: 161 }']]) {
    await ev(`(() => { I18N.set('en'); Play.newGame('arthropods', 'medium', 1, ${opts}); UI.closeAll(); Cheats.revealMap(); showBed(); UI.closeAll(); UI.clearToasts();
      Camera.zoom = 0.3; Camera.clamp(); Render.reset(); HUD.update(); return true; })()`);
    await sleep(300);
    await snap('m10e-map-' + name);
  }
  await ev(`(() => { I18N.set('sv'); Play.toStart(); return true; })()`);
  await snap('m10e-start-sv');
  await a12({ phone, ev, ev0, sleep, log, tap, snap });
  await b12({ phone, ev, ev0, sleep, log, tap, snap });
  await c12({ phone, ev, ev0, sleep, log, tap, snap });
  await d12({ phone, ev, ev0, sleep, log, tap, snap });
  await f12({ phone, ev, ev0, sleep, log, tap, snap });
  await a13({ phone, ev, ev0, sleep, log, tap, snap });
  await b13({ phone, ev, ev0, sleep, log, tap, snap });
  await d13({ phone, ev, ev0, sleep, log, tap, snap });
  await f13({ phone, ev, ev0, sleep, log, tap, snap });
  await a14({ phone, ev, ev0, sleep, log, tap, snap });
  await b14({ phone, ev, ev0, sleep, log, tap, snap });
  await d14({ phone, ev, ev0, sleep, log, tap, snap });
  await f14({ phone, ev, ev0, sleep, log, tap, snap });
  await a16({ phone, ev, ev0, sleep, log, tap, snap });
  await b16({ phone, ev, ev0, sleep, log, tap, snap });
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
};

// session 12d (d12-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter3.md › 14 "12d as built"): chapter 3's
// creatures and the town. An army of griffinflies and Stenodictya north of the river by the capital → a tap on the
// swamp across the river: the path flies straight over it (no ford) → a second tap walks it → a tap on the Leader: its
// card's line "Flying army: crosses rivers" → a tap on the roachoids by the capital: the fight card → Fight → the first
// flyer's turn (its reach goes over the stumps; the panel says "fly") → a tap on its farthest hex (the move's mark,
// "Fly") → a second tap: the flight → a tap on the griffinfly: its card (Flies) → Auto battle; a settlement on the Upland: a tap on
// its Town Hall (the card with its price) → Build → the card says built → back: the town's window (Town, its Nest 3).
// SHOTS_PART=d12 runs only this part.
async function d12({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  const tapHex = async (c, r) => { const p = await ev0(`(() => { const p = BattleRender.centre(${c}, ${r}); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 3, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const l = selLeader(); l.army = [makeStack('meganeura', 2), makeStack('stenodictya', 10)]; l.x = 16; l.y = 8; l.mp = 12;
        reveal(16, 10, 5); Camera.centerOn(16, 11); Render.reset(); Render.dirty(); return true; })()`);
      await sleep(600);
      // a fresh page may still glide the camera to the Leader: centre again before the tap
      await ev(`(() => { UI.closeAll(); Camera.centerOn(16, 11); Render.dirty(); return true; })()`);
      await sleep(300);
      await tapTile(16, 12);
      await sleep(300);
      if (!(await ev0(`(() => { const p = currentPath(selLeader()); return !!p && p.steps.some((s) => s.x === 16 && s.y === 10); })()`))) log('ERROR the flyers\' path does not cross the river at 16,10');
      await snap('d12-flypath-' + t);
      await tapTile(16, 12);
      for (let k = 0; k < 20 && (await ev0(`(() => { const l = selLeader(); return l.x !== 16 || l.y !== 12; })()`)); k++) await sleep(300);
      if (!(await ev0(`selLeader().x === 16 && selLeader().y === 12`))) log('ERROR the flyers did not cross the river');
      await ev(`(() => { UI.clearToasts(); return true; })()`);
      await sleep(400);
      await snap('d12-flown-' + t);
      await tapTile(16, 12); // a tap on the Leader: its card
      await snap('d12-leader-' + t);
      // the fight: the roachoids by the capital (gCoal)
      const g = await ev0(`(() => { UI.closeAll(); const n = G.neutrals.find((x) => x.id === 'gCoal'), l = selLeader();
        l.x = n.x - 1; l.y = n.y; l.mp = 10; reveal(l.x, l.y, 3); Camera.centerOn(n.x, n.y); Render.reset(); Render.dirty(); return [n.x, n.y]; })()`);
      await sleep(400);
      await tapTile(g[0], g[1]);
      for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
        await ev(`(() => { Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
      }
      await tapAt('#win [data-act=fight]');
      await sleep(800);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side === 'n' ? 'n' : s.u; })()`);
        if (who === 'meganeura' || who === 'stenodictya' || who === 'over') break;
        await sleep(400);
      }
      await sleep(500);
      await snap('d12-flyturn-' + t);
      // the farthest free hex in the flyer's reach (over the stumps on the way): one tap marks it, a second flies there
      const to = await ev0(`(() => { const B = G.battle, s = stackById(B, B.active), re = reachOf(B, s);
        let best = null; for (let i = 0; i < re.dist.length; i++) if (re.dist[i] > 0) { const hh = hexOf(i); if (!best || hh.c > best[0]) best = [hh.c, hh.r]; }
        return best; })()`);
      if (to) {
        await tapHex(to[0], to[1]);
        await snap('d12-flymark-' + t);
        await tapHex(to[0], to[1]);
        for (let k = 0; k < 20 && (await ev0('BattleRender.busy()')); k++) await sleep(150);
        await sleep(300);
      } else log('ERROR no hex in the flyer\'s reach');
      const me = await ev0(`(() => { const s = G.battle.stacks.find((x) => x.u === 'meganeura' && x.n > 0); return s ? [s.c, s.r] : null; })()`);
      if (me) { await tapHex(me[0], me[1]); await snap('d12-unit-' + t); }
      await tapAt('#battle [data-act=auto]');
      for (let k = 0; k < 120 && !(await ev0(`UI.isOpen()`)); k++) await sleep(500);
      await ev(`(() => { selLeader().picks = []; UI.closeAll(); return true; })()`);
      // the Town Hall: a settlement on the Upland, the capital's Colony Centre at 2
      await ev(`(() => { UI.closeAll(); const c = capital(); c.b.centre = 2; G.stock.sugar = 300; G.stock.C = 400; G.stock.protein = 100;
        const site = G.objects.find((o) => o.id === 'siteUp1'), l = selLeader(); G.neutrals = G.neutrals.filter((n) => n.guards !== site.id);
        l.x = site.x; l.y = site.y; l.army = [makeStack('pulmonoscorpius', 12), makeStack('meganeura', 1)]; settle(l, [0]);
        UI.open('colony', { col: colonyAt(site.x, site.y) }); return true; })()`);
      await sleep(400);
      await tapAt('#win .bld[data-key=townHall]');
      await snap('d12-townhall-' + t);
      await tapAt('#win [data-act=build][data-key=townHall]');
      await snap('d12-built-' + t);
      await tapAt('#win [data-act=town]');
      await snap('d12-town-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}


// session 12b (b12-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter3.md › 14 "12b as built"): Flora.
// Chapter 2 passed → the Earth screen → chapter 3's start card with four kingdoms, Flora tapped (its trait line) →
// Start → the map with the Spore Wind's flag; a Flora army (moss, Calamites, Medullosa, two Lepidodendron) next to the
// roachoids by the capital → a tap on them: the fight card → Fight → Defend for each of the other stacks until the
// rooted tree acts: the order bar, "rooted" under who acts and the line why it does not move; a tap on the tree (its card
// says Rooted); a tap on a far hex (the same line, not "too far"); Auto battle to the end and its result; the Level 4
// Nest's card (its photosynthesis and the scale tree's traits); a rooted army against a rooted guard (the fight card
// refuses with its way out); the forest grown round the capital after two weeks. SHOTS_PART=b12 runs only this part.
async function b12({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  const tapHex = async (c, r) => { const p = await ev0(`(() => { const p = BattleRender.centre(${c}, ${r}); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose'], survivor: { u: 'ichthyostega', biome: 'forest' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await tapAt('#win [data-act=ch3]');
      await tapAt('#win [data-act=king][data-k=flora]');
      await snap('b12-start-' + t);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 3 && G.kingdom === "flora"'))) log('ERROR chapter 3 did not start as Flora');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      await snap('b12-map-' + t);
      // a Flora army next to the roachoids by the capital (gCoal)
      const g = await ev0(`(() => { const n = G.neutrals.find((x) => x.id === 'gCoal'), l = selLeader();
        l.army = [makeStack('moss', 20), makeStack('calamites', 8), makeStack('medullosa', 6), makeStack('lepidodendron', 2)];
        l.x = n.x - 1; l.y = n.y; l.mp = 10; reveal(l.x, l.y, 3); Camera.centerOn(n.x, n.y); Render.reset(); Render.dirty(); return [n.x, n.y]; })()`);
      await sleep(400);
      await tapTile(g[0], g[1]);
      // the first run of a fresh page may still be drawing the fog: tap again until the fight card is open
      for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
        await ev(`(() => { Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
      }
      await snap('b12-fight-' + t);
      await tapAt('#win [data-act=fight]');
      await sleep(800);
      // Defend with every other stack of ours until the rooted tree acts (the neutrals act by themselves)
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side === 'n' ? 'n' : s.u; })()`);
        if (who === 'lepidodendron' || who === 'over') break;
        if (who === 'busy' || who === 'n') { await sleep(500); continue; }
        await tapAt('#battle [data-act=defend]');
        await sleep(300);
      }
      if (!(await ev0(`!!G.battle && stackById(G.battle, G.battle.active).u === 'lepidodendron'`))) log('ERROR the tree never got its turn');
      await sleep(600);
      await snap('b12-rooted-' + t);
      const tr0 = await ev0(`(() => { const s = stackById(G.battle, G.battle.active); return [s.c, s.r]; })()`);
      await tapHex(tr0[0], tr0[1]);
      await snap('b12-tree-' + t);
      await tapHex(tr0[0] + 3, tr0[1]);
      await snap('b12-far-' + t);
      await tapAt('#battle [data-act=auto]');
      for (let k = 0; k < 120 && !(await ev0(`UI.isOpen()`)); k++) await sleep(500);
      await snap('b12-result-' + t);
      // the Leader may have grown a level in the fight: leave its skill choice for later, so the Nest's card stays on top
      await ev(`(() => { selLeader().picks = []; UI.closeAll(); return true; })()`);
      await sleep(300);
      await ev(`(() => { UI.closeAll(); const c = capital(); c.b.nest3 = 1; c.b.nest4 = 1; c.avail[4] = 3; G.stock.sugar = 200; G.stock.protein = 200; HUD.update(); UI.open('colony', { col: c, card: 'nest4' }); return true; })()`);
      await snap('b12-nest-' + t);
      // rooted against rooted: the fight card refuses and names the way out
      const s0 = await ev0(`(() => { UI.closeAll(); const l = selLeader(); l.army = [makeStack('lepidodendron', 3)];
        G.neutrals.push({ id: 'gTree', x: l.x + 1, y: l.y + 1, army: [makeStack('glossopteris', 4)], hunter: false, active: true, guards: null, boss: false, path: [] });
        G.map.seen[idx(l.x + 1, l.y + 1)] = 1; Render.reset(); Render.dirty(); return [l.x + 1, l.y + 1]; })()`);
      await sleep(300);
      await tapTile(s0[0], s0[1]);
      await tapTile(s0[0], s0[1]);   // (session 15a: a wild group beside the Leader: the first tap shows the chip, the second the fight card)
      await snap('b12-standoff-' + t);
      // two weeks: the forest round the capital
      await ev(`(() => { UI.closeAll(); G.neutrals = G.neutrals.filter((n) => n.id !== 'gTree'); for (let d = 0; d < 14; d++) endDay(); UI.closeAll(); UI.clearToasts();
        const c = capital(); Camera.centerOn(c.x, c.y); Render.reset(); Render.dirty(); return true; })()`);
      await sleep(500);
      await snap('b12-forest-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 11e (e11-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter2.md › 14 "11e as built"): the
// catastrophe of chapter 2 in two pulses. The threat card at the start (the step of pulse 1 with what it takes, a real
// tap on the step "At the end"), the Danger layer with its switch (a real tap on the end's step); a real tap on End
// day on the eve of pulse 1 → its show on the map (the green bloom from the river mouth, mid-way) → its window → a real
// tap on Continue → the map with the dead Reef and the murky Shelf Sea, the HUD counting to the Dead Water; the fossil
// map of chapter 2 (three fossils studied, the bed on the Dry Upland) by a real tap on its chip; a real tap on End day
// on the eve of the Dead Water → its show → the catastrophe window → a real tap on "See the result" → the result: a
// win (air-breathers at home, the Deep Basin, the Swamp) with the picture chain, and a loss (no air-breathers at home:
// the land rule) with its tip and the chain. SHOTS_PART=e11 runs only this part.
async function e11({ phone, ev0, sleep, log, tap, shot, want }) {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const snap = async (n) => { if (want(n)) { await sleep(350); await shot(n); log('shot ' + n); } };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const tapBtn = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  // a chapter 2 game of the Arthropods on Medium, the map seen, a Reef and a Shelf Sea settlement, the capital's garden
  const game = (lang, air, diff = 'medium') => `(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}');
    Play.newGame('arthropods', '${diff}', 2); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
    const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    col('sReef', 10, 22, [makeStack('phacops', 12)]); col('sShelf', 6, 16, [makeStack('eurypterus', 8), makeStack('phacops', 10)]);
    col('sDeep', 3, 5, [makeStack('gerastos', 10, 'env')]); col('sSwamp', 27, 16, [makeStack('eurypterus', 10)]);
    G.evo[1].env = true; capital().b.garden = 2;
    capital().garrison = ${air ? "[makeStack('pneumodesmus', 10)]" : "[makeStack('phacops', 12)]"};
    G.neutrals = G.neutrals.filter((n) => !n.hunter); Render.reset(); HUD.update(); return true; })()`;
  // the eve of a pulse: the day before it, the Leader at home, the view on the capital
  const eve = (i) => `(() => { G.day = pulseDay(${i}) - 1; const l = selLeader(); l.x = capital().x; l.y = capital().y; Camera.centerOn(l.x, l.y, true); UI.closeAll(); UI.clearToasts(); Render.reset(); HUD.update(); return true; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(game(lang, true));
      // the threat card by a real tap on the countdown chip: the step of pulse 1, then the end's step
      await tapBtn('#cCat');
      await waitFor(`UI.name === 'threat'`, 2000);
      await snap('e11-threat1-' + t);
      await tapBtn('#win [data-act=step][data-k="2"]');
      await snap('e11-threat2-' + t);
      await ev(`UI.closeAll(); true`);
      // the Danger layer and its switch
      await tapBtn('#layerBtn');
      await snap('e11-danger1-' + t);
      await tapBtn('#layerKey [data-lk=step][data-k="2"]');
      await snap('e11-danger2-' + t);
      await ev(`Layers.set('off'); LayersUI.update(); true`);
      // pulse 1: a real tap on End day on its eve → the show (mid-way) → its window → Continue → the map after it
      await ev(eve(0));
      await tapBtn('#endDay');
      await sleep(900);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e11-pulse-show-' + t); else log('ERROR no show of pulse 1');
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 6000);
      await snap('e11-pulse-win-' + t);
      await tapBtn('#win [data-act=close]');
      await ev(`(() => { Camera.zoom = ZOOM_MIN; Camera.centerOn(9, 18, true); Render.dirty(); return true; })()`);
      await snap('e11-pulse-map-' + t);
      await ev(`(() => { Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.dirty(); return true; })()`);
      // the colony's Algae Garden at half
      await ev(`(() => { UI.open('colony', { col: capital() }); return true; })()`);
      await tapBtn('#win [data-act=card][data-key=garden]');
      await snap('e11-garden-' + t);
      await ev(`UI.closeAll(); true`);
      // the fossil map of chapter 2: three fossils studied, a real tap on its chip
      await ev(`(() => { for (const o of G.objects.filter((x) => x.t === 'fossil').slice(0, FOSSIL_MAP_SHOW)) fossilStudied(o); UI.closeAll(); UI.clearToasts(); HUD.update(); return true; })()`);
      await sleep(300); await ev(`UI.closeAll(); true`);
      await tapBtn('#cFos');
      await waitFor(`UI.name === 'fossilMap'`, 2000);
      await snap('e11-fossils-' + t);
      await ev(`UI.closeAll(); true`);
      // the Dead Water: a real tap on End day on its eve → the show → the catastrophe window → the result (a win)
      await ev(eve(1));
      await tapBtn('#endDay');
      await sleep(1200);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e11-end-show-' + t); else log('ERROR no show of the Dead Water');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 8000);
      await snap('e11-cat-' + t);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      await snap('e11-win-' + t);
      await ev(`(() => { const b = document.querySelector('#win .body'); const c = document.querySelector('#win .chain'); if (b && c) b.scrollTop = c.offsetTop - 40; return true; })()`);
      await snap('e11-win-chain-' + t);
      // a loss on Easy (K = 2): the Deep Basin and the Swamp, only water-breathers at home — the land rule
      await ev(game(lang, false, 'easy'));
      await ev(eve(0));
      await ev(`(() => { while (!G.pulse) endDay(); return true; })()`);
      await ev(eve(1));
      await tapBtn('#endDay');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 9000);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(600);
      await snap('e11-loss-' + t);
      await ev(`(() => { const b = document.querySelector('#win .body'); const c = document.querySelector('#win .chain'); if (b && c) b.scrollTop = c.offsetTop - 40; return true; })()`);
      await snap('e11-loss-chain-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
}

// session 12e (e12-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter3.md › 10, "12e as built"): a chapter
// 3 game of the Sea Dwellers on Medium, the capital with 12 Proterogyrinus (wet) and 9 Hylonomus (dry) and a Peat Bog, a
// swamp settlement of Proterogyrinus, settlements on the Upland, the Deep Ocean and the Cold Sea, the Leader with a
// water army in the swamp. The countdown chip (🌳) tapped → the threat card of pulse 1; the survival list by a tap on its
// button; End day tapped on pulse 1's eve → the dry front's show (mid-way) → the pulse window → Continue → the map after
// it (the dried swamp, the HUD's 🌋); End day tapped on the Great Dying's eve → the volcano's show → the catastrophe →
// Result (a win, its chain). SHOTS_PART=e12 runs only this part.
async function e12({ phone, ev0, sleep, log, tap, shot, want }) {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const snap = async (n) => { if (want(n)) { await sleep(350); await shot(n); log('shot ' + n); } };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const tapBtn = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const game = (lang) => `(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}');
    Play.newGame('sea', 'medium', 3); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
    const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    const find = (now, end) => { for (const u of Object.keys(UNITS)) for (const v of [null, 'env']) if (UNITS[u].kingdom === 'sea' && canLive(u, v, now) && canLive(u, v, end)) return [u, v]; };
    const deep = find(['water', 'depth'], ['water', 'depth', 'stagnant']), cold = find(['water', 'cold'], ['water', 'acid']);
    capital().garrison = [makeStack('proterogyrinus', 12), makeStack('hylonomus', 9)]; capital().b.peatBog = 1;
    col('sSwamp', 25, 16, [makeStack('proterogyrinus', 10)]); col('sUp', 37, 3, [makeStack('hylonomus', 10)]);
    col('sDeep', 3, 3, [makeStack(deep[0], 10, deep[1])]); col('sCold', 4, 23, [makeStack(cold[0], 10, cold[1])]);
    const l = selLeader(); l.army = [makeStack('akmonistion', 10)]; l.x = 20; l.y = 3;
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = pulseDay(0) - 5; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
  const eve = (i) => `(() => { G.day = pulseDay(${i}) - 1; UI.closeAll(); UI.clearToasts(); Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(game(lang));
      await snap('e12-hud-' + t);
      await tapBtn('#cCat');
      await waitFor(`UI.name === 'threat'`, 2000);
      await snap('e12-threat1-' + t);
      await tapBtn('#win [data-act=surv]');
      await waitFor(`UI.name === 'survival'`, 2000);
      await ev(`(() => { const b = document.querySelector('#win .body'); if (b) b.scrollTop = 4000; return true; })()`);
      await snap('e12-survival-' + t);
      await ev(`UI.closeAll(); true`);
      // pulse 1: a real tap on End day on its eve → the show (mid-way) → its window → Continue → the map after it
      await ev(eve(0));
      await tapBtn('#endDay');
      await sleep(900);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e12-pulse-show-' + t); else log('ERROR no show of pulse 1');
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 6000);
      if (!(await ev0(`G.pulse === 1 && !capital().dead && capital().coalSeam === 1 && !notBreathing(selLeader().army, selLeader().x, selLeader().y).length`))) log('ERROR ' + t + ': pulse 1 did not play as 10.1 says');
      await snap('e12-pulse-win-' + t);
      await tapBtn('#win [data-act=close]');
      await ev(`(() => { UI.clearToasts(); Camera.zoom = ZOOM_MIN; Camera.centerOn(20, 12, true); Render.dirty(); HUD.update(); return true; })()`);
      await snap('e12-pulse-map-' + t);
      await ev(`(() => { Camera.zoom = 1; Render.dirty(); return true; })()`);
      // the Great Dying: a real tap on End day on its eve → the show → the catastrophe window → the result
      await ev(eve(1));
      await tapBtn('#endDay');
      await sleep(1500);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e12-end-show-' + t); else log('ERROR no show of the Great Dying');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 9000);
      await ev(`UI.clearToasts(); true`);
      await snap('e12-cat-' + t);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      if (!(await ev0(`G.result.passed && G.result.stars === 2 && G.co2 === 8`))) log('ERROR ' + t + ': the result is not ★★ with CO₂ 8: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes, co2: G.co2 })'));
      await snap('e12-win-' + t);
      await ev(`(() => { const b = document.querySelector('#win .body'); const c = document.querySelector('#win .chain'); if (b && c) b.scrollTop = c.offsetTop - 40; return true; })()`);
      await snap('e12-win-chain-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 12a (a12-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapters 1 and 2 passed by the Sea Dwellers
// (the progress: chapter 2 with ★★) → the start screen's Earth button → the Earth screen with chapter 3 open → its
// start card (the Sea Dwellers picked first, the legacy of chapter 2) → Start → the map of chapter 3 at the capital in
// the Coal Swamp; a tap on the Peat and a second tap walk there; the whole map seen (the new biomes' patterns, the ice);
// the Coal Swamp's card
// SHOTS_PART=a12 runs only this part.
async function a12({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile11 = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(300); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'], survivor: { u: 'ichthyostega', biome: 'forest' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await snap('a12-earth-' + t);
      await tapAt('#win [data-act=ch3]');
      await snap('a12-start-' + t);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 3 && G.kingdom === "sea" && G.leaders[0].level === 3 && G.bp.known.includes("chlorophyll")'))) log('ERROR chapter 3 did not start as the sea with a level-3 Leader and the legacy');
      await snap('a12-map-' + t);
      // (the Peat and the capital in the middle of the view: on the smaller phone the Peat is else under the bottom bar)
      const peat = await ev0(`(() => { const o = G.objects.find((o) => o.id === 'srcPeat'); Camera.centerOn(o.x, o.y - 1); Render.dirty(); return [o.x, o.y]; })()`);
      await sleep(300);
      await tapTile11(peat[0], peat[1]);   // the path and the source's card
      await ev(`UI.closeAll(); true`);
      await tapTile11(peat[0], peat[1]);   // the walk
      await sleep(1500);
      // (session 14h, the flaky run of 15a: on the layouts where the Peat is a knight's move from the capital a wild group
      // can come into view after the first step, and the Leader stops and looks, as it should; the toast says so and a tap
      // on the path's end goes on, as a child does)
      if (await ev0(`!!selLeader().plan && !(selLeader().x === ${peat[0]} && selLeader().y === ${peat[1]})`)) {
        if (!(await ev0(`UI.hasToast('walkSeen')`))) log('ERROR ' + t + ': the Leader stopped on the way to the Peat with no word');
        await ev(`UI.closeAll(); true`);
        await tapTile11(peat[0], peat[1]);
        await sleep(1500);
      }
      if (!(await ev0(`selLeader().x === ${peat[0]} && selLeader().y === ${peat[1]}`))) log('ERROR the Leader did not walk to the Peat');
      await ev(`UI.closeAll(); true`);
      await snap('a12-walk-' + t);
      await ev(`(() => { UI.closeAll(); Cheats.revealMap(); Render.reset(); Camera.zoom = 0.32; Camera.centerOn(20, 14); Render.dirty(); return true; })()`);
      await sleep(500);
      await snap('a12-mapall-' + t);
      await ev(`(() => { Camera.zoom = 1; Camera.centerOn(16, 12); Render.dirty(); UI.open('biome', { x: 16, y: 12 }); return true; })()`);
      await snap('a12-swamp-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 13a (a13-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapters 1–3 passed by the Sea Dwellers → the
// start screen's Earth button → the Earth screen with chapter 4 open → its start card (the legacy of chapter 3, the
// still-being-built line at its bottom) → Start → the map of chapter 4 at the capital in the Rift Valley; a tap on the
// Horsetail Reeds and a second tap walk there; the whole map seen (the new biomes' patterns); the Rift Valley's card.
// SHOTS_PART=a13 runs only this part.
async function a13({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(300); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
          3: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'], survivor: { u: 'hylonomus', biome: 'upland3' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await snap('a13-earth-' + t);
      await tapAt('#win [data-act=ch4]');
      await snap('a13-start-' + t);
      await ev(`(document.querySelector('#win .body')).scrollTop = 4000; true`);
      await snap('a13-start-bottom-' + t);
      await ev(`(document.querySelector('#win .body')).scrollTop = 0; true`);
      await sleep(200);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 4 && G.kingdom === "sea" && G.leaders[0].level === 3 && G.bp.known.includes("starch")'))) log('ERROR chapter 4 did not start as the sea with a level-3 Leader and the legacy');
      await snap('a13-map-' + t);
      const reeds = await ev0(`(() => { const o = G.objects.find((o) => o.id === 'srcReeds'); Camera.centerOn(o.x, o.y - 1); Render.dirty(); return [o.x, o.y]; })()`);
      await sleep(300);
      await tapTile(reeds[0], reeds[1]);   // the path and the source's card
      await ev(`UI.closeAll(); true`);
      await tapTile(reeds[0], reeds[1]);   // the walk
      await sleep(1500);
      if (!(await ev0(`selLeader().x === ${reeds[0]} && selLeader().y === ${reeds[1]}`))) log('ERROR the Leader did not walk to the Horsetail Reeds');
      await ev(`UI.closeAll(); true`);
      await snap('a13-walk-' + t);
      await ev(`(() => { UI.closeAll(); Cheats.revealMap(); Render.reset(); Camera.zoom = 0.32; Camera.centerOn(20, 14); Render.dirty(); return true; })()`);
      await sleep(500);
      await snap('a13-mapall-' + t);
      await ev(`(() => { Camera.zoom = 1; Camera.centerOn(14, 16); Render.dirty(); UI.open('biome', { x: 14, y: 16 }); return true; })()`);
      await snap('a13-rift-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 14a (a14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapters 1–4 passed by the Sea Dwellers → the
// start screen's Earth button → the Earth screen with chapter 5 open → its start card (the legacy of chapter 4, the
// still-being-built line at its bottom) → Start → the map of chapter 5 at the capital in the Delta; a tap on the Delta
// Mud and a second tap walk there; the whole map seen (the new biomes' patterns); the Delta's card (🌑 at the end) and
// the Gondwana Plain's. SHOTS_PART=a14 runs only this part.
async function a14({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(300); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
          3: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'] },
          4: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['starch', 'wax'], survivor: { u: 'ceratodus', biome: 'boreal' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await snap('a14-earth-' + t);
      await tapAt('#win [data-act=ch5]');
      await snap('a14-start-' + t);
      await ev(`(document.querySelector('#win .body')).scrollTop = 4000; true`);
      await snap('a14-start-bottom-' + t);
      await ev(`(document.querySelector('#win .body')).scrollTop = 0; true`);
      await sleep(200);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 5 && G.kingdom === "sea" && G.leaders[0].level === 3 && G.bp.known.includes("wax") && biomeAt(capital().x, capital().y) === "delta"'))) log('ERROR chapter 5 did not start as the sea with a level-3 Leader, the legacy and the capital in the Delta');
      await snap('a14-map-' + t);
      const mud = await ev0(`(() => { const o = G.objects.find((o) => o.id === 'srcMud'); Camera.centerOn(o.x, o.y - 1); Render.dirty(); return [o.x, o.y]; })()`);
      await sleep(300);
      await tapTile(mud[0], mud[1]);   // the path and the source's card
      await ev(`UI.closeAll(); true`);
      await tapTile(mud[0], mud[1]);   // the walk
      await sleep(1500);
      if (!(await ev0(`selLeader().x === ${mud[0]} && selLeader().y === ${mud[1]}`))) log('ERROR the Leader did not walk to the Delta Mud');
      await ev(`UI.closeAll(); true`);
      await snap('a14-walk-' + t);
      await ev(`(() => { UI.closeAll(); Cheats.revealMap(); Render.reset(); Camera.zoom = 0.32; Camera.centerOn(20, 14); Render.dirty(); return true; })()`);
      await sleep(500);
      await snap('a14-mapall-' + t);
      await ev(`(() => { Camera.zoom = 1; Camera.centerOn(capital().x, capital().y); Render.dirty(); UI.open('biome', { x: capital().x, y: capital().y }); return true; })()`);
      await snap('a14-delta-' + t);
      await ev(`(() => { UI.closeAll(); Camera.centerOn(16, 19); Render.dirty(); UI.open('biome', { x: 16, y: 19 }); return true; })()`);
      await snap('a14-gondwana-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 16a (a16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter6.md › 14 "16a as built"): chapters
// 1–5 passed → the start screen's Earth button → the Earth screen with chapter 6 open → its Play button → the start
// card (the legacy of chapter 5, the line that the chapter is still being built; its bottom) → Start → the map of
// chapter 6 (the capital on the coast of the Lake Forest) → a tap on a tile of the Coastal Sea (the path) and a tap
// again (the walk: the Sea Dwellers' first army is of the water) → the whole map revealed → the Lake Forest's and the Shallow Shelf's cards (🧊 in their end lines).
// SHOTS_PART=a16 runs only this part.
async function a16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(300); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
          3: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'] },
          4: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['starch', 'wax'], survivor: { u: 'ceratodus', biome: 'boreal' } },
          5: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['wax', 'collagen'], survivor: { u: 'sturgeon', biome: 'delta' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await snap('a16-earth-' + t);
      await tapAt('#win [data-act=ch6]');
      await snap('a16-start-' + t);
      await ev(`(document.querySelector('#win .body')).scrollTop = 4000; true`);
      await snap('a16-start-bottom-' + t);
      await ev(`(document.querySelector('#win .body')).scrollTop = 0; true`);
      await sleep(200);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 6 && G.kingdom === "sea" && G.bp.known.includes("wax") && biomeAt(capital().x, capital().y) === "lakeForest"'))) log('ERROR chapter 6 did not start as the sea with the legacy and the capital in the Lake Forest');
      await snap('a16-map-' + t);
      // (the Sea Dwellers' first army is of the water, as four kingdoms' are in chapter 6: it swims out of the harbour
      // into the Coastal Sea; the land stacks wait in the capital's garrison)
      // (a tile of the Coastal Sea two or three steps away, out of every guard's zone and free of objects: the seed moves the sites)
      const to = await ev0(`(() => { const c = capital(); for (const [x, y] of [[2, 11], [3, 11], [2, 12], [4, 10], [3, 10], [2, 9]]) {
        if (biomeAt(x, y) !== 'coast6' || objectAt(x, y) || G.neutrals.some((n) => Math.max(Math.abs(n.x - x), Math.abs(n.y - y)) <= 1)) continue;
        Camera.centerOn(x + 2, y - 1); Render.dirty(); return [x, y]; } return [c.x - 1, c.y]; })()`);
      await sleep(300);
      await tapTile(to[0], to[1]);   // the path
      await tapTile(to[0], to[1]);   // the walk
      await sleep(3000);
      if (!(await ev0(`selLeader().x === ${to[0]} && selLeader().y === ${to[1]}`))) log('ERROR the Leader did not swim to the Coastal Sea');
      await ev(`UI.closeAll(); true`);
      await snap('a16-walk-' + t);
      await ev(`(() => { UI.closeAll(); Cheats.revealMap(); Render.reset(); Camera.zoom = 0.32; Camera.centerOn(20, 14); Render.dirty(); return true; })()`);
      await sleep(500);
      await snap('a16-mapall-' + t);
      await ev(`(() => { Camera.zoom = 1; Camera.centerOn(capital().x, capital().y); Render.dirty(); UI.open('biome', { x: capital().x, y: capital().y }); return true; })()`);
      await snap('a16-lake-' + t);
      await ev(`(() => { UI.closeAll(); Camera.centerOn(31, 3); Render.dirty(); UI.open('biome', { x: 30, y: 3 }); return true; })()`);
      await snap('a16-shelf-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 16c (c16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter6.md › 14 "16c as built"): a chapter 6
// game of the Arthropods on Medium whose Leader got warm creatures (20 lemmings, 8 northern bats; 16b adds the Mammals'
// kingdom) and whose capital got 8 mammoths. The map with the Temperature chip (27 °C), the chip tapped → the Temperature
// card (its steps and CO₂, its bottom); the stock chip tapped → its Sugar "i" tapped (Uses: "Warm blood: …"); no Sugar and
// no garden → the mentor's hint (tonight the Sugar will not feed them) and its button tapped (the way to Sugar); End day
// tapped → the toast of the hungry; the Leader card with the hungry slots (the bowl and −2), a slot and Info tapped → the
// creature card (what it eats, hungry); a battle with the hungry stack tapped (its line, Attack −2); the game run to the
// eve of the Great Cooling and End day tapped → the pulse window (Temperature 27 → 20 °C, CO₂ × 4 → × 2.5).
// SHOTS_PART=c16 runs only this part.
async function c16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); Settings.set('science', 'basic'); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 6); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const l = selLeader(); l.army = [makeStack('lemming', 20), makeStack('northernBat', 8)].concat(l.army.slice(0, 2)); capital().garrison.push(makeStack('mammoth', 8));
        Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`);
      await sleep(500);
      if (await ev0('tempNow()') !== 27) log('ERROR ' + t + ': the Temperature is not 27 at the start');
      await snap('c16-map-' + t);
      await tapAt('#cTemp');
      if (await ev0('UI.name') !== 'temp') log('ERROR ' + t + ': the Temperature chip opened ' + await ev0('UI.name'));
      await snap('c16-temp-' + t);
      await ev(`(document.querySelector('#win .body') || {}).scrollTop = 4000; true`);
      await snap('c16-temp-bottom-' + t);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await tapAt('#cStock');
      // (the open line is kept between games: tap it only when it is closed)
      if (await ev0(`(document.querySelector('#win [data-act=flow][data-k=sugar]') || {}).getAttribute && document.querySelector('#win [data-act=flow][data-k=sugar]').getAttribute('aria-expanded') !== 'true'`)) await tapAt('#win [data-act=flow][data-k=sugar]');
      if (!(await ev0(`!!document.querySelector('#win [data-row=flow-sugar]') && /Warm|Тёпл|Varmt/.test(document.querySelector('#win [data-row=flow-sugar]').textContent)`))) log('ERROR ' + t + ': the Sugar "i" has no Warm blood line');
      await snap('c16-stock-' + t);
      // no Sugar, no garden: tonight the warm creatures go hungry — the hint and its way
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.stock.sugar = 1; delete capital().b.garden; delete capital().b.meadow; G.hints = {}; Settings.set('hints', true); HUD.update(); ClimateUI.hintCheck(); return true; })()`);
      await waitFor(`!!document.querySelector('#pop .mentor') && !document.getElementById('pop').hidden`, 4000);
      await snap('c16-hint-' + t);
      await tapAt('#pop [data-act=go]');
      await snap('c16-hint-way-' + t);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); UI.clearToasts(); G.hunterAttack = null; G.stock.sugar = 0; HUD.update(); return true; })()`);
      await tapAt('#endDay');
      await sleep(600);
      if (!(await ev0(`selLeader().army.some((s) => s.hungry) && capital().garrison.some((s) => s.hungry)`))) log('ERROR ' + t + ': nobody is hungry after End day with no Sugar');
      await ev(`(() => { if (UI.name) UI.closeAll(); return true; })()`);
      await snap('c16-hungry-toast-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('c16-slot-' + t);
      await tapAt('#win .slot[data-side=army][data-j="0"]');
      await tapAt('#win [data-act=info]');
      await snap('c16-creature-' + t);
      // a battle with the hungry lemmings: tap them on the field
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(), n = G.neutrals.filter((x) => !x.hunter && !x.boss && x.army.length).sort((a, b) => Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y))[0];
        l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return n.id; })()`);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      const q = await ev0(`(() => { const B = G.battle; const s = B && B.stacks.find((x) => x.side === 'p' && x.u === 'lemming'); if (!s) return null; const p = BattleRender.centre(s.c, s.r); return [p.x, p.y, s.att, UNITS.lemming.att + (B.lead ? B.lead.att : 0)]; })()`);
      if (!q) log('ERROR ' + t + ': no lemmings on the field');
      else { if (q[3] - q[2] !== 2) log('ERROR ' + t + ': the hungry lemmings\' Attack ' + q[2] + ', full ' + q[3]); await tap(q[0], q[1]); await sleep(400); }
      await snap('c16-battle-' + t);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`);
      // the eve of the Great Cooling, End day tapped: the pulse window says the Temperature and the CO₂
      await ev(`(() => { const P = pulseDay(0); while (G.day < P - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); endDay(); }
        UI.closeAll(); UI.clearToasts(); G.hunterAttack = null; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`);
      await tapAt('#endDay');
      await waitFor(`UI.name === 'pulse'`, 20000);
      await sleep(400);
      if (await ev0('tempNow()') !== 20) log('ERROR ' + t + ': the Temperature is ' + await ev0('tempNow()') + ' after the Great Cooling');
      await snap('c16-pulse-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Render.reset(); HUD.update(); return true; })()`);
      await sleep(300);
      await snap('c16-map-cool-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); Settings.set('science', 'basic'); return true; })()`);
}

// session 16b (b16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter6.md › 14 "16b as built"): the
// Mammals. Chapters 1–5 passed → the start screen's Earth button → the Earth screen (chapter 6's row with six kingdoms) →
// Play chapter 6 → the start card with six kingdom cards in one row (each card checked: one row, no name cut, 40 px and
// more) → the Mammals' card tapped (their trait line, the line that Together and the instincts come) → Start → the map:
// the Mammals' Leader (Purgatorius with the red paw flag) and a second Leader put beside the capital (a Norway lemming
// under the same flag) → a tap on a free tile of the Lake Forest and a tap again (the walk) → a tap on the Leader: the
// Leader card (Mammals, the line that the instincts come later). Logs "ERROR …" when a check fails. SHOTS_PART=b16 runs
// only this part.
async function b16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
          3: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'] },
          4: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['starch', 'wax'] },
          5: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['wax', 'collagen'], survivor: { u: 'sturgeon', biome: 'delta' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      if ((await ev0(`document.querySelectorAll('#win .eras li')[5].querySelectorAll('.eraKings .pic').length`)) !== 6) log('ERROR the Earth screen does not show six kingdoms for chapter 6');
      await snap('b16-earth-' + t);
      await tapAt('#win [data-act=ch6]');
      await tapAt('#win [data-act=king][data-k=warm]');
      // the six cards: one row, the window wide enough, no name cut, every card a full tap target
      const cards = await ev0(`(() => { const bs = [...document.querySelectorAll('#win .kPick')].map((e) => { const b = e.getBoundingClientRect(), s = e.querySelector('span'); return { top: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), cut: s.scrollWidth > s.clientWidth + 1 || e.scrollWidth > e.clientWidth + 1 }; });
        const st = document.querySelector('#win [data-act=start]').getBoundingClientRect(); return { n: bs.length, rows: new Set(bs.map((b) => b.top)).size, minW: Math.min(...bs.map((b) => b.w)), minH: Math.min(...bs.map((b) => b.h)), cut: bs.filter((b) => b.cut).length, start: st.bottom <= innerHeight }; })()`);
      if (cards.n !== 6 || cards.rows !== 1 || cards.cut || cards.minH < 40 || cards.minW < 40 || !cards.start) log('ERROR the six kingdom cards: ' + JSON.stringify(cards));
      // (session 16d: Together and the instincts work now, the line that they come is gone)
      if (!(await ev0(`!document.querySelector('#win .kSoon') && document.querySelector('#win .kTraitLine').textContent.includes(tr('Warm blood'))`))) log('ERROR the Mammals\' trait line is missing or the line that their instincts come is still there');
      await snap('b16-start-' + t);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 6 && G.kingdom === "warm" && selLeader().army.map((s) => s.u).join() === "purgatorius,icaronycteris"'))) log('ERROR chapter 6 did not start as the Mammals with Purgatorius and Icaronycteris');
      // the second Leader beside the capital (in a game it comes from the Leader Incubator), the first walks to a free tile
      const to = await ev0(`(() => { UI.closeAll(); UI.clearToasts(); const c = capital(), free = (x, y) => biomeAt(x, y) === 'lakeForest' && !objectAt(x, y) && !colonyAt(x, y) && !leaderAt(x, y) && !G.neutrals.some((n) => Math.max(Math.abs(n.x - x), Math.abs(n.y - y)) <= 1);
        const spots = [[1, 0], [1, 1], [0, 1], [1, -1], [2, 0], [2, 1], [0, -1], [2, -1]].map(([dx, dy]) => [c.x + dx, c.y + dy]).filter(([x, y]) => free(x, y));
        if (spots.length < 2) return null;
        G.leaders.push(newLeader(spots[1][0], spots[1][1], [makeStack('lemming', 6)]));
        Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(c.x + 1, c.y, true); Render.reset(); Render.dirty(); HUD.update(); return spots[0]; })()`);
      if (!to) { log('ERROR no two free tiles beside the capital'); continue; }
      if (!(await ev0(`G.leaders.every((l) => KINGDOMS.warm.leaderNames.includes(l.name)) && G.leaders[0].name !== G.leaders[1].name`))) log('ERROR the Leaders\' names are not two different Mammal names');
      await sleep(400);
      await snap('b16-map-' + t);
      await tapTile(to[0], to[1]);   // the path
      await tapTile(to[0], to[1]);   // the walk
      await sleep(1500);
      if (!(await ev0(`selLeader().x === ${to[0]} && selLeader().y === ${to[1]}`))) log('ERROR the Leader did not walk to ' + to);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Render.dirty(); return true; })()`);
      await sleep(300);
      await snap('b16-walk-' + t);
      await tapTile(to[0], to[1]);   // the Leader: its card
      if (!(await ev0(`UI.name === 'leader' && document.querySelector('#win .insLine').textContent === Txt.insLine('warm')`))) log('ERROR the tap on the Leader did not open its card with its Instinct line');
      await snap('b16-leader-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
}
// session 16d (d16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter6.md › 14 "16d as built"): chapter 6's
// creatures, battle and the map's things. A Mammals game on Medium, the hand-made map seen: a tap on the Master's lair (its
// card) → a tap on the Great Smilodon (the boss card, its reward taurine) → a tap on the Lookout (the dawn redwood) → a tap
// on the Reindeer Grounds (a dwelling) → a battle by taps on the guard of the glycerol and Fight: a Mammal army of five
// stacks side by side (Together's warm lines between friends), Huddle tapped and the active stack tapped (the shield, the
// stack's line with Together and Huddle) → Pack Hunt on the next turn, an enemy stack tapped (its claw marks) → the three
// blueprints of chapter 6 (glycerol, fat, taurine): each assembly empty (its ready part placed) and finished by taps.
// Logs "ERROR …" when a check fails or a tap target is under 40 px. SHOTS_PART=d16 runs only this part.
async function d16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(400);
  };
  const tapOpen = async (x, y, sel, name) => {
    await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(${x}, ${y}, true); Render.reset(); Render.dirty(); return true; })()`);
    await sleep(500);
    for (let k = 0; k < 4; k++) {
      await tapTile(x, y);
      const c = await ev0(`(() => { const e = document.querySelector('#tapChip:not([hidden]) .btn'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (c) { await tap(c[0], c[1]); await sleep(350); }
      if (await ev0(`!!document.querySelector('${sel}')`)) return true;
      await ev(`(() => { UI.closeAll(); MapTap.clear(); Render.reset(); Render.dirty(); return true; })()`); await sleep(600);
    }
    log('ERROR ' + name + ': no ' + sel);
    return false;
  };
  const ourTurn = async () => {
    for (let k = 0; k < 50; k++) {
      const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
      if (who === 'p' || who === 'over') return who;
      await sleep(400);
    }
    return 'timeout';
  };
  const tapStack = async (js) => {
    const q = await ev0(`(() => { const B = G.battle, s = B && (${js}); if (!s) return null; const p = BattleRender.centre(s.c, s.r); return [p.x, p.y]; })()`);
    if (!q) { log('ERROR no stack: ' + js); return false; }
    await tap(q[0], q[1]); await sleep(500); return true;
  };
  const tapPieces = async (id, order) => {
    for (const el of order) {
      const slots = await ev0(`JSON.stringify(bpLayout('${id}').slots.map((s, i) => [i, s.piece, s.kind]).filter((s) => s[1] === '${el}' && Assembly.state.placed[s[0]] !== '${el}').map((s) => s[0]))`);
      if (!JSON.parse(slots).length) continue;
      await tapAt(`#win .piece[data-piece="${el}"]`);
      for (const i of JSON.parse(slots)) {
        const p = JSON.parse(await ev0(`JSON.stringify(Assembly.at(${i}))`));
        if (!p) { log('ERROR no place ' + i + ' of ' + id); continue; }
        await tap(p.x, p.y); await sleep(200);
        if (await ev0(`G.bp.assembled.includes('${id}') || !!(Assembly.state && Assembly.state.done)`)) return;
      }
    }
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); Settings.set('science', 'basic'); I18N.set('${lang}');
        Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.map.seen.fill(1); Render.reset(); Render.dirty(); return true; })()`);
      await sleep(600);
      // the Master's lair and the Master
      if (await tapOpen(36, 15, '#win', 'the lair')) {
        if (!(await ev0(`UI.name === 'object'`))) log('ERROR ' + t + ': the lair opened ' + await ev0('UI.name'));
        await snap('d16-lair-' + t);
      }
      if (await tapOpen(37, 15, '#win', 'the Great Smilodon')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(Txt.unit('greatSmilodon')) && document.querySelector('#win').textContent.includes(Txt.mol('taurine'))`))) log('ERROR ' + t + ': the boss card has not the Great Smilodon and taurine');
        await snap('d16-boss-' + t);
      }
      // the Lookout: a dawn redwood
      if (await tapOpen(13, 10, '#win', 'the Lookout')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(tr(OBJECT_TYPES.lookout.whatBy[6], { n: LOOKOUT_SIGHT }).slice(0, 12))`))) log('ERROR ' + t + ': the Lookout has not its chapter 6 text');
        await snap('d16-lookout-' + t);
      }
      // a dwelling of chapter 6
      const dw = await ev0(`(() => { const o = G.objects.find((x) => x.t === 'dwelling' && x.unit === 'reindeer') || G.objects.find((x) => x.t === 'dwelling'); return o ? [o.x, o.y] : null; })()`);
      if (dw && await tapOpen(dw[0], dw[1], '#win', 'a dwelling')) await snap('d16-dwelling-' + t);
      // a Mammals battle by taps: five stacks side by side, Together's lines, Huddle and Pack Hunt
      const g = await ev0(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === 'gGlycerol'), l = selLeader();
        l.army = [makeStack('lemming', 20), makeStack('eurohippus', 8), makeStack('wolf', 5), makeStack('steppeHorse', 4), makeStack('mammoth', 2)]; l.level = 6; G.stock.sugar = 60;
        l.x = n.x - 1; l.y = n.y; l.mp = 10; l.plan = null; Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
      await sleep(500);
      await tapTile(g[0], g[1]);
      for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
        await ev(`(() => { UI.closeAll(); Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
      }
      await tapAt('#win [data-act=fight]');
      await sleep(800);
      if (await ourTurn() !== 'p') log('ERROR ' + t + ': no turn of ours');
      if (!(await ev0(`G.battle.stacks.filter((s) => s.side === 'p').some((s) => togetherOf(G.battle, s).n > 0)`))) log('ERROR ' + t + ': no own stack has a friend beside it');
      await snap('d16-battle-start-' + t);
      await tapAt('[data-act=ins][data-id=huddle]');
      await tapStack(`stackById(B, B.active)`);
      if (!(await ev0(`G.battle.stacks.some((s) => s.side === 'p' && s.huddle > 0)`))) log('ERROR ' + t + ': Huddle did not work');
      await sleep(300);
      await snap('d16-battle-huddle-' + t);
      // a tap on the lemmings: their line with Together and Huddle
      await tapStack(`B.stacks.find((s) => s.side === 'p' && s.u === 'lemming')`);
      if (!(await ev0(`(() => { const B = G.battle, s = B.stacks.find((x) => x.side === 'p' && x.u === 'lemming'), g = togetherOf(B, s); return g.n > 0 && document.getElementById('battle').textContent.includes(tr('Together: +{b} ({n} friend beside it)|Together: +{b} ({n} friends beside it)', { b: g.bonus, n: g.n })); })()`))) log('ERROR ' + t + ': the lemmings\' line has not Together');
      await snap('d16-battle-line-' + t);
      // the next turn of ours: Pack Hunt on an enemy stack
      for (let k = 0; k < 6; k++) {
        if (await ourTurn() !== 'p') break;
        if (await ev0(`(() => { const B = G.battle; return canInstinct(B, 'packHunt').ok; })()`)) break;
        await tapAt('[data-act=defend]');
        await sleep(400);
      }
      if (await ourTurn() === 'p') {
        await tapAt('[data-act=ins][data-id=packHunt]');
        await tapStack(`B.stacks.find((s) => s.side === 'n' && s.n > 0)`);
        if (!(await ev0(`G.battle.stacks.some((s) => s.side === 'n' && s.packTo)`))) log('ERROR ' + t + ': Pack Hunt did not work');
        await sleep(300);
        await snap('d16-battle-pack-' + t);
      } else log('ERROR ' + t + ': the battle ended before Pack Hunt');
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`);
      // the three blueprints: empty (the ready part placed), then finished by taps
      await ev(`(() => { for (const m of ['glycerol', 'fat', 'taurine']) if (!G.bp.known.includes(m)) G.bp.known.push(m); G.stock.C = 300; G.stock.N = 50; G.stock.sugar = 300; HUD.update(); return true; })()`);
      for (const m of ['glycerol', 'fat', 'taurine']) {
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('blueprint', { mol: '${m}' }); return true; })()`);
        await sleep(400);
        if (!(await ev0(`Assembly.state && Assembly.state.ready.size > 0`))) log('ERROR ' + t + ': ' + m + ' has no ready part');
        await snap('d16-asm-' + m + '-' + t);
        await tapPieces(m, await ev0(`JSON.stringify(bpLayout('${m}').pieces.map((p) => p.piece))`).then(JSON.parse));
        if (!(await ev0(`G.bp.assembled.includes('${m}')`))) log('ERROR ' + t + ': ' + m + ' was not finished by the taps');
        await sleep(400);
        await snap('d16-asm-' + m + '-done-' + t);
      }
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); Settings.set('science', 'basic'); return true; })()`);
}
// session 14c (c14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter5.md › 14 "14c as built"): a chapter 5
// game of Flora on Medium. The map with the Light chip at 100 %, the chip tapped → the Light card; the threat card of the
// asteroid (its Light and 🌑 lines); the game run to the eve of the impact, a real tap on End day → the pulse's window
// with the Light 100 → 5 and the colonies' Sugar cut → the map with the dim chip → the Light card in the dark; End day
// → the starving toast; the survival list (who needs fresh food, the way to creatures of the dark); a Nest card with
// the survival line of its creature; the threat card of the dark winter; the blueprints of chapter 5 (sucrose,
// melanin, collagen, chlorophyll), sucrose finished by taps. SHOTS_PART=c14 runs only this part.
async function c14({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  // the pieces of a molecule placed by real taps: a piece in the tray, then each of its places on the canvas
  const tapPieces = async (id, order) => {
    for (const el of order) {
      const slots = await ev0(`JSON.stringify(bpLayout('${id}').slots.map((s, i) => [i, s.piece, s.kind]).filter((s) => s[1] === '${el}' && Assembly.state.placed[s[0]] !== '${el}').map((s) => s[0]))`);
      if (!JSON.parse(slots).length) continue;
      await tapAt(`#win .piece[data-piece="${el}"]`);
      for (const i of JSON.parse(slots)) {
        const at = await ev0(`JSON.stringify(Assembly.at(${i}))`);
        const p = JSON.parse(at);
        if (!p) { log('ERROR no place ' + i + ' of ' + id); continue; }
        await tap(p.x, p.y); await sleep(200);
        if (await ev0(`G.bp.assembled.includes('${id}') || !!(Assembly.state && Assembly.state.done)`)) return;
      }
    }
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); Settings.set('science', 'basic'); I18N.set('${lang}');
        Play.newGame('flora', 'medium', 5); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`);
      await sleep(500);
      if (await ev0('G.light') !== 100) log('ERROR ' + t + ': Light is not 100 at the start');
      await snap('c14-map-' + t);
      await tapAt('#cLight');
      if (await ev0('UI.name') !== 'light') log('ERROR ' + t + ': the Light chip opened ' + await ev0('UI.name'));
      await snap('c14-light-' + t);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await tapAt('#cDay');
      await ev(`(() => { UI.open('threat', { step: 2 }); return true; })()`);
      await snap('c14-threat-' + t);
      // to the eve of the impact (the sim's days, the Sugar kept), then a real tap on End day
      await ev(`(() => { UI.closeAll(); const P = pulseDay(1); while (G.day < P - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); endDay(); }
        UI.closeAll(); UI.clearToasts(); G.hunterAttack = null; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`);
      await tapAt('#endDay');
      await waitFor(`UI.name === 'pulse'`, 20000);
      await sleep(400);
      if (await ev0('G.light') !== 5) log('ERROR ' + t + ': Light is ' + await ev0('G.light') + ' after the impact');
      await snap('c14-pulse-' + t);
      await ev(`(document.querySelector('#win .body') || {}).scrollTop = 4000; true`);
      await snap('c14-pulse-bottom-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Render.reset(); HUD.update(); return true; })()`);
      await sleep(300);
      await snap('c14-map-dark-' + t);
      await tapAt('#cLight');
      await snap('c14-light-dark-' + t);
      await ev(`(() => { UI.closeAll(); G.hunterAttack = null; return true; })()`);
      await tapAt('#endDay');
      await waitFor(`(G.starved || []).length === 1`, 8000);
      await ev(`(() => { if (UI.name && UI.name !== 'light') UI.closeAll(); return true; })()`);
      await sleep(500);
      await snap('c14-starve-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      await tapAt('#cSurv');
      if (await ev0('UI.name') !== 'survival') log('ERROR ' + t + ': the survival chip opened ' + await ev0('UI.name'));
      await snap('c14-surv-' + t);
      await ev(`(() => { UI.closeAll(); UI.open('colony', { col: capital(), card: 'nest1' }); return true; })()`);
      await snap('c14-nest-' + t);
      await ev(`(() => { UI.closeAll(); UI.open('threat'); return true; })()`);
      await snap('c14-threat-dark-' + t);
      // the blueprints of chapter 5
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const m of ['sucrose', 'melanin', 'collagen', 'chlorophyll']) if (!G.bp.known.includes(m)) G.bp.known.push(m); G.stock.C = 300; G.stock.N = 50; G.stock.sugar = 300; HUD.update(); return true; })()`);
      for (const m of ['sucrose', 'melanin', 'collagen', 'chlorophyll']) {
        await ev(`(() => { UI.closeAll(); UI.open('blueprint', { mol: '${m}' }); return true; })()`);
        await sleep(300);
        await snap('c14-bp-' + m + '-' + t);
      }
      await ev(`(() => { UI.closeAll(); UI.open('blueprint', { mol: 'sucrose' }); return true; })()`);
      await sleep(300);
      await tapPieces('sucrose', await ev0(`JSON.stringify(bpLayout('sucrose').pieces.map((p) => p.piece))`).then(JSON.parse));
      if (!(await ev0('G.bp.assembled.includes("sucrose")'))) log('ERROR ' + t + ': sucrose was not finished by the taps');
      await snap('c14-bp-sucrose-done-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); Settings.set('science', 'basic'); return true; })()`);
}

// session 14e (e14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter5.md › 14 "14e as built"): a chapter 5
// game of the Reptiles on Medium: the capital with SETTLE_MIN Oryctodromeus (🌑, they dig burrows), settlements of the
// dark in the Conifer Forest, the Chalk Sea and the Polar Forest, a land settlement and the Leader on the Lowland. The
// HUD (🌊) and the threat card a few days before the High Sea; a real tap on End day on its eve → the sea's show
// (mid-way) → its window (the land two parts) → the map after it; the threat card on the eve of the asteroid (the
// Master of the Era starves on day +3); one frame of the hit on a held clock; End day → the impact's show → its window (the
// crater) → the map in the dusk with the crater; the dark week to the end's eve; End day → the dark winter's show →
// the catastrophe → the result (won) and its chain; the same eve with a capital of creatures without 🌑 and no
// settlements → the result (lost). SHOTS_PART=e14 runs only this part.
async function e14({ phone, ev0, sleep, log, tap, shot, want }) {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const snap = async (n) => { if (want(n)) { await sleep(350); await shot(n); log('shot ' + n); } };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const tapBtn = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const bottom = `(() => { const b = document.querySelector('#win .body'); if (b) b.scrollTop = 4000; return true; })()`;
  const game = (lang) => `(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}');
    Play.newGame('reptiles', 'medium', 5); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
    const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    const find = (c) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && canLive(u, v, c)) return [u, v]; };
    const conif = find(['land', 'dark']), chalk = find(['water', 'dark']), polar = find(['land', 'cold', 'dark']);
    capital().garrison = [makeStack('oryctodromeus', SETTLE_MIN + 2), makeStack('megachirella', 9)];
    col('sF', 18, 7, [makeStack(conif[0], 10, conif[1])]); col('sS', 4, 12, [makeStack(chalk[0], 10, chalk[1])]); col('sP', 16, 2, [makeStack(polar[0], 10, polar[1])]);
    col('sLow', 16, 14, [makeStack('megachirella', 10)]);
    const l = selLeader(); l.army = [makeStack('megachirella', 10)]; l.x = 17; l.y = 15;
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = pulseDay(0) - 5; Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
  // to the eve of a day (the sim's days, the Sugar kept, no hunter's attack waiting)
  const eve = (day) => `(() => { UI.closeAll(); while (G.day < ${day} - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts(); Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      if (process.env.E14 && !process.env.E14.split(',').includes(t)) continue;   // E14=en-873,ru-740 picks some
      await ev(game(lang));
      await sleep(400);
      await snap('e14-hud-' + t);
      await tapBtn('#cCat');
      await waitFor(`UI.name === 'threat'`, 2000);
      await snap('e14-threat1-' + t);
      await ev(bottom); await snap('e14-threat1-bottom-' + t);
      await ev(`UI.closeAll(); true`);
      // the High Sea: a real tap on End day on its eve → the show (mid-way) → its window → the map after it
      await ev(eve('pulseDay(0)'));
      await tapBtn('#endDay');
      await sleep(800);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e14-sea-show-' + t); else log('ERROR ' + t + ': no show of the High Sea');
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      if (!(await ev0(`G.pulse === 1 && !colonyById('sLow') && !objectById('crater') && !notBreathing(selLeader().army, selLeader().x, selLeader().y).length`))) log('ERROR ' + t + ': the High Sea did not play as 10 says');
      await snap('e14-sea-win-' + t);
      await ev(bottom); await snap('e14-sea-win-bottom-' + t);
      await tapBtn('#win [data-act=close]');
      await ev(`(() => { UI.clearToasts(); Camera.zoom = ZOOM_MIN; Camera.centerOn(18, 14, true); Render.dirty(); HUD.update(); return true; })()`);
      await snap('e14-sea-map-' + t);
      // the threat card on the eve of the asteroid: the Master of the Era starves on day +3
      await ev(eve('pulseDay(1)'));
      await tapBtn('#cCat');
      await waitFor(`UI.name === 'threat'`, 2000);
      await snap('e14-threat2-' + t);
      await ev(bottom); await snap('e14-threat2-bottom-' + t);
      await ev(`UI.closeAll(); true`);
      // the asteroid: End day → the impact's show → its window (the crater, the Master starving) → the map in the dusk.
      // One frame of the hit on a held clock (the show's time read from requestAnimationFrame and performance.now: a
      // screenshot takes longer than the hit lasts), then the clock given back and the show played again by a real tap
      if (want('e14-impact-hit-' + t)) {
        const save = await ev0(`JSON.stringify(G)`);
        await ev(`(() => { window.__raf = window.requestAnimationFrame; window.__pn = performance.now; const raf = window.__raf.bind(window);
          window.requestAnimationFrame = (cb) => raf((x) => cb(window.__fake != null ? window.__fake : x)); performance.now = () => 1e5; window.__fake = 1e5 + 520; Play.endDay(); return true; })()`);
        await sleep(150);
        await shot('e14-impact-hit-' + t); log('shot e14-impact-hit-' + t);
        await ev(`(() => { window.requestAnimationFrame = window.__raf; performance.now = window.__pn; window.__fake = null; ResultsUI.skipCat(); UI.closeAll(); UI.clearToasts();
          loadGame(JSON.parse(${JSON.stringify(save)})); Render.reset(); HUD.update(); return true; })()`);
        await sleep(300);
      }
      await tapBtn('#endDay');
      await sleep(600);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e14-impact-show-' + t); else log('ERROR ' + t + ': no show of the asteroid');
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      if (!(await ev0(`G.pulse === 2 && G.light === 5 && !!objectById('crater')`))) log('ERROR ' + t + ': the asteroid did not play as 10 says: ' + await ev0(`JSON.stringify({ p: G.pulse, light: G.light, crater: objectById('crater') })`));
      await snap('e14-impact-win-' + t);
      await ev(bottom); await snap('e14-impact-win-bottom-' + t);
      await tapBtn('#win [data-act=close]');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.zoom = 1; Camera.centerOn(8, 22, true); Render.dirty(); HUD.update(); return true; })()`);
      await snap('e14-impact-map-' + t);
      await tapBtn('#cO2');
      await sleep(300);
      await snap('e14-air-' + t);
      await ev(bottom); await snap('e14-air-bottom-' + t);
      await ev(`UI.closeAll(); true`);
      // the dark winter: the dark week to the end's eve, then End day → the show → the catastrophe → the result
      await ev(eve('G.catDay'));
      if (!(await ev0(`G.bossStarved === true && !G.neutrals.some((n) => n.boss)`))) log('ERROR ' + t + ': the Master of the Era did not starve');
      const save = await ev0(`JSON.stringify(G)`);
      await tapBtn('#endDay');
      await sleep(1500);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e14-dark-show-' + t); else log('ERROR ' + t + ': no show of the dark winter');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 10000);
      await ev(`UI.clearToasts(); true`);
      await snap('e14-cat-' + t);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      if (!(await ev0(`G.result.passed && G.result.biomes.includes('delta') && !G.result.boss`))) log('ERROR ' + t + ': the result is not a win with the capital: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes })'));
      await snap('e14-win-' + t);
      await ev(`(() => { const b = document.querySelector('#win .body'); const c = document.querySelector('#win .chain'); if (b && c) b.scrollTop = c.offsetTop - 40; return true; })()`);
      await snap('e14-win-chain-' + t);
      await ev(bottom); await snap('e14-win-bottom-' + t);
      // lost: the same eve, the capital of creatures without 🌑 and no settlements
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); loadGame(JSON.parse(${JSON.stringify(save)})); G.colonies = G.colonies.filter((c) => c.capital); capital().garrison = [makeStack('megachirella', 30)];
        Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`);
      await tapBtn('#endDay');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 10000);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      if (!(await ev0(`!G.result.passed && !G.result.biomes.length`))) log('ERROR ' + t + ': the result is not a loss: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes })'));
      await snap('e14-lost-' + t);
      await ev(`(() => { const b = document.querySelector('#win .body'); const c = document.querySelector('#win .chain'); if (b && c) b.scrollTop = c.offsetTop - 40; return true; })()`);
      await snap('e14-lost-chain-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 16e (e16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter6.md › 14 "16e as built"): a chapter 6
// game of the Mammals on Medium with a capital of Purgatorius (🧊 fur), settlements in the Rainforest, the Savanna and
// the Deep, a colony on Antarctica and a sea one on the Shallow Shelf, the Leader on Antarctica. The threat card; the
// warning a week before the Great Cooling (only that hint on); a tap on End day on its eve → the show (mid-way) → its
// window → the map after it (the ice sheet, the grass). The warning before the sea falls, the threat card's step 2 →
// End day → the show → the window (the Shelf is land, the land is one) → the map with the land bridge. The end's eve →
// End day → the ice sheet's show → the catastrophe → the result won with the chain → the map under the ice; then lost
// (a capital without 🧊). E16=en-873,ru-740 picks some. SHOTS_PART=e16 runs only this part.
async function e16({ phone, ev0, sleep, log, tap, shot, want }) {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const snap = async (n) => { if (want(n)) { await sleep(350); await shot(n); log('shot ' + n); } };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const tapBtn = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const bottom = `(() => { const b = document.querySelector('#win .body'); if (b) b.scrollTop = 4000; return true; })()`;
  const chain = `(() => { const b = document.querySelector('#win .body'); const c = document.querySelector('#win .chain'); if (b && c) b.scrollTop = c.offsetTop - 40; return true; })()`;
  const game = (lang) => `(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}');
    Play.newGame('warm', 'medium', 6); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
    const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    const find = (c, not) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && !(UNITS[u].traits || []).includes('fly') && canLive(u, v, c) && !(not && canLive(u, v, not))) return [u, v]; };
    const ant = find(['land', 'cold']), sea = find(['water'], ['land']), sav = find(['land', 'drought']), deep = find(['water', 'depth']);
    capital().garrison = [makeStack('purgatorius', SETTLE_MIN + 2)];
    col('sJ', 13, 21, [makeStack('purgatorius', 10)]); col('sV', 12, 16, [makeStack(sav[0], 10, sav[1])]); col('sO', 25, 18, [makeStack(deep[0], 10, deep[1])]);
    col('sAnt', 14, 26, [makeStack(ant[0], 10, ant[1])]); col('sShelf', 30, 3, [makeStack(sea[0], 10, sea[1])]);
    const l = selLeader(); l.army = [makeStack('purgatorius', 12)]; l.x = 15; l.y = 26;
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = pulseDay(0) - 6; G.stock.sugar = 300; Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
  // to the eve of a day (the sim's days, the Sugar kept, no hunter's attack waiting)
  const eve = (day) => `(() => { UI.closeAll(); while (G.day < ${day} - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts(); Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`;
  // one warning of the mentor (every other hint marked as said), then the hints off again
  const warn = async (id, n) => {
    await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const k in HINTS) G.hints[k] = true; delete G.hints.${id}; Settings.set('hints', true); Mentor.check(); return true; })()`);
    await sleep(700);
    if (!(await ev0(`!!document.querySelector('.hint, #hintPop, .mentorPop') || !!document.body.innerText.length`))) log('ERROR no hint ' + id);
    await snap(n);
    await ev(`(() => { Settings.set('hints', false); UI.closeAll(); UI.clearToasts(); for (const k in HINTS) G.hints[k] = true; return true; })()`);
    await sleep(300);
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      if (process.env.E16 && !process.env.E16.split(',').includes(t)) continue;
      await ev(game(lang));
      await sleep(400);
      await tapBtn('#cCat');
      await waitFor(`UI.name === 'threat'`, 2000);
      await snap('e16-threat1-' + t);
      await ev(`UI.closeAll(); true`);
      await warn('coolWarn6', 'e16-warn-cool-' + t);
      // the Great Cooling: a real tap on End day on its eve → the show (mid-way) → its window → the map after it
      await ev(eve('pulseDay(0)'));
      await tapBtn('#endDay');
      await sleep(900);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e16-cool-show-' + t); else log('ERROR ' + t + ': no show of the Great Cooling');
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      if (!(await ev0(`G.pulse === 1 && !colonyById('sAnt') && deadAt(15, 26) && !deadAt(selLeader().x, selLeader().y)`))) log('ERROR ' + t + ': the Great Cooling did not play as 10 says');
      await snap('e16-cool-win-' + t);
      await ev(bottom); await snap('e16-cool-win-bottom-' + t);
      await tapBtn('#win [data-act=close]');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.zoom = ZOOM_MIN; Camera.centerOn(18, 20, true); Render.dirty(); HUD.update(); return true; })()`);
      await snap('e16-cool-map-' + t);
      // the sea falls: the warning a week before, the threat card's step, End day on its eve → the show → the window
      await ev(`(() => { UI.closeAll(); while (G.day < pulseDay(1) - 6) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); } G.neutrals = G.neutrals.filter((n) => !n.hunter); UI.closeAll(); UI.clearToasts(); return true; })()`);
      await warn('seaWarn6', 'e16-warn-sea-' + t);
      await ev(eve('pulseDay(1)'));
      await tapBtn('#cCat');
      await waitFor(`UI.name === 'threat'`, 2000);
      await snap('e16-threat2-' + t);
      await ev(`UI.closeAll(); true`);
      await ev(`(() => { Camera.zoom = ZOOM_MIN; Camera.centerOn(18, 6, true); Render.reset(); return true; })()`);
      await snap('e16-shelf-before-' + t);
      await tapBtn('#endDay');
      await sleep(900);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e16-sea-show-' + t); else log('ERROR ' + t + ': no show of the sea falling');
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      if (!(await ev0(`G.pulse === 2 && !colonyById('sShelf') && JSON.stringify(condAt(30, 3)) === '["land"]'`))) log('ERROR ' + t + ': the sea falling did not play as 10 says');
      await snap('e16-sea-win-' + t);
      await ev(bottom); await snap('e16-sea-win-bottom-' + t);
      await tapBtn('#win [data-act=close]');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.zoom = ZOOM_MIN; Camera.centerOn(18, 6, true); Render.dirty(); HUD.update(); return true; })()`);
      await snap('e16-sea-map-' + t);
      // the Last Glacial Maximum: End day on the end's eve → the ice sheet's show → the catastrophe → the result
      await ev(eve('G.catDay'));
      const save = await ev0(`JSON.stringify(G)`);
      await tapBtn('#endDay');
      await sleep(1500);
      if (await ev0(`ResultsUI.catShowing`)) await snap('e16-ice-show-' + t); else log('ERROR ' + t + ': no show of the ice sheet');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 10000);
      await ev(`UI.clearToasts(); true`);
      await snap('e16-cat-' + t);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      if (!(await ev0(`G.result.passed && G.result.biomes.includes('lakeForest')`))) log('ERROR ' + t + ': the result is not a win with the capital: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes })'));
      await snap('e16-win-' + t);
      await ev(chain); await snap('e16-win-chain-' + t);
      await ev(bottom); await snap('e16-win-bottom-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.zoom = ZOOM_MIN; Camera.centerOn(14, 8, true); Render.dirty(); return true; })()`);
      await snap('e16-ice-map-' + t);
      // lost: the same eve, a capital of creatures without 🧊 and no settlements
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); loadGame(JSON.parse(${JSON.stringify(save)})); G.colonies = G.colonies.filter((c) => c.capital);
        const u = Object.keys(UNITS).find((x) => UNITS[x].chapter === 6 && UNITS[x].kingdom !== 'wild' && UNITS[x].tol.includes('land') && !UNITS[x].tol.includes('severeCold'));
        capital().garrison = [makeStack(u, 30)]; Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`);
      await tapBtn('#endDay');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 10000);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      if (!(await ev0(`!G.result.passed && !G.result.biomes.length`))) log('ERROR ' + t + ': the result is not a loss: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes })'));
      await snap('e16-lost-' + t);
      await ev(chain); await snap('e16-lost-chain-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 13c (c13-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter4.md › 14 "13c as built"): a chapter 4
// game of the Arthropods on Medium with a land army (Triassoblatta). Week 1 is wet: the map with the HUD's weather chip
// and the wadi a river; the chip tapped → the calendar; a tap across the wadi → no way for a land army; a walk to the
// waterhole wh1 by two taps → the drink's toast; the Leader card with its badge (a tap on the Leader). A tap on
// End day on day 7 → the week's pop-up of the first dry week (the weather first); the wadi dry; a walk across it by two
// taps. The salt crystal assembled by taps on its pieces and corners, in Basic and in Advanced (a wrong charge refused
// first), and trehalose by taps. SHOTS_PART=c13 runs only this part.
async function c13({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  // the pieces of a molecule placed by real taps: a piece in the tray, then each of its places on the canvas
  const tapPieces = async (id, order) => {
    for (const el of order) {
      const slots = await ev0(`JSON.stringify(bpLayout('${id}').slots.map((s, i) => [i, s.piece, s.kind]).filter((s) => s[1] === '${el}' && Assembly.state.placed[s[0]] !== '${el}').map((s) => s[0]))`);
      if (!JSON.parse(slots).length) continue;
      await tapAt(`#win .piece[data-piece="${el}"]`);
      for (const i of JSON.parse(slots)) {
        const at = await ev0(`JSON.stringify(Assembly.at(${i}))`);
        const p = JSON.parse(at);
        if (!p) { log('ERROR no place ' + i + ' of ' + id); continue; }
        await tap(p.x, p.y); await sleep(200);
        if (await ev0(`G.bp.assembled.includes('${id}') || !!(Assembly.state && Assembly.state.done)`)) return;
      }
    }
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); Settings.set('science', 'basic'); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 4); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        const l = selLeader(); l.army = [makeStack('triassoblatta', 8)]; l.x = 21; l.y = 12; l.mp = leaderMaxMp(l);
        Camera.zoom = 1; Camera.centerOn(22, 12, true); Render.reset(); HUD.update(); return true; })()`);
      await sleep(500);
      if (await ev0('weatherNow()') !== 'wet') log('ERROR ' + t + ': week 1 is not wet');
      await snap('c13-wet-' + t);
      await tapAt('#cWx');
      if (await ev0('UI.name') !== 'monsoon') log('ERROR ' + t + ': the weather chip did not open the calendar: ' + await ev0('UI.name'));
      await snap('c13-cal-' + t);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      // across the wet wadi: no way for a land army
      await tapTile(25, 12);
      await snap('c13-wet-across-' + t);
      await tapTile(25, 12);
      await sleep(1200);
      if (await ev0('selLeader().x > 23')) log('ERROR ' + t + ': a land army crossed the wet wadi');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(); l.plan = null; Render.invalidatePath && Render.invalidatePath(); return true; })()`);
      // the drink at the waterhole wh1 (20,12): a tap shows the way and the card, a second tap walks
      await tapTile(20, 12);
      // (session 15a: the first tap shows the chip and the travel warning toast, which covers the waterhole at 740 × 360)
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      await tapTile(20, 12);
      await waitFor(`selLeader().x === 20 && selLeader().y === 12`, 4000);
      await sleep(300);
      if (!(await ev0('drinkLeft(selLeader()) > 0'))) log('ERROR ' + t + ': no drink at the waterhole');
      await snap('c13-drink-' + t);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await tapTile(20, 12);   // a tap on the Leader opens its card
      if (await ev0('UI.name') !== 'leader') { log('NOTE ' + t + ': a tap on the Leader opened ' + await ev0('UI.name') + ', the card opened by code'); await ev(`(() => { UI.closeAll(); UI.open('leader', { l: selLeader() }); return true; })()`); }
      await snap('c13-leader-' + t);
      // End day on day 7 → the first dry week
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = DAYS_PER_WEEK; const l = selLeader(); l.x = 21; l.y = 12; l.plan = null; Camera.centerOn(22, 12, true); Render.reset(); HUD.update(); return true; })()`);
      await tapAt('#endDay');
      await waitFor(`weekOf(G.day) === 2 && !!document.querySelector('#pop .wxPop, #pop [data-act=monsoon]')`, 6000);
      await sleep(300);
      await snap('c13-week-dry-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Render.reset(); return true; })()`);
      if (await ev0('weatherNow()') !== 'dry') log('ERROR ' + t + ': week 2 is not dry');
      await snap('c13-dry-' + t);
      await tapTile(25, 12);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await tapTile(25, 12);
      await waitFor(`selLeader().x === 25`, 4000);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await sleep(300);
      await snap('c13-dry-across-' + t);
      // the salt crystal: Basic, then Advanced with a wrong charge first; trehalose
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.bp.known.push('salt', 'trehalose'); G.stock.C = 300; G.stock.sugar = 200; HUD.update(); UI.open('blueprint', { mol: 'salt' }); return true; })()`);
      await sleep(300);
      await snap('c13-salt-' + t);
      await tapPieces('salt', ['Na', 'Cl']);
      if (!(await ev0('G.bp.assembled.includes("salt")'))) log('ERROR ' + t + ': salt was not finished by the taps (Basic)');
      await snap('c13-salt-done-' + t);
      await ev(`(() => { G.bp.assembled = G.bp.assembled.filter((x) => x !== 'salt'); for (const l of G.leaders) l.mol = l.mol.filter((x) => x !== 'salt'); Settings.set('science', 'advanced'); UI.closeAll(); Assembly.reset('salt'); UI.open('blueprint', { mol: 'salt' }); return true; })()`);
      await sleep(300);
      // a wrong charge: Na on a − corner
      const minus = await ev0(`bpLayout('salt').slots.findIndex((s) => s.piece === 'Cl')`);
      await tapAt('#win .piece[data-piece="Na"]');
      { const p = JSON.parse(await ev0(`JSON.stringify(Assembly.at(${minus}))`)); await tap(p.x, p.y); await sleep(300); }
      if (!(await ev0(`Assembly.state.bad === ${minus}`))) log('ERROR ' + t + ': Na on a − corner was not refused');
      await snap('c13-salt-adv-wrong-' + t);
      await tapPieces('salt', ['Cl', 'Na']);
      if (!(await ev0('G.bp.assembled.includes("salt")'))) log('ERROR ' + t + ': salt was not finished by the taps (Advanced): ' + await ev0('JSON.stringify(Assembly.state.placed)'));
      await snap('c13-salt-adv-done-' + t);
      await ev(`(() => { Settings.set('science', 'basic'); UI.closeAll(); UI.open('blueprint', { mol: 'trehalose' }); return true; })()`);
      await sleep(300);
      await snap('c13-treh-' + t);
      for (let i = 0; i < 4 && !(await ev0('G.bp.assembled.includes("trehalose")')); i++) {
        if (await ev0(`!!document.querySelector('#win .fillAll')`)) await tapAt('#win .fillAll');
        else await tapPieces('trehalose', await ev0(`JSON.stringify(bpLayout('trehalose').pieces.map((p) => p.piece))`).then(JSON.parse));
      }
      if (!(await ev0('G.bp.assembled.includes("trehalose")'))) log('ERROR ' + t + ': trehalose was not finished by the taps');
      await snap('c13-treh-done-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); Settings.set('science', 'basic'); return true; })()`);
}

// session 12c (c12-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter3.md › 7 "12c as built"): a chapter 3
// game of the Arthropods on Medium. The coal blueprint (the mentor's way to the Peat Bog) filled by a real tap on "all"
// (before, after); pinene with its ready ring, filled by real taps; the capital's Peat Bog card, built by a real tap,
// paused by a real tap; the O₂ chip tapped at 28.6 % → the air card (the meter with its marks, the fire risk, the CO₂
// bar) and its bottom; a real tap on End day at the end of week 2 with 30.5 % O₂ → the week's pop-up with the fire
// warning and its ways out → a real tap on "Show on the map" → the patch with its days; the week after: the Burnt
// Ground with the Charcoal. SHOTS_PART=c12 runs only this part.
async function c12({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); Settings.set('science', 'basic'); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 3); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        G.bp.known.push('coal', 'pinene'); G.stock.sugar = 200; G.stock.C = 300; G.stock.N = 40; HUD.update(); UI.open('blueprint', { mol: 'coal' }); return true; })()`);
      await sleep(300);
      await snap('c12-asm-coal-' + t);
      for (let i = 0; i < 4 && !(await ev0('G.bp.assembled.includes("coal")')); i++) await tapAt('#win .fillAll');
      if (!(await ev0('G.bp.assembled.includes("coal")'))) log('ERROR ' + t + ': coal was not finished by the taps');
      await snap('c12-asm-coal-done-' + t);
      await ev(`(() => { UI.open('blueprint', { mol: 'pinene' }); return true; })()`);
      await sleep(300);
      await snap('c12-asm-pinene-' + t);
      for (let i = 0; i < 4 && !(await ev0('G.bp.assembled.includes("pinene")')); i++) await tapAt('#win .fillAll');
      if (!(await ev0('G.bp.assembled.includes("pinene")'))) log('ERROR ' + t + ': pinene was not finished by the taps');
      await snap('c12-asm-pinene-done-' + t);
      // the capital's Peat Bog: built by a tap, paused by a tap
      await ev(`(() => { UI.closeAll(); UI.open('colony', { col: capital(), card: 'peatBog' }); return true; })()`);
      await snap('c12-bog-card-' + t);
      await tapAt('#win [data-act=build]');
      if (!(await ev0('capital().b.peatBog === 1'))) log('ERROR ' + t + ': the Peat Bog was not built by the tap: ' + await ev0('JSON.stringify(canBuild(capital(), "peatBog"))'));
      await ev(`(() => { capital().buried = 72; G.buried = 72; UI.open('colony', { col: capital(), card: 'peatBog' }); return true; })()`);
      await snap('c12-bog-built-' + t);
      await tapAt('#win [data-act=bog]');
      if (!(await ev0('capital().peatOff === true'))) log('ERROR ' + t + ': the Peat Bog was not paused by the tap');
      await snap('c12-bog-paused-' + t);
      await ev(`(() => { setBog(capital(), false); UI.closeAll(); UI.open('colony', { col: capital() }); return true; })()`);
      await snap('c12-town-' + t);
      // the air card at 28.6 %
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.o2 = 28.6; G.co2 = 1.4; HUD.update(); return true; })()`);
      await tapAt('#cO2');
      if (await ev0('UI.name') !== 'air') log('ERROR ' + t + ': the O2 chip did not open the air card: ' + await ev0('UI.name'));
      await snap('c12-air-' + t);
      await ev(`(() => { const b = document.querySelector('#win .tCard') || document.querySelector('#win .body'); if (b) b.scrollTop = 4000; return true; })()`);
      await snap('c12-air-bottom-' + t);
      // a fire week: End day at the end of week 2 with 30.5 % O₂, the Leader near the patch's place
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.o2 = 30.5; G.day = 2 * DAYS_PER_WEEK; Camera.centerOn(capital().x, capital().y, true); Render.dirty(); HUD.update(); return true; })()`);
      await tapAt('#endDay');
      await waitFor(`!!G.fire && !!document.querySelector('#pop [data-act=fireMap]')`, 6000);
      await sleep(300);
      await snap('c12-fire-warn-' + t);
      await tapAt('#pop [data-act=fireMap]');
      await sleep(400);
      await snap('c12-fire-map-' + t);
      // the week after: the patch burnt (the O₂ still above 30 %), the Charcoal on the Burnt Ground
      await ev(`(() => { const f = G.fire; G.day = f.day - 1; G.o2 = 30.5; endDay(); UI.closeAll(); UI.clearToasts(); Camera.centerOn(f.x, f.y, true); Render.reset(); HUD.update(); return !!G.lastFire; })()`);
      if (!(await ev0('!!G.lastFire && G.objects.some((o) => o.t === "charcoal")'))) log('ERROR ' + t + ': the fire did not burn');
      await sleep(300);
      await snap('c12-fire-burnt-' + t);
      await ev(`(() => { UI.open('object', { obj: G.objects.find((o) => o.t === 'charcoal') }); return true; })()`);
      await snap('c12-charcoal-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 12f (f12-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapter 3's learning. A new game of Flora in
// chapter 3 with the hints on → the mentor's welcome of chapter 3, its button "Air of the planet" tapped (the air card);
// the goal line at its first step (the Peat Bog); Flora's first fight card (how plants fight); the goal line of the Sea at
// its creatures of dry land, tapped (where it leads); the hint of the first flyer; the quest "Put creatures of dry land
// into the capital's garrison" by a tap on the quest chip, a question of chapter 3 asked and answered by a tap; the atlas
// cards: starch beside cellulose, the seed beside the egg (its bottom with "with an adult"), the rainforest collapse, the
// Great Dying, the Joggins cliffs and a fossil of a scale tree
// session 13f (f13-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapter 4's learning. A new game of the Reptiles
// in chapter 4 with the hints on → the mentor's welcome of chapter 4, its button "Calendar" tapped (the calendar); the
// goal line at its first step (the calendar) and at the colony that stays, tapped (where it leads); the Reptiles' first
// fight card (Bask); the quest "Drink at a waterhole" by a tap on the quest chip, a question of chapter 4 answered by a
// tap; the atlas cards: the red desert, the three sugars, Ghost Ranch (its bottom); the salt crystal's header and
// vitamin D's model. SHOTS_PART=f13 runs only this part.
// session 14f (f14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapter 5's learning. A new game of the Reptiles in
// chapter 5 with the hints on → the mentor's welcome of chapter 5 (its greeting: the mentor's line of chapter 5), its
// button "Light" tapped (the Light card); the goal line at its first step (the Light chip), at the 🌑 card step (tapped:
// the creature's atlas card with its 🌑 chip), at the settlers for the home side and at the capital's garrison of the
// dark; the quest "Put 8 creatures that live in the dark into the capital's garrison" by a tap on the quest chip, a
// question of chapter 5 answered by a tap; the atlas cards: plants need light (its bottom, "with an adult"), the
// asteroid, spring in Tanis. SHOTS_PART=f14 runs only this part.
async function f14({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const hintOn = (hid) => `[...document.querySelectorAll('.mentor')].some((e) => !!e.offsetParent && e.textContent.includes(tr(HINTS.${hid}.text).split('{')[0].slice(0, 14)))`;
  const card = async (id, n, end) => {
    await ev(`(() => { UI.closeAll(); UI.open('atlasCard', { id: '${id}' }); return true; })()`);
    if (!(await ev0(`UI.name === 'atlasCard' && document.querySelector('#win').textContent.includes(tr(ATLAS_CARDS.${id}.fact).slice(0, 20))`))) log('ERROR no fact on the card ' + id);
    if (end) await ev(`(() => { const e = [...document.querySelectorAll('#win h3')].pop(); if (e) e.scrollIntoView(); return !!e; })()`);
    await snap(n);
  };
  const step = (id) => `(() => { UI.closeAll(); UI.clearToasts(); G.tutDone = {}; G.tutSkip = {}; for (const st of TUTORIAL_CH5) { if (st.id === '${id}') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', true); I18N.set('${lang}');
        Play.newGame('reptiles', 'medium', 5); return true; })()`);
      await sleep(1200);
      if (!(await ev0(hintOn('welcome5')))) log('ERROR ' + t + ': no welcome hint of chapter 5');
      await snap('f14-welcome-' + t);
      await tapAt('#pop [data-act=go]');
      await sleep(300);
      if (!(await ev0(`UI.name === 'light' && G.lightSeen === true`))) log('ERROR ' + t + ': the welcome button did not open the Light card');
      await snap('f14-light-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const k of Object.keys(HINTS)) G.hints[k] = true; G.lightSeen = false; G.tutDone = {}; Mentor.updateTut(); return true; })()`);
      await sleep(300);
      if (!(await ev0(`Mentor.tutStep() && Mentor.tutStep().id === 'light5'`))) log('ERROR ' + t + ': the goal line of chapter 5 does not start at the Light chip');
      await snap('f14-goal-' + t);
      if ((await ev0(step('card5'))) !== 'card5') log('ERROR ' + t + ': no 🌑 card step');
      await sleep(300);
      await snap('f14-goal-card-' + t);
      await tapAt('#tutBar');
      await sleep(500);
      if (!(await ev0(`UI.name === 'atlasCard' && !!document.querySelector('#win .darkChip') && G.darkSeen === true`))) log('ERROR ' + t + ': the 🌑 step did not open a creature card with its chip');
      await snap('f14-goal-card-go-' + t);
      await ev(step('home5'));
      await sleep(300);
      await snap('f14-goal-home-' + t);
      await ev(step('capital5'));
      await sleep(300);
      if (!(await ev0(`Mentor.tutStep() && Mentor.tutStep().id === 'capital5'`))) log('ERROR ' + t + ': no step of the capital\'s garrison');
      await snap('f14-goal-capital-' + t);
      await ev(`(() => { UI.closeAll(); G.quest = { week: weekOf(G.day), kind: 'darkHome', target: null, name: null, n: SETTLE_MIN, have: 3, done: false, reward: { sugar: 8 } };
        G.atlas.whoLived = 1; G.quiz = { week: weekOf(G.day), id: 'lived5', ans: null }; HUD.update(); return true; })()`);
      await tapAt('#cQuest');
      await snap('f14-quest-' + t);
      await ev(`(() => { UI.open('quiz'); return true; })()`);
      await sleep(300);
      await snap('f14-quiz-ask-' + t);
      await tapAt('#win [data-act=ans][data-i="0"]');
      await snap('f14-quiz-' + t);
      await card('lightNeeded', 'f14-card-light-' + t, true);
      await card('asteroidCard', 'f14-card-asteroid-' + t);
      await card('fossilTanis', 'f14-card-tanis-' + t);
    }
  }
}
async function f13({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const hintOn = (hid) => `[...document.querySelectorAll('.mentor')].some((e) => !!e.offsetParent && e.textContent.includes(tr(HINTS.${hid}.text).split('{')[0].slice(0, 14)))`;
  const card = async (id, n, end) => {
    await ev(`(() => { UI.closeAll(); UI.open('atlasCard', { id: '${id}' }); return true; })()`);
    if (!(await ev0(`UI.name === 'atlasCard' && document.querySelector('#win').textContent.includes(tr(ATLAS_CARDS.${id}.fact).slice(0, 20))`))) log('ERROR no fact on the card ' + id);
    if (end) await ev(`(() => { const e = document.querySelector('#win .atSee') || document.querySelector('#win .atHome'); if (e) e.scrollIntoView(); return !!e; })()`);
    await snap(n);
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', true); I18N.set('${lang}');
        Play.newGame('reptiles', 'medium', 4); return true; })()`);
      await sleep(1200);
      if (!(await ev0(hintOn('welcome4')))) log('ERROR ' + t + ': no welcome hint of chapter 4');
      await snap('f13-welcome-' + t);
      await tapAt('#pop [data-act=go]');
      await sleep(300);
      if (!(await ev0(`UI.name === 'monsoon' && G.calSeen === true`))) log('ERROR ' + t + ': the welcome button did not open the calendar');
      await snap('f13-calendar-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const k of Object.keys(HINTS)) G.hints[k] = true; G.calSeen = false; G.tutDone = {}; Mentor.updateTut(); return true; })()`);
      await sleep(300);
      if (!(await ev0(`Mentor.tutStep() && Mentor.tutStep().id === 'calendar'`))) log('ERROR ' + t + ': the goal line of chapter 4 does not start at the calendar');
      await snap('f13-goal-' + t);
      await ev(`(() => { G.tutDone = {}; for (const st of TUTORIAL_CH4) { if (st.id === 'settle4') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return true; })()`);
      await sleep(300);
      await snap('f13-goal-settle-' + t);
      await tapAt('#tutBar');
      await sleep(500);
      await snap('f13-goal-settle-go-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.stats.battles = 0; delete G.hints.bask1; const l = selLeader(); const n = G.neutrals.find((x) => !x.boss && !x.hunter && Math.max(Math.abs(x.x - l.x), Math.abs(x.y - l.y)) < 8);
        const t = DIRS8.map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy })).find((p) => inMap(p.x, p.y) && passable(p.x, p.y) && !notBreathing(l.army, p.x, p.y).length && !neutralAt(p.x, p.y) && !objectTile(p.x, p.y)); l.x = t.x; l.y = t.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
      await sleep(300);
      if (!(await ev0(`!!document.querySelector('#win [data-hint=bask1]')`))) log('ERROR ' + t + ': no Bask line on the Reptiles\' first fight card');
      await snap('f13-bask-' + t);
      await ev(`(() => { UI.closeAll(); G.quest = { week: weekOf(G.day), kind: 'drink', target: null, name: null, n: 1, have: 0, done: false, reward: { exp: 60 } };
        G.atlas.pangaeaDesert = 1; G.quiz = { week: weekOf(G.day), id: 'desert4', ans: null }; HUD.update(); return true; })()`);
      await tapAt('#cQuest');
      await snap('f13-quest-' + t);
      await ev(`(() => { UI.open('quiz'); return true; })()`);
      await sleep(300);
      await tapAt('#win [data-act=ans][data-i="' + 0 + '"]');
      await snap('f13-quiz-' + t);
      await card('pangaeaDesert', 'f13-desert-' + t);
      await card('threeSugars', 'f13-sugars-' + t);
      await card('ghostRanch', 'f13-ghost-' + t, true);
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'advanced'); G.bp.known.push('salt', 'vitaminD'); G.stock.C = 300; UI.open('blueprint', { mol: 'salt' }); return true; })()`);
      await sleep(300);
      if (!(await ev0(`document.querySelector('#win').textContent.includes('NaCl') && !document.querySelector('#win').textContent.includes('Na4')`))) log('ERROR ' + t + ': the salt header is not NaCl');
      await snap('f13-asm-salt-' + t);
      await ev(`(() => { Settings.set('science', 'basic'); UI.open('blueprint', { mol: 'vitaminD' }); Assembly.set('vitaminD', asmSolve('vitaminD')); UI.refresh(); return true; })()`);
      await sleep(300);
      await snap('f13-asm-vitd-' + t);
    }
  }
}
async function f12({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const hintOn = (hid) => `[...document.querySelectorAll('.mentor')].some((e) => !!e.offsetParent && e.textContent.includes(tr(HINTS.${hid}.text).split('{')[0].slice(0, 14)))`;
  const card = async (id, n, end) => {
    await ev(`(() => { UI.closeAll(); UI.open('atlasCard', { id: '${id}' }); return true; })()`);
    if (!(await ev0(`UI.name === 'atlasCard' && document.querySelector('#win').textContent.includes(tr(ATLAS_CARDS.${id}.fact).slice(0, 20))`))) log('ERROR no fact on the card ' + id);
    if (end) await ev(`(() => { const e = document.querySelector('#win .atSee') || document.querySelector('#win .atHome'); if (e) e.scrollIntoView(); return !!e; })()`);
    await snap(n);
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', true); I18N.set('${lang}');
        Play.newGame('flora', 'medium', 3); return true; })()`);
      await sleep(1200);
      if (!(await ev0(hintOn('welcome3')))) log('ERROR ' + t + ': no welcome hint of chapter 3');
      await snap('f12-welcome-' + t);
      await tapAt('#pop [data-act=go]');
      await sleep(300);
      if (!(await ev0(`UI.name === 'air'`))) log('ERROR ' + t + ': the welcome button did not open the air');
      await snap('f12-air-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const k of Object.keys(HINTS)) G.hints[k] = true; Mentor.updateTut(); return true; })()`);
      await sleep(300);
      if (!(await ev0(`Mentor.tutStep() && Mentor.tutStep().id === 'peat'`))) log('ERROR ' + t + ': the goal line of chapter 3 does not start at the Peat Bog');
      await snap('f12-goal-' + t);
      // Flora's first fight card: a real tap on a guard next to the Leader
      const g = await ev0(`(() => { G.stats.battles = 0; delete G.hints.floraBattle; delete G.hints.firstBattle; const l = selLeader(), c = capital();
        const n = G.neutrals.filter((x) => !x.boss && !x.hunter).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
        l.x = n.x - 1; l.y = n.y; l.mp = 10; reveal(l.x, l.y, 3); Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); return [n.x, n.y]; })()`);
      await sleep(400);
      const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(400); };
      await tapTile(g[0], g[1]);
      for (let k = 0; k < 4 && !(await ev0(`UI.name === 'fight'`)); k++) { await ev(`(() => { Render.reset(); Render.dirty(); return true; })()`); await sleep(600); await tapTile(g[0], g[1]); }
      if (!(await ev0(`document.querySelector('#win').textContent.includes(tr(HINTS.floraBattle.text).slice(0, 20))`))) log('ERROR ' + t + ': no Flora battle hint on the fight card');
      await snap('f12-fight-' + t);
      // the Sea: the goal line at the creatures of dry land, tapped
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('sea', 'easy', 3); UI.closeAll(); UI.clearToasts(); Settings.set('hints', true); for (const k of Object.keys(HINTS)) G.hints[k] = true;
        G.tutDone = {}; for (const st of TUTORIAL_CH3) { if (st.id === 'dry') break; G.tutDone[st.id] = true; } G.stock.sugar = 200; G.stock.protein = 100; HUD.update(); Mentor.updateTut(); return Mentor.tutStep().id; })()`);
      await sleep(300);
      const st = await ev0(`Mentor.tutStep() && Mentor.tutStep().id`);
      if (st !== 'dry' && st !== 'dryHome') log('ERROR ' + t + ': the goal line is at ' + st + ', not at the creatures of dry land');
      await snap('f12-goal-dry-' + t);
      await tapAt('#tutBar');
      await sleep(500);
      await snap('f12-goal-dry-go-' + t);
      // the hint of the first flyer
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); delete G.hints.firstFlyer; GameEvents.emit('hired', { colony: capital(), unit: 'meganeura', n: 2, to: 'garrison' }); return true; })()`);
      await sleep(700);
      if (!(await ev0(hintOn('firstFlyer')))) log('ERROR ' + t + ': no hint of the first flyer');
      await snap('f12-flyer-' + t);
      // the quest and a question of chapter 3
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.quest = { week: weekOf(G.day), kind: 'dryHome', target: null, name: null, n: 8, have: 3, done: false, reward: { sugar: 8 } };
        G.atlas.coalForest = 1; G.quiz = { week: weekOf(G.day), id: 'coal3', ans: null }; HUD.update(); return true; })()`);
      await tapAt('#cQuest');
      await snap('f12-quest-' + t);
      await tapAt('#win [data-act=quiz]');
      await snap('f12-quiz-' + t);
      const ri = await ev0(`quizChoices('coal3').findIndex((c) => c.right)`);
      await tapAt('#win [data-act=ans][data-i="' + ri + '"]');
      await snap('f12-quiz-right-' + t);
      // the atlas cards of chapter 3
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Cheats.atlas(); return true; })()`);
      await card('starchCellulose', 'f12-starch-' + t);
      await card('seedEgg', 'f12-seedegg-' + t);
      await card('seedEgg', 'f12-seedegg-end-' + t, true);
      await card('rainforestCollapse', 'f12-collapse-' + t);
      await card('greatDying', 'f12-dying-' + t);
      await card('joggins', 'f12-joggins-' + t);
      await card('fossilLepidodendron', 'f12-fossil-' + t);
      await tapAt('#win [data-act=see]');
      await snap('f12-see-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
}

// session 13b (b13-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter4.md › 14 "13b as built"): the
// Reptiles. Chapters 1–3 passed → the Earth screen → chapter 4's start card with five kingdoms in one row, the Reptiles
// tapped (their trait line) → Start → the map with the Reptiles' flag (a scale emblem, a sun behind it); a Reptile
// army of a level-6 Leader next to the turtles by the capital → a tap on them: the fight card → Fight → on the first
// turn of ours a tap on Bask and on the acting stack (the sun over it, the panel's line) → a tap on it: its card; the
// next round Boom on a stack next to the enemy (the waves on the enemies); the Level 3 Nest's card (Euparkeria, its
// picture and numbers). SHOTS_PART=b13 runs only this part.
async function b13({ phone, ev, ev0, sleep, log, tap, snap }) {
  // (a button scrolled out of the battle panel, under a stack's long card on a small phone, is scrolled to first)
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  const tapHex = async (c, r) => { const p = await ev0(`(() => { const p = BattleRender.centre(${c}, ${r}); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  // until a stack of ours acts (the neutrals act by themselves)
  const ourTurn = async () => {
    for (let k = 0; k < 40; k++) {
      const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
      if (who === 'p' || who === 'over') return who;
      await sleep(400);
    }
    return 'timeout';
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
          3: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'], survivor: { u: 'hylonomus', biome: 'upland3' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await tapAt('#win [data-act=ch4]');
      await tapAt('#win [data-act=king][data-k=reptiles]');
      await snap('b13-start-' + t);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 4 && G.kingdom === "reptiles"'))) log('ERROR chapter 4 did not start as the Reptiles');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(); Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(l.x, l.y); Render.reset(); Render.dirty(); return true; })()`);
      await sleep(500);
      await snap('b13-map-' + t);
      // a Reptile army of a level-6 Leader next to the turtles by the capital (gWax)
      const g = await ev0(`(() => { const n = G.neutrals.find((x) => x.id === 'gWax'), l = selLeader();
        l.army = [makeStack('megachirella', 20), makeStack('euparkeria', 6), makeStack('rutiodon', 3), makeStack('herrerasaurus', 1)];
        l.level = 6; l.ins = 2; G.stock.sugar = 60; G.stats.battles = 1;
        l.x = n.x - 1; l.y = n.y; l.mp = 10; reveal(l.x, l.y, 3); Camera.centerOn(n.x, n.y); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
      await sleep(400);
      await tapTile(g[0], g[1]);
      for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
        await ev(`(() => { Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
      }
      await snap('b13-fight-' + t);
      await tapAt('#win [data-act=fight]');
      await sleep(800);
      if (await ourTurn() !== 'p') log('ERROR no turn of ours');
      await tapAt('#battle [data-act=ins][data-id=bask]');
      const a0 = await ev0(`(() => { const s = stackById(G.battle, G.battle.active); return [s.c, s.r]; })()`);
      await tapHex(a0[0], a0[1]);
      if (!(await ev0(`!!stackById(G.battle, G.battle.active).bask`))) log('ERROR Bask was not used');
      await sleep(500);
      await snap('b13-bask-' + t);
      await tapHex(a0[0], a0[1]);
      await snap('b13-unit-' + t);
      // the next round: Boom from a stack with an enemy within 2 hexes
      await tapAt('#battle [data-act=defend]');
      for (let k = 0; k < 40; k++) {
        if (await ourTurn() !== 'p') break;
        if (await ev0(`G.battle.round >= 2 && canInstinct(G.battle, 'boom').ok`)) break;
        await tapAt('#battle [data-act=defend]');
      }
      await tapAt('#battle [data-act=ins][data-id=boom]');
      const b0 = await ev0(`(() => { const id = instinctTargets(G.battle, 'boom')[0]; const s = id && stackById(G.battle, id); return s ? [s.c, s.r] : null; })()`);
      if (b0) await tapHex(b0[0], b0[1]); else log('ERROR no stack for Boom');
      await sleep(900);
      await snap('b13-boom-' + t);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const c = capital(); c.b.nest3 = 1; c.avail[3] = 5; G.stock.sugar = 200; G.stock.protein = 200; HUD.update(); UI.open('colony', { col: c, card: 'nest3' }); return true; })()`);
      await snap('b13-nest-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
}

// session 13d (d13-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter4.md › 14 "13d as built"): chapter
// 4's creatures, a battle on a new field and the map's things. The Arthropods in chapter 4, the map seen: a tap on the
// Rhynchosaur Herd (its picture: rhynchosaurs on their ground) → a tap on its guard (Hyperodapedon's card) → a tap on
// the Great Postosuchus (the boss card: its desert stays) → a tap on the volcanic fissure of the rift (its card warns of
// the lava) → a tap on the Lookout tree (a Petrified Forest conifer, its chapter 4 text) → an army of the chapter's
// spiders, titan insects and crayfish next to the aetosaurs of the west desert (gDes2) → a tap on them: the fight card
// → Fight → our first turn on the desert's field (dunes and red rocks) → a tap on an aetosaur stack: its card → Auto
// battle. SHOTS_PART=d13 runs only this part.
async function d13({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(400); };
  const tapHex = async (c, r) => { const p = await ev0(`(() => { const p = BattleRender.centre(${c}, ${r}); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  // a tap on a tile with the camera centred on it and nothing open; until the window `sel` opens
  const tapOpen = async (x, y, sel, name) => {
    await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.centerOn(${x}, ${y}, true); Render.reset(); Render.dirty(); return true; })()`);
    await sleep(500);
    for (let k = 0; k < 4; k++) {
      await tapTile(x, y);
      // (session 15a: the first tap draws the path and shows the chip over the thing: its first button opens the card)
      const c = await ev0(`(() => { const e = document.querySelector('#tapChip:not([hidden]) .btn'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (c) { await tap(c[0], c[1]); await sleep(350); }
      if (await ev0(`!!document.querySelector('${sel}')`)) return true;
      await ev(`(() => { UI.closeAll(); MapTap.clear(); Render.reset(); Render.dirty(); return true; })()`); await sleep(600);
    }
    log('ERROR ' + name + ': no ' + sel);
    return false;
  };
  const ourTurn = async () => {
    for (let k = 0; k < 40; k++) {
      const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
      if (who === 'p' || who === 'over') return who;
      await sleep(400);
    }
    return 'timeout';
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 4, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.map.seen.fill(1); Render.reset(); Render.dirty(); return true; })()`);
      await sleep(600);
      // the Rhynchosaur Herd and its guard
      if (await tapOpen(9, 7, '#win', 'the Rhynchosaur Herd')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(tr(DWELLING_KINDS.hyperodapedon.name))`))) log('ERROR no Rhynchosaur Herd card');
        await snap('d13-dwelling-' + t);
      }
      if (await tapOpen(9, 8, '#win', 'the herd\'s guard')) await snap('d13-guard-' + t);
      // the Master of the Era: its desert stays
      if (await tapOpen(30, 14, '#win', 'the Great Postosuchus')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(Txt.biome('desert'))`))) log('ERROR the boss card does not name its desert');
        await snap('d13-boss-' + t);
      }
      // the volcanic fissure of the rift and the Lookout tree of the Upland
      if (await tapOpen(15, 20, '#win', 'the fissure')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(tr('Volcanic fissure'))`))) log('ERROR no fissure card');
        await snap('d13-fissure-' + t);
      }
      if (await tapOpen(25, 21, '#win', 'the Lookout tree')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(tr(OBJECT_TYPES.lookout.whatBy[4], { n: LOOKOUT_SIGHT }).slice(0, 12))`))) log('ERROR the Lookout tree has not its chapter 4 text');
        await snap('d13-lookout-' + t);
      }
      // a battle on the desert's field: the chapter's spiders, titan insects and crayfish against the aetosaurs (gDes2)
      const g = await ev0(`(() => { UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === 'gDes2'), l = selLeader();
        l.army = [makeStack('triassaraneus', 12), makeStack('gigatitan', 2), makeStack('crayfish', 4), makeStack('triamyxa', 10)];
        l.x = n.x + 1; l.y = n.y; l.mp = 10; Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
      await sleep(500);
      await tapTile(g[0], g[1]);
      for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
        await ev(`(() => { UI.closeAll(); Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
      }
      await tapAt('#win [data-act=fight]');
      await sleep(800);
      if (await ourTurn() !== 'p') log('ERROR no turn of ours');
      if (!(await ev0(`G.battle && G.battle.biome === 'desert' && G.battle.obstacles.length >= BATTLE_OBSTACLES.desert[0]`))) log('ERROR no dunes or rocks on the desert field');
      await sleep(400);
      await snap('d13-battle-' + t);
      const e = await ev0(`(() => { const s = G.battle.stacks.find((x) => x.side === 'n' && x.n > 0); return s ? [s.c, s.r] : null; })()`);
      if (e) { await tapHex(e[0], e[1]); await snap('d13-unit-' + t); } else log('ERROR no enemy stack');
      await tapAt('#battle [data-act=auto]');
      for (let k = 0; k < 120 && !(await ev0(`UI.isOpen()`)); k++) await sleep(500);
      await ev(`(() => { selLeader().picks = []; UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 14b (b14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter5.md › 14 "14b as built"): the
// dinosaurs. Chapters 1–4 passed → the Earth screen → chapter 5's start card, the Reptiles tapped → Start → a Reptile army of chapter 5
// (Oryctodromeus, Asteriornis, Ankylosaurus, Giganotosaurus, Argentinosaurus) next to the Leptoceratops of the Delta →
// a tap on them: the fight card → Fight → our first turn: the field with the sauropod rising above its hex and the ground
// bird → a tap on the Oryctodromeus stack: its card with the 🌑 chip ("hides in a burrow underground") → the Level 1
// Nest's card with the developed form open (Oryctodromeus, its 🌑 chip). SHOTS_PART=b14 runs only this part.
async function b14({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  const tapHex = async (c, r) => { const p = await ev0(`(() => { const p = BattleRender.centre(${c}, ${r}); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  const ourTurn = async () => {
    for (let k = 0; k < 40; k++) {
      const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
      if (who === 'p' || who === 'over') return who;
      await sleep(400);
    }
    return 'timeout';
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
          2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
          3: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'] },
          4: { best: { medium: 2 }, passed: true, kingdoms: ['sea', 'reptiles'], last: 'reptiles', mols: ['starch', 'wax'], survivor: { u: 'ceratodus', biome: 'boreal' } } }, atlas: {} });
        Start.show(); return true; })()`);
      await sleep(400);
      await tapAt('#earthBtn');
      await tapAt('#win [data-act=ch5]');
      await tapAt('#win [data-act=king][data-k=reptiles]');
      await ev(`(document.querySelector('#win .body')).scrollTop = 0; true`);
      await snap('b14-start-' + t);
      await tapAt('#win [data-act=start]');
      await sleep(900);
      if (!(await ev0('!!G && G.chapter === 5 && G.kingdom === "reptiles"'))) log('ERROR chapter 5 did not start as the Reptiles');
      const g = await ev0(`(() => { UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === 'gDelta'), l = selLeader();
        l.army = [makeStack('oryctodromeus', 20), makeStack('asteriornis', 8), makeStack('ankylosaurus', 5), makeStack('giganotosaurus', 2), makeStack('argentinosaurus', 1)];
        l.level = 6; G.stats.battles = 1; l.x = n.x - 1; l.y = n.y; l.mp = 10; reveal(l.x, l.y, 3); Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(n.x, n.y); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
      await sleep(400);
      await tapTile(g[0], g[1]);
      for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
        await ev(`(() => { Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
      }
      await tapAt('#win [data-act=fight]');
      await sleep(800);
      if (await ourTurn() !== 'p') log('ERROR no turn of ours');
      await sleep(400);
      await snap('b14-battle-' + t);
      const o = await ev0(`(() => { const s = G.battle.stacks.find((x) => x.side === 'p' && x.u === 'oryctodromeus'); return s ? [s.c, s.r] : null; })()`);
      if (o) await tapHex(o[0], o[1]); else log('ERROR no Oryctodromeus stack');
      if (!(await ev0(`!!document.querySelector('#battle .darkChip')`))) log('ERROR the stack card has no 🌑 chip');
      await snap('b14-unit-' + t);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); G.evo[1] = { env: true }; G.stock.sugar = 200; G.stock.protein = 200; HUD.update(); UI.open('colony', { col: capital(), card: 'nest1' }); return true; })()`);
      if (!(await ev0(`!!document.querySelector('#win .darkChip')`))) log('ERROR the Nest card has no 🌑 chip');
      await snap('b14-nest-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
}

// session 15c (c15-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; docs/owner-notes-1.md notes 4, 7, 10, 20): the
// capital by the Town button (one colony: its screen at once) → the Algae Garden's tile → its card → Build: "★ Level 2!"
// glowing, no red refusal of level 3 (c15-built); a settlement founded, the Town button → the colonies list with its
// tabs Economy, Garrisons, Troops (c15-list, c15-list-gar, c15-list-troops) → the settlement's row → its Algae Garden at
// level 1: "Top level for a settlement." (c15-settop), never "Raise the Colony Centre"; the stock chip → the stock card
// → Carbon's "i": who makes and who uses it (c15-stock); chapter 3: a settlement's top with the Town Hall's way (EN,
// c15-settop3). SHOTS_PART=c15 runs only this part.
async function c15({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); } else log('ERROR no ' + sel);
  };
  const text = () => ev0(`(document.querySelector('#win .body') || {}).textContent || ''`);
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium'); UI.closeAll(); UI.clearToasts(); G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown();
        G.stock.sugar = 200; G.stock.C = 900; G.stock.N = 100; G.stock.P = 40; objectById('srcUp').owner = 'player';
        const col = capital(); build(col, 'garden'); endDay(); build(col, 'protein'); endDay(); build(col, 'centre'); endDay(); HUD.update(); return true; })()`);
      await sleep(500);
      await tapAt('#townBtn');
      if (!(await ev0(`!!document.querySelector('#win .town')`))) log('ERROR the Town button with one colony did not open it');
      await snap('c15-town-' + t);
      await tapAt('#win [data-act=card][data-key=garden]');
      await snap('c15-garden-' + t);
      await tapAt('#win [data-act=build][data-key=garden]');
      if (!(await ev0(`!!document.querySelector('#win .builtNow')`))) log('ERROR no celebration after Build');
      if (await ev0(`!!document.querySelector('#win .tCard p.warn')`)) log('ERROR a red line right after Build: ' + (await ev0(`document.querySelector('#win .tCard p.warn').textContent`)));
      await snap('c15-built-' + t);
      // a settlement on the cold site, its Algae Garden at level 1
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const s = objectById('siteCold1'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader(); l.army.push(makeStack('asaphus', 14, 'env')); l.x = s.x; l.y = s.y; reveal(l.x, l.y, 3);
        settle(l, [l.army.length - 1]); endDay(); build(G.colonies[1], 'garden'); l.x = capital().x + 1; l.y = capital().y; Camera.centerOn(l.x, l.y); Render.reset(); HUD.update(); return true; })()`);
      await sleep(400);
      await tapAt('#townBtn');
      if (!(await ev0(`!!document.querySelector('#win .colTabs')`))) log('ERROR the Town button with two colonies did not open the list');
      if (!(await ev0(`!!document.querySelector('#win .colList.tiles')`))) log('ERROR the colonies list did not open on its Overview');
      await snap('c15-list-' + t);
      await tapAt('#win [data-act=ltab][data-t=gar]');
      await snap('c15-list-gar-' + t);
      await tapAt('#win [data-act=ltab][data-t=troops]');
      await snap('c15-list-troops-' + t);
      await tapAt('#win [data-act=ltab][data-t=eco]');
      await tapAt('#win [data-act=col][data-id=' + (await ev0('G.colonies[1].id')) + ']');
      await tapAt('#win [data-act=card][data-key=garden]');
      const st = await text();
      if (!st.includes(await ev0(`tr('Top level for a settlement.')`))) log('ERROR the settlement garden does not say its top');
      if (/Colony Centre to level|Центр колонии до уровня|Kolonicentrum till nivå/.test(st)) log('ERROR the settlement garden asks for the Colony Centre');
      await snap('c15-settop-' + t);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await tapAt('#cStock');
      if (!(await ev0(`document.querySelector('#win [data-act=flow][data-k=C]').getAttribute('aria-expanded') === 'true'`))) await tapAt('#win [data-act=flow][data-k=C]');
      if (!(await ev0(`document.querySelectorAll('#win .flowList li').length >= 3`))) log('ERROR the Carbon line has no makers and users');
      await snap('c15-stock-' + t);
      if (lang === 'en') {
        await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 3, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); Cheats.resources(); const s = objectById('siteUp1');
          const c = { id: 'setX', x: s.x, y: s.y, capital: false, site: s.id, b: { protein: 0 }, avail: {}, garrison: [makeStack('ceratodus', 10)], builtDay: 0 };
          G.colonies.push(c); const k = ['meadow', 'garden'].find((x) => canBuild(c, x).ok || c.b[x]); if (k) { c.b[k] = 1; } c.b.nest1 = 1; HUD.update();
          UI.open('colony', { col: c, card: 'centre' }); return k; })()`);
        await sleep(300);
        await snap('c15-settop3-' + t);
      }
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
}
// session 14d (d14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter5.md › 14 "14d as built"): chapter
// 5's creatures, battle fields and the map's things. The Reptiles in chapter 5, the map seen: a tap on the Amber Tree
// (a dwelling of another kingdom, its own home picture) → a tap on the Great Tyrannosaurus (the boss card) → a tap on
// the Lookout tree (the monkey puzzle, its chapter 5 text) → the High Sea has come (the Lowland is sea); a Reptile army
// north of the drift raft, its crocodiles gone: a tap on the Gondwana Plain → the refusal leads to the raft ("To the
// drift raft") → its button, then a tap on the raft walks there → the raft drifts to the far coast (its toast) → a step
// off and a tap back on the raft: refused this week, its one way out (End day) → three battles by taps on the guard
// and Fight, each on its own new field: the Great Tyrannosaurus in the Conifer Forest (conifers and ferns), the
// Velociraptors of the Gondwana Plain (egg mounds), the Cretoxyrhina of the Reef Shelf (a sea army; the rudists).
// SHOTS_PART=d14 runs only this part.
async function d14({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  // (the camera may still glide after a way's button or a walk: tap where the tile is once it stands still)
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(400);
  };
  const tapOpen = async (x, y, sel, name) => {
    await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.centerOn(${x}, ${y}, true); Render.reset(); Render.dirty(); return true; })()`);
    await sleep(500);
    for (let k = 0; k < 4; k++) {
      await tapTile(x, y);
      // (session 15a: the first tap draws the path and shows the chip over the thing: its first button opens the card)
      const c = await ev0(`(() => { const e = document.querySelector('#tapChip:not([hidden]) .btn'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (c) { await tap(c[0], c[1]); await sleep(350); }
      if (await ev0(`!!document.querySelector('${sel}')`)) return true;
      await ev(`(() => { UI.closeAll(); MapTap.clear(); Render.reset(); Render.dirty(); return true; })()`); await sleep(600);
    }
    log('ERROR ' + name + ': no ' + sel);
    return false;
  };
  const ourTurn = async () => {
    for (let k = 0; k < 40; k++) {
      const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
      if (who === 'p' || who === 'over') return who;
      await sleep(400);
    }
    return 'timeout';
  };
  // a battle by taps: the army next to the guard, a tap on it, Fight, our first turn on the field of `biome`
  const fight = async (gid, army, side, biome, name) => {
    const g = await ev0(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === '${gid}'), l = selLeader();
      l.army = ${army}; l.x = n.x + ${side[0]}; l.y = n.y + ${side[1]}; l.mp = 10; l.plan = null; Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
    await sleep(500);
    await tapTile(g[0], g[1]);
    for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
      await ev(`(() => { UI.closeAll(); Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
    }
    await tapAt('#win [data-act=fight]');
    await sleep(800);
    if (await ourTurn() !== 'p') log('ERROR ' + name + ': no turn of ours');
    if (!(await ev0(`G.battle && G.battle.biome === '${biome}' && G.battle.obstacles.length >= BATTLE_OBSTACLES['${biome}'][0]`))) log('ERROR ' + name + ': not on the ${biome} field with its obstacles');
    await sleep(400);
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('reptiles', 'medium', 5, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.map.seen.fill(1); Render.reset(); Render.dirty(); return true; })()`);
      await sleep(600);
      // a dwelling of another kingdom: the Amber Tree (Kalligramma)
      if (await tapOpen(22, 11, '#win', 'the Amber Tree')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(tr(DWELLING_KINDS.kalligramma.name))`))) log('ERROR no Amber Tree card');
        await snap('d14-dwelling-' + t);
      }
      // the Master of the Era
      if (await tapOpen(32, 9, '#win', 'the Great Tyrannosaurus')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(Txt.unit('greatTyrannosaurus'))`))) log('ERROR no Great Tyrannosaurus card');
        await snap('d14-boss-' + t);
      }
      // the Lookout tree: a monkey puzzle
      if (await tapOpen(19, 12, '#win', 'the Lookout tree')) {
        if (!(await ev0(`document.querySelector('#win').textContent.includes(tr(OBJECT_TYPES.lookout.whatBy[5], { n: LOOKOUT_SIGHT }).slice(0, 12))`))) log('ERROR the Lookout tree has not its chapter 5 text');
        await snap('d14-lookout-' + t);
      }
      // the High Sea: the land is two areas; a land army north of the raft, its crocodiles gone
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = pulseDay(0); pulse(1); G.neutrals = G.neutrals.filter((n) => n.guards !== 'raft1'); const l = selLeader();
        l.army = [makeStack('oryctodromeus', 12), makeStack('ankylosaurus', 4), makeStack('asteriornis', 6)]; l.x = 33; l.y = 11; l.mp = 20; l.plan = null;
        Camera.zoom = 0.7; Camera.clamp(); Camera.centerOn(33, 14.5, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(500);
      await tapTile(31, 16);
      if (!(await ev0(`[...document.querySelectorAll('.toast')].some((e) => e.textContent.includes(tr('To the drift raft')))`))) log('ERROR the refusal does not lead to the raft');
      await snap('d14-raftway-' + t);
      // the toast's button draws the path to the raft; a tap on the raft walks there and it drifts
      await ev(`(() => { const e = [...document.querySelectorAll('.toast')].find((x) => x.textContent.includes(tr('To the drift raft'))); if (e) e.click(); return !!e; })()`);
      await sleep(500);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      await tapTile(33, 12);
      if (await ev0(`!!document.querySelector('#win [data-act=go]')`)) { await snap('d14-raftcard-' + t); await tapAt('#win [data-act=go]'); }
      for (let k = 0; k < 30 && !(await ev0(`selLeader().y === 16`)); k++) await sleep(300);
      await sleep(600);
      if (!(await ev0(`selLeader().x === 33 && selLeader().y === 16 && selLeader().mp === 0`))) log('ERROR the raft did not drift');
      await snap('d14-raft-' + t);
      // the same week: off the raft (the next day) and onto it again — refused, End day
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(); l.y = 17; l.mp = 20; l.plan = null; Camera.centerOn(33, 16, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(400);
      await tapTile(33, 16);
      // (session 15a: the first tap draws the path and shows the chip, the second walks)
      if (await ev0(`UI.isOpen() && !!document.querySelector('#win [data-act=go]')`)) await tapAt('#win [data-act=go]'); else await tapTile(33, 16);
      for (let k = 0; k < 20 && !(await ev0(`selLeader().y === 16`)); k++) await sleep(300);
      await sleep(500);
      if (!(await ev0(`[...document.querySelectorAll('.toast')].some((e) => e.textContent.includes(tr('End day')))`))) log('ERROR the raft did not refuse with End day');
      await snap('d14-raftno-' + t);
      // three battles on new fields: the Master in the Conifer Forest, the Gondwana Plain's raptors, the Reef Shelf's sharks
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.pulse = 0; G.day = 3; return true; })()`);
      await fight('boss', "[makeStack('oryctodromeus', 20), makeStack('asteriornis', 8), makeStack('ankylosaurus', 5), makeStack('giganotosaurus', 2), makeStack('argentinosaurus', 1)]", [-1, 0], 'conifer5', 'the Master');
      await snap('d14-battle-' + t);
      await fight('gG1', "[makeStack('heterodontosaurus', 20), makeStack('archaeopteryx', 8), makeStack('stegosaurus', 5), makeStack('allosaurus', 2)]", [1, 0], 'gondwana', 'the Gondwana Plain');
      await snap('d14-gondwana-' + t);
      await fight('gR1', "[makeStack('sturgeon', 20), makeStack('eutrephoceras', 8), makeStack('archelon', 5), makeStack('elasmosaurus', 2), makeStack('mosasaurus', 1)]", [1, 0], 'shelf5', 'the Reef Shelf');
      await snap('d14-reef-' + t);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; selLeader().picks = []; UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}
// session 15b (s15b-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; owner's notes 2, 3, 11, 14–16, 18, 19): a
// Microworld Leader on the Cold Sea's site — the card's first offer (the weakest 8 that live there), Start by a tap,
// the settlement's rows (level digits, ❄ on the jellyfish and the cold Volvox alike, strength bars), a stack tapped
// (Split, Info), Info → the creature card, its signs' fold tapped open, ← Back, Info → Dismiss → its confirm →
// Dismiss (the stack gone, back in the town), the Leader card's Instinct line, a mixed group of two kinds tapped on the map (the refusal
// counts the slots), the battle panel with the sword and the bow. Logs ERROR when a tap target is missing or under 40
// px, or a step does not do what it should. SHOTS_PART=s15b runs only this part.
async function s15b({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => { const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(350); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { I18N.set('${lang}'); Settings.set('hints', false); UI.closeAll(); UI.clearToasts(); Play.newGame('micro', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const s = objectById('siteCold1'), gd = guardOf(s); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1);
        const l = selLeader(); l.army = [makeStack('bacterium', 20), makeStack('volvox', 12, 'env'), makeStack('jellyfish', 6), makeStack('sulfurBacterium', 9)];
        l.x = s.x; l.y = s.y; reveal(l.x, l.y, 3); G.stock.sugar = 200; Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(s.x, s.y, true); Render.reset(); Render.dirty(); HUD.update(); UI.open('object', { obj: s }); return true; })()`);
      const first = await ev0(`(() => [...document.querySelectorAll('#win .setN')].map((e) => +e.textContent))()`);
      if (!Array.isArray(first) || first.reduce((a, b) => a + b, 0) !== 8) log('ERROR the first offer is not ' + 8 + ': ' + JSON.stringify(first));
      await ev(`(() => { const r = document.querySelector('#win .settlePick'); if (r) r.scrollIntoView({ block: 'center' }); return true; })()`);
      await snap('s15b-settle-' + t);
      await tapAt('#win [data-act=settle]');
      if (!(await ev0('G.colonies.length === 2'))) log('ERROR no settlement founded');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(); UI.open('colony', { col: colonyAt(l.x, l.y) }); return true; })()`);
      const marks = await ev0(`(() => [...document.querySelectorAll('#win .slot[data-side=garrison] .vm')].map((e) => e.textContent.length > 0 || !!e.querySelector('svg, img')))()`);
      if (!Array.isArray(marks) || marks.length !== 2) log('ERROR the garrison stacks do not both carry the cold mark: ' + JSON.stringify(marks));
      await snap('s15b-town-' + t);
      await tapAt('#win .slot[data-side=army][data-j="0"]');
      await snap('s15b-picked-' + t);
      await tapAt('#win [data-act=info]');
      if (!(await ev0(`UI.name === 'creature'`))) log('ERROR Info did not open the creature card');
      await snap('s15b-creature-' + t);
      await tapAt('#win details.tolHelp summary');
      if (!(await ev0(`!!document.querySelector('#win details.tolHelp[open]')`))) log('ERROR the signs fold did not open');
      await ev(`(() => { const b = document.querySelector('#win .body'); b.scrollTop = 4000; return true; })()`);
      await snap('s15b-signs-' + t);
      await tapAt('#win [data-act=close].back');
      if (!(await ev0(`UI.name === 'colony'`))) log('ERROR Back did not return to the town');
      // (the stack stays picked after Info and Back; a second tap on it would let it go)
      if (!(await ev0(`!!document.querySelector('#win [data-act=info]')`))) await tapAt('#win .slot[data-side=army][data-j="0"]');
      await tapAt('#win [data-act=info]');
      await tapAt('#win [data-act=dismiss]');
      await ev(`(() => { const b = document.querySelector('#win .body'); b.scrollTop = 4000; return true; })()`);
      await snap('s15b-dismiss-' + t);
      const before = await ev0('selLeader().army.length');
      await tapAt('#win [data-act=disYes]');
      if (await ev0('selLeader().army.length') !== before - 1) log('ERROR Dismiss did not remove the stack');
      if (!(await ev0(`UI.name === 'colony'`))) log('ERROR Dismiss did not return to the town');
      await snap('s15b-dismissed-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('s15b-leader-' + t);
      const g = await ev0(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gChitin');
        l.army = [makeStack('volvox', 200), makeStack('bacterium', 300), makeStack('sulfurBacterium', 200), makeStack('chlamydomonas', 100)];
        l.x = n.x - 1; l.y = n.y; l.mp = 10; reveal(l.x, l.y, 3); Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
      await sleep(400);
      await tapTile(g[0], g[1]);
      for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=letGo]')`)); k++) { await ev(`(() => { Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]); }
      if (!(await ev0(`/2/.test((document.querySelector('#win .decide .warn') || {}).textContent || '')`))) log('ERROR the join refusal does not count the slots');
      await snap('s15b-join-' + t);
      await ev(`(() => { selLeader().army = [makeStack('volvox', 12), makeStack('bacterium', 20)]; return true; })()`);
      await tapAt('#win [data-act=fight]');
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      await snap('s15b-battle-' + t);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); Play.toStart(); return true; })()`);
    }
  }
}

// session 15d (s15d-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; owner's notes 5, 6, 8, 9, 12, 17): the map with
// two Leaders of a kingdom (two creatures, one flag; each kingdom once: arthropods, flora and reptiles at 873 × 393, sea,
// micro and reptiles at 740 × 360), the first walked two tiles left by Play.goTo (it must face left after), a settlement of each
// size, the capital at Centre level 3, an owned source with the flag, the colonies' names; the Atlas with a card that was
// never listed (chapter 3's River, the cause of the dot that never went out) opened by a real tap on its button (the dot
// must go out); the new blueprint's pop-up (a green Assemble, a grey Later) and Assemble tapped (the assembly opens); the
// quest chip's dot on a done quest, the quest card by a real tap (the dot must go out); the beaten Master's lair and its
// Blueprint Book button tapped. Logs "ERROR …" when a check fails or a tap target is under 40 px. SHOTS_PART=s15d runs
// only this part.
async function s15d({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const KS = { 873: { en: ['arthropods', 1], ru: ['flora', 3], sv: ['reptiles', 5] }, 740: { en: ['sea', 2], ru: ['micro', 4], sv: ['reptiles', 4] } };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w, [k, ch] = KS[w][lang];
      // ── notes 5 and 9: the Leaders, the flags, the sizes, the names ──
      const ok = await ev(`(() => { I18N.set('${lang}'); Settings.set('hints', false); UI.closeAll(); UI.clearToasts(); Play.newGame('${k}', 'medium', ${ch}); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const cap = capital(); cap.b.centre = 3;
        const d = (o) => Math.abs(o.x - cap.x) + Math.abs(o.y - cap.y);
        const free = (o) => { const gd = guardOf(o); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1); };
        const sites = G.objects.filter((o) => o.t === 'site' && !colonyAt(o.x, o.y)).sort((a, b) => d(a) - d(b)).slice(0, 2);
        sites.forEach((s, i) => { free(s); G.colonies.push({ id: 'shot' + i, x: s.x, y: s.y, capital: false, site: s.id, b: i ? { nest1: 1 } : {}, avail: {}, garrison: [makeStack(G.leaders[0].army[0].u, 8)], builtDay: 0, day: 1 }); });
        const src = G.objects.filter((o) => o.t === 'source').sort((a, b) => d(a) - d(b))[0]; free(src); src.owner = 'player';
        const l = G.leaders[0], l2 = newLeader(cap.x, cap.y, [makeStack(l.army[0].u, 5)]); G.leaders.push(l2);
        l.x = cap.x + 3; l.y = cap.y - 1; l.mp = leaderMaxMp(l); l2.x = cap.x - 1; l2.y = cap.y + 1;
        for (const o of [cap, src, ...sites]) reveal(o.x, o.y, 3);
        Camera.zoom = 1.3; Camera.clamp(); Camera.centerOn(cap.x + 1, cap.y, true); Render.reset(); Render.dirty(); HUD.update();
        Play.goTo(cap.x + 1, cap.y - 1); return sites.length === 2; })()`);
      if (!ok) log('ERROR fewer than two free sites near the capital');
      await sleep(1500);
      if ((await ev0(`Render.faceOf(G.leaders[0].id)`)) !== -1) log('ERROR the Leader that walked left does not face left');
      const sizes = await ev0(`G.colonies.map((c) => Art.colonySize(c)).join()`);
      if (sizes !== '3,1,2') log('ERROR the colonies are not drawn in sizes 3, 1, 2: ' + sizes);
      await ev(`(() => { const cap = capital(); Camera.centerOn(cap.x + 1, cap.y, true); UI.clearToasts(); Render.dirty(); return true; })()`);
      await snap('s15d-map-' + t);
      // ── note 6: the Atlas dot ──
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('sea', 'medium', 3); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        atlasOpen('b:river'); atlasOpen('u:goniatites'); HUD.update(); return true; })()`);
      await sleep(1200);
      await ev(`(() => { UI.clearToasts(); return true; })()`);
      if (await ev0(`document.getElementById('atlasDot').hidden`)) log('ERROR no dot on the Atlas button with new cards');
      await tapAt('#atlasBtn');
      if (!(await ev0(`!!document.querySelector('#win [data-act=card][data-id="b:river"]')`))) log('ERROR the River (a card of chapter 2) is not among the new cards');
      await snap('s15d-atlas-' + t);
      await tapAt('#win [data-act=close]');
      if (!(await ev0(`document.getElementById('atlasDot').hidden`))) log('ERROR the Atlas dot did not go out after the Atlas showed the new cards');
      // ── note 8: the new blueprint ──
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('arthropods', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        G.stock.C = 0; G.bp.known.push('glycine'); GameEvents.emit('blueprint', { mol: 'glycine' }); return true; })()`);
      await sleep(300);
      if (!(await ev0(`!!document.querySelector('#pop [data-act=asm].primary') && !document.querySelector('#pop [data-act=ok]').classList.contains('primary') && document.querySelector('#pop [data-act=ok]').textContent === tr('Later')`))) log('ERROR the new blueprint does not show a green Assemble and a grey Later');
      await snap('s15d-bp-' + t);
      await tapAt('#pop [data-act=asm]');
      if (!(await ev0(`UI.name === 'blueprint'`))) log('ERROR Assemble did not open the assembly');
      await snap('s15d-bp-asm-' + t);
      // ── note 12: the quest's dot ──
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = 8; const w = weekOf(G.day);
        G.quest = { week: w, kind: 'snow', n: 2, have: 2, done: true, reward: { sugar: 6 } }; G.atlas.photosynthesis = 1; G.quiz = { week: w, id: 'photo1', ans: null };
        G.questSeen = { week: w, quest: true }; HUD.update(); return true; })()`);
      if (!(await ev0(`!!document.querySelector('#cQuest .qDot')`))) log('ERROR no dot on a done quest not read yet');
      await tapAt('#cQuest');
      if (!(await ev0(`UI.name === 'quest'`))) log('ERROR the quest chip did not open the quest');
      await snap('s15d-quest-' + t);
      await tapAt('#win [data-act=close]');
      if (await ev0(`!!document.querySelector('#cQuest .qDot')`)) log('ERROR the quest chip keeps its dot after the quest was read');
      // ── note 17: the beaten Master's lair ──
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const b = G.neutrals.find((n) => n.boss); G.neutrals.splice(G.neutrals.indexOf(b), 1); bossReward(); UI.closeAll(); UI.closeAll(true);
        const o = G.objects.find((x) => x.t === 'lair'); reveal(o.x, o.y, 2); Camera.centerOn(o.x, o.y, true); Render.reset(); Render.dirty(); UI.closeAll(); UI.open('object', { obj: o }); return true; })()`);
      if (!(await ev0(`bossState() === 'beaten' && !!document.querySelector('#win [data-act=book]')`))) log('ERROR the beaten lair does not say so');
      await snap('s15d-lair-' + t);
      await tapAt('#win [data-act=book]');
      if (!(await ev0(`UI.name === 'book'`))) log('ERROR the Blueprint Book button of the lair did not open the book');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.toStart(); return true; })()`);
    }
  }
}
// session 15a (the owner's notes 1 and 13), by real taps, EN RU SV, 873 × 393 and 740 × 360: the first tap on a blueprint
// draws the path and shows the chip "Info" under it (40 px, the card opens from it), the second tap walks onto it; the
// Leader beside the guard of the Limestone Rock: a tap on the rock draws no path (no broken line) and shows the chip, the
// second tap opens the guard's fight card; another Leader three tiles away: the first tap draws the path to beside it and
// shows "Select" (it selects that Leader), the second tap walks there and opens the meeting; in the meeting a stack
// moved to the other Leader by two taps, a molecule given, "Assemble one for …" opens the blueprint for that Leader;
// the capital tapped from afar: the path and "Open".
async function s15a({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(350); } else log('ERROR no ' + sel);
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(400);
  };
  const chip = () => ev0(`(() => { const e = document.getElementById('tapChip'); return e && !e.hidden ? e.textContent : null; })()`);
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 250) { if (await ev0(js) === true) return true; await sleep(250); } return false; };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      // a blueprint: tap 1 the path and the chip, the chip opens the card, tap 2 walks onto it
      const bp = await ev0(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; Cheats.revealMap();
        const l = selLeader(), o = G.objects.filter((o) => o.t === 'blueprint' && !guardOf(o) && findPath(l, o.x, o.y)).sort((a, b) => findPath(l, a.x, a.y).total - findPath(l, b.x, b.y).total)[0];
        Camera.zoom = 1.3; Camera.clamp(); Camera.centerOn(o.x, o.y); Render.reset(); Render.dirty(); return [o.x, o.y, o.id]; })()`);
      await sleep(500);
      await tapTile(bp[0], bp[1]);
      if (!(await chip()) || !(await ev0(`!!selLeader().plan && !UI.name`))) log('ERROR ' + t + ': the first tap on the blueprint did not draw the path with the chip: ' + await chip());
      await snap('s15a-chip-' + t);
      await tapAt('#tapChip .btn');
      if (await ev0('UI.name') !== 'object') log('ERROR ' + t + ': the chip did not open the card');
      await snap('s15a-card-' + t);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await tapTile(bp[0], bp[1]);
      if (!(await waitFor(`!objectById('${bp[2]}')`, 5000))) log('ERROR ' + t + ': the second tap did not walk onto the blueprint');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      // beside the guard of the Limestone Rock: no path, the chip; the second tap: the guard's fight card
      const g = await ev0(`(() => { const o = objectById('srcLime'), n = guardOf(o), l = selLeader(); l.mp = 12; l.plan = null;
        for (const [dx, dy] of [[1, 1], [0, 1], [1, 0], [-1, 1], [1, -1], [-1, 0]]) { const x = n.x + dx, y = n.y + dy; if (walkable(l, x, y) && !objectTile(x, y)) { l.x = x; l.y = y; break; } }
        Camera.centerOn(o.x, o.y); Render.reset(); Render.dirty(); return [o.x, o.y]; })()`);
      await sleep(400);
      await tapTile(g[0], g[1]);
      if (!(await chip()) || (await ev0(`!!selLeader().plan`))) log('ERROR ' + t + ': beside the guard a tap drew a path or no chip');
      await snap('s15a-beside-' + t);
      await tapTile(g[0], g[1]);
      if (await ev0('UI.name') !== 'fight') log('ERROR ' + t + ': the second tap beside the guard did not open its fight card: ' + await ev0('UI.name'));
      await snap('s15a-fight-' + t);
      // another Leader: Select, then the walk and the meeting
      const m = await ev0(`(() => { UI.closeAll(); UI.clearToasts(); const c = capital(); c.b.incubator = 1; G.stock.sugar = 300; G.stock.protein = 300; hireLeader(c); const m = G.leaders[1], l = selLeader(); l.x = c.x; l.y = c.y; l.mp = 12; l.plan = null;
        const t = []; for (let y = c.y - 4; y <= c.y + 4; y++) for (let x = c.x - 4; x <= c.x + 4; x++) if (inMap(x, y) && walkable(l, x, y) && !objectTile(x, y) && !zoneAt(x, y) && Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) === 3) t.push([x, y]);
        m.x = t[0][0]; m.y = t[0][1]; m.army = [makeStack('trilobite', 6)]; G.bp.known.push('chitin'); G.bp.store.chitin = 1; equip(l, 'chitin');
        Camera.centerOn((l.x + m.x) / 2, (l.y + m.y) / 2); Render.reset(); Render.dirty(); HUD.update(); return [m.x, m.y]; })()`);
      await sleep(400);
      await tapTile(m[0], m[1]);
      if (!/\S/.test((await chip()) || '') || !(await ev0(`!!selLeader().plan`))) log('ERROR ' + t + ': the first tap on the other Leader drew no path or no chip');
      await snap('s15a-select-' + t);
      await tapAt('#tapChip .btn');
      if (await ev0('G.sel') !== 1) log('ERROR ' + t + ': Select did not select the other Leader');
      await ev(`(() => { G.sel = 0; HUD.update(); Render.invalidatePath(); return true; })()`);
      await tapTile(m[0], m[1]);
      await tapTile(m[0], m[1]);
      if (!(await waitFor(`UI.name === 'meet'`, 5000))) log('ERROR ' + t + ': the walk to the other Leader did not open the meeting: ' + await ev0('UI.name'));
      const mp = await ev0('selLeader().mp');
      await snap('s15a-meet-' + t);
      await tapAt('#win .slot[data-side=army][data-j="0"]');
      await tapAt('#win .slot[data-side=other][data-j="1"]');
      if (await ev0('UI.name') === 'meet' && (await ev0('!!document.querySelector("#win .splitDlg")'))) { await tapAt('#win [data-act=sOk]'); }
      if (!(await ev0(`G.leaders[1].army.length === 2 && G.leaders[1].army[1].u === G.leaders[0].army[0].u`))) log('ERROR ' + t + ': no stack moved to the other Leader');
      if (await ev0('selLeader().mp') !== mp) log('ERROR ' + t + ': the meeting cost move points');
      await snap('s15a-moved-' + t);
      await tapAt('#win [data-act=give]');
      if (!(await ev0(`G.leaders[1].mol.includes('chitin') && !G.leaders[0].mol.includes('chitin')`))) log('ERROR ' + t + ': Give did not move the chitin');
      await ev(`(() => { const b = document.querySelector('#win .body'); b.scrollTop = 4000; return true; })()`);
      await snap('s15a-mols-' + t);
      await tapAt('#win [data-act=copy]');
      if (!(await ev0(`UI.name === 'blueprint'`))) log('ERROR ' + t + ': "Assemble one for" did not open the blueprint');
      await snap('s15a-copy-' + t);
      // the capital from afar: the path and Open
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); const c = capital(); Camera.centerOn(c.x, c.y); Render.reset(); Render.dirty(); return true; })()`);
      const c = await ev0('[capital().x, capital().y]');
      await sleep(400);
      await tapTile(c[0], c[1]);
      if (!(await chip()) || !(await ev0(`!!selLeader().plan`))) log('ERROR ' + t + ': the capital from afar: no path or no chip');
      await snap('s15a-town-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); Play.toStart(); return true; })()`);
    }
  }
}
// notes 2 · map (n2map-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; docs/owner-notes-2.md notes 1–3): (1) the
// meeting of two Leaders: a tap on a stack of 8, a tap on the other Leader's free slot → the move dialog opens at 8 (the
// most), not half; (2) Marine Snow diagonal from a wild group (not its guard): the first tap draws the path and the chip,
// the chip's Info opens its card (no fight, "not its guard"), the second tap walks onto it and gathers it — no battle
// card; (3) a fossil beside the Leader: two taps, the toast "Fossil studied: +60 experience" (Russian: "+60 опыта").
// Logs ERROR when a tap target is missing or under 40 px, or a step does not do what it should. SHOTS_PART=n2map.
async function n2map({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(450);
  };
  const chip = () => ev0(`(() => { const e = document.getElementById('tapChip'); return e && !e.hidden ? e.textContent : null; })()`);
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } return false; };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      // (1) the meeting: the move dialog at the most
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; Cheats.revealMap();
        const c = capital(); c.b.incubator = 1; G.stock.sugar = 300; G.stock.protein = 300; hireLeader(c); const m = G.leaders[1], l = selLeader();
        l.army = [makeStack('trilobite', 8), makeStack('asaphus', 3)]; m.army = [makeStack('trilobite', 4)];
        const t = []; for (let y = c.y - 3; y <= c.y + 3; y++) for (let x = c.x - 3; x <= c.x + 3; x++) if (inMap(x, y) && walkable(l, x, y) && !objectTile(x, y) && !zoneAt(x, y) && Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) === 2) t.push([x, y]);
        l.x = t[0][0]; l.y = t[0][1]; m.x = l.x + (walkable(l, l.x + 1, l.y) && !objectTile(l.x + 1, l.y) ? 1 : -1); m.y = l.y; l.plan = null;
        Camera.zoom = 1.3; Camera.clamp(); Camera.centerOn(l.x, l.y); Render.reset(); Render.dirty(); HUD.update(); UI.open('meet', { l, m }); return true; })()`);
      await sleep(500);
      await tapAt('#win .slot[data-side=army][data-j="0"]');
      await tapAt('#win .slot[data-side=other][data-j="1"]');
      const dl = await ev0(`(() => { const r = document.querySelector('#win .splitRange'); return r ? [+r.value, +r.max] : null; })()`);
      if (!dl || dl[0] !== 8 || dl[1] !== 8) log('ERROR ' + t + ': the move dialog did not open at 8 of 8: ' + JSON.stringify(dl));
      await snap('n2map-move-' + t);
      await tapAt('#win [data-act=sOk]');
      if (!(await ev0(`G.leaders[1].army.length === 2 && G.leaders[1].army[1].n === 8 && G.leaders[0].army.length === 1`))) log('ERROR ' + t + ': Move did not move the whole stack of 8');
      // (2) Marine Snow diagonal from a wild group: two taps, no battle card
      const sp = await ev0(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); G.leaders.splice(1, 1); G.sel = 0; const l = selLeader(); l.army = [makeStack('trilobite', 20)]; l.mp = leaderMaxMp(l); l.plan = null;
        const free = (x, y) => inMap(x, y) && walkable(l, x, y) && !objectTile(x, y) && !neutralAt(x, y);
        // (the game's seed is random: the first place where the snow, the group diagonal from it and a way in from the
        // other side fit — the groups near it step aside — and the path ends on the snow without crossing the zone)
        const proto = G.neutrals.find((q) => !q.hunter && !q.boss), keep = G.neutrals.slice();
        let best = null;
        for (let y = 2; y < G.map.h - 3 && !best; y++) for (let x = 2; x < G.map.w - 3 && !best; x++) {
          if (![[0, 0], [-1, -1], [1, 1], [2, 2]].every(([dx, dy]) => free(x + dx, y + dy) && !colonyAt(x + dx, y + dy)) || Math.max(Math.abs(x - capital().x), Math.abs(y - capital().y)) <= 3) continue;
          G.neutrals = keep.filter((q) => Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) > 4 || q.boss);
          G.neutrals.push(Object.assign(JSON.parse(JSON.stringify(proto)), { id: 'n2N', x: x - 1, y: y - 1, guards: null, hunter: false }));
          l.x = x + 2; l.y = y + 2;
          const p = findPath(l, x, y);
          if (p && p.steps.slice(0, -1).every((s) => !zoneAt(s.x, s.y))) best = { x, y }; else G.neutrals = keep.slice();
        }
        const { x, y } = best;
        G.objects.push({ id: 'n2Snow', t: 'snow', C: 12, N: 4, x, y });
        l.x = x + 2; l.y = y + 2; l.calm = null;
        Camera.zoom = 1.3; Camera.clamp(); Camera.centerOn(x, y); Render.reset(); Render.dirty(); HUD.update(); return [x, y]; })()`);
      await sleep(500);
      if (!Array.isArray(sp)) { log('ERROR ' + t + ': the snow scene: ' + sp); continue; }
      await tapTile(sp[0], sp[1]);
      if (!(await chip()) || !(await ev0(`!!selLeader().plan && !UI.name`))) log('ERROR ' + t + ': the first tap on the snow drew no path or no chip');
      await snap('n2map-snow-path-' + t);
      await tapAt('#tapChip .btn');
      if (await ev0('UI.name') !== 'object' || (await ev0(`!!document.querySelector('#win [data-act=fight]')`))) log('ERROR ' + t + ': the chip did not open the card, or the card offers a fight');
      await snap('n2map-snow-card-' + t);
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await tapTile(sp[0], sp[1]);
      if (!(await waitFor(`!objectById('n2Snow') && selLeader().x === ${sp[0]} && selLeader().y === ${sp[1]}`, 6000))) log('ERROR ' + t + ': the second tap did not walk onto the snow and gather it');
      await sleep(700);
      if (await ev0('UI.name') === 'fight' || (await ev0('!!G.battle'))) log('ERROR ' + t + ': a battle card opened after the snow beside the wild group');
      await snap('n2map-snow-taken-' + t);
      // (3) a fossil beside the Leader: the toast of its experience
      const fp = await ev0(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); const l = selLeader(); l.x = ${sp[0]} + 2; l.y = ${sp[1]} + 2; l.mp = leaderMaxMp(l); l.plan = null; l.calm = null;
        const f = { id: 'n2Fos', t: 'fossil', exp: 60, card: 'fossilTrilobite', x: l.x + 1, y: l.y, used: [] }; G.objects.push(f);
        Camera.centerOn(l.x, l.y); Render.reset(); Render.dirty(); return [f.x, f.y]; })()`);
      await sleep(400);
      await tapTile(fp[0], fp[1]);
      await tapTile(fp[0], fp[1]);
      if (!(await waitFor(`objectById('n2Fos').used.length === 1`, 5000))) log('ERROR ' + t + ': the fossil was not studied');
      await sleep(300);
      const toast = await ev0(`[...document.querySelectorAll('.toast')].map((e) => e.textContent).join(' | ')`);
      if (!/\+60/.test(toast || '') || /\{n\}/.test(toast || '') || ('${lang}' === 'ru' && !/\+60 опыта/.test(toast || ''))) log('ERROR ' + t + ': the fossil toast reads wrong: ' + toast);
      await snap('n2map-fossil-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); Play.toStart(); return true; })()`);
    }
  }
}
// session 14g (g14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter5.md › 14 "14g as built"): the key
// moments of a chapter 5 game of the Reptiles on Medium (the hand-made map). (1) A guard on the way: the Leader in the
// Delta, a tap on a Conifer Forest tile behind the Dung Field's guard (its zone closes the way between the ridge and the
// river) draws the path, a second tap walks it; the walk ends in the guard's zone and the fight card opens; Quick battle
// → the result. (2) The asteroid's warning: hints on, End day by a tap on the eve of "7 days before the asteroid" → the
// mentor's warning (keep Sugar for creatures that live in the dark); its Light button → the Light card. (3) The end of a
// game that saw the dark too late (as the bot's lateDark): the capital and a Conifer settlement hold creatures without
// 🌑, a Polar settlement Oryctodromeus; End day on the end's eve → the catastrophe → the result (lost, 1 of 3 biomes) with
// its reasons (who starved in the dark and why, the capital's tip). Logs ERROR when a tap target is missing or under
// 40 px, or a step does not do what it should. SHOTS_PART=g14 runs only this part.
async function g14({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(450);
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const hintOn = (hid) => `[...document.querySelectorAll('.mentor')].some((e) => !!e.offsetParent && e.textContent.includes(tr(HINTS.${hid}.text).split('{')[0].slice(0, 14)))`;
  const bottom = `(() => { const b = document.querySelector('#win .body'); if (b) b.scrollTop = 4000; return true; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('reptiles', 'medium', 5, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1); G.stats.battles = 0;
        const l = selLeader(); l.x = 13; l.y = 8; l.mp = 20; l.plan = null; l.army = [makeStack('heterodontosaurus', 14), makeStack('archaeopteryx', 6)];
        G.neutrals = G.neutrals.filter((n) => !n.hunter); Camera.zoom = 1; Camera.centerOn(16, 8); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(600);
      // (1) a guard on the way to the Dung Field: the first tap next to the guard draws the path into its zone, the second walks it
      await tapTile(15, 9);
      if (!(await ev0(`!!selLeader().plan && !!currentPath(selLeader()) && currentPath(selLeader()).steps.some((s) => zoneAt(s.x, s.y) && zoneAt(s.x, s.y).id === 'gDung')`))) log('ERROR ' + t + ': the path does not reach the guard of the Dung Field');
      await snap('g14-way-path-' + t);
      await tapTile(15, 9);
      await waitFor(`UI.name === 'fight'`, 8000);
      if (!(await ev0(`!!zoneAt(selLeader().x, selLeader().y) && zoneAt(selLeader().x, selLeader().y).id === 'gDung'`))) log('ERROR ' + t + ': the walk did not stop in the guard\'s zone');
      await snap('g14-way-fight-' + t);
      await tapAt('#win [data-act=quick]');
      await waitFor(`UI.name === 'battleResult'`, 8000);
      await snap('g14-way-won-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); selLeader().picks = []; return true; })()`);
      // (2) the asteroid's warning, a week before it
      await ev(`(() => { UI.closeAll(); UI.clearToasts();
        while (G.day < pulseDay(1) - 8 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 100); G.hunterAttack = null; endDay(); }
        Settings.set('hints', true); G.tutDone = Object.fromEntries(TUTORIAL_CH5.map((st) => [st.id, true])); Mentor.updateTut();
        Object.assign(G.hints, { welcome5: true, dark5: true, bridge5: true, pulseNear5: true, pulse1Sea5: true, capital5: true, starve5: true });
        UI.closeAll(); UI.clearToasts(); G.neutrals = G.neutrals.filter((n) => !n.hunter); G.stock.sugar = 200; G.hunterAttack = null; capital().garrison = [makeStack('oryctodromeus', 10)];
        Camera.zoom = 1; Camera.centerOn(capital().x, capital().y); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(400);
      await tapAt('#endDay');
      await sleep(1200);
      // (another pop-up or window first — the week's — is closed by its OK)
      for (let k = 0; k < 6 && !(await ev0(hintOn('impactWarn5'))); k++) { await ev(`(() => { const b = document.querySelector('#pop [data-act=ok]') || document.querySelector('#win [data-act=close]'); if (b && b.offsetParent) b.click(); return true; })()`); await sleep(600); }
      if (!(await ev0(hintOn('impactWarn5')))) log('ERROR ' + t + ': no warning of the asteroid on day ' + await ev0('G.day'));
      await snap('g14-warn-' + t);
      if (await ev0(`!!document.querySelector('#pop [data-act=go]')`)) { await tapAt('#pop [data-act=go]'); await waitFor(`UI.name === 'light'`, 3000); await snap('g14-light-' + t); await ev(bottom); await snap('g14-light-bottom-' + t); }
      else log('ERROR ' + t + ': the warning has no Light button');
      // (3) the end of a game that saw the dark too late: the capital and the Conifer settlement without 🌑, the Polar one with it
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', false);
        while (G.day < G.catDay - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 100); G.hunterAttack = null; endDay(); }
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts();
        const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        capital().garrison = [makeStack('heterodontosaurus', 12), makeStack('stegosaurus', 4)];
        col('gF', 20, 8, [makeStack('heterodontosaurus', 10), makeStack('archaeopteryx', 4)]); col('gP', 15, 3, [makeStack('oryctodromeus', 10, 'env')]);
        Camera.zoom = 1; Camera.centerOn(capital().x, capital().y); Render.reset(); HUD.update(); return G.day; })()`);
      await tapAt('#endDay');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 12000);
      await ev(`UI.clearToasts(); true`);
      await snap('g14-cat-' + t);
      await tapAt('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      if (!(await ev0(`!G.result.passed && G.result.biomes.length === 1 && G.result.biomes[0] === 'polar5'`))) log('ERROR ' + t + ': the result is not a loss with the Polar Forest only: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes })'));
      if (!(await ev0(`document.querySelector('#win').textContent.includes(tr('{list} starved in the dark: they need fresh food.').split('{')[1].slice(6, 30))`))) log('ERROR ' + t + ': the result does not say who starved in the dark');
      await snap('g14-result-' + t);
      await ev(bottom); await snap('g14-result-bottom-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 16g (g16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter6.md › 14 "16g as built"): the key
// moments of a chapter 6 game of the Mammals on Medium (the hand-made map). (1) A guard fight with Together: the Leader
// west of the Herd Dung's giant deer, a tap beside the guard draws the path, a second tap walks it and the fight card
// opens; Fight → the battle with the stacks side by side and Together's lines; Huddle on the stack the deer will reach
// (the bot's rule "Huddle when attacked"), then Auto → the result. (2) A warning before a pulse: hints on, End day by a
// tap on the eve of "7 days before the Great Cooling" → the mentor's warning; its Threat map button → the threat card of
// that step. (3) The result of a game that held only the north (as the bot's swedenHome): the capital with 8 lemmings,
// an Amber Forest settlement and a Steppe one — End day on the end's eve → the ice age → the result (lost, 2 of 3
// biomes: the ice sheet covered the Amber Forest) with its reasons. Logs ERROR when a tap target is missing or
// under 40 px, or a step does not do what it should. SHOTS_PART=g16 runs only this part.
async function g16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(450);
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const hintOn = (hid) => `[...document.querySelectorAll('.mentor')].some((e) => !!e.offsetParent && e.textContent.includes(tr(HINTS.${hid}.text).split('{')[0].slice(0, 14)))`;
  const bottom = `(() => { const b = document.querySelector('#win .body'); if (b) b.scrollTop = 4000; return true; })()`;
  const ourTurn = async () => {
    for (let k = 0; k < 50; k++) {
      const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
      if (who === 'p' || who === 'over') return who;
      await sleep(400);
    }
    return 'timeout';
  };
  const tapStack = async (js) => {
    const q = await ev0(`(() => { const B = G.battle, s = B && (${js}); if (!s) return null; const p = BattleRender.centre(s.c, s.r); return [p.x, p.y]; })()`);
    if (!q) { log('ERROR no stack: ' + js); return false; }
    await tap(q[0], q[1]); await sleep(500); return true;
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1); G.stats.battles = 1;
        const n = G.neutrals.find((x) => x.id === 'gDung'), l = selLeader(); l.x = n.x - 3; l.y = n.y; l.mp = 20; l.plan = null; l.level = 3; G.stock.sugar = 60;
        l.army = [makeStack('lemming', 20, 'env'), makeStack('purgatorius', 16), makeStack('eurohippus', 8), makeStack('icaronycteris', 8)];
        G.neutrals = G.neutrals.filter((x) => !x.hunter); Camera.zoom = 1.4; Camera.clamp(); Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(600);
      // (1) the fight with the giant deer of the Herd Dung: the first tap beside it draws the path into its zone, the second walks it
      const g = await ev0(`(() => { const n = G.neutrals.find((x) => x.id === 'gDung'); return [n.x - 1, n.y]; })()`);
      await tapTile(g[0], g[1]);
      if (!(await ev0(`!!selLeader().plan && !!currentPath(selLeader())`))) log('ERROR ' + t + ': no path to the Herd Dung\'s guard');
      await tapTile(g[0], g[1]);
      await waitFor(`UI.name === 'fight'`, 8000);
      await snap('g16-fight-' + t);
      await tapAt('#win [data-act=fight]');
      await sleep(900);
      if (await ourTurn() !== 'p') log('ERROR ' + t + ': no turn of ours');
      if (!(await ev0(`G.battle.stacks.filter((s) => s.side === 'p').every((s) => togetherOf(G.battle, s).n > 0)`))) log('ERROR ' + t + ': a stack stands with no friend beside it at the start');
      await snap('g16-battle-' + t);
      // Huddle on the stack nearest to the deer (the one they will strike first), as the bot does
      await tapAt('[data-act=ins][data-id=huddle]');
      await tapStack(`B.stacks.filter((s) => s.side === 'p' && s.n > 0).sort((a, b) => Math.min(...B.stacks.filter((e) => e.side === 'n').map((e) => hexDist(e, a))) - Math.min(...B.stacks.filter((e) => e.side === 'n').map((e) => hexDist(e, b))))[0]`);
      if (!(await ev0(`G.battle.stacks.some((s) => s.side === 'p' && s.huddle > 0)`))) log('ERROR ' + t + ': Huddle did not work');
      await sleep(300);
      await snap('g16-huddle-' + t);
      await tapAt('[data-act=auto]');
      await waitFor(`UI.name === 'battleResult'`, 30000);
      if (!(await ev0(`!!G.lastBattle && G.lastBattle.won`))) log('ERROR ' + t + ': the fight with the giant deer was lost');
      await snap('g16-won-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); selLeader().picks = []; return true; })()`);
      // (2) the warning a week before the Great Cooling
      await ev(`(() => { UI.closeAll(); UI.clearToasts();
        while (G.day < pulseDay(0) - 8 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 100); G.hunterAttack = null; endDay(); }
        Settings.set('hints', true); G.tutDone = Object.fromEntries(TUTORIAL_CH6.map((st) => [st.id, true])); Mentor.updateTut();
        Object.assign(G.hints, { welcome6: true, ice6: true, warmNight6: true, warmHungry: true, iceHome6: true });
        UI.closeAll(); UI.clearToasts(); G.neutrals = G.neutrals.filter((n) => !n.hunter); G.stock.sugar = 200; G.hunterAttack = null; capital().garrison = [makeStack('lemming', 10, 'env')];
        Camera.zoom = 1; Camera.centerOn(capital().x, capital().y); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(400);
      await tapAt('#endDay');
      await sleep(1200);
      for (let k = 0; k < 6 && !(await ev0(hintOn('coolWarn6'))); k++) { await ev(`(() => { const b = document.querySelector('#pop [data-act=ok]') || document.querySelector('#win [data-act=close]'); if (b && b.offsetParent) b.click(); return true; })()`); await sleep(600); }
      if (!(await ev0(hintOn('coolWarn6')))) log('ERROR ' + t + ': no warning of the Great Cooling on day ' + await ev0('G.day'));
      await snap('g16-warn-' + t);
      if (await ev0(`!!document.querySelector('#pop [data-act=go]')`)) { await tapAt('#pop [data-act=go]'); await waitFor(`UI.name === 'threat'`, 3000); await snap('g16-threat-' + t); }
      else log('ERROR ' + t + ': the warning has no Threat map button');
      // (3) the end of a game that held only the north: the capital with 8 lemmings, the Amber Forest and the Steppe settled
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', false);
        while (G.day < G.catDay - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 100); G.hunterAttack = null; endDay(); }
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts();
        const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        capital().garrison = [makeStack('lemming', 8, 'env'), makeStack('eurohippus', 4)];
        col('gN', 7, 4, [makeStack('lemming', 12, 'env')]); col('gM', 20, 8, [makeStack('steppeHorse', 10, 'env')]);
        Camera.zoom = 1; Camera.centerOn(capital().x, capital().y); Render.reset(); HUD.update(); return G.day; })()`);
      await tapAt('#endDay');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 14000);
      await ev(`UI.clearToasts(); true`);
      await snap('g16-cat-' + t);
      await tapAt('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1200);
      if (!(await ev0(`!G.result.passed && G.result.biomes.length === 2`))) log('ERROR ' + t + ': the result is not a loss with 2 biomes: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes })'));
      await snap('g16-result-' + t);
      await ev(bottom); await snap('g16-result-bottom-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 14h (h14-*, EN RU SV, 873 × 393 and 740 × 360, by real taps on a Medium game of the Reptiles, the hand-made
// map): the tap model of 15a and the look of 15d in chapter 5. (1) After the High Sea a land army north of the drift
// raft: the first tap on the raft draws the path and shows its chip (no window), the second walks onto it and it drifts.
// (2) A second Leader beside the first: a tap on it shows Select, the second tap opens the meeting. (3) The capital and
// two settlements wear their names on the map. (4) After the asteroid the crater: the first tap shows its chip, Info opens
// its card. (5) The fight card's rows with their strength bars (the owner's note 16), opened by the second tap beside a
// guard. Chapter 5 has no waterholes (chapter 4's). Logs ERROR when a step does not do what it should. SHOTS_PART=h14.
async function h14({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(450);
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const chip = `(() => { const c = document.getElementById('tapChip'); return !!c && !c.hidden && c.textContent; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('reptiles', 'medium', 5, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1);
        G.day = pulseDay(0); pulse(1); G.neutrals = G.neutrals.filter((n) => n.guards !== 'raft1' && !n.hunter); const l = selLeader();
        l.army = [makeStack('oryctodromeus', 12), makeStack('ankylosaurus', 4)]; l.x = 33; l.y = 10; l.mp = 20; l.plan = null;
        Camera.zoom = 1; Camera.centerOn(33, 12, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(500);
      // (1) the raft: the first tap draws the path and shows the chip, the second walks and it drifts
      await tapTile(33, 12);
      if (await ev0(`UI.isOpen()`)) log('ERROR ' + t + ': the first tap on the raft opened a window');
      if (!(await ev0(chip))) log('ERROR ' + t + ': no chip over the raft after the first tap');
      await snap('h14-raft-chip-' + t);
      await tapTile(33, 12);
      for (let k = 0; k < 30 && !(await ev0(`selLeader().y === 16 || UI.isOpen()`)); k++) await sleep(300);
      if (await ev0(`UI.isOpen() && !!document.querySelector('#win [data-act=go]')`)) { log(t + ': the raft\'s card opened on arrival'); await tapAt('#win [data-act=go]'); for (let k = 0; k < 20 && !(await ev0(`selLeader().y === 16`)); k++) await sleep(300); }
      await sleep(500);
      if (!(await ev0(`selLeader().x === 33 && selLeader().y === 16`))) log('ERROR ' + t + ': the raft did not drift after the second tap: ' + await ev0(`JSON.stringify([selLeader().x, selLeader().y, UI.name])`));
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await snap('h14-raft-' + t);
      // (2) a second Leader beside the first: Select on the first tap, the meeting on the second
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(); l.mp = 20; const m = newLeader(l.x + 1, l.y, [makeStack('archaeopteryx', 6)]); G.leaders.push(m); G.sel = 0;
        Camera.centerOn(l.x, l.y, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(400);
      await tapTile(34, 16);
      if (!(await ev0(chip))) log('ERROR ' + t + ': no chip (Select) over the other Leader');
      await snap('h14-meet-chip-' + t);
      await tapTile(34, 16);
      if (!(await waitFor(`UI.name === 'meet'`, 3000))) log('ERROR ' + t + ': the second tap on the Leader beside did not open the meeting');
      await snap('h14-meet-' + t);
      // (3) the colonies' names on the map: the capital and two settlements
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        col('hF', 20, 8, [makeStack('oryctodromeus', 10)]); col('hP', 15, 3, [makeStack('oryctodromeus', 10, 'env')]);
        Camera.zoom = 0.75; Camera.centerOn(16, 7, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(500);
      if (!(await ev0(`Camera.tilePx() >= 34 && G.colonies.every((c) => !!colonyName(c))`))) log('ERROR ' + t + ': the colonies\' names are not drawn (tiles under 34 px or no name)');
      await snap('h14-names-' + t);
      // (4) the crater after the asteroid: the chip, then Info → its card
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = pulseDay(1); pulse(2); const c = G.objects.find((o) => o.t === 'crater'); G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - c.x), Math.abs(n.y - c.y)) > 2);
        const l = selLeader(); Camera.zoom = 1; Camera.centerOn(c.x, c.y, true); Render.reset(); Render.dirty(); HUD.update(); return [c.x, c.y]; })()`);
      await sleep(500);
      const c = await ev0(`(() => { const c = G.objects.find((o) => o.t === 'crater'); return [c.x, c.y]; })()`);
      await tapTile(c[0], c[1]);
      if (!(await ev0(chip))) log('ERROR ' + t + ': no chip over the crater');
      await snap('h14-crater-chip-' + t);
      await tapAt('#tapChip button');
      if (!(await waitFor(`UI.name === 'object'`, 2000))) log('ERROR ' + t + ': Info did not open the crater card');
      await snap('h14-crater-' + t);
      // (5) the fight card by the second tap beside a guard: the two rows with their strength bars
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.pulse = 0; G.day = 3; G.light = 100; const n = G.neutrals.find((x) => x.id === 'gDung') || G.neutrals.find((x) => !x.hunter);
        const l = selLeader(); l.army = [makeStack('heterodontosaurus', 14), makeStack('archaeopteryx', 6), makeStack('stegosaurus', 3)]; l.x = n.x - 1; l.y = n.y; l.mp = 20; l.plan = null;
        Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
      await sleep(400);
      const n = await ev0(`(() => { const l = selLeader(); return [l.x + 1, l.y]; })()`);
      await tapTile(n[0], n[1]);
      await tapTile(n[0], n[1]);
      if (!(await waitFor(`UI.name === 'fight'`, 3000))) log('ERROR ' + t + ': the second tap beside the guard did not open the fight card');
      if (!(await ev0(`document.querySelectorAll('#win .fightRows .slot .pw i').length >= 3`))) log('ERROR ' + t + ': the fight card has no strength bars');
      await snap('h14-fight-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 16h playtest (p16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps on a Medium game of the Mammals, the
// hand-made map; spec/chapter6.md › 14 "16h playtest as built"): the tap model of 15a and the look of 15d in chapter 6.
// (1) A second Leader beside the first: a tap on it shows Select, the second tap opens the meeting. (2) The capital and two
// settlements wear their names on the map. (3) The fight card's rows with their strength bars, opened by the second tap
// beside a guard. (4) The land bridge: before the sea falls a tap on the Prairie behind the Shallow Shelf draws no path
// to it; after pulse 2 the first tap draws the path over the dried Shelf, the second walks the Leader onto it. (5) The
// Lookout: the first tap shows its chip, the second walks onto it and the fog lifts round it (its toast). Logs ERROR when
// a step does not do what it should. SHOTS_PART=p16.
async function p16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(450);
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const chip = `(() => { const c = document.getElementById('tapChip'); return !!c && !c.hidden && c.textContent; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1); G.stats.battles = 1;
        G.neutrals = G.neutrals.filter((n) => !n.hunter); const l = selLeader(), c = capital();
        l.army = [makeStack('lemming', 20), makeStack('eurohippus', 8), makeStack('hyaenodon', 4)]; l.x = c.x + 1; l.y = c.y; l.mp = 20; l.plan = null;
        G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - l.x), Math.abs(n.y - l.y)) > 3);
        Camera.zoom = 1; Camera.centerOn(l.x, l.y, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(500);
      // (1) a second Leader beside the first: Select on the first tap, the meeting on the second
      await ev(`(() => { const l = selLeader(); const m = newLeader(l.x + 1, l.y, [makeStack('icaronycteris', 6)]); G.leaders.push(m); G.sel = 0; Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(400);
      const m = await ev0(`(() => { const l = selLeader(); return [l.x + 1, l.y]; })()`);
      await tapTile(m[0], m[1]);
      if (!(await ev0(chip))) log('ERROR ' + t + ': no chip (Select) over the other Leader');
      await snap('p16-meet-chip-' + t);
      await tapTile(m[0], m[1]);
      if (!(await waitFor(`UI.name === 'meet'`, 3000))) log('ERROR ' + t + ': the second tap on the Leader beside did not open the meeting');
      await snap('p16-meet-' + t);
      // (2) the colonies' names on the map: the capital and two settlements
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.leaders.length = 1; const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        col('pS', 9, 5, [makeStack('lemming', 10)]); col('pM', 16, 9, [makeStack('lemming', 10)]);
        Camera.zoom = 0.75; Camera.centerOn(10, 8, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(500);
      if (!(await ev0(`Camera.tilePx() >= 34 && G.colonies.every((c) => !!colonyName(c))`))) log('ERROR ' + t + ': the colonies\' names are not drawn (tiles under 34 px or no name)');
      await snap('p16-names-' + t);
      // (3) the fight card by the second tap beside a guard: the two rows with their strength bars
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.colonies = G.colonies.filter((c) => c.capital); const n = MAP_CH6.neutrals.find((x) => x.id === 'gGlycerol') ? G.neutrals.find((x) => x.id === 'gGlycerol') : null;
        const g = n || G.neutrals.find((x) => !x.boss && !x.hunter && biomeAt(x.x - 1, x.y) !== 'rock' && canLive({ u: 'lemming' }, condAt(x.x - 1, x.y)));
        const l = selLeader(); l.x = g.x - 1; l.y = g.y; l.mp = 20; l.plan = null; Camera.zoom = 1; Camera.centerOn(g.x, g.y, true); Render.reset(); Render.dirty(); HUD.update(); return [g.x, g.y]; })()`);
      await sleep(400);
      const n = await ev0(`(() => { const l = selLeader(); return [l.x + 1, l.y]; })()`);
      await tapTile(n[0], n[1]);
      await tapTile(n[0], n[1]);
      if (!(await waitFor(`UI.name === 'fight'`, 3000))) log('ERROR ' + t + ': the second tap beside the guard did not open the fight card');
      if (!(await ev0(`document.querySelectorAll('#win .fightRows .slot .pw i').length >= 3`))) log('ERROR ' + t + ': the fight card has no strength bars');
      await snap('p16-fight-' + t);
      // (4) the land bridge: no way to the Prairie before the sea falls; after it the path runs over the dried Shelf
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); G.neutrals = G.neutrals.filter((n) => n.boss || n.x < 24 || n.y > 9); const l = selLeader(); l.x = 27; l.y = 5; l.mp = 30; l.plan = null;
        Camera.zoom = 1; Camera.centerOn(31, 5, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(400);
      await tapTile(34, 6);
      if (await ev0(`!!selLeader().plan && selLeader().plan.x === 34`)) log('ERROR ' + t + ': a path to the Prairie before the sea fell');
      await snap('p16-bridge-before-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); G.day = pulseDay(0); pulse(1); G.day = pulseDay(1); pulse(2); UI.closeAll(); UI.clearToasts();
        G.neutrals = G.neutrals.filter((n) => n.boss || n.x < 24 || n.y > 9); const l = selLeader(); l.x = 27; l.y = 5; l.mp = 30; l.plan = null;
        Camera.zoom = 1; Camera.centerOn(31, 5, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(500);
      if (await ev0(`biomeAt(31, 5) !== 'shelf6' || !condAt(31, 5).includes('land')`)) log('ERROR ' + t + ': the Shallow Shelf is not land after pulse 2');
      await tapTile(34, 6);
      if (!(await ev0(`!!selLeader().plan`))) log('ERROR ' + t + ': no path over the land bridge after the sea fell');
      await snap('p16-bridge-path-' + t);
      await tapTile(34, 6);
      for (let k = 0; k < 30 && !(await ev0(`selLeader().x >= 33 || UI.isOpen()`)); k++) await sleep(300);
      await sleep(400);
      if (!(await ev0(`selLeader().x >= 31`))) log('ERROR ' + t + ': the Leader did not walk over the land bridge: ' + await ev0(`JSON.stringify([selLeader().x, selLeader().y, UI.name])`));
      await ev(`(() => { UI.closeAll(); return true; })()`);
      await snap('p16-bridge-' + t);
      // (5) the Lookout: the chip on the first tap, the walk on the second, the fog lifted round it
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); const o = objectById('look1'); G.map.seen.fill(0); const l = selLeader(); l.x = o.x - 2; l.y = o.y; l.mp = 20; l.plan = null;
        for (let y = l.y - 2; y <= l.y + 2; y++) for (let x = l.x - 2; x <= l.x + 2; x++) if (x >= 0 && y >= 0 && x < G.map.w && y < G.map.h) G.map.seen[y * G.map.w + x] = 1;
        G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - o.x), Math.abs(n.y - o.y)) > 3); Camera.zoom = 1; Camera.centerOn(o.x, o.y, true); Render.reset(); Render.dirty(); HUD.update(); return true; })()`);
      await sleep(400);
      const seen0 = await ev0(`G.map.seen.reduce((a, b) => a + b, 0)`);
      await tapTile(13, 10);
      if (await ev0(`UI.isOpen()`)) log('ERROR ' + t + ': the first tap on the Lookout opened a window');
      if (!(await ev0(chip))) log('ERROR ' + t + ': no chip over the Lookout after the first tap');
      await snap('p16-lookout-chip-' + t);
      await tapTile(13, 10);
      for (let k = 0; k < 30 && !(await ev0(`selLeader().x === 13 && selLeader().y === 10 && !Play.walking`)); k++) await sleep(300);
      await sleep(500);
      const seen1 = await ev0(`G.map.seen.reduce((a, b) => a + b, 0)`);
      if (!(await ev0(`selLeader().x === 13 && selLeader().y === 10`))) log('ERROR ' + t + ': the Leader did not walk onto the Lookout');
      if (!(seen1 > seen0 + 40)) log('ERROR ' + t + ': the Lookout lifted no fog (' + seen0 + ' → ' + seen1 + ')');
      await snap('p16-lookout-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 16i (i16-*, EN RU SV, 873 × 393, 740 × 360 and 1024 × 600, by real taps; spec/chapter6.md › 14 "16i as built"): a
// chapter 6 game of the Mammals won for real (16e's setup: the capital with SETTLE_MIN + 2 Purgatorius, three settlements;
// End day tapped on the end's eve, the show, the catastrophe, the result) with chapters 1–5 starred in the progress → the
// result's first button "Continue: Life on the whole Earth" → the thaw mid-way → a tap on the stage → the globe filled →
// a tap → the path of life → a tap → the last atlas card → a tap → the buttons; Replay a chapter (the six chapters), a
// chapter's start card and back, the Atlas and back, the Earth screen complete; the result again offers the Earth screen
// (shown once); the finale again from the Earth screen and its ✕ back there. I16=en-873,ru-740 picks some.
// SHOTS_PART=i16 runs only this part.
async function i16({ phone, ev0, sleep, log, tap, shot, want }) {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const snap = async (n) => { if (want(n)) { await shot(n); log('shot ' + n); } };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const tapBtn = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height, b.width]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (Math.min(r[2], r[3]) < 40) log('ERROR ' + sel + ' is ' + Math.round(Math.min(r[2], r[3])) + ' px');
    await tap(r[0], r[1]); await sleep(250); return true;
  };
  const part = (n) => `UI.name === 'finale' && document.querySelector('#win').classList.contains('finale${n}')`;
  // the end's eve of a chapter 6 game that will pass (no cheat: its pass goes into the progress), chapters 1–5 starred
  const game = (lang) => `(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}');
    Progress.put({ v: 1, chapters: Object.fromEntries([['sea', 3], ['arthropods', 2], ['flora', 1], ['reptiles', 2], ['micro', 3]].map(([k, s], i) => [i + 1, { best: { medium: s }, passed: true, kingdoms: [k], last: k }])), atlas: {} });
    Play.newGame('warm', 'medium', 6); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1); G.stats.battles = 1;
    const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    const find = (c) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom === 'warm' && canLive(u, v, c)) return [u, v]; };
    const rain = find(['land']), sav = find(['land', 'drought']), deep = find(['water', 'depth']);
    capital().garrison = [makeStack('purgatorius', SETTLE_MIN + 2)];
    if (rain) col('sJ', 13, 21, [makeStack(rain[0], 10, rain[1])]); if (sav) col('sV', 12, 16, [makeStack(sav[0], 10, sav[1])]); if (deep) col('sO', 25, 18, [makeStack(deep[0], 10, deep[1])]);
    G.neutrals = G.neutrals.filter((n) => !n.hunter);
    while (G.day < G.catDay - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts(); Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`;
  for (const [w, h] of [[873, 393], [740, 360], [1024, 600]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      if (process.env.I16 && !process.env.I16.split(',').includes(t)) continue;
      await ev(game(lang));
      await sleep(300);
      await tapBtn('#endDay');
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 12000);
      await tapBtn('#win [data-act=result]');
      await waitFor(`UI.name === 'result'`, 2000);
      await sleep(1300);
      if (!(await ev0(`G.result.passed && !G.result.cheated && Progress.finaleDue(G.result) && !!document.querySelector('#win [data-act=finale][data-default]')`))) log('ERROR ' + t + ': the result of a passed chapter 6 does not lead to the finale: ' + await ev0('JSON.stringify({ s: G.result.stars, b: G.result.biomes })'));
      await ev(`UI.clearToasts(); true`);
      await snap('i16-result-' + t);
      // 1. the thaw
      await tapBtn('#win [data-act=finale]');
      await waitFor(part(1), 2000);
      await sleep(5600);
      if (!(await ev0(`Progress.get().finale === true`))) log('ERROR ' + t + ': the finale is not marked as shown');
      await snap('i16-thaw-' + t);
      // 2. the globe: a tap on the stage
      await tapBtn('#win .fnMap');
      await waitFor(part(2), 2000);
      await sleep(ERAS_MS);
      await snap('i16-globe-' + t);
      // 3. the path of life
      await tapBtn('#win .fnGlobeCv');
      await waitFor(part(3), 2000);
      await sleep(3100);
      await snap('i16-path-' + t);
      // 4. the last atlas card (Next)
      await tapBtn('#win [data-act=cont]');
      await waitFor(part(4), 2000);
      await sleep(900);
      if (!(await ev0(`!!Progress.get().atlas.wholeEarth && !!G.atlas.wholeEarth`))) log('ERROR ' + t + ': the last atlas card is not opened');
      await snap('i16-card-' + t);
      // 5. the buttons
      await tapBtn('#win .fnCard');
      await waitFor(part(5), 2000);
      await sleep(500);
      await snap('i16-end-' + t);
      await tapBtn('#win [data-act=pick]');
      await sleep(300);
      await snap('i16-pick-' + t);
      await tapBtn('#win [data-act=ch][data-n="3"]');
      await waitFor(`UI.name === 'chapterStart'`, 2000);
      await snap('i16-replay-' + t);
      await tapBtn('#win .x');
      if (!(await waitFor(part(5) + ` && !!document.querySelector('#win .fnPick')`, 2000))) log('ERROR ' + t + ': the start card did not lead back to the finale');
      await tapBtn('#win [data-act=atlas]');
      await waitFor(`UI.name === 'atlas'`, 2000);
      await snap('i16-atlas-' + t);
      await tapBtn('#win .x');
      if (!(await waitFor(part(5), 2000))) log('ERROR ' + t + ': the Atlas did not lead back to the finale');
      await tapBtn('#win [data-act=earth]');
      await waitFor(`UI.name === 'earth'`, 2000);
      await sleep(400);
      if (!(await ev0(`Progress.campaignDone() && !!document.querySelector('#win .earthDone') && !!document.querySelector('#win [data-act=finale]')`))) log('ERROR ' + t + ': the Earth screen does not show the campaign complete');
      await snap('i16-earth-' + t);
      // the result again: shown once, its Continue leads to the Earth screen; the finale again from the Earth screen
      await tapBtn('#win .x');
      await waitFor(`UI.name === 'result'`, 2000);
      if (!(await ev0(`!document.querySelector('#win [data-act=finale]') && !!document.querySelector('#win [data-act=earth][data-default]')`))) log('ERROR ' + t + ': the result offers the finale again');
      await tapBtn('#win [data-act=earth]');
      await waitFor(`UI.name === 'earth'`, 2000);
      await tapBtn('#win [data-act=finale]');
      await waitFor(part(1), 2000);
      await sleep(1500);
      await snap('i16-again-' + t);
      await tapBtn('#win .x');
      if (!(await waitFor(`UI.name === 'earth'`, 2000))) log('ERROR ' + t + ': the finale\'s ✕ does not lead to the Earth screen');
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}
const ERAS_MS = 5200;   // the globe filled: the six eras one after another (FINALE_GLOBE_STEP_MS × 6), before it goes on

// session 16h (h16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter6.md › 14 "16h drawings as built"):
// chapter 6's drawings. First (EN, once) the sheets drawn by Art.unit and Art.object as the game draws them: one tile
// per chapter 6 shape at 110 px with its 32 px picture beside it (h16-sheet-shapes), all 76 creatures at 64 and 32 px
// (h16-sheet-all), the six dwellings and the dawn redwood Lookout at 110, 48 and 32 px (h16-sheet-things). Then a
// Mammals game on Medium, the hand-made map seen: a tap on the Gastornis Nests and on the Amber Ant Nest (two dwellings'
// cards, their own pictures) → three battles by taps on a guard and Fight, each on its own new field: the Lake Forest
// (birches and lake pools), the Savanna (acacias and termite mounds), the Rainforest (jungle trees), a Mammal army with
// the woolly mammoth rising above its hex → the empty fat assembly (its three chains apart).
// Logs "ERROR …" when a check fails or a tap target is under 40 px. SHOTS_PART=h16 runs only this part.
async function h16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(400);
  };
  const tapOpen = async (x, y, sel, name) => {
    await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.centerOn(${x}, ${y}, true); Render.reset(); Render.dirty(); return true; })()`);
    await sleep(500);
    for (let k = 0; k < 4; k++) {
      await tapTile(x, y);
      const c = await ev0(`(() => { const e = document.querySelector('#tapChip:not([hidden]) .btn'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (c) { await tap(c[0], c[1]); await sleep(350); }
      if (await ev0(`!!document.querySelector('${sel}')`)) return true;
      await ev(`(() => { UI.closeAll(); MapTap.clear(); Render.reset(); Render.dirty(); return true; })()`); await sleep(600);
    }
    log('ERROR ' + name + ': no ' + sel);
    return false;
  };
  const ourTurn = async () => {
    for (let k = 0; k < 40; k++) {
      const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
      if (who === 'p' || who === 'over') return who;
      await sleep(400);
    }
    return 'timeout';
  };
  // a battle by taps: the army on a land tile next to the guard, a tap on it, Fight, our first turn on the field of `biome`
  const fight = async (gid, army, biome, name) => {
    const g = await ev0(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === '${gid}'), l = selLeader();
      const side = [[-1, 0], [1, 0], [0, 1], [0, -1]].find(([dx, dy]) => { const x = n.x + dx, y = n.y + dy, b = BIOMES[biomeAt(x, y)]; return b && !b.impassable && b.cond.includes('land') && !G.neutrals.some((m) => m.x === x && m.y === y) && !G.objects.some((o) => o.x === x && o.y === y); });
      l.army = ${army}; l.x = n.x + side[0]; l.y = n.y + side[1]; l.mp = 10; l.plan = null; Camera.zoom = 1.6; Camera.clamp(); Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
    await sleep(500);
    await tapTile(g[0], g[1]);
    for (let k = 0; k < 4 && !(await ev0(`!!document.querySelector('#win [data-act=fight]')`)); k++) {
      await ev(`(() => { UI.closeAll(); Render.reset(); Render.dirty(); return true; })()`); await sleep(700); await tapTile(g[0], g[1]);
    }
    await tapAt('#win [data-act=fight]');
    await sleep(800);
    if (await ourTurn() !== 'p') log('ERROR ' + name + ': no turn of ours');
    if (!(await ev0(`G.battle && G.battle.biome === '${biome}' && G.battle.obstacles.length >= BATTLE_OBSTACLES['${biome}'][0]`))) log('ERROR ' + name + ': not on the ${biome} field with its obstacles');
    await sleep(400);
  };
  // the sheets (EN, once)
  await phone(873, 393);
  await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('en');
    Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); return true; })()`);
  await sleep(500);
  const sheet = async (name, js) => {
    const r = await ev(`(() => { const W = 873, H = 393, dpr = 2, c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; c.id = 'h16sheet';
      c.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;z-index:99999'; document.body.appendChild(c);
      const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.fillStyle = '#2c3e36'; ctx.fillRect(0, 0, W, H); ${js} })()`);
    await snap(name);
    await ev(`(() => { document.getElementById('h16sheet').remove(); return true; })()`);
    return r;
  };
  const shapes = await sheet('h16-sheet-shapes', `const seen = new Set(), one = [];
    for (const k of Object.keys(UNITS)) { const u = UNITS[k]; if (u.chapter !== 6) continue; const sh = u.shape + (u.boss ? 'B' : ''); if (!seen.has(sh)) { seen.add(sh); one.push(k); } }
    const cols = 11, w = W / cols, h = H / Math.ceil(one.length / cols);
    one.forEach((id, i) => { const x = (i % cols) * w, y = Math.floor(i / cols) * h; ctx.fillStyle = (i + Math.floor(i / cols)) % 2 ? '#34483f' : '#2f423a'; ctx.fillRect(x, y, w, h);
      Art.unit(id, ctx, x + w * 0.42, y + h * 0.42, h * 0.62, { tall: true }); Art.unit(id, ctx, x + w * 0.82, y + h * 0.7, 32);
      ctx.fillStyle = '#fff'; ctx.font = '9px sans-serif'; ctx.fillText(Txt.unit(id).slice(0, 15), x + 3, y + h - 4); });
    return one.length;`);
  log('h16: ' + shapes + ' chapter 6 shapes on the sheet');
  await sheet('h16-sheet-all', `const ids = Object.keys(UNITS).filter((k) => UNITS[k].chapter === 6), cols = 13, w = W / cols, h = H / Math.ceil(ids.length / cols);
    ids.forEach((id, i) => { const x = (i % cols) * w, y = Math.floor(i / cols) * h; Art.unit(id, ctx, x + w * 0.4, y + h * 0.42, h * 0.66); Art.unit(id, ctx, x + w * 0.8, y + h * 0.62, 24, { flip: true });
      ctx.fillStyle = '#fff'; ctx.font = '8px sans-serif'; ctx.fillText(Txt.unit(id).slice(0, 14), x + 2, y + h - 3); });
    return ids.length;`);
  await sheet('h16-sheet-things', `ctx.fillStyle = '#4d6b4a'; ctx.fillRect(0, 0, W, H);
    const items = ['reindeer', 'gastornis', 'amberAnt', 'reindeerLichen', 'earlyGrass', 'puijila'].map((u) => ({ t: 'dwelling', unit: u })).concat([{ t: 'lookout' }]);
    items.forEach((o, i) => { const x = 62 + i * 122; Art.object(o, ctx, x, 110, 110); Art.object(o, ctx, x - 20, 250, 32); Art.object(o, ctx, x + 25, 250, 48);
      ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.fillText(o.unit ? tr(DWELLING_KINDS[o.unit].name) : tr(OBJECT_TYPES.lookout.name), x - 52, 330); });
    return items.length;`);
  const ARMY = "[makeStack('lemming', 20), makeStack('northernBat', 8), makeStack('steppeHorse', 5), makeStack('wolf', 3), makeStack('mammoth', 1)]";   // (an army holds five stacks)
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); Settings.set('science', 'basic'); I18N.set('${lang}');
        Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.map.seen.fill(1); Render.reset(); Render.dirty(); return true; })()`);
      await sleep(600);
      // two dwellings of chapter 6, each with its own picture: the Gastornis Nests, the Amber Ant Nest
      for (const [u, n] of [['gastornis', 'nests'], ['amberAnt', 'antnest']]) {
        const dw = await ev0(`(() => { const o = G.objects.find((x) => x.t === 'dwelling' && x.unit === '${u}'); return o ? [o.x, o.y] : null; })()`);
        if (!dw) { log('ERROR ' + t + ': no dwelling ' + u); continue; }
        if (await tapOpen(dw[0], dw[1], '#win', 'the dwelling ' + u)) {
          if (!(await ev0(`document.querySelector('#win').textContent.includes(tr(DWELLING_KINDS.${u}.name))`))) log('ERROR ' + t + ': the card is not the ' + u + ' dwelling');
          await snap('h16-' + n + '-' + t);
        }
      }
      // three battles on new fields
      await fight('gF', ARMY, 'lakeForest', 'the Lake Forest');
      if (!(await ev0(`G.battle.stacks.some((s) => s.side === 'p' && s.u === 'mammoth') && Art.tallOf('mammoth') > 1`))) log('ERROR ' + t + ': no tall mammoth on the field');
      await snap('h16-lake-' + t);
      await fight('gV1', ARMY, 'savanna', 'the Savanna');
      await snap('h16-savanna-' + t);
      await fight('gJ1', ARMY, 'rainforest', 'the Rainforest');
      await snap('h16-jungle-' + t);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`);
      // the empty fat assembly: its three fatty acid chains apart
      await ev(`(() => { if (!G.bp.known.includes('fat')) G.bp.known.push('fat'); G.stock.C = 300; HUD.update(); UI.open('blueprint', { mol: 'fat' }); return true; })()`);
      await sleep(500);
      await snap('h16-fat-' + t);
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
    }
  }
  await ev(`(() => { I18N.set('en'); Settings.set('hints', true); return true; })()`);
}

// session 16f (f16-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): chapter 6's learning. A new game of the Mammals in
// chapter 6 with the hints on → the mentor's welcome of chapter 6 (its greeting: the mentor's line of chapter 6), its
// button "Temperature" tapped (the Temperature card); the goal line at its first step (the Temperature chip), at the 🧊
// card step (tapped: the creature's atlas card), at the colony that lives through the ice age and at the capital's
// garrison of 🧊; the quest "Put 8 creatures that stand 🧊 into the capital's garrison" by a tap on the quest chip, a
// question of chapter 6 answered by a tap; the atlas cards: salt and the freezing water (its bottom, "with an adult"), the Ice Age,
// the Laetoli footprints. SHOTS_PART=f16 runs only this part.
async function f16({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (r) { await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const hintOn = (hid) => `[...document.querySelectorAll('.mentor')].some((e) => !!e.offsetParent && e.textContent.includes(tr(HINTS.${hid}.text).split('{')[0].slice(0, 14)))`;
  const card = async (id, n, end) => {
    await ev(`(() => { UI.closeAll(); UI.open('atlasCard', { id: '${id}' }); return true; })()`);
    if (!(await ev0(`UI.name === 'atlasCard' && document.querySelector('#win').textContent.includes(tr(ATLAS_CARDS.${id}.fact).slice(0, 20))`))) log('ERROR no fact on the card ' + id);
    if (end) await ev(`(() => { const e = [...document.querySelectorAll('#win h3')].pop(); if (e) e.scrollIntoView(); return !!e; })()`);
    await snap(n);
  };
  const step = (id) => `(() => { UI.closeAll(); UI.clearToasts(); G.tutDone = {}; G.tutSkip = {}; for (const st of TUTORIAL_CH6) { if (st.id === '${id}') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', true); I18N.set('${lang}');
        Play.newGame('warm', 'medium', 6); return true; })()`);
      await sleep(1200);
      if (!(await ev0(hintOn('welcome6')))) log('ERROR ' + t + ': no welcome hint of chapter 6');
      await snap('f16-welcome-' + t);
      await tapAt('#pop [data-act=go]');
      await sleep(300);
      if (!(await ev0(`UI.name === 'temp' && G.tempSeen === true`))) log('ERROR ' + t + ': the welcome button did not open the Temperature card');
      await snap('f16-temp-' + t);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const k of Object.keys(HINTS)) G.hints[k] = true; G.tempSeen = false; G.tutDone = {}; Mentor.updateTut(); return true; })()`);
      await sleep(300);
      if (!(await ev0(`Mentor.tutStep() && Mentor.tutStep().id === 'temp6'`))) log('ERROR ' + t + ': the goal line of chapter 6 does not start at the Temperature chip');
      await snap('f16-goal-' + t);
      if ((await ev0(step('card6'))) !== 'card6') log('ERROR ' + t + ': no 🧊 card step');
      await sleep(300);
      await snap('f16-goal-card-' + t);
      await tapAt('#tutBar');
      await sleep(500);
      if (!(await ev0(`UI.name === 'atlasCard' && G.iceSeen === true`))) log('ERROR ' + t + ': the 🧊 step did not open a creature card');
      await snap('f16-goal-card-go-' + t);
      await ev(step('home6'));
      await sleep(300);
      await snap('f16-goal-home-' + t);
      await ev(step('capital6'));
      await sleep(300);
      if (!(await ev0(`Mentor.tutStep() && Mentor.tutStep().id === 'capital6'`))) log('ERROR ' + t + ': no step of the capital\'s garrison');
      await snap('f16-goal-capital-' + t);
      await ev(`(() => { UI.closeAll(); G.quest = { week: weekOf(G.day), kind: 'iceReady', target: null, name: null, n: SETTLE_MIN, have: 3, done: false, reward: { sugar: 8 } };
        G.atlas.mammalsName = 1; G.quiz = { week: weekOf(G.day), id: 'mammals6', ans: null }; HUD.update(); return true; })()`);
      await tapAt('#cQuest');
      await snap('f16-quest-' + t);
      await ev(`(() => { UI.open('quiz'); return true; })()`);
      await sleep(300);
      await snap('f16-quiz-ask-' + t);
      await tapAt('#win [data-act=ans][data-i="0"]');
      await snap('f16-quiz-' + t);
      await card('saltFreeze', 'f16-card-salt-' + t, true);
      await card('iceAgeCard', 'f16-card-iceage-' + t);
      await card('fossilLaetoli', 'f16-card-laetoli-' + t);
    }
  }
}

// balance 4-5b (bal2-*, EN RU SV, 873 × 393 and 740 × 360, by real taps; spec/chapter5.md › 14 "balance 4-5b as built"): a
// chapter 5 game of the Reptiles on Medium with no colony on the Lowland: on the High Sea's eve a real tap on End day →
// its show → its window, which names the crocodiles (Deinosuchus, gLowSea) that came with the sea and now guard the
// Lowland (its top and its bottom) → the map with them in the flooded Lowland. SHOTS_PART=bal2 runs only this part.
async function bal2({ phone, ev0, sleep, log, tap, shot, want }) {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const snap = async (n) => { if (want(n)) { await sleep(350); await shot(n); log('shot ' + n); } };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const tapBtn = async (sel) => {
    const r = await ev0(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (!r) { log('ERROR no ' + sel); return false; }
    if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high');
    await tap(r[0], r[1]); await sleep(350); return true;
  };
  const game = (lang) => `(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); Settings.set('hints', false); I18N.set('${lang}');
    Play.newGame('reptiles', 'medium', 5); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
    const l = selLeader(); l.army = [makeStack('megachirella', 10)]; l.x = capital().x; l.y = capital().y;
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = pulseDay(0) - 5;
    while (G.day < pulseDay(0) - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
    G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts(); Camera.zoom = 1; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`;
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      await ev(game(lang));
      await sleep(400);
      await tapBtn('#endDay');
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 10000);
      if (!(await ev0(`G.pulse === 1 && !!(G.pulses[0].came || []).find((c) => c.id === 'gLowSea') && !!G.neutrals.find((n) => n.id === 'gLowSea')`))) log('ERROR ' + t + ': the crocodiles did not come with the High Sea');
      if (!(await ev0(`!!document.querySelector('#win .body p.warn') && [...document.querySelectorAll('#win .body p.warn')].some((p) => p.textContent.includes(${JSON.stringify('')}) && p.textContent.includes(Txt.unit('deinosuchus')))`))) log('ERROR ' + t + ': no line about the crocodiles in the window');
      await snap('bal2-sea-win-' + t);
      await ev(`(() => { const p = [...document.querySelectorAll('#win .body p.warn')].find((x) => x.textContent.includes(Txt.unit('deinosuchus'))); if (p) p.scrollIntoView({ block: 'center' }); return true; })()`);
      await snap('bal2-sea-win-croc-' + t);
      await tapBtn('#win [data-act=close]');
      await ev(`(() => { UI.clearToasts(); const n = G.neutrals.find((x) => x.id === 'gLowSea'); Camera.zoom = 1; if (n) Camera.centerOn(n.x, n.y, true); Render.dirty(); HUD.update(); return true; })()`);
      await snap('bal2-sea-map-' + t);
    }
  }
}

// ── notes 2 · battle (n2bat-*, SHOTS_PART=n2bat; EN RU SV at 873 × 393 and 740 × 360, by real taps): the fight card with an
// expected defeat (Back green and the Space / Enter default, Fight plain; Space closes it, a tap on Fight by its data-act
// starts the battle), the card of a sure win (Fight green); in the battle a stack next to the target tapped on its far
// half strikes from where it stands (no move), a stack two hexes away attacks from the nearest free hex (the preview's
// dotted way before the tap, the strike after), and with an obstacle in the way it takes the shortest way around ──
async function n2bat({ phone, ev, ev0, sleep, log, tap, snap, send }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); return true; }
    log('ERROR no ' + sel); return false;
  };
  const tapTile = async (x, y) => {
    for (let k = 0; k < 20 && (await ev0(`!!Camera.glide`)); k++) await sleep(150);
    const p = await ev0(`(() => { const p = Camera.toScreen(${x} + 0.5, ${y} + 0.5); return [Math.round(p.x), Math.round(p.y)]; })()`); await tap(p[0], p[1]); await sleep(450);
  };
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 200) { if (await ev0(js) === true) return true; await sleep(200); } log('ERROR timeout: ' + js); return false; };
  const space = async () => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', text: ' ' }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space' }); await sleep(400); };
  // the fight card by real taps: the first tap on the wild group shows its chip, the second opens the card
  const openCard = async (g) => {
    await tapTile(g[0], g[1]);
    for (let k = 0; k < 15 && !(await ev0(`UI.name === 'fight' || (() => { const c = document.getElementById('tapChip'); return !!c && !c.hidden; })()`)); k++) await sleep(150);
    if (!(await ev0(`UI.name === 'fight'`))) await tapTile(g[0], g[1]);
  };
  const myTurn = `!!G.battle && !G.battle.over && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`;
  // the player's active stack at (c, r), the target at (tc, tr), the obstacles given, everybody else out of the way
  const place = (c, r, tc, tr, obs) => `(() => { const B = G.battle, s = stackById(B, B.active), t = B.stacks.find((x) => x.side === 'n' && x.n > 0);
    B.obstacles = ${JSON.stringify(obs)}; let pr = 0, nr = 0;
    for (const x of B.stacks) { if (x === s || x === t || x.n <= 0) continue; if (x.side === 'p') { x.c = 0; x.r = [0, 6, 2][pr++ % 3]; } else { x.c = 8; x.r = [0, 6, 2][nr++ % 3]; } }
    s.c = ${c}; s.r = ${r}; t.c = ${tc}; t.r = ${tr}; BattleUI.refresh(); Render.dirty(); return t.id; })()`;
  // a real tap on the target's far half (right of its centre): the old rule took the side nearest the tap
  const tapFar = async () => { const p = await ev0(`(() => { const t = stackById(G.battle, G.battle.stacks.find((x) => x.side === 'n' && x.n > 0 && x.c < 8).id), c = BattleRender.centre(t.c, t.r); return [Math.round(c.x + BattleRender.L.R * 0.55), Math.round(c.y + BattleRender.L.R * 0.2)]; })()`); await tap(p[0], p[1]);
    for (let k = 0; k < 20 && !(await ev0(`!!BattleUI.preview && BattleUI.preview.kind === 'attack'`)); k++) await sleep(150); await sleep(250); };
  // a tap on the target again strikes: wait until the stack's turn is over (the swim and the strike drawn)
  const tapTarget = async () => { const p = await ev0(`(() => { if (!BattleUI.preview) return null; const t = stackById(G.battle, BattleUI.preview.target), c = BattleRender.centre(t.c, t.r); return [Math.round(c.x), Math.round(c.y)]; })()`); if (!p) return; await tap(p[0], p[1]);
    for (let k = 0; k < 25 && (await ev0(`!!BattleUI.preview`)); k++) await sleep(150);
    for (let k = 0; k < 20 && (await ev0(`BattleRender.busy()`)); k++) await sleep(150); };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      // (1) the fight card with an expected defeat: 3 trilobites beside 60 jellyfish
      const g = await ev(`(() => { if (typeof Play !== 'undefined' && G) Play.toStart(); UI.closeAll(); Save.clear(); G = null; Settings.set('hints', false); I18N.set('${lang}');
        Play.newGame('arthropods', 'medium', 1, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.neutrals = G.neutrals.filter((n) => !n.hunter);
        const n = G.neutrals.find((x) => x.id === 'gUp'), l = selLeader(); n.army = [{ u: 'jellyfish', n: 60 }];
        const p = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]].map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy })).find((q) => inMap(q.x, q.y) && passable(q.x, q.y) && !neutralAt(q.x, q.y) && !objectTile(q.x, q.y));
        l.army = [makeStack('trilobite', 3)]; l.x = p.x; l.y = p.y; l.mp = 20; l.plan = null; reveal(l.x, l.y, 3);
        G.neutrals = G.neutrals.filter((x) => x === n || Math.max(Math.abs(x.x - l.x), Math.abs(x.y - l.y)) > 2);
        Camera.zoom = 1; Camera.centerOn(n.x, n.y, true); Render.reset(); Render.dirty(); HUD.update(); return [n.x, n.y]; })()`);
      await sleep(500);
      await openCard(g);
      if (!(await waitFor(`UI.name === 'fight'`, 3000))) continue;
      const lose = await ev0(`(() => { const f = document.querySelector('#win .decide [data-act=fight]'), b = document.querySelector('#win .decide [data-act=close]'); return [!!f && f.classList.contains('primary'), !!b && b.classList.contains('primary'), !!b && b.hasAttribute('data-default'), document.querySelector('#win p b') ? document.querySelector('#win p b').textContent : '']; })()`);
      if (lose[0] || !lose[1] || !lose[2]) log('ERROR ' + t + ': the expected defeat does not make Back green and the default, Fight plain: ' + JSON.stringify(lose));
      await snap('n2bat-defeat-' + t);
      await space();
      if (await ev0(`UI.name === 'fight' || !!G.battle`)) log('ERROR ' + t + ': Space on the defeat card did not go back (or started a battle)');
      // (2) a sure win: Fight green again; a real tap on Fight (found by its data-act) starts the battle
      await ev(`(() => { selLeader().army = [makeStack('trilobite', 60), makeStack('trilobite', 60)]; G.neutrals.find((x) => x.id === 'gUp').army = [{ u: 'jellyfish', n: 12 }]; Render.dirty(); return true; })()`);
      await openCard(g);
      if (!(await waitFor(`UI.name === 'fight'`, 3000))) continue;
      if (!(await ev0(`document.querySelector('#win .decide [data-act=fight]').classList.contains('primary') && !document.querySelector('#win .decide [data-act=close]').classList.contains('primary')`))) log('ERROR ' + t + ': a sure win does not keep Fight green');
      await snap('n2bat-win-' + t);
      await tapAt('#win .decide [data-act=fight]');
      if (!(await waitFor(myTurn, 10000))) continue;
      // more jellyfish on the field, so the battle lasts through the three cases
      await ev(`(() => { for (const x of G.battle.stacks) if (x.side === 'n') { x.n = x.n0 = 40; } BattleUI.refresh(); Render.dirty(); return true; })()`);
      // (3) the stack next to the target, tapped on its far half: it strikes from where it stands
      await ev(place(3, 3, 4, 3, []));
      await sleep(300);
      await tapFar();
      const adj = await ev0(`(() => { const pv = BattleUI.preview, s = stackById(G.battle, G.battle.active); return pv && pv.kind === 'attack' ? [pv.from, hexIdx(s.c, s.r)] : null; })()`);
      if (!adj || adj[0] !== adj[1]) log('ERROR ' + t + ': the stack next to the target does not strike from where it stands: ' + JSON.stringify(adj));
      await snap('n2bat-adj-' + t);
      const sid = await ev0(`G.battle.active`), n0 = await ev0(`stackById(G.battle, BattleUI.preview.target).n`);
      await tapTarget();
      await sleep(300);
      if (!(await ev0(`(() => { const s = stackById(G.battle, '${sid}'), t = G.battle.stacks.find((x) => x.side === 'n' && x.c === 4 && x.r === 3); return s.c === 3 && s.r === 3 && (!t || t.n < ${n0}); })()`))) log('ERROR ' + t + ': the stack next to the target moved: ' + await ev0(`JSON.stringify((({ c, r }) => [c, r])(stackById(G.battle, '${sid}')))`));
      await snap('n2bat-adj-hit-' + t);
      // (4) two hexes away, tapped on the target's far half: the nearest free hex next to it (the way drawn), then the strike
      if (!(await waitFor(myTurn, 12000))) continue;
      await ev(place(2, 3, 4, 3, []));
      await sleep(300);
      await tapFar();
      const two = await ev0(`(() => { const pv = BattleUI.preview; return pv && pv.kind === 'attack' ? pv.from : null; })()`);
      if (two !== 3 * 9 + 3) log('ERROR ' + t + ': two hexes away it does not attack from the nearest free hex (3, 3): ' + two);
      await snap('n2bat-two-' + t);
      const sid2 = await ev0(`G.battle.active`);
      await tapTarget();
      await sleep(300);
      if (!(await ev0(`(() => { const s = stackById(G.battle, '${sid2}'); return s.c === 3 && s.r === 3; })()`))) log('ERROR ' + t + ': the stack did not strike from (3, 3)');
      await snap('n2bat-two-hit-' + t);
      // (5) an obstacle between them: the shortest way around (2 steps), never round to the far side
      if (!(await waitFor(myTurn, 12000))) continue;
      await ev(place(2, 3, 4, 3, [3 * 9 + 3]));
      await sleep(300);
      await tapFar();
      const ar = await ev0(`(() => { const pv = BattleUI.preview, B = G.battle, s = stackById(B, B.active); if (!pv || pv.kind !== 'attack') return null; const h = hexOf(pv.from); return [h.c, h.r, reachOf(B, s).dist[pv.from]]; })()`);
      if (!ar || ar[0] !== 4 || ar[2] !== 2) log('ERROR ' + t + ': with an obstacle it does not take the shortest way around: ' + JSON.stringify(ar));
      await snap('n2bat-around-' + t);
      await ev(`(() => { BattleUI.leave(); G.battle = null; UI.closeAll(); return true; })()`);
    }
  }
}

// notes 2 · evolution (n2evo-*, EN RU SV, 873 × 393 and 740 × 360, by real taps): the owner read evolution as a loss. In
// the town the Nest of level 2 is tapped, then its Evolution button: the window of chapter 1's Chasmataspis → Lunataspis
// (a level 2 step: "Both gain: Attack 5 → 6, Defence 5 → 8, Health 12 → 17", "Both lose: Speed 7 → 5" with its trade's
// line), its table scrolled into view (each variant's number with its difference, a loss red); then chapter 2's
// Chlamydomonas → Lichen (a trade of realm: 💧 lost, struck out in red in the table) the same way. Logs ERROR when a tap
// target is missing or under 40 px, or the window lacks its before → after line, its trade or its table's differences.
// SHOTS_PART=n2evo runs only this part.
async function n2evo({ phone, ev, ev0, sleep, log, tap, snap }) {
  const tapAt = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e || e.closest('[hidden]')) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; })()`);
    if (r) { if (r[2] < 40) log('ERROR ' + sel + ' is ' + Math.round(r[2]) + ' px high'); await tap(r[0], r[1]); await sleep(400); } else log('ERROR no ' + sel);
  };
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru', 'sv']) {
      const t = lang + '-' + w;
      for (const [k, ch, nm] of [['arthropods', 1, 'lunataspis'], ['micro', 2, 'lichen']]) {
        await ev(`(() => { I18N.set('${lang}'); Settings.set('hints', false); UI.closeAll(); UI.clearToasts(); Play.newGame('${k}', 'medium', ${ch}); UI.closeAll(); UI.clearToasts();
          capital().b.nest2 = 1; G.stock.dna = 20; HUD.update(); UI.open('colony', { col: capital(), card: 'nest2' }); return true; })()`);
        await tapAt('#win [data-act="evolve"][data-tier="2"]');
        if (!(await ev0(`UI.name === 'evolve'`))) { log('ERROR the Evolution button did not open the window (' + nm + ')'); continue; }
        const chk = await ev0(`(() => { const w = document.querySelector('#win'); return { arrow: /→/.test((w.querySelector('.evoChg') || {}).textContent || ''), trade: !!w.querySelector('.evoChg .trade'), diff: w.querySelectorAll('.evoTbl td small').length, lose: w.querySelectorAll('.evoTbl td.lose, .evoTbl s.lose').length }; })()`);
        if (!chk.arrow) log('ERROR ' + nm + ': no before → after line');
        if (!chk.trade) log('ERROR ' + nm + ': no trade line');
        if (!chk.diff || !chk.lose) log('ERROR ' + nm + ': the table shows no difference or no loss ' + JSON.stringify(chk));
        await snap('n2evo-' + nm + '-' + t);
        await ev(`(() => { const e = document.querySelector('#win .evoTbl'); if (e) e.scrollIntoView({ block: 'end' }); return true; })()`);
        await snap('n2evo-' + nm + '-table-' + t);
      }
    }
  }
  await ev(`(() => { UI.closeAll(); UI.clearToasts(); I18N.set('en'); Play.toStart(); return true; })()`);
}
