'use strict';

// Dev Life — sim/kids.js: how each child grows and what it costs (spec/life.md › Kids › How they grow; the 🏠 tab's
// 🧸 Kids view): the choices of data/kids.js by age — who looks after the little ones by day (at home, a public or a
// private kindergarten, a nanny), the school (public or private), a tutor (maths, languages, or coding with the hero,
// free), a club (sport, music) — each a monthly money line with the year's prices; each child's 📖 Learning and
// 🌱 Wellbeing (0..100), moved every day toward a target made of the choices, the bond (family hours) and the child's
// own gift, plus a little chance each month; a nanny's hours given back to the parents (the chores' minimum) and
// fewer colds from a private kindergarten or a nanny; leaving home at KID_LEAVES_AGE: where they go by Learning, how
// the first year goes by Wellbeing, the card *Off to university* and the parents' help (a used small car, money every
// month for the study years, a gift once, or none), the fact for the Memoir and the achievement *Raised a child*.
// Called by sim/people.js (day, month, hour's flags), sim/home.js (choresH, mods), sim/body.js (colds), sim/money.js
// (KID_LINES), the 🧸 Kids view (ui/kids.js), the bot and the cheats' typical life. Owner: session 8 (group 5: the
// 🧸 Kids view). Contract: spec/contracts.md › The state › people (kids).
//
//   Kids.ensure()                    every child's new fields (CONTRACT): grow { learn, well }, pick { care, school,
//                                    tutor, club } (option ids of data/kids.js), talent (± KID_TALENT), left (null |
//                                    { at, path, field, help: null | 'car' | 'monthly' | 'gift' | 'self', until })
//   Kids.home() → [kids]             the children living at home (under KID_LEAVES_AGE)
//   Kids.groups(k) → [{ id, options: [option + { kr: now }], pick }]   the choices open at the child's age now
//   Kids.set(kidId, group, optionId) → bool   a choice changed: the money lines and the day plan's chores follow
//   Kids.target(k) → { learn: { v, parts: [{ t, x }] }, well: { … } }   where the stats head and why (English keys)
//   Kids.preview(k, group, optionId) → { learn, well, kr, choresH }   the change against the pick now (▲▼ before choosing)
//   Kids.cost(k) → kr a month now   this child's choices · Kids.total() → { kr, lines: { id: kr } } every kids' line a month
//                                    at today's prices (clothes and things too; the fixed lines follow on the 1st)
//   Kids.path(learn) → KID_PATHS entry · Kids.field(k) → KID_FIELDS id · Kids.firstYear(well) → its English key
//   Kids.choresH(kind) → hours a day (weekday: a nanny's hours back, negative) · Kids.mods() → { meter: a day }
//   Kids.colds() → the kindergarten's colds factor (Σ of the options' `colds` of the children of that age)
//   Kids.day() · Kids.month() · Kids.flags()   sim/people.js: the growth and the birthdays' cards, the chance and the
//                                    lines, the cards' flags (kidPick 'kidId:group:option', kidHelp 'kidId:help'; sim/events.js
//                                    calls flags() as soon as a card sets one, so a paused game shows the answer at once)

