'use strict';

// Kingdoms of Life — the main loop and the flow (docs/code-layout.md: thin). Boots the language, the settings, the
// renderer and the input; shows the start screen (New game, Continue, the Earth screen); wires the map's gestures (a tap plans a path or
// opens a card, a second tap on the same tile goes, a long press opens the tile's biome card, drag and pinch move the
// camera), the tool buttons (End day, the Leader, the Town, the Blueprint Book, the Atlas), the keys (E end day, H next
// Leader, C the Town — the capital's screen from anywhere, B the Blueprint Book, A the Atlas, Esc menu / back, arrows pan,
// + and − zoom, Space / Enter the safe default; Shift + a letter cheats only with ?cheats), the Leader's walk step by
// step (one sim/leader.js step every STEP_MS, animated by render/adventure.js), the game's events turned into toasts
// and pop-ups, and the saves (after every day, on hiding or freezing the page, on closing), the app's updates (core/update.js, only on the start screen). A walk that ends next to a neutral
// opens the confirm card of the battle (or the weak neutral swims away), one that ends on a free settlement site opens
// its card (found a settlement), one that ends in an own colony opens its town screen with the Leader visiting (as in
// HMM3: a Leader enters a town by walking onto it; a tap on a colony elsewhere plans the path there); a path planned through a biome some stacks cannot live in says what it costs and the
// way out; a hunter that swam up to a Leader in the night opens its forced battle; the week's start is one window
// (the mutation of the week, ui/evolution.js); during a battle the taps, the keys and the frames go to ui/battle.js,
// and a game loaded mid-battle goes back into it. Session 5b: a new game picks its mentor (ui/mentor.js: the hints
// after every day, the tutorial line of the first days; session 11e: a pulse of the catastrophe before its end shows on
// the map and opens its window, showPulse); "Await the catastrophe" lets the days pass and stops at the next pulse or a
// hunter's attack; on the catastrophe's day the ice spreads over the map (a tap skips it), then the window of the catastrophe opens, then the result
// (ui/results.js), and End day becomes "Result"; a new atlas card or a settlement lost to the catastrophe is a toast.
// Session 11b: a tap the realm rule refuses (sim/realms.js) draws the path to where the army stops with a red mark at
// the border and says why in one line with one button that fixes it (a second tap walks to the stop); the Lookout
// tree's toast.
// The rules live in sim/, the screens in ui/. There is no frame loop at rest: render/adventure.js draws on demand.

const CHEATS_ON = /[?&]cheats(=|&|$)/.test(location.search);

