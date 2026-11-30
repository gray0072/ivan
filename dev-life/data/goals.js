'use strict';

// Dev Life — data/goals.js: the Life Dreams, the chapter goals, the wheel of life's sectors and the achievements
// (SPEC.md › Goals). The wheel's sector ids are the contract (S.goals.wheel). Texts go through tr() (the `timeline`
// sections of the language tables). Read by sim/goals.js (S5·A: the progress, done or missed, the stars, the album),
// ui/tabs/goals.js and the reports. Owner: the integrator in session 1 (the wheel), session 4 · track B after.
//
// WHEEL = [{ id, name, icon }] — eight sectors 0..10 (S.goals.wheel[id])
// DREAMS = [{ id, name, icon, kind: 'career' | 'health' | 'life', text: how it is measured (one plain sentence),
//   progress: a value to show against `target` — a condition's left side (a dotted path into S or a $derived value,
//   spec/contracts.md › Conditions) or a metric id (a plain word, below) sim/goals.js computes, target: a number,
//   done: [conditions] (optional: when it is fulfilled; without it, progress ≥ target), until: an age (optional: not
//   fulfilled by that birthday → "not this time") }]
//   ids (the contract, S.goals.dreams): lead35, home, family, marathon, dream-pc, cushion, talk, app, abroad, teach,
//   freedom, no-burnout
// CHAPTER_GOALS = [{ id, chapter: 1..7, kind: 'career' | 'health' | 'life', name, test: [conditions] | a metric id,
//   target (with a metric: the value to reach; a `keep` metric is missed when it breaks), alt: an id used instead when
//   `altIf` holds (checked on the chapter's first day and again each birthday until it is done), altIf: [conditions],
//   helps: a text shown when missed }] — an `alt` goal has chapter and kind of the one it replaces and `isAlt: true`
// ACHIEVEMENTS = [{ id, name, text, icon, test: [conditions] (checked at the month's start) | metric + target |
//   by: [card ids] (given by fx.achieve of those cards; `by: 'assembly'` — ui/assembly.js / the computer sim; `by: 'kids'` —
//   sim/kids.js) }]
//
// CONTRACT: the formats above add `text`, `done`, `until` (dreams), `target`, `isAlt` (goals) and `test`, `metric`,
// `target`, `by` (achievements) to spec/contracts.md › 9. The metric ids sim/goals.js (S5·A) computes:
//   title-rank     the job title's step: intern 1, junior 2, middle 3, senior 4, lead / architect / staff / manager 5,
//                  head 6, cto 7 (freelancer, founder, teacher: by their own path)
//   home-owned     0..1: the down payment saved as a share of the cheapest own home of the year; 1 = an own home
//   abroad-months  months lived abroad (home.abroad set)
//   marathon-km    the longest run in the last year in km (from running hours: 1 h ≈ 9 km at Fitness 60)
//   pc-perf        the main machine's lowest of build, multi, load, gfx (1 = the year's need)
//   cushion-months (cash + savings + fund) ÷ the last 3 months' average spending
//   talks          talks given (career.talks.length + flags.talk)
//   app-users      users of the own app (career.side.kind 'app')
//   mentees        people taught: a junior mentored, a course taught, a young one's PC built together
//   freedom        the savings (cash + savings + fund, not the home) × 0.04 ÷ a year's spending (1 = the investments pay for the life)
//   burnouts       burnout events in the life
//   offer-at-graduation  1 when the bachelor's diploma comes with a job (S.job) or an offer in hand
//   rest-in-sessions     the lowest Rest during the exam sessions of chapter 1 (missed below 50)
//   pc-built       machines assembled by the hero (computer.machines[].built)
//   sport-months   the longest run of months with the same sport ≥ 2 h a week (body.sports)
//   burnouts-chapter     burnout events in the current chapter (missed at the first)
//   good-reviews-remote  reviews ≥ "good" while the job is remote or hybrid
//   fitness-lockdown     the lowest Fitness from 2020-03 to 2021-06 (missed below 50)
//   home-door      1 when the home has a study with a door (HOMES[].door)
//   checkups-chapter     a check-up in every year of the chapter, acted on (body.checkup each year)
//   life-dream     dreams of the kind 'life' fulfilled
//   path-step      the step of the hero's own path from 2028 (CTO, founder, teacher, architect, part-time): 1..3
//   kids-70-months / friends-70-months   the longest run of months with the lowest kid's bond / Friends ≥ 70
//   fitness-at-50  Fitness on the 50th birthday
//   salaries · words-opened · codex-opened · chapter-full · dreams-done · max-skill · green-weeks ·
//   friend-birthdays · mortgage-paid · nights-8h  — the achievements' counters (S.goals.records)

