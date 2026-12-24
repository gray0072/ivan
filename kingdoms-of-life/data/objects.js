'use strict';

// Kingdoms of Life — the kinds of map objects (spec/adventure.md › Map objects, spec/code.md › Map objects) and the
// atom sources (spec/life.md › Floor 1). OBJECT_TYPES: the name, what it is and gives (English, shown through tr(),
// {params} filled by the card), the glyph art/objects.js draws, whether a Leader stops on it, and `once` for an object
// that is used up. SOURCE_KINDS: each kind of atom source — its atom, the amount a day, extra atoms, where it is found
// (map objects of t: 'source' name a kind; sim/state.js copies these fields into the object). DWELLING_KINDS: each
// creature dwelling on the map (session 8a), by its creature. Used by sim/leader.js (visits), sim/objects.js (the
// carcass, tide pool and dwelling), render/adventure.js, ui/cards.js and the tools.

const OBJECT_TYPES = {
  source: { name: 'Atom source', glyph: 'source', what: 'Gives atoms every day once a Leader has stood on it.' },
  blueprint: { name: 'Blueprint', glyph: 'blueprint', once: true, what: 'A molecule blueprint. Pick it up and assemble the molecule from atoms.' },
  snow: { name: 'Marine Snow', glyph: 'snow', once: true, what: 'The remains of dead creatures sink to the bottom. Their atoms can be gathered again.' },
  // session 11c, the Marine Snow of the land (chapter 2): on a land tile the remains of a battle become Humus
  humus: { name: 'Humus', glyph: 'humus', once: true, what: 'Dead plants and animals become dark, rich soil. Bacteria, fungi and millipedes do the work.' },
  // session 12c, chapter 3: what a fire week leaves (sim/air.js), gathered like Humus
  charcoal: { name: 'Charcoal', glyph: 'charcoal', once: true, what: 'Fire turned wood into charcoal: almost pure carbon. Charcoal in old rocks tells scientists how much oxygen the air had.' },
  fossil: { name: 'Fossil', glyph: 'fossil', what: 'An imprint of an extinct creature. Studying it gives the Leader experience.' },
  spring: { name: 'Gene Spring', glyph: 'spring', what: 'A warm spring rich in minerals: +{n} {stat}, once for each Leader.' },
  current: { name: 'Current', glyph: 'current', what: 'A fast current carries a Leader far in one direction.' },
  whirlpool: { name: 'Whirlpool', glyph: 'whirlpool', what: 'Pulls a Leader in and throws it out at its paired whirlpool.' },
  site: { name: 'Settlement site', glyph: 'site', what: 'A good place for a settlement: leave creatures here that can live in this biome.' },
  lair: { name: 'Lair of the Master of the Era', glyph: 'lair', what: 'The strongest creature of the era lives here. Its reward is the ATP blueprint.' },
  // session 8a, more of HMM3: a treasure with a choice (the treasure chest), a creature dwelling on the map, a place
  // that trains the Leader (the Arena)
  carcass: { name: 'Sunken Carcass', glyph: 'carcass', once: true, what: 'A big dead animal sank here. Scavengers and bacteria will feed on it for years.' },
  dwelling: { name: 'Jellyfish Polyps', glyph: 'dwelling', what: 'Young jellyfish bud off these polyps on the sea floor every week.' },
  tidepool: { name: 'Tide Pool', glyph: 'tidepool', what: 'At low tide the sea leaves this pool. Prey is trapped in it, and the water gets hot and salty.' },
  // session 13d, chapter 4 (spec/chapter4.md › 8.2): the volcanic fissure of the rift, only a picture until the end
  // (a Leader walks over it); its card warns of the lava (the lava itself is the catastrophe's, session 13e)
  fissure: { name: 'Volcanic fissure', glyph: 'fissure', what: 'Steam rises from a long crack in the ground. Here Pangaea is starting to split: the rift is opening.' },
  // session 10d, the Grail of HMM3: hidden until the fossil map shows it (sim/fossils.js; the map's `bed`)
  bed: { name: 'Fossil bed', glyph: 'bed', what: 'Here mud buried whole animals long ago. Even their soft bodies may be kept in the stone.' },
  // session 11b, HMM3's Redwood Observatory (chapter 2, spec/chapter2.md › 9.3): a Leader on it sees LOOKOUT_SIGHT tiles round
  lookout: { name: 'Lookout tree', glyph: 'lookout', what: 'A tall Archaeopteris, one of the first real trees. From its top your Leader sees {n} tiles around.',
    // session 13d: the tree of the chapter (chapter 2's Archaeopteris above), on its card and in its picture (art/objects.js)
    whatBy: { 3: 'A scale tree (Lepidodendron) 40 m tall. From its top your Leader sees {n} tiles around.',
      4: 'A conifer of the Petrified Forest, about 60 m tall. Trunks like it turned to stone in Arizona. From its top your Leader sees {n} tiles around.',
      // session 14d: chapter 5's monkey puzzle (Araucaria; its picture in art/objects.js)
      5: 'A monkey puzzle tree on a hill, about 50 m tall. Its sharp, hard leaves kept the sauropods from eating it. From its top your Leader sees {n} tiles around.',
      // session 16d: chapter 6's dawn redwood by the ford (session 16h: its own picture, art/objects.js dawnRedwood)
      6: 'A dawn redwood (Metasequoia), about 40 m tall. In the hot Eocene such forests grew even near the North Pole. From its top your Leader sees {n} tiles around.' } },
  // session 13c, HMM3's Oasis (chapter 4, spec/chapter4.md › 9.2; sim/water.js): a spring in the desert that never dries
  waterhole: { name: 'Waterhole', glyph: 'waterhole', what: 'A spring in the desert that never dries. An army that drinks here crosses dry land with no harm for {n} days, once a week. In a dry season animals walk far to a waterhole, and hunters wait there.' },
  // session 14d, chapter 5 (spec/chapter5.md › 9.3): a drift raft, chapter 1's whirlpool pair on land — a Leader whose
  // army stands on one drifts to its pair on the far coast; the drift takes the rest of the day, once per Leader per week
  // (sim/leader.js raftDrift, l.raftWeek). The one land way between the continents after the High Sea
  raft: { name: 'Drift raft', glyph: 'raft', what: 'Trees that a storm threw into the sea float here in a tangle. Animals ride such rafts to far coasts: in 1995 green iguanas drifted 300 km on one to a new island.' },
  // session 14d, chapter 5 (spec/chapter5.md › 8.2): the crater of the asteroid, only a picture (a Leader walks over it).
  // `later`: not on the map at the start (sim/state.js newGame leaves it off); the impact places it (session 14e)
  crater: { name: 'Asteroid crater', glyph: 'crater', later: true, what: 'Here the asteroid hit a shallow sea. It was about 10 km wide and left a crater about 180 km wide. Dust and smoke from it hid the sun.' }
};