const Play = (() => {
  let walking = false;
  let nextStepAt = 0;
  const $ = (id) => document.getElementById(id);

  function start() {
    Start.hide();
    UI.closeAll();
    Render.reset();
    const l = selLeader();
    Camera.zoom = isCoarsePointer ? ZOOM_START_PHONE : ZOOM_START;
    Camera.centerOn(l.x, l.y);
    HUD.show(true);
    Render.dirty();
    if (G.battle) BattleUI.resume();
    else if (G.result) UI.open('result');
    else if (!hunterAttack()) Mentor.check();
  }
  // a hunter swam up to a Leader in the night: its battle cannot be put off (sim/hunters.js)
  function hunterAttack() {
    const a = pendingHunterAttack();
    if (!a) return false;
    Camera.centerOn(a.n.x, a.n.y, true);
    UI.open('fight', { n: a.n, forced: true });
    return true;
  }
  // the camera on a tile, with the tap ring (a toast that leads to its place)
  function showTile(x, y) {
    if (BattleUI.on) return;
    UI.closeAll(true);
    Camera.centerOn(x, y, true);
    Render.tapRing(x, y);
  }
  // session 11a: a chapter by number (the Earth screen's chapter start card, Shift+2, Restart the chapter); `opts` (the
  // tools only): { seed, fixedMap } — a seed's map, or the hand-made layout (session 10e, sim/mapgen.js)
  function newGame(kingdom, difficulty, chapter = 1, opts) {
    Save.clear();
    UI.clearToasts();
    newGame0(Object.assign({ kingdom, difficulty, chapter }, opts || {}));
    G.mentor = Mentor.pick();
    Save.save();
    start();
  }
  // sim/state.js's newGame, under another name here (Play.newGame also saves and shows the map)
  function newGame0(opts) { return window.newGame(opts); }
  function continueGame() { if (Save.load()) start(); else Start.show(); }
  function toStart() { stopWalk(); Save.save(); if (BattleUI.on) BattleUI.leave(); HUD.show(false); UI.closeAll(); UI.clearToasts(); Start.show(); }

  // ── walking ──
  function goTo(x, y) {
    const l = selLeader();
    Render.block = null; realmTap = null;
    const p = planPath(l, x, y);
    Render.invalidatePath();
    if (!p) { UI.toast(tr('No way there')); return; }
    if (!p.steps[0].today) { UI.toast(tr('No move points left today: press End day.'), 'warn'); HUD.update(); return; }
    walking = true; nextStepAt = 0;
    Render.dirty();
  }
  function stopWalk() { walking = false; }
  // called by the renderer each frame: one step every STEP_MS
  function onFrame(now) {
    if (BattleUI.on) return BattleUI.onFrame(now);
    if (!walking || !G) return false;
    if (now < nextStepAt) return true;
    const l = selLeader(), fx = l.x, fy = l.y;
    const r = moveStep(l);
    if (r.ok) {
      const jump = r.res && (r.res.kind === 'current' || r.res.kind === 'whirlpool' || (r.res.kind === 'raft' && !!r.res.to));
      if (!jump) Render.step(l, fx, fy);
      if (jump || !Camera.inView(l.x, l.y)) Camera.centerOn(l.x, l.y, true);
      nextStepAt = now + STEP_MS;
      UI.placeToasts();
    }
    if (!r.ok || r.stop) {
      walking = false;
      if (!r.ok && r.tired) UI.toast(tr('No move points left today: press End day.'), 'warn');
      if (r.ok) arrive(l);
    }
    Render.invalidatePath();
    HUD.update();
    return walking;
  }

  // the objects whose card holds a choice or a hiring for the Leader standing on them (session 8a)
  const CHOICE_OBJECTS = ['carcass', 'tidepool', 'dwelling', 'bed'];
  // a walk ended next to a neutral: it offers to join or swims away from a much stronger army, or the battle's confirm
  // card opens
  function arrive(l) {
    const n = zoneAt(l.x, l.y);
    const site = siteAt(l.x, l.y), col = colonyAt(l.x, l.y);
    if (!n && col) { UI.open('colony', { col }); return; }
    if (!n && site && !colonyAt(l.x, l.y)) { UI.open('object', { obj: site }); return; }
    // session 8a: a carcass, a tide pool or a creature dwelling the walk ended on: its card with the choice or the hiring
    const here = objectAt(l.x, l.y);
    if (!n && here && CHOICE_OBJECTS.includes(here.t)) { UI.open('object', { obj: here }); return; }
    if (!n || G.battle) return;
    // a much stronger army: the neutral offers to join (its card: join, fight or let them go), else it swims away
    if (joinOffer(n, l)) { UI.open('fight', { n }); return; }
    if (fleesFrom(n, l)) {
      letFlee(n);
      UI.toast(tr('{unit} swam away: your army is much stronger.', { unit: Txt.unit(n.army[0].u) }), 'good');
      Save.save();
      Render.invalidatePath();
      return;
    }
    UI.open('fight', { n });
  }

  // ── the map's gestures ──
  function tap(x, y) {
    if (!G || Start.visible) return;
    if (BattleUI.on) { if (!UI.isOpen()) BattleUI.tap(x, y); return; }
    if (UI.isOpen()) { UI.closeAll(); return; }
    if (walking) { stopWalk(); return; }
    const t = Camera.toTile(x, y);
    if (!inMap(t.x, t.y)) return;
    Render.tapRing(t.x, t.y);
    if (!isSeen(t.x, t.y)) { UI.toast(tr('Unexplored waters: come closer to see them.')); return; }
    const l = selLeader();
    const lh = leaderAt(t.x, t.y);
    if (lh) {
      if (lh !== l) { G.sel = G.leaders.indexOf(lh); HUD.update(); Render.invalidatePath(); return; }
      // the Leader in a town: the town screen, the Leader visiting (its card is a tap on its portrait there); on an
      // object with a choice or a hiring (session 8a) or a free settlement site: that object's card
      const at = colonyAt(t.x, t.y), ob = objectAt(t.x, t.y);
      if (!at && ob && (CHOICE_OBJECTS.includes(ob.t) && !(ob.t === 'tidepool' && ob.used.includes(l.id)) || ob.t === 'site')) { UI.open('object', { obj: ob }); return; }
      UI.open(at ? 'colony' : 'leader', at ? { col: at } : { l });
      return;
    }
    const n = neutralAt(t.x, t.y);
    if (n) { UI.open(Math.max(Math.abs(l.x - n.x), Math.abs(l.y - n.y)) <= 1 ? 'fight' : 'neutral', { n }); return; }
    const again = l.plan && l.plan.x === t.x && l.plan.y === t.y;
    if (again) { goTo(t.x, t.y); return; }
    // session 11b: a second tap on a tile the realm refused walks to where the path stops
    if (realmTap && realmTap.l === l.id && realmTap.x === t.x && realmTap.y === t.y && realmTap.stop && l.plan) { const s = realmTap.stop, b = realmTap.block; goTo(s.x, s.y); Render.block = b; return; }   // (goTo clears realmTap)
    planTo(t.x, t.y);
  }
  // plans the selected Leader's path to a tile and says what matters about it (a tap, or a realm refusal's way out
  // after it acted): the path through a biome the army cannot live in, the colony's toast, an object's card, or the
  // realm refusal (session 11b, sim/realms.js: the path drawn to where the army stops, a red mark at the border, one
  // line why and one button that fixes it)
  let realmTap = null;
  function planTo(x, y) {
    const l = selLeader(), t = { x, y };
    Render.block = null; realmTap = null;
    if (!G || !inMap(x, y) || !isSeen(x, y)) return;
    const obj = objectAt(t.x, t.y), col = colonyAt(t.x, t.y);
    if (!passable(t.x, t.y)) { UI.open('biome', { x: t.x, y: t.y }); return; }
    const p = planPath(l, t.x, t.y);
    Render.invalidatePath();
    // a colony elsewhere: the path there (a second tap swims in and opens the town); the town itself is the Town button
    if (col) {
      if (!p) { UI.open('colony', { col }); return; }
      UI.toast(tr('The path is drawn: tap the colony again to swim in, or tap here to open it now.'), '', () => UI.open('colony', { col }), 'townPath');
      travelNote(l, p);
      return;
    }
    if (obj) { UI.open('object', { obj }); return; }
    const rb = !p && realmBlock(l, t.x, t.y);
    if (rb) { realmNote(l, rb); return; }
    if (!p) UI.toast(tr('No way there'));
    else travelNote(l, p);
  }
  // the realm refusal on the map: the path to where the army stops, the red end mark, the line and its one button
  function realmNote(l, rb) {
    if (rb.stop) planPath(l, rb.stop.x, rb.stop.y); else l.plan = null;
    Render.invalidatePath();
    Render.block = { l: l.id, x: rb.block.x, y: rb.block.y };
    realmTap = { l: l.id, x: rb.target.x, y: rb.target.y, stop: rb.stop, block: Render.block };
    GameEvents.emit('refused', rb);
    UI.toast(Txt.why(rb), 'warn', rb.go ? () => ColonyUI.go(rb.go) : null, 'realm', rb.go ? ColonyUI.goLabel(rb.go) : null);
  }

  // a path through a biome some stacks of the army cannot live in (spec/evolution.md › Travel): what it costs there and
  // the way out — the Nest whose Evolution gives the condition (a toast that leads to it)
  function travelNote(l, p) {
    const st = p.steps.find((s) => !armyCanLive(l.army, condAt(s.x, s.y)));
    if (!st) return;
    const cond = condAt(st.x, st.y), biome = biomeAt(st.x, st.y), bad = l.army.filter((s) => !canLive(s, cond));
    const k = ECOLOGY_MOVE_MULT[l.skills.ecology || 0];
    let text = tr('{units} cannot live in the {biome} {cond}:', { units: bad.map((s) => Txt.stack(s)).join(', '), biome: Txt.biome(biome), cond: Txt.cond(cond) }) + ' ' +
      (k > 1 ? tr('the way there costs × {k}, and in a battle there they get {s} Speed and {d} Defence.', { k: fmtDec(k), s: '−' + -NOTOL_SPEED, d: '−' + -NOTOL_DEF })
        : tr('in a battle there they get {s} Speed and {d} Defence.', { s: '−' + -NOTOL_SPEED, d: '−' + -NOTOL_DEF }));
    const w = wayToLive(cond);
    if (w && w.kind === 'evolve') text += ' ' + tr('Open the variant in the {b}\'s Evolution.', { b: Txt.building('nest' + w.tier) });
    else if (w) text += ' ' + tr('Hire {unit} in the {b}.', { unit: Txt.stack({ u: w.u, v: w.v }), b: Txt.building('nest' + w.tier) });
    UI.toast(text, 'warn', w ? () => ColonyUI.go(w.kind === 'evolve' ? { kind: 'evolve', tier: w.tier } : { kind: 'build', key: 'nest' + w.tier }) : () => UI.open('biome', { x: st.x, y: st.y }));
  }
  function longPress(x, y) {
    if (!G || Start.visible || BattleUI.on) return;
    const t = Camera.toTile(x, y);
    if (!inMap(t.x, t.y) || !isSeen(t.x, t.y)) return;
    UI.open('biome', { x: t.x, y: t.y });
  }

  function endDay() {
    if (!G || G.battle) return;
    if (G.result) { UI.open('result'); return; }
    stopWalk();
    UI.closeAll();
    const r = window.endDay();
    Save.save();
    if (G.result) { showEnd(); return; }
    // session 11e: a pulse of the catastrophe came tonight (chapter 2): its show on the map, then its window
    if (r.pulse) { showPulse(r.pulse); return; }
    const parts = [];
    for (const k of STOCK_ATOMS) if (r.inc[k]) parts.push('+' + r.inc[k] + '&nbsp;' + Txt.atom(k));
    const made = r.made ? r.made.made : {}, mols = [];
    for (const k in made) if (made[k]) mols.push('+' + made[k] + '&nbsp;' + Txt.molIcon(k));
    UI.toast(tr('Day {n}', { n: r.day }) + (parts.length ? ': ' + parts.join(' ') : '') + (mols.length ? ' · ' + mols.join(' ') : ''));
    // what was short overnight: one line (docs/game-ui.md rule 11), the colony window has the way out
    if (r.made && r.made.short.length) {
      const s0 = r.made.short[0];
      UI.toast(tr('{b} was short of {atoms}.', { b: Txt.building(s0.key), atoms: s0.atoms.map((a) => Txt.atom(a)).join(' ') }) +
        (r.made.short.length > 1 ? ' ' + tr('And {n} more.', { n: r.made.short.length - 1 }) : ''), 'warn');
    }
    HUD.update();
    Render.invalidatePath();
    if (!hunterAttack()) { if (r.made && r.made.short.length) Mentor.shortage(r.made.short[0]); Mentor.check(); }
  }

  // "We are ready": the days left pass at once (spec/world.md › The catastrophe). The hunters keep moving; a hunter that
  // attacks a Leader (its battle cannot be put off) or one that destroyed a settlement stops the wait. No day toasts
  // and no week windows on the way: one line says where it stopped.
  let skipping = false;
  function awaitCat() {
    if (!G || G.battle || G.result) return;
    stopWalk();
    UI.closeAll();
    skipping = true;
    let raid = null, pulse = null;
    try {
      while (!G.result) {
        const r = window.endDay();
        if (!r) break;
        // session 11e: the wait ends at the next pulse of the catastrophe (chapter 2: "The reef dies")
        if (r.pulse) { pulse = r.pulse; break; }
        raid = (r.hunters || []).find((e) => e.kind === 'raid' && e.lost);
        if (raid || pendingHunterAttack()) break;
      }
    } finally { skipping = false; }
    Save.save();
    HUD.update();
    Render.invalidatePath();
    if (G.result) { showEnd(); return; }
    if (pulse) { showPulse(pulse); return; }
    const np = nextPulse();
    UI.toast(tr('The wait stopped on day {n}: {cat} in {d} days.', { n: G.day, cat: catLow(tr(np ? np.name : chapterData().cat.name)), d: np ? np.left : daysLeft() }), 'warn');
    hunterAttack();
  }

  // session 11e: a pulse of the catastrophe before its end (sim/chapter.js pulse): its show on the map (shorter than the
  // end's; a tap skips it), then its window (ui/results.js `pulse`): what changed, and the game goes on
  function showPulse(rec) {
    stopWalk();
    UI.closeAll();
    Render.reset();
    HUD.update();
    ResultsUI.catShow(() => { UI.open('pulse', { k: rec.k }); }, rec);
  }

  // the catastrophe came (sim/chapter.js): the ice spreads over the map (ResultsUI.catShow, a tap skips it), then the
  // changed map under its window, then the result
  function showEnd() {
    stopWalk();
    UI.closeAll();
    Render.reset();
    HUD.update();
    ResultsUI.catShow(() => UI.open('catastrophe'));
  }

  // the Town button (key C): the screen of the colony the selected Leader stands in, else the capital (the town list of
  // HMM3: a town is managed from anywhere; only a Leader standing in it trades creatures with its garrison).
  // Session 15c (the owner's note 20): with several colonies it opens the colonies list (its tabs Economy, Garrisons,
  // Troops; the colony the Leader stands in marked), one colony opens at once
  function openTown() {
    if (!G || G.battle || Start.visible) return;
    if (G.result) { UI.open('result'); return; }
    const l = selLeader(), c = colonyAt(l.x, l.y) || capital();
    if (G.colonies.length > 1) { UI.open('colonies', { col: colonyAt(l.x, l.y) }); return; }
    UI.open('colony', { col: c });
  }

  function nextLeaderBtn() {
    if (!G) return;
    const l = G.leaders.length > 1 ? nextLeader() : selLeader();
    Camera.centerOn(l.x, l.y, true);
    HUD.update(); Render.invalidatePath();
  }

  // ── keys ──
  function key(e) {
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) return;
    if (ResultsUI.catShowing) { ResultsUI.skipCat(); e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (UI.isOpen() ? UI.pressDefault() : Start.visible && Start.pressDefault()) e.preventDefault();
      return;
    }
    if (BattleUI.on && BattleUI.key(e)) { e.preventDefault(); return; }
    if (e.code === 'Escape') {
      if (UI.isOpen()) UI.back(); else if (G && !Start.visible) UI.open('menu');
      return;
    }
    if (!G || Start.visible) return;
    if (e.shiftKey) { if (CHEATS_ON) cheat(e.code); return; }
    if (BattleUI.on) return;
    if (e.ctrlKey || e.altKey || e.metaKey || UI.isOpen()) return;
    const pan = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
    if (pan) { Camera.pan(pan[0] * KEY_PAN_PX, pan[1] * KEY_PAN_PX); Render.dirty(); e.preventDefault(); return; }
    if (e.code === 'KeyE') endDay();
    else if (e.code === 'KeyH') nextLeaderBtn();
    else if (e.code === 'KeyC') openTown();
    else if (e.code === 'KeyB') UI.open('book');
    else if (e.code === 'KeyA') UI.open('atlas');
    else if (e.code === 'KeyT') LayersUI.cycle();
    else if (e.code === 'KeyF' && G.bed) UI.open('fossilMap');
    else if (e.code === 'Equal' || e.code === 'NumpadAdd') { Camera.zoomAt(1.2, Camera.W / 2, Camera.H / 2); Render.dirty(); }
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { Camera.zoomAt(1 / 1.2, Camera.W / 2, Camera.H / 2); Render.dirty(); }
  }

  const CHEATS = { KeyR: 'resources', KeyW: 'nextWeek', KeyM: 'revealMap', KeyL: 'levelUp', KeyK: 'allBlueprints', KeyO: 'oxygen',
    KeyY: 'assembleKnown', KeyB: 'buildAll', KeyC: 'catastrophe', KeyV: 'winBattle', KeyA: 'atlas', Digit1: 'chapter1', Digit2: 'chapter2', Digit3: 'chapter3', Digit4: 'chapter4', Digit5: 'chapter5', Digit6: 'chapter6' };
  function cheat(code) {
    const f = CHEATS[code];
    if (!f) return;
    const was = !!G.result, pulsesSeen = (G.pulses || []).length;
    // Shift+1: chapter 1 from its start (the same kingdom and difficulty), marked as cheated
    // Shift+2 (session 11a): chapter 2 from its start, the same way; Shift+3 (session 12a): chapter 3; Shift+4 (session 13a): chapter 4;
    // Shift+5 (session 14a): chapter 5; Shift+6 (session 16a): chapter 6
    const r = f === 'chapter1' ? (newGame(G.kingdom, G.difficulty, 1), Cheats.mark(), 'Cheat: chapter 1')
      : f === 'chapter2' ? (newGame(G.kingdom, G.difficulty, 2), Cheats.mark(), 'Cheat: chapter 2')
      : f === 'chapter3' ? (newGame(G.kingdom, G.difficulty, 3), Cheats.mark(), 'Cheat: chapter 3')
      : f === 'chapter4' ? (newGame(G.kingdom, G.difficulty, 4), Cheats.mark(), 'Cheat: chapter 4')
      : f === 'chapter5' ? (newGame(G.kingdom, G.difficulty, 5), Cheats.mark(), 'Cheat: chapter 5')
      : f === 'chapter6' ? (newGame(G.kingdom, G.difficulty, 6), Cheats.mark(), 'Cheat: chapter 6') : Cheats[f]();
    const b = $('banner');
    b.textContent = typeof r === 'string' ? tr(r) : tr(r.text, r.params);
    b.hidden = false;
    clearTimeout(b._t); b._t = setTimeout(() => { b.hidden = true; }, BANNER_MS);
    Save.save();
    if (!BattleUI.on) { HUD.update(); Render.reset(); }
    if (G.result && !was) showEnd();
    else if (f === 'catastrophe' && (G.pulses || []).length > pulsesSeen) showPulse(G.pulses[G.pulses.length - 1]);
  }

  return { start, newGame, continueGame, toStart, goTo, tap, longPress, endDay, awaitCat, showEnd, showPulse, nextLeaderBtn, openTown, key, onFrame, arrive, showTile, hunterAttack, planTo,
    get walking() { return walking; }, get skipping() { return skipping; } };
})();

