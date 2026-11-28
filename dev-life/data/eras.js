'use strict';

// Dev Life — data/eras.js: the seven chapters and the history events by year (spec/timeline.md). The chapters'
// numbers, ids and dates are the contract (S.chapter, the goals, the cheats Shift+1…7); session 4 · track B added the
// intros, the goals and HISTORY. Texts go through tr() (the `timeline` sections of the language tables). Read by
// sim/clock.js (the chapter), sim/market.js (HISTORY's market, prices, remote work, the options that open; INFLATION),
// sim/goals.js (the chapter's goals), the UI (the chapter card, the 🗞️ Tech History in 🎯 Goals). Owner: the
// integrator in session 1 (the chapter list), session 4 · track B after.
//
// A chapter: { n, id, name, from: 'YYYY-MM' (inclusive), to: 'YYYY-MM' (inclusive; null = to the 50th birthday),
//   ages: 'a–b' (shown as is), intro: two plain sentences shown on the chapter's first day,
//   goals: { career, health, life } (ids in data/goals.js CHAPTER_GOALS) }
// A history event (HISTORY): { id, at: 'YYYY-MM-DD', forecast: bool, card: an EVENT_CARDS id (its picture and text),
//   market: { skill: +0.15 … } (demand changes, a step), prices: { gpu: 1.6 … } (price multipliers by part kind, until
//   `until`), until: 'YYYY-MM', opens: ['ai'] (skills / options that open), remote: 0..1 (the share of remote offers) }
//   CONTRACT: two more optional fields — `shock`: a data/market.js MARKET.shocks id the event starts (the pandemic's
//   dip, the layoffs), `juniors`: a step of the juniors' factor (S.market.juniors, −0.25 = a quarter fewer junior
//   offers). Option ids in `opens`: 'ai' (the skill), 'containers' (DevOps jobs ask for them), 'remote' (remote
//   offers), 'agents' (AI agents at work: the AI tools multiplier grows), 'fourday' (the perk in new offers), 'robot'
//   (the home robot helper), 'ar-glasses' (the desk item), 'tutor' (learning ×1.5 for the hero and the kids).
// The card of an event comes by its own `when.at` (sim/events.js); the reader of HISTORY applies the data on the same
// day and never offers the card. The prices' spikes here are the history's reasons; data/parts.js PRICE_SPIKES (S3·B)
// may hold the same spikes in the parts' curves — the computer sim applies one of the two, not both.
// Inflation (Hard: as history): INFLATION = { 2010: 0.012, … } a rate a year (about Sweden's consumer prices to 2025,
// invented after), the last one applies after.

const CHAPTERS = [
  { n: 1, id: 'hello-world',    name: 'Hello, World',    from: '2010-09', to: '2014-06', ages: '18–22',
    intro: 'The first day at university. A small room, a roommate called Max and an old laptop.',
    goals: { career: 'c1-offer', health: 'c1-rest', life: 'c1-first-pc' } },
  { n: 2, id: 'stack-overflow', name: 'Stack Overflow',  from: '2014-07', to: '2016-12', ages: '22–24',
    intro: 'The diploma is done, and real work begins. The first salary, the first flat of your own and many new words.',
    goals: { career: 'c2-middle', health: 'c2-sport', life: 'c2-conference' } },
  { n: 3, id: 'merge-request',  name: 'Merge Request',   from: '2017-01', to: '2019-12', ages: '25–27',
    intro: 'You know your trade now. Bigger tasks, bigger choices: a better home, maybe a life together.',
    goals: { career: 'c3-senior', health: 'c3-no-burnout', life: 'c3-together' } },
  { n: 4, id: 'work-from-home', name: 'Work From Home',  from: '2020-01', to: '2022-12', ages: '28–30',
    intro: 'The world changes fast these years. Home becomes the office, and the desk matters more than ever.',
    goals: { career: 'c4-remote', health: 'c4-fitness', life: 'c4-home-office' } },
  { n: 5, id: 'ai-era',         name: 'The AI Era',      from: '2023-01', to: '2027-12', ages: '31–35',
    intro: 'Programs that write code are here. The trade changes faster than ever, and so does your life.',
    goals: { career: 'c5-ai', health: 'c5-checkup', life: 'c5-child' } },
  { n: 6, id: 'long-game',      name: 'The Long Game',   from: '2028-01', to: '2034-12', ages: '36–42',
    intro: 'From here the future is imagined. Choose your own path and give time to the people you love.',
    goals: { career: 'c6-path', health: 'c6-sport-ten', life: 'c6-kids-time' } },
  { n: 7, id: 'legacy',         name: 'Legacy',          from: '2035-01', to: null,      ages: '43–50',
    intro: 'The young ones grow up, and you have a lot to teach. Fifty is coming, with a big party.',
    goals: { career: 'c7-top', health: 'c7-fit-50', life: 'c7-young-pc' } }
];

