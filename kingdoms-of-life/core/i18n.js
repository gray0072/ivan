'use strict';

// ============================================================
// Kingdoms of Life — the game's language: English, Russian or Swedish (the switcher EN · RU · SV, docs/languages.md).
// A language still to come would sit in LANGS_LATER: a greyed button in the switcher, its tooltip in its own language.
// Copied from sky-hub and trimmed. The English text stays in the code and is the key;
// tr() looks it up in the language table (data/lang-ru.js `TEXT_RU`, data/lang-sv.js `TEXT_SV`; for a text missing
// there the English is shown),
// fills in {name} params and picks a plural form ('a|b|c', see tr). fmtNum / fmtDec write numbers the language's way.
// Works in Node: the DOM parts are skipped when there is no document.
// Used by every screen, the HUD, render/ (labels on the map) and the tools; sim/ returns English texts with params.
// ============================================================

const LANGS = { en: 'English', ru: 'Русский', sv: 'Svenska' };
const LANGS_LATER = {};   // a language to come: shown in the switcher, greyed, { code: 'its tooltip in its own language' }
const LANG_KEY = 'kingdomsOfLife.lang';
const LANG_FLAGS = { en: 'gb', ru: 'ru', sv: 'se' };
const NBSP = ' ';          // between a number's thousands and before its unit: never broken across lines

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
  // the {params} of a static text: [data-i18n-params="name"] takes them from params[name]()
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
  // fills every .langPick in the page with the EN · RU · SV buttons (docs/languages.md); a language still to come is a
  // greyed button that does nothing
  buildPickers() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('.langPick').forEach((box) => {
      box.innerHTML = Object.keys(LANGS).map((l) =>
        '<button type="button" data-lang="' + l + '" aria-pressed="' + (this.lang === l) + '" title="' + LANGS[l] + '">' +
        '<img src="art/flag-' + LANG_FLAGS[l] + '.svg?v=1" alt="">' + l.toUpperCase() + '</button>').join('') +
        Object.keys(LANGS_LATER).map((l) =>
        '<button type="button" class="later" aria-disabled="true" title="' + LANGS_LATER[l] + '" aria-label="' + LANGS_LATER[l] + '">' +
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
// else the first numeric param — English and Swedish one|other (1 dag | 2 dagar), Russian one|few|many (1 день | 2 дня | 5 дней).
// The English key may itself be 'one|other' ('{n} day|{n} days'); a key without '|' needs no forms in English.
function tr(s, params) {
  if (s === null || s === undefined) return '';
  let out = String(s);
  if (I18N.lang !== 'en') {
    const t = I18N.tables()[I18N.lang];
    if (t && Object.prototype.hasOwnProperty.call(t, out)) out = t[out];
  }
  if (out.indexOf('|') >= 0) out = pluralForm(out.split('|'), pluralCount(params));
  if (params) out = out.replace(/\{(\w+)\}/g, (all, k) => (params[k] !== undefined ? params[k] : all));
  if (params && I18N.lang === 'en') out = noThe(out);
  return out;
}

// session 16f: a biome whose English name takes no article (`noThe` in data/biomes.js: Antarctica) put into a template
// written for "the {biome}" — "the settlement in the Antarctica" reads "the settlement in Antarctica"
let NO_THE_RE;
function noThe(s) {
  if (NO_THE_RE === undefined) {
    if (typeof BIOMES === 'undefined') return s;   // (not loaded yet: asked again later)
    const names = Object.values(BIOMES).filter((b) => b.noThe).map((b) => b.name);
    NO_THE_RE = names.length ? new RegExp('\\b[Tt]he (' + names.join('|') + ')\\b', 'g') : null;
  }
  return NO_THE_RE ? s.replace(NO_THE_RE, '$1') : s;
}

// session 13h: a catastrophe's or a pulse's name inside a sentence ("the {cat}") in small letters, but a proper name keeps
// its capitals in English: "the Triassic extinction", "the Great Dying", "the Long Rain" (12h's playtest: "the great dying")
const CAT_PROPER = /\b(great dying|long rain|cambrian|ordovician|silurian|devonian|carboniferous|permian|triassic|jurassic|cretaceous)\b/g;
function catLow(s) {
  const low = String(s).toLowerCase();
  return I18N.lang === 'en' ? low.replace(CAT_PROPER, (w) => w.replace(/\b\w/g, (c) => c.toUpperCase())) : low;
}

// a short English word that means two things: the tables may hold it with its place, "Medium [difficulty]";
// English, and a table without that entry, show tr(s)
function trIn(place, s, params) {
  // session 9a: a difficulty is shown by its child's name ("Easy" → "Explorer", constants.js DIFFICULTY_NAMES); the
  // ids and the code keep easy / medium / hard
  if (place === 'difficulty' && typeof DIFFICULTY_NAMES !== 'undefined' && DIFFICULTY_NAMES[String(s).toLowerCase()]) s = DIFFICULTY_NAMES[String(s).toLowerCase()];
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

const DEC_MARK = { en: '.', ru: ',', sv: ',' };

// 12345 → "12 345"; `dec` digits after the point, the language's decimal mark; a minus sign (−) when negative
function fmtNum(v, dec = 0) {
  const neg = v < 0, a = Math.abs(v);
  let s = dec > 0 ? a.toFixed(dec) : String(Math.round(a));
  let [int, frac] = s.split('.');
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return (neg && (+s) !== 0 ? '−' : '') + int + (frac ? (DEC_MARK[I18N.lang] || '.') + frac : '');
}

// how many creatures a stack has, short enough for its badge (owner's notes 2): up to 9999 as it is, then 10k … 999k,
// 1.5m, 11m — rounded down, so a stack never looks bigger than it is. The exact number: the picked stack's line and card
function fmtStack(n) {
  if (n <= 9999) return String(n);
  if (n < 1e6) return Math.floor(n / 1000) + 'k';
  return (n < 1e7 ? fmtDec(Math.floor(n / 1e5) / 10) : String(Math.floor(n / 1e6))) + 'm';
}

// one decimal in the language's mark, none when the number is whole: 4.5 → "4,5" (Russian), 6 → "6"
function fmtDec(v, dec = 1) {
  const r = Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec);
  return fmtNum(r, Number.isInteger(r) ? 0 : dec);
}
