'use strict';

// Sky Hub — the main loop and the flow: the start menu (a saved airport or a preview map behind it), New game, a
// confirm before a new game overwrites a save, playing, the pause, the big screens (Airlines, Finance: the game stops
// while they are open); the map's gestures (taps build, choose a stand or open a card, drags draw lines, drag a plane
// to a stand or pan, two fingers pan and zoom, the wheel zooms) and the keys (Space, 1–4, B, N, R, A, F, Q, T, Esc,
// the arrows, Shift+letter cheats through sim/cheats.js); the autosave every few seconds, when hidden and on
// pagehide; the game's events turned into banners and the night report (session 3's people and systems news come
// from ui/people.js); the screens Airlines, Finance (with its tabs Money, Ops centre, Departments, Analytics) and the
// people's cards (a pair of chief candidates, a union's talks). Each frame: Month.update(dt), the HUD, the
// tray, the map modes, the sounds, the map (render/map.js) with the traffic, the ghost (ui/placing.js) and the plane
// being dragged (ui/tray.js). Session 4: the Development screen (D, or the rank in the HUD), the new rank's card, the
// owner's ask line, the pause's Finance and Saves, the bankruptcy screen when the owner fires the director (or a saved
// game that is over) with the way back from a checkpoint or a new start, and the weather's, the events', the town's
// and Safety's news. Session 5: How to play as its own screen (from the start menu and the pause), the pause's Pace
// (the pace now and the speed to go on at) and the First-game hints switch, the hints (ui/hints.js) every frame, the
// ambience silenced when the page hides. The rules live in sim/, the screens in ui/.

let state = 'menu';       // 'menu' | 'newGame' | 'confirm' | 'playing' | 'paused' | 'screen'
let preview = false;      // the game on screen is only the menu's background (never saved)
let lastSpeed = SPEED_DEFAULT;
let saveT = 0;
// a new game waits, paused, until the first tool is picked or a speed key pressed: the player reads the first hint
// instead of watching the days and the money run (a hint line at the bottom says so)
let startHold = false;
function holdStart(on) { startHold = on; $('startHold').hidden = !(on && state === 'playing'); }
// the Shift+letter cheats (sim/cheats.js) answer only in a page opened with ?cheats (the console's Cheats.* always work):
// a stray Shift+N must not skip a month and mark a real game as cheated
const CHEATS_ON = /[?&]cheats(=|&|$)/.test(location.search);
let holdTold = false;     // the banner about the clock waiting was shown in this game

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
  Ground.reset();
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
  if (Month.held()) { run.holdOff = true; Hud.banner(tr('The clock runs now, even with a tool in hand')); }
  setSpeed(i);
}
function onKey(e) {
  if (Screens.current) {
    if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Escape') return;
    if (state === 'screen' && !e.ctrlKey && !e.metaKey && !e.altKey && ((e.code === 'KeyA' && Screens.current === 'airlines') || (e.code === 'KeyF' && Screens.current === 'finance') ||
      (e.code === 'KeyD' && Screens.current === 'development'))) { closeScreen(); return; }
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
    case 'KeyT': Placing.rotate(); return;
  }
}
function panKeys(dt) {
  let dx = 0, dy = 0;
  for (const code in ARROWS) if (Input.keys[code]) { dx += ARROWS[code][0]; dy += ARROWS[code][1]; }
  if (dx || dy) Iso.panBy(-dx * PAN_KEY_SPEED * dt, -dy * PAN_KEY_SPEED * dt);
}
// the big screens: the game stops while one is open
// opts (Finance): { tab: 'money' | 'ops' | 'depts' | 'analytics', dom: a service of the Ops centre to open }
function openScreen(name, opts) {
  if (state !== 'playing' && state !== 'screen') return;
  ensureAudio();
  Input.reset();
  Placing.clear();
  Tray.cancel();
  Hud.closePop();           // round 3 · U2
  state = 'screen';
  Screens.show(name);
  if (name === 'airlines') AirlinesScreen.open();
  else if (name === 'people') PeopleUI.open();
  else if (name === 'development') Development.open();
  else if (name === 'rank') RankCard.open();
  else FinanceScreen.open(opts);
  Sfx.click();
}
function closeScreen() {
  if (state !== 'screen') return;
  state = 'playing';
  Screens.hide();
  Sfx.click();
}

