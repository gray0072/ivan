'use strict';

// Sky Hub — the main loop and the flow: the start menu (a saved airport or a preview map behind it), New game, a
// confirm before a new game overwrites a save, playing, the pause, the big screens (Airlines, Finance: the game stops
// while they are open); the map's gestures (taps build, choose a stand or open a card, drags draw lines, drag a plane
// to a stand or pan, two fingers pan and zoom, the wheel zooms) and the keys (Space, 1–4, B, N, R, A, F, S, D, Q, T, Esc,
// the arrows, Shift+letter cheats through sim/cheats.js); the autosave every few seconds, when hidden and on
// pagehide; the game's events turned into banners and the night report (session 3's people and systems news come
// from ui/people.js); the screens Airlines, Money (`finance`), Services (round 7 · group В: the Ops centre and the Departments, the 👷 button and S),
// the Grand programmes and the people's cards (a pair of chief candidates, a union's talks). Each frame: Month.update(dt), the HUD, the
// tray, the map modes, the sounds, the map (render/map.js) with the traffic, the ghost (ui/placing.js) and the plane
// being dragged (ui/tray.js). Session 4: the Development screen (D, or the rank in the HUD), the new rank's card, the
// owner's ask line, the pause's Saves, the bankruptcy screen when the owner fires the director (or a saved
// game that is over) with the way back from a checkpoint or a new start, and the weather's, the events', the town's
// and Safety's news. Session 5: How to play as its own screen (from the start menu and the pause), the pause's Pace
// (the pace now and the speed to go on at) and the First-game hints switch, the hints (ui/hints.js) every frame, the
// ambience silenced when the page hides. The cost of a frame (2026-12-17, spec/code.md › "The frame loop's cost"): a phone runs
// at most FPS_PHONE frames a second (FPS_GESTURE while touched), the map at ⏸ is redrawn only for the hands and at
// MAP_PAUSED_MS, the HUD is written at HUD_REFRESH_MS, the autosave runs every AUTOSAVE_SECONDS; ?perf shows the frame meter
// (ui/perfmeter.js). The rules live in sim/, the screens in ui/.

let state = 'menu';       // 'menu' | 'newGame' | 'confirm' | 'playing' | 'paused' | 'screen'
let preview = false;      // the game on screen is only the menu's background (never saved)
let lastSpeed = SPEED_DEFAULT;
let saveT = 0;
// a new game waits, paused, until the first building is placed or a speed key pressed: the player reads the first hint
// instead of watching the days and the money run (the pace chip in the HUD says so: Month.waitWhy). Round 7 · group G: it used to
// end at the first tool picked, and a tool put back while browsing the tabs let the clock run (05:00 → 09:32 with nothing built)
let startHold = false;
function holdStart(on) { startHold = on; run.startHold = on; }
// the Shift+letter cheats (sim/cheats.js) answer only in a page opened with ?cheats (the console's Cheats.* always work):
// a stray Shift+N must not skip a month and mark a real game as cheated
const CHEATS_ON = /[?&]cheats(=|&|$)/.test(location.search);

const $ = (id) => document.getElementById(id);

// ---------- the camera on an airport ----------
function focusCamera() {
  const zoom = isCoarsePointer ? ZOOM_START_PHONE : ZOOM_START;
  const P = game.plot;
  const built = game.buildings.filter((b) => b.type !== 'runway');
  if (built.length) {
    const u = built.reduce((s, b) => s + b.x + b.w / 2, 0) / built.length, v = built.reduce((s, b) => s + b.y + b.h / 2, 0) / built.length;
    Iso.centerOn(u, v, zoom);
  } else {
    // a new airport: the whole start plot in the free part of the screen (between the HUD and the build bar), as far
    // as the floor zoom lets it
    const span = P.w + P.h, freeH = Math.max(120, Iso.H - CAM_TOP_PX - CAM_BOTTOM_PX), freeW = Iso.W * 0.94;
    const fit = Math.min(freeW / (span * TILE_HW), freeH / (span * TILE_HH));
    const z = clamp(fit, isCoarsePointer ? ZOOM_FIT_PLOT_PHONE : ZOOM_FIT_PLOT_MIN, zoom);
    Iso.centerOn(P.x + P.w / 2, P.y + P.h / 2, z);
    Iso.cam.y += (CAM_BOTTOM_PX - CAM_TOP_PX) / 2 / Iso.cam.zoom;      // the plot centred in the free part, not in the whole screen
    Iso.clampCam();
  }
}
function showGame() {
  Ground.reset(); Surround.reset();
  Iso.clearSprites();
  Traffic.clear();
  Tray.reset();
  BuildBar.build();
  focusCamera();
}

