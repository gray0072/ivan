'use strict';

// ============================================================
// Sky Hub — the game's language: English, Russian or Swedish (copied from city-builder). The English text stays in the
// code and is the key; tr() looks it up in the language tables (data/lang-ru.js `TEXT_RU`, data/lang-sv.js `TEXT_SV`,
// coming in session 5 — until then, and for any text missing there, the English is shown) and fills in {name} params.
// fmtNum / fmtMoney write numbers and money the language's way (SPEC.md › Деньги: 4 700 · 35 k · 120 M, in Russian
// 35 тыс. · 120 млн, in Swedish 35 tn · 120 mn). Works in Node: the DOM parts are skipped when there is no document.
// Used by every screen, the HUD, sim/ (the reasons and warnings it returns) and the tools.
// ============================================================

const LANGS = { en: 'English', ru: 'Русский', sv: 'Svenska' };
const LANG_KEY = 'skyHub.lang';
const LANG_FLAGS = { en: 'gb', ru: 'ru', sv: 'se' };
const NBSP = ' ';          // between a number's thousands and before its unit: never broken across lines

const I18N = {
  lang: 'en',
  listeners: [],
  tables() { return { ru: typeof TEXT_RU !== 'undefined' ? TEXT_RU : null, sv: typeof TEXT_SV !== 'undefined' ? TEXT_SV : null }; },
  get() { return this.lang; },
  // the remembered language, else the one picked in the gallery, else the browser's, else English
  load() {
    let l = null;
    try { l = localStorage.getItem(LANG_KEY) || localStorage.getItem('ivanGallery.lang'); } catch (e) { /* no storage */ }
    if (!LANGS[l]) {
      const b = (typeof navigator !== 'undefined' && navigator.language ? navigator.language : '').slice(0, 2).toLowerCase();
      l = LANGS[b] ? b : 'en';
    }
    this.set(l, false);
  },
  set(lang, remember = true) {
    this.lang = LANGS[lang] ? lang : 'en';
    if (remember) try { localStorage.setItem(LANG_KEY, this.lang); } catch (e) { /* no storage */ }
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = this.lang;
      this.applyDom();
    }
    for (const fn of this.listeners) fn(this.lang);
  },
  onChange(fn) { this.listeners.push(fn); },
  // the static text in index.html: every [data-i18n] element keeps its English inner HTML as the key;
  // [data-i18n-title] does the same for the title attribute
  applyDom() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-i18n]').forEach((n) => {
      if (n.dataset.i18nKey === undefined) n.dataset.i18nKey = n.innerHTML.trim();
      n.innerHTML = tr(n.dataset.i18nKey);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((n) => {
      n.title = tr(n.dataset.i18nTitle);
      n.setAttribute('aria-label', n.title);
    });
    document.querySelectorAll('.langPick button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === this.lang)));
  },
  // fills every .langPick in the page with the EN · RU · SV buttons (docs/languages.md)
  buildPickers() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('.langPick').forEach((box) => {
      box.innerHTML = Object.keys(LANGS).map((l) =>
        '<button type="button" data-lang="' + l + '" aria-pressed="' + (this.lang === l) + '" title="' + LANGS[l] + '">' +
        '<img src="art/flag-' + LANG_FLAGS[l] + '.svg?v=1" alt="">' + l.toUpperCase() + '</button>').join('');
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-lang]');
        if (b) this.set(b.dataset.lang);
      });
    });
  }
};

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

// the units money is shortened with, by language
const MONEY_UNITS = {
  en: { k: 'k', m: 'M', dec: '.' },
  ru: { k: 'тыс.', m: 'млн', dec: ',' },
  sv: { k: 'tn', m: 'mn', dec: ',' }
};

// 12345 → "12 345"; `dec` digits after the point, the language's decimal mark; a minus sign (−) when negative
function fmtNum(v, dec = 0) {
  const u = MONEY_UNITS[I18N.lang] || MONEY_UNITS.en;
  const neg = v < 0, a = Math.abs(v);
  let s = dec > 0 ? a.toFixed(dec) : String(Math.round(a));
  let [int, frac] = s.split('.');
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return (neg && (+s) !== 0 ? '−' : '') + int + (frac ? u.dec + frac : '');
}

// money, no currency: under 10 000 whole ("4 700"), then thousands ("35 k"), then millions ("120 M", "1.5 M" under 10 M)
function fmtMoney(v) {
  const u = MONEY_UNITS[I18N.lang] || MONEY_UNITS.en;
  const neg = v < 0, a = Math.abs(v);
  const sign = neg && Math.round(a) !== 0 ? '−' : '';
  if (a < 10000) return sign + fmtNum(a);
  if (a < 999500) return sign + fmtNum(Math.round(a / 1000)) + NBSP + u.k;
  const m = a / 1e6;
  const oneDec = m < 10 && Math.round(m * 10) % 10 !== 0;
  return sign + fmtNum(oneDec ? Math.round(m * 10) / 10 : Math.round(m), oneDec ? 1 : 0) + NBSP + u.m;
}