const WHY = { runway: 'no runway slot', wind: 'crosswind', dark: 'no runway lights', stand: 'no stand' };
const QUEUE_NAMES = { checkin: 'Check-in', security: 'Security', passport: 'Passport' };

// ---------- the flow ----------
// a save the browser refuses (the storage full or blocked) is said once, until one works again
let saveFailed = false;
function save() {
  if (!game || preview) return;
  if (Store.saveGame(game)) { saveFailed = false; return; }
  if (!saveFailed) { saveFailed = true; Hud.banner('⚠️ ' + tr('Progress cannot be saved: the browser storage is full or blocked')); }
}
function setPlayingUi(on) {
  Hud.setVisible(on);
  BuildBar.visible = on;
  $('startHold').hidden = !(on && startHold);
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
  holdTold = false;
  preview = false;
  Iso.setLow(false);        // a hitch of the menu must not leave the new game in the simple drawing (showGame redraws the caches)
  slowT = 0; goodT = 0;
  showGame();
  Month.setSpeed(0);
  lastSpeed = SPEED_DEFAULT;
  MapModes.reset();
  save();
  startPlaying();
  holdStart(true);
  Hints.start();
  Hud.banner(tr('Build a runway and a first terminal: pick a tool below'));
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
$('pauseFinanceBtn').addEventListener('click', () => { resume(); openScreen('finance'); });
$('savesBtn').addEventListener('click', () => { CheckpointsUI.openSaves(); Sfx.click(); });
$('rankChip').addEventListener('click', () => openScreen('development'));
$('confirmYes').addEventListener('click', openNewGame);
$('confirmNo').addEventListener('click', () => { state = 'menu'; Screens.show('menu'); });
$('pauseBtn').addEventListener('click', pauseGame);
$('moneyChip').addEventListener('click', () => openScreen('finance'));
$('airlinesBtn').addEventListener('click', () => openScreen('airlines'));
$('alertChip').addEventListener('click', () => openScreen('finance', { tab: 'ops' }));
document.querySelectorAll('#speeds button').forEach((b) => b.addEventListener('click', () => { userSpeed(+b.dataset.speed); Sfx.click(); }));
BuildBar.onPick = (t) => { Placing.picked(t); if (t) { Cards.close(); if (startHold) setSpeed(lastSpeed || SPEED_DEFAULT); } };

// ---------- what the logic reports ----------
GameEvents.on('cantBuild', (e) => {
  if (state !== 'playing' || !e.reason) return;
  // a refusal for money says how much is short and what the bank would lend (track C), the first time with the Finance hint
  if (e.short > 0) { Hud.banner(lackText(e.short, true)); Hints.poor(e.short); } else Hud.banner(tr(e.reason));
  // refused by the runway's strip or approach zone: the first time, how to make room (move the runway)
  if (e.reason === tr('Runway safety strip: nothing may stand here') || e.reason === tr('Approach zone: nothing tall here')) Hints.strip();
});
GameEvents.on('taskNew', () => { if (live() && Month.slowForTask()) Hud.banner('🐢 ' + tr('A task is waiting: back to normal speed')); });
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
// the played day's news as short banners
const live = () => !preview && (state === 'playing' || state === 'screen');
const alName = (id) => (AIRLINES[id] ? AIRLINES[id].name : id);
GameEvents.on('flightDiverted', (e) => { if (live()) Hud.banner('↪️ ' + tr('{no} diverted: {why}', { no: e.f.no, why: tr(WHY[e.why] || e.why) })); });
GameEvents.on('flightCancelled', (e) => { if (live()) Hud.banner('❌ ' + tr('{no} cancelled: {why}', { no: e.f.no, why: tr(WHY[e.why] || e.why) })); });
GameEvents.on('queueLong', (e) => { if (live()) Hud.banner('⏳ ' + tr('{which} queue {m} min in {name}', { which: tr(QUEUE_NAMES[e.which] || e.which), m: Math.round(e.minutes), name: tr(bName(e.b)) })); });
GameEvents.on('airlineJoined', (e) => { if (live()) Hud.banner('🤝 ' + tr('{name} flies here: {n} a day', { name: alName(e.id), n: e.flights })); });
GameEvents.on('airlineLeft', (e) => { if (live()) Hud.banner('👋 ' + tr('{name} left the airport', { name: alName(e.id) })); });
GameEvents.on('offer', (e) => { if (live() && e.offer) Hud.banner('✉️ ' + tr('{name} wants to fly here', { name: alName(e.offer.airline) })); });
GameEvents.on('offerExpired', (e) => { if (live() && e.offer) Hud.banner(tr('{name} gave up waiting for an answer', { name: alName(e.offer.airline) })); });
GameEvents.on('dawn', (e) => { if (live()) Hud.banner('🌅 ' + e.label); });
GameEvents.on('loan', (e) => { if (live() && state === 'playing') Hud.banner(e.delta > 0 ? tr('Loan taken: +{money}', { money: fmtMoney(e.delta) }) : tr('Loan repaid: {money}', { money: fmtMoney(-e.delta) })); });
GameEvents.on('brandOpened', () => { Cards.refresh(); });
GameEvents.on('completed', (e) => {
  if (preview || !e.b || !BUILDINGS[e.b.type] || !(e.b.type === 'terminal' || e.b.type === 'runway' || (BUILDINGS[e.b.type].nights || 0) > 0)) return;
  Hud.banner('✅ ' + tr('{name} is ready', { name: tr(bName(e.b)) }));
});
GameEvents.on('placed', (e) => {
  if (!(e.nights > 0)) return;
  const name = tr(bName(e.b));
  Hud.banner('🏗️ ' + (e.nights === 1 ? tr('{name}: ready tomorrow night', { name }) : tr('{name}: ready in {n} nights', { name, n: e.nights })));
});
// session 4: the weather, the events, the town, Safety, the owner
const WX_ICON = { snow: '❄️', frz: '🧊', rain: '🌧️', fog: '🌫️', storm: '⛈️', gale: '💨', wind: '💨', ash: '🌋' };
GameEvents.on('weather', (e) => { if (live()) Hud.news((WX_ICON[e.kind] || '🌦️') + ' ' + tr('{time}: {text}', { time: Calendar.clock(e.from), text: e.text })); });
GameEvents.on('event', (e) => { if (live() && e.ev) Hud.news((e.ev.icon || '📣') + ' ' + e.ev.text); });
GameEvents.on('eventEnd', (e) => { if (live() && e.ev && e.text) Hud.news((e.ev.icon || '📣') + ' ' + e.text); });
GameEvents.on('ploughed', (e) => { if (live()) Hud.news('🚜 ' + (e.by === 'depot' ? tr('The ploughs clear the runway: closed {m} min', { m: e.minutes }) : tr('A hired contractor clears the runway: closed {m} min', { m: e.minutes }))); });
GameEvents.on('birdStrike', (e) => { if (live()) Hud.news('🐦 ' + tr('A bird strike: the repairs cost {money}', { money: fmtMoney(e.cost) })); });
GameEvents.on('airprox', (e) => { if (live()) Hud.news('🚨 ' + tr('An airprox: the investigation costs {money}', { money: fmtMoney(e.cost) })); });
GameEvents.on('safetyClosed', (e) => { if (live()) Hud.news('🚫 ' + tr('Safety closes {what}: {fix}', { what: e.what === 'runway' ? tr('a runway') : tr('a terminal\'s security'), fix: e.fix })); });
GameEvents.on('safetyReopened', () => { if (live()) Hud.news('✅ ' + tr('Safety is satisfied: open again')); });
GameEvents.on('curfew', (e) => { if (live()) Hud.news('🌙 ' + (e.on ? tr('The town limits night flights') : tr('The night curfew is lifted'))); });
GameEvents.on('airlineMoved', (e) => {
  if (!live()) return;
  const t = run.byId.get(e.to);
  Hud.news('🔀 ' + (e.also ? tr('{name} now flies from two terminals', { name: alName(e.id) }) : tr('{name} moved to {term}', { name: alName(e.id), term: t ? tr(bName(t)) : '' })));
});
GameEvents.on('checkpoint', (e) => { if (live() && e.kind === 'rank') Hud.news('💾 ' + tr('Checkpoint kept: the start of rank {n}', { n: e.rank })); });
GameEvents.on('bankrupt', () => { if (!preview) setTimeout(showBankrupt, 400); });
GameEvents.on('landBought', (e) => { if (e.count) Hud.banner(tr('Land bought: {n} tiles for {money}', { n: e.count, money: fmtMoney(e.cost) })); });
GameEvents.on('bulldozed', (e) => { if (e.count && e.refund) Hud.banner(tr('Cleared: {money} back', { money: fmtMoney(e.refund) })); });

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  Ambience.silence();
  if (state === 'playing') pauseGame();
  else save();
});
window.addEventListener('pagehide', save);

