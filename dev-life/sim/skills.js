'use strict';

// Dev Life — sim/skills.js: skills: XP and levels, own learning by the plan's skill and method × Focus × Spark ×
// Fundamentals × the PC's fit, side projects, rust (never below half the best level). Used by sim/clock.js (hour,
// day), sim/events.js (fx xp), sim/university.js and sim/career.js (addXp for the subjects and the job's stack), the
// 📚 tab and the routine's preview. Owner: session 1 · track A (core sim). Contract: spec/contracts.md › The state ›
// skills.
//
//   Skills.addXp(id, xp) → xp     levels up (emits skillUp, a feed line), keeps best and used; a skill not open yet
//                                 (ai before 2022-11-30) takes nothing
//   Skills.hour(act, frac)        the clock, per activity: 📚 learning (the share not given to the university),
//                                 🛠️ side projects; and, while sim/university.js has no hour(), the classes' and the
//                                 university share's XP to the year's subjects' skills (UNI_XP_FALLBACK)
//   Skills.learnHour(frac)        `frac` of an hour of own learning on the plan's skill
//   Skills.ownShare() → 0..1      the share of the 📚 hours that is the player's own (a student gives the rest to the university)
//   Skills.day() = Skills.rustDay()   the daily rust of unused skills
//   Skills.target() → { skill, method }   what own learning goes to now (the queue's head, else the routine's choice)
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
      const q = S.learn.queue;
      if (q.length && q[0].skill === id && s.lvl >= q[0].target) {
        q.shift();
        Events.feed('skill', '{skill}: the learning goal is reached', { skill: id });
      }
    }
    if (s.lvl >= SKILL_MAX) s.xp = 0;
    return xp;
  }

  function target() {
    const q = S.learn.queue;
    for (const t of q) if (S.skills[t.skill] && S.skills[t.skill].lvl < t.target && isOpen(t.skill)) return { skill: t.skill, method: t.method || 'free' };
    const c = S.routine.choices;
    const skill = S.skills[c.learn] && isOpen(c.learn) ? c.learn : 'fund';
    return { skill, method: c.method || 'free' };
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
    const t = target();
    put(t.skill, study * ownShare() * rate(t.skill, t.method));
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

  return { need, level, levelName, isOpen, addXp, target, rate, learnHour, ownShare, hour, day, rustDay: day, hourStart, hourPop, previewWeek };
})();
