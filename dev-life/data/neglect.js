'use strict';

// Dev Life — data/neglect.js: the areas of "When a warning is ignored" (spec/life.md › When a warning is ignored):
// for each area of the life, the meters it watches, when it counts, and its steps — the warning cards (one, or two for
// love) and the consequence card of data/events.js (the `neglect` section) — with the plain names the Why? sheet and
// the 🏠 Health view say for "next" and for a consequence still running. sim/neglect.js reads it; the numbers (the
// thresholds, the counts, the weeks, the costs) are constants.js' NEGLECT_*. Names go through tr() (the `neglect`
// sections of the language tables). Owner: session 8 (group 6: neglect has consequences).
//
// NEGLECT_AREAS = [{ id, icon, meters: [meter ids: the lowest counts; 'kids' = the lowest child's bond or Wellbeing],
//   applies: 'always' | 'living' (a partner living at home) | 'kids' (a child of 3 or more at home) | 'adult' (not
//   studying) | 'job' (a job, not studying),
//   ways: { way: { warn: [[card id, the name of what comes]], cons: [card id, its name] } }   (back: 'eyes' or 'back'
//   by the age; the others: 'main'),
//   after: { kind: [the name of the consequence running, its way back] } }]
// The money of the old way — the bank's letters when the mortgage is not paid (spec/life.md › Never lost) — is its own
// escalation in sim/home.js and is not repeated here.

const NEGLECT_AREAS = [
  { id: 'back', icon: '🪑', meters: ['back'], applies: 'always',
    ways: {
      eyes: { warn: [['neglect-eyes-warn', "the optician's warning"]], cons: ['neglect-eyes-cons', 'an eye operation or weeks of eye exercises'] },
      back: { warn: [['neglect-back-warn', "the physio's warning"]], cons: ['neglect-back-cons', 'a back operation or weeks of physio'] } },
    after: { course: ['A course of exercises', 'do them to the end'], laser: ['Healing after the operation', 'it heals by itself'],
      backOp: ['Healing after the operation', 'it heals by itself'] } },
  { id: 'health', icon: '❤️', meters: ['health', 'fitness'], applies: 'always',
    ways: { main: { warn: [['neglect-health-warn', "the doctor's warning"]], cons: ['neglect-health-cons', 'a health scare and days in hospital'] } },
    after: { plan: ["The doctor's plan: more sport", 'keep the sport in your day plan'] } },
  { id: 'rest', icon: '😴', meters: ['rest'], applies: 'always',
    ways: { main: { warn: [['neglect-rest-warn', "the doctor's warning"]], cons: ['neglect-rest-cons', 'exhaustion and sick leave'] } },
    after: {} },
  { id: 'mind', icon: '🧘', meters: ['calm', 'mood'], applies: 'adult',
    ways: { main: { warn: [['neglect-mind-warn', 'the grey weeks']], cons: ['burnout', 'burnout'] } },
    after: {} },
  { id: 'spark', icon: '✨', meters: ['spark'], applies: 'job',
    ways: { main: { warn: [['neglect-spark-warn', 'the same day again']], cons: ['neglect-spark-cons', 'a rut that shows at work'] } },
    after: {} },
  { id: 'friends', icon: '🤝', meters: ['friends'], applies: 'always',
    ways: { main: { warn: [['neglect-friends-warn', 'the invitations stop']], cons: ['neglect-friends-cons', 'friends drift away'] } },
    after: { drift: ['Friends drifted away', 'an old friend will reach out; time with friends helps'] } },
  { id: 'love', icon: '💞', meters: ['love'], applies: 'living',
    ways: { main: { warn: [['neglect-love-talk', 'We need to talk'], ['neglect-love-divorce', 'a talk about divorce']],
      cons: ['neglect-love-apart', 'a time apart'] } },
    after: { apart: ['A time apart', "couples' counselling or a lot of family time"] } },
  { id: 'kids', icon: '🧸', meters: ['kids'], applies: 'kids',
    ways: { main: { warn: [['neglect-kids-warn', "a call from the child's teachers"]], cons: ['neglect-kids-cons', 'a child who shuts the door'] } },
    after: { counsel: ['A family counsellor', 'time together; it ends by itself'] } }
];
