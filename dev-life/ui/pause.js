'use strict';

// Dev Life — ui/pause.js: the pause menu and the settings (SPEC.md › Settings, spec/screens.md › The start screen)
// in #overlay > #pause: Resume (Space / Enter, Esc), 📖 Dictionary, the Life Gallery, Save to Gallery (from age 30),
// then the settings — the language, the difficulty, Sound and Music, the speed at the start, Auto-pause, While away,
// New-word bubbles, Simple mode, the units, the game pace — and the life: Export life, Import life, New life (it asks first). The
// same settings open from the start screen (Settings). Owner: session 2 · track D (UI kit). Contract:
// spec/contracts.md › UI, Saves and storage (devLife.settings, devLife.difficulty, devLife.sound).
//
//   PauseMenu.open({ from: 'start' }?) · PauseMenu.close() · PauseMenu.isOpen()
//   PauseMenu.setting(key) → the value (devLife.settings, the difficulty's default where the player chose nothing)
//   PauseMenu.set(key, value) · PauseMenu.setSound(on)
// Settings keys: speed 1..3, autoPause 'all' | 'important' | 'none', whileAway, bubbles, simple, units 'metric' |
// 'imperial', music, pace 1 | 2 | 4 | 8 (GAME_PACES: every speed × it). bubbles and simple follow the difficulty until the player sets them (spec/words.md › Settings).
// game.js reads them through PauseMenu.setting (the speed to start at, the auto-pause of a card, while away).

