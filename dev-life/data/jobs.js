'use strict';

// Dev Life — data/jobs.js: the company kinds, the titles and the offer templates (spec/career.md › Jobs). An offer
// is rolled by sim/offers.js from a template into an offer object (spec/contracts.md › Offers), which is also what
// S.job holds once taken. Names go through tr() (the `career` sections of the language tables); company names are
// proper names, never translated. Owner: session 3 · track A.
//
// COMPANY_KINDS[id] = { name, icon, salary: ×, stability: 1 − the share of LAYOFF_BASE a year, stress, growth, novelty
//   (0..1, the offer's base before the template's `adj`), equipment: [{ kind: 'byod' | 'laptop' | 'desktop', tier:
//   'weak' | 'good' | 'top' | null, weight }], perks: [perk ids, each comes by `perkChance`], perkChance, diploma: the
//   chance an offer wants one, from: 'YYYY', names: [company names] }
//   ids: agency, product, startup, enterprise, bigtech, gamedev, gov, ailab, own
// TITLES = [{ id, name, rank (the ladder's height), ladder: 'ic' | 'mgmt' | 'out', next: [ids], level: the usual level
//   of the job's main stack skill, years: of work experience, needs: { skill: level } (both to be hired and
//   promoted), soft: { lead, product } (shares of the job's XP), base: [[year, kr], …] }]
//   ids: intern, junior, middle, senior, lead, architect, staff, manager, head, cto, freelancer, founder, teacher
//   CONTRACT: `base` is the salary a month BEFORE TAX in that year's money, by year (spec/career.md › Salaries; linear
//   between the years, before the first one along the first segment's slope, after the last one by the inflation +
//   SALARY_FORECAST_REAL) — session 1's header said "kr net a month in 2010 money", which contradicts spec/career.md
//   and spec/contracts.md › Offers (salary before tax, this year's money). The freelancer's base is an hour's rate;
//   the founder's the pay after a funding round.
// OFFER_TEMPLATES = [{ id, kind, titles: [ids], from: 'YYYY', to: 'YYYY' | null, stack: [{ skill, min }] (min RELATIVE
//   to the title's `level`: 0 = its level, −2 = two below, never below 1), nice: [skills], hours: 6..9, overtime: 'none'
//   | 'sometimes' | 'often' | 'crunch', overtimePaid: bool, where: 'office' | 'hybrid' | 'remote' | 'any' (any: by the
//   year's shares, OFFER_REMOTE / OFFER_HYBRID), officeDays, abroad: bool, needs: { diploma: true | false | null (null:
//   by the kind's chance), master, english }, equipment: null (by the kind) | { kind, tier }, perks: [ids] (always),
//   team: 'friendly' | 'tense' | 'distributed', adj: { stress, growth, novelty, stability } (added to the kind's),
//   weight, special: true (never rolled at random: the internship's offer, Max's startup) }]
// PERKS[id] = { name, icon, from: 'YYYY', mods: { day: { meter: points a workday } } } — gym, canteen, insurance,
//   parental, fourday, equity, learning (pays the courses and the books), conference (pays a conference a year)

