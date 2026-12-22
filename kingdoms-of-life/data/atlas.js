'use strict';

// Kingdoms of Life — the Atlas of Life (spec/learning.md › Atlas of Life): the cards a player opens by meeting things in
// the game. A card is { section, title, fact, more, game, home, era, src }:
//   - `fact`: at most 25 words, read in the Basic science mode; `more`: a paragraph added in the Advanced mode;
//   - `game`: what it does in the game (may carry {params}, filled from constants.js by ui/atlas.js — never a typed
//     number); `home`: an experiment to do at home with an adult (spec: chalk and vinegar, the red cabbage indicator,
//     a breath through a straw);
//   - `era`: [from, to] millions of years ago, for the time line; `src`: an English comment-like note of where the
//     fact comes from, so it can be checked (not shown);
//   - `see` (session 10f): the ids of related cards, shown as buttons under the card when they are open.
// The hand-written cards (concepts, the catastrophe, the fossils of the map) are below; the cards of the creatures,
// molecules, atoms and biomes are made from their data tables (their `fact` / `does` / `gives` texts) by atlasBuild(),
// with ids 'u:<unit>', 'm:<molecule>', 'a:<atom>', 'b:<biome>'. A card opens at the first meeting (sim/atlas.js) and
// stays open in the progress (kingdomsOfLife.progress.v1). Every text is English, shown through tr(); data-check
// checks each has a Russian entry. Loaded after data/chapters.js. Used by sim/atlas.js, ui/atlas.js and the tools.

const ATLAS_SECTIONS = [
  { id: 'concepts', name: 'Laws of life' },
  { id: 'creatures', name: 'Creatures' },
  { id: 'fossils', name: 'Fossils' },
  { id: 'molecules', name: 'Molecules' },
  { id: 'atoms', name: 'Atoms' },
  { id: 'biomes', name: 'Biomes' },
  { id: 'catastrophes', name: 'Catastrophes' }
];

