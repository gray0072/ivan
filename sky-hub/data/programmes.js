'use strict';

// Sky Hub — the grand programmes (SPEC.md › Рост аэропорта: «Большие программы»): repeatable money sinks of a rich airport
// (from rank PROG_RANK, constants.js), bought level by level on the Finance screen's Money tab (sim/programmes.js). Each
// has a name, an icon (the Icons engine turns the emoji into an SVG), and a line of what a level does with {x} for
// the size of one step (a text goes through tr()); the numbers are PROG_* in constants.js.
//
// PROGRAMMES[i]: id (a key of PROG_LEVELS), icon, name, text ({x}: the effect of one level; see Programmes.step)

const PROGRAMMES = [
  { id: 'noise', icon: '🏘', name: 'Noise insulation', text: 'The town hears {x} % less of the noise: Neighbours rises' },
  { id: 'green', icon: '🌱', name: 'Green programme', text: '+{x} points to the Green score: planting, batteries, electric buses' },
  { id: 'academy', icon: '🎓', name: 'Staff academy', text: '+{x} points to every team\'s morale: fewer sick days, fewer strikes' },
  { id: 'sponsor', icon: '📣', name: 'City and region sponsorship', text: 'Demand +{x} % for five years (buy again to renew and raise)' },
  { id: 'gala', icon: '🏆', name: 'Airport of the year gala', text: 'A yearly gala: the airlines and passengers are delighted; every gala is a point of prestige' }
];
