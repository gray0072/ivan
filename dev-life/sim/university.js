'use strict';

// Dev Life — sim/university.js: the university as state machines: the calendar's phases, attendance, subjects'
// progress and their skill XP, exams and retakes, grades, the stipend's levels, parents' help, student jobs, clubs,
// the internship, the thesis, graduation and dropping out. Owner: session 2 · track A (university sim). Contract:
// spec/contracts.md › The state › uni.
//
// STUB (session 1): the API it will offer —
//   University.hour(act) / University.day() / University.month()
//   University.examChance(subjectId) → { p, words }   for the exam card and the 🎓 tab
//   University.sit(subjectId) / University.postpone(subjectId) / University.dropOut()

const University = {};