const ATLAS_CARDS = {
  // ───────────── concepts: open the moment they first work in the game ─────────────
  photosynthesis: { section: 'concepts', title: 'Photosynthesis',
    fact: 'Algae use light to make sugar from water and carbon dioxide. Oxygen comes out as waste.',
    more: '6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂. Almost all the oxygen in the air was made this way.',
    game: 'The Algae Garden makes Sugar from carbon and adds oxygen to the planet.',
    src: 'Skolverket Lgr22 kemi/biologi 4–6: fotosyntes och cellandning' },
  respiration: { section: 'concepts', title: 'Cellular respiration',
    fact: 'Cells burn sugar with oxygen to get energy. Carbon dioxide and water come out, and you breathe them out.',
    more: 'C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + energy. It is photosynthesis run backwards.',
    game: 'Instincts in battle cost Sugar: the Leader\'s cells burn it for energy.',
    home: 'With an adult: make red cabbage water and blow into it through a straw. The carbon dioxide of your breath makes it acidic, and it turns redder.',
    src: 'Lgr22 biologi 4–6: fotosyntes och cellandning; CO2 + H2O forms carbonic acid (red cabbage anthocyanin indicator)' },
  acidsBases: { section: 'concepts', title: 'Acids and bases',
    fact: 'Lemon juice and vinegar are acids, soap is a base. Acid dissolves limestone shells, and a base neutralises an acid.',
    more: 'The pH scale shows how acidic water is: below 7 acidic, 7 neutral, above 7 basic. Sea water is slightly basic, about pH 8.',
    game: 'In battle an acidic creature hits a limestone shell × {ph}, and acid on an alkaline body does only × {neutral}.',
    home: 'With an adult: drop a piece of chalk into vinegar. It fizzes: the acid dissolves the limestone, and carbon dioxide bubbles out.',
    see: ['shellRocks'],
    src: 'Lgr22 kemi 4–6: surt eller basiskt; chalk is CaCO3, acetic acid releases CO2; ocean surface pH ~8.1' },
  foodChains: { section: 'concepts', title: 'Food chains',
    fact: 'Algae are eaten by small animals, and small animals by bigger ones. Each link of a food chain eats the one below it.',
    more: 'Energy goes up the chain, but most of it is used up at each step. That is why there are few top predators.',
    game: 'From week {week} a predator hits the link just below it × {food}.',
    src: 'Lgr22 biologi 4–6: näringskedjor; ~10 % energy transfer between trophic levels' },
  mutations: { section: 'concepts', title: 'Mutations and selection',
    fact: 'A mutation is a random change in a gene. Most do nothing, a few help. The environment decides who survives: that is natural selection.',
    more: 'Nobody chooses the mutations. Over many generations the helpful ones spread, because those who carry them live longer and have more young.',
    game: 'The mutation of the week makes one variant cheaper. The catastrophe keeps only the creatures that can live in the new conditions.',
    src: 'Lgr22 biologi 7–9: evolutionens mekanismer, arv och miljö' },
  adaptation: { section: 'concepts', title: 'Adaptation',
    fact: 'An adaptation is a feature that helps a living thing survive where it lives: in the cold, in the dark depths or with little oxygen.',
    more: 'An adaptation does not appear because an animal needs it. It appears by chance in a gene and stays when it helps.',
    game: 'A creature can live in a biome only if it tolerates all its conditions. A Nest\'s Evolution gives a variant one more.',
    src: 'Lgr22 biologi 4–6: organismers anpassningar till miljön' },
  cycle: { section: 'concepts', title: 'The cycle of matter',
    fact: 'When living things die, their atoms are not lost. They sink as marine snow and become food for new life.',
    more: 'Atoms are never destroyed in nature: they only move from one molecule to another, again and again.',
    game: 'After a battle, Marine Snow gives back some of the carbon and nitrogen of the creatures that died.',
    src: 'Lgr22 kemi 7–9: materiens kretslopp och oförstörbarhet; marine snow (organic detritus) in ocean carbon cycle' },

  // ───────────── the Microworld's concepts (session 6b) ─────────────
  cells: { section: 'concepts', title: 'Cells',
    fact: 'Every living thing is made of cells. A bacterium or an amoeba is just one cell. Your body has about 30 trillion.',
    more: 'A cell has a thin skin, the cell membrane, and DNA with its genes inside. The cells of algae also have chloroplasts, where photosynthesis happens.',
    game: 'The Microworld is single cells and their colonies. They need no planet oxygen to hatch.',
    src: 'Lgr22 biologi 7–9: celler; Sender, Fuchs & Milo 2016 (PLoS Biol 14): ~30 trillion human cells' },
  microbes: { section: 'concepts', title: 'Microorganisms',
    fact: 'Microorganisms are too small to see: bacteria, one-celled algae, amoebas, yeast. Many grow by dividing in two, again and again.',
    more: 'In good conditions a bacterium can divide every 20 minutes. So in one day a single cell can become millions.',
    game: 'Division: at the start of a round, Microworld stacks of levels 1–2 bring back {regrow} % of those they lost.',
    home: 'With an adult: put dry yeast, sugar and warm water in a bottle and pull a balloon over its neck. The yeast cells eat the sugar and give off carbon dioxide: the balloon grows.',
    src: 'Lgr22 biologi 4–6: mikroorganismer; E. coli doubling ~20 min in rich medium; yeast fermentation C6H12O6 → 2 C2H5OH + 2 CO2' },
  virus: { section: 'concepts', title: 'What a virus is',
    fact: 'A virus is far smaller than a cell and not alive on its own. It gets into a cell and makes the cell build new viruses.',
    more: 'A virus is genes in a coat of protein. Bacteriophages attack only bacteria: they inject their DNA, and the bacterium bursts with new viruses.',
    game: 'A bacteriophage hits Microworld creatures × {virus}.',
    src: 'Lgr22 biologi 7–9: virus och bakterier; bacteriophage lytic cycle' },
  decomposers: { section: 'concepts', title: 'Decomposers',
    fact: 'Decomposers are bacteria and fungi that break down dead plants and animals. Their atoms go back into the water and soil.',
    more: 'Without decomposers dead bodies would pile up, and the carbon and nitrogen in them would never feed new life.',
    game: 'When bacteria of your army live through a won battle, the Marine Snow gives × {decomp} atoms.',
    src: 'Lgr22 biologi 4–6: nedbrytare, kretslopp; decomposers mineralise organic C and N' },
  chemosynthesis: { section: 'concepts', title: 'Chemosynthesis',
    fact: 'Some bacteria make sugar without light. At the black smokers they take energy from hydrogen sulfide in the hot water.',
    more: 'Whole communities of tube worms and clams live on these bacteria at the dark bottom of the ocean, far from the sun.',
    game: 'Vent Bacteria in a settlement at the Black Smokers make Sugar from carbon without light. Sulfur bacteria live the same way.',
    src: 'Hydrothermal vent chemoautotrophs (Corliss et al. 1979, Science 203); sulfide oxidation by Beggiatoa / Thiomicrospira' },

  // ───────────── session 10f: the marine single cells with mineral shells ─────────────
  shellRocks: { section: 'concepts', title: 'Rocks made of tiny shells',
    fact: 'Chalk and much limestone are made of shells too small to see. Glassy skeletons of radiolarians turn into a hard stone, chert.',
    more: 'Foraminifera and other tiny plankton build shells of calcium carbonate, CaCO₃. When they die, the shells sink and pile up on the sea floor, and over millions of years the layers turn to stone. Radiolarians build their skeletons of silica, SiO₂, like glass. Deep down, where the cold water dissolves chalk, only the glass skeletons stay.',
    game: 'A foraminifer has a limestone body: acid hits it × {ph}. The Limestone Rock on the map gives carbon from the same CaCO₃.',
    home: 'With an adult: drop a piece of chalk into vinegar. The bubbles are carbon dioxide: CaCO₃ + acid gives CO₂. Look at chalk with a magnifying glass: you cannot see the shells, they are too small.',
    see: ['u:foraminifer', 'u:radiolarian', 'acidsBases'],
    src: 'Chalk (Upper Cretaceous) of coccoliths and foraminifera; radiolarian chert/radiolarite; carbonate compensation depth (Lgr22 kemi 4–6: kalksten, surt och basiskt)' },
  plankton: { section: 'concepts', title: 'Plankton',
    fact: 'Plankton are the living things that drift with the water: tiny algae, single cells, little animals and young jellyfish.',
    more: 'The algae of the plankton make about half the oxygen of the planet. Single cells like radiolarians eat them and are eaten in turn: the plankton is the bottom of the food chain of the whole sea.',
    game: 'A Radiolarian Swarm on the map is a dwelling: once yours, its radiolarians divide and new ones come every week. For the Microworld they are kin.',
    see: ['u:radiolarian', 'foodChains'],
    src: 'Marine phytoplankton ~50 % of global primary production (Field et al. 1998, Science 281); Radiolaria in zooplankton' },

  // ───────────── the map objects of session 8a ─────────────
  foodFall: { section: 'concepts', title: 'Food falls',
    fact: 'When a big sea animal dies, its body sinks to the bottom. Crabs, worms and bacteria feed on it for months or years.',
    more: 'Scientists call it a food fall. On the dark sea floor food is rare, so a whole small world grows round one body. Its carbon, nitrogen and phosphorus go back into living things.',
    game: 'A Sunken Carcass gives its atoms to the colony, or experience to the Leader who studies it.',
    src: 'Smith & Baco 2003, Oceanogr. Mar. Biol. 41 (whale falls); food falls as nutrient pulses to the deep sea floor' },
  jellyfishLife: { section: 'concepts', title: 'The life of a jellyfish',
    fact: 'A jellyfish starts as a tiny polyp stuck to the bottom. The polyp buds off little jellyfish, one after another, that swim away and grow.',
    more: 'This is a life cycle with two forms: a polyp that stays in one place and a medusa that swims. One polyp can make many young jellyfish, and it can live through a cold winter.',
    game: 'Jellyfish Polyps on the map are a dwelling: once yours, new jellyfish bud off there every week. Jellyfish tolerate the cold.',
    src: 'Scyphozoan life cycle: polyp (scyphistoma) → strobilation → ephyrae → medusa (Lucas et al. 2012, Adv. Mar. Biol. 63)' },
  tides: { section: 'concepts', title: 'Tides',
    fact: 'Twice a day the sea rises and falls: the Moon\'s gravity pulls the water. At low tide pools of water stay among the rocks.',
    more: 'Animals in a tide pool must stand hot sun, salty water and little oxygen until the sea comes back. Hunters catch the prey trapped in them.',
    game: 'A Tide Pool trains each Leader once: +{tide} Attack or +{tide} Defence, the player chooses.',
    src: 'Lunar tides: two high and two low tides a day (semi-diurnal); rocky intertidal pools (Lgr22 fysik 4–6: månen och tidvattnet)' },

  // ───────────── the catastrophe of chapter 1 ─────────────
  glaciation: { section: 'catastrophes', title: 'The Ordovician glaciation', era: [445, 443],
    fact: 'About 445 million years ago the Earth cooled, ice grew at the South Pole and the sea fell. About 85 % of sea species died out.',
    more: 'It was the second largest mass extinction in Earth\'s history. Ice on land took water from the oceans, so the warm shallow seas dried out. Cold water mixed better and held more oxygen.',
    game: 'The Warm Shallows and the Ancient Reef vanish, and the Muddy Floor becomes cold. Only creatures that can live in the new conditions survive.',
    src: 'Sheehan 2001 (Annu. Rev. Earth Planet. Sci. 29); Harper, Hammarlund & Rasmussen 2014 (Gondwana Research 25): ~85 % of marine species lost' },

  // ───────────── the catastrophe of chapter 2 (session 11e): its pulses and the result open them ─────────────
  // (`chapter`: a hand-written card of one chapter only, sim/atlas.js atlasOfChapter)
  algaeBloom: { section: 'catastrophes', title: 'Algae bloom and dead water', era: [372, 372], chapter: 2,
    fact: 'Too much food in the water makes algae bloom. When they die, bacteria eat them and use up the oxygen.',
    more: 'Many scientists think the food came from the land: roots broke rock into soil, and rivers carried its phosphorus to the sea. Black mud without oxygen covered the sea floor, and the great reefs died. This pulse is called the Kellwasser event.',
    game: 'In the first pulse the Great Reef dies and the Shelf Sea gets little oxygen. The Algae Gardens make half.',
    home: 'With an adult: put pond water and a pinch of plant food in a jar on the window. In a week it turns green: an algae bloom in a jar.',
    src: 'Algeo & Scheckler 1998 (Phil. Trans. R. Soc. B 353): land plants, weathering and marine anoxia; Kellwasser events ~372 Ma' },
  devonianExtinction: { section: 'catastrophes', title: 'The Late Devonian extinction', era: [372, 359], chapter: 2,
    fact: 'Not one disaster but several over millions of years. About three quarters of all species were lost, most of them in warm shallow seas.',
    more: 'The seas lost their oxygen in pulses, and at the end ice grew near the South Pole. All armoured fish died out. Life in fresh water, in the deep sea and on land came through better. The same thing happens in parts of the Baltic Sea today, on a small scale: too much fertiliser in the rivers.',
    game: 'In the Dead Water the Shelf Sea dies, the Tidal Coast keeps only air-breathers and the First Forest gets cold.',
    src: 'McGhee 1996 (The Late Devonian Mass Extinction); Hangenberg event ~359 Ma (Kaiser et al. 2016); Baltic Sea hypoxia (HELCOM)' },

  // ───────────── the fossils of the map (objects `fossil`, their `card`) ─────────────
  fossilTrilobite: { section: 'fossils', title: 'A trilobite fossil', era: [521, 252],
    fact: 'Trilobite fossils are found all over the world, also in Sweden: on Öland and in Västergötland.',
    more: 'A trilobite moulted its shell many times as it grew, so one animal could leave many fossils.',
    src: 'Swedish Cambrian–Ordovician alum shale and Öland limestone trilobites (Naturhistoriska riksmuseet)' },
  fossilGraptolite: { section: 'fossils', title: 'A graptolite fossil', era: [510, 320],
    fact: 'Graptolites were tiny animals living together in drifting colonies. Their fossils look like pencil marks on stone.',
    more: 'The name means "writing on stone". Each kind lived only a short time, so graptolites tell geologists how old a rock is.',
    src: 'Graptolithina, index fossils of the Ordovician–Silurian (Zalasiewicz et al.)' },
  fossilHallucigenia: { section: 'fossils', title: 'A Hallucigenia fossil', era: [508, 505],
    fact: 'Hallucigenia was first drawn upside down: scientists took its spines for legs.',
    more: 'Later fossils showed the real legs, and much later its head was found at the other end.',
    src: 'Conway Morris 1977; Ramsköld & Hou 1991; Smith & Caron 2015 (Nature 523)' },
  fossilAnomalocaris: { section: 'fossils', title: 'An Anomalocaris fossil', era: [520, 499],
    fact: 'Parts of Anomalocaris were first thought to be three animals: a shrimp, a jellyfish and a sea cucumber.',
    more: 'In 1985 scientists found a whole one and saw that the claws, the round mouth and the body belonged together.',
    src: 'Whittington & Briggs 1985 (Phil. Trans. R. Soc. B 309)' },
  fossilOrthoceras: { section: 'fossils', title: 'An Orthoceras fossil', era: [470, 458],
    fact: 'Orthoceras had a long, straight shell. Its fossils fill the red limestone of Öland, laid as floors and window sills all over Sweden.',
    more: 'It was a relative of today\'s squid and nautilus. Gas in the rooms of its shell let it float up and down, like a submarine.',
    src: 'Orthoceras regulare, Darriwilian (Middle Ordovician) orthoceratite limestone of Öland and Jämtland (SGU)' },
  // session 10d: the fossil map (opens with its first piece) and the fossil bed (opens when the Leader digs it up)
  fossilHunt: { section: 'fossils', title: 'How fossils are found',
    fact: 'Fossils lie only in rocks as old as the animals. Geologists map the rocks by their age, so the map tells where to search.',
    more: 'Most fossils are in sedimentary rocks: layers of mud and sand that turned to stone. The deeper layer is usually the older one.',
    game: 'Each fossil you study uncovers a piece of the fossil map. With {fos} fossils it shows where the fossil bed lies.',
    src: 'Geological maps and the law of superposition (Steno 1669); index fossils' },
  fossilBed: { section: 'fossils', title: 'A fossil bed', era: [508, 505],
    fact: 'In a fossil bed, mud buried animals so fast that even soft bodies were kept: eyes, guts and legs. The Burgess Shale in Canada is one.',
    more: 'Charles Walcott found the Burgess Shale high in the mountains of Canada in 1909 and collected about 65 000 fossils. Scientists call such a place a Lagerstätte. Sweden has one too: the Orsten, where tiny Cambrian animals were kept in limestone in 3D.',
    game: 'Digging at the fossil bed gives the chapter its third star.',
    home: 'With an adult: press a shell or a leaf into modelling clay, take it out and fill the print with plaster. You made a fossil!',
    src: 'Walcott 1909–1917 (Smithsonian, ~65 000 specimens); Burgess Shale ~508 Ma (Caron & Jackson 2008); Orsten, Upper Cambrian, Västergötland (Müller & Walossek 1985)' },
  // session 11e: the fossil bed of chapter 2 (data/maps/ch2.js `bed`)
  rhynie: { section: 'fossils', title: 'The Rhynie hot spring', era: [407, 407], chapter: 2,
    fact: 'A hot spring in Scotland turned a whole tiny world to stone, cell by cell, 407 million years ago.',
    more: 'Hot water full of silica flooded a marsh of the first land plants and set into stone. In it lie plants with fungi in their roots, mites, springtails and trigonotarbids, so well kept that single cells can be seen in a microscope.',
    game: 'Digging at the fossil bed gives the chapter its third star.',
    src: 'Rhynie chert, Early Devonian ~407 Ma (Trewin & Rice 2004; Edwards et al. 2018, Phil. Trans. R. Soc. B 373)' }
};

