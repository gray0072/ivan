'use strict';

// Dev Life — data/events.js: the event cards (spec/life.md › Events, spec/university.md › Student life): history,
// market, invitations, opportunities, mishaps, health, family and the student cards. Each card says when it may come
// (`when`), what it says and its choices with their effects (`fx`) and uncertain outcomes (`odds`). sim/events.js
// rolls and applies them; ui/card.js shows them. The format is spec/contracts.md › Event cards (conditions, fx).
// Texts go through tr() (the `events` sections of the language tables) and may mark terms [[id]]; button labels never
// do. Owner: session 2 · track B (the student cards), session 4 · track B (the others) — one section per owner below.
//
// { id, kind: 'history' | 'market' | 'invite' | 'chance' | 'mishap' | 'health' | 'family' | 'student' | 'story',
//   tags: ['student'], art: a picture id (render/vignettes.js or a card drawing), pause: 'always' | 'important' | 'never',
//   title, text,
//   when: { from: 'YYYY-MM', to: 'YYYY-MM', at: 'YYYY-MM-DD' (a scripted day), on: a hook ('day' default | 'week' |
//     'month' | 'birthday' | 'examEve' | 'session' | 'graduation' …), hours: [from, to] (hour of day), dow: [0..6],
//     if: [conditions], chance: a chance per hook (0.01 a day), weight, cooldownDays, once: bool },
//   wait: game days it waits unanswered before the autopilot or `ignore` answers it (small cards),
//   ignore: a choice id taken when it times out,
//   params: { name: [conditionless roll spec] } — values rolled when the card comes (kept in the instance, so a saved
//     card shows the same numbers): { n: ['int', 500, 1500] }, { friend: ['pick', ['max', 'dana']] },
//   choices: [{ id, label, fx: { … }, odds: [{ p: 0.3, fx: { … }, text }], needs: [conditions], why: a text shown when
//     `needs` fails, auto: bool (the autopilot's default) }] }