const WHEEL = [
  { id: 'career',  name: 'Career',        icon: '💼' },
  { id: 'money',   name: 'Money',         icon: '💰' },
  { id: 'health',  name: 'Health',        icon: '❤️' },
  { id: 'mind',    name: 'Mind',          icon: '🧘' },
  { id: 'love',    name: 'Love & Family', icon: '💞' },
  { id: 'friends', name: 'Friends',       icon: '🤝' },
  { id: 'growth',  name: 'Growth',        icon: '📚' },
  { id: 'home',    name: 'Home',          icon: '🏠' }
];
const WHEEL_IDS = WHEEL.map((w) => w.id);

// the twelve Life Dreams: three are picked at the start (changeable once per chapter)
const DREAMS = [
  { id: 'lead35', name: 'Lead by 35', icon: '🧭', kind: 'career',
    text: 'Lead a team before your 35th birthday.',
    progress: 'title-rank', target: 5, until: 35 },
  { id: 'home', name: 'Your own home', icon: '🏠', kind: 'life',
    text: 'Save the first part and buy a flat or a house of your own.',
    progress: 'home-owned', target: 1 },
  { id: 'family', name: 'A family with kids', icon: '👪', kind: 'life',
    text: 'Share your life with a partner and have at least one child.',
    progress: '$kids', target: 1, done: [['$has', 'partner'], ['$kids', '>=', 1]] },
  { id: 'marathon', name: 'Run a marathon', icon: '🏃', kind: 'health',
    text: 'Train for months and finish a 42 km race.',
    progress: 'marathon-km', target: 42, done: [['flags.marathon', '==', true]] },
  { id: 'dream-pc', name: 'The dream PC', icon: '🖥️', kind: 'life',
    text: 'Build a PC twice as strong as the year needs, with your own hands.',
    progress: 'pc-perf', target: 2 },
  { id: 'cushion', name: "A year's cushion", icon: '🛟', kind: 'life',
    text: 'Keep a full year of spending saved.',
    progress: 'cushion-months', target: 12 },
  { id: 'talk', name: 'Speak at a conference', icon: '🎤', kind: 'career',
    text: 'Stand on a stage and share what you know.',
    progress: 'talks', target: 1 },
  { id: 'app', name: 'Launch your own app', icon: '📱', kind: 'career',
    text: 'Build your own app and get your first thousand users.',
    progress: 'app-users', target: 1000 },
  { id: 'abroad', name: 'Live abroad', icon: '✈️', kind: 'life',
    text: 'Live and work in another country for at least a year.',
    progress: 'abroad-months', target: 12 },
  { id: 'teach', name: 'Teach others', icon: '🧑‍🏫', kind: 'career',
    text: 'Help three people learn the trade: a junior, students or a young one.',
    progress: 'mentees', target: 3 },
  { id: 'freedom', name: 'Financial freedom by 50', icon: '🌴', kind: 'life',
    text: 'By 50, your savings and funds can pay for your life.',
    progress: 'freedom', target: 1, until: 50 },
  { id: 'no-burnout', name: 'Never burn out', icon: '🔥', kind: 'health',
    text: 'Reach your 50th birthday without a single burnout.',
    progress: 'burnouts', target: 0, until: 50 }
];

