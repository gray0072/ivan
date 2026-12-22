'use strict';

// Kingdoms of Life — the mentor's quest of the week and the question of the week (session 9d, spec/learning.md ›
// Quest and question of the week; HMM3's Seer's Hut). QUEST_KINDS: the kinds of a quest, in the order the mentor tries
// them (sim/quests.js rotates the order by the week and takes the first one the player can do this week); each has its
// text (a template: {name} a place, {n} a number), its reward (small: a Leader's experience, Sugar or DNA — DNA only once
// DNA matters, else `alt`) and its icon. QUIZ: the questions built from the Atlas cards (data/atlas.js), each
// { card, q, right, wrong: [two] } — the right answer from the card's fact in plain words, two wrong ones a child who
// read the card can tell apart; a question is asked only when its card is open. Every text is English, shown through
// tr(), with its Russian in data/lang-ru.js and its Swedish in data/lang-sv.js.
// Used by sim/quests.js, ui/quests.js and the tools (quests-check).

const QUEST_KINDS = {
  capture: { text: 'Capture the {name}', icon: '🔗', reward: { exp: 60 } },
  snow: { text: 'Gather {n} Marine Snow', icon: '♻', reward: { sugar: 6 } },
  guard: { text: 'Beat the guard of the {name}', icon: '⚔', reward: { exp: 80 } },
  hire: { text: 'Hire {n} creatures in the Nests', icon: '🌊', reward: { sugar: 6 } },
  assemble: { text: 'Assemble a molecule from a blueprint', icon: '🧪', reward: { dna: 2 }, alt: { sugar: 8 } },
  evolve: { text: 'Open a variant in a Nest\'s Evolution', icon: '🧬', reward: { dna: 2 }, alt: { sugar: 8 } },
  settle: { text: 'Start a settlement', icon: '🌍', reward: { sugar: 8 } },
  build: { text: 'Build or upgrade a building in the capital', icon: '★', reward: { sugar: 5 } },
  // session 11f, chapter 2 (spec/chapter2.md › 12.3): offered only in a chapter with both realms (sim/quests.js QUEST_ORDER_CH2)
  ford: { text: 'Cross the river at a ford', icon: '🌊', reward: { exp: 60 }, ch2: true },
  landColony: { text: 'Found a colony on land', icon: '🌱', reward: { sugar: 8 }, ch2: true },
  airHome: { text: 'Put {n} air-breathers into the capital\'s garrison', icon: '🐾', reward: { sugar: 6 }, ch2: true },
  humus: { text: 'Gather {n} Humus', icon: '♻', reward: { sugar: 6 }, ch2: true }
};

// the reward of a right answer: DNA once it matters, else Sugar
const QUIZ_REWARD = { dna: 1 };
const QUIZ_ALT = { sugar: 4 };

