#!/usr/bin/env node
'use strict';

// School Defence — checks the jokes of data/jokes.js in all three languages: the size of every pool, the length of every
// line (an award with its longest figure filled in), lines that stand twice, words that must not be there, the params, that
// the languages have the same ids, and that every award is given for a day that deserves it, with the right word forms.
// Usage: node school-defence/tools/jokes-check.js [--list <lang>]     --list prints every line of a language with its place

const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console };
vm.createContext(ctx);
const load = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
vm.runInContext(['data/names.js', 'data/jokes.js', 'core/i18n.js', 'core/jokes.js'].map(load).join('\n;\n') + ';this.J = { JOKES, AWARDS, Jokes, I18N };', ctx);
const { JOKES, AWARDS, Jokes, I18N } = ctx.J;

const POSTS = 'chalk desk balloon soap tennis books static band drone foam'.split(' ');
const ZOMBIES = 'walker runner bucket jumper sign piggy rider big floater rubber shouter football cart'.split(' ');
const BOSSES = 'strongman bus rockstar digger circus mayor'.split(' ');
const TEACHERS = 'chemistry craft pe cook physics head'.split(' ');
const MIN = { any: 30, own: 5, teachers: 6, awards: 24, lost: 12, pause: 24, loading: 12 };
const MAX = { bubble: 28, teacher: 60, line: 90 };
// killing, blood, insults, toilets: never, in any form
const BAD = {
  en: /\b(kill\w*|dead|die[sd]?|dying|death|murder\w*|blood\w*|corpse|grave|stupid|idiot|dumb|ugly|fat|crazy|hate you|toilet|poop?|pee|gun|shoot)\b/i,
  ru: /(уби[твлйе]|мёртв|мертв|труп|смерт|умер|умир|кров[иьа]|могил|дурак|дура\b|тупо[йе]|идиот|урод|толст|жирн|туалет|какаш|псих\b|прибить тебя)/i,
  sv: /(?<![\wåäö])(död\w*|dö|dör|döda\w*|mörda\w*|blod\w*|lik|grav|dum\w*|idiot\w*|ful|fet|tjock|galen|toalett\w*|bajs\w*|kiss\w*|skjut\w*)(?![\wåäö])/i
};
let bad = 0;
const fail = (s) => { bad++; console.log('FAIL ' + s); };
const len = (s) => Array.from(s).length;
const same = (what, list, must) => { const a = [...list].sort().join(' '), b = [...must].sort().join(' '); if (a !== b) fail(what + ': ids ' + a + '\n     expected ' + b); };
const filled = (text, lang, n) => { I18N.lang = lang; return text.replace(/\[([^\]]*\|[^\]]*)\]/g, (all, w) => { const f = w.split('|'); return f[I18N.form(n, f.length)]; }).replace(/\{n\}/g, n); };