// three goals a chapter, one of each kind (spec/timeline.md); an alt replaces its goal when the life took another road
const CHAPTER_GOALS = [
  // chapter 1 · Hello, World
  { id: 'c1-offer', chapter: 1, kind: 'career', name: 'Graduate with a job offer in hand',
    test: 'offer-at-graduation', target: 1,
    helps: 'An internship in the 3rd year and a talk at career day make offers likely.' },
  { id: 'c1-rest', chapter: 1, kind: 'health', name: 'Keep Rest above 50 through every exam session',
    test: 'rest-in-sessions', target: 50,
    helps: 'Steady study during the term means fewer nights awake before exams.' },
  { id: 'c1-first-pc', chapter: 1, kind: 'life', name: 'Build your first PC',
    test: 'pc-built', target: 1,
    helps: 'Put a little aside every month: the first PC costs about 9 000.' },

  // chapter 2 · Stack Overflow
  { id: 'c2-middle', chapter: 2, kind: 'career', name: 'Become Middle',
    test: [['$title', 'in', ['middle', 'senior', 'lead', 'architect', 'staff', 'manager', 'head', 'cto']]],
    helps: 'Learn the job\'s main skill to 5 and ask for a promotion at a good review.' },
  { id: 'c2-sport', chapter: 2, kind: 'health', name: 'Find a sport you keep for a year',
    test: 'sport-months', target: 12,
    helps: 'Two hours a week of one sport, every week, is enough.' },
  { id: 'c2-conference', chapter: 2, kind: 'life', name: 'Go to your first conference',
    test: [['flags.conference', '==', true]],
    helps: 'Say yes to the next conference invitation.' },

  // chapter 3 · Merge Request
  { id: 'c3-senior', chapter: 3, kind: 'career', name: 'Become Senior',
    test: [['$title', 'in', ['senior', 'lead', 'architect', 'staff', 'manager', 'head', 'cto']]],
    helps: 'Senior jobs want 7 in the main skill and good reviews.' },
  { id: 'c3-no-burnout', chapter: 3, kind: 'health', name: 'No burnout through the chapter',
    test: 'burnouts-chapter', target: 0,
    helps: 'Sleep, sport and fewer overtime hours keep Calm and Rest up.' },
  { id: 'c3-together', chapter: 3, kind: 'life', name: 'Move in together',
    test: [['$partnerStage', 'in', ['living', 'engaged', 'married']]],
    alt: 'c3-own-place', altIf: [['$not', 'partner']],
    helps: 'Time together keeps Love high; then a bigger home is the next step.' },
  { id: 'c3-own-place', chapter: 3, kind: 'life', name: 'A home of your own', isAlt: true,
    test: [['home.id', '!in', ['dorm', 'parents', 'shared-flat', 'rented-room']]],
    helps: 'A studio or a flat just for you is enough.' },

  // chapter 4 · Work From Home
  { id: 'c4-remote', chapter: 4, kind: 'career', name: 'Work well from home: two good reviews',
    test: 'good-reviews-remote', target: 2,
    helps: 'A good desk, a headset and a quiet room make work from home go well.' },
  { id: 'c4-fitness', chapter: 4, kind: 'health', name: 'Keep Fitness above 50 in the lockdowns',
    test: 'fitness-lockdown', target: 50,
    helps: 'With the gyms closed, runs and home workouts keep you fit.' },
  { id: 'c4-home-office', chapter: 4, kind: 'life', name: 'A home office with a door',
    test: 'home-door', target: 1,
    alt: 'c4-wedding', altIf: [['$partnerStage', 'in', ['living', 'engaged', 'married']]],
    helps: 'A home with an extra room gives you a study with a door.' },
  { id: 'c4-wedding', chapter: 4, kind: 'life', name: 'A wedding', isAlt: true,
    test: [['$partnerStage', '==', 'married']],
    helps: 'A small wedding is as happy as a big one, and much cheaper.' },

  // chapter 5 · The AI Era
  { id: 'c5-ai', chapter: 5, kind: 'career', name: 'Reach AI tools 5 and keep a job you like',
    test: [['$skill.ai', '>=', 5], ['$employed', '==', true]],
    helps: 'An hour a day with the AI tools at work grows the skill fast.' },
  { id: 'c5-checkup', chapter: 5, kind: 'health', name: 'A check-up every year, and act on it',
    test: 'checkups-chapter', target: 5,
    helps: 'Say yes to the yearly check-up card.' },
  { id: 'c5-child', chapter: 5, kind: 'life', name: 'A first child',
    test: [['$kids', '>=', 1]],
    alt: 'c5-life-dream', altIf: [['$not', 'partner']],
    helps: 'A child is a decision you make together, when you both feel ready.' },
  { id: 'c5-life-dream', chapter: 5, kind: 'life', name: 'A life dream come true', isAlt: true,
    test: 'life-dream', target: 1,
    helps: 'Pick a life dream in 🎯 Goals, like your own home or living abroad.' },

  // chapter 6 · The Long Game
  { id: 'c6-path', chapter: 6, kind: 'career', name: 'Your own path: reach its middle',
    test: 'path-step', target: 2,
    helps: 'Choose one path (lead, founder, teacher, architect) and stay on it.' },
  { id: 'c6-sport-ten', chapter: 6, kind: 'health', name: 'Ten years of a sport',
    test: 'sport-months', target: 120,
    helps: 'Any sport counts, from any start, if you keep it every week.' },
  { id: 'c6-kids-time', chapter: 6, kind: 'life', name: 'Time for the kids: Kids above 70 for a year',
    test: 'kids-70-months', target: 12,
    alt: 'c6-friends-time', altIf: [['$kids', '==', 0]],
    helps: 'An hour of family time every evening keeps the bond strong.' },
  { id: 'c6-friends-time', chapter: 6, kind: 'life', name: 'Friends above 70 for a year', isAlt: true,
    test: 'friends-70-months', target: 12,
    helps: 'A free evening a week with friends keeps the circle warm.' },

  // chapter 7 · Legacy
  { id: 'c7-top', chapter: 7, kind: 'career', name: 'Reach the top of your path',
    test: 'path-step', target: 3,
    helps: 'The top of a path needs Leadership and years of good reviews.' },
  { id: 'c7-fit-50', chapter: 7, kind: 'health', name: 'Fit at 50: Fitness 60 on the birthday',
    test: 'fitness-at-50', target: 60,
    helps: 'Sport three times a week and home cooking keep you fit at 50.' },
  { id: 'c7-young-pc', chapter: 7, kind: 'life', name: 'Build a PC with a young one',
    test: [['flags.youngPc', '==', true]],
    helps: 'Say yes when a young one asks to build a computer together.' }
];