// session 8a: a creature dwelling on the map, by its creature (OBJECT_TYPES.dwelling; map objects name `unit`) — its
// name, a short fact for its card, the atlas card that opens when it is taken (sim/atlas.js) and, session 10f,
// `divide: true` for single cells that divide instead of budding off (the card's and the toast's words, ui/cards.js);
// session 13d, `look`: the picture of a home of other creatures than the polyps (art/objects.js): 'litter' (dead leaves
// with small animals), 'heap' (a heap of old dung), 'herd' (a few animals on their ground), 'grove' (young plants on a
// mound of soil), 'shoal' (a cloud of small swimmers); a `divide` one is a cloud of its cells; session 14d, chapter 5's
// homes: 'shells' (a sea floor with old ammonite shells), 'amber' (an old tree with drops of resin), 'mareld' (dark
// water glowing blue), 'nests' (mud nests with eggs), 'blossom' (young trees in flower on their soil)
const DWELLING_KINDS = {
  jellyfish: { name: 'Jellyfish Polyps', card: 'jellyfishLife', fact: 'A jellyfish starts life as a tiny polyp stuck to the bottom. The polyp buds off young jellyfish, one after another, like a stack of plates.' },
  // chapter 2 (session 11a, spec/chapter2.md › 8.2)
  springtail: { name: 'Springtail Litter', look: 'litter', fact: 'Springtails live by the million in the dead leaves on the ground. They eat fungi and rotting plants.' },
  cephalaspis: { name: 'Cephalaspis Shoal', look: 'shoal', fact: 'Jawless fish came to these warm shallows each year to lay their eggs.' },
  // session 10f: a swarm of radiolarians in the plankton of the Cold Sea (they come to the Microworld as kin)
  radiolarian: { name: 'Radiolarian Swarm', card: 'plankton', divide: true, fact: 'Here the plankton is thick with radiolarians. Each one divides in two, and both halves grow new glass skeletons.' },
  // chapter 3 (session 12a, spec/chapter3.md › 8.2 and decision 13): dwellings of the creatures of other kingdoms
  archimylacris: { name: 'Roachoid Litter', look: 'litter', fact: 'Roachoids crawl by the thousand in the dead leaves of the swamp. They eat what falls from the giant trees.' },
  fusulinid: { name: 'Fusulinid Shoal', divide: true, fact: 'The warm floor here is covered with fusulinids. Each one divides in two and grows a new limestone shell.' },
  glossopteris: { name: 'Glossopteris Grove', look: 'grove', fact: 'Young Glossopteris trees grow here from seeds that fell from the old ones.' },
  // chapter 4 (session 13a, spec/chapter4.md › 8.2): dwellings of the creatures of other kingdoms (session 13d draws
  // them; they grow as every dwelling, DWELLING_GROWTH × the creature's growth); the Conodont Shoal holds the last conodonts.
  // Session 13f: each opens a card of chapter 4 when taken (not the polyps' card, sim/atlas.js)
  hyperodapedon: { name: 'Rhynchosaur Herd', look: 'herd', card: 'u:hyperodapedon', fact: 'Rhynchosaurs lived in big herds. Their beaks cut tough seed-fern leaves.' },
  triassoblatta: { name: 'Coprolite Heap', look: 'heap', card: 'beetleDung', fact: 'Old dung of big animals lies here. Roaches and tiny beetles feed on it, and some of them got trapped inside.' },
  bjuvia: { name: 'Cycad Grove', look: 'grove', card: 'skanePlants', fact: 'Young cycads grow here from big seeds that fell from the old ones.' },
  coccolith: { name: 'Coccolith Bloom', divide: true, card: 'chalkAlgae', fact: 'The water here is milky with coccolithophores. Each one divides in two and grows new chalk plates.' },
  conodont: { name: 'Conodont Shoal', look: 'shoal', card: 'u:conodont', fact: 'The last conodonts swim here. They lived for 300 million years and died out at the end of the Triassic.' },
  // chapter 5 (session 14a, spec/chapter5.md › 8.2): dwellings of the creatures of other kingdoms (session 14d draws
  // them as their homes, `look`)
  hoploscaphites: { name: 'Ammonite Shoal', look: 'shells', fact: 'Ammonites with hook-shaped shells gather here to lay their eggs.' },
  kalligramma: { name: 'Amber Tree', look: 'amber', fact: 'Insects come to this old tree for its sweet drops. Some get stuck in its sticky resin and become amber.' },
  dinoflagellate: { name: 'Mareld Bay', look: 'mareld', divide: true, fact: 'At night the water here glows blue when it moves: dinoflagellates. Each one divides in two.' },
  maiasaura: { name: 'Maiasaura Nests', look: 'nests', fact: 'Maiasaura built nests of mud in big colonies and fed their young in them.' },
  archaeanthus: { name: 'Magnolia Grove', look: 'blossom', fact: 'Young trees with some of the first big flowers grow here. Beetles crawl inside the flowers.' },
  // chapter 6 (session 16a, spec/chapter6.md › 8.2): dwellings of the creatures of other kingdoms and kin, with the looks
  // of the homes drawn so far (session 16h: each its own picture)
  reindeer: { name: 'Reindeer Herd', look: 'snowHerd', fact: 'Reindeer walk in big herds over the steppe and dig for lichen under the snow.' },
  gastornis: { name: 'Gastornis Nests', look: 'bigEggs', fact: 'Gastornis laid big eggs in nests on the forest floor. Pieces of its eggshell are found in France.' },
  amberAnt: { name: 'Amber Ant Nest', look: 'antTree', fact: 'Ants climb this old tree for its sweet drops. Some get stuck in the resin and become amber.' },
  reindeerLichen: { name: 'Lichen Heath', look: 'heath', fact: 'Grey reindeer lichen covers the ground here. It grows only a few millimetres a year.' },
  earlyGrass: { name: 'Grass Tussocks', look: 'tussocks', fact: 'Young grass grows here between the old tussocks. Grazing does not kill it: it grows from the bottom.' },
  puijila: { name: 'Seal Rocks', look: 'sealRocks', fact: 'Walking seals rest on these rocks by the cold sea and have their young here.' }
};

