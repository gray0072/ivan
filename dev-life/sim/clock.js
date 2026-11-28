'use strict';

// Dev Life — sim/clock.js: the hour step: advances S.hour by one and runs the hour, the day, the week, the month and
// the birthday in a fixed order (routine → meters → body → money → skills → university/career → people → events →
// goals → year log), setting S.now. Owner: session 1 · track A (core sim). Contract: spec/contracts.md › Time.
//
// STUB (session 1): the API it will offer —
//   Clock.step()                 one game hour; emits hour / day / week / month / birthday / activity
//   Clock.advance(hours) → done   steps up to `hours`, stops early when a card that pauses opens (S.events.open)
//   Clock.nextEvent(maxHours)     ⏭: steps until a card opens or maxHours pass

const Clock = {};
