'use strict';

// Dev Life — sim/skills.js: skills: XP and levels, own learning of the skills in focus (spec/career.md › Learning) by
// the method × Focus × Spark × Fundamentals × the PC's fit, side projects, rust (never below half the best level). Used by sim/clock.js (hour,
// day), sim/events.js (fx xp), sim/university.js and sim/career.js (addXp for the subjects and the job's stack), the
// 📚 tab and the routine's preview. Owner: session 1 · track A (core sim). Contract: spec/contracts.md › The state ›
// skills.
//
//   Skills.addXp(id, xp) → xp     levels up (emits skillUp, a feed line), keeps best and used; a skill not open yet
//                                 (ai before 2022-11-30) takes nothing
//   Skills.hour(act, frac)        the clock, per activity: 📚 learning (the share not given to the university),
//                                 🛠️ side projects; and, while sim/university.js has no hour(), the classes' and the
//                                 university share's XP to the year's subjects' skills (UNI_XP_FALLBACK)
//   Skills.learnHour(frac)        `frac` of an hour of own learning on the skill learned now (target)
//   Skills.ownShare() → 0..1      the share of the 📚 hours that is the player's own (a student gives the rest to the university)
//   Skills.day() = Skills.rustDay()   the daily rust of unused skills
//   Skills.ensure()               S.learn.focus; an old save's learning plan (S.learn.queue) and its skill learned now
//                                 (S.routine.choices.learn) become the focus and are dropped (Clock.ensure)
//   Skills.focus() → [ids]        the skills in focus (picked in 📚 or the 🗓️ day plan), in the order picked
//   Skills.toggle(id) → bool      a skill into the focus or out of it (an open one) · Skills.setFocus([ids])
//   Skills.learnable(id)          open now and below the top level · Skills.fits(id) the computer learns it at full speed
//   Skills.pool() → { ids, all }  the skills the 📚 hours go to: the focus's learnable ones, or with none of them
//                                 (all: true) every learnable skill the computer learns at full speed (every learnable
//                                 one when the computer slows them all)
//   Skills.target() → { skill, method, why }   the skill the next learning hour goes to: a bootcamp's skill, else the
//                                 pool's lowest — the lowest level, then the least of that level's XP done, then the
//                                 list's order (SKILL_IDS); why 'bootcamp' | 'one' (the only one in focus) | 'lowest'
//                                 (the lowest of the focus) | 'all' (nothing picked: the lowest of all) | 'top' (nothing
//                                 left to learn)
//   Skills.share(hours) → { id: hours }   how `hours` of own learning split over the pool by that rule (pure)
//   Skills.rate(skill, method) → XP an hour now
//   Skills.need(lvl) → XP from lvl to lvl + 1 · Skills.level(id) · Skills.levelName(lvl) → a SKILL_LEVEL_NAMES key
//   Skills.previewWeek(plans) → { skill: XP a week }   (pure)
//
// The PC's fit for learning (spec/career.md › Learning) comes from Computer.learnFit(skill) (S3·B) when it exists;
// learning methods' costs are the 📚 tab's (S3·A): here only their speed (LEARN_METHOD_X).

