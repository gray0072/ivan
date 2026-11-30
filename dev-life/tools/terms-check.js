#!/usr/bin/env node
'use strict';

// Dev Life — tools/terms-check.js: checks the game's words and cards (spec/words.md › Term markup, spec/contracts.md ›
// Conditions, Effects, Event cards, Texts). Owner: session 2 · track B (words and student cards).
//
// Usage (from the repo's root, together with tools/i18n-check.js before every commit):
//   node dev-life/tools/terms-check.js          — prints the errors and warnings, exits 1 on any error
//   node dev-life/tools/terms-check.js --quiet  — only the errors and the summary
//
// What it checks:
//   · the glossary (data/glossary.js): ids, groups, dates, related ids, each entry's name, short, long and example in
//     EN, RU and SV (RU and SV with `real`), the lengths by the English (short ≤ 15 words, long ≤ 60, example ≤ 25),
//     an id defined twice in the file's source (a JS object keeps only the last one — silently);
//   · every [[id]] / [[words|id]] mark in the cards' texts, in the glossary's texts and in the literal tr texts of the
//     code exists in the glossary; a translation marks the same term ids and the same {params} as its English; no mark
//     in a button label; a glossary term's English name unmarked on a card that never marks it (a warning);
//   · the event cards (data/events.js): ids, kinds, pause, `when` (dates, hooks — `on: 'life'` with `chance: 1` is an
//     offered-only card — hours, days, chance, weight), params,
//     2–3 choices with unique ids (twins hidden by their `needs`, `hide`, count as one), `ignore` and `auto`, every fx
//     key and value (meter ids, skill ids, subject ids, queued cards, terms, open targets, the desk slot a card breaks,
//     the things it gives), every condition (the ops, the $names, $owns / $ownsNone's things, the paths existing in
//     State.newLife()), the texts' lengths (≤ 3 sentences of ≤ ~15 words, short titles and labels), no currency sign,
//     every title, text, label, odds text, `why` and fx feed key in both language tables;
//   · the language tables: a key written twice in data/lang-ru.js or data/lang-sv.js (only the last one counts);
//   · the Life feed's keys passed to Events.feed(k, 'key') in sim/ are in both language tables (warnings);
//   · every translation (the tables, the glossary, the Codex), as warnings: a term named by one RU / SV word everywhere
//     (a mark whose English words name the term must use the glossary's RU / SV name in some form, its `real` word or
//     a synonym words.md allows — SYNONYMS below), RU quotes «…» and SV ”…”, no Swedish comma before och / eller in a
//     list, no RU "(а)" forms giving the hero a gender, no RU noun right after a number param (no plural support).
//   node dev-life/tools/terms-check.js --terms  — also prints the consistency table: each term's RU and SV name and
//     every word the texts mark it with (dev-life/docs/texts-audit.md sums it up).
// Loads the data the way the game does, through tools/sim-files.js (load({ texts: true })).

const fs = require('fs'), path = require('path');
const { load, root } = require('./sim-files');

const quiet = process.argv.includes('--quiet');
const errors = [], warnings = [];
const err = (where, msg) => errors.push(where + ': ' + msg);
const warn = (where, msg) => warnings.push(where + ': ' + msg);

const ctx = load({ texts: true });
const G = ctx.run('GLOSSARY'), CARDS = ctx.run('EVENT_CARDS'), RU = ctx.run('TEXT_RU'), SV = ctx.run('TEXT_SV');
const METER_IDS = ctx.run('METER_IDS'), SKILL_IDS = ctx.run('SKILL_IDS'), UNI = ctx.run('UNI');
const CODEX = ctx.run('typeof CODEX !== "undefined" ? CODEX : {}');
const S0 = ctx.run('State.newLife({ seed: 1 })');
const TABLES = { ru: RU, sv: SV };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ---------- the vocabulary of the contract ----------

const GROUPS = ['uni', 'work', 'money', 'code', 'pc', 'health', 'life'];
const LANGS = ['en', 'ru', 'sv'];
const KINDS = ['history', 'market', 'invite', 'chance', 'mishap', 'health', 'family', 'student', 'story'];
const PAUSES = ['always', 'important', 'never'];
const HOOKS = ['day', 'week', 'month', 'birthday', 'examEve', 'session', 'graduation', 'jobStart', 'review', 'move'];
// an offered-only card (the life sim's: Events.offer from sim/): `when.on: 'life'` is a hook nobody fires, with
// `chance: 1` — never rolled by the engine, so it needs no chance of its own
const OFFERED_HOOK = 'life';
const DERIVED = ['$age', '$year', '$month', '$dow', '$hourOfDay', '$chapter', '$student', '$employed', '$title', '$focus',
  '$worth', '$monthIncome', '$kids', '$youngestAge', '$expecting', '$partnerStage', '$homeKind', '$tenant'];
