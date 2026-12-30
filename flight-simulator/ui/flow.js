'use strict';

// ============================================================
// Aeropilot — the way through the game: the menu, a flight, the
// pause, the result, the next flight. Everything a button starts
// goes through here; the simulation is only asked to start.
// ============================================================

const Flow = (() => {
  let heldT = 0;                         // the first telegram is being read, the plane waits
  let wait = 0, then = null, most = 0;   // what opens a moment after the end of a flight; how long it waits for the radio
  const modes = { endless: () => typeof Endless !== 'undefined' && Endless,
    daily: () => ({ start: (d) => Endless.start(d, undefined, Daily.today()) }), free: () => typeof Free !== 'undefined' && Free };

  function begin(start) {
    Snd.unlock();
    Input.fullscreen();
    Input.release();
    wait = 0; then = null;
    HUD.reset();
    UI.close();
    start();
    HUD.show(true);
  }

  // o.read: the briefing was read on the map; o.cheat: nothing of it is saved
  function mission(id, o) {
    o = o || {};
    begin(() => {
      const m = MISSIONS.find((x) => x.id === id);
      if (!o.read) HUD.telegram(m);
      Mission.start(id, Settings.get('difficulty'));
      if (!o.read && P.state === 'ground') { P.hold = true; heldT = 0; }
      if (o.cheat || !Progress.open(MISSIONS.indexOf(m))) G.cheated = true;
    });
  }
  function other(kind) {
    const it = modes[kind]();
    if (it) begin(() => { G.cheated = false; it.start(Settings.get('difficulty')); });
  }
  function again() {
    if (G.kind === 'endless') Endless.finish(true);
    if (G.kind === 'story') mission(G.mission.id, { read: true }); else other(G.kind === 'endless' && G.s.day ? 'daily' : G.kind);
  }
  // home from the pause: a mail run is paid first, its sheet comes
  function leave() {
    if (G.kind === 'endless' && Endless.finish()) UI.close(); else menu();
  }

  function menu(screen, arg) {
    wait = 0; then = null;
    G.mode = 'menu';
    G.env = 'day';
    applyDifficulty();
    HUD.show(false);
    HUD.reset();
    Input.release();
    clearWorld();
    Weather.stop();
    Plane.reset({ x: -1500, y: 330, z: 1500, heading: 0.9 });
    UI.open(screen || 'title', arg);
  }

  function pause() {
    if (G.mode !== 'play') return;
    G.mode = 'pause';
    Input.release();
    UI.open('pause');
  }
  function resume() {
    if (G.mode !== 'pause') return;
    Input.release();
    UI.close();
    G.mode = 'play';
  }

  // endless mail asks which letter comes next: the world waits for the answer
  GameEvents.on('letterChoice', (e) => {
    G.mode = 'choose';
    Input.release();
    UI.open('letters', e, true);
  });
  function letter(i) {
    if (G.mode !== 'choose') return;
    UI.close();
    G.mode = 'play';
    Endless.choose(i);
  }

  function applyDifficulty() { G.difficulty = Settings.get('difficulty'); G.D = DIFFICULTY[G.difficulty]; }
  // in the middle of a mission it counts at once; a record run keeps the level it was started on
  function setDifficulty(d) {
    Settings.set('difficulty', d);
    if (G.mode === 'menu') applyDifficulty();
    else if (G.mode === 'pause' && G.kind !== 'endless') {
      const lost = P.hpMax - P.hp;
      applyDifficulty();
      if (DIFFICULTIES.indexOf(d) < DIFFICULTIES.indexOf(G.paid)) G.paid = d;
      Progress.fitPlane();
      P.hp = Math.max(1, P.hpMax - lost);
    }
  }

  // max: the last words of the story are heard to their end, for so long at most; a touch or a key goes on at once
  function later(s, fn, max) { wait = s; then = fn; most = max || 0; }
  const hurry = () => { if (then && wait <= 0) most = 0; };
  // the telegram has been read: off
  const off = () => { if (P.hold && G.mode === 'play' && heldT > BRIEF_KEY_S) P.hold = false; };
  addEventListener('pointerdown', (e) => { hurry(); if (!(e.target.closest && e.target.closest('.pause'))) off(); });
  addEventListener('keydown', (e) => { if (!e.repeat) off(); if (!e.repeat && ['Enter', 'NumpadEnter', 'Space', 'Escape'].includes(e.code)) hurry(); });     // (not the keys of the flight)
  // once a frame, in every mode
  function update(dt) {
    if (P.hold && G.mode === 'play' && (heldT += dt) > BRIEF_S) P.hold = false;
    if (then && (wait -= dt) <= 0 && ((most -= dt) <= 0 || !Radio.busy)) { const fn = then; then = null; fn(); }
  }

  GameEvents.on('missionDone', (e) => later(RESULT_WAIT_S, () => { HUD.show(false); UI.open('result', e, true); }, RADIO_END_S));
  GameEvents.on('missionFailed', (e) => later(FAIL_WAIT_S, () => { HUD.show(false); UI.open('failed', e, true); }));
  GameEvents.on('endlessDone', (e) => { G.mode = 'over'; later(RESULT_WAIT_S, () => { HUD.show(false); UI.open('endless', e, true); }); });

  // the next mission: its card on the map, the briefing is read before the take-off
  function brief(m) { menu('missions', { at: MISSIONS.indexOf(m) }); }

  return { letter, brief, mission, other, again, leave, menu, pause, resume, setDifficulty, update, has: (kind) => !!modes[kind]() };
})();
