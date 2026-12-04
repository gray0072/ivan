'use strict';

// Sky Hub — the player's settings: the difficulty last picked (skyHub.difficulty), the sound on or off (skyHub.sound,
// on by default; read before the first sound), the language (core/i18n.js, skyHub.lang) and the settings object
// (skyHub.settings.v1, SETTINGS_DEFAULTS in constants.js — track C adds its own keys there). Every change is saved at
// once. Used by ui/screens.js, ui/newgame.js, core/audio.js and game.js.

const Settings = {
  data: Object.assign({}, SETTINGS_DEFAULTS),
  load() {
    const v = Store.getJSON(STORE_KEYS.settings, {});
    this.data = Object.assign({}, SETTINGS_DEFAULTS, v && typeof v === 'object' ? v : {});
    return this.data;
  },
  get(k) { return this.data[k]; },
  set(k, v) { this.data[k] = v; Store.setJSON(STORE_KEYS.settings, this.data); },

  difficulty() { const d = Store.get(STORE_KEYS.difficulty); return DIFFICULTY[d] ? d : 'medium'; },
  setDifficulty(d) { if (DIFFICULTY[d]) Store.set(STORE_KEYS.difficulty, d); },

  sound() { return Store.get(STORE_KEYS.sound) !== 'off'; },
  setSound(on) { Store.set(STORE_KEYS.sound, on ? 'on' : 'off'); },

  lang() { return I18N.get(); },
  setLang(l) { I18N.set(l); }
};
