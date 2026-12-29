'use strict';

// School Defence — the jokes' door (SPEC › Humour): a funny random name for the hero out of NAMES (data/names.js) and a
// line out of a pool of JOKES (data/jokes.js), in the current language, never the same twice in a row. Everything is
// safe while a list is missing: the answer is then '' and the screens hide the place. Used by ui/.

const Jokes = (() => {
  const last = {};
  function one(list, key) {
    if (!list || !list.length) return '';
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && list[i] === last[key]) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    last[key] = list[i];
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
      if (Array.from(s).length <= NAME_MAX && s !== last.name) { last.name = s; return s; }
    }
    return t.whole[0] || 'Alex';
  }
  // pool: 'bubbles' (id: a zombie), 'teachers' (id), 'notes' (id: one remark each), 'lost', 'pause'
  function pick(pool, id) {
    const p = table()[pool];
    if (!p) return '';
    if (Array.isArray(p)) return one(p, pool);
    if (typeof p[id] === 'string') return p[id];
    return one((p[id] || []).concat(p.any || []), pool + '.' + id);
  }
  // an award that is true today: facts = { <award id>: its figure }, an award without a figure is not given
  function award(facts) {
    const a = one((table().awards || []).filter((x) => facts[x.id] > 0), 'awards');
    return a ? tr(a.text, { n: facts[a.id] }) : '';
  }
  return { name, pick, award };
})();
