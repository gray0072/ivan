'use strict';

// Dev Life — ui/why.js: the "Why?" sheets (spec/words.md › Why? everywhere): a tap on a number shows what it is made
// of, the biggest causes first, in plain words with their sizes, and a quick fix where one exists. A paper sheet in
// #pop: centred on a desktop, a bottom sheet on a phone held upright. The sim gives the numbers as English keys and
// params; the sheet translates them (params named skill, meter, subject, act, home, card, part hold ids). Owner:
// session 2 · track D (UI kit). Contract: spec/contracts.md › UI › Why?.
//
//   Why.register(kind, (arg) => sheet)    sheet = { title, params, icon, desc, big, warn: { text, params } (a meter's
//                                          step when a warning is ignored, sim/neglect.js › status), rows: [{ text,
//                                          params, value, unit, invert }], note, fix: { label, run } } — unit 'week' |
//                                          'month' | 'money' | 'h'
//   Why.open(kind, arg) · Why.close() · Why.isOpen()
//   Why.params(p) → p with ids turned into names and numbers grouped (the Life feed uses it too)
// Kinds registered here: meter (arg a meter id), burnout, money (this month), chance (arg { p, title, params } or p),
// skill (arg a skill id). The later tracks register part, offer …

const Why = {
  kinds: {},
  register(kind, fn) { this.kinds[kind] = fn; },

  open(kind, arg) {
    const fn = this.kinds[kind];
    if (!fn) { console.warn('Why: no sheet for', kind); return; }
    let sheet;
    try { sheet = fn(arg); } catch (e) { console.error('Why: the sheet failed', kind, e); return; }
    if (!sheet) return;
    this.close();
    if (typeof Glossary !== 'undefined') Glossary.closeBubble();
    const wrap = document.createElement('div');
    wrap.className = 'popWrap whyWrap';
    wrap.innerHTML = '<div class="popShade"></div><div class="whySheet paper" role="dialog">' + this.html(sheet) + '</div>';
    wrap.querySelector('.popShade').addEventListener('click', () => this.close());
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-close')) this.close();
      else if (b.hasAttribute('data-fix')) { this.close(); sheet.fix.run(); }
    });
    document.getElementById('pop').appendChild(wrap);
    this.el = wrap;
  },
  close() { if (this.el) { this.el.remove(); this.el = null; } },
  isOpen() { return !!this.el; },

  html(s) {
    const esc = Glossary.esc;
    const rows = (s.rows || []).map((r) => {
      let v = r.value, cls = '';
      if (typeof v === 'number') {
        cls = v === 0 ? '' : ((v > 0) !== !!r.invert ? 'up' : 'down');
        v = this.fmtValue(v, r.unit);
      }
      return '<li><span class="wt">' + trh(r.text, this.params(r.params)) + '</span>' +
        (v === undefined || v === null || v === '' ? '' : '<b class="wv ' + cls + '">' + esc(v) + '</b>') + '</li>';
    }).join('');
    return '<div class="popHead"><h2>' + (s.icon ? s.icon + ' ' : '') + trh(s.title, this.params(s.params)) + '</h2>' +
      '<button type="button" class="x" data-close aria-label="' + esc(tr('Close')) + '">×</button></div>' +
      (s.desc ? '<p class="whyDesc">' + trh(s.desc, this.params(s.descParams)) + '</p>' : '') +
      (s.big ? '<div class="whyBig">' + s.big + '</div>' : '') +
      (s.warn ? '<p class="whyWarn">' + trh(s.warn.text, this.params(s.warn.params)) + '</p>' : '') +
      (rows ? '<ul class="whyRows">' + rows + '</ul>' : '') +
      (s.note ? '<p class="whyNote">' + trh(s.note, this.params(s.noteParams)) + '</p>' : '') +
      '<div class="whyBtns">' +
      (s.fix ? '<button type="button" class="ghost" data-fix>' + trh(s.fix.label, this.params(s.fix.params)) + '</button>' : '') +
      '<button type="button" class="primary" data-close>' + trh('OK') + '</button></div>';
  },
  fmtValue(v, unit) {
    if (unit === 'week') return tr('{n} a week', { n: fmtDelta(v, Math.abs(v) < 10 && v % 1 ? 1 : 0) });
    if (unit === 'month') return tr('{n} a month', { n: fmtDelta(Math.round(v)) });
    if (unit === 'money') return fmtDelta(Math.round(v));
    if (unit === 'h') return tr('{n} h', { n: fmtNum(v, v % 1 ? 1 : 0) });
    return fmtNum(v, v % 1 ? 1 : 0);
  },

  // the sim's params → what the player reads: ids by their param's name become names, numbers get their spaces
  params(p) {
    if (!p) return p;
    const out = {};
    const find = (list, id) => (typeof list !== 'undefined' && Array.isArray(list) ? list.find((x) => x.id === id) : null);
    for (const k of Object.keys(p)) {
      const v = p[k];
      let r = v;
      if (typeof v === 'number') r = fmtNum(v, v % 1 ? 1 : 0);
      else if (typeof v === 'string') {
        if (k === 'skill') { const x = find(SKILLS, v); r = x ? tr(x.name) : v; }
        else if (k === 'meter') { const x = find(METERS, v); r = x ? tr(x.name) : v; }
        else if (k === 'act' || k === 'less' || k === 'more') { const x = find(ACTIVITIES, v); r = x ? tr(x.name) : v; }        else if (k === 'subject') { const x = UNI.subjects[v]; r = x ? tr(x.name) : v; }
        else if (k === 'home') { const x = find(HOMES, v); r = x ? tr(x.name) : v; }
        else if (k === 'card') { const x = find(EVENT_CARDS, v); r = x ? Glossary.plain(tr(x.title)) : v; }
        else if (k === 'part') {
          const x = typeof PARTS !== 'undefined' && find(PARTS, v), d = !x && typeof DESK_ITEMS !== 'undefined' && find(DESK_ITEMS, v);
          r = x ? x.name : d ? tr(d.name) : v;
        }
        else if (k === 'dream') { const x = find(DREAMS, v); r = x ? tr(x.name) : v; }
        else if (k === 'goal') { const x = find(CHAPTER_GOALS, v); r = x ? tr(x.name) : v; }
        else if (k === 'achieve') { const x = find(ACHIEVEMENTS, v); r = x ? tr(x.name) : v; }
        // a grown child's way (data/kids.js): where they go, what they study, how the first year goes (an English key)
        else if (k === 'uni') { const x = find(KID_PATHS, v); r = x ? tr(x.name) : v; }
        else if (k === 'field') r = typeof KID_FIELDS !== 'undefined' && KID_FIELDS[v] ? tr(KID_FIELDS[v]) : v;
        else if (k === 'first') r = tr(v);
        // when a warning is ignored (sim/neglect.js › status): what comes next, the consequence running, its way back
        else if (k === 'next' || k === 'now' || k === 'way') r = tr(v);
        else if (k === 'title') {
          const x = typeof TITLES !== 'undefined' && (Array.isArray(TITLES) ? find(TITLES, v) : TITLES[v]);
          r = x && x.name ? tr(x.name) : v;
        }
      }
      out[k] = r;
    }
    return out;
  },

  // ---------- shared words ----------

  // a chance as a word (spec/words.md: likely ≥ 70 %, maybe 35–69 %, a long shot < 35 %)
  chanceWord(p) { return p >= CHANCE_LIKELY ? tr('likely') : p >= CHANCE_MAYBE ? tr('maybe') : tr('a long shot'); },
  chanceClass(p) { return p >= CHANCE_LIKELY ? 'likely' : p >= CHANCE_MAYBE ? 'maybe' : 'longshot'; },
  // the exact number only in a tooltip, on Medium and Hard, not in Simple mode
  showExact() {
    const simple = typeof PauseMenu !== 'undefined' && PauseMenu.setting ? PauseMenu.setting('simple') : false;
    return !simple && !!S && S.difficulty !== 'easy';
  },
  // a meter's value now (kids: the lowest bond)
  meterValue(id) {
    if (!S) return null;
    if (id === 'kids') { const k = S.people.kids; return k.length ? Math.min.apply(null, k.map((c) => c.bond)) : null; }
    return S.meters[id];
  },
  weight(kg) {
    const imperial = typeof PauseMenu !== 'undefined' && PauseMenu.setting && PauseMenu.setting('units') === 'imperial';
    return imperial ? tr('{n} lb', { n: fmtNum(kg * 2.20462, 0) }) : tr('{n} kg', { n: fmtNum(kg, 1) });
  }
};

