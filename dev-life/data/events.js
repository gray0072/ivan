'use strict';

// Dev Life — data/events.js: the event cards (spec/life.md › Events, spec/university.md › Student life): history,
// market, invitations, opportunities, mishaps, health, family and the student cards. Each card says when it may come
// (`when`), what it says and its choices with their effects (`fx`) and uncertain outcomes (`odds`). sim/events.js
// rolls and applies them; ui/card.js shows them. The format is spec/contracts.md › Event cards (conditions, fx).
// Texts go through tr() (the `events` sections of the language tables) and may mark terms [[id]]; button labels never
// do. Owner: session 2 · track B (the student cards), session 4 · track B (the others) — one section per owner below.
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
//     card shows the same numbers): { n: ['int', 500, 1500] }, { friend: ['pick', ['max', 'dana']] },
//   choices: [{ id, label, fx: { … }, odds: [{ p: 0.3, fx: { … }, text }], needs: [conditions], why: a text shown when
//     `needs` fails, auto: bool (the autopilot's default) }] }

const EVENT_CARDS = [

  // ── student cards · owner: session 2 · track B ──



  // ── history, market, life, mishap cards · owner: session 4 · track B ──



];
