'use strict';

// Dev Life — game.js: the thin main loop and the flow between the screens (docs/code-layout.md). It boots the
// language, the scene and the start screen (ui/start.js: Welcome back or the title), starts a new life or continues a
// saved one, and each frame turns real time into game hours at the chosen speed (sim/clock.js), runs ⏭ in chunks
// per frame, opens the cards the sim opens (ui/card.js) with the auto-pause of the settings, then draws the scene
// (render/scene.js) and refreshes the HUD (ui/hud.js). It saves the life (sim/save.js) every AUTOSAVE_SECONDS while
// the time runs, at once after a decision, and synchronously when the page is hidden (the game pauses itself then),
// the birthday slot on the birthday; it measures the HUD for the scene's free part (Scene.setInsets); it wires the
// keys that are not the HUD's: Space / Enter on the visible overlay button, and the cheats (Shift + a key,
// sim/cheats.js). Owner: the integrator (spec/plan.md › Rules 4). Contract: spec/contracts.md › UI › The flow.
//
//   Game.newLife(opts)           opts = State.newLife's (name, look, born, background, dreams, difficulty); the seed
//                                from the clock; the old saves are cleared; the time starts at the setting's speed
//   Game.continueLife(state)     a saved or imported life, paused on the same minute, card and tab
//   Game.setSpeed(0..3) · Game.pause() · Game.resume() · Game.speed
//   Game.skip()                  ⏭: the clock runs as fast as it goes, a chunk a frame, until a card opens (again: stop)
//   Game.skipping                true while ⏭ runs
//   Game.setDifficulty(level)    in a running life: S.difficulty and S.difficultyLog
//   Game.save() → bool           the life into its slot now (the tools call it too)

