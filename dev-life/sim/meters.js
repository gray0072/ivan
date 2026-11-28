'use strict';

// Dev Life — sim/meters.js: the meters: each hour's activity effects scaled by the difficulty's drift, diminishing
// returns, the daily and weekly slow effects, the derived Focus and burnout risk, and the causes behind each meter
// for the Why? sheets. Owner: session 1 · track A (core sim). Contract: spec/contracts.md › The state › meters,
// Effects.
//
// STUB (session 1): the API it will offer —
//   Meters.add(id, delta)         clamped 0..100 (love only with a partner; kids: every child's bond)
//   Meters.hour(act)              the hour's effects of an activity
//   Meters.day() / Meters.week()  the slow effects
//   Meters.causes(id) → [{ text, params, perWeek }]   biggest first, English keys (ui/why.js translates)

const Meters = {};