// ---------- the game's events → messages ----------
GameEvents.on('captured', ({ obj }) => {
  const gain = Object.assign({ [obj.atom]: obj.amount }, obj.extra);
  UI.toast(tr('{name} captured: {atoms} a day', { name: tr(obj.name), atoms: Txt.atoms(gain) }), 'good');
});
// a blueprint picked up: a pop-up that leads to its assembly (or to the Blueprint Book when its atoms are short)
// (session 11c: the mentor gives the water blueprint with the first land colony)
// (session 12e: the Master of the Era beaten gives its blueprint, `boss`: sim/chapter.js bossReward)
GameEvents.on('blueprint', ({ mol, mentor, boss }) => {
  const m = MOLECULES[mol], can = canAssemble(mol);
  UI.queue({ html: '<h3>' + (mentor ? tr('A gift from your mentor: the {name} blueprint', { name: Txt.mol(mol) }) : boss ? tr('The reward of the Master of the Era: the {name} blueprint', { name: Txt.mol(mol) }) : tr('Blueprint found: {name}', { name: Txt.mol(mol) })) + '</h3><p class="formula">' + Txt.formula(m.formula) + '</p>' +
    (mentor ? '<p>' + tr('Plants on land need water, and your new colony has little of it.') + '</p>' : '') + '<p>' +
    (m.kind === 'building' ? tr('Assemble it to open the {b}.', { b: Txt.building(m.opens) }) : tr('An artifact for the Leader: {bonus}.', { bonus: tr(m.bonusText) })) + '</p>' +
    (can.ok ? '' : '<p class="warn">' + Txt.why(can) + '</p>') + Mentor.inline('firstBlueprint'),
    // (session 15d, the owner's note 8: the main button is a green Assemble, the closing one a grey Later; Assemble opens
    // the assembly even when atoms are short — it says what is missing there and leads to it)
    btns: '<button class="btn primary" data-act="asm">' + tr('Assemble') + '</button>', ok: { text: tr('Later'), cls: 'btn' },
    actions: { asm: () => UI.open('blueprint', { mol }) } });
  HUD.update();
});
GameEvents.on('visited', ({ res }) => {
  if (!res) return;
  // (session 12c: Charcoal after a fire week; the white-rot fungus near it)
  if (res.kind === 'snow') UI.toast((res.charcoal ? tr('Charcoal gathered: {atoms}', { atoms: Txt.atoms(res.gain) }) : res.humus ? tr('Humus gathered: {atoms}', { atoms: Txt.atoms(res.gain) }) : tr('Marine Snow gathered: {atoms}', { atoms: Txt.atoms(res.gain) })) +
    (res.mult > 1 ? ' · ' + (res.rot ? tr('the white-rot fungus of a colony nearby: × {x}', { x: res.mult }) : tr('the Prototaxites of a land colony nearby: × {x}', { x: res.mult })) : ''), 'good');   // session 11c: Humus; 11d: humusDouble
  // session 10d: a fossil new to the kingdom adds a piece of the fossil map (its toast opens the map)
  else if (res.kind === 'fossil' && res.piece) UI.toast(tr('Fossil studied: +{n} experience and a piece of the fossil map ({k} of {m})', { n: res.exp, k: res.piece.n, m: res.piece.total }), 'good', () => UI.open('fossilMap'));
  else if (res.kind === 'fossil') UI.toast(tr('Fossil studied: +{n} experience', { n: res.exp }), 'good');
  else if (res.kind === 'spring') UI.toast(tr('Gene Spring: +{n} {stat}', { n: res.n, stat: tr(STAT_NAMES[res.stat]) }), 'good');
  else if (res.kind === 'current') UI.toast(tr('The current carried your Leader far away.'));
  else if (res.kind === 'whirlpool') UI.toast(tr('The whirlpool threw your Leader out at its pair.'));
  // session 14d: a drift raft carried the army to the far coast (its day is over), or refused with its one way out
  else if (res.kind === 'raft' && res.to) UI.toast(tr('The raft drifted to the far coast, to the {biome}. The day is over for this Leader.', { biome: Txt.biome(biomeAt(res.to.x, res.to.y)) }), 'good');
  else if (res.kind === 'raft' && res.refused) UI.toast(Txt.why(res.refused), 'warn', res.refused.go ? () => ColonyUI.go(res.refused.go) : null, 'raft', res.refused.go ? ColonyUI.goLabel(res.refused.go) : null);
  else if (res.kind === 'lookout') UI.toast(tr('From the top of the Lookout tree your Leader sees {n} tiles around.', { n: LOOKOUT_SIGHT }), 'good');
});
// session 8a: a neutral joined, a carcass's choice, a tide pool's training, a creature dwelling taken and hired from
GameEvents.on('joined', ({ unit, n }) => UI.toast(tr('{n} {unit} joined your army.', { n, unit: Txt.unit(unit) }), 'good'));
GameEvents.on('carcass', ({ gain, exp }) => UI.toast(gain ? tr('The carcass gave the colony {atoms}.', { atoms: Txt.atoms(gain) }) : tr('Carcass studied: +{n} experience', { n: exp }), 'good'));
GameEvents.on('trained', ({ leader, stat, n }) => UI.toast(tr('{name} trained in the Tide Pool: +{n} {stat}', { name: tr(leader.name), n, stat: tr(STAT_NAMES[stat]) }), 'good'));
GameEvents.on('dwellingTaken', ({ obj }) => UI.toast((DWELLING_KINDS[obj.unit] || {}).divide ? tr('{name} is yours: its cells divide into new {unit} every week.', { name: tr(obj.name), unit: Txt.unit(obj.unit) })
  : tr('{name} are yours: new {unit} bud off every week.', { name: tr(obj.name), unit: Txt.unit(obj.unit) }), 'good'));