const Game = {
  screen: 'start',          // start | play
  speed: 0,                 // index into SPEEDS / DAY_SECONDS; 0 = paused
  lastSpeed: 1,             // the speed ▶ (Space) comes back to
  skipping: false,          // ⏭ running
  skipped: 0,               // hours ⏭ ran so far
  last: 0,                  // the last frame's time (ms)
  saveT: 0,                 // real seconds since the last autosave
  cardIid: null,            // the open card already handled (shown or answered)
  resumeTo: 0,              // the speed a card paused: it runs on after the answer
  birthdayDue: false,       // the birthday slot is written after the hour's step, never in the middle of one
  insets: null,             // the HUD's sizes for the scene: { top, right, bottom, left } (CSS px)
  insetsAt: -1e9,

  boot() {
    I18N.load();
    document.documentElement.lang = I18N.lang;
    I18N.onChange(() => this.languageChanged());
    if (typeof Scene.attach === 'function') Scene.attach(document.getElementById('scene'));
    if (typeof Scene.setInsets === 'function') Scene.setInsets((w, h) => this.insetsFor(w, h));
    window.addEventListener('resize', () => { this.insetsAt = -1e9; });
    document.addEventListener('keydown', (e) => this.key(e));
    // the page hidden: the game pauses itself and saves synchronously (spec/saves.md › When it is saved)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.hidden(); });
    window.addEventListener('pagehide', () => this.hidden());
    document.addEventListener('freeze', () => this.hidden());
    // a decision is saved at once: a card answered, a slider released, a setting or a purchase (any tap or change)
    Bus.on('cardDone', () => this.requestSave());
    document.addEventListener('change', () => this.requestSave(), true);
    document.addEventListener('pointerup', () => this.requestSave(), true);
    Bus.on('birthday', () => { this.birthdayDue = true; });
    Bus.on('open', (d) => this.openPlace(d));
    Bus.on('unlock', (d) => { if (d.kind === 'term' && typeof Glossary.met === 'function') Glossary.met(d.id); });
    Sounds.init();                       // the Bus events → sounds; AudioEngine set itself up when its file loaded
    HUD.show(false);
    StartScreen.show();
    AppUpdate.watch(() => this.screen === 'start');
    requestAnimationFrame((t) => this.frame(t));
  },

  // ---------- the life ----------

  newLife(opts) {
    const o = Object.assign({}, opts || {}, { seed: Date.now() % 2147483647 });
    if (!o.difficulty) o.difficulty = Store.get(KEYS.difficulty) || 'medium';
    this.leave();
    Save.clear();
    YearLog.clear();
    S = State.newLife(o);
    Clock.ensure();
    this.enter();
    Bus.emit('lifeStart', { hour: S.hour });
    this.save();
    this.setSpeed(PauseMenu.setting('speed') || 1);
  },

  continueLife(state) {
    if (!state) return;
    this.leave();
    // another life than the one in the slots (an imported file): its saves and past years start again
    const saved = Save.load();
    if (!saved || saved.seed !== state.seed || saved.hero.name !== state.hero.name) { Save.clear(); YearLog.clear(); }
    const fallback = Save.lastLoad && Save.lastLoad.fallback && saved && saved.seed === state.seed;
    S = state;
    Clock.ensure();
    this.enter();
    this.speed = 0;
    Bus.emit('speed', { speed: 0 });
    const tab = S.ui && S.ui.tab, dict = S.ui && S.ui.dict;
    if (tab) Tabs.open(tab);
    if (dict) Glossary.open(dict);
    if (fallback) HUD.banner("We couldn't read the last save, so we went back to your birthday, {date}.", { date: fmtDateLong(S.hour) }, BANNER_MS * 2);
    this.save();
  },

  // the screens of the life that was (a new or a loaded life starts clean)
  leave() {
    this.skipping = false;
    this.cardIid = null;
    this.resumeTo = 0;
    if (typeof Cards !== 'undefined') Cards.clear();
    if (Tabs.current) Tabs.close();
    Why.close();
    Glossary.close();
    Glossary.closeBubble();
  },
  enter() {
    this.screen = 'play';
    this.saveT = 0;
    this.birthdayDue = false;
    StartScreen.hide();
    HUD.show(true);
    this.insetsAt = -1e9;
  },

  setDifficulty(level) {
    if (!S || !DIFFICULTY[level] || S.difficulty === level) return;
    S.difficulty = level;
    S.difficultyLog.push({ from: S.hour, level });
    this.requestSave();
  },

  // ---------- the speed and ⏭ (spec/contracts.md › UI › The flow); the screens call these ----------

  setSpeed(i) {
    if (this.skipping) this.stopSkip();
    const n = Math.max(0, Math.min(SPEEDS.length - 1, i | 0));
    // a speed the player picks while a card is open (⏸ too) wins over the one the card paused (afterSteps)
    this.resumeTo = 0;
    if (n === this.speed) return;
    if (n === 0 && this.speed > 0) this.lastSpeed = this.speed;
    this.speed = n;
    this.saveT = 0;
    Bus.emit('speed', { speed: n });
  },
  pause() { this.setSpeed(0); },
  resume() { this.setSpeed(this.lastSpeed || 1); },

  skip() {
    if (!S || this.screen !== 'play') return;
    if (this.skipping) { this.stopSkip(); return; }
    if (S.events.open) { this.cardIid = null; return; }   // the card is shown again; ⏭ waits for its answer
    this.skipping = true;
    this.skipped = 0;
    Bus.emit('speed', { speed: this.speed, skip: true });
  },
  stopSkip() {
    if (!this.skipping) return;
    this.skipping = false;
    if (S) S.frac = 0;
    Bus.emit('speed', { speed: this.speed });
  },
  // one frame of ⏭: whole days until a card opens, at most SKIP_HOURS_PER_FRAME hours and SKIP_FRAME_MS of real time
  skipFrame() {
    const t0 = performance.now();
    let n = 0;
    while (n < SKIP_HOURS_PER_FRAME && !S.events.open && performance.now() - t0 < SKIP_FRAME_MS) {
      const done = Clock.advance(Math.min(24, SKIP_HOURS_PER_FRAME - n));
      if (!done) break;
      n += done;
      if (this.birthdayDue) this.afterSteps();
    }
    S.frac = 0;
    this.skipped += n;
    if (S.events.open || this.skipped >= SKIP_MAX_HOURS) this.stopSkip();
  },

  // ---------- one frame ----------

  frame(t) {
    const dt = this.last ? Math.min(0.25, (t - this.last) / 1000) : 0;
    this.last = t;
    const play = !!S && this.screen === 'play';
    if (play) {
      try { this.tick(dt); } catch (e) { console.error('Game.tick', e); this.skipping = false; this.pause(); }
    }
    const drawn = play ? S : this.backdrop();
    if (drawn && typeof Scene.frame === 'function') Scene.frame(drawn, dt);
    if (play) HUD.update(S);
    if (t - this.insetsAt > INSETS_POLL_MS) { this.insetsAt = t; this.measureInsets(); }
    requestAnimationFrame((t2) => this.frame(t2));
  },

  // real seconds → game hours at the speed; the clock never runs while a card is open (sim/clock.js)
  tick(dt) {
    if (this.skipping) this.skipFrame();
    else if (this.speed > 0 && !S.events.open) {
      S.frac += dt / DAY_SECONDS[this.speed] * 24;
      const whole = Math.floor(S.frac);
      if (whole > 0) {
        const done = Clock.advance(whole);
        S.frac -= whole;
        if (done < whole) S.frac = 0;
      }
    }
    this.afterSteps();
    if (this.speed > 0 || this.skipping) {
      this.saveT += dt;
      if (this.saveT >= AUTOSAVE_SECONDS) this.save();
    }
  },

  // between two hours' steps: the birthday slot, and the card the sim opened
  afterSteps() {
    if (this.birthdayDue) { this.birthdayDue = false; Save.birthday(); }
    const open = S.events.open;
    if (open && open.iid !== this.cardIid) this.onCard(open);
    if (!open) {
      this.cardIid = null;
      if (this.resumeTo && this.speed === 0 && !PauseMenu.isOpen()) { const sp = this.resumeTo; this.resumeTo = 0; this.setSpeed(sp); }
    }
  },

  // a card the sim opened: answered by itself on Auto-pause None (unless it is a real decision), else shown, the time
  // paused, and it runs on at the same speed after the answer
  onCard(inst) {
    this.cardIid = inst.iid;
    const c = Events.card(inst.id);
    const pause = (c && c.pause) || 'important';
    if (c && PauseMenu.setting('autoPause') === 'none' && pause !== 'always') {
      const id = this.autoChoice(c);
      if (id && Events.choose(inst.iid, id, true)) { this.cardIid = null; this.requestSave(); return; }
    }
    if (this.skipping) this.stopSkip();
    if (this.speed > 0) { const sp = this.speed; this.pause(); this.resumeTo = sp; }
    Cards.show(inst);
  },
  // the card's own standing answer: its `auto` choice, else its `ignore` one
  autoChoice(c) {
    const ok = (ch) => ch && (!ch.needs || Events.test(ch.needs));
    const list = c.choices || [];
    const a = list.find((ch) => ch.auto && ok(ch));
    if (a) return a.id;
    const ig = list.find((ch) => ch.id === c.ignore);
    return ok(ig) ? ig.id : null;
  },

  // fx.open after a card: a tab, the Dictionary, the shop or the Codex when their screens exist
  openPlace(d) {
    setTimeout(() => {
      if (!S || this.screen !== 'play') return;
      if (d.what === 'tab') Tabs.open(d.arg);
      else if (d.what === 'dict') Glossary.open(d.arg || null);
      else {
        const mod = { shop: typeof Shop !== 'undefined' ? Shop : null, codex: typeof CodexUI !== 'undefined' ? CodexUI : null }[d.what];
        if (mod && typeof mod.open === 'function') mod.open(d.arg);
      }
    }, 0);
  },

  // the start screen's backdrop: the saved life as it was, else a first evening in the dorm at the desk
  backdrop() {
    if (StartScreen.saved) return StartScreen.saved;
    if (!this.preview) {
      const p = State.newLife({ seed: 1 });
      p.hour += 14;
      p.frac = 0.5;
      p.now = { act: 'study', until: p.hour + 2, place: 'home', vignette: null, detail: null };
      this.preview = p;
    }
    return this.preview;
  },

  // ---------- saving ----------

  save() {
    this.saveT = 0;
    if (!S || this.screen !== 'play') return false;
    try { return Save.write(); } catch (e) { console.error('Save.write failed', e); return false; }
  },
  // a decision: saved right after the handlers that made it have run
  requestSave() {
    if (!S || this.screen !== 'play' || this.saveTimer) return;
    this.saveTimer = setTimeout(() => { this.saveTimer = null; this.save(); }, 30);
  },
  // the page hidden, the tab closed, the phone locked: paused and saved now (localStorage is synchronous)
  hidden() {
    if (!S || this.screen !== 'play') return;
    if (this.skipping) this.stopSkip();
    if (this.speed > 0) { this.resumeTo = 0; this.pause(); }
    this.save();
  },

  // ---------- the scene's free part: what the HUD covers, measured (ui/hud.js lays it out in CSS) ----------

  measureInsets() {
    const w = window.innerWidth, h = window.innerHeight;
    const ins = { top: 0, right: 0, bottom: 0, left: 0 };
    if (this.screen === 'play') {
      const els = ['#hud .topbar', '#hud .meters', '#hud .lower', '#tabbar .tabs', '#sheet'].map((s) => document.querySelector(s));
      for (const el of els) {
        if (!el || el.hidden || el.closest('[hidden]') || !el.getClientRects().length) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        const wide = r.width > w * 0.6, tall = r.height > h * 0.6;
        if (wide && tall) continue;                     // a sheet over the whole scene (a phone)
        if (wide) {
          if (r.top + r.height / 2 < h / 2) ins.top = Math.max(ins.top, r.bottom);
          else ins.bottom = Math.max(ins.bottom, h - r.top);
          continue;
        }
        // the nearest edge, as a share of the screen
        const d = { top: r.top / h, bottom: (h - r.bottom) / h, left: r.left / w, right: (w - r.right) / w };
        const edge = Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a));
        if (edge === 'top') ins.top = Math.max(ins.top, r.bottom);
        else if (edge === 'bottom') ins.bottom = Math.max(ins.bottom, h - r.top);
        else if (edge === 'left') ins.left = Math.max(ins.left, r.right);
        else ins.right = Math.max(ins.right, w - r.left);
      }
      for (const k of Object.keys(ins)) ins[k] = ins[k] ? Math.round(ins[k] + 6) : 0;
    }
    const key = JSON.stringify(ins);
    if (key === this.insetsKey) return;
    this.insetsKey = key;
    this.insets = ins;
    if (typeof Scene.setInsets === 'function') Scene.setInsets((w2, h2) => this.insetsFor(w2, h2));
  },
  insetsFor() { return this.insets || { top: 0, right: 0, bottom: 0, left: 0 }; },

  // ---------- the language: what is on screen is drawn again in it ----------

  languageChanged() {
    document.documentElement.lang = I18N.lang;
    // a card of the life is built again (a confirmation a screen opened stays as it is)
    if (Cards.stack.length && Cards.stack.every((c) => c.instance)) { Cards.clear(); this.cardIid = null; }
    if (Why.isOpen()) Why.close();
  },

  // ---------- fullscreen from a tap on a touch device (docs/mobile.md); iPhone Safari has none ----------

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

  // ---------- the keys: the overlay's button and the cheats (the game's own keys are ui/hud.js) ----------

  key(e) {
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    // the cheats: Shift + a key, keyboard only, never while typing (SPEC.md › Cheats)
    if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && !typing && S && this.screen === 'play') {
      const id = Cheats.forKey(e.code);
      if (id) {
        e.preventDefault();
        if (!e.repeat) this.cheat(id);
        return;
      }
    }
    // Space / Enter click the visible overlay button (AGENTS.md › Start/restart buttons)
    if (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
    if (t && (typing || t.tagName === 'BUTTON')) return;
    const btn = Array.from(document.querySelectorAll('#overlay .panel:not([hidden]) button.primary')).find((b) => b.offsetParent !== null);
    if (btn) { e.preventDefault(); btn.click(); }
  },
  cheat(id) {
    const before = S;
    if (this.skipping) this.stopSkip();
    let r = null;
    try { r = Cheats.run(id); } catch (err) { console.error('Cheats.run', id, err); }
    if (!r) return;
    // the screens follow the changed life: the card again (or none), the open tab drawn again
    Cards.clear();
    this.cardIid = null;
    this.resumeTo = 0;
    if (S !== before) { Save.clear(); if (Tabs.current) Tabs.close(); }
    Tabs.rerender();
    this.afterSteps();
    this.save();
  }
};

Game.boot();