const HAS = ['partner', 'kids', 'pet', 'car', 'backup', 'ups', 'diploma', 'master', 'desktop', 'mac', 'laptop'];
// things the hero may own (['$owns', id, …] / ['$ownsNone', id, …]; fx gets): desk items, furniture, home helpers
const THINGS = ctx.run('DESK_ITEMS.map((d) => d.id).concat(Object.keys(HOME_FURNITURE), Object.keys(HOME_HELPERS))');
const DESK_SLOT_IDS = ctx.run('Computer.DESK_SLOTS');
const NEGLECT_ACTS = ctx.run('Neglect.ACTS');   // fx neglect: a warning's fix or a consequence's way back
const OPS = ['==', '!=', '<', '<=', '>', '>=', 'in', '!in'];
const FX_NUM = ['money', 'moneyNow', 'perf', 'rep', 'weightKg', 'burnout', 'sleepDebt', 'hours'];
const FX_OTHER = ['xp', 'subject', 'flag', 'queue', 'codex', 'term', 'achieve', 'illness', 'special', 'feed', 'open', 'deskBroke', 'loses', 'gets', 'commute', 'startup', 'neglect'];
const SPECIALS = ['vacation', 'sick', 'session', 'newborn', 'recovery'];
const OPEN_WHAT = ['shop', 'tab', 'codex', 'dict', 'life'];
const LIFE_VIEWS = ['home', 'garage', 'people', 'kids', 'health', 'auto'];   // 'life:<view>' opens the 🏠 tab on a view
const TAB_IDS = ['day', 'uni', 'career', 'learn', 'pc', 'life', 'money', 'goals'];
const LIMITS = { short: 15, long: 60, example: 25, sentence: 15, sentenceMax: 20, sentences: 3, title: 6, label: 6, odds: 15 };
const MONEY_SIGN = /(?<!\p{L})(kr|sek|kronor|krona|руб|рубл\p{L}*|крон[аыу]?)(?!\p{L})|[$€£¤]/iu;

// ---------- words ----------

const MARK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
// the term ids a text marks, in order
function marks(text) {
  const out = [];
  for (const m of String(text).matchAll(MARK)) out.push((m[2] === undefined ? m[1] : m[2]).trim());
  return out;
}
// the text as the player reads it in a language (a mark → its words or the term's name)
function plain(text, lang) {
  return String(text).replace(MARK, (all, a, b) => {
    if (b !== undefined) return a;
    const g = G[a.trim()];
    return g && g[lang] && g[lang].name ? g[lang].name : a;
  });
}
function words(text, lang) {
  return plain(text, lang || 'en').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}
