'use strict';

// Dev Life — game.js: the thin main loop and the flow between the screens (docs/code-layout.md). It boots the
// language, the scene and the start screen (ui/start.js: Welcome back or the title), starts a new life or continues a
// saved one, and each frame turns real time into game hours at the chosen speed (sim/clock.js), runs ⏭ in chunks
// per frame, opens the cards the sim opens (ui/card.js) with the auto-pause of the settings, then draws the scene
// (render/scene.js) and refreshes the HUD (ui/hud.js). It saves the life (sim/save.js) every AUTOSAVE_SECONDS while
// the time runs, at once after a decision, and synchronously when the page is hidden (the game pauses itself then),
// the birthday slot on the birthday; it measures the HUD for the scene's free part (Scene.setInsets); it wires the
// keys that are not the HUD's: Space / Enter on the visible overlay button, and the cheats (Shift + a key,
// sim/cheats.js; Shift+2…7 live a typical life a slice a frame with a progress banner). It also opens what the life
// asks for: a new offer's comparison (ui/offer-compare.js) by the auto-pause setting, the clock waiting while it or an
// interview is on screen; the 💼 tab on a promotion or a layoff; the full screen (shop, assembly, Codex) and the
// interview a saved life was on; a banner when a parcel comes; 🛒 Purchases on a tap on the desk in the scene.
// Owner: the integrator (spec/plan.md › Rules 4). Contract: spec/contracts.md › UI › The flow.
//
//   Game.newLife(opts)           opts = State.newLife's (name, look, born, background, dreams, difficulty); the seed
//                                from the clock; the old saves are cleared; the time starts at the setting's speed
//   Game.continueLife(state)     a saved or imported life, paused on the same minute, card and tab
//   Game.setSpeed(0..3) · Game.pause() · Game.resume() · Game.speed
//   Game.skip()                  ⏭: the clock runs as fast as it goes, a chunk a frame, until a card opens (again: stop)
//   Game.skipping                true while ⏭ runs
//   Game.setDifficulty(level)    in a running life: S.difficulty and S.difficultyLog
//   Game.save() → bool           the life into its slot now (the tools call it too)
//
// The saves' parts (session 5 · track B, marked "saves · S5·B"): the two-tab lock — a heartbeat in devLife.lock every
// LOCK_HEARTBEAT_MS; a tab that opens while another one lives shows "Dev Life is open in another tab" with **Use
// here** (Game.takeOver: the life read again from the slots), and the tab that lost the lock stops, stops saving and
// says so; *While away* — on Continue (and on coming back to a hidden page) with the setting on and at least
// WHILE_AWAY_MIN_SECONDS away, the life runs on for the time away (Save.awayStep, a chunk a frame) and a "While you
// were away" card sums it up; an imported file's log and collections are taken in (Save.adopt); a banner when a full
// device made the game shrink older details (saveSqueezed).
//   Game.takeOver()              "Use here": this tab takes the life over from another one
//   Game.away                    the While-away run in progress (Save.awayBegin's job) or null
//
// The cloud save (core/cloud.js, spec/cloud-save.md): Cloud.active — this tab lives the life (not locked out);
// Cloud.idle — a merge may run: the start screen, or the page just back in view with the time paused and nothing
// touched yet (Game.untouched); Cloud.onMerged — the life went on on another device further than here: the game comes
// back on Welcome back with it (as "Use here" does), the Dictionary's cache is read again. On coming back to the page
// While away waits for the first sync a moment (CLOUD_AWAY_WAIT_MS), so it lives on from the newest copy. A new life
// (and an imported one, and the cheat's restart) gets S.startedAt = now: the newer life wins a merge.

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
  calmTimer: 0,             // the calm loop's timer (paused, the start screen): the next frame FRAME_CALM_MS away
  tab: null,                // saves · S5·B: this tab's id in devLife.lock
  lockedOut: false,         // another tab holds the life: this one neither runs nor saves
  away: null,               // the While-away run in progress (Save.awayBegin's job)
  hiddenAt: 0,              // when the page was hidden (ms): the time away on coming back
  untouched: false,         // the cloud: the page came back in view and the player has not tapped or pressed a key yet

  boot() {
    I18N.load();
    document.documentElement.lang = I18N.lang;
    I18N.onChange(() => this.languageChanged());
    if (typeof Scene.attach === 'function') Scene.attach(document.getElementById('scene'));
    if (typeof Scene.setInsets === 'function') Scene.setInsets((w, h) => this.insetsFor(w, h));
    window.addEventListener('resize', () => { this.insetsAt = -1e9; this.wake(); });
    for (const type of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(type, () => this.wake(), { capture: true, passive: true });
    for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { this.untouched = false; }, { capture: true, passive: true });
    Bus.on('speed', () => this.wake());
    document.addEventListener('keydown', (e) => this.key(e));
    // the page hidden: the game pauses itself and saves synchronously (spec/saves.md › When it is saved)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.hidden(); else this.shown(); });
    window.addEventListener('pagehide', () => { this.hidden(); Save.lockRelease(); });   // saves · S5·B: the lock let go
    document.addEventListener('freeze', () => this.hidden());
    // a decision is saved at once: a card answered, a slider released, a setting or a purchase (any tap or change)
    Bus.on('cardDone', () => this.requestSave());
    document.addEventListener('change', () => this.requestSave(), true);
    document.addEventListener('pointerup', () => this.requestSave(), true);
    Bus.on('birthday', () => { this.birthdayDue = true; });
    Bus.on('open', (d) => this.openPlace(d));
    Bus.on('unlock', (d) => { if (d.kind === 'term' && typeof Glossary.met === 'function') Glossary.met(d.id); });
    // the career's moments: an offer's card (paused by the auto-pause setting), a promotion or a layoff to answer
    Bus.on('offer', (d) => this.onOffer(d && d.offer));
    Bus.on('review', (d) => { if (d && d.promotion && d.promotion.length) this.careerView('job'); });
    Bus.on('delivery', () => { if (this.screen === 'play') HUD.banner('📦 The parcel came: the box waits in 🛒 Purchases.', null, BANNER_MS * 1.5); });
    // a tap on the desk in the scene opens 🛒 Purchases (a swipe that pans the home is not a tap)
    const cv = document.getElementById('scene');
    if (cv) {
      cv.addEventListener('pointerdown', (e) => { this.downAt = [e.clientX, e.clientY]; });
      cv.addEventListener('click', (e) => this.sceneTap(e));
    }
    Sounds.init();                       // the Bus events → sounds; AudioEngine set itself up when its file loaded
    HUD.show(false);
    // ── saves · S5·B: the two-tab lock — this tab's heartbeat, or the message when another tab lives ──
    this.tab = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    Save.tab = this.tab;
    setInterval(() => this.lockBeat(), LOCK_HEARTBEAT_MS);
    window.addEventListener('storage', (e) => { if (e.key === KEYS.lock || e.key === null) this.lockBeat(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) this.lockBeat(); });
    Bus.on('saveSqueezed', () => {
      if (this.squeezeTold) return;
      this.squeezeTold = true;
      HUD.banner("The device's storage is almost full, so older details were made smaller. Export your life from the menu to keep it safe.", null, BANNER_MS * 2);
    });
    if (Save.lockOther(Date.now())) { this.lockedOut = true; StartScreen.show('elsewhere'); } else { Save.lockTake(Date.now()); StartScreen.show(); }
    // the cloud save (core/cloud.js): optional, never waited for
    Cloud.active = () => !this.lockedOut;
    Cloud.idle = () => this.cloudIdle();
    Cloud.onMerged = (parts) => this.cloudMerged(parts);
    Cloud.onChange = () => { if (StartScreen.isOpen()) StartScreen.renderAccount(); };
    Cloud.init();
    AppUpdate.watch(() => this.screen === 'start');
    requestAnimationFrame((t) => this.frame(t));
  },

  // ---------- the life ----------

  newLife(opts) {
    const o = Object.assign({}, opts || {}, { seed: Date.now() % 2147483647, startedAt: Date.now() });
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
    const same = !!saved && saved.seed === state.seed && saved.hero.name === state.hero.name;
    // (taking another life is explicit, like a new one: it wins a cloud merge over the life it replaced)
    if (!same) { Save.clear(); YearLog.clear(); state.startedAt = Date.now(); }
    const fallback = Save.lastLoad && Save.lastLoad.fallback && saved && saved.seed === state.seed;
    // ── saves · S5·B: an imported file's past years, Codex and Dictionary taken in; else the time away since the save ──
    const adopted = Save.adopt(state);
    if (adopted && typeof Glossary !== 'undefined') Glossary._rec = null;   // its cache of devLife.dictionary, read again
    const savedAt = !adopted && same && saved.hour === state.hour && Save.lastLoad && !Save.lastLoad.fallback ? Save.lastLoad.savedAt : null;
    this.away = null;
    S = state;
    Clock.ensure();
    this.enter();
    this.speed = 0;
    Bus.emit('speed', { speed: 0 });
    const tab = S.ui && S.ui.tab, dict = S.ui && S.ui.dict;
    if (tab) Tabs.open(tab);
    if (dict) Glossary.open(dict);
    // the full screen it was on (the shop, the assembly, the Codex) and an interview going on
    if (typeof PcTab !== 'undefined' && typeof PcTab.reopen === 'function') PcTab.reopen();
    if (S.career && S.career.interview && typeof InterviewUI !== 'undefined' && typeof InterviewUI.open === 'function') InterviewUI.open();
    if (fallback) HUD.banner("We couldn't read the last save, so we went back to your birthday, {date}.", { date: fmtDateLong(S.hour) }, BANNER_MS * 2);
    this.save();
    if (savedAt) this.startAway((Date.now() - savedAt) / 1000);
  },

  // the screens of the life that was (a new or a loaded life starts clean)
  leave() {
    this.skipping = false;
    this.cardIid = null;
    this.resumeTo = 0;
    this.forwarding = null;
    if (typeof Cards !== 'undefined') Cards.clear();
    if (Tabs.current) Tabs.close();
    // a full screen of the life that was (its S.ui.screen stays: the same life continued comes back to it)
    if (typeof PcTab !== 'undefined' && typeof PcTab.screenOpen === 'function' && PcTab.screenOpen()) {
      const keep = S && S.ui ? S.ui.screen : null;
      PcTab.closeScreen();
      if (S && S.ui) S.ui.screen = keep;
    }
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
    // calm: paused or on the start screen — nothing runs but the scene's idle animation, so the loop wakes only
    // FRAME_CALM_MS apart (the phone's battery, spec/screens.md › Performance) unless the scene has a walk or a fade
    const calm = !play || (this.speed === 0 && !this.skipping && !this.forwarding && !this.away);
    const drawn = play ? S : this.backdrop();
    if (drawn && typeof Scene.frame === 'function') Scene.frame(drawn, dt, calm);
    if (play) HUD.update(S);
    if (t - this.insetsAt > INSETS_POLL_MS) { this.insetsAt = t; this.measureInsets(); }
    if (calm && !(typeof Scene.busy === 'function' && Scene.busy())) {
      this.calmTimer = setTimeout(() => this.wake(), typeof FRAME_CALM_MS !== 'undefined' ? FRAME_CALM_MS : 120);
    } else requestAnimationFrame((t2) => this.frame(t2));
  },
  // the calm loop's next frame now (a tap, a key, a speed: the screen answers at once)
  wake() {
    if (!this.calmTimer) return;
    clearTimeout(this.calmTimer);
    this.calmTimer = 0;
    requestAnimationFrame((t2) => this.frame(t2));
  },

  // the Game pace setting (GAME_PACES): every speed runs this many times faster than DAY_SECONDS
  pace() {
    const p = +PauseMenu.setting('pace');
    return GAME_PACES.indexOf(p) >= 0 ? p : GAME_PACES[0];
  },

  // real seconds → game hours at the speed and the pace; the clock never runs while a card is open (sim/clock.js)
  tick(dt) {
    if (this.away) { this.awayFrame(); return; }   // saves · S5·B: While away runs first, a chunk a frame
    if (this.forwarding) { this.forwardFrame(); return; }
    if (this.skipping) this.skipFrame();
    else if (this.speed > 0 && !S.events.open && !this.careerOpen()) {
      S.frac += dt / DAY_SECONDS[this.speed] * this.pace() * 24;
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
    if (this.birthdayDue) {
      this.birthdayDue = false;
      Save.birthday();
      // the birthday report pauses the life unless Auto-pause is None; closing it resumes the speed it had
      if (typeof Birthday !== 'undefined' && PauseMenu.setting('autoPause') !== 'none') {
        const sp = this.speed;
        this.stopSkip(); this.pause(); this.resumeTo = 0;
        Birthday.onClose = () => { if (sp) this.setSpeed(sp); };
        Birthday.open();
      }
    }
    const open = S.events.open;
    if (open && open.iid !== this.cardIid) this.onCard(open);
    if (!open) {
      this.cardIid = null;
      if (this.resumeTo && this.speed === 0 && !PauseMenu.isOpen() && !this.careerOpen()) { const sp = this.resumeTo; this.resumeTo = 0; this.setSpeed(sp); }
    }
    // a layoff to answer: the 💼 tab on its job view, once
    const lo = S.career && S.career.layoff;
    if (lo && lo.at !== this.layoffAt) { this.layoffAt = lo.at; this.careerView('job'); }
  },

  // the offer's comparison or an interview on screen: the clock waits for them as for a card
  careerOpen() {
    return (typeof OfferCompare !== 'undefined' && typeof OfferCompare.isOpen === 'function' && OfferCompare.isOpen()) ||
      (typeof InterviewUI !== 'undefined' && typeof InterviewUI.isOpen === 'function' && InterviewUI.isOpen());
  },
  // a new offer (the Bus `offer`): its card, the time paused, when the auto-pause setting asks for it — All: every
  // offer, Important only: the ones Offers.pause calls important, None: never (the offer waits in 💼)
  onOffer(offer) {
    if (!S || this.screen !== 'play' || !offer || this.forwarding) return;
    const mode = PauseMenu.setting('autoPause');
    if (mode === 'none') return;
    const important = typeof Offers.pause !== 'function' || Offers.pause(offer) === 'important';
    if (mode !== 'all' && !important) return;
    if (typeof OfferCompare === 'undefined' || typeof OfferCompare.open !== 'function' || this.careerOpen()) return;
    setTimeout(() => {
      if (!S || this.screen !== 'play' || this.careerOpen() || !S.career.offers.some((o) => o.id === offer.id)) return;
      if (this.skipping) this.stopSkip();
      if (this.speed > 0) { const sp = this.speed; this.pause(); this.resumeTo = sp; }
      OfferCompare.open(offer.id, { onClose: () => this.afterSteps() });
    }, 0);
  },
  // the 💼 tab at a view (a promotion, a layoff)
  careerView(view) {
    if (!S || this.screen !== 'play' || this.forwarding) return;
    if (typeof CareerTab !== 'undefined' && typeof CareerTab.open === 'function') setTimeout(() => { if (S && this.screen === 'play') CareerTab.open(view); }, 0);
  },
  // a tap on the scene: the desk opens 🛒 Purchases
  sceneTap(e) {
    if (!S || this.screen !== 'play' || typeof Scene.pick !== 'function') return;
    const d = this.downAt;
    if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 10) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (Scene.pick(e.clientX - r.left, e.clientY - r.top) === 'desk') Tabs.open('pc');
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
      else if (d.what === 'life' && typeof LifeTab !== 'undefined') LifeTab.open(d.arg);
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
    if (!S || this.screen !== 'play' || this.lockedOut) return false;
    // saves · S5·B: another tab took the life over — this one stops before it writes
    if (Save.lockOther(Date.now())) { this.lostLock(); return false; }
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
    if (!this.hiddenAt) this.hiddenAt = Date.now();
    if (this.skipping) this.stopSkip();
    if (this.speed > 0) { this.resumeTo = 0; this.pause(); }
    this.save();
  },

  // ---------- saves · S5·B: the two-tab lock and While away ----------

  // the page seen again: the lock checked at once, and the time it was hidden lived (While away)
  shown() {
    const at = this.hiddenAt;
    this.hiddenAt = 0;
    this.untouched = true;
    this.lockBeat();
    if (!at || !S || this.screen !== 'play' || this.lockedOut || this.away) return;
    // signed in: the first sync a moment first — the life may have gone on on another device meanwhile
    const go = () => { if (S && this.screen === 'play' && !this.lockedOut && !this.away) this.startAway((Date.now() - at) / 1000); };
    if (Cloud.ready() && Cloud.active()) Cloud.afterSync(go, CLOUD_AWAY_WAIT_MS); else go();
  },
  // the heartbeat: still this tab's life, or another tab has taken it
  lockBeat() {
    // a tab that opened while another lived takes the life by itself once that one is gone (closed, or a page that
    // died without letting go); a tab that lost the life waits for Use here
    if (this.lockedOut) { if (!StartScreen.lost && !Save.lockOther(Date.now())) this.takeOver(); return; }
    if (!Save.lockBeat(Date.now())) this.lostLock();
  },
  // another tab took the life over: this one stops, saves nothing more and says so
  lostLock() {
    if (this.lockedOut) return;
    this.lockedOut = true;
    this.away = null;
    this.leave();
    if (this.speed > 0) { this.speed = 0; Bus.emit('speed', { speed: 0 }); }
    this.screen = 'start';
    HUD.show(false);
    StartScreen.lost = true;
    StartScreen.show('elsewhere');
  },
  // "Use here": this tab takes the life over; it is read again from the slots (the other tab's last save)
  takeOver() {
    Save.lockTake(Date.now());
    this.lockedOut = false;
    StartScreen.lost = false;
    this.leave();
    S = null;
    StartScreen.show();
  },

  // ---------- the cloud save (core/cloud.js) ----------

  // a merge may run: nothing of a life is going on that it could change under the player
  cloudIdle() {
    if (this.lockedOut) return false;
    if (this.screen === 'start') return true;
    return this.screen === 'play' && this.untouched && this.speed === 0 && !this.skipping && !this.away && !this.forwarding;
  },
  // a merge changed this device's parts (called at once, before anything can save the life in memory over them)
  cloudMerged(parts) {
    if (parts.kept && typeof Glossary !== 'undefined') Glossary._rec = null;   // its cache of devLife.dictionary, read again
    if (parts.life && this.screen === 'play') {
      // the life went on on another device: this one comes back on Welcome back with it, paused
      this.away = null;
      this.leave();
      if (this.speed > 0) { this.speed = 0; Bus.emit('speed', { speed: 0 }); }
      this.screen = 'start';
      HUD.show(false);
      S = null;
      StartScreen.show();
      return;
    }
    if (this.screen === 'start' && StartScreen.isOpen()) StartScreen.refresh();
  },

  // While away (SPEC.md › Never lost): with the setting on, the time away is lived, at most a game month
  startAway(seconds) {
    if (!S || !PauseMenu.setting('whileAway') || !(seconds >= WHILE_AWAY_MIN_SECONDS)) return;
    const hours = Save.awayHours(seconds, this.pace());
    if (!hours) return;
    if (this.skipping) this.stopSkip();
    if (this.speed > 0) this.pause();
    Cards.clear();
    this.cardIid = null;
    this.away = Save.awayBegin(hours);
    HUD.banner('Life goes on while you were away…', null, BANNER_MS);
  },
  awayFrame() {
    const t0 = performance.now();
    let done = false;
    while (!done && performance.now() - t0 < SKIP_FRAME_MS) done = Save.awayStep(this.away, WHILE_AWAY_HOURS_A_CALL);
    if (!done) return;
    const sum = Save.awaySummary(this.away);
    this.away = null;
    this.birthdayDue = false;
    if (this.speed > 0) this.pause();
    this.save();
    this.afterSteps();                 // a decision that stopped the run comes up (under the summary)
    if (sum.hours > 0) this.awayCard(sum);
  },
  // the "While you were away" card: the dates, the meters that moved, the money, the Life feed's newest lines
  awayCard(sum) {
    const esc = Glossary.esc;
    const meters = Object.keys(sum.meters).map((id) => {
      const m = METERS.find((x) => x.id === id);
      const d = sum.meters[id];
      return m ? '<span class="awayMeter">' + m.icon + ' ' + esc(tr(m.name)) + ' <b>' + Cards.arrow(d) + '</b></span>' : '';
    }).join(' ');
    const feed = sum.feed.slice(-WHILE_AWAY_FEED_LINES).reverse().map((f) => '<li>' + HUD.feedText(f) + '</li>').join('');
    const html = '<div class="cardText awayText">' +
      (meters ? '<p>' + meters + '</p>' : '') +
      '<p>🪙 ' + esc(fmtDelta(sum.worth)) + (sum.cards ? ' · ' + trh('Cards the autopilot answered: {n}', { n: sum.cards }) : '') + '</p>' +
      (feed ? '<ul class="awayFeed">' + feed + '</ul>' : '') +
      (sum.stopped ? '<p>' + trh('A decision is waiting for you.') + '</p>' : '') + '</div>';
    Cards.open({ title: 'While you were away', icon: '🌙', text: 'Life went on from {from} to {to}.',
      params: { from: fmtDate(sum.from), to: fmtDate(sum.to) }, html, choices: [{ label: 'OK', primary: true }] });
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
        // a box wider than tall sits on the top or the bottom (the now line, a phone's meters' strip, the tab bar's
        // pill), a taller one on a side (the meters' column, the side panel) — the nearer of the two
        const flat = r.width > r.height;
        const edge = flat ? (r.top + r.height / 2 < h / 2 ? 'top' : 'bottom') : (r.left + r.width / 2 < w / 2 ? 'left' : 'right');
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
    if (this.forwarding || this.away) return;     // a typical life (or the time away) is being lived: one at a time
    const before = S;
    if (this.skipping) this.stopSkip();
    let r = null;
    try { r = Cheats.run(id, { later: true }); } catch (err) { console.error('Cheats.run', id, err); }
    if (!r) return;
    if (id === 'shop' && typeof CodexUI !== 'undefined' && typeof CodexUI.showAll === 'function') CodexUI.showAll(true);
    if (r.job) {
      // Shift+2…7: the typical life runs a slice a frame (forwardFrame), the time paused, a progress banner
      Cards.clear();
      this.cardIid = null;
      if (this.speed > 0) this.pause();
      this.resumeTo = 0;
      this.forwarding = { job: r.job, r, bannerAt: 0, t0: performance.now() };
      return;
    }
    this.afterCheat(S !== before, id === 'birthday');
  },
  // the screens follow the changed life: the card again (or none), the open tab drawn again
  afterCheat(newLife, report) {
    Cards.clear();
    this.cardIid = null;
    // the speed a card paused stays (a cheat key while a card is open, Shift+O: the time runs on once it is answered)
    if (newLife) this.resumeTo = 0;
    if (newLife) { S.startedAt = Date.now(); Save.clear(); if (Tabs.current) Tabs.close(); }
    Tabs.rerender();
    // a cheat's jump writes the birthday slot but shows no birthday report (Shift+B opens one on purpose)
    if (this.birthdayDue && !report) { this.birthdayDue = false; Save.birthday(); }
    this.afterSteps();
    this.save();
  },
  // one frame of a typical life (Cheats.forwardStep): CHEAT_FORWARD_SLICE_MS of real time, the banner with the share done
  forwardFrame() {
    const f = this.forwarding;
    let done = false;
    try { done = Cheats.forwardStep(f.job, CHEAT_FORWARD_SLICE_MS); } catch (err) { console.error('Cheats.forwardStep', err); done = true; }
    const now = performance.now();
    if (!done && now - f.bannerAt > 400) {
      f.bannerAt = now;
      HUD.banner('Cheat: living a typical life… {date} ({n}%)', { date: fmtMonth(S.hour), n: Math.round(f.job.done / Math.max(1, f.job.total) * 100) }, 2000);
    }
    if (!done) return;
    this.forwarding = null;
    this.lastForwardMs = Math.round(now - f.t0);
    Bus.emit('cheat', { text: f.r.text, params: f.r.params });
    this.afterCheat(false);
  }
};

Game.boot();