const QUIZ = {
  photo1: { card: 'photosynthesis', q: 'What do algae need to make sugar?',
    right: 'Light, water and carbon dioxide', wrong: ['Salt and sand', 'Oxygen and darkness'] },
  photo2: { card: 'photosynthesis', q: 'What comes out of photosynthesis as waste?',
    right: 'Oxygen', wrong: ['Salt', 'Nitrogen'] },
  resp1: { card: 'respiration', q: 'What do cells burn to get energy?',
    right: 'Sugar, with oxygen', wrong: ['Stones, with water', 'Light, with salt'] },
  acid1: { card: 'acidsBases', q: 'Which of these is an acid?',
    right: 'Vinegar', wrong: ['Soap', 'Water'] },
  food1: { card: 'foodChains', q: 'In a food chain, who eats the algae?',
    right: 'Small animals', wrong: ['The sun', 'Stones'] },
  mut1: { card: 'mutations', q: 'What is a mutation?',
    right: 'A random change in a gene', wrong: ['A new name for an animal', 'A kind of food'] },
  adapt1: { card: 'adaptation', q: 'What is an adaptation?',
    right: 'A feature that helps a living thing survive where it lives', wrong: ['A trip to another sea', 'A sickness of the shell'] },
  cycle1: { card: 'cycle', q: 'What happens to the atoms of living things when they die?',
    right: 'They become food for new life', wrong: ['They vanish for ever', 'They turn into gold'] },
  cells1: { card: 'cells', q: 'What is every living thing made of?',
    right: 'Cells', wrong: ['Sand', 'Plastic'] },
  microbes1: { card: 'microbes', q: 'How do many microorganisms grow in number?',
    right: 'They divide in two, again and again', wrong: ['They lay big eggs', 'They grow out of stones'] },
  virus1: { card: 'virus', q: 'How does a virus make new viruses?',
    right: 'It makes a cell build them', wrong: ['It eats sand', 'It lays eggs'] },
  decomp1: { card: 'decomposers', q: 'What do decomposers do?',
    right: 'They break down dead plants and animals', wrong: ['They make light', 'They build shells for crabs'] },
  chemo1: { card: 'chemosynthesis', q: 'Where do bacteria make sugar without light?',
    right: 'At the black smokers, from hydrogen sulfide', wrong: ['In the sunny shallows', 'On the beach in the sand'] },
  tides1: { card: 'tides', q: 'What pulls the sea water and makes the tides?',
    right: 'The Moon\'s gravity', wrong: ['The wind of the fish', 'The salt in the water'] },
  glac1: { card: 'glaciation', q: 'What happened in the Ordovician glaciation?',
    right: 'The Earth cooled and most sea species died out', wrong: ['The sea boiled', 'The first dinosaurs came'] },
  trilo1: { card: 'u:trilobite', q: 'How could a trilobite protect itself?',
    right: 'It rolled up like a woodlouse', wrong: ['It flew away', 'It hid in a tree'] },
  strom1: { card: 'u:stromatolite', q: 'Who built the stromatolites?',
    right: 'Mats of bacteria', wrong: ['Fish', 'People'] },
  jelly1: { card: 'u:jellyfish', q: 'How does a jellyfish sting?',
    right: 'Its cells shoot tiny harpoons', wrong: ['It bites with teeth', 'It throws stones'] },
  glucose1: { card: 'm:glucose', q: 'What is glucose?',
    right: 'The sugar of life that cells burn for energy', wrong: ['A kind of rock', 'A gas in the air'] },
  dna1: { card: 'm:nucleotide', q: 'What is DNA?',
    right: 'The recipe of the body', wrong: ['A kind of salt', 'The food of jellyfish'] },
  carbon1: { card: 'a:C', q: 'Which atom is the skeleton of all molecules of life?',
    right: 'Carbon', wrong: ['Gold', 'Iron'] },
  nitro1: { card: 'a:N', q: 'Who can take nitrogen from the air for life?',
    right: 'Bacteria and lightning', wrong: ['Fish', 'Stones'] },
  graptolite1: { card: 'fossilGraptolite', q: 'What do graptolite fossils look like?',
    right: 'Pencil marks on stone', wrong: ['Big footprints', 'Golden coins'] },
  // ── session 11f: chapter 2 "Onto Land" (its cards open only in chapter 2: lungs and legs, plants on land, water,
  // O₂ and CO₂, the Devonian, fungi and lichens) ──
  worlds1: { card: 'twoWorlds', q: 'Where is there more oxygen to breathe?',
    right: 'In the air', wrong: ['In the water', 'Deep under the sea floor'] },
  land1: { card: 'whyLandHard', q: 'What is hard for life on land?',
    right: 'The body dries out', wrong: ['There is too much water to breathe', 'The body floats away'] },
  lungs1: { card: 'lungsFirst', q: 'Why did some fish come up to gulp air?',
    right: 'Warm, still water had little oxygen', wrong: ['They wanted to fly', 'The air was full of food'] },
  fins1: { card: 'finsToes', q: 'Which animal has the same arm bones as you in its fin?',
    right: 'A lobe-finned fish', wrong: ['A jellyfish', 'A sea lily'] },
  holes1: { card: 'breathingHoles', q: 'How does a millipede breathe?',
    right: 'Through tiny holes in its sides', wrong: ['With gills, like a fish', 'It does not need air'] },
  plants1: { card: 'firstPlants', q: 'What did the first land plants look like?',
    right: 'Small green stems with no leaves', wrong: ['Tall trees with flowers', 'Grass with seeds'] },
  forest1: { card: 'firstForest', q: 'What did Archaeopteris have that no plant had before?',
    right: 'Real wood and deep roots', wrong: ['Flowers and fruit', 'Gills and fins'] },
  lichen1: { card: 'partners', q: 'What is a lichen?',
    right: 'A fungus and an alga living as one', wrong: ['A small green fish', 'A kind of rock'] },
  humus1: { card: 'humusSoil', q: 'Who turns dead leaves into soil?',
    right: 'Bacteria, fungi and millipedes', wrong: ['The wind', 'Fish'] },
  water1: { card: 'waterCycle', q: 'Where does the water in a river come from?',
    right: 'Rain from clouds made over the sea', wrong: ['From the middle of the Earth', 'Fish make it'] },
  air1: { card: 'nitrogenAir', q: 'What is most of the air made of?',
    right: 'Nitrogen', wrong: ['Oxygen', 'Carbon dioxide'] },
  fire1: { card: 'fireOxygen', q: 'What does a fire need from the air?',
    right: 'Oxygen', wrong: ['Nitrogen', 'Water'] },
  ozone1: { card: 'ozoneShield', q: 'What does the ozone layer stop?',
    right: 'Much of the Sun\'s harmful light', wrong: ['All the rain', 'The wind from the sea'] },
  twins1: { card: 'twins', q: 'How are chlorophyll and haem different?',
    right: 'They have another metal atom in the centre', wrong: ['One is made of sugar', 'They are the same'] },
  co2a: { card: 'co2Climate', q: 'What happened when the forests took carbon dioxide out of the air?',
    right: 'The Earth got colder', wrong: ['The sea boiled', 'The days got longer'] },
  bloom1: { card: 'algaeBloom', q: 'Why did the sea lose its oxygen?',
    right: 'Bacteria ate the dead algae and used it up', wrong: ['The fish drank it all', 'The Moon took it away'] },
  devon1: { card: 'devonianExtinction', q: 'Which seas lost the most life in the Late Devonian?',
    right: 'Warm shallow seas', wrong: ['Cold deep seas', 'Rivers and lakes'] },
  fishes1: { card: 'ageOfFishes', q: 'Who ruled the Devonian sea?',
    right: 'Fish in bone armour', wrong: ['Dinosaurs', 'Whales'] }
};