// ---------- the map's gestures ----------
Object.assign(Input.handlers, {
  hover(x, y) { Placing.onHover(x, y); },
  tap(x, y, touch) {
    if (state !== 'playing') return;
    ensureAudio();
    if (Placing.onTap(x, y, touch)) return;
    if (Tray.onMapTap(x, y)) return;
    // an aircraft: choose its stand when it waits for one, else its card
    const f = !BuildBar.tool && Traffic.pick(x, y);
    if (f) {
      const k = game.day.tasks.find((q) => q.kind === 'stand' && q.target === f.id);
      if (k) Tray.tapTask(k.id); else { Cards.openFlight(f); Sfx.click(); }
      return;
    }
    const t = Iso.tileAt(x, y);
    const b = t && buildingAt(t.x, t.y);
    if (b) { Cards.open(b); Sfx.click(); } else Cards.close();
  },
  longPress(x, y) {
    if (state !== 'playing') return;
    const t = Iso.tileAt(x, y), b = t && buildingAt(t.x, t.y);
    if (b) { Cards.open(b); Sfx.click(); }
  },
  dragStart(x, y, touch) {
    if (state !== 'playing') return 'pan';
    // a plane that still needs a stand, picked up off the map
    if (!BuildBar.tool) { const f = Traffic.pick(x, y); if (f && Tray.beginDrag(f, x, y)) return 'line'; }
    return Placing.onDragStart(x, y, touch);
  },
  dragMove(x, y) { if (Tray.dragging) Tray.moveDrag(x, y); else Placing.onDragMove(x, y); },
  dragEnd(x, y) { ensureAudio(); if (Tray.dragging) Tray.endDrag(x, y); else Placing.onDragEnd(); },
  cancel() { if (Tray.dragging) Tray.cancel(); else Placing.onCancel(); },
  pan(dx, dy) { if (state === 'playing' || state === 'menu') Iso.panBy(dx, dy); },
  zoom(f, x, y) { if (state === 'playing') Iso.zoomAt(f, x, y); },
  key: onKey
});