const COMPANY_KINDS = {
  agency:     { name: 'Outsourcing agency', icon: '🏢', salary: 0.9, stability: 0.8, stress: 0.5, growth: 0.55, novelty: 0.55, from: '2010',
    equipment: [{ kind: 'byod', tier: null, weight: 2 }, { kind: 'laptop', tier: 'weak', weight: 2 }, { kind: 'laptop', tier: 'good', weight: 1 }],
    perks: ['canteen', 'conference'], perkChance: 0.3, diploma: 0.1,
    names: ['Pixel Forge', 'Brightcode', 'Northline Digital', 'Kodverket', 'Blue Fox Studio', 'Swift Partners',
      'Tallgrass Digital', 'Copperleaf Partners', 'Fjordline Code', 'Ironwood Solutions', 'Lindqvist & Berg', 'Brightwater Web', 'Kvarn Digital', 'Redpine Agency'] },
  product:    { name: 'Product company', icon: '📦', salary: 1, stability: 0.85, stress: 0.4, growth: 0.6, novelty: 0.55, from: '2010',
    equipment: [{ kind: 'byod', tier: null, weight: 1 }, { kind: 'laptop', tier: 'good', weight: 3 }, { kind: 'laptop', tier: 'top', weight: 1 }],
    perks: ['gym', 'canteen', 'learning', 'insurance'], perkChance: 0.4, diploma: 0.15,
    names: ['Lumen Apps', 'Northwave', 'Tidely', 'Cloudberry', 'Fika Labs', 'Mapster', 'Paperleaf',
      'Huskly', 'Notebird', 'Sundial Apps', 'Plockit', 'Trailmix Software', 'Kettle & Key', 'Paperkite', 'Mossgrove', 'Ticketfox'] },
  startup:    { name: 'Startup', icon: '🚀', salary: 0.9, stability: 0.6, stress: 0.65, growth: 0.75, novelty: 0.8, from: '2010',
    equipment: [{ kind: 'byod', tier: null, weight: 3 }, { kind: 'laptop', tier: 'good', weight: 1 }],
    perks: ['equity', 'learning'], perkChance: 0.5, diploma: 0.05,
    names: ['Rocketnest', 'Snackbit', 'Loop & Leaf', 'Quietly', 'Hivemind', 'Orbitly', 'Kodkraft',
      'Sproutly', 'Wobblebyte', 'Zestbox', 'Nimbleroo', 'Fikabot', 'Jamjar', 'Lingonly', 'Pocketpine', 'Puddle Labs'] },
  enterprise: { name: 'Bank or big company', icon: '🏦', salary: 1.05, stability: 0.93, stress: 0.35, growth: 0.4, novelty: 0.3, from: '2010',
    equipment: [{ kind: 'desktop', tier: 'good', weight: 1 }, { kind: 'laptop', tier: 'good', weight: 2 }, { kind: 'laptop', tier: 'weak', weight: 1 }],
    perks: ['insurance', 'canteen', 'parental', 'learning'], perkChance: 0.6, diploma: 0.8,
    names: ['Granite Bank', 'Nordic Mutual', 'Sterling Insurance', 'Harbor Logistics', 'Volt Energy',
      'Baltic Trust Bank', 'Ironhill Insurance', 'Nordstrand Rail', 'Kronstad Savings Bank', 'Meridian Freight', 'Eastgate Retail', 'Hallvik Pharma'] },
  bigtech:    { name: 'Big tech', icon: '🌐', salary: 1.3, stability: 0.88, stress: 0.45, growth: 0.65, novelty: 0.6, from: '2010',
    equipment: [{ kind: 'laptop', tier: 'top', weight: 3 }, { kind: 'laptop', tier: 'good', weight: 1 }],
    perks: ['gym', 'canteen', 'insurance', 'parental', 'learning', 'conference'], perkChance: 0.7, diploma: 0.4,
    names: ['Polar Cloud', 'Glacier Systems', 'Aurora Search', 'Monolith Inc.', 'Nordbyte',
      'Tundra Networks', 'Borealis Software', 'Vastnet', 'Stellar Grid', 'Fjellcloud'] },
  gamedev:    { name: 'Game studio', icon: '🎮', salary: 0.85, stability: 0.7, stress: 0.6, growth: 0.55, novelty: 0.85, from: '2010',
    equipment: [{ kind: 'desktop', tier: 'top', weight: 2 }, { kind: 'desktop', tier: 'good', weight: 1 }],
    perks: ['canteen', 'conference'], perkChance: 0.4, diploma: 0.05,
    names: ['Moose Games', 'Pixel Troll', 'Night Owl Interactive', 'Arcade Fjord',
      'Troll Bridge Games', 'Lantern Owl Studio', 'Pine Cone Games', 'Rune Hammer', 'Puffin Pixels', 'Big Elk Entertainment'] },
  gov:        { name: 'Government or university', icon: '🏛️', salary: 0.85, stability: 0.97, stress: 0.2, growth: 0.35, novelty: 0.25, from: '2010',
    equipment: [{ kind: 'desktop', tier: 'weak', weight: 2 }, { kind: 'laptop', tier: 'weak', weight: 1 }],
    perks: ['insurance', 'parental'], perkChance: 0.8, diploma: 0.9,
    names: ['Kronstad University', 'Kronstad City IT', 'Statens Data', 'Norrhavn Health IT',
      'Norrhavn University', 'Kronstad Tax Office', 'Regional Health Data', 'Kronstad Transit IT'] },
  ailab:      { name: 'AI lab', icon: '🧠', salary: 1.4, stability: 0.75, stress: 0.5, growth: 0.8, novelty: 0.9, from: '2023',
    equipment: [{ kind: 'desktop', tier: 'top', weight: 1 }, { kind: 'laptop', tier: 'top', weight: 1 }],
    perks: ['gym', 'insurance', 'learning', 'conference', 'equity'], perkChance: 0.6, diploma: 1,
    names: ['Deepfjord', 'Synapse Labs', 'Clearmind AI',
      'Northern Neuron', 'Fjordmind', 'Quillstone AI', 'Tensorvik'] },
  own:        { name: 'Own business', icon: '🏠', salary: 1, stability: 0.7, stress: 0.5, growth: 0.6, novelty: 0.7, from: '2010',
    equipment: [{ kind: 'byod', tier: null, weight: 1 }], perks: [], perkChance: 0, diploma: 0, names: [] }
};

