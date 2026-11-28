'use strict';

// Dev Life — game.js: the thin main loop and the flow between the screens (docs/code-layout.md). It boots the
// language, the start screen and the scene, wires the keys (Space / Enter click the visible overlay button), and
// each frame turns real time into game hours at the chosen speed (sim/clock.js), then draws (render/scene.js) and
// refreshes the HUD. Session 1: only a placeholder start screen — "New life" makes a life with State.newLife and
// shows where it starts; the screens arrive in session 2 (ui/start.js takes over the #start root then).
// Owner: the integrator (spec/plan.md › Rules 4).

const Game = {
  screen: 'start',          // start | play | pause
  speed: 0,                 // index into SPEEDS / DAY_SECONDS
  last: 0,                  // the last frame's time (ms)

  boot() {
    I18N.load();
    I18N.onChange(() => { if (this.screen === 'start') this.placeholder(); });
    const canvas = document.getElementById('scene');
    if (typeof Scene.attach === 'function') Scene.attach(canvas);
    this.placeholder();
    document.addEventListener('keydown', (e) => this.key(e));
    AppUpdate.watch(() => this.screen === 'start');
    requestAnimationFrame((t) => this.frame(t));
  },

  // the session-1 start screen: the name, the language, New life and where the life starts
  placeholder() {
    const el = document.getElementById('start');
    const life = S ? tr('{name}, {age} · {date} · {home}', {
      name: S.hero.name, age: State.age(), date: fmtDateLong(S.hour), home: tr((HOMES.find((h) => h.id === S.home.id) || {}).name || '')
    }) : '';
    el.innerHTML =
      '<div class="langPick"></div>' +
      '<h1>Dev Life</h1>' +
      '<p class="tagline">' + trh("A programmer's life, from the first day of university in 2010 to the 50th birthday.") + '</p>' +
      '<p class="note">' + trh('The game is being built. This is its skeleton.') + '</p>' +
      (life ? '<p class="lifeLine">' + Glossary.html(life) + '</p>' : '') +
      '<button type="button" class="primary" id="newLife">' + trh('New life') + '</button>';
    I18N.buildPickers(el);
    document.getElementById('newLife').addEventListener('click', () => this.newLife());
  },

  newLife() {
    this.fullscreen();
    S = State.newLife({ seed: Date.now() % 2147483647, difficulty: Store.get(KEYS.difficulty) || 'medium' });
    Bus.emit('lifeStart', { hour: S.hour });
    this.placeholder();
  },

  // the speed buttons and the keys call these (spec/contracts.md › UI › The flow); 0 = paused
  setSpeed(i) {
    const n = Math.max(0, Math.min(SPEEDS.length - 1, i | 0));
    if (n === this.speed) return;
    if (n === 0 && this.speed > 0) this.lastSpeed = this.speed;
    this.speed = n;
    Bus.emit('speed', { speed: n });
  },
  pause() { this.setSpeed(0); },
  resume() { this.setSpeed(this.lastSpeed || 1); },
  lastSpeed: 1,

  // fullscreen from a tap on a touch device (docs/mobile.md); iPhone Safari has none, the game works windowed
  fullscreen() {
    if (!window.matchMedia || !matchMedia('(pointer: coarse)').matches) return;
    const d = document.documentElement;
    try {
      const fn = d.requestFullscreen || d.webkitRequestFullscreen;
      if (fn && !document.fullscreenElement) {
        const p = fn.call(d, { navigationUI: 'hide' });
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { /* not allowed here */ }
  },

  // Space / Enter click the visible overlay button (AGENTS.md › Start/restart buttons)
  key(e) {
    if (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON')) return;
    const btn = Array.from(document.querySelectorAll('#overlay .panel:not([hidden]) button.primary')).find((b) => b.offsetParent !== null);
    if (btn) { e.preventDefault(); btn.click(); }
  },

  // one frame: real seconds → game hours at the speed (sim/clock.js), then the scene and the HUD
  frame(t) {
    const dt = this.last ? Math.min(0.25, (t - this.last) / 1000) : 0;
    this.last = t;
    if (S && this.speed > 0 && typeof Clock.advance === 'function') {
      S.frac += dt / DAY_SECONDS[this.speed] * 24;
      const whole = Math.floor(S.frac);
      if (whole > 0) { S.frac -= whole; Clock.advance(whole); }
    }
    if (S && typeof Scene.frame === 'function') Scene.frame(S, dt);
    if (S && typeof HUD.update === 'function') HUD.update(S);
    requestAnimationFrame((t2) => this.frame(t2));
  }
};

Game.boot();
