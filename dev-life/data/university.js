'use strict';

// Dev Life — data/university.js: the university of chapter 1 (spec/university.md) as data — the calendar of a year,
// the subjects by year, the electives, the stipend's levels, the student jobs, the clubs, the internships, the thesis'
// directions. The rules that use them are in sim/university.js, the numbers (pay rates, chances) in constants.js ›
// university. Names go through tr() (the `university` sections of the language tables). Owner: session 2 · track A;
// the integrator wrote the first year's subject ids (sim/state.js starts a life with years[1].subjects).
//
// UNI.calendar — the phases of a study year by date: [{ phase: 'term' | 'session' | 'holiday' | 'summer',
//   term: 'autumn' | 'spring' | null, from: 'MM-DD', to: 'MM-DD' }] (a phase may run over New Year: from > to)
// UNI.years[n] = { classesH: hours of classes on a weekday, subjects: [ids from September], spring: [ids added in
//   February], electives: 0 | 2 (picked at the year's start), electiveRun: the electives' run, thesis: bool (the year
//   ends with the defence instead of the June exams), master: bool } — years 5 and 6 are the optional master's
// UNI.subjects[id] = { name, skills: { fund: 1, hardware: 0.5 } (XP shares as progress grows), session: 'jan' | 'jun',
//   term: 'autumn' (September → the January exam) | 'year' (September → June) | 'spring' (February → June),
//   hardness: 0..1 (≥ UNI_ADMIT.hardness: a strict teacher who wants the classes attended), elective: bool,
//   project: bool (a course project: goes into the portfolio when passed) }
// UNI.electives — the ids of the electives, offered in the 3rd and 4th years (each taken once)
// UNI.stipend = { none, social, base, increased, named } kr a month, 2010 money (sim/money.js pays it)
// UNI.jobs = [{ id, name, icon, fromYear, minAvg, needs: [conditions], pay: kr a month (2010 money, as received) or
//   [min, max] for gigs, hoursWeek, when: 'evenings' | 'weekends' | 'any' | 'between' | 'side', hours: { weekday,
//   weekend } (the routine's work hours a day), summer: bool (a full-time summer version exists), gives: { meter: points
//   an hour, xp: { skill: XP an hour } }, winter: { meter: points an hour in Nov–Mar }, reference: bool (counts for the
//   internship), paper: bool (the lab: a chance of a published student paper) }]
// UNI.clubs = [{ id, name, icon, evening: dow 0..6, gives: fx of one evening }]
// UNI.internships = [{ id, name, company (a proper name, not translated) | null, pay: kr a month before tax (2010 money) }]
// UNI.thesisTopics = [{ id, name, skill }] · UNI.supervisors = [{ id, name }]