const TITLES = [
  { id: 'intern',     name: 'Intern',              rank: 0, years: 0, ladder: 'ic',   next: ['junior'],               level: 1, needs: {},                       soft: { lead: 0, product: 0 },
    base: [[2013, 20000], [2020, 24000], [2026, 26000]] },
  { id: 'junior',     name: 'Junior',              rank: 1, years: 0, ladder: 'ic',   next: ['middle'],               level: 2, needs: {},                       soft: { lead: 0.03, product: 0.03 },
    base: [[2014, 32000], [2020, 36000], [2026, 40000]] },
  { id: 'middle',     name: 'Middle',              rank: 2, years: 1.5, ladder: 'ic',   next: ['senior'],               level: 4, needs: {},                       soft: { lead: 0.06, product: 0.04 },
    base: [[2014, 40000], [2020, 46000], [2026, 52000]] },
  { id: 'senior',     name: 'Senior',              rank: 3, years: 4, ladder: 'ic',   next: ['lead'],                 level: 6, needs: {},                       soft: { lead: 0.1, product: 0.05 },
    base: [[2014, 48000], [2020, 57000], [2026, 65000]] },
  { id: 'lead',       name: 'Team lead',           rank: 4, years: 7, ladder: 'ic',   next: ['architect', 'manager'], level: 6, needs: { lead: 3, comm: 4 },    soft: { lead: 0.3, product: 0.08 },
    base: [[2014, 55000], [2020, 65000], [2026, 75000]] },
  { id: 'architect',  name: 'Architect',           rank: 5, years: 9, ladder: 'ic',   next: ['staff'],                level: 7, needs: { fund: 6, lead: 4 },    soft: { lead: 0.2, product: 0.08 },
    base: [[2014, 55000], [2020, 65000], [2026, 75000]] },
  { id: 'staff',      name: 'Staff engineer',      rank: 6, years: 12, ladder: 'ic',   next: [],                       level: 8, needs: { fund: 7, lead: 4 },    soft: { lead: 0.2, product: 0.1 },
    base: [[2014, 60000], [2020, 71000], [2026, 82000]] },
  { id: 'manager',    name: 'Engineering manager', rank: 5, years: 9, ladder: 'mgmt', next: ['head'],                 level: 5, needs: { lead: 5, comm: 5 },    soft: { lead: 0.4, product: 0.15 },
    base: [[2014, 58000], [2020, 68000], [2026, 80000]] },
  { id: 'head',       name: 'Head of engineering', rank: 6, years: 12, ladder: 'mgmt', next: ['cto'],                  level: 5, needs: { lead: 7, comm: 6 },    soft: { lead: 0.4, product: 0.25 },
    base: [[2014, 65000], [2020, 78000], [2026, 95000]] },
  { id: 'cto',        name: 'CTO',                 rank: 7, years: 14, ladder: 'mgmt', next: [],                       level: 6, needs: { lead: 8, product: 5 }, soft: { lead: 0.35, product: 0.35 },
    base: [[2014, 70000], [2020, 88000], [2026, 110000]] },
  { id: 'teacher',    name: 'Teacher',             rank: 3, years: 3, ladder: 'out',  next: [],                       level: 5, needs: { comm: 4, fund: 5 },    soft: { lead: 0.2, product: 0 },
    base: [[2014, 34000], [2020, 39000], [2026, 44000]] },
  { id: 'freelancer', name: 'Freelancer',          rank: 3, years: 0, ladder: 'out',  next: [],                       level: 4, needs: {},                       soft: { lead: 0, product: 0.3 },
    base: [[2014, 500], [2020, 650], [2026, 800]] },
  { id: 'founder',    name: 'Founder',             rank: 4, years: 0, ladder: 'out',  next: [],                       level: 3, needs: {},                       soft: { lead: 0.3, product: 0.4 },
    base: [[2014, 30000], [2020, 35000], [2026, 40000]] }
];