// the atoms with a card (S comes in chapter 3)
const ATLAS_ATOMS = ['C', 'H', 'O', 'N', 'P'];

// the whole atlas: the hand-written cards and those made from the data tables
function atlasBuild() {
  const out = {};
  for (const id in ATLAS_CARDS) out[id] = ATLAS_CARDS[id];
  for (const id in UNITS) {
    const u = UNITS[id];
    out['u:' + id] = { section: 'creatures', title: u.name, fact: u.fact, era: u.era, unit: id, group: u.kingdom, chapter: u.chapter || u.later || 1 };
    for (const k of ['more', 'home', 'see']) if (u[k]) out['u:' + id][k] = u[k];
  }
  for (const id in MOLECULES) { const m = MOLECULES[id]; out['m:' + id] = { section: 'molecules', title: m.name, fact: m.does, mol: id }; }
  for (const a of ATLAS_ATOMS) out['a:' + a] = { section: 'atoms', title: ATOMS[a].name, fact: ATOMS[a].fact, atom: a };
  for (const id in BIOMES) if (!BIOMES[id].impassable) out['b:' + id] = { section: 'biomes', title: BIOMES[id].name, fact: BIOMES[id].gives, biome: id, chapter: BIOMES[id].chapter || 1 };
  return out;
}
const ATLAS = atlasBuild();