const SOURCE_KINDS = {
  limestone: { name: 'Limestone Rock', atom: 'C', amount: 15, extra: {}, fact: 'Limestone is made of shells: calcium carbonate, CaCO₃.' },
  co2vent: { name: 'Volcanic CO₂ Vent', atom: 'C', amount: 15, extra: {}, fact: 'Volcanoes under the sea breathe out carbon dioxide.' },
  upwelling: { name: 'Upwelling', atom: 'N', amount: 8, extra: { P: 2 }, fact: 'Cold water rises from the deep and brings nitrogen and phosphorus up.' },
  nitroBacteria: { name: 'Nitrogen Bacteria', atom: 'N', amount: 6, extra: {}, fact: 'These bacteria take nitrogen from the water and make it useful for life.' },
  phosphorite: { name: 'Phosphorite Rock', atom: 'P', amount: 3, extra: {}, fact: 'Phosphorites are rocks rich in phosphorus.' },
  // chapter 2 (session 11a, spec/chapter2.md › 7.1); its Great Reef and Shelf Sea use `limestone` and `upwelling`
  // (session 11g: N 2 → 4: the land chemistry ran short of nitrogen, the bot's Protein Factory waited on it)
  riverSilt: { name: 'River Silt', atom: 'P', amount: 3, extra: { N: 4 }, fact: 'A river carries ground rock to the sea: food for algae.' },
  plantLitter: { name: 'Plant Litter', atom: 'C', amount: 15, extra: {}, fact: 'Dead leaves and stems: carbon that the plant took from the air.' },
  soilBacteria: { name: 'Soil Bacteria', atom: 'N', amount: 6, extra: {}, fact: 'These bacteria take nitrogen from the air.' },
  swampMud: { name: 'Swamp Mud', atom: 'N', amount: 5, extra: { P: 1 }, fact: 'The mud of a swamp is rich but has little oxygen.' },
  weatheredRock: { name: 'Weathered Rock', atom: 'P', amount: 4, extra: {}, fact: 'Rain and roots break rock, and its phosphorus becomes free.' },
  // chapter 3 (session 12a, spec/chapter3.md › 7.1); its Shelf, Deep Ocean, Upland and Swamp use `upwelling`,
  // `phosphorite`, `weatheredRock` and `swampMud`. The Coal Seam and Charcoal come in session 12c.
  peat: { name: 'Peat', atom: 'C', amount: 15, extra: {}, fact: 'Dead plants in swamp water rot slowly and pile up as peat.' },
  crinoidLimestone: { name: 'Sea-lily Limestone', atom: 'C', amount: 15, extra: {}, fact: 'The stems of sea lilies make whole layers of limestone.' },
  coldUpwelling: { name: 'Cold Upwelling', atom: 'N', amount: 6, extra: { P: 1 }, fact: 'Cold water brings food up from the deep.' },
  glossLitter: { name: 'Glossopteris Litter', atom: 'C', amount: 15, extra: {}, fact: 'Fallen tongue-shaped leaves of Glossopteris trees.' },
  // chapter 4 (session 13a, spec/chapter4.md › 7.1); its Desert, Tethys, Boreal Sea and Deep use `weatheredRock`,
  // `upwelling`, `coldUpwelling` and `phosphorite`
  horsetailReeds: { name: 'Horsetail Reeds', atom: 'C', amount: 15, extra: {}, fact: 'Giant horsetails grew on the lake shores. Their stems are stiff with silica, like sand.' },
  lakeMud: { name: 'Lake Mud', atom: 'N', amount: 6, extra: { P: 1 }, fact: 'Dead plants and animals sink to the bottom of a lake and make rich, dark mud.' },
  coniferLitter: { name: 'Conifer Litter', atom: 'C', amount: 15, extra: {}, fact: 'Fallen needles and cones of tall conifers.' },
  dicroLitter: { name: 'Dicroidium Litter', atom: 'C', amount: 15, extra: {}, fact: 'The forked leaves of the seed fern Dicroidium, fallen in the autumn.' },
  reefLimestone: { name: 'Reef Limestone', atom: 'C', amount: 15, extra: {}, fact: 'The Triassic reefs of the Tethys are now the mountains of the Dolomites in Italy.' },
  // chapter 5 (session 14a, spec/chapter5.md › 7.1): two nitrogen sources in the near ring (the 13g lesson); its Conifer
  // Forest, Polar Sea, Deep Ocean and Gondwana Plain use `coniferLitter`, `upwelling`, `phosphorite` and `weatheredRock`
  deltaMud: { name: 'Delta Mud', atom: 'N', amount: 8, extra: { P: 2 }, fact: 'Rivers carry the nitrogen of the land down to the delta and drop it as mud.' },
  cypressLitter: { name: 'Swamp Cypress Litter', atom: 'C', amount: 15, extra: {}, fact: 'Fallen needles of swamp cypresses. These trees grew at Hell Creek, where Tyrannosaurus lived.' },
  dungField: { name: 'Dung Field', atom: 'N', amount: 6, extra: { P: 1 }, fact: 'A herd of giant plant eaters left tonnes of dung here. Dung beetles buried it in the soil.' },
  chalkOoze: { name: 'Chalk Ooze', atom: 'C', amount: 15, extra: {}, fact: 'The chalk plates of tiny algae pile up on the sea floor. One day they will be white chalk cliffs.' },
  rudistReef: { name: 'Rudist Reef', atom: 'C', amount: 15, extra: {}, fact: 'In the Cretaceous, reefs were built by clams shaped like cups, not by corals.' },
  // chapter 6 (session 16a, spec/chapter6.md › 7.1): two nitrogen sources by the capital again (the Lake Mud near, the
  // Herd Dung in the middle ring: the 13g lesson); its Savanna and Deep Ocean use `weatheredRock` and `phosphorite`
  lakeMud6: { name: 'Lake Mud', atom: 'N', amount: 8, extra: { P: 2 }, fact: 'In a still crater lake like Messel, dead plants and animals sink into the mud and keep there.' },
  leafLitter: { name: 'Leaf Litter', atom: 'C', amount: 15, extra: {}, fact: 'Fallen leaves of the warm broadleaf forest: carbon that the trees took from the air.' },
  kelpForest: { name: 'Kelp Forest', atom: 'C', amount: 12, extra: {}, fact: 'Brown seaweeds as tall as trees grow in cold, clear coastal water.' },
  herdDung: { name: 'Herd Dung', atom: 'N', amount: 6, extra: { P: 1 }, fact: 'Big herds of grazers leave their dung here. Dung beetles roll it into the soil.' },
  amberResin: { name: 'Amber Resin', atom: 'C', amount: 10, extra: {}, fact: 'Sticky resin runs from the trees of the forest. Buried for millions of years, it becomes amber.' },
  whalePump: { name: 'Whale Pump', atom: 'N', amount: 6, extra: { P: 2 }, fact: 'Whales dive deep to eat and leave their dung at the surface: it feeds the plankton.' }
};

// the stats a Gene Spring can raise, by the field of a Leader
const STAT_NAMES = { att: 'Attack', def: 'Defence', ins: 'Instinct', mp: 'Move' };
