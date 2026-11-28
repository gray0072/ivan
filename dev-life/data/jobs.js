'use strict';

// Dev Life — data/jobs.js: the company kinds, the titles and the offer templates (spec/career.md › Jobs). An offer
// is rolled by sim/offers.js from a template into an offer object (spec/contracts.md › The state › career.offers),
// which is also what S.job holds once taken. Names go through tr() (the `career` sections of the language tables).
// Owner: session 3 · track A.
//
// COMPANY_KINDS[id] = { name, icon, salary: ×, stability: chance of layoffs a year, stress, growth, novelty (per work
//   hour, the meters' scale), equipment: [{ kind: 'byod' | 'laptop' | 'desktop', tier: 'weak' | 'good' | 'top',
//   weight }], perks: [perk ids], diploma: chance an offer wants one, from: 'YYYY' }
//   ids: agency, product, startup, enterprise, bigtech, gamedev, gov, ailab, own
// TITLES = [{ id, name, base: kr net a month in 2010 money, ladder: 'ic' | 'mgmt' | 'out', next: [ids], needs:
//   { skill: level } }]  ids: intern, junior, middle, senior, lead, architect, staff, manager, head, cto,
//   freelancer, founder, teacher
// OFFER_TEMPLATES = [{ id, kind, titles: [ids], from: 'YYYY', to: 'YYYY', stack: [{ skill, min }], nice: [skills],
//   hours: 6..9, overtime: 'none' | 'sometimes' | 'often' | 'crunch', overtimePaid: bool, where: 'office' | 'hybrid' |
//   'remote', officeDays, abroad: bool, needs: { diploma, master, english }, equipment: {...}, perks: [...],
//   team: 'friendly' | 'tense' | 'distributed', weight }]
// PERKS[id] = { name, icon, mods } — gym, canteen, insurance, parental, fourday, equity, learning, conference

const COMPANY_KINDS = {};
const TITLES = [];
const OFFER_TEMPLATES = [];
const PERKS = {};
