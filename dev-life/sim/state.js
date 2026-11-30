'use strict';

// Dev Life — sim/state.js: the whole life, declared once (spec/contracts.md › The state). `S` is the running life as
// plain JSON — the clock, the hero, the meters, the routine, money, skills, the university or the job, the home, the
// computers and the desk, the people, the cards, the goals, this year's log, the random generator's state — so a save
// is JSON.stringify(S) and a resumed life goes on exactly as it would have. It never holds translated text: things are
// ids, the feed's lines are English keys with params. Every sim/ file reads and changes S; render/ and ui/ only read
// it (and call sim/ functions to act), except S.ui, which the screens write. State.newLife(opts) is the one factory
// of a life (game.js, the bot, the fixtures). Owner: the integrator — a track that needs a new field says so in its
// report and adds it in its own module's init under its own key, marked // CONTRACT:.

let S = null;

const State = {
  VERSION: 1,

  // a new life on the first day of university. opts (all optional): { seed, name, look, born: { y, m, d },
  // background: 'generous' | 'modest' | 'none', start: 'freshman', dreams: [3 dream ids], difficulty }
  newLife(opts) {
    const o = opts || {};
    const difficulty = DIFFICULTY[o.difficulty] ? o.difficulty : 'medium';
    const background = PARENTS_HELP[o.background] !== undefined ? o.background : 'modest';
    const seed = o.seed === undefined ? 1 : o.seed;
    const hour = Cal.hourOf(START_DATE.y, START_DATE.m, START_DATE.d, START_DATE.h);
    const born = o.born || DEFAULT_BIRTH;
    const skills = {};
    for (const id of SKILL_IDS) {
      const lvl = START_SKILLS[id] || 0;
      skills[id] = { lvl, xp: 0, best: lvl, used: null };
    }
    const year1 = (UNI.years[1] && UNI.years[1].subjects) || [];
    const laptop = MACHINES.find((m) => m.id === 'old-laptop-2006');

    return {
      v: State.VERSION,
      seed: Rng.seed(seed),
      rng: Rng.seed(seed),
      difficulty,
      difficultyLog: [{ from: hour, level: difficulty }],
      cheated: false,
      start: o.start || 'freshman',
      startedAt: o.startedAt || 0,   // the real time (ms) the player began this life: a newer life wins a cloud merge (0: a bot, an old save)

      // ── time (spec/contracts.md › Time) ──
      hour,                 // whole hours since 2010-01-01 00:00; the sim steps it by one
      frac: 0,              // 0..1 inside the hour: the screen's minutes (game.js), never read by the sim
      chapter: 1,

      // ── the hero ──
      hero: {
        name: o.name || 'Alex',
        born: { y: born.y, m: born.m, d: born.d },
        look: Object.assign({ body: 'a', skin: 2, hair: 'short', hairColor: 1, eyes: 0, beard: false }, o.look || {}),
        heightCm: START_HEIGHT_CM,
        weightKg: START_WEIGHT_KG,
        glasses: false
      },

      // ── the meters 0..100, higher is better (data/meters.js); love null without a partner ──
      meters: Object.assign({}, METER_START),
      body: {
        sleepDebt: 0,       // hours below the need, rolling
        burnout: 0,         // burnout risk 0..100 (the 🔥 above 50)
        lessonUntil: null,  // after a burnout: an hour until which the risk grows slower
        illness: null,      // { id: 'cold', from, until, treated: bool }
        sickDaysYear: 0,
        sports: {},         // kind → { since: hour, hoursYear } (Ten years of sport)
        checkup: null       // the last check-up's hour
      },
      // derived each hour by the sim for the screens (recomputable, never a source of truth)
      calc: { focus: 1, weightBand: 'ok', burnoutHot: false, weekly: {} },

      // what the hero does right now (the scene, the "now" line): set by the clock every hour
      // (+ trip: a vacation's place, added by Clock.now)
      now: { act: 'sleep', until: hour, place: 'home', vignette: null, detail: null },

      // ── the routine (spec/life.md › The routine): hours a day by activity, 0.5 steps, each plan sums to 24 ──
      routine: {
        plans: JSON.parse(JSON.stringify(ROUTINE_START)),
        choices: { method: 'free', uniShare: 1, sport: 'running', hobby: 'games', side: 'opensource' },
        preset: 'balanced',
        own: [null, null],  // two saved own presets: { name, plans }
        special: null       // { kind: 'vacation' | 'sick' | 'session' | 'newborn' | 'recovery', from, until, place (a vacation's:
                            // 'sea' | 'cabin' | 'home') }
      },

      // ── money: whole kronor; prices in data/ are 2010 money × money.priceIndex (spec/contracts.md › Money) ──
      money: {
        cash: START_SAVINGS,   // the account
        savings: 0,            // the savings account
        fund: 0,               // the index fund's value
        priceIndex: 1,         // inflation since 2010
        fixed: [],             // standing monthly lines: { id, kind, amount (this year's kr), ref }
        month: { ym: Cal.ym(hour), in: {}, out: {} },   // this month so far, by line id
        history: [],           // closed months, oldest first, at most 24: { ym, in, out, cash, worth }
        installments: [],      // { id, item, monthly, left }
        mortgage: null,        // { principal, rate, monthly, left, home }
        tight: false,          // "Money is tight": the cheapest life switched in
        shared: 'shared',      // with a partner: 'shared' | 'separate'
        gifts: {}              // chapter → true: the parents helped in a tight month
      },

      // ── skills (data/skills.js) ──
      skills,                  // id → { lvl 0..10, xp (inside the level), best, used: the last hour it was used }
      learn: { focus: [], owned: {}, certificates: [] },   // focus: the skill ids picked in 📚 (none: all of them, Skills.pool)

      // ── the university (spec/university.md) ──
      uni: {
        status: 'studying',    // 'studying' | 'leave' | 'graduated' | 'dropped' | 'evening' | 'master'
        degree: 'bachelor', year: 1, term: 'autumn', phase: 'term',   // phase: 'term' | 'session' | 'holiday' | 'summer'
        subjects: year1.map((id) => ({ id, progress: 0, attendance: 100, grade: null, tries: 0 })),
        debts: [],             // subject ids carried over
        grades: [],            // { id, grade: 5 | 4 | 3 | 0, term: '2010-autumn', try: 1 }
        avg: null,
        stipend: { level: background === 'none' ? 'social' : 'none', until: null },
        background,
        parentsHelp: PARENTS_HELP[background],   // a month now, 2010 money (−PARENTS_HELP_DROP each study year, sim/university.js)
        job: null,             // { id, hours: { weekday, weekend }, since }
        clubs: [], electives: [], projects: [], thesis: null, internship: null, exchange: null, contest: null,
        diploma: null          // { year, avg, honours }
      },

      // ── the job and the career (spec/career.md) ──
      job: null,               // an offer object once taken (spec/contracts.md › Offers; salary BEFORE tax) + { performance, since, nextReview }
      career: {
        history: [],           // past jobs: { title, kind, company, from, to, why }
        reputation: 5,
        portfolio: [],         // { kind: 'project' | 'thesis' | 'app' | 'opensource' | 'talk' | 'gig', id, hour }
        talks: [],
        openToOffers: false,
        offers: [],            // offers waiting (kept for a week)
        interview: null,       // { offer, round, impression, answers }
        raiseAsked: null,      // the year of the last raise talk
        side: null,            // the side project / freelance / startup running: { kind, progress, since, users, income }
        unemployed: null       // { since, benefit, until }
      },
      market: { demand: {}, juniors: 1, shocks: [], news: [] },   // the current values, from data/market.js

      // ── the home (spec/life.md › Home) ──
      home: {
        id: 'dorm', since: hour, comfort: 40, furniture: [],
        food: { fast: 0.4, cook: 0, canteen: 0.6, delivery: 0 },  // shares, sum 1
        coffee: 'none', helpers: [],                              // helpers: dishwasher, robot, cleaner …
        commute: { dist: 'campus', means: 'walk' },
        abroad: null
      },

      // ── the computers and the desk (spec/computer.md) ──
      computer: {
        machines: [{
          id: 'm1', model: laptop ? laptop.id : 'old-laptop-2006', kind: 'laptop', origin: 'parents', since: hour, built: false,
          parts: JSON.parse(JSON.stringify(laptop ? laptop.parts : {})),
          wear: { 'hdd-travelstar-160': 0.55 },                   // part id → 0..1 worn (reliability)
          perf: { build: 0.35, multi: 0.3, load: 0.25, gfx: 0.15, quiet: 0.5 }   // vs the year's need (1 = enough)
        }],
        main: 'm1',            // the machine at home
        orders: [],            // { id, parts: [ids], arrives: hour }
        boxes: [],             // delivered, not yet assembled: { id, parts: [ids], for: machine id | 'new' }
        assembly: null,        // { box, step, placed: { … }, hints: n, boots: n }
        backup: 'none',        // 'none' | 'external' | 'nas' | 'cloud'
        ups: false,
        mining: null
      },
      desk: {
        items: { desk: 'small-desk', chair: 'stool', monitor: null, arm: null, keyboard: null, mouse: null, lamp: 'ceiling-light', headphones: 'earbuds', webcam: null },
        extras: []             // plants and decor ids
      },

      // ── people (spec/life.md › People) ──
      people: {
        partner: null,         // { name, look, stage: 'dating' | 'together' | 'living' | 'engaged' | 'married', since, met: how, job: { field, salary (before tax), hours } }
        kids: [],              // { id, name, born: { y, m, d }, look, bond }
        friends: [{ id: 'max', name: 'Max', bond: 50, since: hour }],
        parents: { helped: {}, needs: null },
        pet: null,             // { kind: 'cat' | 'dog', name, since }
        looking: false,        // the dating setting
        mentor: null           // 'dana' | …
      },

      // ── cards and the feed (spec/contracts.md › Event cards) ──
      events: {
        open: null,            // the card on screen: an instance { iid, id, at, params, from }
        queue: [],             // instances waiting to open, in order
        later: [],             // { card, at: hour } scheduled by fx.queue
        seen: {},              // card id → times answered
        last: {},              // card id → the last hour it came
        feed: []               // the Life feed, newest last: { h, k, t, p, undo }
      },
      autopilot: { on: !!DIFFICULTY[difficulty].autopilot, rules: [] },

      // ── goals (SPEC.md › Goals) ──
      goals: {
        dreams: (o.dreams || []).slice(0, 3),
        dreamsSetChapter: 1,
        chapter: { n: 1, career: null, health: null, life: null },   // null | 'done' | 'missed'
        stars: 0,
        dreamsDone: [],
        achievements: [],
        album: [],             // one photo a year: { year, event, place, who: [] }
        wheel: { career: 2, money: 2, health: 7, mind: 6, love: 3, friends: 4, growth: 4, home: 3 },
        records: {}            // counters for the achievements and the Memoir
      },

      // ── this year's log (sim/yearlog.js); the past years live under their own key (devLife.life.v1.log) ──
      log: { from: hour, hours: {}, money: { in: 0, out: 0 }, sick: 0, cards: [], months: [] },

      flags: {},               // one-off story flags: { firstPc: true, … }
      ui: { tab: null, dict: null, shop: null },   // where the player was (written by ui/)
      nextId: 1
    };
  },

  // the next id for anything the life creates (card instances, offers, machines)
  id(prefix) { return (prefix || '') + (S.nextId++); },
  // the hero's age in whole years
  age(hour) { return Cal.age(S.hero.born, hour === undefined ? S.hour : hour); },
  // a deep copy (the bot's what-ifs, the birthday slot)
  clone(s) { return JSON.parse(JSON.stringify(s || S)); }
};
