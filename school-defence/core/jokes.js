'use strict';

// School Defence — the jokes' door (SPEC › Humour): a funny random name for the hero out of NAMES (data/names.js), a line
// out of a pool of JOKES and the award of a won day (data/jokes.js), in the current language. A line comes back only
// after half of its pool was told; for the lines of the screens that is remembered between visits. Everything is safe
// while a list is missing: the answer is then '' and the screens hide the place. Used by ui/.
//
//   Jokes.name()                a name of at most NAME_MAX letters
//   Jokes.pick(pool, id?)       'bubbles' (id: a zombie), 'teachers' (id), 'notes' (id), 'lost', 'pause', 'loading'
//   Jokes.award(stats)          the award that is true for the figures of the day (S.stats and what S still knows)

const Jokes = (() => {
  const KEY = 'schoolDefence.jokes', KEPT = ['bubbles', 'lost', 'pause', 'loading', 'awards'];
  const OWN = 0.6;                   // how often a zombie says a line of its own kind and not one of `any`
  const AWAY = 0.5, AWAY_BUBBLES = 0.8;      // the share of a list that is told before a line may come again; a zombie speaks often
  const AWARDS_AWAY = 6;             // the last awards that are not given again while another one is true
  const recent = {};
  let lastName = '';
  // what was told lately: { 'en.pause': [indexes] }; kept in the browser, from day to day
  try { Object.assign(recent, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* no storage */ }
  const told = (key) => (Array.isArray(recent[key]) ? recent[key] : (recent[key] = []));
  function remember(key, what, keep) {
    const l = told(key);
    l.push(what);
    while (l.length > keep) l.shift();
    if (!KEPT.includes(key.split('.')[1])) return;
    const save = {};
    for (const k of Object.keys(recent)) if (KEPT.includes(k.split('.')[1])) save[k] = recent[k];
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* no storage */ }
  }
  function one(list, key) {
    if (!list || !list.length) return '';
    const k = I18N.lang + '.' + key, was = told(k);
    const free = list.map((s, i) => i).filter((i) => !was.includes(i));
    const i = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * list.length);
    remember(k, i, Math.floor(list.length * (key.startsWith('bubbles') ? AWAY_BUBBLES : AWAY)));
    return list[i];
  }
  const table = () => (typeof JOKES !== 'undefined' && (JOKES[I18N.lang] || JOKES.en)) || {};

  // two words of the lists that fit the length together, or a ready name now and then
  function name() {
    const t = typeof NAMES !== 'undefined' && (NAMES[I18N.lang] || NAMES.en);
    if (!t) return 'Alex';
    for (let k = 0; k < 60; k++) {
      const whole = t.whole.length && Math.random() < 0.2;
      const s = whole ? t.whole[Math.floor(Math.random() * t.whole.length)]
        : t.first[Math.floor(Math.random() * t.first.length)] + ' ' + t.last[Math.floor(Math.random() * t.last.length)];
      if (Array.from(s).length <= NAME_MAX && s !== lastName) { lastName = s; return s; }
    }
    return t.whole[0] || 'Alex';
  }
  function pick(pool, id) {
    const p = table()[pool];
    if (!p) return '';
    if (Array.isArray(p)) return one(p, pool);
    if (typeof p[id] === 'string') return p[id];
    const own = p[id] || [], any = p.any || [];
    return own.length && (!any.length || Math.random() < OWN) ? one(own, pool + '.' + id) : one(any, pool + '.any');
  }

  // the figures an award can ask for: the stats given, the rest from the day that still lies behind the results
  function figures(stats) {
    const s = typeof S !== 'undefined' && S ? S : null, f = Object.assign({}, s && s.stats, stats);
    const put = (k, v) => { if (f[k] === undefined && v !== undefined && !Number.isNaN(v)) f[k] = v; };
    if (s) { put('livesLeft', s.lives); put('livesLost', s.livesMax - s.lives); put('time', s.time); }
    if (f.time !== undefined) { put('seconds', Math.round(f.time)); put('minutes', Math.floor(f.time / 60)); }
    if (f.longestStand !== undefined) f.longestStand = Math.round(f.longestStand);
    if (f.usedTeachers) {
      const used = Object.keys(f.usedTeachers).filter((id) => f.usedTeachers[id] > 0);
      for (const id of used) put('use_' + id, f.usedTeachers[id]);
      put('teacherKinds', used.length);
      if (s) put('teachersRested', used.length ? 0 : Object.keys(s.teachers).length);
    }
    return f;
  }
  function isTrue(rule, f) {
    if (!rule) return false;
    if (!rule.of) return true;
    const v = f[rule.of];
    return typeof v === 'number' && (rule.min === undefined || v >= rule.min) && (rule.max === undefined || v <= rule.max);
  }
  // {n} and the form of the word that goes with it: '{n} [камень|камня|камней]'
  const fill = (text, n) => text.replace(/\[([^\]]*\|[^\]]*)\]/g, (all, w) => { const forms = w.split('|'); return forms[I18N.form(n, forms.length)]; }).replace(/\{n\}/g, () => I18N.num(n));
  function award(stats) {
    const list = table().awards;
    if (!list || typeof AWARDS === 'undefined') return '';
    const f = figures(stats || {}), was = told('all.awards');
    const best = list.filter((a) => isTrue(AWARDS[a.id], f)).sort((a, b) => was.includes(a.id) - was.includes(b.id) || AWARDS[b.id].rank - AWARDS[a.id].rank)[0];
    if (!best) return '';
    remember('all.awards', best.id, AWARDS_AWAY);
    return fill(best.text, f[AWARDS[best.id].of] || 0);
  }
  return { name, pick, award };
})();