const PauseMenu = {
  DEFAULTS: { speed: 1, autoPause: 'important', whileAway: false, bubbles: null, simple: null, units: 'metric', music: true, pace: 1 },

  el() { return document.getElementById('pause'); },
  isOpen() { return !this.el().hidden; },

  // ---------- the settings ----------

  stored() { return Store.json(KEYS.settings, {}) || {}; },
  difficulty() { const d = S ? S.difficulty : Store.get(KEYS.difficulty); return DIFFICULTY[d] ? d : 'medium'; },
  setting(key) {
    const v = this.stored()[key];
    if (v !== undefined && v !== null) return v;
    if (key === 'bubbles' || key === 'simple') return !!DIFFICULTY[this.difficulty()][key];
    return this.DEFAULTS[key];
  },
  set(key, value) {
    const s = this.stored();
    s[key] = value;
    Store.setJson(KEYS.settings, s);
  },
  sound() { return Store.get(KEYS.sound) !== 'off'; },
  // the switch applies at once, through the one master gain (AGENTS.md › Sound)
  setSound(on) {
    Store.set(KEYS.sound, on ? 'on' : 'off');
    if (typeof AudioEngine.setSound === 'function') AudioEngine.setSound(on);
  },
  setMusic(on) {
    this.set('music', on);
    if (typeof AudioEngine.setMusic === 'function') AudioEngine.setMusic(on);
  },
  // a difficulty changed in a running life is the sim's (S.difficulty, S.difficultyLog), through Game.setDifficulty;
  // the next life's is devLife.difficulty
  setDifficulty(level) {
    Store.set(KEYS.difficulty, level);
    if (S && typeof Game !== 'undefined' && typeof Game.setDifficulty === 'function') Game.setDifficulty(level);
  },

  // ---------- the menu ----------

  open(opts) {
    const o = opts || {};
    const el = this.el();
    this.from = o.from || null;
    if (!this.listening) {
      this.listening = true;
      el.addEventListener('click', (e) => this.click(e));
      el.addEventListener('change', (e) => { if (e.target.classList.contains('importFile')) this.importFile(e.target.files && e.target.files[0]); });
      I18N.onChange(() => { if (this.isOpen()) this.render(); });
    }
    if (!this.isOpen() && this.from !== 'start' && typeof Game !== 'undefined') {
      this.wasSpeed = Game.speed || 0;
      if (Game.speed > 0 && Game.pause) Game.pause();
    }
    if (typeof Glossary !== 'undefined') Glossary.closeBubble();
    document.getElementById('start').hidden = true;
    el.hidden = false;
    this.render();
  },
  close() {
    if (!this.isOpen()) return;
    this.el().hidden = true;
    if (this.from === 'start') { StartScreen.show(StartScreen.view === 'new' ? 'new' : null); return; }
    if (this.wasSpeed > 0 && typeof Game !== 'undefined' && Game.setSpeed) Game.setSpeed(this.wasSpeed);
    this.wasSpeed = 0;
  },

  render() {
    const el = this.el();
    const inLife = !!S && this.from !== 'start';
    const pill = (key, v, on, label) => '<button type="button" data-set="' + key + '" data-v="' + v + '" aria-pressed="' + on + '">' + label + '</button>';
    const row = (name, pills, note) => '<div class="setRow"><span class="optName">' + name + '</span><div class="seg">' + pills + '</div>' +
      (note ? '<p class="optNote">' + note + '</p>' : '') + '</div>';
    const onOff = (key, val) => pill(key, 'on', !!val, trh('On')) + pill(key, 'off', !val, trh('Off'));
    const d = this.difficulty(), sp = this.setting('speed'), ap = this.setting('autoPause');
    const age = S ? State.age() : 0;
    const gallery = typeof GalleryUI !== 'undefined' && typeof GalleryUI.open === 'function';
    const canSave = inLife && age >= 30 && typeof Gallery.add === 'function' && typeof Gallery.entry === 'function';
    el.className = 'panel pauseMenu';
    el.innerHTML =
      '<div class="langPick"></div>' +
      '<h2>' + (inLife ? trh('Paused') : trh('Settings')) + '</h2>' +
      '<button type="button" class="primary big" data-go="resume">' + (inLife ? '▶ ' + trh('Resume') : trh('Back')) + '</button>' +
      '<div class="btnRow center">' +
        '<button type="button" class="ghost" data-go="dict">' + trh('📖 Dictionary') + '</button>' +
        (gallery ? '<button type="button" class="ghost" data-go="gallery">' + trh('Life Gallery') + '</button>' : '') +
        (canSave ? '<button type="button" class="ghost" data-go="save-gallery">' + trh('Save to Gallery') + '</button>' : '') +
      '</div>' +
      '<div class="setGrid">' +
        row(trh('Difficulty'), pill('difficulty', 'easy', d === 'easy', trh('Easy')) + pill('difficulty', 'medium', d === 'medium', trh('Medium')) +
          pill('difficulty', 'hard', d === 'hard', trh('Hard')), inLife ? trh('A change counts from now on; the Memoir notes it.') : '') +
        row(trh('Sound'), onOff('sound', this.sound())) +
        row(trh('Music'), onOff('music', this.setting('music'))) +
        row(trh('Speed at the start'), pill('speed', 1, sp === 1, '▶') + pill('speed', 2, sp === 2, '▶▶') + pill('speed', 3, sp === 3, '▶▶▶')) +
        row(trh('Pause for cards'), pill('autoPause', 'all', ap === 'all', trh('All')) + pill('autoPause', 'important', ap === 'important', trh('Important only')) +
          pill('autoPause', 'none', ap === 'none', trh('None'))) +
        row(trh("Life goes on while I'm away"), onOff('whileAway', this.setting('whileAway')), trh('At most one game month; the autopilot answers the cards.')) +
        row(trh('New-word bubbles'), onOff('bubbles', this.setting('bubbles')), trh('A new word explains itself once.')) +
        row(trh('Simple mode'), onOff('simple', this.setting('simple')), trh('Chances and percents as words.')) +
        row(trh('Units'), pill('units', 'metric', this.setting('units') === 'metric', trh('kg, cm')) + pill('units', 'imperial', this.setting('units') === 'imperial', trh('lb, ft'))) +
        row(trh('Game pace'), GAME_PACES.map((p) => pill('pace', p, +this.setting('pace') === p, p + '×')).join(''), trh('Every speed this many times faster.')) +
      '</div>' +
      '<h3>' + trh('Your life') + '</h3>' +
      (this.pendingImport && S ? '<div class="confirmBox"><p>' + trh("{name}'s life ({year}) will be replaced by {other}'s life from the file.",
        { name: S.hero.name, year: Cal.at(S.hour).y, other: this.pendingImport.hero ? this.pendingImport.hero.name : '' }) + '</p>' +
        '<div class="btnRow center"><button type="button" class="ghost" data-go="keep-life">' + trh('Keep this life') + '</button>' +
        '<button type="button" class="ghost danger" data-go="load-import">' + trh('Load the file') + '</button></div></div>' : '') +
      '<div class="btnRow center">' +
        (inLife && typeof Save.export === 'function' ? '<button type="button" class="ghost" data-go="export">' + trh('Export life') + '</button>' : '') +
        (typeof Save.import === 'function' ? '<button type="button" class="ghost" data-go="import">' + trh('Import life') + '</button>' : '') +
        (inLife ? '<button type="button" class="ghost" data-go="newlife">' + trh('New life') + '</button>' : '') +
      '</div>' +
      '<p class="importMsg" hidden></p>' +
      '<input type="file" class="importFile" accept=".json,application/json" hidden>' +
      (inLife ? '<p class="optNote">' + trh('Your life is saved by itself all the time.') + '</p>' : '');
    I18N.buildPickers(el);
  },

  click(e) {
    const b = e.target.closest('button');
    if (!b || b.closest('.langPick')) return;
    const d = b.dataset;
    if (d.set) {
      const v = d.v;
      if (d.set === 'difficulty') this.setDifficulty(v);
      else if (d.set === 'sound') this.setSound(v === 'on');
      else if (d.set === 'music') this.setMusic(v === 'on');
      else if (d.set === 'speed' || d.set === 'pace') this.set(d.set, +v);
      else if (v === 'on' || v === 'off') this.set(d.set, v === 'on');
      else this.set(d.set, v);
      this.render();
      return;
    }
    const go = d.go;
    if (go === 'resume') this.close();
    else if (go === 'dict') Glossary.open();
    else if (go === 'gallery') GalleryUI.open();
    else if (go === 'save-gallery') {
      try { Gallery.add(Gallery.entry(S)); HUD.banner("{name}'s life is in the Gallery.", { name: S.hero.name }); } catch (err) { console.error(err); }
    } else if (go === 'export') this.exportLife();
    else if (go === 'import') this.el().querySelector('.importFile').click();
    else if (go === 'newlife') { this.el().hidden = true; StartScreen.show('confirm'); }
    else if (go === 'load-import') this.loadImported(this.pendingImport);
    else if (go === 'keep-life') { this.pendingImport = null; this.render(); }
  },

  // Export life: the save as a file dev-life-<name>-<yyyy-mm-dd>.json (the game's date; spec/saves.md › Coming back)
  exportLife() {
    let text;
    try { text = Save.export(); } catch (e) { console.error('Save.export failed', e); return; }
    if (!text) return;
    const a = Cal.at(S.hour);
    const slug = String(S.hero.name).toLowerCase().replace(/[^a-z0-9а-яёåäö]+/gi, '-').replace(/^-|-$/g, '') || 'life';
    const name = 'dev-life-' + slug + '-' + a.y + '-' + String(a.m).padStart(2, '0') + '-' + String(a.d).padStart(2, '0') + '.json';
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  loadImported(state) {
    this.pendingImport = null;
    this.el().hidden = true;
    this.wasSpeed = 0;
    if (typeof Cards !== 'undefined') Cards.clear();
    if (typeof Game !== 'undefined' && typeof Game.continueLife === 'function') Game.continueLife(state);
  },
  // Import life: checked and migrated by Save.import; with a life running it asks before replacing it
  importFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let state = null;
      try { state = Save.import(String(reader.result)); } catch (e) { state = null; }
      const msg = this.el().querySelector('.importMsg');
      if (!state) { msg.hidden = false; msg.innerHTML = trh('This file is not a Dev Life save.'); return; }
      if (!S) { this.loadImported(state); return; }
      this.pendingImport = state;
      this.render();
    };
    reader.readAsText(file);
  }
};