// ---------- the sheets of this track ----------

// a meter: its causes from the sim (Meters.causes), biggest first, a week's size each
Why.register('meter', (id) => {
  const m = METERS.find((x) => x.id === id);
  if (!m || !S) return null;
  const v = Why.meterValue(id);
  const causes = typeof Meters.causes === 'function' ? (Meters.causes(id) || []) : [];
  const rows = causes.map((c) => ({ text: c.text, params: c.params, value: c.perWeek, unit: 'week' }));
  const weekly = S.calc && S.calc.weekly ? S.calc.weekly[id] : undefined;
  const fix = causes.find((c) => c.fix && typeof c.fix.run === 'function');
  let big = '<b>' + fmtNum(Math.round(v)) + '</b> <span class="of">' + trh('of 100') + '</span>';
  if (typeof weekly === 'number') big += ' <span class="wk ' + (weekly >= 0 ? 'up' : 'down') + '">' + Cards.weekArrow(weekly) + ' ' +
    Glossary.esc(Why.fmtValue(weekly, 'week')) + '</span>';
  if (id === 'fitness') big += '<div class="whySub">' + trh('Weight: {w}', { w: Why.weight(S.hero.weightKg) }) + '</div>';
  // when a warning is ignored: the meter's area and its step (⚠️ 2 of 3 warnings ignored — next: …)
  const area = typeof Neglect !== 'undefined' ? Neglect.areaOf(id) : null;
  const warn = area ? Neglect.status(area) : null;
  return { icon: m.icon, title: m.name, desc: m.desc, big, rows, warn,
    note: rows.length ? null : 'Nothing moves it much this week.', fix: fix ? fix.fix : null };
});