const EVENT_CARDS = [

  // ── student cards · owner: session 2 · track B ──
  // Chapter 1 (spec/university.md › Student life): the dorm with Max, exams, money, clubs, health, small joys. Money in
  // fx is 2010 money (× priceIndex when applied); a mark in the middle of a sentence carries its own words
  // ([[the exam session|exam-session]]) — the glossary's names are headings. Flags these cards set for the owners of
  // the sims to read are listed in the comment of the card that sets them.

  // the roommate snores; `earplugs` (flag) — sim/meters.js or sim/home.js may stop the dorm's night noise with it
  { id: 'max-snoring', kind: 'student', tags: ['student', 'dorm', 'max'], art: 'dorm', pause: 'important',
    title: 'Max snores',
    text: 'Max, your roommate in the student house ([[dorm|dorm]]), snores like a small tractor. You woke up three times last night.',
    when: { from: '2010-09', to: '2014-06', hours: [7, 9], if: [['$student', '==', true], ['home.id', '==', 'dorm']], chance: 0.02, once: true, weight: 1 },
    wait: 3, ignore: 'live',
    choices: [
      { id: 'earplugs', label: 'Buy earplugs', fx: { money: -60, rest: 6, flag: { earplugs: true } }, auto: true },
      { id: 'ask', label: 'Ask Max to turn over', fx: { friends: -1 },
        odds: [{ p: 0.5, fx: { rest: 5 }, text: 'Max tries. Some nights are quiet now.' }] },
      { id: 'live', label: 'Live with it', fx: { rest: -6, calm: -2 } }] },

  { id: 'party-before-exam', kind: 'invite', tags: ['student', 'dorm', 'max'], art: 'party', pause: 'always',
    title: 'A party before the exam',
    text: "It is the [[exam session|exam-session]], with an [[exam|exam]] every few days. Max's friends bring music and pizza to your room tonight.",
    when: { from: '2010-09', to: '2016-06', hours: [18, 21], if: [['$student', '==', true], ['uni.phase', '==', 'session'], ['home.id', '==', 'dorm']],
      chance: 0.05, cooldownDays: 150, weight: 1 },
    choices: [
      { id: 'hour', label: 'Join for an hour', fx: { friends: 4, mood: 4, hours: 1 } },
      { id: 'night', label: 'Party all night', fx: { friends: 8, mood: 6, energy: -10, rest: -12, sleepDebt: 4 } },
      { id: 'library', label: 'Study in the library', fx: { calm: 3, friends: -2, xp: { fund: 20 } }, auto: true }] },

  { id: 'lost-student-card', kind: 'mishap', tags: ['student'], art: 'campus-cafe', pause: 'never',
    title: 'The student card is gone',
    text: 'Your student card is lost. Without it there are no student prices ([[student discount|student-discount]]) and no library. A new card costs 100.',
    when: { from: '2010-09', to: '2016-06', hours: [10, 18], if: [['$student', '==', true]], chance: 0.003, cooldownDays: 400, weight: 1 },
    wait: 3, ignore: 'new',
    choices: [
      { id: 'new', label: 'Order a new card', fx: { money: -100, calm: 2 }, auto: true },
      { id: 'search', label: 'Search the whole room', fx: { hours: 2 },
        odds: [{ p: 0.6, fx: { mood: 4, calm: 2 }, text: 'It was in the pocket of your winter jacket.' }] },
      { id: 'ask', label: 'Ask at the lost and found', fx: { hours: 1 },
        odds: [{ p: 0.35, fx: { mood: 3, calm: 2 }, text: 'Someone handed it in. Lucky!' }] }] },

  // from the 2nd year (spec/university.md › Student life); the portfolio item is the career sim's to add if wanted
  { id: 'hackathon-weekend', kind: 'invite', tags: ['student', 'it'], art: 'it-club', pause: 'always',
    title: 'A weekend hackathon',
    text: 'Teams build an app in 48 hours at a [[hackathon|hackathon]]. Pizza, little sleep and a prize for the best idea.',
    when: { from: '2011-09', to: '2016-06', dow: [3, 4], hours: [12, 18], if: [['$student', '==', true], ['uni.year', '>=', 2], ['uni.phase', '!=', 'session']],
      chance: 0.01, cooldownDays: 120, weight: 1 },
    choices: [
      { id: 'join', label: 'Join a team', fx: { rest: -12, sleepDebt: 6, spark: 15, xp: { web: 50, backend: 30, comm: 20 }, rep: 2 },
        odds: [{ p: 0.15, fx: { money: 3000, rep: 4, mood: 8 }, text: 'Your team wins the prize!' }] },
      { id: 'show', label: 'Come for the final show', fx: { spark: 5, friends: 2, hours: 3 }, auto: true },
      { id: 'sleep', label: 'Sleep in this weekend', fx: { rest: 6, calm: 2 } }] },

  // the illness itself is the body's (fx.illness); the card is how a student meets it
  { id: 'student-cold', kind: 'health', tags: ['student', 'health'], art: 'dorm', pause: 'important',
    title: 'Sneezing season',
    text: 'Sneezing, a sore throat and a heavy head. A [[cold|cold]] usually goes away in about a week.',
    when: { from: '2010-09', to: '2016-06', hours: [7, 9], if: [['$student', '==', true], ['$month', 'in', [10, 11, 12, 1, 2, 3]], ['body.illness', '==', null]],
      chance: 0.006, cooldownDays: 90, weight: 1 },
    wait: 1, ignore: 'bed',
    choices: [
      { id: 'bed', label: 'Stay in bed for three days', fx: { illness: 'cold', special: { kind: 'sick', days: 3 }, health: 3, calm: 2 }, auto: true },
      { id: 'classes', label: 'Go to classes anyway', fx: { illness: 'cold', energy: -15, health: -4, calm: -3 },
        odds: [{ p: 0.4, fx: { friends: -2 }, text: 'Two classmates catch it from you.' }] },
      { id: 'doctor', label: 'See the campus doctor', fx: { illness: 'cold', money: -150, health: 5, hours: 2 } }] },

  // the welcome week's fair; the clubs themselves are chosen in the 🎓 tab (sim/university.js owns S.uni.clubs)
  { id: 'club-fair', kind: 'student', tags: ['student', 'club'], art: 'campus-cafe', pause: 'always',
    title: 'The club fair',
    text: 'Tables fill the main hall: the IT club, sports, music, debates. Each [[student club|club]] meets one evening a week.',
    when: { from: '2010-09', to: '2010-09', hours: [12, 17], if: [['$student', '==', true], ['uni.year', '==', 1]], chance: 0.3, once: true, weight: 2 },
    choices: [
      { id: 'look', label: 'Look at the clubs', fx: { spark: 4, mood: 2, open: 'tab:uni' }, auto: true },
      { id: 'snacks', label: 'Just grab the free snacks', fx: { mood: 3 } },
      { id: 'later', label: 'Maybe next year', fx: { calm: 1 } }] },

  { id: 'it-club-evening', kind: 'invite', tags: ['student', 'club', 'it'], art: 'it-club', pause: 'important',
    title: 'An evening at the IT club',
    text: 'A classmate takes you to the IT [[club|club]]. Tonight an older student shows how she made her first game.',
    when: { from: '2010-10', to: '2016-06', dow: [3], hours: [12, 16], if: [['$student', '==', true], ['uni.clubs.length', '==', 0], ['uni.phase', '==', 'term']],
      chance: 0.03, cooldownDays: 120, weight: 1 },
    wait: 1, ignore: 'stay',
    choices: [
      { id: 'go', label: 'Go and listen', fx: { spark: 8, friends: 3, xp: { gamedev: 20, fund: 10 }, hours: 2 }, auto: true },
      { id: 'join', label: 'Ask how to join', fx: { spark: 6, friends: 2, hours: 2, open: 'tab:uni' } },
      { id: 'stay', label: 'Stay home tonight', fx: { rest: 3 } }] },

  // the food they bring is a week of meals: money the month does not spend
  { id: 'parents-visit', kind: 'family', tags: ['student', 'family'], art: 'dorm', pause: 'important',
    title: 'Parents come to visit',
    text: 'Your parents arrive for the weekend with a big bag of home food. Mum already wants to see your room.',
    when: { from: '2010-10', to: '2014-06', dow: [5], hours: [9, 12], if: [['$student', '==', true], ['uni.year', '<=', 2], ['uni.phase', '==', 'term']],
      chance: 0.01, cooldownDays: 180, weight: 1 },
    choices: [
      { id: 'tour', label: 'Show them the campus', fx: { mood: 6, calm: 5, money: 300, hours: 5 },
        odds: [{ p: 0.5, fx: { money: 500 }, text: 'Dad slips you 500 "for books".' }], auto: true },
      { id: 'clean', label: 'Clean the room first', fx: { mood: 4, calm: 3, money: 300, hours: 2 } },
      { id: 'dinner', label: 'Meet only for dinner', fx: { mood: 3, money: 300, hours: 2 } }] },

  { id: 'laptop-scam', kind: 'chance', tags: ['student', 'money'], art: 'dorm', pause: 'always',
    title: 'A laptop too cheap',
    text: 'An ad online: a brand-new laptop for 1 500. The seller wants the money first. A deal this good can be a [[scam|scam]].',
    when: { from: '2010-10', to: '2016-06', hours: [19, 23], if: [['$student', '==', true], ['money.cash', '>=', 1500]], chance: 0.004, once: true, weight: 1 },
    choices: [
      { id: 'pay', label: 'Send the money', fx: { money: -1500 },
        odds: [{ p: 0.9, fx: { calm: -8, mood: -6 }, text: 'No laptop ever comes. The seller is gone.' }] },
      { id: 'meet', label: 'Ask to meet and check it', fx: { hours: 1 },
        odds: [{ p: 0.8, fx: { calm: 3, xp: { security: 10 } }, text: 'The seller stops answering. Your money is safe.' }] },
      { id: 'close', label: 'Close the ad', fx: { calm: 2, xp: { security: 5 } }, auto: true }] },

  // the jobs themselves are chosen in the 🎓 tab (sim/university.js owns S.uni.job)
  { id: 'summer-job-ad', kind: 'chance', tags: ['student', 'money', 'job'], art: 'campus-cafe', pause: 'important',
    title: 'The café needs summer help',
    text: 'A [[student job|student-job]] for July and August: the café by the station needs help. Full time pays about 16 000 a month.',
    when: { from: '2011-05', to: '2016-05', hours: [10, 18], if: [['$student', '==', true], ['$month', '==', 5], ['uni.job', '==', null]],
      chance: 0.05, cooldownDays: 300, weight: 1 },
    wait: 3, ignore: 'free',
    choices: [
      { id: 'see', label: 'See the summer jobs', fx: { open: 'tab:uni' } },
      { id: 'free', label: 'Keep the summer free', fx: { calm: 3, mood: 2 }, auto: true }] },

  // a first crush; `crush` (flag, set by crush-coffee) is for sim/people.js's partner meeting (spec/life.md › Partner)
  { id: 'crush', kind: 'student', tags: ['student', 'love'], art: 'campus-cafe', pause: 'always',
    title: 'A smile in the canteen',
    text: 'Someone from your group always sits near you in the canteen. Today there is a smile and a question about the homework.',
    when: { from: '2010-10', to: '2016-06', hours: [12, 15], if: [['$student', '==', true], ['$not', 'partner'], ['uni.phase', '==', 'term']],
      chance: 0.004, cooldownDays: 240, weight: 1 },
    choices: [
      { id: 'coffee', label: 'Ask them out for a coffee', fx: { money: -50, mood: 5, calm: -2 },
        odds: [{ p: 0.6, fx: { mood: 4, queue: [{ card: 'crush-coffee', days: 3 }] }, text: 'The answer is yes!' }] },
      { id: 'help', label: 'Explain the homework', fx: { friends: 3, xp: { comm: 10, fund: 5 }, hours: 1 } },
      { id: 'smile', label: 'Smile back and go to class', fx: { mood: 2 }, auto: true }] },

  // only from crush (fx.queue)
  { id: 'crush-coffee', kind: 'student', tags: ['student', 'love'], art: 'cafe', pause: 'always',
    title: 'Coffee together',
    text: 'An hour flies by over two cups of coffee. You talk about films, games and the strict Calculus teacher.',
    when: { from: '2010-10', to: '2016-06' },
    choices: [
      { id: 'again', label: 'Ask to meet again', fx: { mood: 8, calm: 2, flag: { crush: true } }, auto: true },
      { id: 'friends', label: 'Stay good friends', fx: { friends: 5, mood: 3 } }] },

  { id: 'max-pasta', kind: 'student', tags: ['student', 'dorm', 'max'], art: 'dorm', pause: 'never',
    title: "Max's giant pasta",
    text: 'Max cooked a whole pot of pasta, enough for five. "Want some? You wash up."',
    when: { from: '2010-09', to: '2014-06', hours: [18, 20], if: [['$student', '==', true], ['home.id', '==', 'dorm']], chance: 0.01, cooldownDays: 60, weight: 1 },
    wait: 2, ignore: 'eat',
    choices: [
      { id: 'eat', label: 'Eat and wash up', fx: { friends: 4, mood: 3, hours: 0.5 }, auto: true },
      { id: 'cook', label: 'Promise to cook tomorrow', fx: { friends: 6, money: -60, hours: 1.5 } },
      { id: 'canteen', label: 'Eat at the canteen', fx: { money: -50, friends: -1 } }] },

  { id: 'first-stipend', kind: 'student', tags: ['student', 'money'], art: 'dorm', pause: 'important',
    title: 'The first stipend',
    text: 'The university paid your first [[stipend|stipend]]: money for good grades. Where should it go?',
    when: { from: '2011-02', to: '2016-06', on: 'month', if: [['$student', '==', true], ['uni.stipend.level', 'in', ['base', 'increased', 'named']]],
      chance: 1, once: true, weight: 1 },
    choices: [
      { id: 'save', label: 'Put some aside', fx: { calm: 5, term: 'savings', open: 'tab:money' }, auto: true },
      { id: 'pizza', label: 'Treat friends to pizza', fx: { money: -300, friends: 6, mood: 5 } },
      { id: 'book', label: 'Buy a programming book', fx: { money: -350, spark: 5, xp: { fund: 40 } } }] },

  { id: 'textbooks', kind: 'student', tags: ['student', 'money'], art: 'lecture', pause: 'important',
    title: 'Books for the semester',
    text: 'New subjects, new books: about 1 200 for this [[semester|semester]]. Older students sell theirs cheaper.',
    when: { from: '2010-09', to: '2016-06', hours: [10, 16], if: [['$student', '==', true], ['$month', 'in', [9, 2]], ['uni.phase', '==', 'term']],
      chance: 0.08, cooldownDays: 120, weight: 1 },
    wait: 3, ignore: 'used',
    choices: [
      { id: 'new', label: 'Buy new books', fx: { money: -1200, calm: 2, xp: { fund: 20 } } },
      { id: 'used', label: 'Buy used from older students', fx: { money: -450, friends: 2, hours: 2 }, auto: true },
      { id: 'library', label: 'Read in the library', fx: { calm: -2, hours: 3 } }] },

  { id: 'study-group', kind: 'invite', tags: ['student', 'exams'], art: 'lecture', pause: 'important',
    title: 'A study group',
    text: 'Three classmates want to prepare for the [[exam session|exam-session]] together. They meet in the library every Tuesday.',
    when: { from: '2010-11', to: '2016-05', hours: [15, 19], if: [['$student', '==', true], ['$month', 'in', [12, 5]], ['uni.phase', '==', 'term']],
      chance: 0.03, cooldownDays: 100, weight: 1 },
    choices: [
      { id: 'join', label: 'Join the group', fx: { friends: 4, calm: 3, xp: { fund: 40 }, hours: 3 }, auto: true },
      { id: 'alone', label: 'Study on your own', fx: { xp: { fund: 30 }, hours: 3 } },
      { id: 'free', label: 'Keep the evenings free', fx: { mood: 2, calm: -2 } }] },

  // skipping a class: the subject's progress stands in for the attendance (no fx key for it)
  { id: 'sunny-day', kind: 'student', tags: ['student'], art: 'park', pause: 'important',
    title: 'Sun instead of a lecture',
    text: 'The first warm day of spring. Friends are going to the park instead of the morning [[lecture|lecture]]. Skipping lowers your [[attendance|attendance]].',
    when: { from: '2011-04', to: '2011-05', dow: [0, 1, 2, 3, 4], hours: [8, 10], if: [['$student', '==', true], ['uni.year', '==', 1], ['uni.phase', '==', 'term']],
      chance: 0.05, once: true, weight: 1 },
    params: { subject: ['pick', ['discrete', 'architecture', 'english']] },
    choices: [
      { id: 'lecture', label: 'Go to the lecture', fx: { calm: 1, subject: { '{subject}': 3 } }, auto: true },
      { id: 'park', label: 'Go to the park', fx: { mood: 7, friends: 4, fitness: 1, subject: { '{subject}': -2 } } },
      { id: 'both', label: 'Lecture first, park after', fx: { mood: 3, friends: 2, energy: -4, subject: { '{subject}': 3 } } }] },

  // `contestTeam` (flag) — for sim/university.js's contest (S.uni.contest), if it wants the team from here
  { id: 'contest-team', kind: 'invite', tags: ['student', 'it', 'max'], art: 'it-club', pause: 'always',
    title: 'A team for the contest',
    text: 'Max and a classmate need a third person for the [[programming contest|programming-contest]]. Training is two evenings a week until November.',
    when: { from: '2010-10', to: '2015-10', hours: [12, 17], if: [['$student', '==', true], ['$month', '==', 10]], chance: 0.04, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'join', label: 'Join the team', fx: { spark: 8, friends: 4, rest: -4, xp: { fund: 80 }, hours: 6, flag: { contestTeam: true } },
        odds: [{ p: 0.3, fx: { rep: 4, mood: 6 }, text: 'Your team takes a good place.' }], auto: true },
      { id: 'cheer', label: 'Cheer for them instead', fx: { friends: 2, mood: 2 } }] },

  { id: 'debt-help', kind: 'student', tags: ['student', 'exams'], art: 'lecture', pause: 'important',
    title: 'Help with an old subject',
    text: 'One subject from last year is still not passed: an [[academic debt|academic-debt]]. The teacher offers extra help on Fridays.',
    when: { from: '2011-09', to: '2016-06', hours: [12, 16], if: [['$student', '==', true], ['uni.debts.length', '>', 0], ['uni.phase', '==', 'term']],
      chance: 0.02, cooldownDays: 120, weight: 1 },
    choices: [
      { id: 'go', label: 'Go on Fridays', fx: { calm: 6, xp: { fund: 30 }, hours: 2 }, auto: true },
      { id: 'alone', label: 'Study it by yourself', fx: { calm: -2, xp: { fund: 15 }, hours: 2 } }] },

  { id: 'money-low', kind: 'student', tags: ['student', 'money'], art: 'dorm', pause: 'always',
    title: 'Almost out of money',
    text: 'Only a little is left until next month. A [[budget|budget]] shows where the money goes each month.',
    when: { from: '2010-09', to: '2016-06', hours: [18, 22], if: [['$student', '==', true], ['money.cash', '<', 1000]], chance: 0.05, cooldownDays: 120, weight: 2 },
    choices: [
      { id: 'budget', label: 'Make a budget', fx: { calm: 5, term: 'budget', open: 'tab:money' }, auto: true },
      { id: 'parents', label: 'Call your parents', fx: { calm: 2 },
        odds: [{ p: 0.7, fx: { money: 1000 }, text: 'They send 1 000 and a long list of advice.' }] },
      { id: 'job', label: 'Look for evening work', fx: { calm: 2, open: 'tab:uni' } }] },

  { id: 'dorm-birthday', kind: 'student', tags: ['student', 'max'], art: 'party', pause: 'important',
    title: 'A birthday in the dorm',
    text: 'Max hid a cake under his bed all day. Now he is singing, badly and very loudly.',
    when: { from: '2011-01', to: '2016-06', on: 'birthday', if: [['$student', '==', true]], chance: 1, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'party', label: 'Invite everyone over', fx: { money: -400, friends: 8, mood: 8, rest: -4 } },
      { id: 'quiet', label: 'Cake and a film with Max', fx: { friends: 4, mood: 6, calm: 3 }, auto: true },
      { id: 'call', label: 'Call home first', fx: { mood: 4, calm: 4, friends: 2 } }] },

  { id: 'winter-holidays', kind: 'student', tags: ['student'], art: 'train', pause: 'important',
    title: 'Two free weeks',
    text: 'The [[exam session|exam-session]] is over, and two free weeks lie ahead. How will you spend them?',
    when: { from: '2011-01', to: '2016-02', hours: [10, 14], if: [['$student', '==', true], ['uni.phase', '==', 'holiday'], ['$month', 'in', [1, 2]]],
      chance: 0.15, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'home', label: 'Go home for a week', fx: { money: -400, mood: 8, calm: 8, friends: -2, sleepDebt: -4 }, auto: true },
      { id: 'build', label: 'Stay and build something', fx: { spark: 8, calm: 2, xp: { web: 40, fund: 20 } } },
      { id: 'ski', label: 'Go skiing with friends', fx: { money: -1500, friends: 10, fitness: 4, mood: 8 } }] },

  { id: 'summer-lake', kind: 'invite', tags: ['student'], art: 'park', pause: 'important',
    title: 'A week at the lake',
    text: 'Friends book a cabin by a lake for a week. Tents, a campfire and a swim every morning.',
    when: { from: '2011-07', to: '2016-08', hours: [18, 21], if: [['$student', '==', true], ['uni.phase', '==', 'summer']], chance: 0.04, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'week', label: 'Go for the whole week', fx: { money: -2500, friends: 12, mood: 10, calm: 8, fitness: 2 }, auto: true },
      { id: 'weekend', label: 'Come for the weekend', fx: { money: -800, friends: 5, mood: 5, calm: 3 } },
      { id: 'save', label: 'Stay and save money', fx: { calm: 2, friends: -3 } }] },

  // `maxStartup` (flag) — Max's startup offer of a later chapter (spec/university.md › Student life) may read it
  { id: 'max-startup-idea', kind: 'story', tags: ['student', 'max'], art: 'dorm', pause: 'always',
    title: "Max's big idea",
    text: 'Max wants to build an app to book the [[dorm|dorm]] washing machines. "This could be big. Are you in?"',
    when: { from: '2014-03', to: '2014-05', hours: [20, 23], if: [['$student', '==', true], ['uni.year', '==', 4]], chance: 0.03, once: true, weight: 1 },
    choices: [
      { id: 'help', label: 'Help on weekends', fx: { spark: 10, friends: 5, xp: { web: 40, backend: 40, product: 20 }, hours: 6, flag: { maxStartup: true } } },
      { id: 'advice', label: 'Give advice, keep studying', fx: { friends: 2, xp: { product: 10 } }, auto: true },
      { id: 'pass', label: 'Say it is not for you', fx: { friends: -1, calm: 2 } }] },

  // `internshipLead` (flag) — sim/university.js may add an internship offer from it (spec/university.md › The internship)
  { id: 'career-day', kind: 'chance', tags: ['student', 'job'], art: 'campus-cafe', pause: 'always',
    title: 'Career day on campus',
    text: 'Companies fill the hall, looking for students for the summer. An [[internship|internship]] is real work at a company in July and August.',
    when: { from: '2013-02', to: '2016-03', hours: [10, 14], if: [['$student', '==', true], ['uni.year', '>=', 3], ['$month', 'in', [2, 3]]], chance: 0.05, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'talk', label: 'Talk to them with your CV', fx: { calm: -2, rep: 2, xp: { comm: 30 }, hours: 3 },
        odds: [{ p: 0.4, fx: { rep: 3, flag: { internshipLead: true } }, text: 'One company asks you to send your grades.' }], auto: true },
      { id: 'stickers', label: 'Collect the free stickers', fx: { mood: 3 } }] },

  { id: 'teacher-question', kind: 'student', tags: ['student'], art: 'lecture', pause: 'never',
    title: 'A question from the teacher',
    text: 'In the middle of the [[lecture|lecture]] the teacher looks right at you. "And what do you think?"',
    when: { from: '2010-09', to: '2016-06', dow: [0, 1, 2, 3, 4], hours: [9, 15], if: [['$student', '==', true], ['uni.phase', '==', 'term']],
      chance: 0.006, cooldownDays: 60, weight: 1 },
    wait: 1, ignore: 'try',
    choices: [
      { id: 'try', label: 'Try to answer', fx: { xp: { comm: 10 } },
        odds: [{ p: 0.6, fx: { mood: 5, calm: 2 }, text: 'You get it right. The teacher nods.' }], auto: true },
      { id: 'honest', label: 'Say you are not sure yet', fx: { calm: 1, xp: { comm: 5 } } }] },

  { id: 'stool-back', kind: 'health', tags: ['student', 'health'], art: 'dorm', pause: 'important',
    title: 'A sore back',
    text: 'Long evenings on a stool, bent over the laptop: now your back aches. Sitting straight ([[posture|posture]]) helps, and a real chair helps more.',
    when: { from: '2010-09', to: '2016-06', hours: [20, 23], if: [['$student', '==', true], ['desk.items.chair', '==', 'stool'], ['meters.back', '<', 50]],
      chance: 0.02, cooldownDays: 120, weight: 1 },
    choices: [
      { id: 'books', label: 'Raise the laptop and stretch', fx: { back: 5, hours: 0.5 }, auto: true },
      { id: 'chair', label: 'Look at chairs in the shop', fx: { open: 'shop:chair' } },
      { id: 'wait', label: 'It will pass by itself', fx: { back: -3 } }] },

  // the night before an exam (spec/university.md › Exams): sim/university.js fires the hook and passes the exam's
  // subject as the param `subject` (the pick below is only a fallback)
  { id: 'all-nighter', kind: 'student', tags: ['student', 'exams'], art: 'dorm', pause: 'always',
    title: 'The night before the exam',
    text: 'The [[exam|exam]] is tomorrow morning, and half of the notes are still unread. Sleep helps memory more than you think.',
    when: { from: '2011-01', to: '2016-06', on: 'examEve', if: [['$student', '==', true]], chance: 0.4, cooldownDays: 5, weight: 1 },
    params: { subject: ['pick', ['prog-basics', 'calculus', 'discrete', 'architecture', 'english']] },
    choices: [
      { id: 'cram', label: 'Stay up and cram', fx: { energy: -10, rest: -15, sleepDebt: 5, subject: { '{subject}': 10 } } },
      { id: 'sleep', label: 'Read an hour, then sleep', fx: { rest: 5, calm: 3, subject: { '{subject}': 3 } }, auto: true }] },

  { id: 'lecture-nap', kind: 'health', tags: ['student', 'health'], art: 'lecture', pause: 'important',
    title: 'Asleep in the lecture',
    text: 'Your head slowly drops onto the desk. That is [[sleep debt|sleep-debt]]: the hours of sleep your body is missing.',
    when: { from: '2010-09', to: '2016-06', dow: [0, 1, 2, 3, 4], hours: [9, 13], if: [['$student', '==', true], ['meters.rest', '<', 35], ['uni.phase', '==', 'term']],
      chance: 0.03, cooldownDays: 30, weight: 1 },
    choices: [
      { id: 'early', label: 'Go to bed early tonight', fx: { rest: 8, sleepDebt: -3, hours: 2 }, auto: true },
      { id: 'drink', label: 'Buy an energy drink', fx: { money: -25, energy: 10, rest: -3, calm: -2 } }] },

  { id: 'exam-nerves', kind: 'health', tags: ['student', 'exams', 'health'], art: 'exam', pause: 'important',
    title: 'Shaky hands',
    text: 'Before the [[exam|exam]] your hands shake and your heart races. A little [[stress|stress]] is normal, and it can be calmed.',
    when: { from: '2011-01', to: '2016-06', hours: [7, 9], if: [['$student', '==', true], ['uni.phase', '==', 'session'], ['meters.calm', '<', 45]],
      chance: 0.05, cooldownDays: 60, weight: 1 },
    choices: [
      { id: 'walk', label: 'Take a walk and breathe', fx: { calm: 8, hours: 1 }, auto: true },
      { id: 'call', label: 'Call a friend', fx: { calm: 5, friends: 2 } },
      { id: 'notes', label: 'Read the notes once more', fx: { calm: -3, xp: { fund: 10 } } }] },

  // when the burnout risk is building (spec/life.md › Illness and burnout): a way back before the burnout card
  { id: 'grey-weeks', kind: 'health', tags: ['student', 'health'], art: 'dorm', pause: 'always',
    title: 'Grey weeks',
    text: 'For weeks everything feels heavy, even the things you love. It can be the start of [[burnout|burnout]].',
    when: { from: '2010-10', to: '2016-06', hours: [20, 23], if: [['$student', '==', true], ['meters.calm', '<', 30], ['meters.mood', '<', 40]],
      chance: 0.03, cooldownDays: 90, weight: 2 },
    choices: [
      { id: 'talk', label: 'Talk to the student counsellor', fx: { calm: 10, mood: 5, burnout: -15, hours: 1 }, auto: true },
      { id: 'weekend', label: 'Take a weekend off everything', fx: { calm: 6, mood: 6, rest: 6, burnout: -8, hours: 8 } },
      { id: 'push', label: 'Push through', fx: { calm: -3, burnout: 8 } }] },

  { id: 'max-borrows', kind: 'student', tags: ['student', 'max', 'money'], art: 'dorm', pause: 'important',
    title: 'Max needs 500',
    text: 'Max\'s [[stipend|stipend]] comes next week, but his phone bill is due today. "Can you lend me 500?"',
    when: { from: '2010-10', to: '2014-06', hours: [18, 22], if: [['$student', '==', true], ['money.cash', '>=', 1500]], chance: 0.008, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'lend', label: 'Lend him 500', fx: { money: -500, friends: 5, queue: [{ card: 'max-pays-back', days: 10 }] }, auto: true },
      { id: 'short', label: 'Explain you are short too', fx: { friends: -1 } }] },

  // only from max-borrows (fx.queue)
  { id: 'max-pays-back', kind: 'student', tags: ['student', 'max', 'money'], art: 'dorm', pause: 'never',
    title: 'Max pays back',
    text: 'Max returns the 500 with a chocolate bar on top. "That is the [[interest|interest]]," he grins.',
    when: { from: '2010-10', to: '2014-08' },
    wait: 2, ignore: 'thanks',
    choices: [
      { id: 'thanks', label: 'Take it and share the chocolate', fx: { money: 500, friends: 3, mood: 3 }, auto: true },
      { id: 'keep', label: 'Let him keep 100 for food', fx: { money: 400, friends: 5 } }] },

  { id: 'fire-alarm', kind: 'mishap', tags: ['student', 'dorm'], art: 'dorm', pause: 'never',
    title: 'The fire alarm at night',
    text: 'At three in the morning the fire alarm screams. Someone on your floor burned their toast.',
    when: { from: '2010-09', to: '2014-06', hours: [2, 4], if: [['$student', '==', true], ['home.id', '==', 'dorm']], chance: 0.002, cooldownDays: 300, weight: 1 },
    wait: 1, ignore: 'out',
    choices: [
      { id: 'out', label: 'Go outside with everyone', fx: { rest: -5, mood: 2 },
        odds: [{ p: 0.5, fx: { friends: 3 }, text: 'Half the floor stands outside in pyjamas. New friends!' }], auto: true },
      { id: 'laptop', label: 'Grab the laptop first', fx: { rest: -5, calm: 2 } }] },

  { id: 'pizza-talk', kind: 'chance', tags: ['student', 'it', 'job'], art: 'lecture', pause: 'important',
    title: 'A talk with free pizza',
    text: 'A local company gives a talk on campus tonight: how they test their apps. Free pizza for everyone.',
    when: { from: '2010-10', to: '2016-06', dow: [1, 2, 3], hours: [12, 15], if: [['$student', '==', true], ['uni.phase', '==', 'term']],
      chance: 0.01, cooldownDays: 90, weight: 1 },
    choices: [
      { id: 'ask', label: 'Go and ask a question', fx: { spark: 5, xp: { comm: 15, fund: 10 }, hours: 2 },
        odds: [{ p: 0.2, fx: { rep: 2, flag: { internshipLead: true } }, text: 'The speaker gives you a card: "Write to us next summer."' }], auto: true },
      { id: 'pizza', label: 'Go just for the pizza', fx: { mood: 3, hours: 1 },
        odds: [{ p: 0.5, fx: { mood: 2 }, text: 'You leave with three slices and a pen.' }] }] },

  { id: 'tutoring-gig', kind: 'chance', tags: ['student', 'money', 'job'], art: 'dorm', pause: 'important',
    title: 'A maths tutor wanted',
    text: 'A neighbour asks you to help her son with school maths. She pays 150 an hour, two hours a week.',
    when: { from: '2010-10', to: '2016-05', hours: [16, 20], if: [['$student', '==', true], ['uni.job', '==', null], ['uni.phase', '==', 'term']],
      chance: 0.006, cooldownDays: 150, weight: 1 },
    choices: [
      { id: 'month', label: 'Help him this month', fx: { money: 1200, mood: 3, xp: { comm: 15, fund: 10 }, hours: 8 }, auto: true },
      { id: 'job', label: 'Look for a regular student job', fx: { open: 'tab:uni' } },
      { id: 'no', label: 'Say you have no time', fx: { calm: 1 } }] },

  { id: 'graduation-party', kind: 'student', tags: ['student', 'max'], art: 'party', pause: 'always',
    title: 'Caps in the air',
    text: 'Caps fly into the air, and Max cries a little. Your [[diploma|diploma]] is real: four years are behind you.',
    when: { from: '2014-06', to: '2016-06', on: 'graduation', if: [['uni.degree', '==', 'bachelor']], chance: 1, once: true, weight: 1 },
    choices: [
      { id: 'party', label: 'Party with everyone', fx: { money: -500, friends: 10, mood: 10, rest: -6 }, auto: true },
      { id: 'parents', label: 'Dinner with your parents', fx: { mood: 8, calm: 6, friends: 3 } }] },

  // `thermos` (flag) — sim/money.js may drop a small coffee line with it
  { id: 'coffee-costs', kind: 'chance', tags: ['student', 'money'], art: 'campus-cafe', pause: 'never',
    title: 'Coffee every morning',
    text: 'A café coffee costs 25. On every school day that is about 500 a month. Small daily costs add up in a [[budget|budget]].',
    when: { from: '2010-09', to: '2016-06', hours: [8, 10], if: [['$student', '==', true], ['uni.phase', '==', 'term']], chance: 0.005, once: true, weight: 1 },
    wait: 2, ignore: 'cafe',
    choices: [
      { id: 'thermos', label: 'Buy a thermos, brew at home', fx: { money: -150, calm: 2, flag: { thermos: true } }, auto: true },
      { id: 'cafe', label: 'Keep buying café coffee', fx: { money: -25, energy: 4, mood: 2 } }] },



  // ── history, market, life, mishap cards · owner: session 4 · track B ──



];