// ---------- the keyboard (by e.code, so a Russian layout works the same) ----------
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function setSpeed(i) {
  if (i > 0 && startHold) holdStart(false);
  Month.setSpeed(i);
  if (run.speed) lastSpeed = run.speed;
}
// a speed or Space pressed by the player: also lets the clock run while a tool is in hand (Month.held)
function userSpeed(i) {
  if (Month.held() && i > 0) run.holdOff = true;
  run.speedBack = null;     // (round 9) the player's own speed: the one before a task does not come back over it
  setSpeed(i);
}
function onKey(e) {
  if (Screens.current) {
    if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Escape') return;
    if (state === 'screen' && !e.ctrlKey && !e.metaKey && !e.altKey && ((e.code === 'KeyA' && Screens.current === 'airlines') || (e.code === 'KeyF' && Screens.current === 'finance') ||
      (e.code === 'KeyD' && Screens.current === 'development') || (e.code === 'KeyS' && Screens.current === 'services'))) { closeScreen(); return; }
    if (ARROWS[e.code]) { e.preventDefault(); Screens.moveFocus(...ARROWS[e.code]); }
    else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); Screens.pressDefault(); }
    else if (e.code === 'Escape') {
      if (Screens.current === 'help') helpBack();
      else if (state === 'paused' && Screens.current === 'saves') Screens.show('pause');
      else if (state === 'paused') resume();
      else if (state === 'screen' && Screens.current === 'bankrupt') return;
      else if (state === 'screen' && Screens.current === 'people') PeopleUI.back();
      else if (state === 'screen') closeScreen();
      else if (state === 'newGame') $('ngBack').click();
      else if (state === 'confirm') $('confirmNo').click();
    }
    return;
  }
  if (state !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
  // round 3 · U3: the night report's card answers Enter and Space (its Continue); the time keeps whatever it was doing
  if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.shiftKey && NightReport.visible) { e.preventDefault(); NightReport.dismiss(); return; }
  if (e.shiftKey) {
    const text = CHEATS_ON ? Cheats.byKey(e) : null;
    if (text) { e.preventDefault(); BuildBar.refresh(); Cards.refresh(); }
    return;
  }
  if (ARROWS[e.code]) { e.preventDefault(); return; }
  switch (e.code) {
    case 'Enter': case 'NumpadEnter':
      // the answer ✔ to a costly purchase (or a ghost) that waits for it
      if (Placing.confirmable) { e.preventDefault(); Placing.confirm(); }
      return;
    case 'Escape':
      if (Placing.busy) Placing.clear();
      else if (Tray.cancel()) return;
      else if (BuildBar.tool) BuildBar.pick(null);
      else if (Cards.building) Cards.close();
      else pauseGame();
      return;
    case 'Space':
      e.preventDefault();
      // while the clock waits for the builder, Space is the ▶: it lets the clock run, it does not pause
      if (Month.held()) userSpeed(run.speed || lastSpeed || SPEED_DEFAULT);
      else setSpeed(run.speed ? 0 : lastSpeed || SPEED_DEFAULT);
      return;
    case 'Digit1': case 'Numpad1': userSpeed(1); return;
    case 'Digit2': case 'Numpad2': userSpeed(2); return;
    case 'Digit3': case 'Numpad3': userSpeed(3); return;
    case 'Digit4': case 'Numpad4': userSpeed(4); return;
    case 'KeyB': BuildBar.toggle(); return;
    case 'KeyN': MapModes.set('noise'); return;
    case 'KeyR': MapModes.toggleRoofless(); return;
    case 'KeyQ': Tray.oldest(); return;
    case 'KeyA': openScreen('airlines'); return;
    case 'KeyF': openScreen('finance'); return;
    case 'KeyD': openScreen('development'); return;
    case 'KeyS': if (ServicesScreen.shown()) openScreen('services'); return;
    case 'KeyT': Placing.rotate(); return;
  }
}
function panKeys(dt) {
  let dx = 0, dy = 0;
  for (const code in ARROWS) if (Input.keys[code]) { dx += ARROWS[code][0]; dy += ARROWS[code][1]; }
  if (dx || dy) Iso.panBy(-dx * PAN_KEY_SPEED * dt, -dy * PAN_KEY_SPEED * dt);
}
// the big screens: the game stops while one is open
// opts (Money, 'finance'): { focus: 'loan' }; (Services) { dom: a service's row to unfold and scroll to, step: the step of its ladder to pick };
// (Development) { fold: 'lock4' — a fold to open and scroll to (the build bar's chip of later ranks) }. Round 7 · group В: the Finance screen's tabs are
// gone — an old call with { tab: 'ops' | 'depts' } opens the Services screen, { focus: 'prog' } the Grand programmes
function openScreen(name, opts) {
  if (state !== 'playing' && state !== 'screen') return;
  ensureAudio();
  Input.reset();
  Placing.clear();
  Tray.cancel();
  Hud.closePop();           // round 3 · U2
  if (name === 'finance' && opts && (opts.tab === 'ops' || opts.tab === 'depts')) { name = 'services'; opts = opts.dom ? { dom: opts.dom, step: opts.step } : null; }
  if (name === 'finance' && opts && opts.focus === 'prog') { name = 'programmes'; opts = null; }
  state = 'screen';
  Screens.show(name);
  if (name === 'airlines') AirlinesScreen.open();
  else if (name === 'people') PeopleUI.open();
  else if (name === 'development') Development.open(opts);
  else if (name === 'rank') RankCard.open();
  else if (name === 'changes') ChangesCard.open();
  else if (name === 'services') ServicesScreen.open(opts);
  else if (name === 'programmes') ProgrammesUI.open();
  else FinanceScreen.open(opts);
  Sfx.click();
}
function closeScreen() {
  if (state !== 'screen') return;
  state = 'playing';
  Screens.hide();
  Sfx.click();
}


