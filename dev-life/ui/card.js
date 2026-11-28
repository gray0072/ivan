'use strict';

// Dev Life — ui/card.js: the one kind of card every decision comes as: a drawing, the title, two or three lines, the
// choices as big buttons with their effects under them; a bottom sheet in portrait. Owner: session 2 · track D (UI
// kit). Contract: spec/contracts.md › UI › Cards.
//
// STUB (session 1): the API it will offer —
//   Cards.show(instance)           a card of data/events.js (S.events.open); a choice calls Events.choose
//   Cards.open(spec) → close fn    a card built by a screen: { title, text, art, params, choices: [{ label, fx, odds, disabled, onPick }], wide }
//   Cards.fxHtml(fx, odds) → html  the effects line (▲▼ by size, money, "?" with a chance word)
//   Cards.close() · Cards.isOpen()

const Cards = {};
