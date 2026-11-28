'use strict';

// Dev Life — data/skills.js: the skills (spec/career.md › Skills): their ids (the contract: S.skills, the fx's
// `xp`, the subjects, the jobs' stacks and the market are keyed by them), groups, icons, names, when they open and
// whether they rust, and the names of the levels. The stack's name by year (jQuery → React …) is in `stack`, a
// list of [year, name] from which the latest not after the game year applies. Names go through tr() (the `skills`
// sections of the language tables). Owner: the integrator (the list above, frozen ids); session 3 · track A owns
// SKILL_FIELDS, its own section below, where it adds what the career needs per skill.

const SKILLS = [
  { id: 'fund',     group: 'base', icon: '🧮', name: 'Fundamentals',       opens: '2010', rusts: false },
  { id: 'web',      group: 'tech', icon: '🌐', name: 'Web frontend',       opens: '2010', rusts: true, stack: [[2010, 'jQuery'], [2014, 'Angular'], [2016, 'React']] },
  { id: 'backend',  group: 'tech', icon: '🗄️', name: 'Backend',            opens: '2010', rusts: true, stack: [[2010, 'PHP / Java'], [2015, 'Node / Go']] },
  { id: 'mobile',   group: 'tech', icon: '📱', name: 'Mobile',             opens: '2010', rusts: true },
  { id: 'db',       group: 'tech', icon: '🧾', name: 'Databases',          opens: '2010', rusts: true },
  { id: 'devops',   group: 'tech', icon: '☁️', name: 'DevOps & Cloud',     opens: '2010', rusts: true },
  { id: 'data',     group: 'tech', icon: '📊', name: 'Data & AI',          opens: '2010', rusts: true },
  { id: 'gamedev',  group: 'tech', icon: '🎮', name: 'Game dev',           opens: '2010', rusts: true },
  { id: 'security', group: 'tech', icon: '🔐', name: 'Security',           opens: '2010', rusts: true },
  { id: 'hardware', group: 'tech', icon: '🔧', name: 'Hardware',           opens: '2010', rusts: true },
  { id: 'ai',       group: 'tech', icon: '🤖', name: 'AI tools',           opens: '2022-11-30', rusts: true },
  { id: 'english',  group: 'soft', icon: '🗣️', name: 'English',            opens: '2010', rusts: false },
  { id: 'comm',     group: 'soft', icon: '💬', name: 'Communication',      opens: '2010', rusts: true },
  { id: 'lead',     group: 'soft', icon: '🧭', name: 'Leadership',         opens: '2010', rusts: true },
  { id: 'product',  group: 'soft', icon: '📈', name: 'Product & business', opens: '2010', rusts: true }
];
const SKILL_IDS = SKILLS.map((s) => s.id);

// level 0..10 → its name
const SKILL_LEVEL_NAMES = ['none', 'beginner', 'beginner', 'junior', 'junior', 'middle', 'middle', 'senior', 'senior', 'expert', 'guru'];



// ── tuning fields · owner: session 3 · track A ──
// SKILL_FIELDS[id] = { main: can head a job's stack (a tech skill the hero's level is read from), chart: shown in the
// 📈 Market chart, pc: what the PC needs for learning it — 'gpu' | 'ram' | 'mac' | null, pcFrom: the year that need
// starts (spec/career.md › Learning), questions: interview questions exist for it (data/questions.js), side: the side
// project kind that trains it (sim/skills.js SIDE_SKILL) | null }. Read by sim/career.js, sim/offers.js,
// sim/market.js and the 📚 tab (Computer.learnFit, S3·B, may read `pc` too).

const SKILL_FIELDS = {
  fund:     { main: false, chart: false, pc: null,  pcFrom: null, questions: true, side: null },
  web:      { main: true,  chart: true,  pc: null,  pcFrom: null, questions: true, side: 'freelance' },
  backend:  { main: true,  chart: true,  pc: null,  pcFrom: null, questions: true, side: 'opensource' },
  mobile:   { main: true,  chart: true,  pc: 'mac', pcFrom: 2010, questions: true, side: 'app' },
  db:       { main: true,  chart: true,  pc: null,  pcFrom: null, questions: true, side: null },
  devops:   { main: true,  chart: true,  pc: 'ram', pcFrom: 2014, questions: true, side: null },
  data:     { main: true,  chart: true,  pc: 'gpu', pcFrom: 2016, questions: true, side: null },
  gamedev:  { main: true,  chart: true,  pc: 'gpu', pcFrom: 2010, questions: true, side: null },
  security: { main: true,  chart: true,  pc: null,  pcFrom: null, questions: true, side: null },
  hardware: { main: true,  chart: true,  pc: null,  pcFrom: null, questions: true, side: null },
  ai:       { main: true,  chart: true,  pc: 'gpu', pcFrom: 2024, questions: true, side: null },
  english:  { main: false, chart: false, pc: null,  pcFrom: null, questions: true, side: null },
  comm:     { main: false, chart: false, pc: null,  pcFrom: null, questions: true, side: 'blog' },
  lead:     { main: false, chart: true,  pc: null,  pcFrom: null, questions: true, side: null },
  product:  { main: false, chart: true,  pc: null,  pcFrom: null, questions: true, side: null }
};
