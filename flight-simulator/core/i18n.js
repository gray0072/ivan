'use strict';

// ============================================================
// Aeropilot — the game's language: English, Russian or Swedish.
// The English text is the key: tr() with the English text and its params looks it up
// in data/lang-ru.js / data/lang-sv.js. An element with data-i18n
// keeps its English text as the key. Lang.init() wires the flags.
// ============================================================

const LANGS = { en: 'English', ru: 'Русский', sv: 'Svenska' };
const LANG_KEY = 'flightSimulator.lang';
const GALLERY_LANG_KEY = 'ivanGallery.lang';   // the gallery's choice, used until one is made here
let lang = 'en';

function tr(s, params) {
  if (s === null || s === undefined) return '';
  let out = String(s);
  const t = lang === 'ru' && typeof TEXT_RU !== 'undefined' ? TEXT_RU : lang === 'sv' && typeof TEXT_SV !== 'undefined' ? TEXT_SV : null;
  if (t && Object.prototype.hasOwnProperty.call(t, out)) out = t[out];
  if (params) out = out.replace(/\{(\w+)\}/g, (all, k) => (params[k] !== undefined ? params[k] : all));
  return out;
}

const Lang = {
  // the choice made here, else the gallery's, else the browser's language, else English
  initial() {
    for (const key of [LANG_KEY, GALLERY_LANG_KEY]) {
      let s = null;
      try { s = localStorage.getItem(key); } catch (e) { /* storage blocked */ }
      if (LANGS[s]) return s;
    }
    for (const l of navigator.languages || [navigator.language || '']) if (LANGS[String(l).slice(0, 2).toLowerCase()]) return String(l).slice(0, 2).toLowerCase();
    return 'en';
  },
  apply(root) {
    document.documentElement.lang = lang;
    document.title = tr('Aeropilot');
    for (const el of (root || document).querySelectorAll('[data-i18n]')) {
      if (el.dataset.i18n === '') el.dataset.i18n = el.textContent.trim();
      el.textContent = tr(el.dataset.i18n);
    }
    for (const b of document.querySelectorAll('.lang button')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  },
  set(l) {
    lang = LANGS[l] ? l : 'en';
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* private mode: not remembered */ }
    this.apply();
    GameEvents.emit('lang', { lang });
  },
  init() {
    lang = this.initial();
    for (const b of document.querySelectorAll('.lang button')) {
      b.title = LANGS[b.dataset.lang];
      b.addEventListener('click', () => this.set(b.dataset.lang));
    }
    this.apply();
  }
};
