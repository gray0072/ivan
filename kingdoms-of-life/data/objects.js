'use strict';

// Kingdoms of Life — the kinds of map objects (spec/adventure.md › Map objects, spec/code.md › Map objects) and the
// atom sources (spec/life.md › Floor 1). OBJECT_TYPES: the name, what it is and gives (English, shown through tr(),
// {params} filled by the card), the glyph art/objects.js draws, whether a Leader stops on it, and `once` for an object
// that is used up. SOURCE_KINDS: each kind of atom source — its atom, the amount a day, extra atoms, where it is found
// (map objects of t: 'source' name a kind; sim/state.js copies these fields into the object).
// Used by sim/leader.js (visits), render/adventure.js, ui/cards.js and the tools.

const OBJECT_TYPES = {
  source: { name: 'Atom source', glyph: 'source', what: 'Gives atoms every day once a Leader has stood on it.' },
  blueprint: { name: 'Blueprint', glyph: 'blueprint', once: true, what: 'A molecule blueprint. Pick it up and assemble the molecule from atoms.' },
  snow: { name: 'Marine Snow', glyph: 'snow', once: true, what: 'The remains of dead creatures sink to the bottom. Their atoms can be gathered again.' },
  fossil: { name: 'Fossil', glyph: 'fossil', what: 'An imprint of an extinct creature. Studying it gives the Leader experience.' },
  spring: { name: 'Gene Spring', glyph: 'spring', what: 'A warm spring that changes genes: +{n} {stat}, once for each Leader.' },
  current: { name: 'Current', glyph: 'current', what: 'A fast current carries a Leader far in one direction.' },
  whirlpool: { name: 'Whirlpool', glyph: 'whirlpool', what: 'Pulls a Leader in and throws it out at its paired whirlpool.' },
  site: { name: 'Settlement site', glyph: 'site', what: 'A good place for a settlement: leave creatures here that can live in this biome.' },
  lair: { name: 'Lair of the Master of the Era', glyph: 'lair', what: 'The strongest creature of the era lives here. Its reward is the ATP blueprint.' }
};

const SOURCE_KINDS = {
  limestone: { name: 'Limestone Rock', atom: 'C', amount: 15, extra: {}, fact: 'Limestone is made of shells: calcium carbonate, CaCO₃.' },
  co2vent: { name: 'Volcanic CO₂ Vent', atom: 'C', amount: 15, extra: {}, fact: 'Volcanoes under the sea breathe out carbon dioxide.' },
  upwelling: { name: 'Upwelling', atom: 'N', amount: 8, extra: { P: 2 }, fact: 'Cold water rises from the deep and brings nitrogen and phosphorus up.' },
  nitroBacteria: { name: 'Nitrogen Bacteria', atom: 'N', amount: 6, extra: {}, fact: 'These bacteria take nitrogen from the water and make it useful for life.' },
  phosphorite: { name: 'Phosphorite Rock', atom: 'P', amount: 3, extra: {}, fact: 'Phosphorites are rocks rich in phosphorus.' }
};

// the stats a Gene Spring can raise, by the field of a Leader
const STAT_NAMES = { att: 'Attack', def: 'Defence', ins: 'Instinct', mp: 'Move' };