GameEvents.on('dwellingHired', ({ unit, n }) => UI.toast(tr('Hired {n} {unit}', { n, unit: Txt.unit(unit) }) + ' — ' + tr('to the army'), 'good'));
GameEvents.on('hired', ({ unit, n, to }) => UI.toast(tr('Hired {n} {unit}', { n, unit: Txt.unit(unit) }) + ' — ' + (to.leader ? tr('to the army') : tr('to the garrison')), 'good'));

GameEvents.on('skill', ({ leader, skill, level }) => UI.toast(tr('{name} learned {skill} {lvl}', { name: tr(leader.name), skill: tr(SKILLS[skill].name), lvl: ['I', 'II', 'III'][level - 1] }), 'good'));
// (session 15b, owner's note 3: +1 Instinct says what it adds: "Moult +6 Health")
GameEvents.on('levelUp', ({ leader, stat }) => UI.toast(tr('{name} reached level {n}: +1 {stat}', { name: tr(leader.name), n: leader.level, stat: tr(STAT_NAMES[stat]) }) + (stat === 'ins' && Txt.insGain(G.kingdom, 1) ? ' (' + Txt.insGain(G.kingdom, 1) + ')' : ''), 'good'));
// a new week: one window (the mutation of the week, the hunters, the neutrals, the breathing)
GameEvents.on('weekStart', (out) => { if (!Play.skipping) EvoUI.weekPopup(out); });
GameEvents.on('evolved', ({ tier, unit, kind }) => UI.toast(tr('Evolution! The {b} raises {unit} now.', { b: Txt.building('nest' + tier), unit: Txt.stack({ u: unit, v: kind }) }), 'good'));
GameEvents.on('settled', ({ colony }) => UI.toast(tr('A settlement in the {biome}: +{n} C a day.', { biome: Txt.biome(biomeAt(colony.x, colony.y)), n: SETTLE_C }), 'good'));
// the hunters' night: each line leads to its place
GameEvents.on('sourceLost', ({ obj }) => UI.toast(tr('A hunter took your {src}: beat it to get it back.', { src: tr(obj.name) }), 'warn', () => Play.showTile(obj.x, obj.y)));
GameEvents.on('hunterRaid', (r) => {
  const where = { biome: Txt.biome(r.biome), unit: Txt.unit(r.unit) };
  if (r.won) UI.toast(tr('Your settlement in the {biome} beat a hunter ({unit}).', where), 'good', () => { const c = colonyById(r.colony); Play.showTile(r.x, r.y); if (c) UI.open('colony', { col: c }); });
  else UI.toast(tr('A hunter ({unit}) destroyed your settlement in the {biome}.', where), 'warn', () => Play.showTile(r.x, r.y));
});