const UNI = {
  calendar: [
    { phase: 'term',    term: 'autumn', from: '09-01', to: '12-22' },
    { phase: 'holiday', term: 'autumn', from: '12-23', to: '01-09' },
    { phase: 'session', term: 'autumn', from: '01-10', to: '01-31' },
    { phase: 'holiday', term: 'spring', from: '02-01', to: '02-14' },
    { phase: 'term',    term: 'spring', from: '02-15', to: '05-31' },
    { phase: 'session', term: 'spring', from: '06-01', to: '06-25' },
    { phase: 'summer',  term: 'spring', from: '06-26', to: '08-31' }
  ],
  years: {
    1: { classesH: 6,   subjects: ['prog-basics', 'calculus', 'linear-algebra', 'discrete', 'architecture', 'english'], spring: ['prog-c'], electives: 0 },
    2: { classesH: 5.5, subjects: ['algorithms', 'oop', 'functional', 'os', 'databases', 'probability'], spring: ['project-2'], electives: 0 },
    3: { classesH: 5,   subjects: ['networks', 'software-eng', 'security', 'web-dev'], spring: ['project-3'], electives: 2, electiveRun: 'year' },
    4: { classesH: 4,   subjects: ['distributed', 'project-mgmt'], spring: [], electives: 2, electiveRun: 'autumn', thesis: true },
    5: { classesH: 3,   subjects: ['adv-algorithms', 'research-methods', 'adv-systems', 'ml-advanced'], spring: ['research-project'], electives: 0, master: true },
    6: { classesH: 2,   subjects: ['research-seminar', 'industry-project'], spring: [], electives: 0, thesis: true, master: true }
  },
  subjects: {
    // the 1st year
    'prog-basics':    { name: 'Programming basics',    skills: { fund: 1 },                      session: 'jan', term: 'autumn', hardness: 0.4, elective: false },
    'calculus':       { name: 'Calculus',              skills: { fund: 0.6 },                    session: 'jan', term: 'autumn', hardness: 0.6, elective: false },
    'linear-algebra': { name: 'Linear algebra',        skills: { fund: 0.6, data: 0.2 },         session: 'jan', term: 'autumn', hardness: 0.5, elective: false },
    'discrete':       { name: 'Discrete maths',        skills: { fund: 1 },                      session: 'jun', term: 'year',   hardness: 0.5, elective: false },
    'architecture':   { name: 'Computer architecture', skills: { hardware: 1 },                  session: 'jun', term: 'year',   hardness: 0.5, elective: false },
    'english':        { name: 'English',               skills: { english: 1 },                   session: 'jun', term: 'year',   hardness: 0.3, elective: false },
    'prog-c':         { name: 'Programming in C',      skills: { fund: 0.7, hardware: 0.3 },     session: 'jun', term: 'spring', hardness: 0.5, elective: false },
    // the 2nd year
    'algorithms':     { name: 'Algorithms & data structures', skills: { fund: 1 },               session: 'jan', term: 'autumn', hardness: 0.7, elective: false },
    'oop':            { name: 'Object-oriented programming', skills: { backend: 0.7, fund: 0.3 }, session: 'jan', term: 'autumn', hardness: 0.4, elective: false },
    'functional':     { name: 'Functional programming', skills: { fund: 0.8, backend: 0.2 },     session: 'jan', term: 'autumn', hardness: 0.5, elective: false },
    'os':             { name: 'Operating systems',     skills: { backend: 0.4, hardware: 0.3, devops: 0.3 }, session: 'jun', term: 'year', hardness: 0.6, elective: false },
    'databases':      { name: 'Databases',             skills: { db: 1 },                        session: 'jun', term: 'year',   hardness: 0.5, elective: false },
    'probability':    { name: 'Probability & statistics', skills: { data: 0.6, fund: 0.4 },      session: 'jun', term: 'year',   hardness: 0.6, elective: false },
    'project-2':      { name: 'Course project: a small game or a database app', skills: { gamedev: 0.4, db: 0.4, fund: 0.2 }, session: 'jun', term: 'spring', hardness: 0.3, elective: false, project: true },
    // the 3rd year
    'networks':       { name: 'Networks',              skills: { backend: 0.5, devops: 0.5 },    session: 'jan', term: 'autumn', hardness: 0.6, elective: false },
    'software-eng':   { name: 'Software engineering',  skills: { backend: 0.4, comm: 0.3, product: 0.3 }, session: 'jan', term: 'autumn', hardness: 0.4, elective: false },
    'security':       { name: 'Security basics',       skills: { security: 1 },                  session: 'jan', term: 'autumn', hardness: 0.5, elective: false },
    'web-dev':        { name: 'Web development',       skills: { web: 1 },                       session: 'jun', term: 'year',   hardness: 0.4, elective: false },
    'project-3':      { name: 'Team course project: a web or mobile app', skills: { web: 0.5, comm: 0.3, mobile: 0.2 }, session: 'jun', term: 'spring', hardness: 0.3, elective: false, project: true },
    // the 4th year
    'distributed':    { name: 'Distributed systems',   skills: { devops: 0.6, backend: 0.4 },    session: 'jan', term: 'autumn', hardness: 0.6, elective: false },
    'project-mgmt':   { name: 'Project management',    skills: { product: 0.6, lead: 0.2, comm: 0.2 }, session: 'jan', term: 'autumn', hardness: 0.3, elective: false },
    // the electives (the 3rd and the 4th years; their run and session follow the year's electiveRun)
    'el-mobile':      { name: 'Mobile development',    skills: { mobile: 1 },                    session: 'jun', term: 'year',   hardness: 0.4, elective: true },
    'el-ml':          { name: 'Machine learning',      skills: { data: 1 },                      session: 'jun', term: 'year',   hardness: 0.6, elective: true },
    'el-graphics':    { name: 'Computer graphics',     skills: { gamedev: 0.6, fund: 0.4 },      session: 'jun', term: 'year',   hardness: 0.6, elective: true },
    'el-embedded':    { name: 'Embedded systems',      skills: { hardware: 1 },                  session: 'jun', term: 'year',   hardness: 0.5, elective: true },
    'el-gamedev':     { name: 'Game development',      skills: { gamedev: 1 },                   session: 'jun', term: 'year',   hardness: 0.4, elective: true },
    'el-cloud':       { name: 'Cloud computing',       skills: { devops: 1 },                    session: 'jun', term: 'year',   hardness: 0.5, elective: true },
    'el-crypto':      { name: 'Applied cryptography',  skills: { security: 0.7, fund: 0.3 },     session: 'jun', term: 'year',   hardness: 0.7, elective: true },
    // the master's (years 5 and 6)
    'adv-algorithms': { name: 'Advanced algorithms',   skills: { fund: 1 },                      session: 'jan', term: 'autumn', hardness: 0.7, elective: false },
    'research-methods': { name: 'Research methods',    skills: { data: 0.5, comm: 0.5 },         session: 'jan', term: 'autumn', hardness: 0.4, elective: false },
    'adv-systems':    { name: 'Advanced systems',      skills: { backend: 0.5, devops: 0.5 },    session: 'jun', term: 'year',   hardness: 0.6, elective: false },
    'ml-advanced':    { name: 'Deep learning',         skills: { data: 1 },                      session: 'jun', term: 'year',   hardness: 0.7, elective: false },
    'research-project': { name: 'Research project',    skills: { data: 0.4, backend: 0.3, comm: 0.3 }, session: 'jun', term: 'spring', hardness: 0.4, elective: false, project: true },
    'research-seminar': { name: 'Research seminar',    skills: { comm: 0.5, data: 0.5 },         session: 'jan', term: 'autumn', hardness: 0.4, elective: false },
    'industry-project': { name: 'Industry project',    skills: { backend: 0.4, product: 0.3, lead: 0.3 }, session: 'jan', term: 'autumn', hardness: 0.4, elective: false, project: true }
  },
  electives: ['el-mobile', 'el-ml', 'el-graphics', 'el-embedded', 'el-gamedev', 'el-cloud', 'el-crypto'],
  stipend: { none: 0, social: 1500, base: 1500, increased: 2250, named: 4500 },
  jobs: [
    { id: 'cafe',     name: 'Café / waiter',                 icon: '☕', fromYear: 1, minAvg: 0, needs: [], pay: 6000, hoursWeek: 15, when: 'evenings',
      hours: { weekday: 1.5, weekend: 4 }, summer: true, gives: { friends: 0.08, energy: -0.4, xp: { comm: 1.5 } } },
    { id: 'courier',  name: 'Courier on a bike',             icon: '🚲', fromYear: 1, minAvg: 0, needs: [], pay: 4800, hoursWeek: 12, when: 'any',
      hours: { weekday: 1.5, weekend: 2 }, summer: true, gives: { fitness: 0.25, health: 0.03, back: 0.05 }, winter: { rest: -0.15 } },
    { id: 'tutor',    name: 'Tutoring school kids in maths', icon: '📖', fromYear: 1, minAvg: 0, needs: [], pay: 3200, hoursWeek: 6, when: 'evenings',
      hours: { weekday: 1, weekend: 0.5 }, summer: false, gives: { mood: 0.03, xp: { fund: 2, comm: 1.5 } } },
    { id: 'helpdesk', name: "The university's IT help desk", icon: '🛠️', fromYear: 2, minAvg: 0, needs: [], pay: 4200, hoursWeek: 10, when: 'between',
      hours: { weekday: 2, weekend: 0 }, summer: true, gives: { xp: { hardware: 3, comm: 0.5 } }, reference: true },
    { id: 'websites', name: 'Small websites for local shops', icon: '🌐', fromYear: 2, minAvg: 0, needs: [['$skill.web', '>=', 2]], pay: [2000, 8000], hoursWeek: 11, when: 'side',
      hours: { weekday: 1, weekend: 3 }, summer: true, gives: { spark: 0.05, xp: { web: 3, comm: 0.5 } } },
    { id: 'tester',   name: 'Game tester',                   icon: '🎮', fromYear: 2, minAvg: 0, needs: [], pay: 3600, hoursWeek: 10, when: 'evenings',
      hours: { weekday: 1, weekend: 2.5 }, summer: true, gives: { spark: 0.2, mood: 0.05 } },
    { id: 'lab',      name: 'Lab assistant at the department', icon: '🔬', fromYear: 3, minAvg: 4.3, needs: [], pay: 2800, hoursWeek: 8, when: 'between',
      hours: { weekday: 1.5, weekend: 0.5 }, summer: false, gives: { spark: 0.05, xp: { data: 2.5, fund: 0.5 } }, paper: true }
  ],
  clubs: [
    { id: 'it-club', name: 'IT club',         icon: '💻', evening: 2, gives: { spark: 3, friends: 1, energy: -2, xp: { fund: 15, gamedev: 10 } } },
    { id: 'sports',  name: 'Sports club',     icon: '⚽', evening: 1, gives: { fitness: 3, health: 1, calm: 2, friends: 1, energy: -3 } },
    { id: 'music',   name: 'Music and drama', icon: '🎸', evening: 3, gives: { mood: 4, friends: 2, energy: -2 } },
    { id: 'debate',  name: 'Debate club',     icon: '🎤', evening: 0, gives: { calm: -1, friends: 1, energy: -2, xp: { comm: 30 } } }
  ],
  internships: [
    { id: 'bigtech',  name: "A big company's internship",        company: 'Nordbyte', pay: 20000 },
    { id: 'startup',  name: "A startup's internship",            company: 'Kodkraft', pay: 12000 },
    { id: 'research', name: "The department's research project", company: null,       pay: 0 }
  ],
  thesisTopics: [
    { id: 'web',      name: 'Web',                 skill: 'web' },
    { id: 'mobile',   name: 'Mobile apps',         skill: 'mobile' },
    { id: 'data',     name: 'Data',                skill: 'data' },
    { id: 'games',    name: 'Games',               skill: 'gamedev' },
    { id: 'systems',  name: 'Systems',             skill: 'backend' },
    { id: 'hardware', name: 'Hardware & embedded', skill: 'hardware' }
  ],
  supervisors: [
    { id: 'strict',  name: 'Strict and helpful' },
    { id: 'relaxed', name: 'Relaxed and busy' }
  ]
};