// ---------- the flow ----------
// a save the browser refuses (the storage full or blocked) is said once, until one works again
let saveFailed = false;
function save() {
  if (!game || preview) return;
  const t0 = performance.now(), ok = Store.saveGame(game);
  PerfMeter.save(performance.now() - t0);
  if (ok) { saveFailed = false; return; }
  if (!saveFailed) { saveFailed = true; Hud.banner('⚠️ ' + tr('Progress cannot be saved: the browser storage is full or blocked')); }
}
function setPlayingUi(on) {
  Hud.setVisible(on);
  BuildBar.visible = on;
  if (!on) { Cards.close(); Placing.clear(); BuildBar.pick(null); Tray.cancel(); NightReport.hide(); $('tip').style.display = 'none'; $('modeMenu').hidden = true; }
  else MapModes.sync();
}
function startPlaying() {
  state = 'playing';
  Screens.hide();
  setPlayingUi(true);
  BuildBar.refresh();
  ensureAudio();
  enterFullscreen();
}
function continueGame() {
  holdStart(false);
  const saved = Store.loadGame();
  if (!saved) { Screens.renderMenu(); return; }
  if (preview || !game || game !== saved) { setGame(saved); showGame(); }
  preview = false;
  setSpeed(0);              // a continued game waits, paused, at the moment it was left
  if (game.over) { showBankrupt(); return; }
  startPlaying();
  Hints.start();
  // (round 9 · 36) a game left before its first building goes on as a new one does: the start hold, the Terminals tab, the same banner
  if (!game.buildings.length) {
    holdStart(true);
    BuildBar.setTab('terminals');
    Hud.banner(tr('Start with a terminal: pick the domestic terminal below'));
    return;
  }
  Hud.banner(tr('⏸ Paused where you left off: press ▶ or Space'));
}
function askNew() {
  ensureAudio();
  const saved = Store.loadGame();
  if (saved) { state = 'confirm'; Screens.confirmNew(saved); return; }
  // an unreadable save would be overwritten by the new game's first autosave: ask, with a way to keep a copy
  if (Store.unreadableGame() && !Store.hasCopy()) { state = 'confirm'; Screens.confirmNew(null); return; }
  openNewGame();
}
function openNewGame() {
  state = 'newGame';
  NewGame.open();
  Screens.show('newGame');
}
NewGame.onStart = (o) => {
  newGame(o);
  preview = false;
  Iso.setLow(false);        // a hitch of the menu must not leave the new game in the simple drawing (showGame redraws the caches)
  slowT = 0; goodT = 0;
  showGame();
  Month.setSpeed(0);
  lastSpeed = SPEED_DEFAULT;
  run.speedBack = null;
  MapModes.reset();
  save();
  startPlaying();
  holdStart(true);
  Hints.start();
  // (round 7 · group G) the guide's first step is the terminal: the banner says so and the bar opens on its tab (it said "a runway and a terminal" over the Runways tab)
  BuildBar.setTab('terminals');
  Hud.banner(tr('Start with a terminal: pick the domestic terminal below'));
};
NewGame.onCancel = () => { state = 'menu'; Screens.show('menu'); };
function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  Hud.closePop();           // round 3 · U2
  Input.reset();
  Placing.clear();
  save();
  Screens.show('pause');
}
function resume() {
  state = 'playing';
  Screens.hide();
  ensureAudio();
  enterFullscreen();
}
// the owner fired the director: the bankruptcy screen (no way back to the map but a checkpoint or a new start)
function showBankrupt() {
  if (!game || !game.over || preview) return;
  Input.reset();
  Placing.clear();
  Tray.cancel();
  setPlayingUi(true);
  NightReport.hide();       // the night's card must not hang over the screen of the owner's decision
  state = 'screen';
  Screens.show('bankrupt');
  CheckpointsUI.openBankrupt();
  save();
}
CheckpointsUI.onRestored = (c) => {
  preview = false;
  NightReport.hide();
  showGame();
  MapModes.reset();
  setSpeed(0);
  startPlaying();
  Hints.start();
  save();
  Hud.banner('💾 ' + tr('Checkpoint loaded: {what}. Press ▶ or Space', { what: c ? CheckpointsUI.title(c).replace(/^\S+ /, '') : '' }));
};
CheckpointsUI.onStartOver = () => { setPlayingUi(false); openNewGame(); };
function toMenu() {
  holdStart(false);
  save();
  state = 'menu';
  setPlayingUi(false);
  Screens.show('menu');
}