// the burnout risk (the 🔥 in the meters' column)
Why.register('burnout', () => {
  if (!S) return null;
  return { icon: '🔥', title: 'Burnout risk', desc: 'It grows while Calm, Rest and Mood all stay low. Sleep, rest and time off bring it down.',
    big: '<b>' + fmtNum(Math.round(S.body.burnout)) + '</b> <span class="of">' + trh('of 100') + '</span>',
    fix: typeof Tabs !== 'undefined' ? { label: 'Open the day plan', run: () => Tabs.open('day') } : null };
});

// this month's money: what came in, what went out (Money.monthLines when the sim has it)
Why.register('money', () => {
  if (!S) return null;
  let rows;
  if (typeof Money.monthLines === 'function') {
    // Money.monthLines() → [{ line, dir: 'in' | 'out', kr }], kr always positive: what went out is shown as a minus
    rows = (Money.monthLines() || []).map((r) => r.text ? r : { text: MoneyTab.lineKey(r.line), value: r.dir === 'out' ? -r.kr : r.kr, unit: 'money' });
  } else {
    const mo = S.money.month;
    rows = MoneyTab.sorted(mo.in).map(([k, v]) => ({ text: MoneyTab.lineKey(k), value: v, unit: 'money' }))
      .concat(MoneyTab.sorted(mo.out).map(([k, v]) => ({ text: MoneyTab.lineKey(k), value: -v, unit: 'money' })));
  }
  const net = MoneyTab.net();
  const rent = (S.money.fixed.find((f) => f.kind === 'rent') || {}).amount;
  // a big sum is compared with something known (spec/words.md › Why? everywhere)
  const big = rent && Math.abs(net) >= rent;
  const note = net >= 0
    ? (big ? 'Earned more than spent this month: {n}, about {m} months of rent.' : 'Earned more than spent this month: {n}.')
    : (big ? 'Spent more than earned this month: {n}, about {m} months of rent.' : 'Spent more than earned this month: {n}.');
  const noteParams = { n: fmtDelta(net), m: big ? fmtNum(Math.abs(net) / rent, 1) : '' };
  return { icon: '💰', title: "{month}: the month's money", params: { month: fmtMonth(S.hour) }, rows, note, noteParams,
    fix: typeof Tabs !== 'undefined' ? { label: 'Open the money tab', run: () => Tabs.open('money') } : null };
});

// a chance: the word, a bar, the exact number only where the difficulty shows it
Why.register('chance', (arg) => {
  const a = typeof arg === 'number' ? { p: arg } : (arg || {});
  const p = Math.max(0, Math.min(1, a.p || 0));
  const big = '<div class="chanceBar ' + Why.chanceClass(p) + '"><i style="width:' + Math.round(p * 100) + '%"></i></div>' +
    '<b class="chanceWord">' + Glossary.esc(Why.chanceWord(p)) + '</b>' +
    (Why.showExact() ? ' <span class="of">' + Glossary.esc(Math.round(p * 100) + ' %') + '</span>' : '');
  return { icon: '🎲', title: a.title || 'The chance', params: a.params, big,
    desc: 'Chances are told in words: likely (70 % or more), maybe (35 to 69 %), a long shot (below 35 %).', rows: a.rows };
});

// a skill: its level's plain name and how far to the next
Why.register('skill', (id) => {
  const sk = SKILLS.find((x) => x.id === id);
  if (!sk || !S) return null;
  const s = S.skills[id] || { lvl: 0, xp: 0, best: 0 };
  const rows = [{ text: 'Level {n}: {name}', params: { n: s.lvl, name: tr(SKILL_LEVEL_NAMES[s.lvl] || '') } }];
  if (s.best > s.lvl) rows.push({ text: 'Your best was level {n}: it comes back quicker.', params: { n: s.best } });
  // the skills in focus (sim/skills.js › target): the 📚 hours go to the lowest of them, then to each in turn
  if (typeof Skills !== 'undefined' && Skills.focus) {
    const t = Skills.target();
    if (t.skill === id && t.why !== 'top' && t.why !== 'cap') rows.push({ text: 'Learned now: the 📚 hours go to the lowest of the skills you learn, then to each in turn.', params: {} });
    else if (Skills.focus().indexOf(id) >= 0) rows.push({ text: 'In focus: it gets the 📚 hours in turn with your other picked skills.', params: {} });
  }
  // Fundamentals: sim/offers.js asks its questions at every interview (pickQuestions) and shows the likely answer by
  // its level (hint); sim/skills.js speeds every learning hour by it (rate)
  if (id === 'fund') {
    rows.push({ text: 'Job interviews ask about Fundamentals (on Medium and Hard). The higher your level, the more often you see the likely answer.', params: {} });
    rows.push({ text: 'It also makes learning every other skill faster.', params: {} });
  }
  return { icon: sk.icon, title: sk.name, rows, desc: 'Skills grow with learning, classes and work, and rust a little when unused (never below half your best).' };
});
