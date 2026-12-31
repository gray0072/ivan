'use strict';

// Starglass — what stands on the shelf of the campaign besides the artifacts (ui/shelf.js finds those in the missions by itself): the great lamp of
// each mission and the people somebody freed, helped or found. A new mission needs one lamp here and a line for each of its people.
//   SHELF_LAMPS[mission] = { name, text }            lit when the mission is won; the drawing: art/greatlamps.js
//   SHELF_PEOPLE: { id, in: mission, by, name, text, unit | hero | thing (+ look) }
//     by = the id of the event that brings them: 'quest' done for it, or a visit to that thing · unit, hero, thing = whose picture
const SHELF_LAMPS = {
  m1: { name: 'The lamp of Stillgate',      text: 'The first one. People came out in their slippers to look at it.' },
  m2: { name: 'The lamp on the river',      text: 'It lights both banks. The river has not sent a bill.' },
  m3: { name: 'The lamp in the wood',       text: 'It hangs low, so that the hedgehogs can read.' },
  m4: { name: 'The lamp under the ice',     text: 'It hangs upside down. Down there they say the same of ours.' },
  m5: { name: 'The lamp of Vesper Height',  text: 'It can be seen from every gate. All three clocks have asked it the time.' },
  m6: { name: 'The lamp of the harbour',    text: 'The ships are made of paper, so it is lit with great care.' }
};
const SHELF_PEOPLE = [
  { id: 'rams',     in: 'm1', by: 'tower1',     unit: 'clockworkRam', name: 'Six rams from the watchtower', text: 'They had been climbing the same stairs for three winters.' },
  { id: 'yrsa',     in: 'm2', by: 'lodge',      hero: 'yrsa',         name: 'Yrsa Vane',            text: 'The river warden. She has measured you too, and is satisfied.' },
  { id: 'hob',      in: 'm3', by: 'saw',        thing: 'person', look: 'hob',     name: 'Hob Kindling',      text: 'He still counts to seven before he believes anything.' },
  { id: 'bolete',   in: 'm3', by: 'soup',       thing: 'person', look: 'bolete',  name: 'Mother Bolete',     text: 'She has put a bowl aside for you. It is always the same bowl.' },
  { id: 'fennick',  in: 'm3', by: 'letters',    thing: 'person', look: 'fennick', name: 'Fennick Stile',     text: 'All the letters have arrived. Two of them were for him.' },
  { id: 'osric',    in: 'm3', by: 'osric',      thing: 'freed',         name: 'Osric Humble',      text: 'Out of the lock-up, with forty bees. He has kept the key.' },
  { id: 'linnea',   in: 'm3', by: 'bees',       thing: 'person', look: 'linnea',  name: 'Linnea Humble',     text: 'She says thank you. The bees say it longer.' },
  { id: 'oldoak',   in: 'm3', by: 'rings',      thing: 'person', look: 'oldoak',  name: 'The Old Gentleman', text: 'He has told you his age. You have not told anybody.' },
  { id: 'page1',    in: 'm4', by: 'page1',      thing: 'page',                      name: 'A page from the ice', text: 'Somebody measured, and wrote it down, and told nobody.' },
  { id: 'wardens',  in: 'm5', by: 'guest-yard', unit: 'lanternWarden',              name: 'The river wardens', text: 'They brought their own lanterns, in case yours was out.' },
  { id: 'runners',  in: 'm5', by: 'guest-mill', unit: 'antlerRunner',               name: 'Friends from the wood', text: 'They came by the light of a mill that grinds only crumbs.' },
  { id: 'below',    in: 'm5', by: 'guest-well', unit: 'iceAngler',                  name: 'Friends from below', text: 'They came up through the Warm Well and left it a little colder.' },
  { id: 'lane',     in: 'm5', by: 'guest-lane', unit: 'brassRam',                   name: 'All of Slipper Lane', text: 'Nobody has slept, and everything that has a key is wound up.' },
  { id: 'kites',    in: 'm5', by: 'guest-mast', unit: 'stormKite',                  name: 'Kites with an answer', text: 'Every letter came back with a friend.' },
  { id: 'regiment', in: 'm5', by: 'regiment',   thing: 'snowmen',                   name: 'The Snow Regiment', text: 'It has saluted. It has not lowered the arm since.' },
  { id: 'ferry',    in: 'm6', by: 'ferry',      unit: 'glassHeron',                 name: 'Nineteen people and a bench', text: 'The ferry did come. They have brought the bench along.' }
];