// How to play: its own screen over the start menu or the pause, Back (or Esc) returns there
let helpFrom = 'menu';
function openHelp() { helpFrom = Screens.current === 'pause' ? 'pause' : 'menu'; Screens.show('help'); Sfx.click(); }
function helpBack() { Screens.show(helpFrom); Sfx.click(); }

// ---------- the buttons ----------
$('continueBtn').addEventListener('click', continueGame);
$('newBtn').addEventListener('click', askNew);
$('helpBtn').addEventListener('click', openHelp);
$('pauseHelpBtn').addEventListener('click', openHelp);
$('helpBack').addEventListener('click', helpBack);
$('helpBack2').addEventListener('click', helpBack);
// the pause's Pace: the speed the game goes on at after Continue
$('pauseSpeeds').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pspeed]');
  if (!b) return;
  setSpeed(+b.dataset.pspeed);
  Screens.renderPause();
  Sfx.click();
});
$('resumeBtn').addEventListener('click', resume);
$('pauseMenuBtn').addEventListener('click', toMenu);
$('savesBtn').addEventListener('click', () => { CheckpointsUI.openSaves(); Sfx.click(); });
$('rankChip').addEventListener('click', () => openScreen('development'));
$('confirmYes').addEventListener('click', openNewGame);
$('confirmNo').addEventListener('click', () => { state = 'menu'; Screens.show('menu'); });
$('pauseBtn').addEventListener('click', pauseGame);
$('moneyChip').addEventListener('click', () => openScreen('finance'));
$('airlinesBtn').addEventListener('click', () => openScreen('airlines'));
$('servicesBtn').addEventListener('click', () => openScreen('services'));
// the red badge: the Services screen (at the service on strike or down), or — when only a long queue is in it — the terminal whose queue it is
$('alertChip').addEventListener('click', () => {
  const go = $('alertChip').dataset.go || 'ops', b = go.indexOf('terminal:') === 0 && run.byId.get(+go.slice(9));
  if (b) Cards.open(b); else if (go.indexOf('meter:') === 0) Hud.showMeter(go.slice(6)); else openScreen('services', go.indexOf('ops:') === 0 ? { dom: go.slice(4) } : null);   // (round 7 · К) a Safety closure: the meters' pop-up
});
// (round 7 · З) the curfew's chip shows the noise map: the houses whose neighbours closed the nights
$('curfewChip').addEventListener('click', () => { if (MapModes.mode !== 'noise') MapModes.set('noise'); else Sfx.click(); });
document.querySelectorAll('#speeds button').forEach((b) => b.addEventListener('click', () => { userSpeed(+b.dataset.speed); Sfx.click(); }));
BuildBar.onPick = (t) => { Placing.picked(t); if (t) { Month.toolPicked(); Cards.close(); } };
// (round 7 · group G) the first thing built ends the start's pause (the clock still waits while the tool stays in hand: Month.held)
function endStartHold() { if (startHold && !preview && state === 'playing') setSpeed(lastSpeed || SPEED_DEFAULT); }
GameEvents.on('lineBuilt', endStartHold);

