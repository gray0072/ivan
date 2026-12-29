'use strict';

// Hill Courier — the game's language: English, Russian or Swedish, picked on the title screen. The English text stays in the
// code and is the key; tr() looks it up in the language tables (data/lang-ru.js, data/lang-sv.js) and fills in {name} params.
// A text with no translation is shown in English. The choice lives in the save (core/save.js). Used by every screen.

const LANGS = { en: 'English', ru: 'Русский', sv: 'Svenska' };
const LANG_FLAGS = { en: 'gb', ru: 'ru', sv: 'se' };

const I18N = {
  lang: 'en',
  listeners: [],
  tables() { return { ru: typeof TEXT_RU !== 'undefined' ? TEXT_RU : null, sv: typeof TEXT_SV !== 'undefined' ? TEXT_SV : null }; },
  // the remembered language, else the one picked in the gallery, else the browser's
  load() {
    let l = Save.data.lang;
    if (!LANGS[l]) try { l = localStorage.getItem('ivanGallery.lang'); } catch (e) { /* no storage */ }
    if (!LANGS[l]) {
      const b = (navigator.language || '').slice(0, 2).toLowerCase();
      l = LANGS[b] ? b : 'en';
    }
    this.set(l, false);
  },
  set(lang, remember = true) {
    this.lang = LANGS[lang] ? lang : 'en';
    if (remember) { Save.data.lang = this.lang; Save.write(); }
    document.documentElement.lang = this.lang;
    this.applyDom();
    for (const fn of this.listeners) fn(this.lang);
  },
  onChange(fn) { this.listeners.push(fn); },
  // the static text in index.html: every [data-i18n] element keeps its English text as the key;
  // [data-i18n-title] does the same for the title attribute
  applyDom() {
    document.querySelectorAll('[data-i18n]').forEach((n) => {
      if (n.dataset.i18nKey === undefined) n.dataset.i18nKey = n.textContent.trim();
      n.textContent = tr(n.dataset.i18nKey);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((n) => {
      n.title = tr(n.dataset.i18nTitle);
      n.setAttribute('aria-label', n.title);
    });
    document.querySelectorAll('.langPick button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === this.lang)));
  },
  // the EN · RU · SV switcher as HTML; a press is handled by the listener below
  picker() {
    return '<div class="langPick" role="group" aria-label="Language">' + Object.keys(LANGS).map((l) =>
      '<button type="button" data-lang="' + l + '" aria-pressed="' + (this.lang === l) + '" title="' + LANGS[l] + '">' +
      '<img src="art/flag-' + LANG_FLAGS[l] + '.svg?v=1" alt="">' + l.toUpperCase() + '</button>').join('') + '</div>';
  },
  // a number with the decimal sign of the language
  num(v, digits = 0) {
    const s = Number(v).toFixed(digits);
    return this.lang === 'en' ? s : s.replace('.', ',');
  },
  // which form of a word goes with the number n: 0, 1 (, 2 in Russian); see trN
  form(n) {
    const a = Math.abs(n);
    if (this.lang !== 'ru') return a === 1 ? 0 : 1;
    if (a % 1) return 1;
    if (a % 10 === 1 && a % 100 !== 11) return 0;
    return a % 10 >= 2 && a % 10 <= 4 && (a % 100 < 12 || a % 100 > 14) ? 1 : 2;
  }
};

document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.langPick button[data-lang]');
  if (b) I18N.set(b.dataset.lang);
});

// the text in the current language, with {name} filled in from params
function tr(s, params) {
  if (s === null || s === undefined) return '';
  let out = String(s);
  if (I18N.lang !== 'en') {
    const t = I18N.tables()[I18N.lang];
    if (t && Object.prototype.hasOwnProperty.call(t, out)) out = t[out];
  }
  if (params) out = out.replace(/\{(\w+)\}/g, (all, k) => (params[k] !== undefined ? params[k] : all));
  return out;
}

// a text with a number in it, already translated: its forms are split by "|", two in English and Swedish, three in Russian
function trN(forms, n, params) {
  const list = forms.split('|'), text = list[Math.min(I18N.form(n), list.length - 1)];
  return text.replace(/\{(\w+)\}/g, (all, k) => (k === 'n' ? n : params && params[k] !== undefined ? params[k] : all));
}
