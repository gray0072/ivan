'use strict';

// Dev Life — data/market.js: the job market's demand by skill and year, 2010 → 2050 (spec/career.md › The market,
// spec/timeline.md): the multiplier of the salaries and of the number of offers that need a skill. Real trends to
// 2026, invented after (the Market chart labels them *forecast*). Read by sim/market.js. Owner: session 3 · track A
// (spec/contracts.md › data/market.js).
//
// MARKET.demand[skill] = [[year, value], …] keyframes (value 0.5–2.0, linear between them, the first held before, the
//   last after); a year may be a float (2020.25 = about April 2020).
// MARKET.juniors = [[year, value], …] — how much the market wants beginners (junior and intern offers come × this).
// MARKET.shocks = [{ id, from: 'YYYY-MM', months, all: −0.2, skills: { web: −0.15 }, layoffs: 0.1 (added to the
//   chance of layoffs a year), news: the Life feed's line when it begins (an English key, the `career` sections) }] —
//   on top of the curves, scaled by DIFFICULTY[*].shocks. CONTRACT: `news` is a new field of a shock. A shock that a
//   data/eras.js HISTORY event names in its `shock` (pandemic, layoffs) begins on that event's day; the others on
//   their `from`.
// MARKET.forecastFrom = 2027 — the first invented year.

const MARKET = {
  demand: {
    fund:     [[2010, 1], [2030, 1.1], [2050, 1.15]],
    web:      [[2010, 1], [2013, 1.2], [2016, 1.35], [2019, 1.3], [2022, 1.2], [2023, 1], [2025, 0.9], [2030, 0.85]],
    backend:  [[2010, 1.1], [2016, 1.15], [2022, 1.2], [2024, 1.05], [2030, 1]],
    mobile:   [[2010, 1.1], [2012, 1.4], [2014, 1.5], [2017, 1.25], [2022, 1.1], [2026, 0.95], [2035, 0.9]],
    db:       [[2010, 1], [2018, 1.05], [2024, 1.15], [2035, 1.05]],
    devops:   [[2010, 0.8], [2013, 1], [2016, 1.25], [2019, 1.45], [2022, 1.4], [2026, 1.3], [2035, 1.2], [2050, 1.15]],
    data:     [[2010, 0.7], [2015, 0.9], [2017, 1.15], [2020, 1.3], [2022, 1.35], [2023, 1.7], [2025, 1.9], [2030, 1.8], [2040, 1.6], [2050, 1.5]],
    gamedev:  [[2010, 0.75], [2020, 0.8], [2050, 0.8]],
    security: [[2010, 0.85], [2018, 1.1], [2026, 1.3], [2033, 1.55], [2050, 1.5]],
    hardware: [[2010, 0.8], [2020, 0.9], [2030, 1], [2050, 1]],
    ai:       [[2022.9, 1], [2023, 1.3], [2024, 1.6], [2026, 1.8], [2030, 1.7], [2050, 1.5]],
    english:  [[2010, 1], [2050, 1]],
    comm:     [[2010, 1], [2030, 1.1], [2050, 1.1]],
    lead:     [[2010, 1], [2027, 1.2], [2050, 1.25]],
    product:  [[2010, 0.9], [2028, 1.1], [2050, 1.15]]
  },
  juniors: [[2010, 1], [2019, 1.1], [2021, 1.2], [2022, 1], [2023, 0.65], [2025, 0.55], [2027, 0.7], [2032, 0.85], [2050, 0.9]],
  shocks: [
    { id: 'pandemic',     from: '2020-03', months: 3,  all: -0.3,  skills: {},          layoffs: 0.04, news: 'The pandemic: companies stop hiring for a while' },
    { id: 'remote-boom',  from: '2021-01', months: 12, all: 0.15,  skills: {},          layoffs: 0,    news: 'Remote hiring boom: companies hire from anywhere' },
    { id: 'layoffs',      from: '2022-11', months: 12, all: -0.2,  skills: {},          layoffs: 0.12, news: 'Layoffs in tech: fewer jobs for a year' },
    { id: 'ai-shift',     from: '2023-03', months: 24, all: 0,     skills: { web: -0.15 }, layoffs: 0.03, news: 'AI assistants change the work: plain web jobs fewer' },
    { id: 'agents-wave',  from: '2028-06', months: 9,  all: -0.1,  skills: {},          layoffs: 0.05, news: 'Agent teams arrive: companies rethink their teams' },
    { id: 'quiet-2036',   from: '2036-02', months: 6,  all: -0.08, skills: {},          layoffs: 0.03, news: 'A quiet year: companies hire less' }
  ],
  forecastFrom: 2027
};
