'use strict';

// ============================================================
// Sky Hub — the game's language: English, Russian or Swedish (copied from city-builder). The English text stays in the
// code and is the key; tr() looks it up in the language tables (data/lang-ru.js `TEXT_RU`, data/lang-sv.js `TEXT_SV`;
// for a text missing there the English is shown), fills in {name} params and picks a plural form ('a|b|c', see tr).
// fmtNum / fmtMoney write numbers and money the language's way (SPEC.md › Money: 4 700 · 35 k · 120 M, in Russian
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
  // (round 7 · Ж, rule 7) the {params} of a static text: [data-i18n-params="name"] takes them from params[name]() — numbers and
  // ranks from constants.js, filled at each language change (ui/screens.js registers How to play's)
  params: {},
  // the static text in index.html: every [data-i18n] element keeps its English inner HTML as the key;
  // [data-i18n-title] does the same for the title attribute
  applyDom() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-i18n]').forEach((n) => {
      if (n.dataset.i18nKey === undefined) n.dataset.i18nKey = n.innerHTML.trim();
      const f = n.dataset.i18nParams && this.params[n.dataset.i18nParams];
      n.innerHTML = tr(n.dataset.i18nKey, f ? f() : undefined);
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

// the text in the current language, with {name} filled in from params.
// Plurals: a text whose translation holds forms split by '|' is picked by the number in params.count, else params.n,
// else the first numeric param — English and Swedish one|other, Russian one|few|many (1 ночь | 2 ночи | 5 ночей).
// The English key may itself be 'one|other' ('{n} night|{n} nights'); a key without '|' needs no forms in English.
function tr(s, params) {
  if (s === null || s === undefined) return '';
  let out = String(s);
  if (I18N.lang !== 'en') {
    const t = I18N.tables()[I18N.lang];
    if (t && Object.prototype.hasOwnProperty.call(t, out)) out = t[out];
  }
  if (out.indexOf('|') >= 0) out = pluralForm(out.split('|'), pluralCount(params));
  if (params) out = out.replace(/\{(\w+)\}/g, (all, k) => (params[k] !== undefined ? params[k] : all));
  // a Russian abbreviation that ends a sentence keeps one dot ("… 247 тыс.", not "тыс..")
  if (I18N.lang === 'ru') out = out.replace(/(тыс|мес)\.\.(?!\.)/g, '$1.');
  return out;
}

// a short English word that means two things ("Medium" a difficulty and a terminal size, "Hard" a difficulty and a
// site's badge, "International" a rank and a terminal kind): the tables may hold it with its place, "Medium [size]";
// English, and a table without that entry, show tr(s)
function trIn(place, s, params) {
  const t = I18N.lang !== 'en' ? I18N.tables()[I18N.lang] : null, k = s + ' [' + place + ']';
  return t && Object.prototype.hasOwnProperty.call(t, k) ? tr(t[k], params) : tr(s, params);
}

// the number a plural text is chosen by: params.count, params.n or the first param that is a number ("1 200" too)
function pluralCount(params) {
  if (!params) return NaN;
  const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && /^[−-]?[\d\s]+([.,]\d+)?$/.test(v.trim())
    ? parseFloat(v.replace(/\s/g, '').replace('−', '-').replace(',', '.')) : NaN);
  for (const k of ['count', 'n']) if (params[k] !== undefined && !isNaN(num(params[k]))) return num(params[k]);
  for (const k in params) if (!isNaN(num(params[k]))) return num(params[k]);
  return NaN;
}

// the form of a plural text for the number, by the language's rule; a missing form falls back to the last one
function pluralForm(forms, n) {
  let i;
  const a = Math.abs(n);
  if (isNaN(a)) i = forms.length - 1;
  else if (I18N.lang === 'ru' && forms.length >= 3) {
    const d = a % 10, h = a % 100;
    i = a !== Math.floor(a) ? 1 : d === 1 && h !== 11 ? 0 : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 1 : 2;
  } else i = a === 1 ? 0 : 1;
  return forms[Math.min(i, forms.length - 1)];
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

// (round 7 · A7) one decimal in the language's mark, none when the number is whole: 4.5 → "4,5" (Russian, Swedish), 6 → "6" — for years, multipliers and rates in a text
function fmtDec(v, dec = 1) {
  const r = Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec);
  return fmtNum(r, Number.isInteger(r) ? 0 : dec);
}

// (round 7 · Д+Е, rule 8) a count a child can read — passengers, people, cars: exact under 10 000, then to the hundred ("10 700"), from a million in millions with one
// decimal ("1.5 M", "14.7 M"; the money's unit word of the language)
function fmtCount(v) {
  const u = MONEY_UNITS[I18N.lang] || MONEY_UNITS.en, a = Math.abs(v), sign = v < 0 && Math.round(a) ? '−' : '';
  if (a < 10000) return sign + fmtNum(a);
  if (a < 999500) return sign + fmtNum(Math.round(a / 100) * 100);
  return sign + fmtDec(a / 1e6, a < 1e8 ? 1 : 0) + NBSP + u.m;
}

// (round 7 · Ж, rule 6) the one formatter of a duration in months: "2 y 3 mo", "1 y", "5 mo" (no "1 months"). `never` (a payback): at least
// "1 mo", and "never" past PAYBACK_NEVER months; without it 0 months stays "0 mo" (a record). Anything not finite is "never".
function fmtMonths(m, never) {
  if (!isFinite(m) || (never && m > PAYBACK_NEVER)) return tr('never');
  m = Math.max(never ? 1 : 0, Math.round(m));
  const y = Math.floor(m / 12), r = m % 12;
  return y ? (r ? tr('{y} y {m} mo', { y, m: r }) : tr('{y} y', { y })) : tr('{m} mo', { m: r });
}

// money, no currency, always with a unit (round 7 · Д+Е, rule 8: a bare "570" or "4 333" read as millions): 0 is "0", under 1 000 "< 1 k", under 10 000
// thousands with one decimal ("4.7 k"), then thousands ("35 k"), then millions ("120 M", "1.5 M" under 10 M)
function fmtMoney(v) {
  const u = MONEY_UNITS[I18N.lang] || MONEY_UNITS.en;
  const neg = v < 0, a = Math.abs(v);
  const sign = neg && Math.round(a) !== 0 ? '−' : '';
  if (Math.round(a) === 0) return '0';
  if (a < 1000) return (neg ? '> −1' : '< 1') + NBSP + u.k;
  if (a < 9950) return sign + fmtDec(a / 1000, 1) + NBSP + u.k;
  if (a < 10000) return sign + fmtNum(10) + NBSP + u.k;
  if (a < 999500) return sign + fmtNum(Math.round(a / 1000)) + NBSP + u.k;
  const m = a / 1e6;
  const oneDec = m < 10 && Math.round(m * 10) % 10 !== 0;
  return sign + fmtNum(oneDec ? Math.round(m * 10) / 10 : Math.round(m), oneDec ? 1 : 0) + NBSP + u.m;
}
