'use strict';

// Dev Life — core/i18n.js: the game's language, English, Russian or Swedish (docs/languages.md). The English text
// stays in the code and is the key; tr(text, { params }) looks it up in data/lang-ru.js / data/lang-sv.js
// and fills in {name}. A text with no translation shows in English. Texts from data/ (card titles, part kinds,
// skill names) go through tr() too, so they are in the tables as well; the Dictionary and the Hardware Codex carry
// their three languages inside their entries instead (data/glossary.js, data/codex.js). Term marks [[id]] /
// [[words|id]] pass through tr() untouched: ui/glossary.js turns them into bubbles. Also the number and date
// formats every screen uses: money is a plain number, no currency sign (fmtMoney 3 420, fmtDelta +2 950 / −120).
// Owner: the integrator (spec/contracts.md › Texts).

const LANGS = { en: 'English', ru: 'Русский', sv: 'Svenska' };
const LANG_FLAGS = { en: 'gb', ru: 'ru', sv: 'se' };

const I18N = {
  lang: 'en',
  listeners: [],
  tables() { return { ru: typeof TEXT_RU !== 'undefined' ? TEXT_RU : null, sv: typeof TEXT_SV !== 'undefined' ? TEXT_SV : null }; },
  // the remembered language, else the one picked in the gallery, else the browser's, else English
  load() {
    let l = Store.get(KEYS.lang);
    if (!LANGS[l]) l = Store.get('ivanGallery.lang');
    if (!LANGS[l]) {
      const b = (typeof navigator !== 'undefined' && (navigator.language || '')).slice(0, 2).toLowerCase();
      l = LANGS[b] ? b : 'en';
    }
    this.set(l, false);
  },
  set(lang, remember = true) {
    this.lang = LANGS[lang] ? lang : 'en';
    if (remember) Store.set(KEYS.lang, this.lang);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = this.lang;
      this.applyDom();
    }
    for (const fn of this.listeners) fn(this.lang);
  },
  // a screen redraws its texts when the language changes
  onChange(fn) { this.listeners.push(fn); },
  // the static texts of index.html: a [data-i18n] element keeps its English inner HTML as the key,
  // [data-i18n-title] does the same for its title (and aria-label)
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
  // fills every .langPick of the page with the EN · RU · SV buttons (docs/languages.md)
  buildPickers(root) {
    (root || document).querySelectorAll('.langPick').forEach((box) => {
      if (box.dataset.built) return;
      box.dataset.built = '1';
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
  // a number and its % never part at a line's end
  return out.replace(/ %/g, ' %');
}

// ---------- numbers ----------

// 3420 → "3 420" (a no-break space between the thousands, in every language); decimals as given
function fmtNum(n, decimals = 0) {
  if (n === null || n === undefined || !isFinite(n)) return '–';
  const neg = n < 0;
  const s = Math.abs(n).toFixed(decimals);
  const [int, frac] = s.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sep = I18N.lang === 'en' ? '.' : ',';
  return (neg ? '−' : '') + grouped + (frac ? sep + frac : '');
}
// money: whole kronor, no currency sign (the game's one currency, spec/contracts.md › Money)
function fmtMoney(n) { return fmtNum(Math.round(n)); }
// a change: "+2 950", "−120", "0"
function fmtDelta(n, decimals = 0) {
  const r = +Number(n).toFixed(decimals);
  return (r > 0 ? '+' : '') + fmtNum(r, decimals);
}

// ---------- dates (core/calendar.js) ----------
// every month is a literal tr() call, so tools/i18n-check.js sees the keys; Russian needs the genitive inside a
// date («1 сентября 2010»), so a date and a month on its own have their own keys

// the month inside a short date: "Mar"
function monthShort(m) {
  return [tr('Jan'), tr('Feb'), tr('Mar'), tr('Apr'), tr('May'), tr('Jun'), tr('Jul'), tr('Aug'), tr('Sep'), tr('Oct'), tr('Nov'), tr('Dec')][m - 1];
}
function weekdayShort(dow) { return [tr('Mon'), tr('Tue'), tr('Wed'), tr('Thu'), tr('Fri'), tr('Sat'), tr('Sun')][dow]; }

// "Mon 14 Mar 2016" (the top bar); { weekday: false } and { year: false } drop the parts
function fmtDate(hour, opts) {
  const o = opts || {};
  const a = Cal.at(hour);
  return (o.weekday === false ? '' : weekdayShort(a.dow) + ' ') + a.d + ' ' + monthShort(a.m) + (o.year === false ? '' : ' ' + a.y);
}
// "1 September 2010" (cards, reports)
function fmtDateLong(hour) {
  const a = Cal.at(hour), p = { d: a.d, y: a.y };
  return [() => tr('{d} January {y}', p), () => tr('{d} February {y}', p), () => tr('{d} March {y}', p), () => tr('{d} April {y}', p),
    () => tr('{d} May {y}', p), () => tr('{d} June {y}', p), () => tr('{d} July {y}', p), () => tr('{d} August {y}', p),
    () => tr('{d} September {y}', p), () => tr('{d} October {y}', p), () => tr('{d} November {y}', p), () => tr('{d} December {y}', p)][a.m - 1]();
}
// "March 2016" (a month on its own: the money's months, the charts)
function fmtMonth(hour) {
  const a = Cal.at(hour), p = { y: a.y };
  return [() => tr('January {y}', p), () => tr('February {y}', p), () => tr('March {y}', p), () => tr('April {y}', p),
    () => tr('May {y}', p), () => tr('June {y}', p), () => tr('July {y}', p), () => tr('August {y}', p),
    () => tr('September {y}', p), () => tr('October {y}', p), () => tr('November {y}', p), () => tr('December {y}', p)][a.m - 1]();
}
// "21:40": the sim's hour and the screen's minute inside it (S.frac, 0..1)
function fmtTime(hour, frac) {
  const h = Cal.hourOfDay(hour), m = Math.min(59, Math.floor((frac || 0) * 60));
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}
