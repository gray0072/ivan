'use strict';

// Dev Life — data/events.js: the event cards (spec/life.md › Events, spec/university.md › Student life): history,
// market, invitations, opportunities, mishaps, health, family and the student cards. Each card says when it may come
// (`when`), what it says and its choices with their effects (`fx`) and uncertain outcomes (`odds`). sim/events.js
// rolls and applies them; ui/card.js shows them. The format is spec/contracts.md › Event cards (conditions, fx).
// Texts go through tr() (the `events` sections of the language tables) and may mark terms [[id]]; button labels never
// do. Owner: session 2 · track B (the student cards), session 4 · track B (the others), session 4 · track A (the life
// sim's cards, offered by sim/) — one section per owner below.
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
//     card shows the same numbers): { n: ['int', 500, 1500] }, { friend: ['pick', ['max', 'dana']] }, { kid: ['kid', 0] }
//     (the name of the hero's first child, 1 the second …),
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
    text: 'Teams build an [[app|app]] in 48 hours at a [[hackathon|hackathon]]. Pizza, little sleep and a prize for the best idea.',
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
    text: 'An ad online: a brand-new [[laptop|laptop]] for 1 500. The seller wants the money first. A deal this good can be a [[scam|scam]].',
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
    text: 'Max wants to build an [[app|app]] to book the [[dorm|dorm]] washing machines. "This could be big. Are you in?"',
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
    text: 'Long evenings on a stool, bent over the [[laptop|laptop]]: now your back aches. Sitting straight ([[posture|posture]]) helps, and a real chair helps more.',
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
  // The rest of the life (spec/timeline.md, spec/life.md › Events). History cards ('news-…') come on their own day
  // (`when.at`, the date of their data/eras.js HISTORY entry, which carries the change of the market and the prices:
  // the sim that reads HISTORY must not offer the card again); in the student years they are light news that does not
  // pause. Invented years (from 2027) carry the tag 'forecast'. Flags these cards set or read for the other sims
  // (people, home, career, computer) are named in the comment above the card.

  // ── history ──

  // chapter 1: light news in the student years — Max reads it aloud, or an IT club talk; it does not pause
  { id: 'news-smartphones', kind: 'history', tags: ['history', 'student'], art: 'phone', pause: 'never',
    title: 'Phones in every pocket',
    text: 'Max reads the news aloud: phones with touch screens ([[smartphones|smartphone]]) sell by the million. Everyone wants apps for them.',
    when: { at: '2010-09-20' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 4, xp: { mobile: 20 }, hours: 1, term: 'smartphone' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-photo-app', kind: 'history', tags: ['history', 'student'], art: 'phone', pause: 'never',
    title: 'A photo app for phones',
    text: 'A new photo [[app|app]] with pretty filters gets a million users in weeks. It works only on phones. Max already posts his breakfast.',
    when: { at: '2010-10-06' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'try', label: 'Try it out', fx: { mood: 3, friends: 1, xp: { mobile: 10 } }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-four-cores', kind: 'history', tags: ['history', 'student', 'pc'], art: 'chip', pause: 'never',
    title: 'A famous new processor',
    text: 'The IT club talks about a new [[processor|cpu]] from Intel, the i5-2500K. It has four [[cores|core]], is fast and not too dear.',
    when: { at: '2011-01-09' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 4, xp: { hardware: 20 }, hours: 1, codex: 'cpu' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-ssd-cheap', kind: 'history', tags: ['history', 'student', 'pc'], art: 'chip', pause: 'never',
    title: 'Fast disks get cheaper',
    text: 'Disks made of memory chips ([[SSD|ssd]]) now cost less. With one, an old computer starts in seconds, not minutes.',
    when: { at: '2011-04-12' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'shop', label: 'Look at the prices', fx: { spark: 3, codex: 'ssd', open: 'shop:storage' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-tiny-computer', kind: 'history', tags: ['history', 'student', 'pc'], art: 'chip', pause: 'never',
    title: 'A card-sized computer',
    text: 'A tiny computer for a few hundred goes on sale. It is made for children to learn on. The IT club orders three.',
    when: { at: '2012-02-29' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'tinker', label: 'Tinker with one at the club', fx: { spark: 6, xp: { hardware: 30, fund: 10 }, hours: 2 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-cloud', kind: 'history', tags: ['history', 'student'], art: 'cloud', pause: 'never',
    title: 'Servers by the hour',
    text: 'Companies stop buying servers and pay for the [[cloud|cloud]] by the hour. Max says it is like a wall plug for computing.',
    when: { at: '2012-06-12' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 4, xp: { devops: 20 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-web-apps', kind: 'history', tags: ['history', 'student'], art: 'news', pause: 'never',
    title: 'Websites that feel like apps',
    text: 'New websites never reload the page. Mail, maps and chats work like real programs in the browser. Web skills are wanted.',
    when: { at: '2012-10-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 4, xp: { web: 20 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-containers', kind: 'history', tags: ['history', 'student'], art: 'cloud', pause: 'never',
    title: 'Programs in boxes',
    text: 'A tool called Docker packs a [[program|program]] with everything it needs into one box ([[container|container]]). It runs the same on every computer.',
    when: { at: '2013-03-20' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 5, xp: { devops: 25 }, hours: 1, term: 'container' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-react', kind: 'history', tags: ['history', 'student'], art: 'news', pause: 'never',
    title: 'A new way to build pages',
    text: 'A big company shares React, its tool for building web pages from small blocks. It is free for all ([[open source|open-source]]). The IT club tries it the same week.',
    when: { at: '2013-05-29' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 4, xp: { web: 25 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-bitcoin', kind: 'history', tags: ['history', 'student', 'money'], art: 'news', pause: 'never',
    title: 'Money made of code',
    text: 'Max reads about Bitcoin, money that lives only on computers ([[cryptocurrency|cryptocurrency]]). One coin now costs more than a new computer.',
    when: { at: '2013-11-28' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read how it works', fx: { spark: 3, xp: { security: 10, fund: 10 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-machine-learning', kind: 'history', tags: ['history', 'student'], art: 'news', pause: 'never',
    title: 'Computers that learn',
    text: 'Programs now learn from examples instead of rules ([[machine learning|machine-learning]]). They can already tell a cat from a dog in a photo.',
    when: { at: '2014-02-10' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 5, xp: { data: 25 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-heartbleed', kind: 'history', tags: ['history', 'student', 'security'], art: 'news', pause: 'never',
    title: 'A hole in the locks',
    text: 'A tiny mistake ([[bug|bug]]) is found in code that protects half the websites. Everyone is asked to change their passwords.',
    when: { at: '2014-04-08' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'change', label: 'Change your passwords', fx: { calm: 2, xp: { security: 15 }, hours: 1, codex: 'passwords' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: -1 } }] },

  { id: 'news-swift', kind: 'history', tags: ['history', 'student'], art: 'phone', pause: 'never',
    title: 'A new language for phones',
    text: 'Apple shows Swift, a new [[programming language|programming-language]] for iPhone apps. It is easier to read than the old one.',
    when: { at: '2014-06-02' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 3, xp: { mobile: 20 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  // chapter 2
  { id: 'news-ram-16', kind: 'history', tags: ['history', 'pc'], art: 'chip', pause: 'never',
    title: 'Sixteen is the new eight',
    text: 'Developers now run many programs and boxes at once. 16 [[GB|gb]] of memory ([[RAM|ram]]) becomes the normal amount for work.',
    when: { at: '2014-09-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'pc', label: 'Check your computer', fx: { xp: { hardware: 10 }, codex: 'ram', open: 'tab:pc' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-kubernetes-one', kind: 'history', tags: ['history'], art: 'cloud', pause: 'never',
    title: 'A captain for the boxes',
    text: 'A free tool called Kubernetes starts and watches thousands of [[containers|container]] at once. [[DevOps|devops]] jobs grow fast.',
    when: { at: '2015-07-21' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 4, xp: { devops: 25 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-nvme', kind: 'history', tags: ['history', 'pc'], art: 'chip', pause: 'never',
    title: 'A disk the size of gum',
    text: 'A new kind of fast disk ([[NVMe|nvme]]) plugs right into the board. It is about six times faster than a normal [[SSD|ssd]].',
    when: { at: '2015-10-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 3, xp: { hardware: 15 }, codex: 'nvme' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  // a choice: chasing every new tool costs Spark (spec/timeline.md, chapter 2)
  { id: 'news-framework-fatigue', kind: 'history', tags: ['history'], art: 'desk', pause: 'important',
    title: 'Too many new tools',
    text: 'Every month a new web tool ([[framework|framework]]) is "the future". Some developers try to learn them all.',
    when: { at: '2015-11-10' },
    choices: [
      { id: 'all', label: 'Try every new one', fx: { spark: -6, calm: -4, xp: { web: 30 }, hours: 4 } },
      { id: 'deep', label: 'Pick one and go deep', fx: { calm: 4, spark: 2, xp: { web: 20, fund: 10 } }, auto: true }] },

  { id: 'news-go-champion', kind: 'history', tags: ['history', 'ai'], art: 'news', pause: 'important',
    title: 'A computer wins at Go',
    text: 'A [[program|program]] beats a world champion at Go, a game harder than chess. It taught itself with a [[neural network|neural-network]] and many [[graphics cards|gpu]].',
    when: { at: '2016-03-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 6, xp: { data: 25 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  // chapter 3
  { id: 'news-many-cores', kind: 'history', tags: ['history', 'pc'], art: 'chip', pause: 'never',
    title: 'Eight cores for everyone',
    text: 'AMD brings back a strong rival: Ryzen processors with eight [[cores|core]] for a fair price. Building big programs gets faster at home.',
    when: { at: '2017-03-02' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 3, xp: { hardware: 15 }, codex: 'cores' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  // `mining` (flag) — the computer sim runs the mining (spec/computer.md › Mining): a small income, more power, noise
  { id: 'news-mining', kind: 'history', tags: ['history', 'pc', 'money'], art: 'gpu', pause: 'always',
    title: 'Your graphics card could earn',
    text: 'People use [[graphics cards|gpu]] to make digital coins ([[cryptocurrency|cryptocurrency]]) at night. Cards are sold out, and prices jump.',
    when: { at: '2017-06-15' },
    choices: [
      { id: 'mine', label: 'Let it work at night', fx: { flag: { mining: true }, rest: -3, xp: { hardware: 15 }, codex: 'electricity' },
        needs: [['$has', 'desktop']], why: 'Making coins needs a desktop PC with a graphics card.' },
      { id: 'no', label: 'No, thanks', fx: { calm: 2 }, auto: true }] },

  { id: 'news-bitcoin-peak', kind: 'history', tags: ['history', 'money'], art: 'news', pause: 'never',
    title: 'Everyone talks about coins',
    text: 'One Bitcoin now costs more than a small car. Even your parents ask what [[cryptocurrency|cryptocurrency]] is.',
    when: { at: '2017-12-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'explain', label: 'Explain it to your parents', fx: { calm: 2, xp: { comm: 15 } }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-meltdown', kind: 'history', tags: ['history', 'security', 'pc'], art: 'chip', pause: 'important',
    title: 'A flaw inside processors',
    text: 'Researchers find a deep flaw in almost every processor ([[CPU|cpu]]). The fix is a [[security update|security-update]] that slows them a little.',
    when: { at: '2018-01-04' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'update', label: 'Install the updates now', fx: { calm: 3, xp: { security: 20 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Update next week', fx: { calm: -2 } }] },

  { id: 'news-privacy-rules', kind: 'history', tags: ['history', 'security'], art: 'news', pause: 'never',
    title: 'New rules for your data',
    text: 'New European rules say people own their data. Every website now asks before it remembers you, and [[security|security]] experts are wanted.',
    when: { at: '2018-05-25' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read the new rules', fx: { xp: { security: 20, product: 10 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  // ends the income of `mining` (flag); the computer sim sets it back to false
  { id: 'news-crypto-crash', kind: 'history', tags: ['history', 'money', 'pc'], art: 'gpu', pause: 'never',
    title: 'The coin rush is over',
    text: 'Digital coins lose most of their price. Miners sell their used [[graphics cards|gpu]], and the shop prices fall again.',
    when: { at: '2018-06-20' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'shop', label: 'Look at the prices', fx: { open: 'shop:gpu' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-kubernetes', kind: 'history', tags: ['history'], art: 'cloud', pause: 'never',
    title: 'Boxes everywhere',
    text: 'Almost every big company now runs its programs in [[containers|container]] in the [[cloud|cloud]]. [[DevOps|devops]] people are among the best paid.',
    when: { at: '2019-05-20' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'learn', label: 'Plan to learn it', fx: { spark: 2, open: 'tab:learn' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  // chapter 4: the pandemic (remote work for all; People and the routine read the date: friends decay faster, gyms closed)
  { id: 'news-pandemic', kind: 'history', tags: ['history', 'health'], art: 'home-office', pause: 'always',
    title: 'Everyone stays home',
    text: 'A new illness spreads around the world ([[pandemic|pandemic]]). Offices and gyms close, and work moves home for months.',
    when: { at: '2020-03-16' },
    choices: [
      { id: 'desk', label: 'Set up a good desk', fx: { calm: 4, open: 'tab:pc' }, auto: true },
      { id: 'run', label: 'Plan runs and home workouts', fx: { calm: 3, fitness: 2, open: 'tab:day' } },
      { id: 'call', label: 'Call friends and family', fx: { friends: 5, calm: 2, mood: 3 } }] },

  { id: 'news-remote-boom', kind: 'history', tags: ['history'], art: 'home-office', pause: 'important',
    title: 'Work from anywhere',
    text: 'Companies learned to work from home and hire again. Many job offers are now fully [[remote|remote]], even from other cities.',
    when: { at: '2020-10-01' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'offers', label: 'Look at the job offers', fx: { spark: 2, open: 'tab:career' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-arm-laptops', kind: 'history', tags: ['history', 'pc'], art: 'laptop', pause: 'never',
    title: 'Laptops with a phone chip',
    text: 'New Mac laptops use a chip built like a phone\'s. They are fast, cool and quiet, and the battery lasts all day.',
    when: { at: '2020-11-17' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 3, xp: { hardware: 15 }, codex: 'arm' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-chip-shortage', kind: 'history', tags: ['history', 'pc'], art: 'gpu', pause: 'important',
    title: 'The shops run out of chips',
    text: 'Factories cannot make chips fast enough. [[Graphics cards|gpu]] and game consoles are sold out, and prices nearly double.',
    when: { at: '2021-02-15' },
    wait: 3, ignore: 'wait',
    choices: [
      { id: 'list', label: 'Join a waiting list', fx: { calm: -1, open: 'shop:gpu' } },
      { id: 'wait', label: 'Wait for better times', fx: { calm: 2 }, auto: true }] },

  { id: 'news-log4shell', kind: 'history', tags: ['history', 'security'], art: 'news', pause: 'important',
    title: 'A busy December',
    text: 'A hole is found in a small [[code library|library]] used almost everywhere. Developers all over the world fix it before the holidays.',
    when: { at: '2021-12-10' },
    wait: 2, ignore: 'help',
    choices: [
      { id: 'help', label: 'Help fix it at work', fx: { calm: -4, rest: -3, xp: { security: 30, backend: 15 }, perf: 3 }, auto: true },
      { id: 'read', label: 'Read how it happened', fx: { xp: { security: 15 }, hours: 1 } }] },

  { id: 'news-hybrid', kind: 'history', tags: ['history'], art: 'office', pause: 'never',
    title: 'Back to the office, sometimes',
    text: 'Offices open again, but many companies keep a mix ([[hybrid|hybrid]]). Two or three days there, the rest at home.',
    when: { at: '2022-04-01' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'cake', label: 'Bring a cake on day one', fx: { friends: 3, mood: 3, money: -100 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-prices-rise', kind: 'history', tags: ['history', 'money'], art: 'news', pause: 'important',
    title: 'Everything costs more',
    text: 'Food, power and homes get dearer fast ([[inflation|inflation]]). Money in a drawer now buys less each month.',
    when: { at: '2022-06-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'budget', label: 'Look at your budget', fx: { calm: 3, open: 'tab:money' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: -1 } }] },

  { id: 'news-layoffs-start', kind: 'history', tags: ['history', 'work'], art: 'office', pause: 'important',
    title: 'Big companies slow down',
    text: 'Some big tech companies let many people go ([[layoffs|layoff]]) and stop hiring. It is about their money, not about the people.',
    when: { at: '2022-11-10' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'fund', label: 'Check your emergency fund', fx: { calm: 3, term: 'emergency-fund', open: 'tab:money' } },
      { id: 'later', label: 'Back to your day', fx: { calm: -1 }, auto: true }] },

  // chapter 5
  { id: 'news-layoffs-2023', kind: 'history', tags: ['history', 'work'], art: 'office', pause: 'important',
    title: 'A hard year for beginners',
    text: 'Many companies hire fewer people this year, and beginners ([[juniors|junior]]) find it hardest. The work goes on, only slower.',
    when: { at: '2023-01-20' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'learn', label: 'Learn something new', fx: { spark: 3, open: 'tab:learn' } },
      { id: 'later', label: 'Back to your day', fx: { calm: -1 }, auto: true }] },

  { id: 'news-ai-editors', kind: 'history', tags: ['history', 'ai'], art: 'desk', pause: 'important',
    title: 'A helper in every editor',
    text: 'Code editors now have a built-in [[AI assistant|ai-assistant]]. It suggests the next lines while you type.',
    when: { at: '2023-03-14' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'try', label: 'Try it at work', fx: { spark: 5, xp: { ai: 40 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Keep typing by hand', fx: { calm: 1, xp: { fund: 10 } } }] },

  { id: 'news-ai-gpus', kind: 'history', tags: ['history', 'ai', 'pc'], art: 'gpu', pause: 'never',
    title: 'Graphics cards for AI',
    text: 'Big AI programs learn on thousands of [[graphics cards|gpu]]. Companies buy so many that home cards get dear again.',
    when: { at: '2024-02-21' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 3, xp: { data: 15, hardware: 10 }, codex: 'ai-gpu' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-local-ai', kind: 'history', tags: ['history', 'ai', 'pc'], art: 'pc', pause: 'never',
    title: 'AI at home',
    text: 'Small AI models now run on a home PC, without the internet. What matters is the graphics card\'s own memory ([[VRAM|vram]]).',
    when: { at: '2024-06-12' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'try', label: 'Try one on your PC', fx: { spark: 5, xp: { ai: 20, hardware: 10 }, hours: 2, codex: 'vram' },
        needs: [['$has', 'desktop']], why: 'It needs a desktop PC with a graphics card.' },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-bad-update', kind: 'history', tags: ['history', 'security'], art: 'news', pause: 'never',
    title: 'One update, many blue screens',
    text: 'One bad [[security update|security-update]] stops millions of computers in airports and banks. Careful [[testing|test]] suddenly makes the news.',
    when: { at: '2024-07-19' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read how it happened', fx: { xp: { security: 15, devops: 10 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-vibe-coding', kind: 'history', tags: ['history', 'ai'], art: 'desk', pause: 'important',
    title: 'Coding by talking',
    text: 'People build whole apps by just describing them to an AI. It works for small things; checking the result still needs real knowledge.',
    when: { at: '2025-02-06' },
    wait: 3, ignore: 'check',
    choices: [
      { id: 'vibe', label: 'Build a small app this way', fx: { spark: 6, xp: { ai: 40 }, hours: 3 } },
      { id: 'check', label: 'Learn to check its work', fx: { calm: 2, xp: { ai: 20, fund: 20 }, hours: 2 }, auto: true }] },

  { id: 'news-ai-agents', kind: 'history', tags: ['history', 'ai'], art: 'desk', pause: 'important',
    title: 'AI that does the task',
    text: 'An [[AI agent|ai-agent]] now writes code, runs it and fixes its own mistakes. Developers give it tasks and check what it did.',
    when: { at: '2025-05-22' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'try', label: 'Give it a small task', fx: { spark: 6, xp: { ai: 40 }, hours: 1, term: 'ai-agent' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-memory-prices', kind: 'history', tags: ['history', 'pc'], art: 'chip', pause: 'never',
    title: 'Memory gets dear',
    text: 'AI data centres buy most of the world\'s memory chips. [[RAM|ram]] for home PCs costs about twice as much as last year.',
    when: { at: '2025-11-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'shop', label: 'Look at the prices', fx: { open: 'shop:ram' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-four-day-debate', kind: 'history', tags: ['history', 'work'], art: 'office', pause: 'never',
    title: 'Four days of work?',
    text: 'With AI doing more of the work, people ask a new question. Could a [[four-day week|four-day-week]] be enough?',
    when: { at: '2026-04-15' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'talk', label: 'Talk about it at lunch', fx: { friends: 2, spark: 2 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  // from 2027 the future is invented (`forecast`)
  { id: 'news-agent-teams', kind: 'history', tags: ['history', 'ai', 'forecast'], art: 'office', pause: 'important',
    title: 'A team of helpers',
    text: 'Companies now run small teams of [[AI agents|ai-agent]] for each project. People plan the work, design the systems and check the results.',
    when: { at: '2027-03-10' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'lead', label: 'Learn to lead and plan', fx: { spark: 3, xp: { lead: 30, fund: 10 }, open: 'tab:learn' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-four-day-week', kind: 'history', tags: ['history', 'work', 'forecast'], art: 'park', pause: 'never',
    title: 'Long weekends',
    text: 'Many tech companies switch to a [[four-day week|four-day-week]]. New job offers start to show it as a perk.',
    when: { at: '2028-04-03' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'offers', label: 'Look at the job offers', fx: { open: 'tab:career' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1, mood: 1 }, auto: true }] },

  { id: 'news-home-robots', kind: 'history', tags: ['history', 'home', 'forecast'], art: 'robot', pause: 'never',
    title: 'A robot for the dishes',
    text: 'The first home robots go on sale. They fold laundry and load the dishwasher, slowly but without a word.',
    when: { at: '2029-09-14' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'look', label: 'Look at the price', fx: { open: 'tab:life' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-ar-glasses', kind: 'history', tags: ['history', 'pc', 'forecast'], art: 'desk', pause: 'never',
    title: 'Screens in your glasses',
    text: 'Light glasses now show three big screens in the air. Some developers work without a [[monitor|monitor]] at all.',
    when: { at: '2030-10-07' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'shop', label: 'Try them in the shop', fx: { spark: 3, open: 'shop:monitor' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-plain-language', kind: 'history', tags: ['history', 'ai', 'forecast'], art: 'desk', pause: 'important',
    title: 'Programs from plain words',
    text: 'Writing a [[program|program]] in plain language is normal now. The craft moves to good design, reliable systems and taste.',
    when: { at: '2031-05-12' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'deep', label: 'Go deeper into the basics', fx: { spark: 3, xp: { fund: 40 }, hours: 2 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-sunny-cloud', kind: 'history', tags: ['history', 'forecast'], art: 'cloud', pause: 'never',
    title: 'A cloud that runs on sunshine',
    text: 'Most big data centres now run on sun and wind power. The [[cloud|cloud]] is getting greener every year.',
    when: { at: '2032-08-20' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { spark: 3, mood: 2 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-ai-rules', kind: 'history', tags: ['history', 'security', 'forecast'], art: 'news', pause: 'never',
    title: 'Safety rules for AI',
    text: 'Countries agree on safety rules for AI, like the rules for cars and planes. Every company needs people who know [[security|security]].',
    when: { at: '2033-02-01' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read the new rules', fx: { xp: { security: 25 }, hours: 1 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-ai-tutors', kind: 'history', tags: ['history', 'ai', 'forecast'], art: 'kids', pause: 'important',
    title: 'A patient teacher for everyone',
    text: 'Personal AI tutors explain anything, as slowly as you need. Children and adults learn faster than ever.',
    when: { at: '2034-09-01' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'try', label: 'Learn something new with one', fx: { spark: 6, open: 'tab:learn' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-green-computing', kind: 'history', tags: ['history', 'pc', 'forecast'], art: 'chip', pause: 'never',
    title: 'Computers that save power',
    text: 'New rules ask every computer to waste less power. A good power supply ([[PSU|psu]]) and fewer [[watts|watt]] now save real money.',
    when: { at: '2037-04-22' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'read', label: 'Read more about it', fx: { xp: { hardware: 15 }, codex: 'electricity' }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-tiny-machines', kind: 'history', tags: ['history', 'pc', 'forecast'], art: 'pc', pause: 'never',
    title: 'Small, silent and fast',
    text: 'A home computer the size of a book beats a big desktop PC from 2025. It makes no sound at all.',
    when: { at: '2039-06-10' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'shop', label: 'Look in the shop', fx: { spark: 2, open: 'tab:pc' } },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 }, auto: true }] },

  { id: 'news-self-driving', kind: 'history', tags: ['history', 'forecast'], art: 'city', pause: 'never',
    title: 'Cars that drive themselves',
    text: 'In your city most taxis and buses now drive themselves. People read, rest or call home on the way.',
    when: { at: '2040-09-01' },
    wait: 3, ignore: 'later',
    choices: [
      { id: 'ride', label: 'Take a ride to see', fx: { spark: 3, mood: 3, money: -50 }, auto: true },
      { id: 'later', label: 'Back to your day', fx: { calm: 1 } }] },

  { id: 'news-moon-base', kind: 'history', tags: ['history', 'forecast'], art: 'news', pause: 'important',
    title: 'Lights on the Moon',
    text: 'A small research base opens on the Moon. Its computers were tested by people like you.',
    when: { at: '2041-07-20' },
    wait: 3, ignore: 'watch',
    choices: [
      { id: 'watch', label: 'Watch it live with family', fx: { spark: 8, mood: 6, kids: 3, love: 2 }, auto: true },
      { id: 'later', label: 'Read the news tomorrow', fx: { spark: 3 } }] },

  // the closing card of chapter 4; the AI tools skill opens the same day (data/skills.js)
  { id: 'news-chatgpt', kind: 'history', tags: ['history', 'ai'], art: 'news', pause: 'always',
    title: 'Something new arrived',
    text: 'A [[chatbot|chatbot]] called ChatGPT answers any question and even writes code. Something new arrived. Everyone is talking about it.',
    when: { at: '2022-11-30' },
    choices: [
      { id: 'try', label: 'Try it this evening', fx: { spark: 10, xp: { ai: 40 }, hours: 1, term: 'chatbot' }, auto: true },
      { id: 'later', label: 'Read about it later', fx: { calm: 1 } }] },

  // ── market ──

  { id: 'market-cloud-hot', kind: 'market', tags: ['market', 'devops'], art: 'news', pause: 'important',
    title: 'Companies want cloud skills',
    text: 'More and more companies move their servers into the [[cloud|cloud]]. Jobs that need [[DevOps|devops]] skills pay more this year.',
    when: { from: '2014-07', to: '2021-12', on: 'month', if: [['$student', '==', false], ['$skill.devops', '<', 4]], chance: 0.05, cooldownDays: 900, weight: 1 },
    wait: 3, ignore: 'keep',
    choices: [
      { id: 'learn', label: 'Plan to learn it', fx: { spark: 3, open: 'tab:learn' } },
      { id: 'keep', label: 'Stay with your skills', fx: { calm: 2 }, auto: true }] },

  // the market's moods by year (spec/career.md › The market): news about the demand for a skill, with a way to act
  { id: 'market-mobile-hot', kind: 'market', tags: ['market', 'mobile'], art: 'phone', pause: 'never',
    title: 'Phone apps pay well',
    text: 'Every shop and bank wants its own phone [[app|app]] now. People who can build them are hard to find.',
    when: { from: '2011-01', to: '2015-12', on: 'month', if: [['$skill.mobile', '<', 4]], chance: 0.04, cooldownDays: 700, weight: 1 },
    wait: 3, ignore: 'keep',
    choices: [
      { id: 'learn', label: 'Plan to learn it', fx: { spark: 3, open: 'tab:learn' } },
      { id: 'keep', label: 'Stay with your skills', fx: { calm: 2 }, auto: true }] },

  { id: 'market-data-hot', kind: 'market', tags: ['market', 'data'], art: 'news', pause: 'never',
    title: 'Data people wanted',
    text: 'Companies collect more data than they can read. Jobs in [[machine learning|machine-learning]] pay a lot this year.',
    when: { from: '2016-06', to: '2022-10', on: 'month', if: [['$student', '==', false], ['$skill.data', '<', 4]], chance: 0.04, cooldownDays: 700, weight: 1 },
    wait: 3, ignore: 'keep',
    choices: [
      { id: 'learn', label: 'Plan to learn it', fx: { spark: 3, open: 'tab:learn' } },
      { id: 'keep', label: 'Stay with your skills', fx: { calm: 2 }, auto: true }] },

  { id: 'market-security-hot', kind: 'market', tags: ['market', 'security'], art: 'news', pause: 'never',
    title: 'Guards for the data',
    text: 'After many leaks, every company looks for people who know [[security|security]]. The demand grows every year.',
    when: { from: '2018-06', on: 'month', if: [['$student', '==', false], ['$skill.security', '<', 4]], chance: 0.03, cooldownDays: 1000, weight: 1 },
    wait: 3, ignore: 'keep',
    choices: [
      { id: 'learn', label: 'Plan to learn it', fx: { spark: 3, open: 'tab:learn' } },
      { id: 'keep', label: 'Stay with your skills', fx: { calm: 2 }, auto: true }] },

  { id: 'market-games-boom', kind: 'market', tags: ['market', 'gamedev'], art: 'home', pause: 'never',
    title: 'Everyone plays at home',
    text: 'With everyone at home, people play more games than ever. Game studios hire again.',
    when: { from: '2020-04', to: '2021-06', on: 'month', if: [['$student', '==', false]], chance: 0.05, once: true, weight: 1 },
    wait: 3, ignore: 'play',
    choices: [
      { id: 'offers', label: 'Look at the job offers', fx: { spark: 2, open: 'tab:career' } },
      { id: 'play', label: 'Play a game tonight', fx: { mood: 4, hours: 2 }, auto: true }] },

  { id: 'market-legacy', kind: 'market', tags: ['market', 'work'], art: 'office', pause: 'never',
    title: 'Old code, good pay',
    text: 'Banks still run programs written 30 years ago ([[legacy code|legacy-code]]). Few people want that work, so it pays well and is calm.',
    when: { from: '2015-01', on: 'month', if: [['$employed', '==', true], ['$skill.backend', '>=', 4]], chance: 0.02, cooldownDays: 1500, weight: 1 },
    wait: 3, ignore: 'pass',
    choices: [
      { id: 'offers', label: 'Look at the job offers', fx: { open: 'tab:career' } },
      { id: 'pass', label: 'Keep your current work', fx: { calm: 1 }, auto: true }] },

  { id: 'market-remote-abroad', kind: 'market', tags: ['market', 'work'], art: 'home-office', pause: 'never',
    title: 'A job from another country',
    text: 'Your English is good enough now. Companies abroad hire [[remote|remote]] people, and some pay more than at home.',
    when: { from: '2021-01', on: 'month', if: [['$student', '==', false], ['$skill.english', '>=', 5]], chance: 0.02, cooldownDays: 1000, weight: 1 },
    wait: 3, ignore: 'pass',
    choices: [
      { id: 'offers', label: 'Look at the job offers', fx: { spark: 2, open: 'tab:career' } },
      { id: 'pass', label: 'Keep your current work', fx: { calm: 1 }, auto: true }] },

  { id: 'market-hiring-freeze', kind: 'market', tags: ['market', 'work'], art: 'news', pause: 'important',
    title: 'Few offers this season',
    text: 'Many companies stopped hiring for a while ([[hiring freeze|hiring-freeze]]). Offers come slowly now, and that is not about you.',
    when: { from: '2022-11', to: '2023-12', on: 'month', if: [['$student', '==', false], ['$employed', '==', false]], chance: 0.3, cooldownDays: 240, weight: 1 },
    wait: 3, ignore: 'learn',
    choices: [
      { id: 'learn', label: 'Use the time to learn', fx: { calm: 3, spark: 2, open: 'tab:learn' }, auto: true },
      { id: 'project', label: 'Build a project to show', fx: { spark: 6, rep: 2, xp: { web: 30, backend: 20 }, hours: 6, term: 'portfolio' } }] },

  { id: 'market-juniors-hard', kind: 'market', tags: ['market', 'work'], art: 'cafe', pause: 'important',
    title: 'The first job is harder now',
    text: 'This year companies want few beginners ([[juniors|junior]]). A [[portfolio|portfolio]] of real projects helps you stand out.',
    when: { from: '2023-01', to: '2025-12', on: 'month', if: [['$student', '==', false], ['$employed', '==', false], ['$title', '==', null]],
      chance: 0.3, cooldownDays: 300, weight: 1 },
    wait: 3, ignore: 'project',
    choices: [
      { id: 'project', label: 'Build a project to show', fx: { spark: 6, rep: 2, xp: { web: 30, backend: 20 }, hours: 6 }, auto: true },
      { id: 'max', label: 'Ask Max for advice', fx: { calm: 4, friends: 3 },
        odds: [{ p: 0.4, fx: { rep: 3 }, text: 'Max sends your CV to a friend who is hiring.' }] }] },

  // "Will AI take my job?" (spec/timeline.md, chapter 5): Calm − unless the hero knows the AI tools
  { id: 'market-ai-fear', kind: 'market', tags: ['market', 'ai'], art: 'desk', pause: 'important',
    title: 'Will AI take my job?',
    text: 'Everyone asks if AI will do the programmers\' work. Those who use an [[AI assistant|ai-assistant]] well say it does the boring part.',
    when: { from: '2023-04', to: '2026-12', on: 'month', if: [['$student', '==', false], ['$skill.ai', '<', 3]], chance: 0.1, cooldownDays: 365, weight: 1 },
    wait: 3, ignore: 'worry',
    choices: [
      { id: 'learn', label: 'Learn to work with AI', fx: { calm: 4, spark: 3, xp: { ai: 30 }, open: 'tab:learn' }, auto: true },
      { id: 'talk', label: 'Talk it over with a friend', fx: { calm: 3, friends: 2 } },
      { id: 'worry', label: 'Try not to think about it', fx: { calm: -5 } }] },

  { id: 'market-ai-required', kind: 'market', tags: ['market', 'ai'], art: 'news', pause: 'never',
    title: 'Job ads ask for AI',
    text: 'More and more job offers say "AI tools" in their list. Teams that use them well get more done.',
    when: { from: '2024-01', on: 'month', if: [['$student', '==', false], ['$skill.ai', '<', 4]], chance: 0.04, cooldownDays: 600, weight: 1 },
    wait: 3, ignore: 'keep',
    choices: [
      { id: 'learn', label: 'Plan to learn it', fx: { spark: 3, open: 'tab:learn' }, auto: true },
      { id: 'keep', label: 'Stay with your skills', fx: { calm: 1 } }] },

  { id: 'market-web-cooling', kind: 'market', tags: ['market', 'web'], art: 'news', pause: 'never',
    title: 'Plain web pages cool down',
    text: 'AI now builds simple web pages fast. [[Frontend|frontend]] jobs ask for more: design, speed or AI skills.',
    when: { from: '2023-06', to: '2026-12', on: 'month', if: [['$skill.web', '>=', 4], ['$skill.ai', '<', 3]], chance: 0.04, once: true, weight: 1 },
    wait: 3, ignore: 'keep',
    choices: [
      { id: 'learn', label: 'Add a second skill', fx: { spark: 3, open: 'tab:learn' }, auto: true },
      { id: 'keep', label: 'Stay with your skills', fx: { calm: -1 } }] },

  // money: the index fund's real dips (spec/life.md › Money): "time in the market"
  { id: 'market-dip-2020', kind: 'market', tags: ['market', 'money'], art: 'news', pause: 'important',
    title: 'The fund falls fast',
    text: 'Your [[index fund|index-fund]] lost a third in a month ([[market dip|market-dip]]). Funds have always climbed back after a dip, though it can take a while.',
    when: { from: '2020-03', to: '2020-04', on: 'month', if: [['money.fund', '>', 0]], chance: 1, once: true, weight: 1 },
    wait: 3, ignore: 'wait',
    choices: [
      { id: 'wait', label: 'Keep it and wait', fx: { calm: 3, term: 'market-dip' }, auto: true },
      { id: 'watch', label: 'Check it every day', fx: { calm: -6, hours: 1 } }] },

  { id: 'market-dip-2022', kind: 'market', tags: ['market', 'money'], art: 'news', pause: 'never',
    title: 'A slow year for funds',
    text: 'The [[index fund|index-fund]] slides down month after month. Money you will not need for years can wait it out.',
    when: { from: '2022-05', to: '2022-10', on: 'month', if: [['money.fund', '>', 0]], chance: 0.3, once: true, weight: 1 },
    wait: 3, ignore: 'wait',
    choices: [
      { id: 'wait', label: 'Keep it and wait', fx: { calm: 2 }, auto: true },
      { id: 'watch', label: 'Check it every day', fx: { calm: -4, hours: 1 } }] },

  { id: 'market-rates-rise', kind: 'market', tags: ['market', 'money', 'home'], art: 'home', pause: 'important',
    title: 'The home loan costs more',
    text: 'Banks raised the price of borrowing ([[interest|interest]]). Your [[mortgage|mortgage]] now costs more each month.',
    when: { from: '2022-09', to: '2023-09', on: 'month', if: [['money.mortgage', '!=', null]], chance: 0.5, once: true, weight: 1 },
    wait: 3, ignore: 'budget',
    choices: [
      { id: 'budget', label: 'Look at your budget', fx: { calm: 3, open: 'tab:money' }, auto: true },
      { id: 'cut', label: 'Cook at home more', fx: { calm: 2, money: 300, hours: 3 } }] },

  // ── life ──

  { id: 'max-birthday-bbq', kind: 'invite', tags: ['friends', 'max'], art: 'party', pause: 'important',
    title: "Max's birthday",
    text: 'Max invites you to a birthday barbecue on Saturday. Half of your old university group will be there.',
    when: { from: '2014-07', dow: [3, 4], hours: [12, 20], if: [['$student', '==', false]], chance: 0.004, cooldownDays: 330, weight: 1 },
    wait: 3, ignore: 'skip',
    choices: [
      { id: 'go', label: 'Go to the barbecue', fx: { friends: 8, mood: 5, rest: -3, money: -300, hours: 5 },
        odds: [{ p: 0.25, fx: { rep: 2 }, text: 'An old classmate tells you about a job at her company.' }], auto: true },
      { id: 'gift', label: 'Send a gift', fx: { friends: 3, money: -250 } },
      { id: 'skip', label: 'Stay home', fx: { friends: -3, rest: 2 } }] },

  // ── mishaps ──

  // a keyboard of the desk (S.desk.items.keyboard) only; a dead one goes to the bin (fx deskBroke), so the shop sells a
  // new one; "the laptop's own keys" only when the computer in use is a laptop
  { id: 'coffee-keyboard', kind: 'mishap', tags: ['mishap', 'desk'], art: 'desk', pause: 'important',
    title: 'Coffee on the keyboard',
    text: 'A full cup tips over onto the keyboard. Some keys stick now, and the space bar is silent.',
    when: { from: '2010-09', hours: [8, 22], if: [['desk.items.keyboard', '!=', null]], chance: 0.002, cooldownDays: 400, weight: 1 },
    wait: 2, ignore: 'dry',
    choices: [
      { id: 'buy', label: 'Buy a new keyboard', fx: { calm: 2, deskBroke: 'keyboard', open: 'shop:keyboard' } },
      { id: 'dry', label: 'Dry it for a day', fx: { calm: -2, hours: 0.5 },
        odds: [{ p: 0.5, fx: { mood: -2, deskBroke: 'keyboard' }, text: 'It does not come back to life. The keyboard goes to the bin.' }], auto: true },
      { id: 'laptop', label: "Use the laptop's own keys", fx: { back: -3, deskBroke: 'keyboard' }, needs: [['$has', 'laptop']], hide: true }] },

  // no copy of the files: the card teaches backups (disk-dies-backup is the lucky twin). Never rolled: the computer
  // sim offers it when a drive of the computer in use really breaks (its wear, S.computer.machines[].wear; param
  // part). The dead drive stays broken until a new one takes its place (the shop opens with the drives) or, with
  // nothing ordered, a repair shop fixes it after PC_BROKEN_REPAIR_DAYS. The title stays: the Life feed keeps it
  { id: 'disk-dies', kind: 'mishap', tags: ['mishap', 'pc'], art: 'pc', pause: 'always',
    title: 'The disk clicks',
    text: 'Your drive ({part}) stops, and the computer needs a new one. A copy of your files ([[backup|backup]]) would save them now.',
    when: { on: 'life', chance: 1, cooldownDays: 0 },
    params: { part: ['pick', ['hdd-travelstar-160']] },   // the broken drive, filled by sim/computer.js
    choices: [
      { id: 'rescue', label: 'Pay to rescue the files', fx: { money: -2500, calm: -3, codex: 'backups', open: 'shop:storage' },
        odds: [{ p: 0.7, fx: { calm: 5 }, text: 'Most of your files come back.' }], auto: true },
      { id: 'let-go', label: 'Let the files go', fx: { mood: -6, spark: -4, xp: { hardware: 20 }, codex: 'backups', open: 'shop:storage' } }] },

  // ── life: friends ──

  { id: 'uni-friend-birthday', kind: 'invite', tags: ['friends'], art: 'party', pause: 'important',
    title: "Lena's birthday",
    text: 'Lena from your university group turns a year older on Saturday. She rents a small hall with music and cake.',
    when: { from: '2014-07', dow: [2, 3, 4], hours: [12, 20], if: [['$student', '==', false]], chance: 0.003, cooldownDays: 330, weight: 1 },
    wait: 3, ignore: 'card',
    choices: [
      { id: 'party', label: 'Go to the party', fx: { friends: 7, mood: 5, rest: -3, money: -250, hours: 4 }, auto: true },
      { id: 'card', label: 'Send a card and call her', fx: { friends: 3, mood: 1 } },
      { id: 'skip', label: 'Skip it this year', fx: { friends: -3, rest: 2 } }] },

  { id: 'colleague-cake', kind: 'invite', tags: ['friends', 'work'], art: 'office', pause: 'never',
    title: 'Cake at the office',
    text: 'A colleague turns 30 and brings a huge chocolate cake. The team collects money for a gift.',
    when: { from: '2014-07', dow: [0, 1, 2, 3, 4], hours: [10, 15], if: [['$employed', '==', true]], chance: 0.004, cooldownDays: 120, weight: 1 },
    wait: 2, ignore: 'join',
    choices: [
      { id: 'join', label: 'Chip in 100 and sing', fx: { friends: 3, mood: 3, money: -100 }, auto: true },
      { id: 'slice', label: 'Just take a slice', fx: { mood: 2, weightKg: 0.1 } }] },

  { id: 'friends-cabin-weekend', kind: 'invite', tags: ['friends'], art: 'park', pause: 'important',
    title: 'A weekend away with friends',
    text: 'Friends book a cabin in the forest for the weekend. A sauna, a lake and no laptops allowed.',
    when: { from: '2014-07', dow: [0, 1, 2], hours: [12, 20], if: [['$student', '==', false], ['$month', 'in', [5, 6, 7, 8, 9]]], chance: 0.004, cooldownDays: 200, weight: 1 },
    wait: 3, ignore: 'home',
    choices: [
      { id: 'go', label: 'Pack a bag and go', fx: { friends: 10, mood: 8, calm: 8, money: -1200, hours: 8 }, auto: true },
      { id: 'day', label: 'Come for Saturday only', fx: { friends: 5, mood: 4, money: -400, hours: 4 } },
      { id: 'home', label: 'Rest at home this time', fx: { rest: 4, friends: -2 } }] },

  { id: 'board-game-night', kind: 'invite', tags: ['friends'], art: 'home', pause: 'never',
    title: 'Board games on Friday',
    text: 'Max hosts a board game night: snacks, laughter and a game that lasts three hours.',
    when: { from: '2014-07', dow: [3, 4], hours: [12, 18], if: [['$student', '==', false]], chance: 0.006, cooldownDays: 45, weight: 1 },
    wait: 2, ignore: 'pass',
    choices: [
      { id: 'play', label: 'Bring chips and play', fx: { friends: 5, mood: 5, money: -60, hours: 3 }, auto: true },
      { id: 'pass', label: 'Have a quiet evening', fx: { rest: 2, friends: -1 } }] },

  { id: 'football-friends', kind: 'invite', tags: ['friends', 'sport'], art: 'park', pause: 'important',
    title: 'Football on Sundays',
    text: 'Old friends play football in the park every Sunday morning. They are one player short.',
    when: { from: '2014-07', hours: [10, 20], if: [['$student', '==', false], ['routine.choices.sport', '!=', 'football']], chance: 0.003, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'join', label: 'Join the team', fx: { friends: 6, fitness: 3, mood: 4, open: 'tab:day' }, auto: true },
      { id: 'once', label: 'Play once for fun', fx: { friends: 3, fitness: 1, energy: -5, hours: 2 } },
      { id: 'no', label: 'Say you are busy', fx: { friends: -1 } }] },

  // ── life: Max and Dana ──

  { id: 'max-wedding', kind: 'invite', tags: ['friends', 'max'], art: 'wedding', pause: 'important',
    title: 'Max is getting married',
    text: 'Max found his person, and the wedding is in June. He asks you to say a few words at the dinner.',
    when: { from: '2018-01', to: '2022-12', hours: [18, 22], if: [['$student', '==', false]], chance: 0.002, once: true, weight: 1 },
    choices: [
      { id: 'speech', label: 'Write a funny speech', fx: { friends: 12, mood: 8, calm: -3, money: -1500, xp: { comm: 30 }, hours: 6 }, auto: true },
      { id: 'guest', label: 'Come as a guest', fx: { friends: 8, mood: 6, money: -1500, hours: 6 } },
      { id: 'gift', label: 'Send a big gift', fx: { friends: 3, money: -1000 } }] },

  // `startupJoin` (flag): true — the career sim (S3·A) starts the startup path (S.career.side) or a job at Max's
  // company; false — said no, so max-startup-again may come in chapter 5
  { id: 'max-startup-offer', kind: 'story', tags: ['max', 'work'], art: 'cafe', pause: 'always',
    title: "Max's company",
    text: 'Max quit his job to build his own company: a [[startup|startup]]. He wants you as the first programmer, for a smaller [[salary|salary]] and a share ([[equity|equity]]).',
    when: { from: '2017-01', to: '2019-12', hours: [18, 22], if: [['$employed', '==', true]], chance: 0.003, once: true, weight: 1 },
    choices: [
      { id: 'join', label: 'Join Max', fx: { spark: 15, calm: -6, friends: 6, flag: { startupJoin: true }, open: 'tab:career' } },
      { id: 'evenings', label: 'Help on some evenings', fx: { spark: 6, friends: 4, xp: { product: 30, backend: 20 }, hours: 4, flag: { startupJoin: false } }, auto: true },
      { id: 'no', label: 'Wish him luck', fx: { calm: 2, friends: 1, flag: { startupJoin: false } } }] },

  // the second chance in chapter 5, only after a "no" in chapter 3 (startupJoin === false)
  { id: 'max-startup-again', kind: 'story', tags: ['max', 'work'], art: 'cafe', pause: 'always',
    title: 'Max tries again',
    text: 'Max is starting a new [[startup|startup]], this time with AI helpers. "Last chance to build it together!"',
    when: { from: '2023-01', to: '2027-12', hours: [18, 22], if: [['$employed', '==', true], ['flags.startupJoin', '==', false]], chance: 0.003, once: true, weight: 1 },
    choices: [
      { id: 'join', label: 'Join him this time', fx: { spark: 15, calm: -6, friends: 6, flag: { startupJoin: true }, open: 'tab:career' } },
      { id: 'advise', label: 'Be his adviser', fx: { spark: 5, friends: 4, xp: { product: 30, lead: 15 }, hours: 3 }, auto: true },
      { id: 'no', label: 'Stay where you are', fx: { calm: 3 } }] },

  // the startup's yearly turn (sim/career.js › startupTurn offers them, never rolled; params company, n): investors,
  // a new idea, a buyer's offer that waits for the hero's answer (fx startup: Career.startupAnswer), the end
  { id: 'startup-funded', kind: 'story', tags: ['work', 'startup'], art: 'office', pause: 'important',
    title: 'Investors for {company}',
    text: 'Investors put money into your [[startup|startup]]. From now on it pays you {n} a month.',
    when: { on: 'life', chance: 1, cooldownDays: 0 },
    params: { company: ['pick', ['Byteforge']], n: ['int', 20000, 30000] },
    choices: [
      { id: 'ok', label: 'Great, back to work', fx: { mood: 5, spark: 4 }, auto: true },
      { id: 'party', label: 'Celebrate with the team', fx: { mood: 8, friends: 4, money: -400, hours: 3 } }] },
  { id: 'startup-pivot', kind: 'story', tags: ['work', 'startup'], art: 'office', pause: 'important',
    title: 'A new idea for {company}',
    text: 'Few people wanted the first idea of your [[startup|startup]]. The team tries a new one, as many startups do.',
    when: { on: 'life', chance: 1, cooldownDays: 0 },
    params: { company: ['pick', ['Byteforge']] },
    choices: [
      { id: 'ok', label: 'Try the new idea', fx: { spark: 3, calm: -2 }, auto: true },
      { id: 'rest', label: 'Take a weekend off first', fx: { rest: 6, calm: 3 } }] },
  { id: 'startup-buyout', kind: 'story', tags: ['work', 'startup'], art: 'office', pause: 'always',
    title: 'A buyer for {company}',
    text: 'A bigger company wants to buy your [[startup|startup]]: your share ([[equity|equity]]) is {n}. Sell, and your job there ends. Keep building, and next year it is sold or closed.',
    when: { on: 'life', chance: 1, cooldownDays: 0 },
    params: { company: ['pick', ['Byteforge']], n: ['int', 100000, 600000] },
    choices: [
      { id: 'sell', label: 'Sell your share', fx: { startup: 'sell', mood: 8, calm: 4 }, auto: true },
      { id: 'keep', label: 'Keep building', fx: { startup: 'keep', spark: 5, calm: -4 } }] },
  { id: 'startup-closed', kind: 'story', tags: ['work', 'startup'], art: 'office', pause: 'always',
    title: '{company} closes',
    text: 'The money ran out, and your [[startup|startup]] closes. It is not a loss: you learned a lot about products and people. Now you look for a new job.',
    when: { on: 'life', chance: 1, cooldownDays: 0 },
    params: { company: ['pick', ['Byteforge']] },
    choices: [
      { id: 'ok', label: 'Look at the job offers', fx: { calm: -3, open: 'tab:career' }, auto: true },
      { id: 'rest', label: 'Rest for a while first', fx: { rest: 8, calm: 4, mood: -2 } }] },

  // `mentorDana` (flag) — the career sim's mentor method (S.people.mentor = 'dana') may read it
  { id: 'dana-mentor', kind: 'chance', tags: ['work', 'dana'], art: 'office', pause: 'important',
    title: 'Dana offers to help',
    text: 'Dana, the calm [[senior|senior]] from your team, sees you stuck on a task. "Want to go through it together on Fridays?" A [[mentor|mentor]] helps you grow faster.',
    when: { from: '2014-07', to: '2017-12', dow: [0, 1, 2, 3, 4], hours: [10, 16], if: [['$employed', '==', true], ['career.history.length', '==', 0]], chance: 0.01, once: true, weight: 2 },
    choices: [
      { id: 'yes', label: 'Say yes, gladly', fx: { calm: 4, spark: 5, xp: { fund: 40, comm: 20 }, flag: { mentorDana: true } }, auto: true },
      { id: 'alone', label: 'Try to manage alone', fx: { calm: -2, xp: { fund: 15 } } }] },

  // ── life: conferences and talks ──

  // `conference` (flag) — chapter 2's life goal; also opens the partner's meeting at a conference
  { id: 'conference-trip', kind: 'invite', tags: ['work', 'conference'], art: 'conference', pause: 'important',
    title: 'A conference in another city',
    text: 'Two days of talks about new tools, in a big hall full of programmers. A [[conference|conference]] is a place to learn and to meet people.',
    when: { from: '2014-09', hours: [10, 16], if: [['$student', '==', false]], chance: 0.003, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'job', label: 'Go on the company budget', fx: { spark: 12, rep: 3, xp: { web: 30, backend: 30, comm: 20 }, rest: -4, hours: 10, flag: { conference: true }, achieve: 'first-conference' },
        needs: [['$employed', '==', true]], why: 'It needs a job: the company pays for the trip.',
        odds: [{ p: 0.7, fx: { rep: 3 }, text: 'Two new contacts give you their cards.' }], auto: true },
      { id: 'own', label: 'Go on your own money', fx: { spark: 12, rep: 3, xp: { web: 30, backend: 30, comm: 20 }, rest: -4, money: -3500, hours: 10, flag: { conference: true }, achieve: 'first-conference' },
        odds: [{ p: 0.7, fx: { rep: 3 }, text: 'Two new contacts give you their cards.' }] },
      { id: 'videos', label: 'Watch the videos later', fx: { spark: 3, xp: { web: 10 }, hours: 2 } }] },

  // `talk` (flag) — the dream "Speak at a conference"
  { id: 'talk-invite', kind: 'chance', tags: ['work', 'conference'], art: 'conference', pause: 'always',
    title: 'Will you give a talk?',
    text: 'The organisers of a [[conference|conference]] read about your work. They invite you to speak for 30 minutes on stage.',
    when: { from: '2016-01', hours: [10, 18], if: [['$student', '==', false], ['career.reputation', '>=', 30]], chance: 0.004, cooldownDays: 400, weight: 1 },
    choices: [
      { id: 'speak', label: 'Say yes and prepare', fx: { calm: -5, spark: 10, rep: 8, xp: { comm: 60, lead: 20 }, hours: 12, flag: { talk: true }, achieve: 'speaker' },
        odds: [{ p: 0.5, fx: { mood: 8 }, text: 'The hall claps, and people ask questions for ages.' }], auto: true },
      { id: 'decline', label: 'Thank them, maybe next year', fx: { calm: 2 } }] },

  { id: 'meetup-talk', kind: 'chance', tags: ['work'], art: 'cafe', pause: 'important',
    title: 'Ten minutes at a meetup',
    text: 'A small evening [[meetup|meetup]] of local programmers needs one more speaker. Ten minutes about anything you know well.',
    when: { from: '2014-09', dow: [0, 1, 2, 3], hours: [10, 17], if: [['$student', '==', false], ['career.reputation', '>=', 12]], chance: 0.004, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'talk', label: 'Show what you built', fx: { calm: -3, spark: 6, rep: 4, xp: { comm: 30 }, hours: 5 },
        odds: [{ p: 0.4, fx: { friends: 3 }, text: 'You leave with three new friends from the trade.' }], auto: true },
      { id: 'listen', label: 'Go and just listen', fx: { spark: 3, friends: 2, hours: 3 } },
      { id: 'no', label: 'Not this time', fx: { rest: 2 } }] },

  { id: 'hackathon-city', kind: 'invite', tags: ['friends', 'work'], art: 'office', pause: 'important',
    title: 'The city hackathon',
    text: 'The city holds a weekend [[hackathon|hackathon]]: build something useful for the town in 48 hours.',
    when: { from: '2014-09', dow: [2, 3], hours: [10, 18], if: [['$student', '==', false]], chance: 0.003, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'join', label: 'Build with a team', fx: { rest: -10, sleepDebt: 5, spark: 14, friends: 4, xp: { web: 40, backend: 40, product: 20 }, rep: 3, hours: 12 },
        odds: [{ p: 0.15, fx: { money: 5000, rep: 5, mood: 8, achieve: 'hackathon-win' }, text: 'Your team wins first prize!' }] },
      { id: 'demo', label: 'Come to the final demos', fx: { spark: 5, friends: 2, hours: 3 }, auto: true },
      { id: 'rest', label: 'Keep the weekend calm', fx: { rest: 5, calm: 3 } }] },

  // ── life: holidays and sport ──

  { id: 'summer-vacation', kind: 'invite', tags: ['vacation'], art: 'beach', pause: 'important',
    title: 'Time for a holiday',
    text: 'Summer is coming. You have not had a real week off for ages. Where to?',
    when: { from: '2015-04', hours: [18, 22], if: [['$student', '==', false], ['$month', 'in', [4, 5, 6]]], chance: 0.01, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'sea', label: 'A week by the sea', fx: { money: -6000, mood: 12, calm: 15, rest: 10, burnout: -20, special: { kind: 'vacation', days: 7, place: 'sea' }, achieve: 'real-vacation' } },
      { id: 'cabin', label: 'A cheap cabin nearby', fx: { money: -1500, mood: 6, calm: 8, rest: 6, burnout: -8, special: { kind: 'vacation', days: 4, place: 'cabin' } }, auto: true },
      { id: 'home', label: 'Stay home and save', fx: { calm: -2 } }] },

  // time off on purpose, from the 💼 job view's *Plan time off* (ui/tabs/career.js: Events.offer('time-off')); offered
  // only (the hook `life` is never rolled). Each trip's effects line says whether its days are paid (sim/career.js › daysOffQuote)
  { id: 'time-off', kind: 'invite', tags: ['vacation'], art: 'beach', pause: 'always',
    title: 'Time off',
    text: 'A few days away from work. Where to?',
    when: { on: 'life', chance: 1, cooldownDays: 0 },
    choices: [
      { id: 'sea', label: 'A week by the sea', fx: { money: -6000, mood: 12, calm: 15, rest: 10, burnout: -20, special: { kind: 'vacation', days: 7, place: 'sea' }, achieve: 'real-vacation' } },
      { id: 'cabin', label: 'A cheap cabin nearby', fx: { money: -1500, mood: 6, calm: 8, rest: 6, burnout: -8, special: { kind: 'vacation', days: 4, place: 'cabin' } } },
      { id: 'no', label: 'Not now', fx: {} }] },

  { id: 'marathon-signup', kind: 'chance', tags: ['sport'], art: 'park', pause: 'important',
    title: 'The city marathon',
    text: 'The city marathon is in four months: 42 kilometres through the streets. Training would take four runs a week.',
    when: { from: '2015-01', hours: [7, 20], if: [['$student', '==', false], ['meters.fitness', '>=', 55]], chance: 0.003, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'sign', label: 'Sign up and train', fx: { money: -600, spark: 6, fitness: 2, open: 'tab:day', queue: [{ card: 'marathon-day', days: 120 }] }, auto: true },
      { id: 'cheer', label: 'Cheer from the side', fx: { mood: 2 } }] },

  // only from marathon-signup (fx.queue); `marathon` (flag) — the dream "Run a marathon"
  { id: 'marathon-day', kind: 'story', tags: ['sport'], art: 'park', pause: 'always',
    title: 'Marathon morning',
    text: 'Thousands of runners at the start line, music and drums. Your legs remember every training run.',
    when: { from: '2015-01' },
    choices: [
      { id: 'run', label: 'Run all the way', fx: { fitness: 4, mood: 12, energy: -25, rest: -6, flag: { marathon: true }, achieve: 'marathon' },
        odds: [{ p: 0.3, fx: { back: -4 }, text: 'Sore knees for a week, but you made it.' }], auto: true },
      { id: 'walk', label: 'Run, then walk the end', fx: { fitness: 2, mood: 8, energy: -15, flag: { marathon: true }, achieve: 'marathon' } }] },

  // ── life: opportunities ──

  { id: 'freelance-gig', kind: 'chance', tags: ['work', 'money'], art: 'desk', pause: 'important',
    title: 'A small website order',
    text: 'A bakery wants a simple website with its menu. It is a [[freelance|freelance]] job: about 20 hours of evenings, for {fee}.',
    when: { from: '2014-07', hours: [10, 20], if: [['$student', '==', false], ['$skill.web', '>=', 3]], chance: 0.004, cooldownDays: 150, weight: 1 },
    params: { fee: ['int', 4000, 9000] },
    choices: [
      { id: 'take', label: 'Take the order', fx: { money: '{fee}', calm: -3, rest: -3, xp: { web: 50, product: 15 }, hours: 6 },
        odds: [{ p: 0.3, fx: { rep: 2 }, text: 'The bakery tells everyone about you.' }] },
      { id: 'no', label: 'Keep your evenings free', fx: { calm: 2 }, auto: true }] },

  // `openSourceStar` (flag) — the career sim may make offers more likely for a year
  { id: 'open-source-noticed', kind: 'chance', tags: ['work'], art: 'desk', pause: 'important',
    title: 'Your project gets noticed',
    text: 'A small tool you shared for free ([[open source|open-source]]) suddenly has a thousand stars. People ask for new features.',
    when: { from: '2014-07', hours: [9, 22], if: [['routine.choices.side', '==', 'opensource'], ['$skill.fund', '>=', 3]], chance: 0.002, cooldownDays: 500, weight: 1 },
    choices: [
      { id: 'grow', label: 'Answer and keep improving it', fx: { spark: 10, rep: 8, calm: -3, xp: { comm: 20, fund: 20 }, hours: 4, flag: { openSourceStar: true }, achieve: 'open-source-star' }, auto: true },
      { id: 'helpers', label: 'Ask others to help', fx: { spark: 6, rep: 5, xp: { lead: 30 }, flag: { openSourceStar: true }, achieve: 'open-source-star' } }] },

  { id: 'recruiter-call', kind: 'chance', tags: ['work'], art: 'phone', pause: 'important',
    title: 'A call from a recruiter',
    text: 'A [[recruiter|recruiter]] calls: a company is looking for someone like you. "May I send you the details?"',
    when: { from: '2014-09', dow: [0, 1, 2, 3, 4], hours: [10, 16], if: [['$employed', '==', true], ['career.reputation', '>=', 15]], chance: 0.004, cooldownDays: 120, weight: 1 },
    wait: 3, ignore: 'no',
    choices: [
      { id: 'listen', label: 'Hear the details', fx: { spark: 2, open: 'tab:career' } },
      { id: 'no', label: 'Say you are happy now', fx: { calm: 2 }, auto: true }] },

  { id: 'article-shared', kind: 'chance', tags: ['work'], art: 'desk', pause: 'never',
    title: 'Many people read your article',
    text: 'You wrote down how you fixed a tricky problem. Thousands of programmers read it this week.',
    when: { from: '2014-09', hours: [9, 22], if: [['routine.choices.side', '==', 'blog']], chance: 0.004, cooldownDays: 200, weight: 1 },
    wait: 3, ignore: 'thanks',
    choices: [
      { id: 'next', label: 'Start the next article', fx: { spark: 8, rep: 5, xp: { comm: 30 }, hours: 3 }, auto: true },
      { id: 'thanks', label: 'Enjoy the kind words', fx: { mood: 6, rep: 3 } }] },

  { id: 'junior-asks-mentor', kind: 'chance', tags: ['work'], art: 'office', pause: 'important',
    title: 'Can you teach me?',
    text: 'A new [[junior|junior]] on the team asks you for help every day. "Could you be my [[mentor|mentor]]?"',
    when: { from: '2016-01', dow: [0, 1, 2, 3, 4], hours: [10, 16], if: [['$title', 'in', ['senior', 'lead', 'architect', 'staff', 'manager', 'head', 'cto']]], chance: 0.004, cooldownDays: 500, weight: 1 },
    choices: [
      { id: 'yes', label: 'Meet every week', fx: { spark: 6, mood: 5, xp: { lead: 50, comm: 30 }, hours: 2, achieve: 'mentor' }, auto: true },
      { id: 'busy', label: 'Point to good guides', fx: { calm: 2, xp: { comm: 5 } } }] },

  // `taughtCourse` (flag) — the dream "Teach others" (spec/timeline.md, 2036)
  { id: 'teach-course', kind: 'story', tags: ['work', 'forecast'], art: 'lecture', pause: 'always',
    title: 'Your university calls',
    text: 'Your old university asks you to teach one evening course this spring. Students would learn from your real work.',
    when: { from: '2036-01', hours: [10, 18], if: [['$student', '==', false]], chance: 0.004, once: true, weight: 2 },
    choices: [
      { id: 'teach', label: 'Teach the course', fx: { spark: 12, mood: 8, rep: 6, xp: { lead: 50, comm: 50 }, hours: 6, flag: { taughtCourse: true }, achieve: 'teacher' }, auto: true },
      { id: 'guest', label: 'Give one guest lesson', fx: { spark: 5, xp: { comm: 20 }, hours: 3 } },
      { id: 'no', label: 'Say there is no time', fx: { calm: 2 } }] },

  // ── life: the partner ──
  // The meeting cards set `partnerMet` (flag: how they met); the people sim (S4·A) creates S.people.partner
  // (stage 'dating') from it and asks the player for the name and the look.

  { id: 'meet-at-party', kind: 'chance', tags: ['love', 'friends'], art: 'party', pause: 'always',
    title: 'Someone new at the party',
    text: "At a friend's party you talk for an hour with someone you just met. The time flies.",
    when: { from: '2014-07', dow: [4, 5], hours: [19, 23], if: [['$not', 'partner'], ['$student', '==', false], ['meters.friends', '>=', 40]], chance: 0.004, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'number', label: 'Ask for their number', fx: { mood: 6, calm: -2, flag: { partnerMet: 'party' } } },
      { id: 'chat', label: 'Just enjoy the talk', fx: { mood: 4, friends: 2 }, auto: true }] },

  { id: 'meet-at-hobby', kind: 'chance', tags: ['love', 'sport'], art: 'park', pause: 'always',
    title: 'A friendly face at training',
    text: 'Someone from your sport group always waits for you after training. Today they ask if you want a coffee.',
    when: { from: '2014-07', hours: [17, 21], if: [['$not', 'partner'], ['$student', '==', false], ['routine.plans.weekday.sport', '>=', 1]], chance: 0.003, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'coffee', label: 'Go for that coffee', fx: { mood: 6, money: -60, flag: { partnerMet: 'hobby' } } },
      { id: 'later', label: 'Say maybe next time', fx: { mood: 1 }, auto: true }] },

  { id: 'meet-at-conference', kind: 'chance', tags: ['love', 'conference'], art: 'conference', pause: 'always',
    title: 'The same talks',
    text: 'At the [[conference|conference]] you keep choosing the same talks as one person. At lunch you finally sit together.',
    when: { from: '2014-09', hours: [11, 16], if: [['$not', 'partner'], ['flags.conference', '==', true]], chance: 0.002, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'dinner', label: 'Ask them to dinner', fx: { mood: 6, money: -300, flag: { partnerMet: 'conference' } } },
      { id: 'contact', label: 'Swap contacts for work', fx: { rep: 2 }, auto: true }] },

  // reads people.looking (the dating setting in the 🏠 Life tab)
  { id: 'meet-on-app', kind: 'chance', tags: ['love'], art: 'phone', pause: 'always',
    title: 'A match on the dating app',
    text: 'A dating [[app|app]] on your phone shows a match. They also love old games and long walks.',
    when: { from: '2014-07', hours: [19, 23], if: [['$not', 'partner'], ['people.looking', '==', true]], chance: 0.008, cooldownDays: 60, weight: 2 },
    choices: [
      { id: 'meet', label: 'Meet in a café', fx: { mood: 5, calm: -2, money: -100, flag: { partnerMet: 'app' } }, auto: true },
      { id: 'chat', label: 'Chat a little longer', fx: { mood: 2 } }] },

  { id: 'meet-colleague', kind: 'chance', tags: ['love', 'work'], art: 'office', pause: 'always',
    title: 'Lunch with the other team',
    text: 'Someone from the design team keeps laughing at your jokes in the kitchen. Today they ask you to lunch.',
    when: { from: '2014-07', dow: [0, 1, 2, 3, 4], hours: [11, 13], if: [['$not', 'partner'], ['$employed', '==', true]], chance: 0.002, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'lunch', label: 'Say yes to lunch', fx: { mood: 6, flag: { partnerMet: 'colleague' } } },
      { id: 'friends', label: 'Stay good work friends', fx: { friends: 3 }, auto: true }] },

  { id: 'first-date', kind: 'family', tags: ['love'], art: 'cafe', pause: 'important',
    title: 'A date idea',
    text: 'You have been seeing each other for a few weeks. What could make this weekend special?',
    when: { from: '2010-09', hours: [12, 20], if: [['$partnerStage', '==', 'dating']], chance: 0.02, cooldownDays: 60, weight: 1 },
    choices: [
      { id: 'picnic', label: 'A picnic in the park', fx: { love: 8, mood: 5, money: -150, hours: 3 }, auto: true },
      { id: 'cinema', label: 'Cinema and pizza', fx: { love: 6, mood: 4, money: -350, hours: 3 } },
      { id: 'cook', label: 'Cook dinner together', fx: { love: 7, mood: 4, money: -200, hours: 2 } }] },

  // `moveInWish` (flag) — the people and home sims (S4·A) offer the homes for two (partner stage → 'living')
  { id: 'move-in-together', kind: 'family', tags: ['love', 'home'], art: 'home', pause: 'always',
    title: 'One home for two?',
    text: 'You spend almost every evening together anyway. "What if we lived together?"',
    when: { from: '2014-07', hours: [18, 22], if: [['$partnerStage', '==', 'together'], ['$student', '==', false], ['meters.love', '>=', 55]], chance: 0.01, cooldownDays: 180, weight: 1 },
    choices: [
      { id: 'yes', label: 'Look for a home together', fx: { love: 10, mood: 8, flag: { moveInWish: true }, open: 'tab:life' }, auto: true },
      { id: 'wait', label: 'Wait a little longer', fx: { love: -2, calm: 2 } }] },

  // `engaged` (flag) — the people sim moves the stage to 'engaged'
  { id: 'proposal', kind: 'family', tags: ['love'], art: 'park', pause: 'always',
    title: 'A ring in your pocket',
    text: 'Life together feels right. You have been carrying a ring for a week, waiting for the moment.',
    when: { from: '2016-01', hours: [18, 22], if: [['$partnerStage', '==', 'living'], ['meters.love', '>=', 60]], chance: 0.006, cooldownDays: 240, weight: 1 },
    choices: [
      { id: 'ask', label: 'Ask by the river at sunset', fx: { love: 15, mood: 12, money: -4000, flag: { engaged: true } }, auto: true },
      { id: 'later', label: 'Wait for a better day', fx: { calm: -1 } }] },

  // `wedding` (flag: 'small' | 'big') — the people sim moves the stage to 'married'
  { id: 'wedding-plans', kind: 'family', tags: ['love', 'money'], art: 'wedding', pause: 'always',
    title: 'Planning the wedding',
    text: 'The date is set. A small wedding with the closest people, or a big party for everyone you know?',
    when: { from: '2016-01', hours: [18, 22], if: [['$partnerStage', '==', 'engaged']], chance: 0.02, once: true, weight: 1 },
    choices: [
      { id: 'small', label: 'A small, cosy wedding', fx: { money: -30000, love: 12, mood: 10, friends: 4, flag: { wedding: 'small' }, achieve: 'wedding' },
        needs: [['money.cash', '>=', 30000]], why: 'A small wedding costs about 30 000.', auto: true },
      { id: 'big', label: 'A big party for all', fx: { money: -150000, love: 15, mood: 14, friends: 12, flag: { wedding: 'big' }, achieve: 'wedding' },
        needs: [['money.cash', '>=', 150000]], why: 'A big wedding costs about 150 000.' },
      { id: 'office', label: 'Just sign the papers', fx: { money: -2000, love: 8, mood: 6, flag: { wedding: 'small' }, achieve: 'wedding' } }] },

  { id: 'partner-promotion', kind: 'family', tags: ['love'], art: 'home', pause: 'important',
    title: 'Good news at dinner',
    text: 'Your partner got a [[promotion|promotion]] at work today and cannot stop smiling.',
    when: { from: '2014-07', hours: [18, 21], if: [['$partnerStage', 'in', ['living', 'engaged', 'married']]], chance: 0.002, cooldownDays: 500, weight: 1 },
    choices: [
      { id: 'dinner', label: 'Take them out to dinner', fx: { love: 8, mood: 6, money: -600, hours: 3 }, auto: true },
      { id: 'cake', label: 'Bake a cake at home', fx: { love: 7, mood: 5, money: -100, hours: 2 } }] },

  // after moving in nobody leaves: a low Love brings this card, and Love always comes back with time together
  { id: 'rough-patch', kind: 'family', tags: ['love'], art: 'home', pause: 'always',
    title: 'A quiet week at home',
    text: 'Lately you two talk less and argue about small things. Every couple has weeks like this.',
    when: { from: '2014-07', hours: [19, 22], if: [['$partnerStage', 'in', ['living', 'engaged', 'married']], ['meters.love', '<', 35]], chance: 0.03, cooldownDays: 90, weight: 2 },
    choices: [
      { id: 'talk', label: 'Talk it through tonight', fx: { love: 10, calm: 4, hours: 2 }, auto: true },
      { id: 'away', label: 'Plan a weekend away', fx: { love: 14, mood: 6, calm: 5, money: -2500, hours: 8 } },
      { id: 'help', label: 'See a couples counsellor', fx: { love: 12, calm: 6, money: -1200, hours: 2 } }] },

  // `kidWish` (flag) — the joint decision; the people sim (S4·A) brings the child (spec/life.md › Kids). One card by
  // the kids there are (at most three): the first child, a brother or sister for the first, a third one; never while
  // a baby is on the way, the next ask only once the youngest is a year old. The picture 'family' (render/
  // vignettes-home.js) is the two of them on the sofa with the kids there are, at their real ages.
  { id: 'ready-for-child', kind: 'family', tags: ['love', 'kids'], art: 'family', pause: 'always',
    title: 'Are we ready?',
    text: 'Your partner holds a friend\'s baby and looks at you. A child means less sleep, less money and a lot of love.',
    when: { from: '2016-01', hours: [18, 22], if: [['$partnerStage', 'in', ['living', 'married']], ['$kids', '==', 0], ['$expecting', '==', false], ['$age', '>=', 26], ['meters.love', '>=', 55]], chance: 0.005, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'yes', label: 'Yes, we are ready', fx: { love: 10, mood: 8, calm: -3, flag: { kidWish: true } } },
      { id: 'later', label: 'In a year or two', fx: { calm: 2 }, auto: true }] },

  { id: 'ready-for-second', kind: 'family', tags: ['love', 'kids'], art: 'family', pause: 'always',
    params: { kid: ['kid', 0] },   // the first child's name
    title: 'A brother or a sister?',
    text: 'Your partner watches {kid} play and asks quietly. A little brother or sister for {kid}? Two kids mean less free time and money, and twice the hugs.',
    when: { from: '2016-01', hours: [18, 22], if: [['$partnerStage', 'in', ['living', 'married']], ['$kids', '==', 1], ['$youngestAge', '>=', 1], ['$expecting', '==', false], ['meters.love', '>=', 55]], chance: 0.005, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'yes', label: 'Yes, a second one', fx: { love: 8, mood: 6, calm: -4, kids: 3, flag: { kidWish: true } } },
      { id: 'later', label: 'In a year or two', fx: { calm: 2 }, auto: true }] },

  { id: 'ready-for-third', kind: 'family', tags: ['love', 'kids'], art: 'family', pause: 'always',
    params: { kid: ['kid', 0], kid2: ['kid', 1] },   // the two children's names
    title: 'A third one?',
    text: '{kid} and {kid2} chase each other round the sofa. Your partner laughs: "What about a third one?" A big family means a full home, busy days and a lot of love.',
    when: { from: '2016-01', hours: [18, 22], if: [['$partnerStage', 'in', ['living', 'married']], ['$kids', '==', 2], ['$youngestAge', '>=', 1], ['$expecting', '==', false], ['meters.love', '>=', 55]], chance: 0.004, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'yes', label: 'Yes, a big family', fx: { love: 6, mood: 6, calm: -6, kids: 2, flag: { kidWish: true } } },
      { id: 'later', label: 'Two is just right for now', fx: { calm: 3 }, auto: true }] },

  // ── life: kids ──
  // `kidBaby`, `kidSchool`, `kidTeen` (flags) are kept by the people sim: a child of 0–2, 7–15, 13–18 at home

  { id: 'first-word', kind: 'family', tags: ['kids'], art: 'kids', pause: 'important',
    title: 'The first word',
    text: 'Breakfast, a spoon on the floor, and then a clear little voice: "Again!" The very first word.',
    when: { from: '2016-01', hours: [7, 20], if: [['$kids', '>=', 1], ['flags.kidBaby', '==', true]], chance: 0.01, once: true, weight: 2 },
    choices: [
      { id: 'film', label: 'Film it for the grandparents', fx: { kids: 8, mood: 12, achieve: 'first-word' }, auto: true },
      { id: 'play', label: 'Drop the spoon again', fx: { kids: 10, mood: 10, achieve: 'first-word' } }] },

  { id: 'first-steps', kind: 'family', tags: ['kids'], art: 'kids', pause: 'never',
    title: 'The first steps',
    text: 'Three wobbly steps from the sofa to your arms. Then a proud fall onto a soft nappy.',
    when: { from: '2016-01', hours: [8, 20], if: [['$kids', '>=', 1], ['flags.kidBaby', '==', true]], chance: 0.008, cooldownDays: 400, weight: 1 },
    wait: 2, ignore: 'cheer',
    choices: [
      { id: 'cheer', label: 'Cheer and clap', fx: { kids: 6, mood: 10 }, auto: true },
      { id: 'walk', label: 'Practise in the park', fx: { kids: 8, mood: 8, fitness: 1, hours: 1 } }] },

  { id: 'kindergarten-cold', kind: 'family', tags: ['kids', 'health'], art: 'kindergarten', pause: 'important',
    title: 'A runny nose again',
    text: 'The little one brought another [[cold|cold]] home from [[kindergarten|kindergarten]]. Someone has to stay home for two days.',
    when: { from: '2016-01', hours: [7, 9], if: [['$kids', '>=', 1], ['flags.kidBaby', '==', true], ['$month', 'in', [10, 11, 12, 1, 2, 3]]], chance: 0.01, cooldownDays: 45, weight: 1 },
    choices: [
      { id: 'you', label: 'Stay home with them', fx: { kids: 6, perf: -2, energy: -5 },
        odds: [{ p: 0.4, fx: { illness: 'cold' }, text: 'You catch it too, two days later.' }], auto: true },
      { id: 'share', label: 'Take one day each', fx: { kids: 3, love: 2, perf: -1 },
        needs: [['$has', 'partner']], why: 'Needs a partner at home.' },
      { id: 'grandma', label: 'Ask the grandparents', fx: { kids: 1, calm: 2 } }] },

  { id: 'school-play', kind: 'family', tags: ['kids'], art: 'kids', pause: 'important',
    title: 'The school play',
    text: 'Your child plays a tree in the school play on Thursday at 14:00. "Will you come?"',
    when: { from: '2017-01', dow: [0, 1, 2], hours: [17, 21], if: [['$kids', '>=', 1], ['flags.kidSchool', '==', true]], chance: 0.006, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'go', label: 'Leave work early and go', fx: { kids: 12, mood: 8, perf: -1, hours: 2 }, auto: true },
      { id: 'video', label: 'Ask for a video', fx: { kids: -3, calm: -2 } }] },

  { id: 'homework-help', kind: 'family', tags: ['kids'], art: 'home', pause: 'never',
    title: 'Fractions at the kitchen table',
    text: '"I don\'t get fractions!" A notebook, a pencil and a tired face wait at the kitchen table.',
    when: { from: '2017-01', dow: [0, 1, 2, 3], hours: [17, 20], if: [['$kids', '>=', 1], ['flags.kidSchool', '==', true]], chance: 0.008, cooldownDays: 60, weight: 1 },
    wait: 1, ignore: 'pizza',
    choices: [
      { id: 'pizza', label: 'Explain it with a pizza', fx: { kids: 6, mood: 3, money: -100, hours: 1 }, auto: true },
      { id: 'video', label: 'Find a good video', fx: { kids: 2, hours: 0.5 } }] },

  { id: 'teen-wants-code', kind: 'family', tags: ['kids'], art: 'desk', pause: 'important',
    title: '"Can you teach me to code?"',
    text: 'Your teenager wants to make a game for friends. "You know how. Can you show me?"',
    when: { from: '2025-01', hours: [17, 21], if: [['$kids', '>=', 1], ['flags.kidTeen', '==', true]], chance: 0.006, once: true, weight: 1 },
    choices: [
      { id: 'weekly', label: 'Code together on Sundays', fx: { kids: 12, spark: 8, xp: { gamedev: 30, lead: 20 }, hours: 3 }, auto: true },
      { id: 'course', label: 'Find them a good course', fx: { kids: 4, money: -400 } }] },

  // `youngPcAsked` (flag) — the PC tab (S4·C) offers the build with the young one; the assembly gives 'young-pc'
  { id: 'young-one-pc', kind: 'family', tags: ['kids', 'pc'], art: 'pc', pause: 'always',
    title: 'Their first PC',
    text: 'Your child has saved money for months. "Will you help me build my own computer? Part by part, like you did."',
    when: { from: '2035-01', hours: [17, 21], if: [['$kids', '>=', 1], ['flags.kidTeen', '==', true]], chance: 0.01, once: true, weight: 2 },
    choices: [
      { id: 'build', label: 'Plan the build together', fx: { kids: 12, spark: 10, mood: 8, flag: { youngPcAsked: true }, open: 'tab:pc' }, auto: true },
      { id: 'later', label: 'Promise it for the summer', fx: { kids: -2, queue: [{ card: 'young-one-pc', days: 120 }] } }] },

  // the same bookend without kids: a neighbour's kid; `youngPcAsked` as above
  { id: 'neighbour-kid-pc', kind: 'family', tags: ['pc'], art: 'pc', pause: 'always',
    title: 'The neighbour asks',
    text: 'The 13-year-old next door has seen your desk. "Could you help me build a computer? I have saved up."',
    when: { from: '2035-01', hours: [16, 20], if: [['$kids', '==', 0], ['$student', '==', false]], chance: 0.004, once: true, weight: 2 },
    choices: [
      { id: 'build', label: 'Build it together', fx: { spark: 10, mood: 8, friends: 4, xp: { lead: 20 }, flag: { youngPcAsked: true }, open: 'tab:pc' }, auto: true },
      { id: 'list', label: 'Write them a parts list', fx: { mood: 3, xp: { hardware: 10 } } }] },

  // the end of the story (spec/timeline.md › Chapter 7): the guests are the result of 32 years of Friends and Family;
  // the Memoir follows (S5)
  { id: 'fiftieth-party', kind: 'story', tags: ['friends', 'family'], art: 'party', pause: 'always',
    title: 'Fifty!',
    text: 'The garden is full of lights and familiar faces. Everyone you kept close came to say happy birthday.',
    when: { on: 'birthday', if: [['$age', '==', 50]], chance: 1, once: true, weight: 1 },
    choices: [
      { id: 'speech', label: 'Raise a glass and thank them', fx: { mood: 15, friends: 8, kids: 8, love: 8 }, auto: true },
      { id: 'dance', label: 'Dance until midnight', fx: { mood: 15, friends: 10, energy: -15 } }] },

  // ── life: parents ──

  { id: 'parents-anniversary', kind: 'family', tags: ['family'], art: 'home', pause: 'important',
    title: "Your parents' anniversary",
    text: 'Your parents have been married for many years, and they plan a small dinner. Mum hopes you can come.',
    when: { from: '2014-07', hours: [10, 20], if: [['$student', '==', false]], chance: 0.002, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'go', label: 'Come with flowers', fx: { mood: 6, calm: 4, money: -300, hours: 5 }, auto: true },
      { id: 'gift', label: 'Send a photo book', fx: { mood: 3, money: -500 } },
      { id: 'call', label: 'Call and promise to visit', fx: { mood: 1, calm: -1 } }] },

  // `parentsHelped` (flag) — the people sim's S.people.parents.helped may count it
  { id: 'parents-garden', kind: 'family', tags: ['family'], art: 'home', pause: 'important',
    title: 'Help with the old house',
    text: 'Dad cannot climb ladders any more, and the gutters are full of leaves. Could you come for a weekend?',
    when: { from: '2028-01', dow: [0, 1, 2, 3], hours: [17, 21], if: [['$chapter', '>=', 6]], chance: 0.004, cooldownDays: 240, weight: 1 },
    choices: [
      { id: 'go', label: 'Spend the weekend there', fx: { mood: 5, calm: 3, energy: -8, fitness: 1, hours: 10, flag: { parentsHelped: true }, achieve: 'parents-helper' }, auto: true },
      { id: 'pay', label: 'Pay a handyman for them', fx: { money: -2000, calm: 2, flag: { parentsHelped: true }, achieve: 'parents-helper' } },
      { id: 'later', label: 'Promise next month', fx: { calm: -3 } }] },

  { id: 'parents-hospital', kind: 'family', tags: ['family', 'health'], art: 'hospital', pause: 'always',
    title: "Dad's new knee",
    text: 'Dad got a new knee joint in a routine operation. It went well, and he wants visitors.',
    when: { from: '2028-01', hours: [10, 18], if: [['$chapter', '>=', 6]], chance: 0.002, once: true, weight: 1 },
    choices: [
      { id: 'visit', label: 'Visit with his favourite cake', fx: { mood: 5, calm: 4, money: -150, hours: 4, flag: { parentsHelped: true }, achieve: 'parents-helper' }, auto: true },
      { id: 'stay', label: 'Help Mum for a week', fx: { mood: 4, calm: 2, perf: -2, energy: -6, hours: 12, flag: { parentsHelped: true }, achieve: 'parents-helper' } },
      { id: 'call', label: 'Call him every evening', fx: { mood: 2 } }] },

  { id: 'family-dinner', kind: 'family', tags: ['family'], art: 'home', pause: 'never',
    title: 'Sunday dinner',
    text: 'Mum cooks her famous soup on Sunday and asks everyone to come home.',
    when: { from: '2014-07', dow: [3, 4], hours: [10, 18], if: [['$student', '==', false]], chance: 0.004, cooldownDays: 90, weight: 1 },
    wait: 2, ignore: 'go',
    choices: [
      { id: 'go', label: 'Go home for dinner', fx: { mood: 5, calm: 4, kids: 3, hours: 4 }, auto: true },
      { id: 'video', label: 'Join by video call', fx: { mood: 2 } }] },

  // ── life: the pet ──

  // `pet` (flag: 'cat') — the people sim (S4·A) creates S.people.pet = { kind: 'cat', name: 'Byte' }
  { id: 'adopt-cat', kind: 'family', tags: ['pet'], art: 'cat', pause: 'always',
    title: 'A kitten needs a home',
    text: 'A friend found a grey kitten by the bus stop. It purrs like a tiny computer fan.',
    when: { from: '2014-07', hours: [12, 20], if: [['$not', 'pet'], ['$student', '==', false]], chance: 0.002, cooldownDays: 500, weight: 1 },
    choices: [
      { id: 'adopt', label: 'Adopt it and call it Byte', fx: { mood: 10, calm: 5, money: -800, flag: { pet: 'cat' }, achieve: 'cat-person' } },
      { id: 'help', label: 'Help find another home', fx: { mood: 2, friends: 2 }, auto: true }] },

  { id: 'cat-warm-pc', kind: 'family', tags: ['pet'], art: 'cat', pause: 'never',
    title: 'Byte found a warm spot',
    text: 'Byte sleeps on top of the warm computer, right over the fan. The air cannot get out.',
    when: { from: '2014-07', hours: [9, 22], if: [['$has', 'pet'], ['$ownsNone', 'cat-bed']], chance: 0.006, cooldownDays: 90, weight: 1 },
    wait: 2, ignore: 'bed',
    choices: [
      { id: 'bed', label: 'Buy Byte a warm bed', fx: { mood: 4, money: -250, gets: 'cat-bed' }, auto: true },
      { id: 'move', label: 'Gently move Byte away', fx: { mood: 1, calm: -1 } }] },

  { id: 'cat-glass', kind: 'mishap', tags: ['pet'], art: 'cat', pause: 'never',
    title: 'Byte and the glass',
    text: 'Byte looks you in the eye. Then a paw slowly pushes a glass off the desk.',
    when: { from: '2014-07', hours: [8, 23], if: [['$has', 'pet']], chance: 0.005, cooldownDays: 90, weight: 1 },
    wait: 1, ignore: 'laugh',
    choices: [
      { id: 'laugh', label: 'Laugh and get a towel', fx: { mood: 4, hours: 0.5 }, auto: true },
      { id: 'lid', label: 'Buy a cup with a lid', fx: { calm: 2, money: -80 } }] },

  { id: 'vet-visit', kind: 'family', tags: ['pet', 'money'], art: 'cat', pause: 'important',
    title: 'Byte is not eating',
    text: 'Byte has not touched the food bowl since yesterday and sleeps all day.',
    when: { from: '2014-07', hours: [8, 18], if: [['$has', 'pet']], chance: 0.002, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'vet', label: 'Take Byte to the vet', fx: { money: -1200, calm: 4, hours: 3 },
        odds: [{ p: 0.8, fx: { mood: 6 }, text: 'Only a sore tooth. Byte eats again the next day.' }], auto: true },
      { id: 'wait', label: 'Wait one more day', fx: { calm: -5 },
        odds: [{ p: 0.6, fx: { mood: 4 }, text: 'Byte is hungry again in the morning.' }] }] },

  // ── mishaps ──

  // the lucky twin of disk-dies: a copy exists (offered by the computer sim like disk-dies, never rolled)
  { id: 'disk-dies-backup', kind: 'mishap', tags: ['mishap', 'pc'], art: 'pc', pause: 'important',
    title: 'Saved by the copy',
    text: 'Your drive ({part}) stops, and the computer needs a new one. But last week you made a copy of all your files ([[backup|backup]]).',
    when: { on: 'life', chance: 1, cooldownDays: 0 },
    params: { part: ['pick', ['hdd-travelstar-160']] },   // the broken drive, filled by sim/computer.js
    choices: [
      { id: 'restore', label: 'Restore the files', fx: { calm: 4, mood: 4, hours: 3, xp: { hardware: 15 }, achieve: 'backup-saved', open: 'shop:storage' }, auto: true },
      { id: 'disk', label: 'Order a new disk first', fx: { calm: 2, achieve: 'backup-saved', open: 'shop:storage' } }] },

  // reads the pet (S.people.pet, sim/people.js); the cat's bed is a desk extra (data/desk.js)
  { id: 'cat-on-call', kind: 'mishap', tags: ['mishap', 'pet', 'work'], art: 'cat', pause: 'important',
    title: 'A cat in the meeting',
    text: 'In the middle of a video call the cat walks across the keyboard. Your camera goes dark, and the chat fills with "jjjjjjj".',
    when: { from: '2020-03', dow: [0, 1, 2, 3, 4], hours: [9, 17],
      if: [['$has', 'pet'], ['people.pet.kind', '==', 'cat'], ['$employed', '==', true], ['job.where', 'in', ['remote', 'hybrid']]],
      chance: 0.004, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'laugh', label: 'Laugh and show the cat', fx: { mood: 6, friends: 2, calm: 2 },
        odds: [{ p: 0.5, fx: { perf: 1 }, text: 'The whole team asks to see the cat again tomorrow.' }], auto: true },
      { id: 'sorry', label: 'Say sorry and carry on', fx: { calm: -2 } },
      { id: 'bed', label: 'Buy the cat its own bed', fx: { mood: 3, open: 'shop:extras' }, needs: [['$ownsNone', 'cat-bed']], hide: true }] },

  { id: 'power-cut', kind: 'mishap', tags: ['mishap', 'pc'], art: 'desk', pause: 'important',
    title: 'The lights go out',
    text: 'The power goes out in the middle of your work. The PC goes dark, and the last hour was not saved. A battery box ([[UPS|ups]]) keeps a PC running for minutes.',
    when: { from: '2010-09', hours: [9, 22], if: [['$not', 'ups']], chance: 0.0015, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'redo', label: 'Redo the lost work tonight', fx: { energy: -6, calm: -3, hours: 1 }, auto: true },
      { id: 'ups', label: 'Look at battery boxes', fx: { calm: 1, codex: 'ups', open: 'shop:ups' } },
      { id: 'walk', label: 'Walk until the power is back', fx: { calm: 2, mood: 2, perf: -1 } }] },

  { id: 'power-cut-ups', kind: 'mishap', tags: ['mishap', 'pc'], art: 'desk', pause: 'important',
    title: 'Saved by the battery',
    text: 'The power goes out, but the PC keeps running on its [[UPS|ups]]. You have time to save everything and switch off calmly.',
    when: { from: '2010-09', hours: [9, 22], if: [['$has', 'ups']], chance: 0.0015, cooldownDays: 365, weight: 1 },
    choices: [
      { id: 'save', label: 'Save and switch off', fx: { calm: 4, mood: 3, achieve: 'ups-saved' }, auto: true },
      { id: 'read', label: 'Read a book meanwhile', fx: { calm: 6, hours: 1, achieve: 'ups-saved' } }] },

  { id: 'phishing-mail', kind: 'mishap', tags: ['mishap', 'security'], art: 'phone', pause: 'important',
    title: '"Your account is locked"',
    text: 'An e-mail says your bank account is locked. It asks you to log in through its link today. Such fake letters are called [[phishing|phishing]].',
    when: { from: '2010-09', hours: [8, 22], chance: 0.003, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'report', label: 'Check the sender and report it', fx: { calm: 2, rep: 1, xp: { security: 20 }, codex: 'phishing', achieve: 'phishing-spotted' }, auto: true },
      { id: 'click', label: 'Click the link', fx: { calm: -8, hours: 4, xp: { security: 10 }, codex: 'passwords' } },
      { id: 'delete', label: 'Delete it unread', fx: { calm: 1 } }] },

  { id: 'bike-stolen', kind: 'mishap', tags: ['mishap', 'home'], art: 'city', pause: 'important',
    title: 'The bike is gone',
    text: 'Only the cut lock is left where your bike stood this morning. Today you go by bus.',
    when: { from: '2010-09', hours: [7, 18], if: [['home.commute.means', '==', 'bike']], chance: 0.002, cooldownDays: 500, weight: 1 },
    choices: [
      { id: 'used', label: 'Buy a used bike', fx: { money: -1500, calm: 2 }, auto: true },
      { id: 'good', label: 'Buy a good bike and lock', fx: { money: -4000, mood: 3 } },
      { id: 'bus', label: 'Go by bus from now on', fx: { calm: -2, fitness: -1, commute: 'transit' } }] },

  // `landlordSells` (flag) — sim/home.js must offer a move within about two months (spec/life.md › Home)
  { id: 'landlord-sells', kind: 'mishap', tags: ['mishap', 'home'], art: 'home', pause: 'always',
    title: 'The flat is for sale',
    text: 'The owner of your flat ([[landlord|landlord]]) wants to sell it. You have two months to find a new home.',
    when: { from: '2014-07', hours: [10, 20], if: [['$student', '==', false], ['home.id', '!in', ['dorm', 'parents']], ['money.mortgage', '==', null]],
      chance: 0.0008, cooldownDays: 1500, weight: 1 },
    choices: [
      { id: 'search', label: 'Start looking for a new home', fx: { calm: -4, flag: { landlordSells: true }, open: 'tab:life' }, auto: true },
      { id: 'friends', label: 'Ask friends about free flats', fx: { calm: -2, friends: 2, flag: { landlordSells: true } },
        odds: [{ p: 0.4, fx: { calm: 5 }, text: 'A friend knows a flat that is free next month.' }] }] },

  { id: 'washing-machine', kind: 'mishap', tags: ['mishap', 'home'], art: 'home', pause: 'never',
    title: 'The washing machine stops',
    text: 'The washing machine stops in the middle of a wash, full of water and socks.',
    when: { from: '2011-01', hours: [8, 21], if: [['home.id', '!=', 'dorm']], chance: 0.0015, cooldownDays: 700, weight: 1 },
    wait: 2, ignore: 'repair',
    choices: [
      { id: 'repair', label: 'Call a repair person', fx: { money: -900, calm: 2 }, auto: true },
      { id: 'new', label: 'Buy a new washing machine', fx: { money: -4000, mood: 2 } },
      { id: 'hands', label: 'Wash by hand this week', fx: { mood: -3, hours: 2 } }] },

  // a home rented out (session 8): now and then the tenant calls — gentle, small money, never a lost rent
  { id: 'tenant-boiler', kind: 'mishap', tags: ['mishap', 'home'], art: 'home', pause: 'never',
    title: 'Your tenant calls',
    text: 'The [[tenant|tenant]] in your other home calls: the hot water is gone. The boiler is old.',
    when: { from: '2016-01', hours: [9, 20], if: [['$tenant', '==', true]], chance: 0.001, cooldownDays: 900, weight: 1 },
    wait: 2, ignore: 'plumber',
    choices: [
      { id: 'plumber', label: 'Send a plumber today', fx: { money: -1800, calm: 1 }, auto: true },
      { id: 'yourself', label: 'Go and fix it yourself', fx: { money: -500, energy: -8, rest: -2, mood: 2 } }] },

  { id: 'phone-cracked', kind: 'mishap', tags: ['mishap'], art: 'phone', pause: 'never',
    title: 'A crack across the phone',
    text: 'Your phone slips out of your pocket onto the street. A long crack now runs across the screen.',
    when: { from: '2010-09', hours: [8, 21], chance: 0.002, cooldownDays: 500, weight: 1 },
    wait: 3, ignore: 'fix',
    choices: [
      { id: 'fix', label: 'Replace the glass', fx: { money: -900, calm: 2 }, auto: true },
      { id: 'live', label: 'Live with the crack', fx: { mood: -2 } },
      { id: 'phone', label: 'Buy a new phone', fx: { money: -3500, mood: 4 } }] },

  { id: 'laptop-on-train', kind: 'mishap', tags: ['mishap', 'pc'], art: 'train', pause: 'important',
    title: 'Left on the train',
    text: 'You step off the train and your bag feels too light. Your [[laptop|laptop]] is still on the seat!',
    when: { from: '2010-09', hours: [7, 19],
      if: [['home.commute.means', '==', 'transit'], ['$any', ['$has', 'laptop'], ['job.equipment.kind', '==', 'laptop']]],
      chance: 0.001, cooldownDays: 700, weight: 1 },
    // not found: the hero's laptop in use is gone (fx loses; the shop sells a new one), or the company's is replaced
    choices: [
      { id: 'call', label: 'Call the lost and found', fx: { calm: -3, hours: 2 },
        odds: [{ p: 0.25, fx: { calm: -6, mood: -4, loses: 'laptop' }, text: 'Nobody hands it in. The laptop is gone.' }], auto: true },
      { id: 'run', label: 'Run after the train', fx: { energy: -6, fitness: 1 },
        odds: [{ p: 0.4, fx: { calm: -6, mood: -4, loses: 'laptop' }, text: 'The train is gone, and nobody hands the laptop in.' }] }] },

  { id: 'internet-down', kind: 'mishap', tags: ['mishap', 'work'], art: 'home', pause: 'important',
    title: 'No internet tonight',
    text: 'The internet at home stops working. Tomorrow morning is the [[deadline|deadline]] for your task.',
    when: { from: '2014-07', dow: [0, 1, 2, 3], hours: [17, 22], if: [['$employed', '==', true]], chance: 0.002, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'cafe', label: 'Finish it at a café', fx: { money: -80, calm: -1, hours: 1 }, auto: true },
      { id: 'phone', label: 'Share the internet from the phone', fx: { money: -50, calm: -3 } },
      { id: 'ask', label: 'Ask the team for a day', fx: { calm: 2, perf: -2 } }] },

  { id: 'night-update', kind: 'mishap', tags: ['mishap', 'pc'], art: 'desk', pause: 'never',
    title: 'The night update',
    text: 'At night the computer installed a [[security update|security-update]] and restarted itself. Your open, unsaved work is gone.',
    when: { from: '2010-09', hours: [7, 9], chance: 0.002, cooldownDays: 400, weight: 1 },
    wait: 2, ignore: 'redo',
    choices: [
      { id: 'redo', label: 'Do the work again', fx: { energy: -5, calm: -3, hours: 1 }, auto: true },
      { id: 'autosave', label: 'Turn on saving every minute', fx: { calm: 3, xp: { fund: 10 }, hours: 0.5 } }] },

  { id: 'lost-keys', kind: 'mishap', tags: ['mishap', 'home'], art: 'home', pause: 'never',
    title: 'Where are the keys?',
    text: 'You are late, and the keys are not on their hook. Not in the coat, not in the bag either.',
    when: { from: '2010-09', hours: [7, 9], chance: 0.002, cooldownDays: 300, weight: 1 },
    wait: 1, ignore: 'search',
    choices: [
      { id: 'search', label: 'Search every pocket again', fx: { calm: -2, hours: 0.5 },
        odds: [{ p: 0.8, fx: { mood: 3 }, text: 'They were in the fridge, next to the milk.' }], auto: true },
      { id: 'locksmith', label: 'Call a locksmith', fx: { money: -800, calm: 1 } }] },

  { id: 'neighbour-leak', kind: 'mishap', tags: ['mishap', 'home'], art: 'home', pause: 'important',
    title: 'Water from above',
    text: 'A brown spot grows on your ceiling. The neighbour upstairs has a leaking pipe.',
    when: { from: '2011-01', hours: [8, 21], if: [['home.id', '!=', 'dorm']], chance: 0.001, cooldownDays: 900, weight: 1 },
    choices: [
      { id: 'knock', label: "Knock on the neighbour's door", fx: { calm: 2, friends: 1, hours: 1 },
        odds: [{ p: 0.6, fx: { mood: 4 }, text: 'The neighbour fixes the pipe and brings you a cake.' }], auto: true },
      { id: 'company', label: 'Call the insurance company', fx: { calm: 1, hours: 1 } }] },

  // work mishaps: the job's sim keeps its own reviews; these only nudge performance (fx.perf)
  { id: 'friday-release', kind: 'mishap', tags: ['mishap', 'work'], art: 'office', pause: 'important',
    title: 'A Friday evening',
    text: 'The team puts out a new version ([[release|release]]) at 17:00 on Friday. At 17:20 the shop stops taking orders.',
    when: { from: '2014-07', dow: [4], hours: [16, 18], if: [['$employed', '==', true]], chance: 0.01, cooldownDays: 180, weight: 1 },
    choices: [
      { id: 'fix', label: 'Stay and fix it', fx: { energy: -8, calm: -4, perf: 3, rep: 1, hours: 3, xp: { backend: 20, devops: 10 } }, auto: true },
      { id: 'back', label: 'Undo it, fix on Monday', fx: { calm: 2, xp: { devops: 15 } } },
      { id: 'rule', label: 'Suggest no Friday changes', fx: { calm: 3, perf: 1, xp: { lead: 10 } } }] },

  { id: 'night-bug', kind: 'mishap', tags: ['mishap', 'work'], art: 'desk', pause: 'always',
    title: 'A call in the night',
    text: 'Your phone rings at three in the night: the site is down. A [[bug|bug]] in the new code stops every user.',
    when: { from: '2014-07', hours: [2, 4], if: [['$employed', '==', true]], chance: 0.002, cooldownDays: 300, weight: 1 },
    choices: [
      { id: 'fix', label: 'Get up and fix it', fx: { rest: -10, sleepDebt: 3, calm: -3, perf: 4, xp: { backend: 25 } }, auto: true },
      { id: 'wake', label: 'Wake a more senior colleague', fx: { rest: -4, perf: 1, xp: { comm: 10 } },
        odds: [{ p: 0.5, fx: { xp: { backend: 15 } }, text: 'She shows you how to find it. You learn a lot.' }] }] },

  { id: 'noisy-neighbour', kind: 'mishap', tags: ['mishap', 'home'], art: 'home', pause: 'important',
    title: 'Music through the wall',
    text: 'The new neighbour plays loud music every evening until midnight.',
    when: { from: '2011-01', hours: [21, 23], if: [['home.id', '!=', 'dorm']], chance: 0.0015, cooldownDays: 500, weight: 1 },
    choices: [
      { id: 'talk', label: 'Knock and talk kindly', fx: { calm: 2, hours: 0.5 },
        odds: [{ p: 0.7, fx: { rest: 5, calm: 3 }, text: 'They did not know the walls are so thin. Quiet now.' }], auto: true },
      { id: 'headphones', label: 'Buy noise-cancelling headphones', fx: { calm: 1, open: 'shop:headphones' },
        needs: [['$ownsNone', 'nc-headphones', 'nc-earbuds']], hide: true },
      { id: 'wear', label: 'Put on your noise-cancelling headphones', fx: { calm: 2, mood: 1 },
        needs: [['$owns', 'nc-headphones', 'nc-earbuds']], hide: true },
      { id: 'live', label: 'Live with it', fx: { rest: -5, calm: -3 } }] },

  { id: 'pc-overheat', kind: 'mishap', tags: ['mishap', 'pc'], art: 'pc', pause: 'important',
    title: 'The PC is too hot',
    text: 'On a hot summer day the PC gets loud and switches off by itself. Inside, thick dust covers the fans.',
    when: { from: '2011-06', hours: [12, 20], if: [['$has', 'desktop'], ['$month', 'in', [6, 7, 8]]], chance: 0.003, cooldownDays: 600, weight: 1 },
    choices: [
      { id: 'clean', label: 'Clean out the dust', fx: { calm: 2, hours: 1, xp: { hardware: 25 }, codex: 'airflow' }, auto: true },
      { id: 'paste', label: 'Clean it and renew the paste', fx: { money: -100, hours: 2, xp: { hardware: 40 }, codex: 'thermal-paste' } },
      { id: 'evening', label: 'Wait for the evening', fx: { calm: -2 } }] },

  { id: 'pc-slow', kind: 'mishap', tags: ['mishap', 'pc'], art: 'pc', pause: 'never',
    title: 'Everything is slow',
    text: 'Everything opens slowly now, and the fan never stops. Years of old programs pile up inside.',
    when: { from: '2013-01', hours: [18, 22], chance: 0.0015, cooldownDays: 700, weight: 1 },
    wait: 3, ignore: 'clean',
    choices: [
      { id: 'clean', label: 'Clean up the old programs', fx: { calm: 3, hours: 2, xp: { hardware: 15 }, codex: 'slowdown' }, auto: true },
      { id: 'upgrade', label: 'Look at upgrades', fx: { codex: 'slowdown', open: 'tab:pc' } }] },

  // ── health ──
  // fx.illness ids (cold, flu, covid, back-pain, eye-strain) are sim/body.js's (S4·A)

  { id: 'back-pain', kind: 'health', tags: ['health'], art: 'desk', pause: 'important',
    title: 'The back hurts',
    text: 'Your lower back hurts when you stand up from the desk, for weeks now. Sitting straight ([[posture|posture]]) and a good chair help.',
    when: { from: '2012-01', hours: [18, 22], if: [['meters.back', '<', 30]], chance: 0.02, cooldownDays: 120, weight: 1 },
    choices: [
      { id: 'physio', label: 'See a physiotherapist', fx: { illness: 'back-pain', money: -1200, back: 10, calm: 2, hours: 3 }, auto: true },
      { id: 'chair', label: 'Look at better chairs', fx: { illness: 'back-pain', open: 'shop:chair' }, needs: [['desk.items.chair', '!=', 'top-ergonomic-chair']], hide: true },
      { id: 'wait', label: 'Hope it passes', fx: { illness: 'back-pain', back: -3 } }] },

  // `glasses` (flag) — the hero wears glasses from now on (S.hero.glasses, sim/body.js / art/hero.js)
  { id: 'tired-eyes', kind: 'health', tags: ['health'], art: 'desk', pause: 'important',
    title: 'Tired eyes',
    text: 'In the evenings the letters on the screen blur, and your eyes sting. That is [[eye strain|eye-strain]].',
    when: { from: '2014-07', hours: [19, 23], if: [['meters.back', '<', 40], ['$age', '>=', 30], ['hero.glasses', '==', false]], chance: 0.01, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'glasses', label: 'Get glasses', fx: { illness: 'eye-strain', money: -2000, back: 6, flag: { glasses: true } }, auto: true },
      { id: 'breaks', label: 'Look away every 20 minutes', fx: { illness: 'eye-strain', back: 4, perf: -1 } },
      { id: 'later', label: 'Deal with it later', fx: { illness: 'eye-strain', back: -2 } }] },

  // every two years, every year after 40 (checkup-yearly); sim/body.js may write S.body.checkup on `cardDone` (choice go)
  { id: 'checkup', kind: 'health', tags: ['health'], art: 'hospital', pause: 'important',
    title: 'Time for a check-up',
    text: 'A letter from the clinic: it is time for a health [[check-up|check-up]]. It takes half a day.',
    when: { from: '2012-01', on: 'month', if: [['$age', '<', 40]], chance: 0.08, cooldownDays: 700, weight: 1 },
    choices: [
      { id: 'go', label: 'Go to the clinic', fx: { money: -400, health: 6, calm: 3, hours: 4 }, auto: true },
      { id: 'skip', label: 'Skip it this time', fx: { calm: -1 } }] },

  { id: 'checkup-yearly', kind: 'health', tags: ['health'], art: 'hospital', pause: 'important',
    title: 'Time for a check-up',
    text: 'A letter from the clinic: it is time for a health [[check-up|check-up]]. It takes half a day.',
    when: { from: '2030-01', on: 'month', if: [['$age', '>=', 40]], chance: 0.15, cooldownDays: 330, weight: 1 },
    choices: [
      { id: 'go', label: 'Go to the clinic', fx: { money: -400, health: 6, calm: 3, hours: 4 }, auto: true },
      { id: 'skip', label: 'Skip it this time', fx: { calm: -1 } }] },

  { id: 'flu', kind: 'health', tags: ['health'], art: 'home', pause: 'important',
    title: 'A week in bed',
    text: 'A high fever, aching arms and legs, no strength at all. This is the [[flu|flu]], and it needs a week in bed.',
    when: { from: '2010-11', hours: [7, 10], if: [['$month', 'in', [12, 1, 2, 3]], ['meters.health', '<', 50], ['body.illness', '==', null]],
      chance: 0.004, cooldownDays: 200, weight: 1 },
    choices: [
      { id: 'bed', label: 'Rest and drink a lot', fx: { illness: 'flu', special: { kind: 'sick', days: 5 }, health: 3 }, auto: true },
      { id: 'doctor', label: 'See a doctor', fx: { illness: 'flu', special: { kind: 'sick', days: 4 }, money: -300, health: 5, hours: 2 } }] },

  { id: 'covid', kind: 'health', tags: ['health', 'pandemic'], art: 'home', pause: 'important',
    title: 'Ill with COVID',
    text: 'A fever, a cough and two lines on a quick home check. It is COVID, the illness of the [[pandemic|pandemic]].',
    when: { from: '2020-03', to: '2022-12', hours: [7, 10], if: [['body.illness', '==', null]], chance: 0.002, cooldownDays: 250, weight: 1 },
    choices: [
      { id: 'home', label: 'Stay home and rest', fx: { illness: 'covid', special: { kind: 'sick', days: 7 }, calm: 2 }, auto: true },
      { id: 'doctor', label: 'Call a doctor for advice', fx: { illness: 'covid', special: { kind: 'sick', days: 7 }, calm: 4, hours: 1 } }] },

  // the burnout risk is full (spec/life.md › Illness and burnout); `quitToRest` (flag) — sim/career.js ends the job
  // calmly with a notice period and starts the rest; the "lesson learned" after it is sim/body.js's (S.body.lessonUntil)
  { id: 'burnout', kind: 'health', tags: ['health'], art: 'home', pause: 'always',
    title: 'Running on empty',
    text: 'You wake up tired, and work feels like a wall. This is [[burnout|burnout]]: your body asks for a real break.',
    when: { from: '2014-07', hours: [8, 11], if: [['$student', '==', false], ['body.burnout', '>=', 95]], chance: 0.3, cooldownDays: 60, weight: 3 },
    choices: [
      { id: 'doctor', label: 'Talk to a doctor', fx: { special: { kind: 'recovery', days: 21 }, burnout: -40, calm: 8 }, auto: true },
      { id: 'vacation', label: 'Take a long vacation', fx: { special: { kind: 'vacation', days: 14, place: 'cabin' }, money: -4000, burnout: -30, mood: 8 } },
      { id: 'quit', label: 'Leave the job and rest', fx: { special: { kind: 'recovery', days: 30 }, burnout: -50, calm: 10, flag: { quitToRest: true } },
        needs: [['$employed', '==', true]], why: 'You have no job to leave.' }] },

  // ── help when a meter stays low (spec/life.md › Never lost) ──

  { id: 'friend-calls', kind: 'invite', tags: ['friends', 'max', 'help'], art: 'phone', pause: 'important',
    title: 'Max calls',
    text: 'Max calls out of the blue. "We have not talked for ages. Pizza on Friday?"',
    when: { from: '2014-07', hours: [17, 21], if: [['meters.friends', '<', 20]], chance: 0.03, cooldownDays: 60, weight: 2 },
    choices: [
      { id: 'pizza', label: 'Say yes to pizza', fx: { friends: 10, mood: 6, money: -150, hours: 3 }, auto: true },
      { id: 'talk', label: 'Chat on the phone instead', fx: { friends: 5, mood: 3, hours: 1 } }] },

  { id: 'partner-weekend', kind: 'family', tags: ['partner', 'help'], art: 'home', pause: 'important',
    title: 'A weekend for two',
    text: '"You look so tired," says your partner. "Let us go away for the weekend, just the two of us."',
    when: { from: '2012-01', dow: [3], hours: [18, 21], if: [['$has', 'partner'], ['meters.calm', '<', 25], ['meters.rest', '<', 40]],
      chance: 0.1, cooldownDays: 90, weight: 2 },
    choices: [
      { id: 'go', label: 'Pack a bag and go', fx: { money: -1500, love: 8, calm: 10, rest: 6, hours: 8 }, auto: true },
      { id: 'home', label: 'Stay home and sleep in', fx: { rest: 8, love: 3, calm: 4 } }] },

  { id: 'parents-invite', kind: 'family', tags: ['parents', 'help'], art: 'home', pause: 'important',
    title: 'Come home for a weekend',
    text: 'Your mum calls. "Come home for the weekend. Dad is making his famous soup."',
    when: { from: '2010-10', dow: [3, 4], hours: [17, 21], if: [['meters.mood', '<', 20]], chance: 0.05, cooldownDays: 60, weight: 2 },
    choices: [
      { id: 'go', label: 'Visit your parents', fx: { mood: 10, calm: 8, money: -300, hours: 10 }, auto: true },
      { id: 'call', label: 'Talk for a long while instead', fx: { mood: 5, calm: 4, hours: 1 } }] },

  // ── home ──

  // the `move` hook is sim/home.js's (after a move); every choice brings the housewarming two weeks later
  { id: 'moving-day', kind: 'family', tags: ['home'], art: 'home', pause: 'important',
    title: 'Moving day',
    text: 'Boxes everywhere, and the new home is waiting. The sofa will not fit through the door without a fight.',
    when: { on: 'move', chance: 1, cooldownDays: 30, weight: 1 },
    choices: [
      { id: 'movers', label: 'Hire movers', fx: { money: -2500, calm: 3, hours: 3, queue: [{ card: 'housewarming', days: 14 }] } },
      { id: 'friends', label: 'Ask friends to help', fx: { friends: 6, mood: 4, money: -400, energy: -10, hours: 8, queue: [{ card: 'housewarming', days: 14 }] }, auto: true },
      { id: 'alone', label: 'Carry it all yourself', fx: { energy: -15, back: -5, fitness: 2, hours: 10, queue: [{ card: 'housewarming', days: 14 }] } }] },

  // only from moving-day (fx.queue)
  { id: 'housewarming', kind: 'invite', tags: ['home', 'friends'], art: 'party', pause: 'important',
    title: 'A housewarming',
    text: 'The boxes are unpacked at last. Your friends ask when the party in the new home is.',
    when: { from: '2010-09' },
    choices: [
      { id: 'party', label: 'Throw a party', fx: { friends: 8, mood: 6, money: -800, rest: -3, hours: 5 }, auto: true },
      { id: 'dinner', label: 'Cook dinner for two friends', fx: { friends: 4, mood: 4, money: -300, hours: 3 } },
      { id: 'later', label: 'Maybe some other time', fx: { calm: 1 } }] },

  // the new comfort's Mood fades later: lifestyle creep (spec/life.md › Money)
  { id: 'new-sofa', kind: 'chance', tags: ['home', 'money'], art: 'home', pause: 'important',
    title: 'A sofa in the window',
    text: 'A big soft sofa smiles at you from a shop window. New things feel special for a while, then they become normal ([[lifestyle creep|lifestyle-creep]]).',
    when: { from: '2014-07', hours: [11, 19], if: [['$employed', '==', true], ['home.id', '!=', 'dorm'], ['$ownsNone', 'sofa', 'big-sofa']], chance: 0.002, cooldownDays: 900, weight: 1 },
    choices: [
      { id: 'buy', label: 'Buy the sofa', fx: { money: -9000, mood: 8, calm: 2, gets: 'big-sofa' } },
      { id: 'used', label: 'Find a used one', fx: { money: -2500, mood: 4, hours: 3, gets: 'sofa' }, auto: true },
      { id: 'keep', label: 'Keep the old one', fx: { calm: 2 } }] },

  // `robotVacuum` / `dishwasher` (flags) — sim/home.js adds the helper to S.home.helpers (money buys time)
  { id: 'robot-vacuum', kind: 'chance', tags: ['home', 'money'], art: 'home', pause: 'never',
    title: 'A robot that cleans',
    text: 'A small round robot cleans the floors by itself. It would save you about ten minutes of cleaning a day.',
    when: { from: '2016-01', hours: [11, 20], if: [['home.id', '!=', 'dorm'], ['$student', '==', false], ['$ownsNone', 'robot-vacuum']], chance: 0.002, once: true, weight: 1 },
    wait: 3, ignore: 'no',
    choices: [
      { id: 'buy', label: 'Buy the robot', fx: { money: -2500, mood: 3, flag: { robotVacuum: true } } },
      { id: 'no', label: 'Keep cleaning by hand', fx: { calm: 1 }, auto: true }] },

  { id: 'dishwasher', kind: 'chance', tags: ['home', 'money'], art: 'home', pause: 'never',
    title: 'A full sink again',
    text: 'The sink is full again after dinner. A dishwasher would give you back about 20 minutes a day.',
    when: { from: '2012-01', hours: [19, 22], if: [['home.id', '!=', 'dorm'], ['$student', '==', false], ['$ownsNone', 'dishwasher']], chance: 0.002, once: true, weight: 1 },
    wait: 3, ignore: 'hand',
    choices: [
      { id: 'buy', label: 'Buy a dishwasher', fx: { money: -4500, mood: 3, flag: { dishwasher: true } } },
      { id: 'hand', label: 'Keep washing by hand', fx: { calm: 1 }, auto: true }] },

  // ── work life ──
  // the job's own cards (reviews, offers, promotions) are sim/career.js's; these are the days around them

  { id: 'release-crunch', kind: 'chance', tags: ['work'], art: 'office', pause: 'important',
    title: 'Two weeks of long days',
    text: 'The big [[release|release]] is in two weeks, and the team works late every day. Such a rush is called [[crunch|crunch]].',
    when: { from: '2014-07', dow: [0, 1, 2], hours: [10, 16], if: [['$employed', '==', true]], chance: 0.003, cooldownDays: 180, weight: 1 },
    choices: [
      { id: 'all-in', label: 'Stay late every day', fx: { perf: 6, calm: -8, rest: -6, burnout: 10 } },
      { id: 'some', label: 'Stay late twice a week', fx: { perf: 3, calm: -3 }, auto: true },
      { id: 'normal', label: 'Keep your normal hours', fx: { calm: 3, perf: -2 } }] },

  { id: 'leaving-party', kind: 'invite', tags: ['work', 'friends'], art: 'cafe', pause: 'never',
    title: "A colleague's goodbye",
    text: 'Your colleague moves to a new job. The team takes her out for dinner on Thursday.',
    when: { from: '2014-07', dow: [0, 1, 2], hours: [10, 16], if: [['$employed', '==', true]], chance: 0.003, cooldownDays: 200, weight: 1 },
    wait: 3, ignore: 'card',
    choices: [
      { id: 'go', label: 'Go to the dinner', fx: { friends: 5, mood: 4, money: -300, hours: 3 },
        odds: [{ p: 0.3, fx: { rep: 2 }, text: 'She promises to call you if her new team needs people.' }], auto: true },
      { id: 'card', label: 'Sign the card and wave goodbye', fx: { friends: 2 } }] },

  { id: 'office-coffee', kind: 'mishap', tags: ['work'], art: 'office', pause: 'never',
    title: 'No coffee at the office',
    text: 'The office coffee machine is broken, and a sad queue stands in front of it.',
    when: { from: '2014-07', dow: [0, 1, 2, 3, 4], hours: [8, 10], if: [['$employed', '==', true], ['job.where', 'in', ['office', 'hybrid']]],
      chance: 0.003, cooldownDays: 250, weight: 1 },
    wait: 1, ignore: 'tea',
    choices: [
      { id: 'fix', label: 'Try to fix it yourself', fx: { hours: 1, xp: { hardware: 15 } },
        odds: [{ p: 0.5, fx: { rep: 2, mood: 5 }, text: 'It works! The whole floor cheers for you.' }], auto: true },
      { id: 'tea', label: 'Switch to tea today', fx: { calm: 2, energy: -2 } }] },

  { id: 'cafe-work', kind: 'chance', tags: ['work'], art: 'cafe', pause: 'never',
    title: 'Work from a café',
    text: 'The flat feels quiet and grey today. The café around the corner has good coffee and free Wi-Fi.',
    when: { from: '2014-07', dow: [0, 1, 2, 3, 4], hours: [9, 12], if: [['$employed', '==', true], ['job.where', 'in', ['remote', 'hybrid']]],
      chance: 0.004, cooldownDays: 60, weight: 1 },
    wait: 1, ignore: 'home',
    choices: [
      { id: 'cafe', label: 'Work at the café today', fx: { money: -80, mood: 5, spark: 3, calm: -1 }, auto: true },
      { id: 'home', label: 'Stay at the home desk', fx: { calm: 1 } }] },

  // the 2023 layoffs at the hero's company (spec/timeline.md › Chapter 5); `layoffPackage` (flag) — sim/career.js ends
  // the job with severance (two months' salary) and opens the job search; `wait` — sim/career.js may decide by
  // S.job.performance instead of the odds
  { id: 'layoffs-at-work', kind: 'market', tags: ['work', 'market'], art: 'meeting', pause: 'always',
    title: 'Hard news at work',
    text: 'The company must save money and lets many people go ([[layoff|layoff]]). It is not about you. Anyone may leave now with [[two months of pay|severance]].',
    when: { from: '2023-01', to: '2024-12', on: 'month', if: [['$employed', '==', true], ['job.kind', '!in', ['gov', 'own']]], chance: 0.25, once: true, weight: 1 },
    choices: [
      { id: 'stay', label: 'Stay and take on more work', fx: { calm: -6, perf: 4, burnout: 8 } },
      { id: 'package', label: 'Take the money and leave', fx: { calm: 2, flag: { layoffPackage: true }, open: 'tab:career' } },
      { id: 'wait', label: 'Wait and see', fx: { calm: -3 },
        odds: [{ p: 0.7, fx: { calm: 6 }, text: 'The company keeps you. Your good work was noticed.' }], auto: true }] },

  { id: 'salary-news', kind: 'market', tags: ['work', 'money'], art: 'news', pause: 'never',
    title: 'What others earn',
    text: 'A news site shows what developers earn this year. People with your skills get a little more than you.',
    when: { from: '2015-01', on: 'month', if: [['$employed', '==', true]], chance: 0.03, cooldownDays: 700, weight: 1 },
    wait: 3, ignore: 'fine',
    choices: [
      { id: 'ask', label: 'Plan a talk about pay', fx: { calm: -1, open: 'tab:career' } },
      { id: 'fine', label: 'Stay happy as it is', fx: { calm: 2 }, auto: true }] },

  // `fourDayTrial` (flag) — sim/career.js may shorten the job's week (S.job.hours) for half a year
  { id: 'four-day-trial', kind: 'chance', tags: ['work', 'forecast'], art: 'office', pause: 'important',
    title: 'Fridays off?',
    text: 'Your company tries a [[four-day week|four-day-week]] for half a year. Fridays off, the same pay.',
    when: { from: '2028-01', on: 'month', if: [['$employed', '==', true]], chance: 0.05, once: true, weight: 1 },
    choices: [
      { id: 'join', label: 'Join the trial', fx: { mood: 6, calm: 6, flag: { fourDayTrial: true } }, auto: true },
      { id: 'five', label: 'Keep five days for now', fx: { perf: 1 } }] },


  // ── life sim cards · owner: session 4 · track A ──
  // Offered by the life sim (sim/people.js, sim/home.js, sim/body.js) with Events.offer, never rolled: `when.on: 'life'`
  // is a hook nobody fires (tools/terms-check.js knows it). Their texts are in the "life" sections of the language
  // tables. Flags they set for the sim: doHome (sim/home.js › act), doLove ('part' | 'try'), doCare (sim/body.js:
  // 'rest' | 'push' | 'doctor' | 'advice'), parentalLeave (for the career). Their params are filled by the sim.

  { id: 'leave-dorm', kind: 'story', tags: ['home'], art: 'dorm', pause: 'always',
    title: 'Time to leave the dorm', text: 'The [[dorm|dorm]] is for students only. Where will you live now?',
    when: { on: 'life', chance: 1, cooldownDays: 60, if: [['home.id', '==', 'dorm']] },
    choices: [
      { id: 'room', label: 'Rent a room in a flat', fx: { calm: 2, flag: { doHome: 'rented-room' } }, auto: true },
      { id: 'studio', label: 'Rent your own studio', fx: { mood: 4, flag: { doHome: 'rented-studio' } } },
      { id: 'parents', label: 'Move back to your parents', fx: { mood: -3, calm: 3, flag: { doHome: 'parents' } } }] },

  { id: 'flat-with-friends', kind: 'invite', tags: ['home', 'friends', 'max'], art: 'dorm', pause: 'important',
    title: 'A flat with friends', text: 'Max and two friends found a flat near the campus. There is one room left for you.',
    when: { on: 'life', chance: 1, once: true, if: [['home.id', '==', 'dorm']] },
    choices: [
      { id: 'move', label: 'Move in with them', fx: { friends: 6, mood: 4, flag: { doHome: 'shared-flat' } } },
      { id: 'stay', label: 'Stay in the dorm', fx: { calm: 1 }, auto: true }] },

  { id: 'own-place', kind: 'chance', tags: ['home'], art: 'dorm', pause: 'important',
    title: 'A place of your own?', text: 'You have a [[salary|salary]] now, and your old room at your parents\' feels small. Time to move out?',
    when: { on: 'life', chance: 1, cooldownDays: 180, if: [['home.id', '==', 'parents']] },
    choices: [
      { id: 'move', label: 'Find a place of your own', fx: { mood: 5, calm: 2, flag: { doHome: 'leave' } }, auto: true },
      { id: 'stay', label: 'Stay and save money', fx: { calm: 2, mood: -2 } }] },

  { id: 'cheaper-home', kind: 'chance', tags: ['home', 'money'], art: 'dorm', pause: 'important',
    title: 'A cheaper home?', text: 'The home eats most of your money. A cheaper one would let you breathe again.',
    when: { on: 'life', chance: 1, cooldownDays: 120 },
    choices: [
      { id: 'move', label: 'Move somewhere cheaper', fx: { calm: 4, flag: { doHome: 'cheaper' } }, auto: true },
      { id: 'stay', label: 'Stay and cut costs', fx: { calm: -3 } }] },

  { id: 'bigger-home', kind: 'family', tags: ['home', 'family'], art: 'dorm', pause: 'always',
    title: 'The home feels small', text: 'With everyone at home, there is no corner left even for a desk.',
    when: { on: 'life', chance: 1, cooldownDays: 180 },
    choices: [
      { id: 'rent', label: 'Rent a bigger home', fx: { mood: 3, flag: { doHome: 'bigger' } }, auto: true },
      { id: 'buy', label: 'Buy a home of your own', fx: { mood: 5, calm: -2, flag: { doHome: 'buy' } } },
      { id: 'stay', label: 'Stay and squeeze in', fx: { calm: -3 } }] },

  { id: 'rates-rise', kind: 'chance', tags: ['home', 'money'], art: 'dorm', pause: 'important',
    title: 'The interest goes up', text: 'The bank raises the [[interest|interest]] on your [[mortgage|mortgage]]. Your home costs more each month now.',
    when: { on: 'life', chance: 1, cooldownDays: 730, if: [['money.mortgage', '!=', null]] },
    choices: [
      { id: 'budget', label: 'Make a new budget', fx: { calm: 3, term: 'budget', open: 'tab:money' }, auto: true },
      { id: 'carry', label: 'Sigh and carry on', fx: { calm: -3 } }] },

  // buying a home with a mortgage (sim/home.js › cards): renting with a job and enough saved for the down payment of a
  // home the bank would lend for — one person as a couple: the cheapest that fits. Params: home, have, need, loan, bank
  // (the loan's month); Buy it moves there (doHome: the home id)
  { id: 'buy-home', kind: 'chance', tags: ['home', 'money'], art: 'home', pause: 'important',
    params: { home: ['pick', ['own-flat-2']], have: ['int', 300000, 600000], need: ['int', 250000, 400000], loan: ['int', 1000000, 2000000], bank: ['int', 3000, 6000] },   // filled by sim/home.js
    title: 'A home of your own?',
    text: 'You have {have}: enough for the [[down payment|down-payment]] on the {home} ({need} with the fees). A [[mortgage|mortgage]] of {loan} pays the rest, about {bank} a month to the bank.',
    when: { on: 'life', chance: 1, cooldownDays: 365 },
    choices: [
      // no Mood on these: the autopilot's standing rules (treat, cheapest) keep to Keep renting, never buy a home
      { id: 'look', label: 'Look at homes to buy', fx: { open: 'tab:life' } },
      { id: 'buy', label: 'Buy it and move', fx: { calm: -2, flag: { doHome: '{home}' } } },
      { id: 'later', label: 'Keep renting for now', fx: { calm: 1 }, auto: true }] },

  // the bank's letters when mortgage payments are missed (sim/home.js › bankMonth): the months left (n), the money
  // missing (owed), the fine of a sale by the bank (fine); then its sale (bank-sale) — the worst case, never a debt left
  { id: 'bank-warning', kind: 'chance', tags: ['home', 'money'], art: 'home', pause: 'always',
    params: { n: ['int', 2, 3], owed: ['int', 4000, 12000] },   // filled by sim/home.js
    title: 'A letter from the bank',
    text: '{owed} of your [[mortgage|mortgage]] payments is missing. Pay it within {n} months, or the bank sells your home below its worth. Selling it yourself costs no fine.',
    when: { on: 'life', chance: 1, cooldownDays: 20 },
    choices: [
      { id: 'money', label: 'Look at your money', fx: { calm: -2, term: 'budget', open: 'tab:money' }, auto: true },
      { id: 'sell', label: 'Sell it yourself and rent', fx: { calm: 4, flag: { doHome: 'sell-rent' } } }] },

  { id: 'bank-last', kind: 'chance', tags: ['home', 'money'], art: 'home', pause: 'always',
    params: { owed: ['int', 12000, 18000], fine: ['int', 150000, 250000] },   // filled by sim/home.js
    title: "The bank's last letter",
    text: '{owed} is still missing. In a month the bank sells your home and keeps a fine of {fine}. Selling it yourself now costs no fine.',
    when: { on: 'life', chance: 1, cooldownDays: 20 },
    choices: [
      { id: 'sell', label: 'Sell it yourself and rent', fx: { calm: 4, flag: { doHome: 'sell-rent' } }, auto: true },
      { id: 'wait', label: 'Try to find the money', fx: { calm: -4, open: 'tab:money' } }] },

  { id: 'bank-sale', kind: 'chance', tags: ['home', 'money'], art: 'home', pause: 'always',
    params: { price: ['int', 1500000, 2000000], fine: ['int', 150000, 200000], debt: ['int', 1200000, 1500000], net: ['int', 0, 100000], home: ['pick', ['rented-room']] },   // filled by sim/home.js
    title: 'The bank sold your home',
    text: 'It sold for {price}. The bank kept {fine} as a fine and {debt} for the loan. {net} came to your account; your new home: {home}.',
    when: { on: 'life', chance: 1, cooldownDays: 20 },
    choices: [
      { id: 'ok', label: 'Unpack and start again', fx: { calm: 2, mood: -4 }, auto: true },
      { id: 'money', label: 'Look at your money', fx: { calm: 1, mood: -4, term: 'budget', open: 'tab:money' } }] },

  { id: 'kid-born', kind: 'family', tags: ['family', 'kids'], art: 'dorm', pause: 'important',
    params: { kid: ['pick', ['Mia']], name: ['pick', ['Sam']] },   // filled by sim/people.js when offered
    title: 'Welcome, {kid}!', text: '{kid} is here: tiny, loud and perfect. The nights will be short for a while.',
    when: { on: 'life', chance: 1, cooldownDays: 300, if: [['$kids', '>=', 1]] },
    choices: [
      { id: 'leave', label: 'Take parental leave', fx: { kids: 10, love: 6, mood: 8, flag: { parentalLeave: true } }, auto: true },
      { id: 'work', label: 'Go back to work soon', fx: { kids: 3, calm: -3, perf: 3 } }] },

  // the kids' choices at their birthdays (sim/kids.js › day; the 🏠 tab's 🧸 Kids view holds them all): one year old —
  // who looks after them by day; school age — which school. `kidPick` (flag) 'kidId:group:option' (Kids.set); the
  // costs a month (pub, priv, nanny) filled when offered; a choice can be changed any time in the view
  { id: 'kid-care', kind: 'family', tags: ['family', 'kids'], art: 'kindergarten', pause: 'important',
    params: { kid: ['kid', 0], kidId: ['pick', ['k1']], pub: ['int', 1300, 2600], priv: ['int', 3800, 7000], nanny: ['int', 9000, 16000] },   // filled by sim/kids.js
    title: '{kid} turns one',
    text: 'Who looks after {kid} while you work? A public [[kindergarten|kindergarten]] costs {pub} a month, a private one {priv}: more learning, fewer colds. A [[nanny|nanny]] at home costs {nanny} and gives you hours back.',
    when: { on: 'life', chance: 1, cooldownDays: 0, if: [['$kids', '>=', 1]] },
    choices: [
      { id: 'public', label: 'The public kindergarten', fx: { calm: 1, flag: { kidPick: '{kidId}:care:public' } }, auto: true },
      { id: 'private', label: 'A private kindergarten', fx: { kids: 2, flag: { kidPick: '{kidId}:care:private' } } },
      { id: 'nanny', label: 'A nanny at home', fx: { calm: 3, kids: 2, flag: { kidPick: '{kidId}:care:nanny' } } }] },

  { id: 'kid-school', kind: 'family', tags: ['family', 'kids'], art: 'kids', pause: 'important',
    params: { kid: ['kid', 0], kidId: ['pick', ['k1']], priv: ['int', 4000, 8000] },   // filled by sim/kids.js
    title: '{kid} starts school',
    text: '{kid} starts school this autumn, with a new backpack. The public school is free. A [[private school|private-school]] costs {priv} a month and teaches more.',
    when: { on: 'life', chance: 1, cooldownDays: 0, if: [['$kids', '>=', 1]] },
    choices: [
      { id: 'public', label: 'The public school nearby', fx: { calm: 1, flag: { kidPick: '{kidId}:school:public' } }, auto: true },
      { id: 'private', label: 'A private school', fx: { kids: 2, flag: { kidPick: '{kidId}:school:private' } } },
      { id: 'look', label: 'Look at all the choices', fx: { open: 'life:kids' } }] },

  // a child leaves home at KID_LEAVES_AGE (sim/kids.js › leave): where to (uni, by their Learning), what (field), how the
  // first year goes (first, by their Wellbeing); the parents' help, as the hero's parents once helped: a used small car
  // (its price in data/cars.js), every month for the study years (help, years: the first month now, then the fixed line
  // `kid-help`), a gift once, or none. `kidHelp` (flag) 'kidId:help'. Money on this card goes to the line `kid-help`
  { id: 'kid-uni', kind: 'family', tags: ['family', 'kids'], art: 'train', pause: 'important', line: 'kid-help',
    params: { kid: ['kid', 0], kidId: ['pick', ['k1']], uni: ['pick', ['city']], field: ['pick', ['cs']], first: ['pick', ['Busy and a bit homesick at first, then fine.']],
      help: ['int', 3500, 7000], years: ['int', 4, 4] },   // filled by sim/kids.js
    title: '{kid} leaves home',
    text: '{kid} is grown up and leaves home. Next: {uni}, {field}. {first} How will you help, as your parents once helped you?',
    when: { on: 'life', chance: 1, cooldownDays: 0, if: [['$kids', '>=', 1]] },
    choices: [
      { id: 'car', label: 'Give them a used car', fx: { money: -CARS.find((c) => c.id === 'used-small').kr, kids: 6, mood: 4, flag: { kidHelp: '{kidId}:car' } } },
      { id: 'monthly', label: 'Send {help} every month', fx: { money: -KID_STUDY_HELP_KR, kids: 5, mood: 3, flag: { kidHelp: '{kidId}:monthly' } }, auto: true },
      { id: 'gift', label: 'A gift to start with', fx: { money: -KID_GIFT_KR, kids: 4, mood: 3, flag: { kidHelp: '{kidId}:gift' } } },
      { id: 'self', label: 'They manage on their own', fx: { calm: 1, flag: { kidHelp: '{kidId}:self' } },
        odds: [{ p: 0.5, fx: { kids: -2 }, text: 'A [[student loan|student-loan]] and a summer job: a tight first year.' }] }] },

  { id: 'love-pause', kind: 'family', tags: ['love'], art: 'cafe', pause: 'always',
    params: { name: ['pick', ['Sam']] },   // the partner's name, filled by sim/people.js
    title: 'We want different things', text: 'You and {name} argue more than you laugh these days. Maybe it is time for a pause.',
    when: { on: 'life', chance: 1, cooldownDays: 60, if: [['$partnerStage', 'in', ['dating', 'together']]] },
    choices: [
      { id: 'part', label: 'End it kindly', fx: { mood: -6, calm: 4, flag: { doLove: 'part' } }, auto: true },
      { id: 'try', label: 'Try once more', fx: { love: 15, calm: -2, flag: { doLove: 'try' } },
        needs: [['people.partner.tried', '==', false]], why: 'You already tried once.' }] },

  { id: 'uni-goodbye', kind: 'family', tags: ['love', 'student'], art: 'train', pause: 'always',
    params: { name: ['pick', ['Sam']] },   // the partner's name, filled by sim/people.js
    title: 'After graduation', text: 'Graduation is over, and {name} got a job in another city. What now?',
    when: { on: 'life', chance: 1, once: true, if: [['$partnerStage', 'in', ['dating', 'together']]] },
    choices: [
      { id: 'stay', label: 'Try it at a distance', fx: { love: -8, calm: -2 }, auto: true },
      { id: 'part', label: 'Say goodbye kindly', fx: { mood: -5, calm: 2, flag: { doLove: 'part' } } }] },

  { id: 'help-doctor', kind: 'health', tags: ['health', 'help'], art: 'park', pause: 'important',
    title: "A doctor's advice", text: 'The doctor looks at your tests and smiles: "More sleep, more walks, less fast food."',
    when: { on: 'life', chance: 1, cooldownDays: 45 },
    choices: [
      { id: 'follow', label: 'Follow the advice', fx: { health: 6, fitness: 3, back: 4, calm: 2, money: -300, flag: { doCare: 'advice' } }, auto: true },
      { id: 'later', label: 'Maybe later', fx: { calm: -1 } }] },

  { id: 'help-vacation', kind: 'health', tags: ['health', 'help'], art: 'park', pause: 'important',
    title: 'You need a break', text: 'You are running on empty. A few days off would help a lot.',
    when: { on: 'life', chance: 1, cooldownDays: 45 },
    choices: [
      { id: 'week', label: 'Take a week off', fx: { mood: 6, money: -3000, burnout: -10, special: { kind: 'vacation', days: 7, place: 'cabin' } }, auto: true },
      { id: 'weekend', label: 'Sleep all weekend', fx: { rest: 10, calm: 4, hours: 6 } }] },

  { id: 'help-kid-time', kind: 'family', tags: ['family', 'kids', 'help'], art: 'park', pause: 'important',
    params: { kid: ['pick', ['Mia']] },   // the child's name, filled by sim/people.js
    title: 'Time with {kid}', text: '{kid} asks why you are always busy. "Can we do something, just us two?"',
    when: { on: 'life', chance: 1, cooldownDays: 45, if: [['$kids', '>=', 1]] },
    choices: [
      { id: 'day', label: 'A day out together', fx: { kids: 12, mood: 6, money: -500, hours: 6 }, auto: true },
      { id: 'evening', label: 'A board game tonight', fx: { kids: 6, mood: 3, hours: 2 } }] },

  { id: 'adult-cold', kind: 'health', tags: ['health'], art: 'dorm', pause: 'important',
    title: 'A cold', text: 'Your nose runs and your head feels heavy. It is a [[cold|cold]].',
    when: { on: 'life', chance: 1, cooldownDays: 20, if: [['$student', '==', false]] },
    choices: [
      { id: 'rest', label: 'Take sick days', fx: { illness: 'cold', flag: { doCare: 'rest' }, special: { kind: 'sick', days: 3 }, calm: 2 }, auto: true },
      { id: 'push', label: 'Carry on as usual', fx: { illness: 'cold', flag: { doCare: 'push' }, calm: -3, energy: -10 } },
      { id: 'doctor', label: 'See a doctor', fx: { illness: 'cold', flag: { doCare: 'doctor' }, money: -300, special: { kind: 'sick', days: 2 } } }] },

  // ── when a warning is ignored · owner: session 8 (group 6) ──
  // Offered by sim/neglect.js (never rolled: `on: 'life'`) for an area of data/neglect.js: its warning (what comes and
  // why, the cheap fixes, *Not now*) and its consequence (it happened: the cost and the ways back). Every choice says
  // its step with fx `neglect: 'area:what'` (Neglect.act). The money params are NEGLECT_KR (2010 money); sim/neglect.js
  // fills them × the level's size, with `kid` / `partner` (names) and the "Why now" line's nArea, nStep, meter, weeks,
  // warned (ui/card.js). The burnout card above is the Calm and Mood area's consequence.

  { id: 'neglect-eyes-warn', kind: 'health', tags: ['health', 'neglect'], art: 'desk', pause: 'important',
    title: 'The optician warns you',
    text: 'Your eyes sting every evening, and the letters blur. The optician says: if nothing changes, you will need an operation or weeks of exercises.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'exercises', label: 'Do the eye exercises daily', fx: { back: 3, neglect: 'back:exercises' }, auto: true },
      { id: 'glasses', label: 'Buy glasses', fx: { money: -2000, back: 6, flag: { glasses: true }, neglect: 'back:glasses' },
        needs: [['hero.glasses', '==', false]], hide: true },
      { id: 'breaks', label: 'Take a break every hour', fx: { back: 4, perf: -1, neglect: 'back:breaks' }, needs: [['hero.glasses', '==', true]], hide: true },
      { id: 'later', label: 'Not now', fx: { neglect: 'back:later' } }] },

  { id: 'neglect-back-warn', kind: 'health', tags: ['health', 'neglect'], art: 'desk', pause: 'important',
    title: 'The physio warns you',
    text: 'Your back aches every evening after the desk. The [[physio|physio]] says: if nothing changes, you will need an operation or weeks of treatment.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'physio', label: "Do the physio's exercises", fx: { money: -800, back: 4, neglect: 'back:physio' }, auto: true },
      { id: 'chair', label: 'Look at better chairs', fx: { open: 'shop:chair', neglect: 'back:chair' }, needs: [['desk.items.chair', '!=', 'top-ergonomic-chair']], hide: true },
      { id: 'later', label: 'Not now', fx: { neglect: 'back:later' } }] },

  { id: 'neglect-eyes-cons', kind: 'health', tags: ['health', 'neglect'], art: 'hospital', pause: 'important',
    params: { laser: ['int', NEGLECT_KR.laser, NEGLECT_KR.laser], eyeCourse: ['int', NEGLECT_KR.eyeCourse, NEGLECT_KR.eyeCourse] },
    title: 'Your eyes need help now',
    text: 'The eye doctor checks your eyes: they got much worse. An [[eye operation|eye-surgery]] fixes them in a day. Weeks of exercises help slowly.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'course', label: 'A course of eye exercises', fx: { money: '-{eyeCourse}', back: 4, neglect: 'back:eye-course' }, auto: true },
      { id: 'laser', label: 'Have the laser operation', fx: { money: '-{laser}', special: { kind: 'sick', days: 3 }, neglect: 'back:laser' } }] },

  { id: 'neglect-back-cons', kind: 'health', tags: ['health', 'neglect'], art: 'hospital', pause: 'important',
    params: { backOp: ['int', NEGLECT_KR.backOp, NEGLECT_KR.backOp], physioCourse: ['int', NEGLECT_KR.physioCourse, NEGLECT_KR.physioCourse] },
    title: 'Your back gave in',
    text: 'One morning you can hardly get out of bed. The doctor says: an operation, or weeks of [[physio|physio]] every week.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'physio', label: 'A course of physio', fx: { money: '-{physioCourse}', back: 4, neglect: 'back:physio-course' }, auto: true },
      { id: 'op', label: 'Have the back operation', fx: { money: '-{backOp}', special: { kind: 'sick', days: 10 }, neglect: 'back:back-op' } }] },

  { id: 'neglect-health-warn', kind: 'health', tags: ['health', 'neglect'], art: 'hospital', pause: 'important',
    title: "The doctor's warning",
    text: 'Your tests are not good: your heart works too hard. The doctor says: if nothing changes, a scare and days in hospital will come.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'walk', label: 'Walk every day', fx: { fitness: 2, health: 2, neglect: 'health:walk' }, auto: true },
      { id: 'cook', label: 'Cook at home more', fx: { health: 3, neglect: 'health:cook' } },
      { id: 'later', label: 'Not now', fx: { neglect: 'health:later' } }] },

  { id: 'neglect-health-cons', kind: 'health', tags: ['health', 'neglect'], art: 'hospital', pause: 'important',
    params: { hospital: ['int', NEGLECT_KR.hospital, NEGLECT_KR.hospital], trainer: ['int', NEGLECT_KR.trainer, NEGLECT_KR.trainer] },
    title: 'A health scare',
    text: 'Chest pains at work, and an ambulance takes you to hospital. It was a warning from your heart. After three days of tests the doctor gives you a plan.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'plan', label: "Follow the doctor's plan", fx: { money: '-{hospital}', special: { kind: 'sick', days: 3 }, health: 8, neglect: 'health:plan' }, auto: true },
      { id: 'trainer', label: 'Hire a personal trainer', fx: { money: '-{trainer}', special: { kind: 'sick', days: 3 }, health: 8, fitness: 6, neglect: 'health:trainer' } }] },

  { id: 'neglect-rest-warn', kind: 'health', tags: ['health', 'neglect'], art: 'desk', pause: 'important',
    title: 'Asleep at the desk',
    text: 'You nodded off in the middle of the day. The doctor says your [[sleep debt|sleep-debt]] is huge. If nothing changes, your body will stop you.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'sleep', label: 'Go to bed earlier', fx: { rest: 3, neglect: 'rest:sleep' }, auto: true },
      { id: 'weekend', label: 'Sleep in all weekend', fx: { rest: 10, sleepDebt: -6, hours: 6, neglect: 'rest:weekend' } },
      { id: 'later', label: 'Not now', fx: { neglect: 'rest:later' } }] },

  { id: 'neglect-rest-cons', kind: 'health', tags: ['health', 'neglect'], art: 'hospital', pause: 'important',
    params: { hospital: ['int', NEGLECT_KR.hospital, NEGLECT_KR.hospital] },
    title: 'Worn out',
    text: 'You fainted from tiredness and woke up in hospital. Nothing is broken, but your body needs real rest now.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'leave', label: 'A week of sick leave', fx: { money: '-{hospital}', special: { kind: 'sick', days: 7 }, rest: 20, sleepDebt: -15, neglect: 'rest:leave' }, auto: true },
      { id: 'plan', label: 'Two days off, then more sleep', fx: { money: '-{hospital}', special: { kind: 'sick', days: 2 }, rest: 10, neglect: 'rest:sleep-plan' } }] },

  { id: 'neglect-mind-warn', kind: 'health', tags: ['health', 'neglect'], art: 'home', pause: 'important',
    title: 'Grey weeks',
    text: 'For weeks everything feels heavy, even the things you love. If nothing changes, [[burnout|burnout]] comes next.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'talk', label: 'Talk to a counsellor', fx: { money: -800, calm: 10, mood: 5, burnout: -15, hours: 1, neglect: 'mind:talk' } },
      { id: 'weekend', label: 'Take a weekend off everything', fx: { calm: 6, mood: 6, rest: 6, burnout: -8, hours: 8, neglect: 'mind:weekend' }, auto: true },
      { id: 'later', label: 'Not now', fx: { burnout: 5, neglect: 'mind:later' } }] },

  { id: 'neglect-spark-warn', kind: 'story', tags: ['work', 'neglect'], art: 'office', pause: 'important',
    title: 'The same day again',
    text: 'Every day feels the same: the same tasks, the same evening. Nothing new in months. If nothing changes, it will show at work.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'learn', label: 'Learn something new', fx: { spark: 6, hours: 2, open: 'tab:learn', neglect: 'spark:learn' }, auto: true },
      { id: 'side', label: 'Start a small side project', fx: { spark: 4, neglect: 'spark:side' } },
      { id: 'later', label: 'Not now', fx: { neglect: 'spark:later' } }] },

  { id: 'neglect-spark-cons', kind: 'story', tags: ['work', 'neglect'], art: 'office', pause: 'important',
    params: { course: ['int', NEGLECT_KR.course, NEGLECT_KR.course] },
    title: 'What am I doing?',
    text: 'At a meeting you realise you stopped caring long ago. Your work got slower, and your boss noticed.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'tasks', label: 'Ask for new tasks', fx: { perf: NEGLECT_SPARK_PERF, spark: 10, calm: -2, neglect: 'spark:tasks' }, auto: true },
      { id: 'course', label: 'Take a course', fx: { perf: NEGLECT_SPARK_PERF, spark: 15, money: '-{course}', open: 'tab:learn', neglect: 'spark:course' } },
      { id: 'search', label: 'Look at other jobs', fx: { perf: NEGLECT_SPARK_PERF, spark: 8, open: 'tab:career', neglect: 'spark:search' } }] },

  { id: 'neglect-friends-warn', kind: 'invite', tags: ['friends', 'neglect'], art: 'phone', pause: 'important',
    title: 'The group chat went quiet',
    text: 'Nobody has invited you anywhere for weeks. Friends stop asking when you always say no. If nothing changes, they drift away.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'write', label: 'Write to your friends', fx: { friends: 5, mood: 2, hours: 1, neglect: 'friends:write' }, auto: true },
      { id: 'dinner', label: 'Invite them for dinner', fx: { friends: 10, mood: 4, money: -600, hours: 4, neglect: 'friends:dinner' } },
      { id: 'later', label: 'Not now', fx: { neglect: 'friends:later' } }] },

  { id: 'neglect-friends-cons', kind: 'invite', tags: ['friends', 'neglect'], art: 'cafe', pause: 'important',
    params: { club: ['int', NEGLECT_KR.club, NEGLECT_KR.club] },
    title: 'Friends drift away',
    text: 'Your friends meet without you now. The circle got smaller, and it will take time to grow back.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'club', label: 'Join a club to meet people', fx: { friends: -4, money: '-{club}', neglect: 'friends:club' } },
      { id: 'time', label: 'Give it time', fx: { friends: -8, mood: -3, neglect: 'friends:time' }, auto: true }] },

  // the way back of a drift: queued by sim/neglect.js when the drift's weeks are over
  { id: 'neglect-friends-back', kind: 'invite', tags: ['friends', 'neglect'], art: 'phone', pause: 'important',
    title: 'An old friend reaches out',
    text: '"Hey, it has been so long! Coffee this week?" An old friend writes out of the blue.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'meet', label: 'Meet for a long walk', fx: { friends: 12, mood: 6, hours: 3, neglect: 'friends:back' }, auto: true },
      { id: 'reply', label: 'Just reply to the message', fx: { friends: 4, neglect: 'friends:back' } }] },

  { id: 'neglect-love-talk', kind: 'family', tags: ['love', 'neglect'], art: 'family', pause: 'important',
    params: { partner: ['pick', ['Sam']] },   // the partner's name, filled by sim/neglect.js
    title: 'We need to talk',
    text: '{partner} sits down with you after dinner. "We hardly see each other. I feel alone in our home."',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'talk', label: 'Talk it through tonight', fx: { love: 8, calm: 2, hours: 2, neglect: 'love:talk' }, auto: true },
      { id: 'date', label: 'A date night every weekend', fx: { love: 6, neglect: 'love:date' } },
      { id: 'later', label: 'Not now', fx: { love: -3, neglect: 'love:later' } }] },

  { id: 'neglect-love-divorce', kind: 'family', tags: ['love', 'neglect'], art: 'family', pause: 'important',
    params: { partner: ['pick', ['Sam']], counselling: ['int', NEGLECT_KR.counselling, NEGLECT_KR.counselling] },
    title: '{partner} talks about divorce',
    text: '"If nothing changes, maybe we should live apart, maybe even divorce." It is a warning, not a decision. [[Couples\' counselling|couples-counselling]] helps many couples.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'counselling', label: "Try couples' counselling", fx: { love: 10, calm: 3, money: '-{counselling}', neglect: 'love:counselling' }, auto: true },
      { id: 'away', label: 'A weekend away, just you two', fx: { love: 14, mood: 6, money: -2500, hours: 8, neglect: 'love:talk' } },
      { id: 'later', label: 'Not now', fx: { love: -5, neglect: 'love:later' } }] },

  // a time apart, never a divorce (SPEC.md › Settled questions): the partner stays with their parents for some weeks
  { id: 'neglect-love-apart', kind: 'family', tags: ['love', 'neglect'], art: 'home', pause: 'important',
    params: { partner: ['pick', ['Sam']], counselling: ['int', NEGLECT_KR.counselling, NEGLECT_KR.counselling] },
    title: 'A time apart',
    text: '{partner} packs a bag and goes to stay with their parents for a while. The home is very quiet. They will come back, but things must change.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'counselling', label: "Start couples' counselling", fx: { money: '-{counselling}', calm: -3, neglect: 'love:apart-counselling' }, auto: true },
      { id: 'visits', label: 'Call and visit them every day', fx: { calm: -3, neglect: 'love:apart-visits' } },
      { id: 'wait', label: 'Give them time', fx: { mood: -4, calm: -5, neglect: 'love:apart-wait' } }] },

  { id: 'neglect-kids-warn', kind: 'family', tags: ['kids', 'neglect'], art: 'kids', pause: 'important',
    params: { kid: ['kid', 0] },   // the child the warning is about, filled by sim/neglect.js
    title: "{kid}'s teachers call",
    text: 'The teachers say {kid} seems sad and quiet lately. At home {kid} plays alone and hardly talks to you. If nothing changes, {kid} may shut you out.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'evening', label: 'More evenings with {kid}', fx: { kids: 4, neglect: 'kids:evening' }, auto: true },
      { id: 'day', label: 'A day out together', fx: { kids: 10, mood: 5, money: -500, hours: 6, neglect: 'kids:day' } },
      { id: 'later', label: 'Not now', fx: { neglect: 'kids:later' } }] },

  { id: 'neglect-kids-cons', kind: 'family', tags: ['kids', 'neglect'], art: 'kids', pause: 'important',
    params: { kid: ['kid', 0], counsellor: ['int', NEGLECT_KR.counsellor, NEGLECT_KR.counsellor], familyWeekend: ['int', NEGLECT_KR.familyWeekend, NEGLECT_KR.familyWeekend] },
    title: '{kid} shuts the door',
    text: '{kid} stopped talking to you and stays in their room. The school is worried too. A [[family counsellor|family-counselling]] or real time together can help.',
    when: { on: 'life', chance: 1, cooldownDays: 30 },
    choices: [
      { id: 'counsellor', label: 'See a family counsellor', fx: { kids: 6, money: '-{counsellor}', neglect: 'kids:counsellor' } },
      { id: 'weekend', label: 'A family weekend away', fx: { kids: 12, mood: 6, money: '-{familyWeekend}', special: { kind: 'vacation', days: 3, place: 'cabin' }, neglect: 'kids:weekend' }, auto: true }] },

];