// The history of the trade by date: real to 2026 (kept general: the big turns, not company dramas or people), invented
// from 2027 (`forecast`: gentle and hopeful). Market steps are small: the curves of data/market.js carry the trends,
// an event is the day the news arrives.
const HISTORY = [
  // ── chapter 1 · Hello, World: light news in the student years ──
  { id: 'smartphones',    at: '2010-09-20', forecast: false, card: 'news-smartphones',    market: { mobile: 0.2 }, remote: 0.03 },
  { id: 'photo-app',      at: '2010-10-06', forecast: false, card: 'news-photo-app',      market: { mobile: 0.05 } },
  { id: 'four-cores',     at: '2011-01-09', forecast: false, card: 'news-four-cores' },
  { id: 'ssd-cheap',      at: '2011-04-12', forecast: false, card: 'news-ssd-cheap' },
  { id: 'tiny-computer',  at: '2012-02-29', forecast: false, card: 'news-tiny-computer' },
  { id: 'cloud',          at: '2012-06-12', forecast: false, card: 'news-cloud',          market: { devops: 0.15 }, remote: 0.05 },
  { id: 'web-apps',       at: '2012-10-15', forecast: false, card: 'news-web-apps',       market: { web: 0.1 } },
  { id: 'containers',     at: '2013-03-20', forecast: false, card: 'news-containers',     market: { devops: 0.1 }, opens: ['containers'] },
  { id: 'react',          at: '2013-05-29', forecast: false, card: 'news-react',          market: { web: 0.05 } },
  { id: 'bitcoin',        at: '2013-11-28', forecast: false, card: 'news-bitcoin' },
  { id: 'machine-learning', at: '2014-02-10', forecast: false, card: 'news-machine-learning', market: { data: 0.15 } },
  { id: 'heartbleed',     at: '2014-04-08', forecast: false, card: 'news-heartbleed',     market: { security: 0.05 } },
  { id: 'swift',          at: '2014-06-02', forecast: false, card: 'news-swift',          market: { mobile: 0.05 } },

  // ── chapter 2 · Stack Overflow ──
  { id: 'ram-16',         at: '2014-09-15', forecast: false, card: 'news-ram-16' },
  { id: 'kubernetes-one', at: '2015-07-21', forecast: false, card: 'news-kubernetes-one', market: { devops: 0.1 } },
  { id: 'nvme',           at: '2015-10-15', forecast: false, card: 'news-nvme' },
  { id: 'framework-fatigue', at: '2015-11-10', forecast: false, card: 'news-framework-fatigue' },
  { id: 'go-champion',    at: '2016-03-15', forecast: false, card: 'news-go-champion',    market: { data: 0.15 } },

  // ── chapter 3 · Merge Request ──
  { id: 'many-cores',     at: '2017-03-02', forecast: false, card: 'news-many-cores' },
  { id: 'mining',         at: '2017-06-15', forecast: false, card: 'news-mining',         prices: { gpu: 1.6, ram: 1.3 }, until: '2018-06' },
  { id: 'bitcoin-peak',   at: '2017-12-15', forecast: false, card: 'news-bitcoin-peak' },
  { id: 'meltdown',       at: '2018-01-04', forecast: false, card: 'news-meltdown',       market: { security: 0.1 } },
  { id: 'privacy-rules',  at: '2018-05-25', forecast: false, card: 'news-privacy-rules',  market: { security: 0.1 } },
  { id: 'crypto-crash',   at: '2018-06-20', forecast: false, card: 'news-crypto-crash' },
  { id: 'kubernetes',     at: '2019-05-20', forecast: false, card: 'news-kubernetes',     market: { devops: 0.15 } },

  // ── chapter 4 · Work From Home ──
  { id: 'pandemic',       at: '2020-03-16', forecast: false, card: 'news-pandemic',       remote: 0.9, shock: 'pandemic', opens: ['remote'] },
  { id: 'remote-boom',    at: '2020-10-01', forecast: false, card: 'news-remote-boom',    market: { web: 0.1, devops: 0.1 }, remote: 0.6 },
  { id: 'arm-laptops',    at: '2020-11-17', forecast: false, card: 'news-arm-laptops' },
  { id: 'chip-shortage',  at: '2021-02-15', forecast: false, card: 'news-chip-shortage',  prices: { gpu: 1.8 }, until: '2022-06' },
  { id: 'log4shell',      at: '2021-12-10', forecast: false, card: 'news-log4shell',      market: { security: 0.1 } },
  { id: 'hybrid',         at: '2022-04-01', forecast: false, card: 'news-hybrid',         remote: 0.4 },
  { id: 'prices-rise',    at: '2022-06-15', forecast: false, card: 'news-prices-rise' },
  { id: 'layoffs-start',  at: '2022-11-10', forecast: false, card: 'news-layoffs-start',  shock: 'layoffs', juniors: -0.1 },
  { id: 'chatgpt',        at: '2022-11-30', forecast: false, card: 'news-chatgpt',        market: { ai: 0.2 }, opens: ['ai'] },

  // ── chapter 5 · The AI Era ──
  { id: 'layoffs-2023',   at: '2023-01-20', forecast: false, card: 'news-layoffs-2023',   market: { web: -0.1 }, juniors: -0.25, remote: 0.3 },
  { id: 'ai-editors',     at: '2023-03-14', forecast: false, card: 'news-ai-editors',     market: { ai: 0.3, data: 0.2 } },
  { id: 'ai-gpus',        at: '2024-02-21', forecast: false, card: 'news-ai-gpus',        market: { ai: 0.2, data: 0.2 }, prices: { gpu: 1.3 }, until: '2025-12' },
  { id: 'local-ai',       at: '2024-06-12', forecast: false, card: 'news-local-ai' },
  { id: 'bad-update',     at: '2024-07-19', forecast: false, card: 'news-bad-update',     market: { security: 0.05 } },
  { id: 'vibe-coding',    at: '2025-02-06', forecast: false, card: 'news-vibe-coding',    market: { ai: 0.2 } },
  { id: 'ai-agents',      at: '2025-05-22', forecast: false, card: 'news-ai-agents',      market: { ai: 0.2, web: -0.1 }, opens: ['agents'] },
  { id: 'memory-prices',  at: '2025-11-15', forecast: false, card: 'news-memory-prices',  prices: { ram: 1.8, gpu: 1.2, storage: 1.3 }, until: '2026-12' },
  { id: 'four-day-debate', at: '2026-04-15', forecast: false, card: 'news-four-day-debate' },
  { id: 'agent-teams',    at: '2027-03-10', forecast: true,  card: 'news-agent-teams',    market: { lead: 0.15, fund: 0.1, product: 0.1 }, juniors: 0.1 },

  // ── chapter 6 · The Long Game (invented) ──
  { id: 'four-day-week',  at: '2028-04-03', forecast: true,  card: 'news-four-day-week',  opens: ['fourday'] },
  { id: 'home-robots',    at: '2029-09-14', forecast: true,  card: 'news-home-robots',    opens: ['robot'] },
  { id: 'ar-glasses',     at: '2030-10-07', forecast: true,  card: 'news-ar-glasses',     opens: ['ar-glasses'] },
  { id: 'plain-language', at: '2031-05-12', forecast: true,  card: 'news-plain-language', market: { fund: 0.15, web: -0.1, ai: 0.1 } },
  { id: 'sunny-cloud',    at: '2032-08-20', forecast: true,  card: 'news-sunny-cloud',    market: { devops: 0.05 } },
  { id: 'ai-rules',       at: '2033-02-01', forecast: true,  card: 'news-ai-rules',       market: { security: 0.25 } },
  { id: 'ai-tutors',      at: '2034-09-01', forecast: true,  card: 'news-ai-tutors',      opens: ['tutor'] },

  // ── chapter 7 · Legacy (invented) ──
  { id: 'green-computing', at: '2037-04-22', forecast: true, card: 'news-green-computing' },
  { id: 'tiny-machines',  at: '2039-06-10', forecast: true,  card: 'news-tiny-machines' },
  { id: 'self-driving',   at: '2040-09-01', forecast: true,  card: 'news-self-driving' },
  { id: 'moon-base',      at: '2041-07-20', forecast: true,  card: 'news-moon-base' }
];

// a rate a year; 2022–2023 the real jump, then calm (Medium shows 2 % a year flat, Easy none: DIFFICULTY in constants.js)
const INFLATION = {
  2010: 0.012, 2011: 0.030, 2012: 0.009, 2013: 0.000, 2014: -0.002, 2015: 0.000, 2016: 0.010, 2017: 0.018,
  2018: 0.020, 2019: 0.018, 2020: 0.005, 2021: 0.022, 2022: 0.084, 2023: 0.085, 2024: 0.028, 2025: 0.020,
  2026: 0.020, 2027: 0.020
};
