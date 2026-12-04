'use strict';

// Sky Hub — the main loop and the flow: the start menu (a saved airport or a preview map behind it), New game, a
// confirm before a new game overwrites a save, playing, the pause; the map's gestures (taps build or open a card,
// drags draw lines or pan, two fingers pan and zoom, the wheel zooms) and the keys (Space, 1–4, B, N, T, Esc, the
// arrows, Shift+letter cheats through sim/cheats.js); the autosave every few seconds, when hidden and on pagehide;
// the game's events turned into banners and the night card. Each frame: Month.update(dt), the HUD, the map
// (render/map.js) with the ghost (ui/placing.js). The rules live in sim/, the screens in ui/.

let state = 'menu';       // 'menu' | 'newGame' | 'confirm' | 'playing' | 'paused'
let preview = false;      // the game on screen is only the menu's background (never saved)
let noiseOn = false;
let lastSpeed = SPEED_DEFAULT;
let saveT = 0;

const $ = (id) => document.getElementById(id);

// ---------- the camera on an airport ----------
function focusCamera() {
  const zoom = isCoarsePointer ? ZOOM_START_PHONE : ZOOM_START;
  const P = game.plot;
  const built = game.buildings.filter((b) => b.type !== 'runway');
  if (built.length) {
    const u = built.reduce((s, b) => s + b.x + b.w / 2, 0) / built.length, v = built.reduce((s, b) => s + b.y + b.h / 2, 0) / built.length;
    Iso.centerOn(u, v, zoom);
  } else Iso.centerOn(P.x + P.w / 2, P.y + P.h / 2, zoom);
}
function showGame() {
  Ground.reset();
  Iso.clearSprites();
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
    const t = Iso.tileAt(x, y);
    const b = t && buildingAt(t.x, t.y);
    if (b) { Cards.open(b); Sfx.click(); } else Cards.close();
  },
  longPress(x, y) {
    if (state !== 'playing') return;
    const t = Iso.tileAt(x, y), b = t && buildingAt(t.x, t.y);
    if (b) { Cards.open(b); Sfx.click(); }
  },
  dragStart(x, y, touch) { return state === 'playing' ? Placing.onDragStart(x, y, touch) : 'pan'; },
  dragMove(x, y) { Placing.onDragMove(x, y); },
  dragEnd() { ensureAudio(); Placing.onDragEnd(); },
  cancel() { Placing.onCancel(); },
  pan(dx, dy) { if (state === 'playing' || state === 'menu') Iso.panBy(dx, dy); },
  zoom(f, x, y) { if (state === 'playing') Iso.zoomAt(f, x, y); },
  key: onKey
});

// ---------- the keyboard (by e.code, so a Russian layout works the same) ----------
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function setSpeed(i) {
  Month.setSpeed(i);
  if (run.speed) lastSpeed = run.speed;
}
function onKey(e) {
  if (Screens.current) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (ARROWS[e.code]) { e.preventDefault(); Screens.moveFocus(...ARROWS[e.code]); }
    else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); Screens.pressDefault(); }
    else if (e.code === 'Escape') {
      if (state === 'paused') resume();
      else if (state === 'newGame') $('ngBack').click();
      else if (state === 'confirm') $('confirmNo').click();
    }
    return;
  }
  if (state !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.shiftKey) {
    const text = Cheats.byKey(e);
    if (text) { e.preventDefault(); BuildBar.refresh(); Cards.refresh(); }
    return;
  }
  if (ARROWS[e.code]) { e.preventDefault(); return; }
  switch (e.code) {
    case 'Escape':
      if (Placing.busy) Placing.clear();
      else if (BuildBar.tool) BuildBar.pick(null);
      else if (Cards.building) Cards.close();
      else pauseGame();
      return;
    case 'Space':
      e.preventDefault();
      setSpeed(run.speed ? 0 : lastSpeed || SPEED_DEFAULT);
      return;
    case 'Digit1': case 'Numpad1': setSpeed(1); return;
    case 'Digit2': case 'Numpad2': setSpeed(2); return;
    case 'Digit3': case 'Numpad3': setSpeed(3); return;
    case 'Digit4': case 'Numpad4': setSpeed(4); return;
    case 'KeyB': BuildBar.toggle(); return;
    case 'KeyN': toggleNoise(); return;
    case 'KeyT': Placing.rotate(); return;
  }
}
function panKeys(dt) {
  let dx = 0, dy = 0;
  for (const code in ARROWS) if (Input.keys[code]) { dx += ARROWS[code][0]; dy += ARROWS[code][1]; }
  if (dx || dy) Iso.panBy(-dx * PAN_KEY_SPEED * dt, -dy * PAN_KEY_SPEED * dt);
}
function toggleNoise() {
  noiseOn = !noiseOn;
  Hud.noiseLegend(noiseOn);
  Sfx.click();
}