const Skills = (() => {
  const OPEN = {}, RUSTS = {};
  for (const s of SKILLS) { OPEN[s.id] = Cal.parse(s.opens || '2010'); RUSTS[s.id] = !!s.rusts; }
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const studying = () => S.uni.status === 'studying';
  const enrolled = () => ['studying', 'evening', 'master'].indexOf(S.uni.status) >= 0;   // the evening study and a part-time master's split the hours too
  let pop = null;

  function need(lvl) { return Math.round(SKILL_XP_BASE * Math.pow(lvl + 1, SKILL_XP_EXP)); }
  function level(id) { return S.skills[id] ? S.skills[id].lvl : 0; }
  function levelName(lvl) { return SKILL_LEVEL_NAMES[Math.max(0, Math.min(SKILL_MAX, lvl | 0))]; }
  function isOpen(id) { return OPEN[id] !== undefined && S.hour >= OPEN[id]; }

  function addXp(id, xp) {
    const s = S.skills[id];
    if (!s || !(xp > 0) || !isOpen(id)) return 0;
    s.used = S.hour;
    if (s.lvl >= SKILL_MAX) return 0;
    s.xp += xp;
    pop = { id, sign: 1 };
    while (s.lvl < SKILL_MAX && s.xp >= need(s.lvl)) {
      s.xp -= need(s.lvl);
      const from = s.lvl;
      s.lvl++;
      if (s.lvl > s.best) s.best = s.lvl;
      Bus.emit('skillUp', { skill: id, level: s.lvl });
      Events.feed('skill', '{skill} {from} → {to}', { skill: id, from, to: s.lvl });
    }
    if (s.lvl >= SKILL_MAX) s.xp = 0;
    return xp;
  }

  // ── the skills in focus ──

  // an old save: the learning plan's skills (else the one skill learned then) become the focus; both are dropped
  function ensure() {
    const L = S.learn, c = S.routine.choices;
    if (!Array.isArray(L.focus)) L.focus = [];
    if ('queue' in L || 'learn' in c) {
      if (!L.focus.length) {
        for (const t of Array.isArray(L.queue) ? L.queue : []) if (t && SKILL_IDS.indexOf(t.skill) >= 0 && L.focus.indexOf(t.skill) < 0) L.focus.push(t.skill);
        if (!L.focus.length && SKILL_IDS.indexOf(c.learn) >= 0) L.focus.push(c.learn);
      }
      delete L.queue;
      delete c.learn;
    }
    L.focus = L.focus.filter((id, i) => SKILL_IDS.indexOf(id) >= 0 && L.focus.indexOf(id) === i);
  }
  function focus() { return Array.isArray(S.learn.focus) ? S.learn.focus.filter((id) => SKILL_IDS.indexOf(id) >= 0) : []; }
  function setFocus(ids) {
    S.learn.focus = (ids || []).filter((id, i, a) => SKILL_IDS.indexOf(id) >= 0 && a.indexOf(id) === i);
    if (has(Clock, 'now')) Clock.now();                 // the "now" line and the scene follow at once
  }
  function toggle(id) {
    if (SKILL_IDS.indexOf(id) < 0 || !isOpen(id)) return false;
    const f = focus(), i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    setFocus(f);
    return true;
  }

  function learnable(id) { const s = S.skills[id]; return !!s && isOpen(id) && s.lvl < SKILL_MAX; }
  function fits(id) { return !has(Computer, 'learnFit') || Computer.learnFit(id) >= 1; }
  // BALANCE (session 8 · group 7): with nothing in focus a skill grows only up to SKILL_ALL_MAX — the hours spread in
  // turns over every skill kept all fifteen growing together, so a life that never picked one ended near the top in
  // all of them; going further (expert, guru) needs the skill in focus (the job's own XP is not capped)
  function spread(id) { return learnable(id) && level(id) < SKILL_ALL_MAX; }
  function pool() {
    const f = focus().filter(learnable);
    if (f.length) return { ids: f, all: false };
    let a = SKILL_IDS.filter((id) => spread(id) && fits(id));
    if (!a.length) a = SKILL_IDS.filter(spread);
    return { ids: a, all: true };
  }
  // the lowest of a list by the rule: the level, then the share of that level's XP done, then SKILL_IDS's order
  function lowest(ids, get) {
    let best = null, bk = null;
    for (const id of ids) {
      const s = get(id);
      const k = [s.lvl, s.xp / Math.max(1, need(s.lvl)), SKILL_IDS.indexOf(id)];
      if (!bk || k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] - 1e-9 || (Math.abs(k[1] - bk[1]) <= 1e-9 && k[2] < bk[2])))) { best = id; bk = k; }
    }
    return best;
  }

  function target() {
    const method = S.routine.choices.method || 'free';
    const b = S.learn.bootcamp;
    if (b && learnable(b.skill)) return { skill: b.skill, method, why: 'bootcamp' };
    const p = pool();
    // nothing left below the spread's level while some skills could still grow in focus: 'cap' (the hours learn nothing)
    if (!p.ids.length) return { skill: focus()[0] || 'fund', method, why: p.all && SKILL_IDS.some(learnable) ? 'cap' : 'top' };
    const skill = lowest(p.ids, (id) => S.skills[id]);
    return { skill, method, why: p.all ? 'all' : p.ids.length === 1 ? 'one' : 'lowest' };
  }

  // how `hours` of own learning split over the pool by the rule (each half hour to the lowest), the levels growing on
  // a copy; a bootcamp's hours all go to its skill
  function share(hours) {
    const out = {};
    if (!(hours > 0)) return out;
    const t = target();
    if (t.why === 'cap') return out;
    if (t.why === 'bootcamp' || t.why === 'top') { out[t.skill] = hours; return out; }
    const ids = pool().ids, copy = {};
    for (const id of ids) copy[id] = { lvl: S.skills[id].lvl, xp: S.skills[id].xp, r: rate(id, t.method) };
    for (let left = hours; left > 1e-9; left -= LEARN_SHARE_STEP_H) {
      const h = Math.min(LEARN_SHARE_STEP_H, left);
      const id = lowest(ids.filter((k) => copy[k].lvl < SKILL_MAX), (k) => copy[k]);
      if (!id) break;
      const c = copy[id];
      out[id] = (out[id] || 0) + h;
      c.xp += h * c.r;
      while (c.lvl < SKILL_MAX && c.xp >= need(c.lvl)) { c.xp -= need(c.lvl); c.lvl++; }
    }
    return out;
  }

  function rate(skill, method) {
    let m = LEARN_METHOD_X[method] || 1;
    if (method === 'free' && level('english') >= LEARN_FREE_ENGLISH[0]) m *= LEARN_FREE_ENGLISH[1];
    if (method === 'books' && skill === 'fund') m = LEARN_BOOKS_FUND;
    const spark = LEARN_SPARK[0] + LEARN_SPARK[1] * S.meters.spark / 100;
    const fit = has(Computer, 'learnFit') ? Computer.learnFit(skill) : 1;
    return LEARN_XP_H * m * S.calc.focus * spark * (1 + level('fund') / LEARN_FUND_DIV) * fit;
  }

  // the share of 📚 hours that are the player's own (the rest goes to the university's subjects)
  function ownShare() { return enrolled() ? 1 - Math.max(0, Math.min(1, S.routine.choices.uniShare)) : 1; }

  function learnHour(frac) {
    const own = ownShare();
    if (own <= 0) return;
    const t = target();
    if (t.why === 'cap') return;
    addXp(t.skill, frac * own * rate(t.skill, t.method));
  }

  // until sim/university.js runs the subjects: XP to the year's subjects' skills, shared evenly
  function uniXp(xp) {
    const subs = S.uni.subjects;
    if (!subs.length || !(xp > 0)) return;
    for (const sub of subs) {
      const d = UNI.subjects[sub.id];
      if (!d) continue;
      for (const k of Object.keys(d.skills)) addXp(k, xp * d.skills[k] / subs.length);
    }
  }

  function hour(act, frac) {
    const uniFallback = studying() && !has(University, 'hour');
    if (act === 'study') {
      learnHour(frac);
      if (uniFallback) uniXp(frac * (1 - ownShare()) * UNI_XP_FALLBACK.study * S.calc.focus);
    } else if (act === 'side') {
      const skill = SIDE_SKILL[S.routine.choices.side] || 'backend';
      addXp(skill, frac * SIDE_XP_SHARE * rate(skill, 'free'));
    } else if (act === 'classes' && uniFallback) {
      uniXp(frac * UNI_XP_FALLBACK.classes);
    }
  }

  function day() {
    for (const id of SKILL_IDS) {
      const s = S.skills[id];
      if (!RUSTS[id] || !s || s.lvl === 0 || s.used === null || S.hour - s.used < RUST_AFTER_DAYS * 24) continue;
      const floor = Math.floor(s.best / 2);
      s.xp -= need(s.lvl) * RUST_XP_DAY;
      if (s.xp < 0) {
        if (s.lvl > floor) {
          s.lvl--;
          s.xp += need(s.lvl);
          Bus.emit('skillRust', { skill: id, level: s.lvl });
          Events.feed('skill', '{skill} is getting rusty: level {to}', { skill: id, to: s.lvl });
        } else s.xp = 0;
      }
    }
  }

  function hourStart() { pop = null; }
  function hourPop() { return pop; }

  // XP a week by a pair of plans at today's Focus and Spark (own learning, side projects, the university fallback)
  function previewWeek(plans) {
    const p = plans || S.routine.plans;
    const out = {};
    const put = (k, v) => { if (v > 0 && isOpen(k)) out[k] = (out[k] || 0) + v; };
    const study = p.weekday.study * 5 + p.weekend.study * 2;
    const side = p.weekday.side * 5 + p.weekend.side * 2;
    const t = target(), hrs = share(study * ownShare());
    for (const k of Object.keys(hrs)) put(k, hrs[k] * rate(k, t.method));
    const sk = SIDE_SKILL[S.routine.choices.side] || 'backend';
    put(sk, side * SIDE_XP_SHARE * rate(sk, 'free'));
    if (studying() && !has(University, 'hour') && S.uni.subjects.length) {
      const xp = study * (1 - ownShare()) * UNI_XP_FALLBACK.study * S.calc.focus + (p.weekday.classes * 5 + p.weekend.classes * 2) * UNI_XP_FALLBACK.classes;
      for (const sub of S.uni.subjects) {
        const d = UNI.subjects[sub.id];
        if (d) for (const k of Object.keys(d.skills)) put(k, xp * d.skills[k] / S.uni.subjects.length);
      }
    }
    for (const k of Object.keys(out)) out[k] = Math.round(out[k]);
    return out;
  }

  return { need, level, levelName, isOpen, addXp, ensure, focus, setFocus, toggle, learnable, fits, pool, target, share, rate, learnHour, ownShare, hour,
    day, rustDay: day, hourStart, hourPop, previewWeek };
})();
