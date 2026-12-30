'use strict';

// School Defence — the game's language: English, Russian or Swedish, picked on the start screen. The English text stays
// in the code and is the key; tr() looks it up in data/lang-ru.js, data/lang-sv.js and fills in the {name} params. A
// text without a translation is shown in English.
//
// Plurals: a text or its translation may hold its forms with | between them, picked by the param n:
//   '{n} day|{n} days' with { n }       Russian: '{n} день|{n} дня|{n} дней', Swedish: '{n} dag|{n} dagar'
// The rules (sim/) name a text by one key without forms ('{n} parts short'): its translations may have forms all the same,
// and its English ones are in FORMS_EN.

const LANGS = { en: 'English', ru: 'Русский', sv: 'Svenska' };
const LANG_KEY = 'schoolDefence.lang';
const FORMS_EN = {
  '{n} parts short': '{n} part short|{n} parts short',
  '{n} stars short': '{n} star short|{n} stars short',
  '{name}: {n} parts short': '{name}: {n} part short|{name}: {n} parts short',
  'Wave cleared: +{n} parts': 'Wave cleared: +{n} part|Wave cleared: +{n} parts'
};
const LANG_FLAGS = { en: 'gb', ru: 'ru', sv: 'se' };

const I18N = {
  lang: 'en',
  listeners: [],
  tables() { return { ru: typeof TEXT_RU !== 'undefined' ? TEXT_RU : null, sv: typeof TEXT_SV !== 'undefined' ? TEXT_SV : null }; },
  // the remembered language, else the one picked in the gallery, else the browser's
  load() {
    let l = null;
    try { l = localStorage.getItem(LANG_KEY) || localStorage.getItem('ivanGallery.lang'); } catch (e) { /* no storage */ }
    if (!LANGS[l]) {
      const b = (typeof navigator !== 'undefined' && (navigator.language || '')).slice(0, 2).toLowerCase();
      l = LANGS[b] ? b : 'en';
    }
    this.set(l, false);
  },
  set(lang, remember = true) {
    this.lang = LANGS[lang] ? lang : 'en';
    if (remember) try { localStorage.setItem(LANG_KEY, this.lang); } catch (e) { /* no storage */ }
    if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = this.lang;
    for (const fn of this.listeners) fn(this.lang);
  },
  onChange(fn) { this.listeners.push(fn); },
  // the pill of EN · RU · SV, the same in every game of the repo; a click on data-lang is handled by ui/dom.js
  pickerHtml() {
    return '<div class="langPick" role="group" aria-label="Language">' + Object.keys(LANGS).map((l) =>
      '<button type="button" data-lang="' + l + '" aria-pressed="' + (this.lang === l) + '" title="' + LANGS[l] + '">' +
      '<img src="art/flag-' + LANG_FLAGS[l] + '.svg?v=1" alt="">' + l.toUpperCase() + '</button>').join('') + '</div>';
  },
  // which of the forms goes with n: Russian has three (1 день, 2 дня, 5 дней), English and Swedish two
  form(n, count) {
    const v = Math.abs(n);
    if (this.lang === 'ru' && count > 2) {
      const d = v % 10, h = v % 100;
      return d === 1 && h !== 11 ? 0 : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 1 : 2;
    }
    return v === 1 ? 0 : count - 1;
  },
  // a number the language's way: 1 500, 2.5 / 2,5
  num(v) {
    const s = String(Math.round(v * 100) / 100).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    return s.join(this.lang === 'en' ? '.' : ',');
  },
  // "Mon" … "Sun" for the calendar's head, by the browser
  weekday(i) {
    const d = new Date(Date.UTC(2024, 0, 1 + i));     // 1 January 2024 was a Monday
    try { return new Intl.DateTimeFormat(this.lang, { weekday: 'short', timeZone: 'UTC' }).format(d); } catch (e) { return ''; }
  }
};

// the text in the current language, with {name} filled in from params
function tr(s, params) {
  if (s === null || s === undefined) return '';
  let out = String(s);
  if (I18N.lang !== 'en') {
    const t = I18N.tables()[I18N.lang];
    if (t && Object.prototype.hasOwnProperty.call(t, out)) out = t[out];
  } else if (Object.prototype.hasOwnProperty.call(FORMS_EN, out)) out = FORMS_EN[out];
  if (params) {
    if (params.n !== undefined && out.includes('|')) { const f = out.split('|'); out = f[I18N.form(params.n, f.length)]; }
    out = out.replace(/\{(\w+)\}/g, (all, k) => (params[k] === undefined ? all : typeof params[k] === 'number' ? I18N.num(params[k]) : params[k]));
  }
  return out;
}