// ---------- the flow ----------
function save() { if (game && !preview) Store.saveGame(game); }
function setPlayingUi(on) {
  Hud.setVisible(on);
  BuildBar.visible = on;
  if (!on) { Cards.close(); Placing.clear(); BuildBar.pick(null); $('tip').style.display = 'none'; }
  else Hud.noiseLegend(noiseOn);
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
  const saved = Store.loadGame();
  if (!saved) { Screens.renderMenu(); return; }
  if (preview || !game || game !== saved) { setGame(saved); showGame(); }
  preview = false;
  setSpeed(0);              // a continued game waits, paused, at the moment it was left
  startPlaying();
  Hud.banner(tr('⏸ Paused where you left off: press ▶ or Space'));
}
function askNew() {
  ensureAudio();
  const saved = Store.loadGame();
  if (saved) { state = 'confirm'; Screens.confirmNew(saved); return; }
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
  showGame();
  Month.setSpeed(SPEED_DEFAULT);
  lastSpeed = SPEED_DEFAULT;
  noiseOn = false;
  save();
  startPlaying();
  Hud.banner(tr('Build a runway and a first terminal: pick a tool below'));
};
NewGame.onCancel = () => { state = 'menu'; Screens.show('menu'); };
function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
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
function toMenu() {
  save();
  state = 'menu';
  setPlayingUi(false);
  Screens.show('menu');
}

// ---------- the buttons ----------
$('continueBtn').addEventListener('click', continueGame);
$('newBtn').addEventListener('click', askNew);
$('helpBtn').addEventListener('click', () => { $('help').hidden = !$('help').hidden; Sfx.click(); });
$('resumeBtn').addEventListener('click', resume);
$('pauseMenuBtn').addEventListener('click', toMenu);
$('confirmYes').addEventListener('click', openNewGame);
$('confirmNo').addEventListener('click', () => { state = 'menu'; Screens.show('menu'); });
$('pauseBtn').addEventListener('click', pauseGame);
$('noiseBtn').addEventListener('click', toggleNoise);
document.querySelectorAll('#speeds button').forEach((b) => b.addEventListener('click', () => { setSpeed(+b.dataset.speed); Sfx.click(); }));
BuildBar.onPick = (t) => { Placing.picked(t); if (t) Cards.close(); };

// ---------- what the logic reports ----------
GameEvents.on('cantBuild', (e) => { if (state === 'playing' && e.reason) Hud.banner(tr(e.reason)); });
GameEvents.on('cheat', (e) => Hud.banner('🧪 ' + e.text));
GameEvents.on('night', (e) => { if (!preview) { Hud.night(e.report); save(); } });
GameEvents.on('completed', (e) => {
  if (preview || !e.b || !BUILDINGS[e.b.type] || !(e.b.type === 'terminal' || e.b.type === 'runway' || (BUILDINGS[e.b.type].nights || 0) > 0)) return;
  Hud.banner('✅ ' + tr('{name} is ready', { name: tr(bName(e.b)) }));
});
GameEvents.on('placed', (e) => {
  if (!(e.nights > 0)) return;
  const name = tr(bName(e.b));
  Hud.banner('🏗️ ' + (e.nights === 1 ? tr('{name}: ready tomorrow night', { name }) : tr('{name}: ready in {n} nights', { name, n: e.nights })));
});
GameEvents.on('landBought', (e) => { if (e.count) Hud.banner(tr('Land bought: {n} tiles for {money}', { n: e.count, money: fmtMoney(e.cost) })); });
GameEvents.on('bulldozed', (e) => { if (e.count && e.refund) Hud.banner(tr('Cleared: {money} back', { money: fmtMoney(e.refund) })); });

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (state === 'playing') pauseGame();
  else save();
});
window.addEventListener('pagehide', save);

// ---------- the main loop ----------
let lastT = performance.now(), uiT = 0, slowT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - lastT) / 1000;
  const dt = Math.min(0.1, raw);
  lastT = now;
  // a weak device: frames slow for a while → fewer pixels
  if (!Iso.low) {
    slowT = raw * 1000 > SLOW_FRAME_MS ? slowT + raw : Math.max(0, slowT - raw);
    if (slowT > SLOW_FRAMES_S && state === 'playing') { Iso.setLow(true); Ground.reset(); Iso.clearSprites(); }
  }
  if (state === 'playing') {
    Month.update(dt);
    panKeys(dt);
    saveT += dt;
    if (saveT > AUTOSAVE_SECONDS) { saveT = 0; save(); }
  }
  if (state === 'playing' || state === 'paused') {
    Hud.update();
    uiT += dt;
    if (uiT > 0.3) { uiT = 0; BuildBar.refresh(); Cards.refresh(); if (noiseOn) Hud.noiseLegend(true); }
  }
  const v = state === 'playing' ? Placing.view() : { tool: null, ghost: null, line: null, hover: null };
  v.selected = Cards.building;
  v.noise = noiseOn && (state === 'playing' || state === 'paused');
  v.day = !(state === 'playing' || state === 'paused');
  MapView.draw(v);
  Placing.updateTip(v, state === 'playing');
}

function boot() {
  I18N.load();
  I18N.buildPickers();
  I18N.onChange(() => {
    Hud.refresh(); BuildBar.refresh(); Cards.refresh();
    if (Screens.current === 'menu') Screens.renderMenu();
    if (Screens.current === 'newGame') NewGame.render();
    if (Screens.current === 'pause') Screens.show('pause');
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