// ---------- what the logic reports ----------
GameEvents.on('cantBuild', (e) => {
  if (state !== 'playing' || !e.reason) return;
  // a refusal for money says how much is short and what the bank would lend (track C), the first time with the Finance hint
  if (e.short > 0) { Hud.banner(lackText(e.short, true, e.cost)); Hints.poor(e.short); } else Hud.banner(Lacks.text({ ok: false, reason: e.reason, detail: e.detail }, { price: false }));
  // refused by the runway's strip or approach zone (one tile or many: e.reason is the plain text, e.detail has the count):
  // the first time, how to make room (move the runway)
  if (e.reason === tr('Runway safety strip: nothing may stand here') || e.reason === tr('Approach zone: nothing tall here')) Hints.strip();
});
GameEvents.on('cheat', (e) => Hud.banner('🧪 ' + e.text));
GameEvents.on('night', (e) => { if (!preview) { Hud.clearBanner(); if (Screens.current !== 'bankrupt') NightReport.show(e.report); save(); moveTonight(); } });
// the card's "Move tonight": the night stops the clock and puts the building in hand
function moveTonight() {
  const id = run.moveTonight;
  run.moveTonight = null;
  const b = id && run.byId.get(id);
  if (!b || state !== 'playing' || game.over || moveBlock(b)) return;
  setSpeed(0);
  Placing.startMove(b);
  Hud.banner('🌙 ' + tr('The game is stopped for the move: pick a new place · Esc cancels · then press ▶ or Space'));
}
GameEvents.on('loan', (e) => { if (live() && state === 'playing') Hud.banner(e.delta > 0 ? tr('Loan taken: +{money}', { money: fmtMoney(e.delta) }) : tr('Loan repaid: {money}', { money: fmtMoney(-e.delta) })); });
GameEvents.on('brandOpened', () => { Cards.refresh(); });
GameEvents.on('placed', (e) => {
  endStartHold();
  if (!(e.nights > 0)) return;
  const name = bTitle(e.b);
  Hud.banner('🏗️ ' + (e.nights === 1 ? tr('{name}: ready tomorrow night', { name }) : tr('{name}: ready in {n} nights', { name, n: e.nights })));
});
GameEvents.on('bankrupt', () => { if (!preview) setTimeout(showBankrupt, 400); });
GameEvents.on('landBought', (e) => { if (e.count) Hud.banner(tr('Land bought: {n} tile for {money}|Land bought: {n} tiles for {money}', { n: e.count, money: fmtMoney(e.cost) })); });
GameEvents.on('bulldozed', (e) => { if (e.count && e.refund) Hud.banner(tr('Cleared: {money} back', { money: fmtMoney(e.refund) })); });

// ---------- the page hidden, frozen, shown (round 6 · group 4: on a phone the picture went grey after a few switches to another
// app and back; the story is in render/iso.js › "the main canvas") ----------
// Hidden (visibilitychange, pagehide, freeze): the game pauses and saves, the sounds stop and the audio context is paused,
// the frame loop stops, on a phone every drawing cache is released (Iso.pageHidden). Shown (visibilitychange, pageshow,
// resume): the map canvas is made good again — a dead one is replaced — the audio wakes, the map is drawn at once and the
// loop starts again, ONE loop (the old frame request is cancelled first). Each event may come more than once, and some come
// in pairs (visibilitychange + pagehide); a second one does nothing.
let asleep = false;
function onHidden() {
  if (!asleep) {
    asleep = true;
    Ambience.silence();
    suspendAudio();
    if (state === 'playing') pauseGame();
    else save();
  }
  Iso.pageHidden();
  stopLoop();
}
function onShown() {
  if (document.hidden) return;
  if (asleep) {
    asleep = false;
    Iso.pageShown();
    wakeAudio();
    Input.reset();
    mapAt = 0; coverAt = 0; mapState = '';
  }
  startLoop();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) onHidden(); else onShown(); });
window.addEventListener('pagehide', () => { save(); onHidden(); });
window.addEventListener('pageshow', onShown);
document.addEventListener('freeze', onHidden);
document.addEventListener('resume', onShown);