// sentences: a run of words ended by . ! ? or … (a closing quote belongs to it)
function sentences(text, lang) {
  return plain(text, lang || 'en').split(/(?<=[.!?…]["'”»]?)\s+/).map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s));
}
function params(text) {
  return [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}
const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ---------- the glossary ----------

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}(-\d{2}(-\d{2})?)?$/;

(function checkGlossarySource() {
  const src = fs.readFileSync(path.join(root, 'data/glossary.js'), 'utf8');
  const seen = new Map();
  for (const m of src.matchAll(/^\s*['"]?([a-z0-9-]+)['"]?\s*:\s*\{\s*group\s*:/gm)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  for (const [id, n] of seen) if (n > 1) err('glossary ' + id, 'defined ' + n + ' times (only the last one counts)');
})();

const groupCount = {};
for (const id of Object.keys(G)) {
  const g = G[id], w = 'glossary ' + id;
  if (!ID_RE.test(id)) err(w, 'the id is not lower-case words joined by "-"');
  if (!GROUPS.includes(g.group)) err(w, 'group "' + g.group + '" is not one of ' + GROUPS.join(' '));
  groupCount[g.group] = (groupCount[g.group] || 0) + 1;
  if (g.from !== undefined && g.from !== null && !DATE_RE.test(g.from)) err(w, 'from "' + g.from + '" is not YYYY-MM');
  if (g.codex && !has(CODEX, g.codex)) warn(w, 'codex card "' + g.codex + '" is not in data/codex.js yet');
  if (!Array.isArray(g.related)) err(w, 'related is not a list');
  else for (const r of g.related) {
    if (r === id) err(w, 'related to itself');
    else if (!has(G, r)) err(w, 'related "' + r + '" is not in the glossary');
  }
  for (const l of LANGS) {
    const t = g[l], wl = w + ' ' + l;
    if (!t || typeof t !== 'object') { err(w, 'no ' + l.toUpperCase() + ' texts'); continue; }
    for (const f of ['name', 'short', 'long', 'example']) {
      if (typeof t[f] !== 'string' || !t[f].trim()) err(wl, 'no ' + f);
    }
    if (l !== 'en' && !has(t, 'real')) err(wl, 'no `real` (the English word in brackets, or null)');
    if (l !== 'en' && t.real !== undefined && t.real !== null && typeof t.real !== 'string') err(wl, '`real` is not a string or null');
    for (const f of ['short', 'long', 'example']) {
      if (typeof t[f] !== 'string') continue;
      const n = words(t[f], l);
      if (l === 'en' && n > LIMITS[f]) err(wl, f + ' has ' + n + ' words (at most ' + LIMITS[f] + ')');
      if (l !== 'en' && n > Math.ceil(LIMITS[f] * 1.4)) warn(wl, f + ' has ' + n + ' words (the English limit is ' + LIMITS[f] + ')');
      for (const mid of marks(t[f])) if (!has(G, mid)) err(wl, f + ' marks [[' + mid + ']], not in the glossary');
      if (l !== 'en' && g.en && typeof g.en[f] === 'string' && !sameList(marks(g.en[f]).sort(), marks(t[f]).sort())) {
        err(wl, f + ' marks other terms than the English');
      }
      if (MONEY_SIGN.test(plain(t[f], l))) err(wl, f + ' has a currency name or sign (money is a plain number)');
    }
  }
}

// ---------- the texts the player reads: a register of every text to check ----------

// kind: title | text | label | odds | why | feed | code
const texts = [];
function addText(where, kind, en, opts) { if (typeof en === 'string') texts.push(Object.assign({ where, kind, en }, opts || {})); }

// ---------- conditions (spec/contracts.md › Conditions) ----------

// a dotted path into a new life's state; an empty object is a map that takes any key ('flags.firstPc',
// 'events.seen.max-snoring'), a null field is an object made later ('uni.thesis.progress'), a list takes
// 'length' and an index
function pathOk(p) {
  let v = S0;
  for (const k of p.split('.')) {
    if (v === null) return true;
    if (Array.isArray(v)) {
      if (k === 'length') { v = v.length; continue; }
      if (/^\d+$/.test(k)) { if (!v.length) return true; v = v[Math.min(+k, v.length - 1)]; continue; }
      return false;
    }
    if (typeof v !== 'object') return false;
    if (!has(v, k)) return Object.keys(v).length === 0;
    v = v[k];
  }
  return true;
}
function checkConds(conds, where) {
  if (!Array.isArray(conds)) { err(where, 'conditions are not a list of triples'); return; }
  for (const c of conds) {
    if (!Array.isArray(c) || !c.length) { err(where, 'a condition is not a list: ' + JSON.stringify(c)); continue; }
    const [left] = c, cs = JSON.stringify(c);
    if (left === '$any') {
      if (c.length < 2) err(where, '$any with nothing inside');
      for (const sub of c.slice(1)) checkConds([sub], where);
      continue;
    }
    if (left === '$has' || left === '$not') {
      if (c.length !== 2) err(where, cs + ': ' + left + ' takes one argument');
      else if (!HAS.includes(c[1])) err(where, cs + ': ' + left + ' "' + c[1] + '" is not one of ' + HAS.join(' '));
      continue;
    }
    if (left === '$owns' || left === '$ownsNone') {
      if (c.length < 2) err(where, cs + ': ' + left + ' names at least one thing');
      for (const id of c.slice(1)) if (!THINGS.includes(id)) err(where, cs + ': "' + id + '" is not a desk item, furniture or a home helper');
      continue;
    }
    if (c.length !== 3) { err(where, cs + ': not a triple [left, op, right]'); continue; }
    const [, op, right] = c;
    if (typeof left !== 'string') err(where, cs + ': the left side is not a string');
    else if (left.startsWith('$skill.')) { if (!SKILL_IDS.includes(left.slice(7))) err(where, cs + ': no skill "' + left.slice(7) + '"'); }
    else if (left.startsWith('$')) { if (!DERIVED.includes(left)) err(where, cs + ': unknown derived value ' + left); }
    else if (!pathOk(left)) err(where, cs + ': no path "' + left + '" in State.newLife()');
    if (!OPS.includes(op)) err(where, cs + ': unknown op "' + op + '"');
    if ((op === 'in' || op === '!in') && !Array.isArray(right)) err(where, cs + ': "' + op + '" wants a list on the right');
    if (['<', '<=', '>', '>='].includes(op) && typeof right !== 'number') err(where, cs + ': "' + op + '" wants a number on the right');
  }
}

// ---------- effects (spec/contracts.md › Effects) ----------

function paramValue(v, card, where, numeric) {
  // '-{gift}' / '{gift}': a param of the card
  const m = /^-?\{(\w+)\}$/.exec(v);
  if (!m) { err(where, 'value ' + JSON.stringify(v) + ' is not a number or "{param}"'); return; }
  const spec = card.params && card.params[m[1]];
  if (!spec) err(where, 'value ' + v + ': the card has no param "' + m[1] + '"');
  else if (numeric && !['int', 'range'].includes(spec[0])) err(where, 'value ' + v + ': param "' + m[1] + '" is not a number');
}
function checkFx(fx, card, where) {
  if (!fx || typeof fx !== 'object' || Array.isArray(fx)) { err(where, 'fx is not an object'); return; }
  for (const k of Object.keys(fx)) {
    const v = fx[k], wk = where + ' fx.' + k;
    if (METER_IDS.includes(k) || FX_NUM.includes(k)) {
      if (typeof v === 'string') paramValue(v, card, wk, true);
      else if (typeof v !== 'number' || !isFinite(v)) err(wk, 'not a number');
      else if (METER_IDS.includes(k) && Math.abs(v) > 40) warn(wk, v + ' is a very big meter change');
      if (k === 'hours' && typeof v === 'number' && (v <= 0 || v > 24)) err(wk, 'hours must be 0 < h ≤ 24');
      if ((k === 'money' || k === 'moneyNow') && typeof v === 'number' && v !== Math.round(v)) err(wk, 'money is whole kronor');
      continue;
    }
    if (!FX_OTHER.includes(k)) { err(wk, 'unknown effect key'); continue; }
    if (k === 'deskBroke' && !DESK_SLOT_IDS.includes(v)) err(wk, 'not a desk slot');
    if (k === 'loses' && v !== 'laptop') err(wk, 'only "laptop" can be lost');
    if (k === 'gets') for (const id of [].concat(v)) if (!THINGS.includes(id)) err(wk, '"' + id + '" is not a desk item, furniture or a home helper');
    if (k === 'startup' && v !== 'sell' && v !== 'keep') err(wk, 'a startup answer is "sell" or "keep"');
    if (k === 'neglect' && !NEGLECT_ACTS.includes(v)) err(wk, '"' + v + '" is not one of Neglect.ACTS (sim/neglect.js)');
    if (k === 'commute' && !ctx.run('Object.keys(COMMUTE_MEANS_X)').includes(v)) err(wk, 'not a way to work');
    if (k === 'xp') {
      if (!v || typeof v !== 'object') { err(wk, 'not an object'); continue; }
      for (const s of Object.keys(v)) {
        if (!SKILL_IDS.includes(s)) err(wk, 'no skill "' + s + '"');
        if (typeof v[s] !== 'number' && typeof v[s] !== 'string') err(wk, s + ': not a number');
        else if (typeof v[s] === 'string') paramValue(v[s], card, wk, true);
      }
    } else if (k === 'subject') {
      if (!v || typeof v !== 'object') { err(wk, 'not an object'); continue; }
      for (const s of Object.keys(v)) {
        const pm = /^\{(\w+)\}$/.exec(s);
        if (pm) {
          const spec = card.params && card.params[pm[1]];
          if (!spec || spec[0] !== 'pick') err(wk, s + ': the card has no "pick" param "' + pm[1] + '"');
          else for (const id of spec[1] || []) if (!has(UNI.subjects, id)) err(wk, s + ': param "' + pm[1] + '" picks "' + id + '", not in UNI.subjects');
        } else if (!has(UNI.subjects, s)) err(wk, 'no subject "' + s + '" in UNI.subjects');
        if (typeof v[s] !== 'number') err(wk, s + ': not a number');
      }
    } else if (k === 'flag') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) err(wk, 'not an object { name: value }');
    } else if (k === 'queue') {
      if (!Array.isArray(v)) { err(wk, 'not a list'); continue; }
      for (const q of v) {
        if (!q || !CARDS.some((c) => c.id === q.card)) err(wk, 'no card "' + (q && q.card) + '"');
        if (!q || typeof q.days !== 'number' || q.days < 0) err(wk, 'days is not a number ≥ 0');
      }
    } else if (k === 'term') {
      if (!has(G, v)) err(wk, 'no term "' + v + '" in the glossary');
    } else if (k === 'codex') {
      if (!has(CODEX, v)) warn(wk, 'codex card "' + v + '" is not in data/codex.js yet');
    } else if (k === 'achieve' || k === 'illness') {
      if (typeof v !== 'string' || !ID_RE.test(v)) err(wk, 'not an id');
    } else if (k === 'special') {
      if (!v || !SPECIALS.includes(v.kind)) err(wk, 'kind is not one of ' + SPECIALS.join(' '));
      if (!v || typeof v.days !== 'number' || v.days <= 0) err(wk, 'days is not a number > 0');
    } else if (k === 'feed') {
      if (!Array.isArray(v) || typeof v[0] !== 'string') { err(wk, 'not [English key, params]'); continue; }
      addText(wk, 'feed', v[0]);
    } else if (k === 'open') {
      const [what, arg] = String(v).split(':');
      if (!OPEN_WHAT.includes(what)) err(wk, '"' + v + '": not one of ' + OPEN_WHAT.join(' ') + ' (with :arg)');
      if (what === 'tab' && !TAB_IDS.includes(arg)) err(wk, '"' + v + '": no tab "' + arg + '"');
      if (what === 'dict' && arg && !has(G, arg)) err(wk, '"' + v + '": no term "' + arg + '"');
      if (what === 'life' && !LIFE_VIEWS.includes(arg)) err(wk, '"' + v + '": no 🏠 view "' + arg + '"');
    }
  }
}

// ---------- the cards (spec/contracts.md › Event cards) ----------

if (!Array.isArray(CARDS)) err('EVENT_CARDS', 'not a list');
const cardIds = new Set();
// cards another card's fx.queue brings (they need no chance of their own: they come only that way)
const queued = new Set();
(function collect(x) {
  if (Array.isArray(x)) x.forEach(collect);
  else if (x && typeof x === 'object') {
    if (Array.isArray(x.queue)) for (const q of x.queue) if (q && q.card) queued.add(q.card);
    Object.values(x).forEach(collect);
  }
})(CARDS);
for (const c of CARDS) {
  const w = 'card ' + c.id;
  if (!c.id || !ID_RE.test(c.id)) err(w, 'the id is not lower-case words joined by "-"');
  if (cardIds.has(c.id)) err(w, 'the id is used twice');
  cardIds.add(c.id);
  if (!KINDS.includes(c.kind)) err(w, 'kind "' + c.kind + '" is not one of ' + KINDS.join(' '));
  if (!PAUSES.includes(c.pause)) err(w, 'pause "' + c.pause + '" is not one of ' + PAUSES.join(' '));
  if (!Array.isArray(c.tags)) err(w, 'tags is not a list');
  if (typeof c.art !== 'string') warn(w, 'no art id');
  if (typeof c.title !== 'string' || !c.title) err(w, 'no title');
  if (typeof c.text !== 'string' || !c.text) err(w, 'no text');
  addText(w + ' title', 'title', c.title, { card: c });
  addText(w + ' text', 'text', c.text, { card: c });

  const wh = c.when || {};
  if (!c.when) err(w, 'no `when`');
  for (const f of ['from', 'to', 'at']) if (wh[f] !== undefined && !DATE_RE.test(wh[f])) err(w, 'when.' + f + ' "' + wh[f] + '" is not a date');
  if (wh.from && wh.to && wh.from > wh.to) err(w, 'when.from is after when.to');
  const offered = wh.on === OFFERED_HOOK;
  if (offered && wh.chance !== 1) err(w, 'an offered card (when.on "' + OFFERED_HOOK + '") takes chance: 1');
  if (wh.on !== undefined && !offered && !HOOKS.includes(wh.on)) warn(w, 'when.on "' + wh.on + '" is not a known hook (' + HOOKS.join(' ') + ')');
  if (wh.hours !== undefined && (!Array.isArray(wh.hours) || wh.hours.length !== 2 || wh.hours.some((h) => h < 0 || h > 24) || wh.hours[0] > wh.hours[1])) err(w, 'when.hours is not [from, to] in 0..24');
  if (wh.dow !== undefined && (!Array.isArray(wh.dow) || wh.dow.some((d) => !Number.isInteger(d) || d < 0 || d > 6))) err(w, 'when.dow is not a list of 0..6');
  if (wh.if !== undefined) checkConds(wh.if, w + ' when.if');
  if (wh.at === undefined && wh.chance === undefined && !queued.has(c.id)) err(w, 'no when.chance (or a scripted when.at, or another card queueing it)');
  if (wh.chance !== undefined && (typeof wh.chance !== 'number' || wh.chance <= 0 || wh.chance > 1)) err(w, 'when.chance is not 0 < p ≤ 1');
  if (wh.weight !== undefined && (typeof wh.weight !== 'number' || wh.weight <= 0)) err(w, 'when.weight is not > 0');
  if (wh.cooldownDays !== undefined && (typeof wh.cooldownDays !== 'number' || wh.cooldownDays < 0)) err(w, 'when.cooldownDays is not ≥ 0');
  if (wh.once !== undefined && typeof wh.once !== 'boolean') err(w, 'when.once is not true / false');
  if (!wh.once && wh.cooldownDays === undefined && wh.at === undefined && wh.chance !== undefined) warn(w, 'neither once nor cooldownDays: it may come again the next day');

  if (c.params !== undefined) {
    for (const [p, spec] of Object.entries(c.params)) {
      const ok = Array.isArray(spec) && ((['int', 'range'].includes(spec[0]) && typeof spec[1] === 'number' && typeof spec[2] === 'number' && spec[1] <= spec[2]) ||
        (spec[0] === 'pick' && Array.isArray(spec[1]) && spec[1].length > 0) ||
        (spec[0] === 'kid' && Number.isInteger(spec[1]) && spec[1] >= 0 && spec[1] < 3));
      if (!ok) err(w, 'params.' + p + ' is not [int|range, a, b], [pick, [..]] or [kid, i]');
    }
  }

  const choices = Array.isArray(c.choices) ? c.choices : [];
  if (!choices.length) err(w, 'no choices');
  // twins hidden by their `needs` (`hide`) show one at a time: they count as one
  const shown = choices.filter((ch) => !ch.hide).length + (choices.some((ch) => ch.hide) ? 1 : 0);
  if (choices.length && (shown < 2 || shown > 3)) warn(w, shown + ' choices (2–3 is the rule)');
  const ids = new Set();
  let autos = 0;
  for (const ch of choices) {
    const wc = w + ' choice ' + ch.id;
    if (!ch.id || !ID_RE.test(ch.id)) err(wc, 'the id is not lower-case words joined by "-"');
    if (ids.has(ch.id)) err(wc, 'the id is used twice on the card');
    ids.add(ch.id);
    if (typeof ch.label !== 'string' || !ch.label) err(wc, 'no label');
    addText(wc + ' label', 'label', ch.label, { card: c });
    if (ch.fx !== undefined) checkFx(ch.fx, c, wc);
    if (ch.fx === undefined && !ch.odds) warn(wc, 'no fx and no odds');
    if (ch.auto) autos++;
    if (ch.needs !== undefined) {
      checkConds(ch.needs, wc + ' needs');
      if (!ch.why && !ch.hide) warn(wc, '`needs` without a `why` text (or `hide`)');
    }
    addText(wc + ' why', 'why', ch.why, { card: c });
    if (ch.odds !== undefined) {
      if (!Array.isArray(ch.odds)) err(wc, 'odds is not a list');
      else for (const [i, o] of ch.odds.entries()) {
        const wo = wc + ' odds[' + i + ']';
        if (typeof o.p !== 'number' || o.p <= 0 || o.p >= 1) err(wo, 'p is not 0 < p < 1');
        checkFx(o.fx, c, wo);
        if (typeof o.text !== 'string' || !o.text) err(wo, 'no text');
        addText(wo, 'odds', o.text, { card: c });
      }
    }
  }
  if (autos > 1) err(w, autos + ' choices are `auto` (at most one is the autopilot\'s default)');
  if (c.ignore !== undefined && !ids.has(c.ignore)) err(w, 'ignore "' + c.ignore + '" is not a choice of the card');
  if (c.pause === 'never' && (c.wait === undefined || c.ignore === undefined)) err(w, 'pause "never" needs `wait` and `ignore`');
  if (c.wait !== undefined && (typeof c.wait !== 'number' || c.wait <= 0)) err(w, 'wait is not a number of days > 0');
}

// ---------- the language tables: a key twice ----------

for (const f of ['data/lang-ru.js', 'data/lang-sv.js']) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const seen = new Map();
  // a key: a string at a line's start or after a comma, followed by a colon
  for (const m of src.matchAll(/(?:^|,)\s*"((?:\\.|[^"\\])*)"\s*:/gm)) {
    const k = m[1], at = src.slice(0, m.index).split('\n').length;
    if (seen.has(k)) err(f, 'the key ' + JSON.stringify(k) + ' stands twice (lines ' + seen.get(k) + ' and ' + at + ')');
    else seen.set(k, at);
  }
}

// ---------- the code: literal tr texts with marks, the feed's keys ----------

const codeFiles = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) { if (!['lib', 'node_modules', 'fixtures'].includes(f)) walk(p); }
    else if (p.endsWith('.js') && !/^lang-\w+\.js$/.test(f) && f !== 'icons.js') codeFiles.push(p);
  }
})(root);
// a quoted JS string's body → its value
const unq = (q, s) => { try { return JSON.parse('"' + (q === '"' ? s : s.replace(/\\'/g, "'").replace(/"/g, '\\"')) + '"'); } catch (e) { return s; } };
const TR_RE = new RegExp('\\btrh?\\(\\s*([\'"])((?:\\\\.|(?!\\1).)*)\\1', 'g');
const FEED_RE = new RegExp('Events\\.feed\\(\\s*[^,()]+,\\s*([\'"])((?:\\\\.|(?!\\1).)*)\\1', 'g');
let feedKeys = 0;
for (const f of codeFiles) {
  const src = fs.readFileSync(f, 'utf8'), rel = path.relative(root, f).replace(/\\/g, '/');
  const line = (i) => src.slice(0, i).split('\n').length;
  for (const m of src.matchAll(TR_RE)) {
    const key = unq(m[1], m[2]);
    if (key.includes('[[')) addText(rel + ':' + line(m.index), 'code', key);
  }
  if (rel.startsWith('sim/')) for (const m of src.matchAll(FEED_RE)) {
    feedKeys++;
    const key = unq(m[1], m[2]);
    for (const l of Object.keys(TABLES)) if (!has(TABLES[l], key)) warn(rel + ':' + line(m.index), 'feed key ' + JSON.stringify(key) + ' is not in the ' + l.toUpperCase() + ' table');
  }
}