const Kids = (() => {
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const YEAR_H = 24 * 365.25;
  const r2 = (x) => Math.round(x * 100) / 100;
  const clamp = (x) => Math.max(0, Math.min(100, x));
  const ageOf = (k) => Cal.age(k.born, S.hour);
  const inAges = (a, ages) => a >= ages[0] && a < ages[1];
  const today = () => Cal.date(Math.floor(S.hour / 24));
  function opt(group, id) { const g = KID_CHOICES[group]; return g ? g.options.find((o) => o.id === id) || null : null; }
  function valid(group, o, a) { return !!o && inAges(a, o.ages || KID_CHOICES[group].ages); }

  // ── the state ──

  function ensureKid(k) {
    if (!k.grow) k.grow = { learn: KID_GROW_START.learn, well: Math.round((KID_GROW_START.well + (k.bond || KID_BOND_START)) / 2) };   // CONTRACT
    if (!k.pick) k.pick = { care: null, school: null, tutor: null, club: null };                                                      // CONTRACT
    if (typeof k.talent !== 'number') k.talent = (Rng.hash('kid-talent', S.seed, k.id) % (2 * KID_TALENT + 1)) - KID_TALENT;        // CONTRACT
    if (k.left === undefined) {                                                                                                     // CONTRACT
      k.left = null;
      // an old save's child already grown: gone to where Learning would take them, no card
      if (ageOf(k) >= KID_LEAVES_AGE) k.left = { at: Cal.hourOf(k.born.y + KID_LEAVES_AGE, k.born.m, k.born.d, 0), path: path(k.grow.learn).id, field: field(k), help: null, until: null };
    }
    fit(k);
  }
  function ensure() { for (const k of S.people.kids) ensureKid(k); }

  // every group open at the child's age has a valid pick (the first valid option when none or out of its ages)
  function fit(k) {
    const a = ageOf(k);
    for (const g of KID_GROUPS) {
      const G = KID_CHOICES[g];
      if (!inAges(a, G.ages)) continue;
      if (!valid(g, opt(g, k.pick[g]), a)) { const o = G.options.find((x) => valid(g, x, a)); k.pick[g] = o ? o.id : null; }
    }
  }

  function home() { return S.people.kids.filter((k) => ageOf(k) < KID_LEAVES_AGE); }
  // the options picked now (the groups open at the child's age)
  function picked(k) {
    if (!k.pick || !k.grow) ensureKid(k);
    const a = ageOf(k), out = [];
    for (const g of KID_GROUPS) if (inAges(a, KID_CHOICES[g].ages)) { const o = opt(g, k.pick[g]); if (valid(g, o, a)) out.push([g, o]); }
    return out;
  }

  function groups(k) {
    ensureKid(k);
    const a = ageOf(k);
    return KID_GROUPS.filter((g) => inAges(a, KID_CHOICES[g].ages)).map((g) => ({
      id: g, pick: k.pick[g],
      options: KID_CHOICES[g].options.filter((o) => valid(g, o, a)).map((o) => Object.assign({}, o, { kr: Money.price(o.kr || 0) }))
    }));
  }

  // ── the growth ──

  function familyWeek() { const p = S.routine.plans; return (p.weekday.family || 0) * 5 + (p.weekend.family || 0) * 2; }
  // the share of an option's points it gives now: coding with the hero needs the family hours
  function share(o) { return o.you && familyWeek() < KID_CODING_FAMILY_H ? 0.5 : 1; }

  function target(k, swap) {
    const L = [], W = [];
    const pk = picked(k).map(([g, o]) => (swap && swap[0] === g ? [g, opt(g, swap[1])] : [g, o]));
    for (const [, o] of pk) {
      const s = share(o);
      if (o.learn) L.push({ t: o.name, x: o.learn * s });
      if (o.well) W.push({ t: o.name, x: o.well * s });
    }
    const b = (k.bond === undefined ? KID_BOND_START : k.bond) - 50;
    if (b) { L.push({ t: 'Your time together', x: b * KID_GROW_BOND.learn }); W.push({ t: 'Your time together', x: b * KID_GROW_BOND.well }); }
    if (k.talent) L.push({ t: k.talent > 0 ? 'A gift for it' : 'It comes harder to them', x: k.talent });
    const sum = (base, list) => clamp(base + list.reduce((s, p) => s + p.x, 0));
    return { learn: { v: sum(KID_GROW_BASE.learn, L), parts: L }, well: { v: sum(KID_GROW_BASE.well, W), parts: W } };
  }

  function costOf(list) { let kr = 0; for (const [, o] of list) kr += Money.price(o.kr || 0); return kr; }
  function cost(k) { return costOf(picked(k)); }

  function preview(k, group, id) {
    const o = opt(group, id), cur = opt(group, k.pick[group]);
    if (!o) return null;
    const now = target(k), then = target(k, [group, id]);
    return { learn: r2(then.learn.v - now.learn.v), well: r2(then.well.v - now.well.v), kr: Money.price(o.kr || 0) - Money.price((cur && cur.kr) || 0),
      choresH: (o.choresH || 0) - ((cur && cur.choresH) || 0) };
  }

  // ── the money ──

  const LINE_OF = { care: (o) => (o.id === 'nanny' ? 'nanny' : 'kindergarten'), school: () => 'school', tutor: () => 'tutor', club: () => 'hobbies' };
  function upsert(line) {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === line.id);
    if (line.amount > 0) { if (i >= 0) f[i] = line; else f.push(line); } else if (i >= 0) f.splice(i, 1);
  }
  // the kids' choices a month now by line, with the help for the ones at university: { sum: { id: kr }, refs }
  function sums() {
    const sum = { kindergarten: 0, nanny: 0, school: 0, tutor: 0, hobbies: 0, 'kid-help': 0 };
    const refs = {};
    for (const k of home()) for (const [g, o] of picked(k)) {
      const kr = Money.price(o.kr || 0);
      if (!kr) continue;
      const id = LINE_OF[g](o);
      sum[id] += kr;
      (refs[id] = refs[id] || []).push(k.id);
    }
    for (const k of S.people.kids) {
      const L = k.left;
      if (L && L.help === 'monthly' && L.until && S.hour < L.until) { sum['kid-help'] += Money.price(KID_STUDY_HELP_KR); (refs['kid-help'] = refs['kid-help'] || []).push(k.id); }
    }
    return { sum, refs };
  }
  // the kids' choices as fixed lines (kind 'kids', billed on the 1st)
  function lines() {
    const { sum, refs } = sums();
    for (const id of Object.keys(sum)) upsert({ id, kind: 'kids', amount: sum[id], ref: refs[id] ? refs[id].join(',') : null });
  }
  // every kids' line a month at today's prices, clothes and things too (the 🧸 view; the fixed lines follow on the 1st)
  function total() {
    const out = { kr: 0, lines: {} };
    const n = home().length;
    if (n) out.lines.kids = Money.price(KID_COSTS * n);
    const { sum } = sums();
    for (const id of Object.keys(sum)) if (sum[id]) out.lines[id] = sum[id];
    for (const id of Object.keys(out.lines)) out.kr += out.lines[id];
    return out;
  }

  function set(kidId, group, id) {
    const k = S.people.kids.find((x) => x.id === kidId);
    if (!k || !KID_CHOICES[group]) return false;
    ensureKid(k);
    const a = ageOf(k), o = opt(group, id);
    if (a >= KID_LEAVES_AGE || !inAges(a, KID_CHOICES[group].ages) || !valid(group, o, a)) return false;
    if (k.pick[group] === id) return true;
    k.pick[group] = id;
    lines();
    if (group === 'care' && has(Routine, 'fix')) Routine.fix();   // a nanny gives the parents hours back
    return true;
  }

  // ── the parents' side ──

  function choresH(kind) {
    if (kind !== 'weekday') return 0;
    let h = 0;
    for (const k of home()) for (const [, o] of picked(k)) if (o.choresH) h += o.choresH;
    return h;
  }
  function mods() {
    const out = {};
    for (const k of home()) for (const [, o] of picked(k)) for (const m of Object.keys(o.day || {})) out[m] = (out[m] || 0) + o.day[m];
    return out;
  }
  function colds() {
    let n = 0;
    for (const k of home()) {
      if (!inAges(ageOf(k), KINDERGARTEN_AGES)) continue;
      const o = opt('care', k.pick ? k.pick.care : null);
      n += o && typeof o.colds === 'number' ? o.colds : 1;
    }
    return n;
  }

  // ── leaving home ──

  function path(learn) { return KID_PATHS.find((p) => learn >= p.min) || KID_PATHS[KID_PATHS.length - 1]; }
  function field(k) {
    const p = k.pick || {};
    if (KID_FIELD_BY[p.tutor]) return KID_FIELD_BY[p.tutor];
    if (KID_FIELD_BY[p.club]) return KID_FIELD_BY[p.club];
    return KID_FIELD_OTHER[Rng.hash('kid-field', S.seed, k.id) % KID_FIELD_OTHER.length];
  }
  function firstYear(well) { return (KID_FIRST_YEAR.find((x) => well >= x.min) || KID_FIRST_YEAR[KID_FIRST_YEAR.length - 1]).text; }

  function leave(k) {
    const p = path(k.grow.learn), f = field(k);
    k.left = { at: S.hour, path: p.id, field: f, help: null, until: null };
    Events.feed('family', '{kid} left home: {uni}, {field}', { kid: k.name, uni: p.id, field: f });
    if (has(YearLog, 'fact')) YearLog.fact('kidLeft', { name: k.name, uni: p.id, field: f });
    if (has(Goals, 'achieve')) Goals.achieve('raised-child');
    offer('kid-uni', { kid: k.name, kidId: k.id, uni: p.id, field: f, first: firstYear(k.grow.well), help: Money.price(KID_STUDY_HELP_KR), years: KID_STUDY_YEARS });
    lines();
  }

  function offer(id, params) { if (has(Events, 'card') && Events.card(id) && !Events.pending(id)) Events.offer(id, params, 'fx'); }

  // ── the clock (through sim/people.js) ──

  function day() {
    const d = today();
    for (const k of S.people.kids) {
      ensureKid(k);
      const a = ageOf(k);
      if (a >= KID_LEAVES_AGE) {
        if (!k.left && k.born.m === d.m && k.born.d === d.d) leave(k);
        continue;
      }
      const t = target(k);
      k.grow.learn = r2(k.grow.learn + (t.learn.v - k.grow.learn) * KID_GROW_RATE);
      k.grow.well = r2(k.grow.well + (t.well.v - k.grow.well) * KID_GROW_RATE);
      if (k.pick.tutor === 'coding' && inAges(a, KID_CHOICES.tutor.ages)) k.bond = Math.min(100, r2(k.bond + KID_CODING_BOND * share(opt('tutor', 'coding'))));
      // the birthdays that bring a choice: one year old (who looks after them by day), school age (which school)
      if (k.born.m === d.m && k.born.d === d.d && a > 0) {
        const p = { kid: k.name, kidId: k.id };
        if (a === KINDERGARTEN_AGES[0] && k.pick.care === 'public') offer('kid-care', Object.assign(p, { pub: Money.price(opt('care', 'public').kr), priv: Money.price(opt('care', 'private').kr), nanny: Money.price(opt('care', 'nanny').kr) }));
        if (a === KINDERGARTEN_AGES[1]) offer('kid-school', Object.assign(p, { priv: Money.price(opt('school', 'private').kr) }));
      }
    }
    // the first child grown up (an old save's too): the achievement
    if (has(Goals, 'achieve') && S.goals && S.goals.achievements.indexOf('raised-child') < 0 && S.people.kids.some((k) => k.left)) Goals.achieve('raised-child');
  }

  // a little chance each month (a stable roll from the life's seed, the child and the month: the life's stream is untouched)
  function month() {
    const ym = Cal.ym(S.hour);
    for (const k of home()) {
      ensureKid(k);
      const n = (what) => ((Rng.hash('kid-grow', S.seed, k.id, ym, what) % (2 * KID_GROW_NOISE * 10 + 1)) / 10) - KID_GROW_NOISE;
      k.grow.learn = r2(clamp(k.grow.learn + n('learn')));
      k.grow.well = r2(clamp(k.grow.well + n('well')));
    }
    lines();
  }

  // the cards' answers: kidPick 'kidId:group:option' (kid-care, kid-school), kidHelp 'kidId:help' (kid-uni)
  function flags() {
    const F = S.flags;
    if (F.kidPick) {
      const [id, g, o] = String(F.kidPick).split(':');
      delete F.kidPick;
      set(id, g, o);
    }
    if (F.kidHelp) {
      const [id, how] = String(F.kidHelp).split(':');
      delete F.kidHelp;
      const k = S.people.kids.find((x) => x.id === id);
      if (k && k.left) {
        k.left.help = how;
        k.left.until = how === 'monthly' ? Math.round(S.hour + KID_STUDY_YEARS * YEAR_H) : null;
        lines();
      }
    }
  }

  return { ensure, home, groups, set, target, preview, cost, total, path, field, firstYear, choresH, mods, colds, day, month, flags, lines };
})();
