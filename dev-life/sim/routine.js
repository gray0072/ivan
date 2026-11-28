'use strict';

// Dev Life — sim/routine.js: the day's routine: the two plans (weekday, weekend), the fixed hours from the situation
// (classes, the job, commute, chores), presets, special days, and the live preview of a plan's weekly effects. Owner:
// session 1 · track A (core sim). Contract: spec/contracts.md › The state › routine.
//
// STUB (session 1): the API it will offer —
//   Routine.fix()                 recomputes the fixed hours of both plans and keeps each sum at 24
//   Routine.set(kind, act, hours) moves hours from/to the free activities; kind: "weekday" | "weekend"
//   Routine.blocks(day) → [{ act, from, to }]   the day as ordered blocks (hour of day, 0.5 steps)
//   Routine.preset(id)            balanced | crunch | sprint | family | recovery | session
//   Routine.preview(plans) → { meters: { id: per week }, money: per month, xp: { skill: per week } }  pure, no S.rng

const Routine = {};
