'use strict';

// Dev Life — data/university.js: the university of chapter 1 (spec/university.md) as data — the calendar of a year,
// the subjects by year, the electives, the stipend's levels, the student jobs, the clubs, the thesis' directions.
// The rules that use them are in sim/university.js, the numbers (pay rates, chances) in constants.js › university.
// Names go through tr() (the `university` sections of the language tables). Owner: session 2 · track A; the
// integrator wrote the first year's subject ids (sim/state.js starts a life with them).
//
// UNI.calendar — the phases of a study year by date: [{ phase: 'term' | 'session' | 'holiday' | 'summer',
//   term: 'autumn' | 'spring' | null, from: 'MM-DD', to: 'MM-DD' }]
// UNI.years[n] = { classesH: hours of classes on a weekday, subjects: [subject ids], electives: 0 | 2, project: id|null }
// UNI.subjects[id] = { name, skills: { fund: 1, hardware: 0.5 } (XP shares as progress grows), session: 'jan' | 'jun',
//   hardness: 0..1, elective: bool }
// UNI.stipend = { base: kr, increased: kr, named: kr, social: kr } a month, 2010 money
// UNI.jobs = [{ id, name, icon, fromYear, minAvg, needs: [conditions], pay: kr a month, hoursWeek, when: 'evenings' |
//   'weekends' | 'any' | 'between' | 'summer', gives: { meters per week / xp per week } }]
// UNI.clubs = [{ id, name, icon, evening: dow 0..6, hours, gives: { … per week } }]
// UNI.thesisTopics = [{ id, name, skill }]

const UNI = {
  calendar: [],
  years: {
    1: { classesH: 6, subjects: ['prog-basics', 'calculus', 'discrete', 'architecture', 'english'], electives: 0, project: null }
  },
  subjects: {
    'prog-basics':  { name: 'Programming basics',    skills: { fund: 1 },     session: 'jan', hardness: 0.4, elective: false },
    'calculus':     { name: 'Calculus',              skills: { fund: 0.6 },   session: 'jan', hardness: 0.6, elective: false },
    'discrete':     { name: 'Discrete maths',        skills: { fund: 1 },     session: 'jun', hardness: 0.5, elective: false },
    'architecture': { name: 'Computer architecture', skills: { hardware: 1 }, session: 'jun', hardness: 0.5, elective: false },
    'english':      { name: 'English',               skills: { english: 1 },  session: 'jun', hardness: 0.3, elective: false }
  },
  stipend: {},
  jobs: [],
  clubs: [],
  thesisTopics: []
};