// ---------- the main loop ----------
// (perf, 2026-12-17) the hands: the last touch, click, key or wheel. While they are busy (GESTURE_MS after it, or an arrow
// key held) a phone runs at FPS_GESTURE instead of FPS_PHONE, the map is redrawn every frame at ⏸ and the HUD is written at once
let inputAt = 0;
for (const name of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown']) window.addEventListener(name, () => { inputAt = performance.now(); }, { capture: true, passive: true });
function handsBusy(now) {
  if (now - inputAt < GESTURE_MS) return true;
  for (const code in ARROWS) if (Input.keys[code]) return true;
  return false;
}
// the shortest time between two frames run (0: every frame the screen asks for — a desktop)
function frameCapMs(now) { return isCoarsePointer ? 1000 / (handsBusy(now) ? FPS_GESTURE : FPS_PHONE) : 0; }
let lastT = performance.now(), uiT = 0, slowT = 0, hudAt = 0;
// the simpler drawing and the way back: the map's drawing cost (ms, smoothed), how long it has been cheap, how often
// the game went simple (each time it waits twice as long to go back)
let drawMs = 0, goodT = 0, lowTimes = 0;
const fullDpr = () => Math.min(window.devicePixelRatio || 1, isCoarsePointer ? DPR_MAX_PHONE : DPR_MAX);
function setLowDraw(on) { Iso.setLow(on); Ground.reset(); Surround.reset(); Iso.clearSprites(); slowT = 0; goodT = 0; }
// the map is not drawn when nobody sees it: under a screen that covers it not at all, under the menu, the pause or a
// narrower screen at MAP_IDLE_MS; the first frame of a state, and every frame of playing, always
let mapAt = 0, mapState = '', coverAt = 0, covered = false;
function panelCovers() {
  const p = document.querySelector('#overlay > .panel:not([hidden])');
  if (!p) return false;
  const r = p.getBoundingClientRect();
  return r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9;
}
function mapDue(now) {
  if (state !== mapState) { mapState = state; mapAt = 0; coverAt = 0; }
  if (state === 'playing') {
    // (perf) at ⏸ nothing on the map moves: it follows the hands at once and is otherwise redrawn at MAP_PAUSED_MS (it was
    // redrawn every frame, and a paused game cost as much as a running one)
    if (run.speed > 0 || !mapAt || handsBusy(now) || now - mapAt >= MAP_PAUSED_MS) { mapAt = now; return true; }
    return false;
  }
  if (now - coverAt > 250) { coverAt = now; covered = panelCovers(); }
  if (covered && mapAt) return false;
  if (now - mapAt < MAP_IDLE_MS) return false;
  mapAt = now;
  return true;
}
window.addEventListener('resize', () => { mapAt = 0; coverAt = 0; });
// the frame loop: always ONE pending frame request (rafId); stopLoop / startLoop cancel before they request, and a watchdog
// starts the loop again when a visible page has had no frame for LOOP_WATCH_MS (a phone that does not resume it)
let rafId = 0, lastFrameAt = performance.now();
function startLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  lastT = performance.now();
  lastFrameAt = lastT;
  rafId = requestAnimationFrame(loop);
}
function stopLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
}
function loop(now) {
  rafId = requestAnimationFrame(loop);
  lastFrameAt = performance.now();
  PerfMeter.request(now);
  // (perf) a phone runs at most FPS_PHONE frames a second (FPS_GESTURE while the hands are busy): a 90 or 120 Hz screen
  // asked for 90–120, each a whole map. A skipped request does nothing, the next frame's dt covers the time
  const capMs = frameCapMs(now);
  if (capMs && now - lastT < capMs - FRAME_CAP_SLACK_MS) return;
  const t0 = lastFrameAt;
  const raw = Math.max(0, now - lastT) / 1000;
  const dt = Math.min(0.1, raw);
  lastT = now;
  // a weak device: frames slow for a while → fewer pixels; and back to full once the drawing would be cheap enough
  // (a gap of more than FRAME_GAP_MAX_S is a page that was hidden or frozen, not a slow frame; with a frame cap a frame is
  // slow only well past the capped frame time: a 33 ms frame at 30 fps turned the simple drawing on)
  const slowMs = capMs ? Math.max(SLOW_FRAME_MS, capMs * SLOW_FRAME_CAP_K) : SLOW_FRAME_MS;
  if (raw > FRAME_GAP_MAX_S) { /* not counted */ }
  else if (!Iso.low) {
    slowT = raw * 1000 > slowMs ? slowT + raw : Math.max(0, slowT - raw);
    if (slowT > SLOW_FRAMES_S && state === 'playing') { setLowDraw(true); lowTimes++; }
  } else if (state === 'playing') {
    const f = fullDpr();
    goodT = drawMs * f * f < LOW_BACK_MS ? goodT + raw : 0;
    if (goodT > LOW_BACK_S * Math.pow(2, Math.min(lowTimes - 1, LOW_BACK_TIMES))) setLowDraw(false);
  }
  if (state === 'playing') {
    // the clock waits for a first-time builder with a tool, a ghost or a drag in hand (sim/month.js held)
    Month.hand(!preview && (!!BuildBar.tool || Placing.busy || Placing.lately));
    Month.update(dt);
    panKeys(dt);
    saveT += dt;
    if (saveT > AUTOSAVE_SECONDS) { saveT = 0; save(); }
  }
  if (state === 'playing' || state === 'paused' || state === 'screen') {
    // (perf) the HUD walks the meters, the alerts and the wind for every write: four times a second, and at once after the hands
    const hn = performance.now();
    if (hn - hudAt >= HUD_REFRESH_MS || inputAt > hudAt) { hudAt = hn; Hud.update(); }
    uiT += dt;
    if (uiT > 0.3) { uiT = 0; BuildBar.refresh(); Cards.refresh(); if (MapModes.mode === 'noise') Hud.noiseLegend(true); }
  }
  const inGame = state === 'playing' || state === 'paused' || state === 'screen';
  if (inGame && !preview) BuildBar.auto(state === 'screen' || !!Cards.building || !!Cards.flight);   // (round 7 · Д+Е) a phone folds the bar under a card or a screen
  Tray.update(inGame && !preview);
  MapModes.update(inGame && !preview);
  AirlinesScreen.updateNotice(state === 'playing' && !preview);
  PeopleUI.updateNotice(state === 'playing' && !preview);
  AskLine.update(state === 'playing' && !preview);
  Sounds.update(state === 'playing');
  Hints.update(state === 'playing' && !preview);
  Traffic.tick(dt, state === 'playing' && run.speed > 0);
  const v = state === 'playing' ? Placing.view() : { tool: null, ghost: null, line: null, hover: null };
  v.selected = Cards.building;
  v.lengthen = Cards.preview;          // (round 6 · group 7) the card's planned lengthening: the new tiles, the land to buy, the water to fill
  const mv = MapModes.view(), tv = state === 'playing' ? Tray.view() : {};
  v.noise = mv.noise && inGame;
  v.roofless = mv.roofless && inGame;
  v.bottlenecks = inGame ? mv.bottlenecks : null;
  v.choose = tv.choose || null;
  v.drag = tv.drag || null;
  v.day = !inGame;
  if (mapDue(now)) {
    const m0 = performance.now();
    MapView.draw(v);
    const ms = performance.now() - m0;
    if (state === 'playing') drawMs += (ms - drawMs) * 0.05;
    PerfMeter.map(ms);
  }
  Placing.updateTip(v, state === 'playing');
  // a tool picked or a building being placed: the small screens drop the goals, the offer and the finished tasks
  // from over the map (styles.css body.building)
  const bld = state === 'playing' && !!(BuildBar.tool || Placing.busy || Placing.moving);
  if (document.body.classList.contains('building') !== bld) document.body.classList.toggle('building', bld);
  PerfMeter.frame(performance.now() - t0, capMs);
}

