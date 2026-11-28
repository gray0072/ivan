'use strict';

// Dev Life — sim/events.js: the event engine: conditions, rolling the cards by their `when`, card instances with
// their rolled params, applying effects (fx) and odds, answering a card, the Life feed. Owner: session 1 · track A
// (core sim) (the engine; the cards are data/events.js). Contract: spec/contracts.md › Event cards, Conditions,
// Effects.
//
// STUB (session 1): the API it will offer —
//   Events.test(conds) → bool     spec/contracts.md › Conditions
//   Events.apply(fx, why)         spec/contracts.md › Effects; emits what changed
//   Events.offer(cardId, params?) → instance   queues a card (opens when nothing is open)
//   Events.choose(iid, choiceId)  answers the open card; emits cardDone
//   Events.feed(k, text, params)  a Life feed line (English key + params)
//   Events.hook(name)             rolls the cards of a hook: day, week, month, birthday, examEve …

const Events = {};