// a template's shorthand fields: the `T` helper below fills the defaults (a plain function, not a global's logic)
const OFFER_TEMPLATES = [
  ['agency-web', 'agency', ['intern', 'junior', 'middle', 'senior', 'lead'], '2010', [['web', 0], ['backend', -2]], ['db'], { overtime: 'often', overtimePaid: true, team: 'tense', weight: 1.2 }],
  ['agency-mobile', 'agency', ['junior', 'middle', 'senior'], '2010', [['mobile', 0], ['backend', -3]], ['web'], { overtimePaid: true }],
  ['agency-devops', 'agency', ['middle', 'senior'], '2014', [['devops', 0], ['backend', -2]], ['security'], { overtimePaid: true, team: 'distributed', officeDays: 2, weight: 0.5, english: 3 }],
  ['product-web', 'product', ['intern', 'junior', 'middle', 'senior'], '2010', [['web', 0], ['backend', -2]], ['devops'], { weight: 1.5, english: 3 }],
  ['product-backend', 'product', ['intern', 'junior', 'middle', 'senior'], '2010', [['backend', 0], ['db', -1]], ['devops'], { weight: 1.5, english: 3 }],
  ['product-fullstack', 'product', ['junior', 'middle', 'senior', 'lead'], '2012', [['web', 0], ['backend', 0]], ['db', 'devops'], { english: 3 }],
  ['product-mobile', 'product', ['junior', 'middle', 'senior', 'lead'], '2010', [['mobile', 0], ['web', -3]], ['backend'], { english: 3 }],
  ['product-devops', 'product', ['middle', 'senior', 'lead'], '2013', [['devops', 0], ['backend', -2]], ['security'], { overtimePaid: true, perks: ['insurance'], weight: 0.8, english: 3, officeDays: 2 }],
  ['product-data', 'product', ['junior', 'middle', 'senior', 'lead'], '2015', [['data', 0], ['db', -2]], ['backend'], { overtime: 'none', perks: ['learning'], adj: { novelty: 0.1 }, weight: 0.8, english: 4 }],
  ['product-ai', 'product', ['middle', 'senior', 'lead'], '2024', [['ai', 0], ['backend', -1]], ['data'], { adj: { novelty: 0.15 }, english: 4, officeDays: 2 }],
  ['product-lead', 'product', ['lead', 'manager', 'head'], '2010', [['backend', 0]], ['devops', 'ai'], { perks: ['learning'], weight: 0.8, english: 5, officeDays: 2 }],
  ['startup-web', 'startup', ['junior', 'middle', 'senior', 'lead'], '2010', [['web', 0], ['backend', -1]], ['devops'], { hours: 9, overtime: 'crunch', diploma: false, perks: ['equity'], officeDays: 4, english: 3 }],
  ['startup-mobile', 'startup', ['junior', 'middle', 'senior'], '2010', [['mobile', 0], ['backend', -2]], ['product'], { hours: 9, overtime: 'often', diploma: false, perks: ['equity'], officeDays: 4, weight: 0.8, english: 3 }],
  ['startup-ai', 'startup', ['junior', 'middle', 'senior', 'lead'], '2023', [['data', 0], ['ai', -1]], ['backend'], { hours: 9, overtime: 'crunch', diploma: false, perks: ['equity'], equipment: { kind: 'byod', tier: null }, weight: 1.2, english: 4 }],
  ['startup-cto', 'startup', ['cto'], '2012', [['backend', 0]], ['devops', 'product'], { hours: 9, overtime: 'often', diploma: false, perks: ['equity'], weight: 0.4, english: 4 }],
  ['enterprise-backend', 'enterprise', ['junior', 'middle', 'senior', 'lead', 'architect'], '2010', [['backend', 0], ['db', -1]], ['security'], { overtime: 'none', overtimePaid: true, diploma: true, team: 'tense', adj: { novelty: -0.05 }, weight: 1.3, english: 3 }],
  ['enterprise-trainee', 'enterprise', ['junior'], '2010', [['fund', 1]], ['backend', 'db'], { overtime: 'none', overtimePaid: true, where: 'office', officeDays: 5, diploma: true, equipment: { kind: 'desktop', tier: 'good' }, perks: ['canteen'], adj: { growth: 0.15 }, weight: 0.8 }],
  ['enterprise-db', 'enterprise', ['junior', 'middle', 'senior'], '2010', [['db', 0], ['backend', -2]], ['data'], { overtime: 'none', overtimePaid: true, weight: 0.7 }],
  ['enterprise-security', 'enterprise', ['middle', 'senior', 'lead', 'architect'], '2012', [['security', 0], ['backend', -2]], ['devops'], { overtimePaid: true, diploma: true, team: 'tense', weight: 0.6, english: 4 }],
  ['enterprise-manager', 'enterprise', ['manager', 'head'], '2010', [['backend', -1]], ['product'], { diploma: true, team: 'tense', weight: 0.5, english: 4 }],
  ['embedded-iot', 'enterprise', ['junior', 'middle', 'senior'], '2012', [['hardware', 0], ['backend', -2]], ['security'], { overtime: 'none', overtimePaid: true, where: 'office', officeDays: 5, diploma: true, equipment: { kind: 'desktop', tier: 'good' }, adj: { novelty: 0.2 }, weight: 0.4, english: 3 }],
  ['bigtech-backend', 'bigtech', ['junior', 'middle', 'senior', 'staff'], '2010', [['backend', 1], ['fund', 0]], ['devops'], { equipment: { kind: 'laptop', tier: 'top' }, team: 'distributed', weight: 0.7, english: 5 }],
  ['bigtech-devops', 'bigtech', ['middle', 'senior', 'staff'], '2012', [['devops', 1], ['backend', -1]], ['security'], { equipment: { kind: 'laptop', tier: 'top' }, team: 'distributed', weight: 0.5, english: 5 }],
  ['bigtech-architect', 'bigtech', ['architect', 'staff'], '2010', [['backend', 0]], ['ai', 'security'], { overtime: 'none', diploma: true, equipment: { kind: 'laptop', tier: 'top' }, team: 'distributed', weight: 0.4, english: 6, officeDays: 2 }],
  ['bigtech-manager', 'bigtech', ['manager', 'head'], '2010', [['backend', -1]], ['product'], { diploma: true, equipment: { kind: 'laptop', tier: 'top' }, team: 'distributed', weight: 0.4, english: 6 }],
  ['bigtech-relocate', 'bigtech', ['middle', 'senior', 'staff'], '2012', [['backend', 1], ['fund', 0]], ['devops'], { where: 'office', officeDays: 5, abroad: true, diploma: true, equipment: { kind: 'laptop', tier: 'top' }, team: 'distributed', weight: 0.25, english: 6 }],
  ['remote-abroad', 'product', ['middle', 'senior', 'lead'], '2014', [['web', 0], ['backend', -1]], ['devops'], { overtime: 'none', where: 'remote', officeDays: 0, abroad: true, diploma: false, equipment: { kind: 'byod', tier: null }, team: 'distributed', weight: 0.4, english: 6 }],
  ['gamedev-studio', 'gamedev', ['intern', 'junior', 'middle', 'senior', 'lead'], '2010', [['gamedev', 0], ['fund', -2]], ['hardware'], { overtime: 'crunch', where: 'office', officeDays: 5, diploma: false, weight: 0.6 }],
  ['gov-it', 'gov', ['junior', 'middle', 'senior', 'lead'], '2010', [['backend', 0], ['db', -1]], ['security'], { overtime: 'none', diploma: true, officeDays: 4, weight: 0.7 }],
  ['uni-teacher', 'gov', ['teacher'], '2016', [['fund', 0]], ['comm'], { hours: 7, overtime: 'none', where: 'office', officeDays: 5, diploma: true, master: true, equipment: { kind: 'laptop', tier: 'weak' }, adj: { novelty: 0.35, stress: -0.05 }, weight: 0.2, english: 4 }],
  ['ailab-research', 'ailab', ['junior', 'middle', 'senior', 'lead', 'architect'], '2023', [['data', 1], ['ai', 0]], ['fund'], { overtime: 'often', diploma: true, master: true, equipment: { kind: 'desktop', tier: 'top' }, weight: 0.5, english: 6 }],
  // the special ones, never rolled at random: the internship's full-time offer, Max's startup
  ['internship-junior', 'product', ['junior'], '2010', [['web', 0], ['backend', -1]], ['devops'], { special: true, diploma: true, equipment: { kind: 'laptop', tier: 'good' }, perks: ['learning'], adj: { growth: 0.1 }, weight: 0, english: 3 }],
  ['max-startup', 'startup', ['founder'], '2017', [['backend', 0], ['product', -1]], ['web', 'devops'], { special: true, hours: 9, overtime: 'crunch', where: 'hybrid', officeDays: 2, diploma: false, equipment: { kind: 'byod', tier: null }, perks: ['equity'], adj: { novelty: 0.1 }, weight: 0, english: 3 }]
].map(function T(t) {
  const o = t[6];
  return { id: t[0], kind: t[1], titles: t[2], from: t[3], to: o.to || null, stack: t[4].map((s) => ({ skill: s[0], min: s[1] })), nice: t[5],
    hours: o.hours || 8, overtime: o.overtime || 'sometimes', overtimePaid: !!o.overtimePaid, where: o.where || 'any',
    officeDays: o.officeDays === undefined ? 3 : o.officeDays, abroad: !!o.abroad,
    needs: { diploma: o.diploma === undefined ? null : o.diploma, master: !!o.master, english: o.english || 2 },
    equipment: o.equipment || null, perks: o.perks || [], team: o.team || 'friendly', adj: o.adj || {},
    weight: o.weight === undefined ? 1 : o.weight, special: !!o.special };
});

const PERKS = {
  gym:        { name: 'Gym',                   icon: '🏋️', from: '2010', mods: { day: { fitness: 0.12, calm: 0.05 } } },
  canteen:    { name: 'Canteen',               icon: '🍽️', from: '2010', mods: { day: { health: 0.03, energy: 0.5 } } },
  insurance:  { name: 'Health insurance',      icon: '🩺', from: '2010', mods: { day: { health: 0.02, calm: 0.03 } } },
  parental:   { name: 'Parental leave top-up', icon: '👶', from: '2010', mods: {} },
  fourday:    { name: 'Four-day week',         icon: '📅', from: '2028', mods: { day: { rest: 0.1, mood: 0.1 } } },
  equity:     { name: 'Shares in the company', icon: '🎟️', from: '2010', mods: {} },
  learning:   { name: 'Learning budget',       icon: '📚', from: '2010', mods: {} },
  conference: { name: 'A conference a year',   icon: '🎤', from: '2010', mods: {} }
};
