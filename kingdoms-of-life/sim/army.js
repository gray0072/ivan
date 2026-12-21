'use strict';

// Kingdoms of Life — armies and their strength: the power of a stack (for the strength word over a neutral and, later,
// the auto battle's choices), the rough count a neutral shows ("about 20"), merging stacks. Two stacks merge only with
// the same unit and variant (spec/code.md › Stack). No DOM. Used by render/adventure.js, ui/cards.js and sim/.

// the fighting value of one creature: Health × average damage × the Attack and Defence it brings
function unitPower(id, att = 0, def = 0) {
  const u = UNITS[id];
  return u.hp * (u.dmg[0] + u.dmg[1]) / 2 * (1 + 0.05 * (u.att + u.def + att + def));
}
function stackPower(s, leader) { return s.n * unitPower(s.u, leader ? leader.att : 0, leader ? leader.def : 0); }
function armyPower(army, leader) { return army.reduce((a, s) => a + stackPower(s, leader), 0); }
function armyCount(army) { return army.reduce((a, s) => a + s.n, 0); }

// a neutral against the Leader's army: { ratio, word, full, tone } (STRENGTH_WORDS in constants.js)
function strengthOf(neutral, leader) {
  const mine = Math.max(1, armyPower(leader.army, leader));
  const ratio = armyPower(neutral.army) / mine;
  const w = STRENGTH_WORDS.find((s) => ratio <= s.max) || STRENGTH_WORDS[STRENGTH_WORDS.length - 1];
  return { ratio, word: w.word, full: w.full, tone: w.tone };
}

// the rough number a neutral shows: exact under 10, then to the nearest 5 (a hidden exact count, as in HMM)
function aboutCount(n) { return n < 10 ? n : Math.round(n / 5) * 5; }

// adds a stack to an army, merging with one of the same unit and variant; false when no slot is left
function addStack(army, s) {
  const same = army.find((a) => a.u === s.u && a.v === s.v);
  if (same) { same.n += s.n; return true; }
  if (army.length >= ARMY_SLOTS) return false;
  army.push(s);
  return true;
}