// ---------- every text: marks, translations, lengths ----------

const termNames = Object.keys(G).filter((id) => G[id].en && G[id].en.name)
  .map((id) => ({ id, re: new RegExp('\\b' + G[id].en.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i') }));
for (const t of texts) {
  const ids = marks(t.en);
  for (const id of ids) if (!has(G, id)) err(t.where, 'marks [[' + id + ']], not in the glossary');
  if (t.kind === 'label' && ids.length) err(t.where, 'a button label never marks a term');
  if (MONEY_SIGN.test(plain(t.en, 'en'))) err(t.where, 'a currency name or sign (money is a plain number)');
  // lengths (by the English)
  const n = words(t.en);
  if (t.kind === 'text') {
    const ss = sentences(t.en);
    if (ss.length > LIMITS.sentences) err(t.where, ss.length + ' sentences (at most ' + LIMITS.sentences + ')');
    for (const s of ss) {
      const k = words(s);
      if (k > LIMITS.sentenceMax) err(t.where, 'a sentence of ' + k + ' words (about ' + LIMITS.sentence + '): "' + s + '"');
      else if (k > LIMITS.sentence) warn(t.where, 'a sentence of ' + k + ' words (about ' + LIMITS.sentence + '): "' + s + '"');
    }
  }
  if (t.kind === 'title' && n > LIMITS.title) warn(t.where, 'a title of ' + n + ' words');
  if (t.kind === 'label' && n > LIMITS.label) warn(t.where, 'a label of ' + n + ' words');
  if ((t.kind === 'odds' || t.kind === 'why') && n > LIMITS.odds) warn(t.where, n + ' words (about ' + LIMITS.odds + ')');
  // {params} a card's text uses are the card's params
  if (t.card) for (const p of params(t.en)) if (!t.card.params || !has(t.card.params, p)) err(t.where, '{' + p + '} is not a param of the card');
  // a term's name unmarked on a card that never marks it
  if (t.kind === 'text' && t.card) {
    const onCard = new Set(marks(t.card.title || '').concat(marks(t.card.text || '')));
    const bare = t.en.replace(MARK, ' ');
    for (const { id, re } of termNames) if (!onCard.has(id) && re.test(bare)) warn(t.where, 'says "' + G[id].en.name + '" without marking it [[' + id + ']]');
  }
  // the translations: present (the code's are i18n-check.js's), the same marks and params
  for (const l of Object.keys(TABLES)) {
    if (!has(TABLES[l], t.en)) { if (t.kind !== 'code') err(t.where, 'not in the ' + l.toUpperCase() + ' table: ' + JSON.stringify(t.en)); continue; }
    const tl = TABLES[l][t.en];
    if (!sameList(ids.slice().sort(), marks(tl).sort())) err(t.where, l.toUpperCase() + ' marks [' + marks(tl).join(', ') + '], the English [' + ids.join(', ') + ']');
    if (!sameList(params(t.en), params(tl))) err(t.where, l.toUpperCase() + ' has other {params} than the English');
    for (const id of marks(tl)) if (!has(G, id)) err(t.where, l.toUpperCase() + ' marks [[' + id + ']], not in the glossary');
    if (MONEY_SIGN.test(plain(tl, l))) err(t.where, l.toUpperCase() + ': a currency name or sign');
    if (t.kind === 'text' && sentences(tl, l).length > LIMITS.sentences + 1) warn(t.where, l.toUpperCase() + ' has ' + sentences(tl, l).length + ' sentences');
  }
}

// ---------- every translation: one word per term, typography, the hero's gender, plurals ----------

// The same English term is the same RU / SV word everywhere: a mark whose English words name the term (share a stem
// with its English name) must, in RU and SV, name it by the glossary's RU / SV name in some grammatical form, or by
// its `real` English word, or by one of the plain synonyms words.md allows (a plain phrase for a work title).
const SYNONYMS = {
  ru: { junior: ['младш'], middle: ['средн'], senior: ['старш'], lead: ['руковод'], bug: ['ошибк'], deadline: ['срок'],
    'exam-session': ['экзамен'], 'net-salary': ['зарплат'], 'job-offer': ['предложен'], stack: ['технолог'], psu: ['бп'] },
  sv: { junior: ['nybörj'], 'exam-session': ['tent'], 'net-salary': ['lön'], monitor: ['bildskärm'], gpu: ['grafikkort'] }
};
const norm = (s) => String(s).toLowerCase().replace(/ё/g, 'е');
const tokens = (s) => norm(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2);
// two words share a stem: a prefix of one (5 letters, or all but the last of a short word) is inside the other
function stemHit(a, b) {
  const k = (w) => (w.length <= 3 ? w.length : Math.min(5, w.length - 1));
  return b.includes(a.slice(0, k(a))) || a.includes(b.slice(0, k(b)));
}
function names(phrase, id, lang) {
  const g = G[id] && G[id][lang];
  if (!g) return true;
  const ws = tokens(phrase);
  const refs = tokens(g.name).concat(g.real ? tokens(g.real) : []);
  if (ws.some((w) => refs.some((r) => stemHit(w, r)))) return true;
  return ((SYNONYMS[lang] || {})[id] || []).some((s) => norm(phrase).includes(s));
}
// [[words|id]] / [[id]] → [{ id, words }] (a bare [[id]] shows the name itself)
function markWords(text) {
  return [...String(text).matchAll(MARK)].map((m) => ({ id: (m[2] === undefined ? m[1] : m[2]).trim(), words: m[2] === undefined ? null : m[1] }));
}
const termUse = {}; // id → { ru: Map(words → n), sv: … } for --terms
function checkTermWords(en, tl, l, where) {
  const ens = markWords(en), ls = markWords(tl);
  for (const id of new Set(ens.map((m) => m.id))) {
    const e = ens.filter((m) => m.id === id), t = ls.filter((m) => m.id === id);
    t.forEach((m, i) => {
      if (m.words === null) return;
      const u = ((termUse[id] = termUse[id] || { ru: new Map(), sv: new Map() })[l]);
      u.set(m.words, (u.get(m.words) || 0) + 1);
      const em = e[Math.min(i, e.length - 1)];
      // the English paraphrases the term ("two months of pay" for severance): the translation may too
      if (em && em.words !== null && !names(em.words, id, 'en')) return;
      if (!names(m.words, id, l)) warn(where, l.toUpperCase() + ' names the term ' + id + ' "' + m.words + '", the Dictionary says "' + G[id][l].name + '"');
    });
  }
}
// what words.md and docs/languages.md ask of each language's typography and grammar
const RU_GENDER = /\p{L}\((?:а|ла|ась|лась|-лась|-ла)\)|\(-?ла?\)/u;
const RU_PLURAL = /\{(?!y\}|year\})\w+\}\s+(?:лет|года?|дн(?:ей|я)|недел[ьиь]|месяц(?:ев|а)|час(?:ов|а)|минут[ыу]?|пользовател(?:ей|я)|человек|раз|детал(?:ей|и)|слов)(?![\p{L}])/u;
function checkTypography(tl, l, where) {
  const bare = String(tl).replace(MARK, (all, a) => a);
  if (l === 'ru') {
    if (/["“”„]/.test(bare)) warn(where, 'RU quotes are «…», not "…"');
    if (RU_GENDER.test(bare)) warn(where, 'RU gives the hero a gender ("(а)" forms): say it in the present tense or with a noun');
    if (RU_PLURAL.test(bare)) warn(where, 'RU puts a noun after a number param (1 / 2 / 5 need other forms): "дней: {n}"');
  }
  if (l === 'sv') {
    if (/["“„«»]/.test(bare)) warn(where, 'SV quotes are ”…”');
    if (/(?:^|[\s(])\p{L}+, \p{L}+, (?:och|eller) \p{L}/u.test(bare)) warn(where, 'SV has no comma before "och" / "eller" in a list');
  }
}
for (const key of Object.keys(RU)) {
  for (const l of Object.keys(TABLES)) {
    if (!has(TABLES[l], key)) continue;
    const where = 'table ' + JSON.stringify(key.length > 60 ? key.slice(0, 57) + '…' : key);
    checkTermWords(key, TABLES[l][key], l, where);
    checkTypography(TABLES[l][key], l, where);
  }
}
for (const id of Object.keys(G)) for (const l of Object.keys(TABLES)) for (const f of ['short', 'long', 'example']) {
  if (!G[id][l] || !G[id].en) continue;
  checkTermWords(G[id].en[f] || '', G[id][l][f] || '', l, 'glossary ' + id + ' ' + l + '.' + f);
  checkTypography(G[id][l][f] || '', l, 'glossary ' + id + ' ' + l + '.' + f);
}
for (const id of Object.keys(CODEX)) for (const l of Object.keys(TABLES)) {
  const c = CODEX[id][l] || {};
  for (const f of Object.keys(c)) for (const s of [].concat(c[f])) if (typeof s === 'string') checkTypography(s, l, 'codex ' + id + ' ' + l + '.' + f);
}
// --terms: the consistency table — for each term its RU and SV name and every word the texts mark it with
if (process.argv.includes('--terms')) {
  for (const id of Object.keys(G).sort()) {
    const u = termUse[id];
    const list = (l) => (u ? [...u[l]].map(([w, n]) => w + (n > 1 ? ' ×' + n : '')).join(', ') : '');
    console.log(id + ' | ' + G[id].en.name + ' | ' + G[id].ru.name + ': ' + list('ru') + ' | ' + G[id].sv.name + ': ' + list('sv'));
  }
}

// ---------- the report ----------

const groups = GROUPS.filter((g) => groupCount[g]).map((g) => g + ' ' + groupCount[g]).join(', ');
if (!quiet) for (const w of warnings) console.log('warning  ' + w);
for (const e of errors) console.log('ERROR    ' + e);
console.log(`terms-check: ${Object.keys(G).length} terms (${groups || 'none'}), ${CARDS.length} cards, ${texts.length} texts, ` +
  `${feedKeys} feed keys in sim/ — ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
