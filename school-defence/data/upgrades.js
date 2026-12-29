'use strict';

// School Defence — the Upgrades board: 90 stars in all, as many as the 30 days give (spec/contracts.md › Data, SPEC ›
// Stars and upgrades). The numbers on an entry are what it gives; sim/ reads them with upgradeValue(field, base).
// `gives` (optional) is a line with its figures, filled from the entry itself: tr(u.gives, u).
const UPGRADES = {
  // the hero: each needs the one before
  slingshot: { id: 'slingshot', tab: 'hero', name: 'Slingshot', desc: 'Shots hit harder and fly twice as fast. Taken away in class, given back for the good cause.', gives: 'Damage {damage}', stars: 2, needs: null, damage: 12, flight: 0.5 },
  hands:     { id: 'hands', tab: 'hero', name: 'Quick hands', desc: 'The next shot is ready sooner.', gives: 'A shot every {reload} s', stars: 3, needs: 'slingshot', reload: 0.35 },
  marbles:   { id: 'marbles', tab: 'hero', name: 'Glass marbles', desc: 'Shots hit harder and zombies stumble for longer.', gives: 'Damage {damage}, a stumble is {stumble} s longer', stars: 3, needs: 'hands', damage: 20, stumble: 0.5 },
  ricochet:  { id: 'ricochet', tab: 'hero', name: 'Ricochet', desc: 'A shot bounces to one more zombie near the first. Geometry is useful after all.', stars: 4, needs: 'marbles', bounce: 1.5 },
  bigshot:   { id: 'bigshot', tab: 'hero', name: 'Big shot', desc: 'Now and then a chestnut: it hits very hard and pushes the zombie back.', gives: 'One shot in {every}: damage {bigDamage}', stars: 5, needs: 'ricochet', every: 8, bigDamage: 60, bigPush: 1 },

  // the school
  planks:   { id: 'planks', tab: 'school', name: 'Planks', desc: 'The barricades are stronger.', gives: 'Barricades: {barricade} health', stars: 3, needs: null, barricade: 350 },
  lockers:  { id: 'lockers', tab: 'school', name: 'Lockers', desc: 'The barricades are much stronger. Somebody left a sandwich in one of them.', gives: 'Barricades: {barricade} health', stars: 5, needs: 'planks', barricade: 550 },
  shutters: { id: 'shutters', tab: 'school', name: 'Steel shutters', desc: 'The strongest barricades.', gives: 'Barricades: {barricade} health', stars: 7, needs: 'lockers', barricade: 800 },
  room1:    { id: 'room1', tab: 'school', name: 'Safe room', desc: 'One more life every day.', stars: 3, needs: null, lives: 1 },
  room2:    { id: 'room2', tab: 'school', name: 'Second safe room', desc: 'One more life again. This one has biscuits.', stars: 5, needs: 'room1', lives: 1 },
  pocket:   { id: 'pocket', tab: 'school', name: 'Pocket money', desc: 'More parts at the start of a day.', gives: '+{parts} parts', stars: 2, needs: null, parts: 25 },
  fund:     { id: 'fund', tab: 'school', name: 'Class fund', desc: 'Even more parts at the start of a day. The trip to the museum can wait.', gives: '+{parts} parts', stars: 4, needs: 'pocket', parts: 50 },
  workshop: { id: 'workshop', tab: 'school', name: 'Workshop', desc: 'Repairs of barricades cost a third less.', stars: 3, needs: null, repair: 0.7 },
  receipts: { id: 'receipts', tab: 'school', name: 'Receipts', desc: 'Selling an undamaged post returns everything spent on it. Always keep the receipt.', stars: 2, needs: null, sell: 1 },
  bell:     { id: 'bell', tab: 'school', name: 'Early bell', desc: 'Calling the next wave early pays half as much again.', stars: 2, needs: null, early: 1.5 },
  mop:      { id: 'mop', tab: 'school', name: "The caretaker's mop", desc: 'Once a day the first zombie that gets in is swept out: no life is lost. The floor was just washed!', stars: 4, needs: null, mop: 1 },
  lamps:    { id: 'lamps', tab: 'school', name: 'Yard lamps', desc: "At night the school's light reaches further.", gives: 'Light for {light} columns', stars: 3, needs: null, light: 6 }
};
// the teachers' upgrades: two for each, written in data/teachers.js
for (const t of Object.values(TEACHERS)) {
  UPGRADES[t.id + '1'] = { id: t.id + '1', tab: 'teachers', teacher: t.id, name: t.up1.name, desc: t.up1.desc, stars: t.up1.stars, needs: null };
  UPGRADES[t.id + '2'] = { id: t.id + '2', tab: 'teachers', teacher: t.id, name: t.up2.name, desc: t.up2.desc, stars: t.up2.stars, needs: t.id + '1' };
}
const UPGRADE_IDS = Object.keys(UPGRADES);