// small and kind: never for a loss, never for a number that shames
const ACHIEVEMENTS = [
  // the life's firsts
  { id: 'first-stipend', name: 'First stipend', icon: '🎓', text: 'The university paid you for good grades.',
    test: [['uni.stipend.level', 'in', ['base', 'increased', 'named']]] },
  { id: 'first-pc', name: 'Your own PC', icon: '🖥️', text: 'You built your first computer from parts.', metric: 'pc-built', target: 1 },
  { id: 'honours', name: 'With honours', icon: '🏅', text: 'A diploma with honours.', test: [['uni.diploma.honours', '==', true]] },
  { id: 'first-salary', name: 'First salary', icon: '💰', text: 'The first salary of your first real job.', metric: 'salaries', target: 1 },
  { id: 'first-conference', name: 'First conference', icon: '🎟️', text: 'You went to your first conference.', by: ['conference-trip'] },
  { id: 'cat-person', name: 'A cat at home', icon: '🐈', text: 'A cat moved in with you.', by: ['adopt-cat'] },
  { id: 'wedding', name: 'Just married', icon: '💍', text: 'You said "yes".', by: ['wedding-plans'] },
  { id: 'first-word', name: 'The first word', icon: '👶', text: 'Your child said the first word.', by: ['first-word'] },

  // skill and craft
  { id: 'no-hint-build', name: 'No hints needed', icon: '🔧', text: 'You built a PC without opening a single hint.', by: 'assembly' },
  { id: 'young-pc', name: 'Passing it on', icon: '🧒', text: 'You built a first PC together with a young one.', by: 'assembly' },
  { id: 'hackathon-win', name: 'Hackathon winner', icon: '🏆', text: 'Your team won a hackathon.', by: ['hackathon-city'] },
  { id: 'speaker', name: 'On the stage', icon: '🎤', text: 'You gave your first talk.', by: ['talk-invite'] },
  { id: 'open-source-star', name: 'Open-source star', icon: '⭐', text: 'Thousands of people use your free project.', by: ['open-source-noticed'] },
  { id: 'mentor', name: 'Mentor', icon: '🤝', text: 'You helped a junior grow.', by: ['junior-asks-mentor'] },
  { id: 'teacher', name: 'Teacher', icon: '🧑‍🏫', text: 'You taught a course at your old university.', by: ['teach-course'] },
  { id: 'guru', name: 'Guru', icon: '🧠', text: 'One skill reached the top level, 10.', metric: 'max-skill', target: 10 },
  { id: 'english-7', name: 'Fluent', icon: '🗣️', text: 'English at 7: the whole world of docs is open.', test: [['$skill.english', '>=', 7]] },
  { id: 'words-100', name: 'A hundred words', icon: '📖', text: 'You opened 100 words in the Dictionary.', metric: 'words-opened', target: 100 },
  { id: 'codex-all', name: 'Hardware scholar', icon: '📘', text: 'Every card of the Hardware Codex opened.', metric: 'codex-opened', target: 38 },

  // careful and wise
  { id: 'backup-saved', name: 'Saved by the backup', icon: '💾', text: 'You backed up before the disk died.', by: ['disk-dies-backup'] },
  { id: 'ups-saved', name: 'Saved by the battery', icon: '🔌', text: 'The power went out, and your work stayed.', by: ['power-cut-ups'] },
  { id: 'phishing-spotted', name: 'Not fooled', icon: '🛡️', text: 'You spotted a fake e-mail.', by: ['phishing-mail'] },
  { id: 'good-chair', name: 'A chair for your back', icon: '🪑', text: 'You bought a good chair. Your back says thank you.',
    test: [['desk.items.chair', 'in', ['ergonomic-chair', 'top-ergonomic-chair']]] },
  { id: 'cushion-3', name: 'A soft landing', icon: '🛟', text: 'Three months of spending saved.', metric: 'cushion-months', target: 3 },
  { id: 'mortgage-free', name: 'All yours', icon: '🔑', text: 'The home loan is paid off.', metric: 'mortgage-paid', target: 1 },

  // body and mind
  { id: 'real-vacation', name: 'A real vacation', icon: '🏖️', text: 'A whole week away, with no work at all.', by: ['summer-vacation'] },
  { id: 'marathon', name: 'Marathon finisher', icon: '🏅', text: 'You ran 42 km.', by: ['marathon-day'] },
  { id: 'sport-ten', name: 'Ten years of sport', icon: '🏃', text: 'The same sport, every week, for ten years.', metric: 'sport-months', target: 120 },
  { id: 'sleep-month', name: 'Well rested', icon: '😴', text: 'A month of good nights in a row.', metric: 'nights-8h', target: 30 },
  { id: 'green-week', name: 'A green week', icon: '🌈', text: 'Every meter above 70 for a whole week.', metric: 'green-weeks', target: 1 },

  // people
  { id: 'friend-birthdays', name: 'A friend you can count on', icon: '🎂', text: "You never skipped a friend's birthday.", metric: 'friend-birthdays', target: 10 },
  { id: 'parents-helper', name: 'There for your parents', icon: '🧓', text: 'You helped your parents when they needed it.',
    by: ['parents-garden', 'parents-hospital'] },
  // given by sim/kids.js when the first child leaves home (session 8)
  { id: 'raised-child', name: 'Raised a child', icon: '🧸', text: 'Your first child grew up and set off into a life of their own.', by: 'kids' },

  // the long road
  { id: 'full-chapter', name: 'A full chapter', icon: '⭐', text: 'All three goals of a chapter reached.', metric: 'chapter-full', target: 1 },
  { id: 'dream-done', name: 'A dream come true', icon: '🎯', text: 'One of your Life Dreams came true.', metric: 'dreams-done', target: 1 },
  { id: 'fifty', name: 'Fifty!', icon: '🎉', text: 'Half a century, and a story to tell.', test: [['$age', '>=', 50]] }
];
