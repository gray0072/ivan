'use strict';

// Starglass — the player's settings (copied from sky-hub): the difficulty last picked
// (starglass.difficulty), the sound on or off
// (starglass.sound, on by default: core/audio.js reads it, setSound switches its master gain), the language (core/i18n.js) and the settings
// object (starglass.settings.v1, SETTINGS_DEFAULTS in constants.js). Every change is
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


  sound() { return Store.get(STORE_KEYS.sound) !== 'off'; },
  setSound(on) { Store.set(STORE_KEYS.sound, on ? 'on' : 'off'); if (typeof AudioEngine !== 'undefined') AudioEngine.setSound(on); },

  lang() { return I18N.get(); },
  setLang(l) { I18N.set(l); }
};