// a new atlas card: one toast that leads to it (ui/atlas.js)
GameEvents.on('atlas', ({ card }) => AtlasUI.onCard(card));
// the catastrophe's settlements lost: one line for all (docs/game-ui.md rule 11) that leads to who survived
let catLost = 0;
GameEvents.on('settlementLost', ({ why }) => {
  // session 11e: a pulse before the end (G.after not set yet) says it in its own window, after its show: no toast
  if (why !== 'catastrophe' || !G.after) return;
  if (!catLost++) setTimeout(() => { UI.toast(tr('The {cat} took {n} settlement.|The {cat} took {n} settlements.', { n: catLost, cat: catLow(tr(chapterData().cat.name)) }), 'warn', () => UI.open('catastrophe')); catLost = 0; }, 0);
});

// ---------- boot ----------
(function boot() {
  I18N.load();
  I18N.buildPickers();
  Settings.load();
  Render.init(document.getElementById('map'));
  Render.onFrame = Play.onFrame;
  Input.attach(Render.canvas);
  Object.assign(Input.handlers, {
    tap: Play.tap,
    longPress: Play.longPress,
    pan: (dx, dy) => { if (G && !Start.visible && !BattleUI.on) { Camera.pan(dx, dy); Render.dirty(); } },
    zoom: (f, x, y) => { if (G && !Start.visible && !BattleUI.on) { Camera.zoomAt(f, x, y); Render.dirty(); } },
    key: Play.key
  });
  const $ = (id) => document.getElementById(id);
  $('endDay').addEventListener('click', Play.endDay);
  $('leaderBtn').addEventListener('click', Play.nextLeaderBtn);
  $('townBtn').addEventListener('click', Play.openTown);
  $('bpBtn').addEventListener('click', () => { if (G) UI.open('book'); });
  $('atlasBtn').addEventListener('click', () => { if (G) UI.open('atlas'); });
  LayersUI.init();
  $('earthBtn').addEventListener('click', () => UI.open('earth'));
  Mentor.init();
  // the toasts on the map keep off the selected Leader (ui/windows.js)
  UI.avoid = () => {
    if (!G || !G.leaders.length) return [];
    const l = selLeader(), p = Camera.toScreen(l.x, l.y), s = Camera.tilePx();
    return [{ left: p.x - s * 0.25, top: p.y - s * 0.5, right: p.x + s * 1.25, bottom: p.y + s * 1.1 }];
  };
  $('hudChips').addEventListener('click', (e) => {
    const m = e.target.closest('[data-mol]');
    if (m) { UI.open('molecule', { k: m.dataset.mol }); return; }
    const b = e.target.closest('.chip');
    if (!b) return;
    const view = { cDay: 'threat', cCat: 'threat', cWx: 'monsoon', cSurv: 'survival', cQuest: 'quest', cFos: 'fossilMap', cStock: 'stock', cMol: 'stock', cO2: 'air', cLight: 'light' }[b.id];
    if (view) UI.open(view);
  });
  $('menuBtn').addEventListener('click', () => UI.open('menu'));
  BattleUI.init();
  I18N.onChange(() => { if (G) { HUD.update(); Render.dirty(); UI.refresh(); } });
  window.addEventListener('resize', () => { Render.resize(); HUD.fit(); UI.placePop(); UI.placeToasts(); });
  // session 11i: a window's body scrolled under a toast: the toast finds its place again (ui/windows.js placeToasts)
  let toastFrame = 0;
  document.addEventListener('scroll', (e) => { if (toastFrame || !e.target.closest || !e.target.closest('#win') || !document.querySelector('#toast .toast')) return; toastFrame = requestAnimationFrame(() => { toastFrame = 0; UI.placeToasts(); }); }, true);
  // saves and the canvas when the page hides and comes back (docs/mobile.md)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (G && !Start.visible) Save.save(); Render.release(); } else Render.restore();
  });
  window.addEventListener('pagehide', () => { if (G && !Start.visible) Save.save(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) Render.restore(); });
  // a phone may freeze a page in the background instead of hiding it (Chrome's page lifecycle)
  document.addEventListener('freeze', () => { if (G && !Start.visible) Save.save(); Render.release(); });
  document.addEventListener('resume', () => Render.restore());
  // a new deploy reloads the page only on the start screen with no window open (docs/pwa.md)
  AppUpdate.watch(() => Start.visible && !UI.isOpen());
  Start.show();
})();
