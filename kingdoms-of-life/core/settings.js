'use strict';

// Kingdoms of Life — the player's settings (copied from sky-hub): the difficulty last picked
// (kingdomsOfLife.difficulty), the kingdom last picked (kingdomsOfLife.kingdom), the sound on or off
// (kingdomsOfLife.sound, on by default: core/audio.js reads it, setSound switches its master gain), the language (core/i18n.js) and the settings
// object (kingdomsOfLife.settings.v1, SETTINGS_DEFAULTS in constants.js: science mode, mentor, hints). Every change is
// saved at once. Used by ui/start.js and game.js.

const Settings = {
  data: Object.assign({}, SETTINGS_DEFAULTS),
  load() {
    const v = Store.getJSON(STORE_KEYS.settings, {});
    this.data = Object.assign({}, SETTINGS_DEFAULTS, v && typeof v === 'object' ? v : {});
    return this.data;
  },
  get(k) { return this.data[k]; },
  set(k, v) { this.data[k] = v; Store.setJSON(STORE_KEYS.settings, this.data); },

  difficulty() { const d = Store.get(STORE_KEYS.difficulty); return DIFFICULTY[d] ? d : DEFAULT_DIFFICULTY; },
  setDifficulty(d) { if (DIFFICULTY[d]) Store.set(STORE_KEYS.difficulty, d); },

  kingdom() { const k = Store.get(STORE_KEYS.kingdom); return PLAYABLE_KINGDOMS.includes(k) ? k : PLAYABLE_KINGDOMS[0]; },
  setKingdom(k) { if (PLAYABLE_KINGDOMS.includes(k)) Store.set(STORE_KEYS.kingdom, k); },

  sound() { return Store.get(STORE_KEYS.sound) !== 'off'; },
  setSound(on) { Store.set(STORE_KEYS.sound, on ? 'on' : 'off'); if (typeof AudioEngine !== 'undefined') AudioEngine.setSound(on); },

  lang() { return I18N.get(); },
  setLang(l) { I18N.set(l); }
};