function boot() {
  Settings.load();
  I18N.load();
  I18N.buildPickers();
  I18N.onChange(() => {
    Hud.refresh(); BuildBar.refresh(); Cards.refresh();
    if (Screens.current === 'menu') Screens.renderMenu();
    if (Screens.current === 'newGame') NewGame.render();
    if (Screens.current === 'pause') Screens.show('pause');
    if (Screens.current === 'help') Screens.show('help');
    Hints.refresh();
    if (Screens.current === 'airlines') AirlinesScreen.render();
    if (Screens.current === 'finance') FinanceScreen.render();
    if (Screens.current === 'services') ServicesScreen.render();
    if (Screens.current === 'programmes') ProgrammesUI.render();
    if (Screens.current === 'people') PeopleUI.render();
    if (Screens.current === 'development') Development.render();
    if (Screens.current === 'rank') RankCard.render();
    if (Screens.current === 'saves') CheckpointsUI.renderSaves();
    if (Screens.current === 'bankrupt') CheckpointsUI.renderBank();
  });
  Input.attach(Iso.cv);
  Iso.onCanvas(Input.attach);       // a canvas replaced by render/iso.js (its context was lost for good) is bound again
  const saved = Store.loadGame();
  if (saved) setGame(saved);
  else { newGame({ country: 'se', site: 'capital', seed: 7, difficulty: 'medium' }); preview = true; }
  showGame();
  Screens.show('menu');
  AppUpdate.watch(() => state === 'menu' || state === 'newGame' || state === 'confirm');
  startLoop();
  setInterval(() => { if (!document.hidden && !asleep && performance.now() - lastFrameAt > LOOP_WATCH_MS) startLoop(); }, 1000);
}
boot();
