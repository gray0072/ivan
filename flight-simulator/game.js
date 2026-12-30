'use strict';

// ============================================================
// Aeropilot — the main loop: starts the scene and the screens,
// reads the controls and steps the simulation each frame; stops
// while the page is hidden and comes back with one loop.
// ============================================================

(() => {
  let last = 0, frame = 0, env = null;

  Lang.init();
  Progress.load();
  Scene3D.init(document.getElementById('game'));
  const applyView = () => { Scene3D.view = Settings.get('view'); };
  applyView();
  if (Settings.is('tilt')) Input.setTilt(true);
  addEventListener('resize', () => Scene3D.resize());
  AppUpdate.watch(() => G.mode === 'menu');
  Input.onPress((what) => {
    if (what === 'pause') Flow.pause();
    else Settings.toggle('view');
  });
  GameEvents.on('setting', ({ name }) => { if (name === 'view') applyView(); });

  // the phone took the graphics away: the flight waits; when they do not come back in a few seconds, a button
  let lost = null;
  GameEvents.on('sceneLost', () => {
    Flow.pause();
    if (lost) return;
    lost = h('div', h('b', tr('The picture went out')), h('p', tr('It comes back in a moment. If not, load the page again.')), h('button.btn.main', { onclick: () => location.reload() }, tr('Load again')));
    lost.id = 'sceneLost';
    document.body.append(lost);
  });
  GameEvents.on('sceneBack', () => { if (lost) lost.remove(); lost = null; });

  let soundMade = false;
  function loop(now) {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (G.mode === 'play') Input.read();
    Sim.update(dt);
    Flow.update(dt);
    // a flight starts under its own sky at once; the endless mail changes it on the way, softly
    if (G.env !== env) { env = G.env; Scene3D.setEnv(env, G.time < 1); }
    if (G.mode === 'menu' && Scene3D.menuScene) Scene3D.menuScene(dt);
    else Scene3D.render(G.mode === 'pause' ? 0 : dt);
    HUD.update(dt);
    Sounds.update(dt);
    if (!soundMade && G.mode === 'menu' && !Scene3D.stats().left) { soundMade = true; Snd.prepare(); }
  }
  function run() { cancelAnimationFrame(frame); last = performance.now(); frame = requestAnimationFrame(loop); }
  function rest() {
    cancelAnimationFrame(frame);
    Flow.pause();
    Snd.sleep(true);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); else { Snd.sleep(false); run(); } });
  addEventListener('pagehide', rest);
  addEventListener('pageshow', () => { Snd.sleep(false); run(); });

  Flow.menu();
  run();
})();
