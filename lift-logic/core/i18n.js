'use strict';

// ============================================================
// Lift Logic — the game's language: English, Russian or Swedish,
// picked on the start screen. The English text stays in the code and
// is the key; tr() looks it up in the language tables (data/lang-ru.js,
// data/lang-sv.js) and fills in {name} params. A text with no
// translation is shown in English. Used by every screen and the HUD.
// ============================================================

const LANGS = { en: 'English', ru: 'Русский', sv: 'Svenska' };
const LANG_KEY = 'liftLogic.lang';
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
  // fills every .langPick in the page with the EN · RU · SV buttons
  buildPickers() {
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

// the text in the current language, with {name} filled in from params. A text with a count has its plural
// forms split by '|': English "one|other", Russian "one|few|many", Swedish "one|other"; the form is picked by
// params.n (else the first number among the params). A number that is not whole gets the language's decimal
// mark (12.5 → "12,5").
function tr(s, params) {
  if (s === null || s === undefined) return '';
  let out = String(s);
  if (I18N.lang !== 'en') {
    const t = I18N.tables()[I18N.lang];
    if (t && Object.prototype.hasOwnProperty.call(t, out)) out = t[out];
  }
  if (out.indexOf('|') >= 0) out = pluralForm(out.split('|'), pluralCount(params));
  if (params) out = out.replace(/\{(\w+)\}/g, (all, k) => (params[k] === undefined ? all
    : typeof params[k] === 'number' && !Number.isInteger(params[k]) ? fmtNum(params[k]) : params[k]));
  return out;
}

// the number a plural text is chosen by: params.n, else the first param that is a number
function pluralCount(params) {
  if (!params) return NaN;
  const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && /^\s*[−-]?\d+([.,]\d+)?\s*$/.test(v) ? parseFloat(v.replace('−', '-').replace(',', '.')) : NaN);
  if (params.n !== undefined && !isNaN(num(params.n))) return num(params.n);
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

// a name in a program the game gives the player (a variable, a list, an own block, a message of a start program
// or of the engineer's solution): the tables hold it as "best [name]", so a short word like "next" or "at" never
// mixes with a text of the screens; a name with no entry stays as it is
function trNameIn(lang, n) {
  if (lang === 'en' || typeof n !== 'string') return n;
  const t = I18N.tables()[lang], k = n + ' [name]';
  return t && Object.prototype.hasOwnProperty.call(t, k) ? t[k] : n;
}
function trName(n) { return trNameIn(I18N.lang, n); }
// a program from the mission's data with its names in the player's language (or in the one given)
function localProgram(p, lang) {
  const l = lang || I18N.lang;
  return p && typeof Prog !== 'undefined' ? Prog.rename(p, (n) => trNameIn(l, n)) : p;
}
// how far a program is from a mission's engineer solution: the smallest difference to that solution in any
// language, so a solution loaded in one language (or saved before the names were translated) never counts as
// an own program in another (ui/hints.js, the ★★ cap after hint 3; tools/hint3-check.js)
function ownDiff(prog, id) {
  const sol = Prog.parse(SOLUTIONS[id]);
  return Math.min(...['en', 'ru', 'sv'].map((l) => Prog.diff(prog, localProgram(sol, l))));
}

// a quote in the language's own marks: “…” in English, «…» in Russian, ”…” in Swedish
function quote(s) {
  return I18N.lang === 'ru' ? '«' + s + '»' : I18N.lang === 'sv' ? '”' + s + '”' : '“' + s + '”';
}