const show = process.argv.indexOf('--list') > 0 ? process.argv[process.argv.indexOf('--list') + 1] : null;
for (const lang of ['en', 'ru', 'sv']) {
  const t = JOKES[lang], all = [];         // { at, s, max }
  const add = (at, list, max) => list.forEach((s, i) => all.push({ at: at + ' ' + (i + 1), s, max }));
  same(lang + ' bubbles', Object.keys(t.bubbles), ['any', ...ZOMBIES, ...BOSSES]);
  same(lang + ' teachers', Object.keys(t.teachers), TEACHERS);
  same(lang + ' notes', Object.keys(t.notes), [...POSTS, ...ZOMBIES, ...BOSSES]);
  same(lang + ' awards', t.awards.map((a) => a.id), Object.keys(AWARDS));
  const size = (what, n, min) => { if (n < min) fail(lang + ' ' + what + ': ' + n + ' lines, at least ' + min); };
  for (const [id, l] of Object.entries(t.bubbles)) { size('bubbles.' + id, l.length, id === 'any' ? MIN.any : MIN.own); add('bubbles.' + id, l, MAX.bubble); }
  for (const [id, l] of Object.entries(t.teachers)) { size('teachers.' + id, l.length, MIN.teachers); add('teachers.' + id, l, MAX.teacher); }
  for (const [id, s] of Object.entries(t.notes)) all.push({ at: 'notes.' + id, s, max: MAX.line });
  for (const k of ['awards', 'lost', 'pause', 'loading']) size(k, t[k].length, MIN[k]);
  for (const k of ['lost', 'pause', 'loading']) add(k, t[k], MAX.line);
  for (const a of t.awards) {
    // the longest of the figures a day can bring
    const n = AWARDS[a.id].max === undefined ? [21, 122, 995] : [AWARDS[a.id].max];
    const worst = n.map((v) => filled(a.text, lang, v)).sort((x, y) => len(y) - len(x))[0];
    all.push({ at: 'awards.' + a.id, s: a.text, long: worst, max: MAX.line });
    for (const m of a.text.match(/\[[^\]]*\]/g) || []) if (m.split('|').length !== (lang === 'ru' ? 3 : 2)) fail(lang + ' awards.' + a.id + ': the forms ' + m);
    if (lang === 'ru' && /\{n\} (?!\[|зомби)[а-яё]/i.test(a.text)) fail('ru awards.' + a.id + ': a word after {n} without its forms: ' + a.text);
  }
  const seen = {};
  for (const { at, s, long, max } of all) {
    const text = long || s, key = s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
    if (len(text) > max) fail(lang + ' ' + at + ': ' + len(text) + ' letters, at most ' + max + ': ' + text);
    if (seen[key]) fail(lang + ' ' + at + ': the same as ' + seen[key] + ': ' + s); else seen[key] = at;
    if (BAD[lang].test(s)) fail(lang + ' ' + at + ': a word that must not be there: ' + s);
    for (const p of s.match(/\{\w*\}/g) || []) if (p !== '{n}' || !at.startsWith('awards.')) fail(lang + ' ' + at + ': an unknown param ' + p);
    if (/\.\.\.| - |  |^\s|\s$/.test(s)) fail(lang + ' ' + at + ': "...", " - " or a space too many: ' + s);
    if (lang !== 'ru' && /[а-яё]/i.test(s)) fail(lang + ' ' + at + ': Russian letters: ' + s);
    if (lang === 'ru' && /[a-z]/i.test(s.replace(/\{n\}/g, ''))) fail(lang + ' ' + at + ': Latin letters: ' + s);
    if (lang === show) console.log(at + '\t' + (at.startsWith('awards.') ? filled(s, lang, AWARDS[at.slice(7)].max !== undefined ? AWARDS[at.slice(7)].max : AWARDS[at.slice(7)].min || 0) : s));
  }
  console.log(lang + ': ' + all.length + ' lines');
}

// every award through Jokes.award(): a day with only this figure gives it, with nothing left unfilled
for (const lang of ['en', 'ru', 'sv']) {
  I18N.lang = lang;
  for (const a of JOKES[lang].awards) {
    const r = AWARDS[a.id];
    if (!r.of) continue;
    const n = r.min !== undefined ? r.min : r.max;
    const got = Jokes.award({ [r.of]: n });
    if (/[{}[\]|]/.test(got) || !got) fail(lang + ' award ' + a.id + ': "' + got + '"');
  }
}
I18N.lang = 'ru';
const forms = [1, 2, 5, 11, 21, 104, 112].map((n) => filled('{n} [камень|камня|камней]', 'ru', n)).join(', ');
if (forms !== '1 камень, 2 камня, 5 камней, 11 камней, 21 камень, 104 камня, 112 камней') fail('Russian forms: ' + forms);
// a campaign of the same good day: the awards take turns
const got = [];
for (let i = 0; i < 12; i++) got.push(Jokes.award({ knocked: 60, stones: 120, soaked: 60, slipped: 9, builds: 14, repairs: 4, partsEarned: 900, hats: 7, livesLost: 0, livesLeft: 7, stumbles: 70, balloonsPopped: 0, longestStand: 70.4, time: 260, usedTeachers: { chemistry: 4, pe: 2 } }));
if (new Set(got.slice(0, 7)).size < 7) fail('the awards repeat within 7 days: ' + got.join(' / '));
for (const pool of ['pause', 'lost']) { let last = ''; for (let i = 0; i < 200; i++) { const s = Jokes.pick(pool); if (s === last) fail(pool + ': the same line twice in a row'); last = s; } }
console.log(bad ? bad + ' problems' : 'jokes: all right');
process.exit(bad ? 1 : 0);
