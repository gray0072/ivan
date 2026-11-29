'use strict';

// Dev Life — ui/start.js: the start screen (spec/screens.md › The start screen, spec/saves.md › Coming back) in
// #overlay > #start. With a life saved: **Welcome back** — the name, the date and the clock, where the player stopped,
// **Continue** (Space / Enter; on a phone the same tap goes fullscreen), and Life Gallery · New life · Settings.
// Otherwise the title: the game's name, **New life**, Import life, the Life Gallery when it has lives, the difficulty
// Easy · Medium · Hard (devLife.difficulty), Sound On / Off (devLife.sound) and the language EN · RU · SV. **New
// life** opens the form: the name, the look, the birthday, the family's background, the Life Dreams (when
// data/goals.js has them), the difficulty and the sound; with a life running it first asks, offering to keep that
// life in the Gallery as unfinished. Owner: session 2 · track D (UI kit). Contract: spec/contracts.md › UI.
//
//   StartScreen.show(view?) · StartScreen.hide() · StartScreen.isOpen()     view: 'welcome' | 'title' | 'new' | 'confirm' |
//                            'elsewhere' (saves · S5·B: "Dev Life is open in another tab" with Use here → Game.takeOver;
//                            StartScreen.lost: this tab had the life and stopped saving)
// It never writes S: the life goes to game.js —
//   Game.newLife(opts)       opts = { name, look, born: { y, m, d }, background, dreams, difficulty } (State.newLife's)
//   Game.continueLife(state) a saved or imported life, paused on the minute it was saved
// CONTRACT: Gallery.add / Gallery.entry and GalleryUI.open (S5·A, S5·C) are called only when they exist.
//
// The cloud save's account row (core/cloud.js, spec/cloud-save.md) on Welcome back and the title: **Sign in with
// Google** with a line on what it is for; signed in, the status dot, the e-mail and **Sign out**; when the account's
// copy could not be read, **Couldn't load your cloud progress** with **Try again** / **Play with the progress on this
// device**. A life taken from the cloud says so on Welcome back (Save.lastLoad.cloud).
//   StartScreen.renderAccount()   the row drawn again in place (Cloud.onChange) · StartScreen.refresh()   the saved
//                                 life read again after a merge (Welcome back or the title drawn again)

// Google's "G", on the sign-in button (an image of the brand, not an icon of the game)
const GOOGLE_G_SVG = '<svg class="gLogo" viewBox="0 0 48 48" aria-hidden="true">' +
  '<path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/>' +
  '<path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4 6.8-10 6.8-17.3z"/>' +
  '<path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6.1z"/>' +
  '<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