// ---------- the main loop ----------
let lastT = performance.now(), uiT = 0, slowT = 0;
// the simpler drawing and the way back: the map's drawing cost (ms, smoothed), how long it has been cheap, how often
// the game went simple (each time it waits twice as long to go back)
let drawMs = 0, goodT = 0, lowTimes = 0;
const fullDpr = () => Math.min(window.devicePixelRatio || 1, 2.5);
function setLowDraw(on) { Iso.setLow(on); Ground.reset(); Iso.clearSprites(); slowT = 0; goodT = 0; }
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
  if (state === 'playing') { mapState = state; return true; }
  if (state !== mapState) { mapState = state; mapAt = 0; coverAt = 0; }
  if (now - coverAt > 250) { coverAt = now; covered = panelCovers(); }
  if (covered && mapAt) return false;
  if (now - mapAt < MAP_IDLE_MS) return false;
  mapAt = now;
  return true;
}
window.addEventListener('resize', () => { mapAt = 0; coverAt = 0; });
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - lastT) / 1000;
  const dt = Math.min(0.1, raw);
  lastT = now;
  // a weak device: frames slow for a while → fewer pixels; and back to full once the drawing would be cheap enough
  if (!Iso.low) {
    slowT = raw * 1000 > SLOW_FRAME_MS ? slowT + raw : Math.max(0, slowT - raw);
    if (slowT > SLOW_FRAMES_S && state === 'playing') { setLowDraw(true); lowTimes++; }
  } else if (state === 'playing') {
    const f = fullDpr();
    goodT = drawMs * f * f < LOW_BACK_MS ? goodT + raw : 0;
    if (goodT > LOW_BACK_S * Math.pow(2, Math.min(lowTimes - 1, LOW_BACK_TIMES))) setLowDraw(false);
  }
  if (state === 'playing') {
    // the clock waits for a first-time builder with a tool, a ghost or a drag in hand (sim/month.js held)
    run.hold = !preview && (!!BuildBar.tool || Placing.busy);
    if (run.hold && !holdTold && Month.held()) { holdTold = true; Hud.banner(tr('⏸ The clock waits while you build: press a speed or Space to let it run')); }
    Month.update(dt);
    panKeys(dt);
    saveT += dt;
    if (saveT > AUTOSAVE_SECONDS) { saveT = 0; save(); }
  }
  if (state === 'playing' || state === 'paused' || state === 'screen') {
    Hud.update();
    uiT += dt;
    if (uiT > 0.3) { uiT = 0; BuildBar.refresh(); Cards.refresh(); if (MapModes.mode === 'noise') Hud.noiseLegend(true); }
  }
  const inGame = state === 'playing' || state === 'paused' || state === 'screen';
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
  const mv = MapModes.view(), tv = state === 'playing' ? Tray.view() : {};
  v.noise = mv.noise && inGame;
  v.roofless = mv.roofless && inGame;
  v.bottlenecks = inGame ? mv.bottlenecks : null;
  v.choose = tv.choose || null;
  v.drag = tv.drag || null;
  v.day = !inGame;
  if (mapDue(now)) {
    const t0 = performance.now();
    MapView.draw(v);
    if (state === 'playing') drawMs += (performance.now() - t0 - drawMs) * 0.05;
  }
  Placing.updateTip(v, state === 'playing');
  // a tool picked or a building being placed: the small screens drop the goals, the offer and the finished tasks
  // from over the map (styles.css body.building)
  const bld = state === 'playing' && !!(BuildBar.tool || Placing.busy || Placing.moving);
  if (document.body.classList.contains('building') !== bld) document.body.classList.toggle('building', bld);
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
    if (Screens.current === 'people') PeopleUI.render();
    if (Screens.current === 'development') Development.render();
    if (Screens.current === 'rank') RankCard.render();
    if (Screens.current === 'saves') CheckpointsUI.renderSaves();
    if (Screens.current === 'bankrupt') CheckpointsUI.renderBank();
  });
  Input.attach(Iso.cv);
  const saved = Store.loadGame();
  if (saved) setGame(saved);
  else { newGame({ country: 'se', site: 'capital', seed: 7, difficulty: 'medium' }); preview = true; }
  showGame();
  Screens.show('menu');
  AppUpdate.watch(() => state === 'menu' || state === 'newGame' || state === 'confirm');
  requestAnimationFrame(loop);
}
boot();
