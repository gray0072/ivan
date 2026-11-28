'use strict';

// Dev Life — data/meters.js: the shared words of the game every part uses — the meters (spec/life.md › The
// meters) and the routine's activities (spec/life.md › How the meters move) — with their ids, icons, names and
// one-line descriptions. The ids are the contract (spec/contracts.md › Meters and activities): the sim keys
// S.meters and the routine's plans by them, the effects (fx) name them, the UI and the scene look them up here.
// Names and descriptions go through tr() (the `basics` sections of the language tables). Owner: the integrator.

// group: body | mind | people. love exists only with a partner (S.meters.love === null without one); the kids'
// bonds are per child (S.people.kids[i].bond) and the HUD shows the lowest as 🧸.
const METERS = [
  { id: 'energy',  icon: '⚡', group: 'body',   name: 'Energy',      desc: "The day's fuel: how well you work and learn today." },
  { id: 'rest',    icon: '😴', group: 'body',   name: 'Rest',        desc: 'Your sleep balance. Short nights pull it down, good nights fill it.' },
  { id: 'fitness', icon: '💪', group: 'body',   name: 'Fitness',     desc: 'Shape and stamina. Your weight is shown with it.' },
  { id: 'health',  icon: '❤️', group: 'body',   name: 'Health',      desc: 'The base of the body: how often you get ill and how fast you get well.' },
  { id: 'back',    icon: '🪑', group: 'body',   name: 'Back & Eyes', desc: 'Your back, eyes and wrists. The chair, the screen and breaks decide it.' },
  { id: 'mood',    icon: '😊', group: 'mind',   name: 'Mood',        desc: 'How cheerful you are.' },
  { id: 'calm',    icon: '🧘', group: 'mind',   name: 'Calm',        desc: 'The opposite of [[stress|stress]]. Deadlines and money worries lower it.' },
  { id: 'spark',   icon: '✨', group: 'mind',   name: 'Spark',       desc: 'Inspiration and curiosity. New things raise it; it speeds up learning.' },
  { id: 'friends', icon: '🤝', group: 'people', name: 'Friends',     desc: 'Your circle of friends. Time together keeps it.' },
  { id: 'love',    icon: '💞', group: 'people', name: 'Love',        desc: 'You and your partner. Time together keeps it.' },
  { id: 'kids',    icon: '🧸', group: 'people', name: 'Kids',        desc: 'Your bond with each child. Family time grows it.' }
];

// The routine's activities: the keys of S.routine.plans.weekday / .weekend (hours a day, 0.5 steps, sum 24).
// fixed: set by the situation (the timetable, the job, the home), shown grey; the player moves the others.
// place: where the hero is during it ('home' — a room by `room`; 'out' — a vignette chosen by the sim, S.now.place).
const ACTIVITIES = [
  { id: 'sleep',   icon: '😴', name: 'Sleep',          fixed: false, place: 'home', room: 'bed',     color: '#5b6aa6' },
  { id: 'classes', icon: '🎓', name: 'Classes',        fixed: true,  place: 'out',  room: null,      color: '#8a8f98' },
  { id: 'work',    icon: '💼', name: 'Work',           fixed: true,  place: 'out',  room: 'desk',    color: '#7a8594' },
  { id: 'commute', icon: '🚌', name: 'Commute',        fixed: true,  place: 'out',  room: null,      color: '#a3a7ad' },
  { id: 'study',   icon: '📚', name: 'Learning',       fixed: false, place: 'home', room: 'desk',    color: '#4f9bd9' },
  { id: 'side',    icon: '🛠️', name: 'Side project',   fixed: false, place: 'home', room: 'desk',    color: '#9b6bd6' },
  { id: 'sport',   icon: '🏃', name: 'Sport',          fixed: false, place: 'out',  room: null,      color: '#3fb27f' },
  { id: 'family',  icon: '👪', name: 'Family',         fixed: false, place: 'home', room: 'living',  color: '#e98aa8' },
  { id: 'friends', icon: '🍻', name: 'Friends',        fixed: false, place: 'out',  room: null,      color: '#f0a23b' },
  { id: 'hobby',   icon: '🎮', name: 'Hobby & rest',   fixed: false, place: 'home', room: 'living',  color: '#e7c94c' },
  { id: 'chores',  icon: '🧹', name: 'Chores & meals', fixed: true,  place: 'home', room: 'kitchen', color: '#b9a78f' }
];

const METER_IDS = METERS.map((m) => m.id);
const ACTIVITY_IDS = ACTIVITIES.map((a) => a.id);