const StartScreen = {
  view: null,
  saved: null,

  // the look's choices: the puppet's parameters (art/hero.js) and the swatches' colours (visual only)
  SKINS: ['#f3d3bd', '#e5b796', '#c98e66', '#9c6644', '#6b4430'],
  HAIRS: ['#2b211b', '#5a3a22', '#8a5a33', '#c79a56', '#b84a2a', '#8f8f96'],
  HAIR_KINDS: ['short', 'long', 'curly'],
  BIRTH_MIN: '1991-09-02',
  BIRTH_MAX: '1992-09-01',

  el() { return document.getElementById('start'); },
  isOpen() { return !this.el().hidden; },

  show(view) {
    const el = this.el();
    if (!this.listening) {
      this.listening = true;
      I18N.onChange(() => { if (this.isOpen()) this.render(); });
      el.addEventListener('click', (e) => this.click(e));
      el.addEventListener('input', (e) => this.input(e));
      el.addEventListener('change', (e) => this.input(e));
    }
    this.saved = this.loadSaved();
    this.view = view || (this.saved ? 'welcome' : 'title');
    if (!this.form) this.resetForm();
    document.getElementById('pause').hidden = true;
    el.hidden = false;
    this.render();
    if (typeof Cloud !== 'undefined') Cloud.idleNow();   // an idle moment: a cloud upload that waited goes now
  },
  hide() { this.el().hidden = true; },
  // a cloud merge changed the saves: Welcome back / the title drawn again (the form and the questions stay)
  refresh() {
    this.saved = this.loadSaved();
    if (this.view === 'welcome' || this.view === 'title') { this.view = this.saved ? 'welcome' : 'title'; this.render(); }
  },
  // the life to come back to: the running one (from the pause menu) or the saved one
  loadSaved() {
    if (typeof Save.load !== 'function') return null;
    try { return Save.load() || null; } catch (e) { console.error('Save.load failed', e); return null; }
  },
  life() { return S || this.saved; },
  resetForm() {
    const diff = Store.get(KEYS.difficulty);
    this.form = {
      name: 'Alex', look: { body: 'a', skin: 2, hair: 'short', hairColor: 1 },
      born: DEFAULT_BIRTH.y + '-' + String(DEFAULT_BIRTH.m).padStart(2, '0') + '-' + String(DEFAULT_BIRTH.d).padStart(2, '0'),
      background: 'modest', dreams: [], difficulty: DIFFICULTY[diff] ? diff : 'medium', keep: true
    };
  },

  // ---------- the views ----------

  render() {
    const el = this.el();
    const html = { welcome: () => this.welcomeHtml(), title: () => this.titleHtml(), new: () => this.newHtml(), confirm: () => this.confirmHtml(),
      elsewhere: () => this.elsewhereHtml() }[this.view]();
    el.innerHTML = '<div class="langPick"></div>' + html;
    el.className = 'panel start-' + this.view;
    I18N.buildPickers(el);
    this.preview();
    const first = el.querySelector('button.primary');
    if (first && window.matchMedia && matchMedia('(hover: hover)').matches) first.focus({ preventScroll: true });
  },
  welcomeHtml() {
    const s = this.saved || S;
    const esc = Glossary.esc;
    const where = this.whereHtml(s);
    const ll = this.saved && Save.lastLoad;
    const cloud = ll && ll.cloud && ll.savedAt
      ? '<p class="wbCloud">' + trh('Saved on another device at {t}.', { t: new Date(ll.savedAt).toLocaleString(I18N.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }) + '</p>'
      : '';
    return '<h1 class="wbTitle">' + trh('Welcome back, {name}!', { name: s.hero.name }) + '</h1>' +
      '<p class="wbWhen">' + esc(fmtDate(s.hour)) + ' · ' + esc(fmtTime(s.hour, s.frac)) + ' · ' + esc(this.stage(s)) + '</p>' +
      (where ? '<p class="wbWhere">' + where + '</p>' : '') + cloud +
      '<button type="button" class="primary big" data-go="continue">▶ ' + trh('Continue') + '</button>' +
      '<div class="startLinks">' +
        (this.galleryOn() ? '<button type="button" class="link" data-go="gallery">' + trh('Life Gallery') + '</button>' : '') +
        '<button type="button" class="link" data-go="newlife">' + trh('New life') + '</button>' +
        '<button type="button" class="link" data-go="settings">' + trh('Settings') + '</button>' +
      '</div>' + this.accountHtml();
  },
  // "2nd year" / the job's title — the stage of the life in a few words
  stage(s) {
    const age = Cal.age(s.hero.born, s.hour);
    if (s.uni && UniTab.STUDYING.indexOf(s.uni.status) >= 0 && !s.job) return tr('age {age}, year {n} at the university', { age, n: s.uni.year });
    return tr('age {age}', { age });
  },
  // where the player stopped: the open card, else the open tab
  whereHtml(s) {
    const open = s.events && s.events.open;
    const card = open && typeof EVENT_CARDS !== 'undefined' && EVENT_CARDS.find((c) => c.id === open.id);
    if (card) return trh('You stopped at: {card}.', { card: Glossary.plain(tr(card.title, Cards.textParams(open.params))) });
    const tab = s.ui && s.ui.tab && Tabs.def(s.ui.tab);
    if (tab) return trh('You stopped in the {tab} tab.', { tab: tab.icon + ' ' + tr(tab.title) });
    return '';
  },
  // saves · S5·B: the life is open in another tab (the two-tab lock, game.js)
  elsewhereHtml() {
    return '<h2>' + trh('Dev Life is open in another tab') + '</h2>' +
      '<p>' + trh(this.lost ? 'This tab stopped saving: the life went on in another tab.' : 'Only one tab can live the life at a time, so two tabs never write over each other.') + '</p>' +
      '<button type="button" class="primary big" data-go="usehere">' + trh('Use here') + '</button>';
  },
  titleHtml() {
    return '<h1 class="gameName">Dev Life</h1>' +
      '<p class="tagline">' + trh("A programmer's life, from the first day of university in 2010 to the 50th birthday.") + '</p>' +
      '<div class="titleArt" aria-hidden="true"><span>💻</span><span>☕</span><span>🌙</span></div>' +
      '<button type="button" class="primary big" data-go="newlife">' + trh('New life') + '</button>' +
      '<div class="startLinks">' +
        (typeof Save.import === 'function' ? '<button type="button" class="link" data-go="import">' + trh('Import life') + '</button>' : '') +
        (this.galleryOn() ? '<button type="button" class="link" data-go="gallery">' + trh('Life Gallery') + '</button>' : '') +
      '</div>' +
      this.optionsHtml() +
      '<input type="file" class="importFile" accept=".json,application/json" hidden>' +
      '<p class="importMsg" hidden></p>' + this.accountHtml();
  },

  // ---------- the cloud save's account row (core/cloud.js) ----------

  accountHtml() { return '<div class="account" id="accountRow">' + this.accountInner() + '</div>'; },
  renderAccount() {
    const row = document.getElementById('accountRow');
    if (row) { row.innerHTML = this.accountInner(); row.hidden = !row.innerHTML; }
  },
  accountInner() {
    if (typeof Cloud === 'undefined') return '';
    const st = Cloud.status;
    if (st === 'unavailable') return '';
    const esc = Glossary.esc;
    const signIn = '<button type="button" class="ghost small cloudIn" data-cloud="in">' + GOOGLE_G_SVG + trh('Sign in with Google') + '</button>';
    const notice = Cloud.notice ? '<p class="cloudNotice">' + trh(Cloud.notice === 'offline' ? 'No network — sign in once you are online.' : 'The sign-in did not finish — try again.') + '</p>' : '';
    if (st === 'off') return signIn + '<p class="cloudFine">' + trh('Keep your life, the Life Gallery and the Codex in the cloud and play on any device.') + '</p>' + notice;
    const email = Cloud.email ? '<p class="cloudFine">' + esc(Cloud.email) + '</p>' : '';
    if (st === 'loadFailed') {
      return '<span class="cloudState loadFailed">' + trh("Couldn't load your cloud progress") + '</span>' +
        '<div class="cloudChoice"><button type="button" class="ghost small" data-cloud="retry">' + trh('Try again') + '</button>' +
        '<button type="button" class="ghost small" data-cloud="local">' + trh('Play with the progress on this device') + '</button></div>' + email;
    }
    const text = { syncing: 'Syncing…', synced: 'Synced', error: 'Sync failed — it tries again later',
      local: 'Playing with the progress on this device — it syncs once the network is back',
      signedOut: 'Signed out — sign in again to sync' }[st];
    return '<span class="cloudState ' + st + '">' + trh(text) + '</span>' +
      (st === 'signedOut' ? signIn : '<button type="button" class="ghost small" data-cloud="out">' + trh('Sign out') + '</button>') + email + notice;
  },
  // the difficulty and the sound, the same on the title and in the form
  optionsHtml() {
    const d = this.form.difficulty, snd = Store.get(KEYS.sound) !== 'off';
    const pill = (attr, v, on, label) => '<button type="button" ' + attr + '="' + v + '" aria-pressed="' + on + '">' + label + '</button>';
    return '<div class="optRow"><span class="optName">' + trh('Difficulty') + '</span><div class="seg">' +
        pill('data-diff', 'easy', d === 'easy', trh('Easy')) + pill('data-diff', 'medium', d === 'medium', trh('Medium')) + pill('data-diff', 'hard', d === 'hard', trh('Hard')) +
      '</div></div><p class="optNote">' + trh(this.diffNote(d)) + '</p>' +
      '<div class="optRow"><span class="optName">' + trh('Sound') + '</span><div class="seg">' +
        pill('data-sound', 'on', snd, trh('On')) + pill('data-sound', 'off', !snd, trh('Off')) + '</div></div>';
  },
  diffNote(d) {
    return ({ easy: 'Cozy: the meters drift slowly, pay is higher, exams are kinder.',
      medium: 'As life goes: the numbers as written.',
      hard: 'Realistic: faster drift, lower pay, harder exams. Still never lost.' })[d];
  },
  newHtml() {
    const f = this.form, esc = Glossary.esc;
    const pill = (attr, v, on, label) => '<button type="button" ' + attr + '="' + v + '" aria-pressed="' + on + '">' + label + '</button>';
    const sw = (attr, list, cur) => list.map((c, i) => '<button type="button" class="swatch" ' + attr + '="' + i + '" aria-pressed="' + (cur === i) + '" style="--sw:' + c + '"></button>').join('');
    const help = (kr) => fmtMoney(kr);
    const dreams = typeof DREAMS !== 'undefined' && DREAMS.length
      ? '<div class="formRow"><span class="optName">' + trh('Three Life Dreams') + '</span><div class="chips">' + DREAMS.map((d) =>
        '<button type="button" class="chip" data-dream="' + d.id + '" aria-pressed="' + (f.dreams.indexOf(d.id) >= 0) + '">' + (d.icon || '') + ' ' + esc(tr(d.name)) + '</button>').join('') + '</div></div>'
      : '';
    return '<h2>' + trh('New life') + '</h2>' +
      '<div class="newGrid"><div class="heroBox"><canvas class="heroPrev" width="120" height="160"></canvas></div><div class="newForm">' +
      '<label class="formRow"><span class="optName">' + trh('Name') + '</span><input type="text" class="nameIn" maxlength="' + NAME_MAX + '" value="' + esc(f.name) + '" autocomplete="off"></label>' +
      '<div class="formRow"><span class="optName">' + trh('Look') + '</span><div class="lookRows">' +
        '<div class="seg">' + pill('data-body', 'a', f.look.body === 'a', trh('Body A')) + pill('data-body', 'b', f.look.body === 'b', trh('Body B')) + '</div>' +
        '<div class="swatches">' + sw('data-skin', this.SKINS, f.look.skin) + '</div>' +
        '<div class="seg">' + this.HAIR_KINDS.map((h) => pill('data-hair', h, f.look.hair === h, this.hairName(h))).join('') + '</div>' +
        '<div class="swatches">' + sw('data-haircolor', this.HAIRS, f.look.hairColor) + '</div>' +
      '</div></div>' +
      '<label class="formRow"><span class="optName">' + trh('Birthday') + '</span><input type="date" class="bornIn" min="' + this.BIRTH_MIN + '" max="' + this.BIRTH_MAX + '" value="' + f.born + '"></label>' +
      '</div></div>' +
      '<div class="formRow"><span class="optName">' + trh('Your family') + '</span><div class="seg col3">' +
        pill('data-bg', 'generous', f.background === 'generous', trh('Generous') + '<small>' + trh('help {n} a month', { n: help(PARENTS_HELP.generous) }) + '</small>') +
        pill('data-bg', 'modest', f.background === 'modest', trh('Modest') + '<small>' + trh('help {n} a month', { n: help(PARENTS_HELP.modest) }) + '</small>') +
        pill('data-bg', 'none', f.background === 'none', trh('None') + '<small>' + trh('a [[social stipend|stipend]] instead') + '</small>') +
      '</div></div>' +
      dreams + this.optionsHtml() +
      '<div class="btnRow end"><button type="button" class="ghost" data-go="back">' + trh('Back') + '</button>' +
      '<button type="button" class="primary" data-go="start">' + trh('Start the life') + '</button></div>';
  },
  hairName(h) { return ({ short: tr('Short hair'), long: tr('Long hair'), curly: tr('Curly hair') })[h]; },
  confirmHtml() {
    const s = this.life();
    const p = { name: s.hero.name, year: Cal.at(s.hour).y, age: Cal.age(s.hero.born, s.hour) };
    const canKeep = typeof Gallery.add === 'function' && typeof Gallery.entry === 'function';
    return '<h2>' + trh('Start a new life?') + '</h2>' +
      '<p>' + trh("{name}'s life ({year}, age {age}) will end.", p) + '</p>' +
      (canKeep ? '<label class="check"><input type="checkbox" class="keepIn"' + (this.form.keep ? ' checked' : '') + '> ' + trh('Save {name} to the Gallery as unfinished', p) + '</label>' : '') +
      '<div class="btnRow end"><button type="button" class="primary" data-go="cancel">' + trh('Cancel') + '</button>' +
      '<button type="button" class="ghost" data-go="replace">' + trh('Start a new life') + '</button></div>';
  },
  // the hero as the puppet draws them (art/hero.js), when it can
  preview() {
    const cv = this.el().querySelector('.heroPrev');
    if (!cv) return;
    if (typeof HeroArt === 'undefined' || typeof HeroArt.draw !== 'function') { cv.closest('.heroBox').classList.add('empty'); return; }
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    try {
      HeroArt.draw(ctx, cv.width / 2, cv.height - 8, 80, { pose: 'stand', t: 0, facing: 1, age: 18, heightCm: START_HEIGHT_CM, weightKg: START_WEIGHT_KG,
        look: Object.assign({ eyes: 0, beard: false }, this.form.look), glasses: false, clothes: 'hoodie', mood: 1 });
    } catch (e) { cv.closest('.heroBox').classList.add('empty'); }
  },

  // ---------- the taps ----------

  click(e) {
    const b = e.target.closest('button');
    if (!b || b.closest('.langPick')) return;
    const f = this.form, d = b.dataset;
    if (d.cloud) {
      if (d.cloud === 'in') Cloud.signIn();
      else if (d.cloud === 'retry') Cloud.retry();
      else if (d.cloud === 'local') Cloud.playLocal();
      else Cloud.signOut();
      this.renderAccount();
      return;
    }
    if (d.diff) { f.difficulty = d.diff; Store.set(KEYS.difficulty, d.diff); this.render(); return; }
    if (d.sound) { PauseMenu.setSound(d.sound === 'on'); this.render(); return; }
    if (d.body) { f.look.body = d.body; this.render(); return; }
    if (d.skin !== undefined) { f.look.skin = +d.skin; this.render(); return; }
    if (d.hair) { f.look.hair = d.hair; this.render(); return; }
    if (d.haircolor !== undefined) { f.look.hairColor = +d.haircolor; this.render(); return; }
    if (d.bg) { f.background = d.bg; this.render(); return; }
    if (d.dream) {
      const i = f.dreams.indexOf(d.dream);
      if (i >= 0) f.dreams.splice(i, 1); else if (f.dreams.length < 3) f.dreams.push(d.dream);
      this.render();
      return;
    }
    if (d.go) this.go(d.go);
  },
  input(e) {
    const t = e.target;
    if (t.classList.contains('nameIn')) this.form.name = t.value.slice(0, NAME_MAX);
    else if (t.classList.contains('bornIn') && t.value) this.form.born = t.value < this.BIRTH_MIN ? this.BIRTH_MIN : t.value > this.BIRTH_MAX ? this.BIRTH_MAX : t.value;
    else if (t.classList.contains('keepIn')) this.form.keep = t.checked;
    else if (t.classList.contains('importFile') && e.type === 'change') this.importFile(t.files && t.files[0]);
  },
  go(what) {
    if (what === 'continue') {
      if (typeof Game !== 'undefined' && Game.fullscreen) Game.fullscreen();
      const state = this.saved || S;
      this.hide();
      if (typeof Game !== 'undefined' && typeof Game.continueLife === 'function') Game.continueLife(state);
    } else if (what === 'newlife') {
      this.resetForm();
      this.view = this.life() ? 'confirm' : 'new';
      this.render();
    } else if (what === 'cancel') {
      // back where the question came from: Welcome back, or the pause menu of the running life
      if (this.saved) { this.view = 'welcome'; this.render(); } else if (S) PauseMenu.open(); else { this.view = 'title'; this.render(); }
    } else if (what === 'replace') {
      const s = this.life();
      if (this.form.keep && s && typeof Gallery.add === 'function' && typeof Gallery.entry === 'function') {
        try { Gallery.add(Gallery.entry(s)); } catch (e) { console.error('Gallery.add failed', e); }
      }
      this.view = 'new';
      this.render();
    } else if (what === 'back') {
      this.view = this.saved ? 'welcome' : 'title';
      this.render();
    } else if (what === 'start') {
      this.start();
    } else if (what === 'settings') {
      PauseMenu.open({ from: 'start' });
    } else if (what === 'gallery') {
      if (typeof GalleryUI.open === 'function') GalleryUI.open();
    } else if (what === 'usehere') {
      if (typeof Game !== 'undefined' && typeof Game.takeOver === 'function') Game.takeOver();
    } else if (what === 'import') {
      this.el().querySelector('.importFile').click();
    }
  },
  galleryOn() {
    if (typeof GalleryUI === 'undefined' || typeof GalleryUI.open !== 'function' || typeof Gallery.list !== 'function') return false;
    try { return Gallery.list().length > 0; } catch (e) { return false; }
  },
  start() {
    const f = this.form;
    const b = f.born.split('-').map(Number);
    const opts = { name: (f.name || '').trim() || 'Alex', look: Object.assign({}, f.look), born: { y: b[0], m: b[1], d: b[2] },
      background: f.background, dreams: f.dreams.slice(0, 3), difficulty: f.difficulty, start: 'freshman' };
    Store.set(KEYS.difficulty, f.difficulty);
    if (typeof Game !== 'undefined' && Game.fullscreen) Game.fullscreen();
    this.hide();
    this.saved = null;
    if (typeof Cards !== 'undefined') Cards.clear();
    if (typeof Game !== 'undefined' && typeof Game.newLife === 'function') Game.newLife(opts);
  },
  // Import life (spec/saves.md › Coming back): the file checked and migrated by Save.import, then continued
  importFile(file) {
    if (!file) return;
    const msg = this.el().querySelector('.importMsg');
    const reader = new FileReader();
    reader.onload = () => {
      let state = null;
      try { state = Save.import(String(reader.result)); } catch (e) { state = null; }
      if (!state) { msg.hidden = false; msg.innerHTML = trh('This file is not a Dev Life save.'); return; }
      this.saved = state;
      this.view = 'welcome';
      this.render();
    };
    reader.readAsText(file);
  }
};
