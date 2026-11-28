'use strict';

// Dev Life — sim/skills.js: skills: XP and levels, learning hours by method × Focus × Spark × Fundamentals × the PC's
// fit, learning on the job, rust (never below half the best). Owner: session 1 · track A (core sim). Contract:
// spec/contracts.md › The state › skills.
//
// STUB (session 1): the API it will offer —
//   Skills.addXp(id, xp)          levels up (emits skillUp), keeps best and used
//   Skills.learnHour()            one hour of 📚 on the plan's skill
//   Skills.rustDay()              daily rust of unused skills
//   Skills.level(id) · Skills.levelName(lvl) → a SKILL_LEVEL_NAMES key

const Skills = {};
