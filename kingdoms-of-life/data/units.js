'use strict';

// Kingdoms of Life — the creatures (spec/kingdoms.md, spec/evolution.md). Each kingdom has 5 tiers; a tier has a
// base form and a developed form (`dev` / `base` link them, `rel` says how close they are: 'descendant', 'relative'
// or 'group'). Only a developed form has `variants`: the environment adaptation and the combat one (data/adaptations.js).
// Fields: tier, era [from, to] in millions of years ago, link (1 producers … 4 top predators, 'D' decomposers, null
// outside the chain), body ('neutral' | 'limestone' | 'acidic'), tol (conditions tolerated by the species), o2 (the
// planet O₂ % a large creature needs, 0 = none), the battle numbers (from TIER_TEMPLATE in constants.js, changed by each
// creature's feature: `traits`, ids read by sim/combat.js in session 4), cost per creature (Protein, Sugar — a developed
// form × DEV_COST_MULT), shots (0 = not a shooter), shape (the silhouette in art/units.js), a short fact.
// `later: N` marks a form that appears in chapter N (its era is after chapter 1): the Nest shows a grey line instead.
// `kinEra: true` marks a living species whose ancient relatives lived in the era (the atlas says so).
// Wild creatures (`kingdom: 'wild'`) are neutrals only (they join an army only as joined neutrals or from a dwelling on
// the map, session 8a); `boss: true` is the Master of the Era; `noJoin: true` never offers to join (a virus); `kin:
// 'micro'` (session 10f) a wild one that fights as the Microworld's own in a Microworld army. `more`, `home`, `see`
// (optional) go to the creature's atlas card: the Advanced paragraph, the experiment at home, the cards it links to.
// Names and facts are English, shown through tr(). Checked by tools/data-check.js.

const UNITS = {
  // ───────────── Arthropods ─────────────
  trilobite: { kingdom: 'arthropods', tier: 1, form: 'base', dev: 'asaphus', name: 'Trilobite', era: [521, 252], link: 2, body: 'neutral', tol: [], o2: 0,
    att: 3, def: 3, dmg: [1, 2], hp: 5, speed: 5, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['rollUp'], shape: 'trilobite',
    fact: 'Trilobites crawled on the sea floor for almost 300 million years and could roll up like a woodlouse.' },
  asaphus: { kingdom: 'arthropods', tier: 1, form: 'dev', base: 'trilobite', rel: 'relative', name: 'Asaphus', era: [470, 458], link: 2, body: 'neutral', tol: [], o2: 0,
    att: 4, def: 4, dmg: [1, 3], hp: 6, speed: 5, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, shots: 0, traits: ['rollUp'], shape: 'trilobite',
    variants: { env: 'coldTolerance', combat: 'limestoneShell' },
    fact: 'Asaphus kowalewskii had eyes on long stalks. It is found near Saint Petersburg.' },
  chasmataspis: { kingdom: 'arthropods', tier: 2, form: 'base', dev: 'lunataspis', name: 'Chasmataspis', era: [465, 445], link: 2, body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 5, def: 5, dmg: [2, 4], hp: 12, speed: 7, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['fast'], shape: 'crab',
    fact: 'A relative of horseshoe crabs and sea scorpions.' },
  lunataspis: { kingdom: 'arthropods', tier: 2, form: 'dev', base: 'chasmataspis', rel: 'group', name: 'Lunataspis', era: [447, 443], link: 2, body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 6, def: 8, dmg: [3, 5], hp: 17, speed: 5, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, shots: 0, traits: ['tough'], shape: 'crab',
    variants: { env: 'deepDwelling', combat: 'spines' },
    fact: 'The oldest horseshoe crab. Horseshoe crabs have blue blood: copper instead of iron.' },
  seaScorpion: { kingdom: 'arthropods', tier: 3, form: 'base', dev: 'megalograptus', name: 'Sea scorpion', era: [467, 252], link: 3, body: 'neutral', tol: [], o2: 0,
    att: 8, def: 7, dmg: [4, 7], hp: 25, speed: 6, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['noRetaliation'], shape: 'scorpion',
    fact: 'Sea scorpions grabbed prey with their claws.' },
  megalograptus: { kingdom: 'arthropods', tier: 3, form: 'dev', base: 'seaScorpion', rel: 'group', name: 'Megalograptus', era: [458, 445], link: 3, body: 'neutral', tol: [], o2: 0,
    att: 10, def: 9, dmg: [5, 9], hp: 31, speed: 6, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, shots: 0, traits: ['noRetaliation'], shape: 'scorpion',
    variants: { env: 'thriftyBreathing', combat: 'keenEyes' },
    fact: 'A sea scorpion with long spiny claws for catching prey.' },
  anomalocaris: { kingdom: 'arthropods', tier: 4, form: 'base', dev: 'aegirocassis', name: 'Anomalocaris', era: [520, 499], link: 4, body: 'neutral', tol: [], o2: 12,
    att: 11, def: 10, dmg: [8, 14], hp: 55, speed: 6, growth: 3, cost: { protein: 10, sugar: 6 }, shots: 0, traits: ['doubleStrike'], shape: 'shrimp',
    fact: 'The top predator of the Cambrian sea, up to half a metre long.' },
  aegirocassis: { kingdom: 'arthropods', tier: 4, form: 'dev', base: 'anomalocaris', rel: 'relative', name: 'Aegirocassis', era: [480, 478], link: 2, body: 'neutral', tol: [], o2: 12,
    att: 11, def: 14, dmg: [9, 15], hp: 100, speed: 5, growth: 3, cost: { protein: 13, sugar: 7.8 }, shots: 0, traits: ['filter'], shape: 'shrimp',
    variants: { env: 'deepDwelling', combat: 'camouflage' },
    fact: 'A 2 m relative of Anomalocaris that filtered water like a whale.' },
  pentecopterus: { kingdom: 'arthropods', tier: 5, form: 'base', dev: 'jaekelopterus', name: 'Pentecopterus', era: [467, 460], link: 4, body: 'neutral', tol: [], o2: 13,
    att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 7, growth: 1, cost: { protein: 25, sugar: 15 }, shots: 0, traits: ['pierce'], shape: 'scorpion',
    fact: 'One of the first big sea scorpions, 1.7 m long.' },
  jaekelopterus: { kingdom: 'arthropods', tier: 5, form: 'dev', base: 'pentecopterus', rel: 'group', name: 'Jaekelopterus', era: [400, 390], later: 2, link: 4, body: 'neutral', tol: [], o2: 13,
    att: 20, def: 19, dmg: [22, 38], hp: 175, speed: 7, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, shots: 0, traits: ['pierce'], shape: 'scorpion',
    variants: { env: 'coldTolerance', combat: 'spines' },
    fact: 'One of the largest arthropods ever, 2.5 m long. It lived in the Devonian.' },

  // ───────────── Sea Dwellers ─────────────
  pikaia: { kingdom: 'sea', tier: 1, form: 'base', dev: 'conodont', name: 'Pikaia', era: [508, 505], link: 2, body: 'neutral', tol: [], o2: 0,
    att: 2, def: 3, dmg: [1, 2], hp: 4, speed: 7, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['fast'], shape: 'eel',
    fact: 'A small swimmer with a rod along its back: a relative of our own ancestors.' },
  conodont: { kingdom: 'sea', tier: 1, form: 'dev', base: 'pikaia', rel: 'group', name: 'Conodont', era: [500, 200], link: 3, body: 'neutral', tol: [], o2: 0,
    att: 4, def: 3, dmg: [1, 3], hp: 5, speed: 7, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, shots: 0, traits: ['fast'], shape: 'eel',
    variants: { env: 'coldTolerance', combat: 'swiftMovement' },
    fact: 'An eel-like animal with tooth-like elements in its mouth.' },
  urchin: { kingdom: 'sea', tier: 2, form: 'base', dev: 'starfish', name: 'Sea urchin', era: [450, 0], link: 2, body: 'limestone', tol: ['depth'], o2: 0,
    att: 4, def: 6, dmg: [2, 4], hp: 12, speed: 4, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['spines'], shape: 'urchin',
    fact: 'A ball of limestone covered with spines.' },
  starfish: { kingdom: 'sea', tier: 2, form: 'dev', base: 'urchin', rel: 'relative', name: 'Starfish', era: [480, 0], link: 3, body: 'limestone', tol: ['depth'], o2: 0,
    att: 6, def: 6, dmg: [3, 5], hp: 15, speed: 4, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, shots: 0, traits: ['regen10'], shape: 'star',
    variants: { env: 'thriftyBreathing', combat: 'venom' },
    fact: 'A starfish can grow back a lost arm.' },
  arandaspis: { kingdom: 'sea', tier: 3, form: 'base', dev: 'astraspis', name: 'Arandaspis', era: [480, 470], link: 2, body: 'neutral', tol: [], o2: 0,
    att: 8, def: 10, dmg: [4, 7], hp: 25, speed: 6, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['armour'], shape: 'fish',
    fact: 'One of the first fish: no jaws, but an armour of bony plates.' },
  astraspis: { kingdom: 'sea', tier: 3, form: 'dev', base: 'arandaspis', rel: 'group', name: 'Astraspis', era: [458, 445], link: 2, body: 'neutral', tol: [], o2: 0,
    att: 10, def: 12, dmg: [5, 9], hp: 31, speed: 6, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, shots: 0, traits: ['armour'], shape: 'fish',
    variants: { env: 'coldTolerance', combat: 'keenEyes' },
    fact: 'A jawless fish in an armour of star-shaped scales.' },
  orthoceras: { kingdom: 'sea', tier: 4, form: 'base', dev: 'actinoceras', name: 'Orthoceras', era: [470, 455], link: 3, body: 'limestone', tol: ['depth'], o2: 12,
    att: 11, def: 11, dmg: [8, 14], hp: 55, speed: 6, growth: 3, cost: { protein: 10, sugar: 6 }, shots: 0, traits: ['jet'], shape: 'cone',
    fact: 'A relative of the squid in a long straight shell. It swam by jet propulsion.' },
  actinoceras: { kingdom: 'sea', tier: 4, form: 'dev', base: 'orthoceras', rel: 'group', name: 'Actinoceras', era: [470, 430], link: 3, body: 'limestone', tol: ['depth'], o2: 12,
    att: 14, def: 14, dmg: [10, 17], hp: 69, speed: 6, growth: 3, cost: { protein: 13, sugar: 7.8 }, shots: 0, traits: ['jet'], shape: 'cone',
    variants: { env: 'thriftyBreathing', combat: 'camouflage' },
    fact: 'A bigger cousin of Orthoceras with a heavy straight shell.' },
  endoceras: { kingdom: 'sea', tier: 5, form: 'base', dev: 'endocerasGiganteum', name: 'Endoceras', era: [470, 445], link: 4, body: 'limestone', tol: ['depth'], o2: 13,
    att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 7, growth: 1, cost: { protein: 25, sugar: 15 }, shots: 0, traits: ['sweep'], shape: 'cone',
    fact: 'A giant shelled hunter with tentacles.' },
  endocerasGiganteum: { kingdom: 'sea', tier: 5, form: 'dev', base: 'endoceras', rel: 'descendant', name: 'Giant Endoceras', era: [460, 450], link: 4, body: 'limestone', tol: ['depth'], o2: 13,
    att: 20, def: 19, dmg: [22, 38], hp: 175, speed: 7, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, shots: 0, traits: ['sweep'], shape: 'cone',
    variants: { env: 'coldTolerance', combat: 'spines' },
    fact: 'Its shell was longer than 3 m: one of the largest predators of the Ordovician.' },

  // ───────────── Microworld (session 6) ─────────────
  bacterium: { kingdom: 'micro', tier: 1, form: 'base', dev: 'sulfurBacterium', name: 'Bacterium', era: [3500, 0], link: 'D', body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 2, def: 2, dmg: [1, 2], hp: 4, speed: 5, growth: 20, cost: { protein: 0.6, sugar: 0.6 }, shots: 0, traits: ['cheap', 'decomposer'], shape: 'rod',
    fact: 'Bacteria are decomposers: they break down dead matter, so its atoms can feed new life.' },
  sulfurBacterium: { kingdom: 'micro', tier: 1, form: 'dev', base: 'bacterium', rel: 'group', name: 'Sulfur bacterium', era: [3500, 0], link: 1, body: 'acidic', tol: ['stagnant'], o2: 0,
    att: 3, def: 2, dmg: [1, 3], hp: 4, speed: 5, growth: 20, cost: { protein: 0.8, sugar: 0.8 }, shots: 0, traits: ['cheap'], shape: 'rod',
    variants: { env: 'deepDwelling', combat: 'camouflage' },
    fact: 'At black smokers it gets energy from hydrogen sulfide to make sugar, and gives off sulfuric acid.' },
  chlamydomonas: { kingdom: 'micro', tier: 2, form: 'base', dev: 'volvox', name: 'Chlamydomonas', era: [1000, 0], kinEra: true, link: 1, body: 'neutral', tol: [], o2: 0,
    att: 4, def: 4, dmg: [2, 4], hp: 10, speed: 7, growth: 10, cost: { protein: 1.5, sugar: 1.5 }, shots: 0, traits: ['fast'], shape: 'cell',
    fact: 'A one-celled alga that swims with two flagella.' },
  volvox: { kingdom: 'micro', tier: 2, form: 'dev', base: 'chlamydomonas', rel: 'relative', name: 'Volvox', era: [200, 0], kinEra: true, link: 1, body: 'neutral', tol: [], o2: 0,
    att: 5, def: 5, dmg: [2, 5], hp: 20, speed: 5, growth: 10, cost: { protein: 2, sugar: 2 }, shots: 0, traits: [], shape: 'colony',
    variants: { env: 'coldTolerance', combat: 'swiftMovement' },
    fact: 'A ball of thousands of cells that live together.' },
  amoeba: { kingdom: 'micro', tier: 3, form: 'base', dev: 'arcella', name: 'Amoeba', era: [750, 0], kinEra: true, link: 2, body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 7, def: 6, dmg: [4, 7], hp: 22, speed: 5, growth: 6, cost: { protein: 3, sugar: 2.5 }, shots: 0, traits: ['eatWhole'], shape: 'amoeba',
    fact: 'An amoeba changes its shape and swallows its food whole.' },
  arcella: { kingdom: 'micro', tier: 3, form: 'dev', base: 'amoeba', rel: 'relative', name: 'Arcella', era: [750, 0], kinEra: true, link: 2, body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 9, def: 9, dmg: [5, 9], hp: 28, speed: 5, growth: 6, cost: { protein: 3.9, sugar: 3.3 }, shots: 0, traits: ['eatWhole'], shape: 'amoeba',
    variants: { env: 'deepDwelling', combat: 'acidSecretion' },
    fact: 'An amoeba that lives in a little house it builds itself.' },
  paramecium: { kingdom: 'micro', tier: 4, form: 'base', dev: 'stentor', name: 'Paramecium', era: [740, 0], kinEra: true, link: 2, body: 'neutral', tol: [], o2: 0,
    att: 10, def: 9, dmg: [7, 12], hp: 45, speed: 6, growth: 4, cost: { protein: 8, sugar: 5 }, shots: 8, traits: ['shooter'], shape: 'slipper',
    fact: 'A paramecium fires tiny threads, trichocysts, to defend itself.' },
  stentor: { kingdom: 'micro', tier: 4, form: 'dev', base: 'paramecium', rel: 'group', name: 'Stentor', era: [740, 0], kinEra: true, link: 2, body: 'neutral', tol: [], o2: 0,
    att: 12, def: 11, dmg: [8, 14], hp: 56, speed: 6, growth: 4, cost: { protein: 10.4, sugar: 6.5 }, shots: 8, traits: ['shooter', 'shooterRegrow'], shape: 'trumpet',
    variants: { env: 'thriftyBreathing', combat: 'keenEyes' },
    fact: 'A trumpet-shaped cell that can grow back from a small piece.' },
  cyanoMat: { kingdom: 'micro', tier: 5, form: 'base', dev: 'stromatolite', name: 'Cyanobacterial mat', era: [3500, 0], link: 1, body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 14, def: 16, dmg: [15, 25], hp: 160, speed: 2, growth: 1, cost: { protein: 20, sugar: 12 }, shots: 0, traits: ['slow'], shape: 'mat',
    fact: 'A carpet of billions of cyanobacteria: they made the first oxygen of the planet.' },
  stromatolite: { kingdom: 'micro', tier: 5, form: 'dev', base: 'cyanoMat', rel: 'descendant', name: 'Stromatolite', era: [3500, 0], link: 1, body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 16, def: 22, dmg: [16, 28], hp: 220, speed: 0, growth: 1, cost: { protein: 26, sugar: 15.6 }, shots: 0, traits: ['immobile', 'spawnBacteria', 'sugarDaily'], shape: 'mound',
    variants: { env: 'coldTolerance', combat: 'limestoneShell' },
    fact: 'Stone mounds built by mats of bacteria: some of the oldest traces of life, 3.5 billion years old.' },

  // ───────────── wild creatures of chapter 1 (neutrals only) ─────────────
  jellyfish: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Jellyfish', era: [560, 0], link: 3, body: 'neutral', tol: ['cold'], o2: 0,
    att: 5, def: 3, dmg: [2, 4], hp: 10, speed: 6, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['venom'], shape: 'jelly',
    fact: 'Jellyfish sting only on touch: cells in their tentacles fire tiny harpoons into the prey.' },
  hallucigenia: { kingdom: 'wild', tier: 1, form: 'wild', name: 'Hallucigenia', era: [508, 505], link: 2, body: 'neutral', tol: [], o2: 0,
    att: 3, def: 3, dmg: [1, 2], hp: 5, speed: 4, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['spines'], shape: 'worm',
    fact: 'A worm on legs with spines on its back. Scientists first drew it upside down.' },
  wiwaxia: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Wiwaxia', era: [508, 505], link: 2, body: 'neutral', tol: ['stagnant'], o2: 0,
    att: 4, def: 9, dmg: [2, 4], hp: 12, speed: 4, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['armour'], shape: 'slug',
    fact: 'A slug-like animal in an armour of scales and spines.' },
  // session 9b: the neutral shooter of chapter 1 — some sea cucumbers of today throw sticky threads at an attacker
  // (Cuvierian tubules), the game lets them throw a few across the field; sea cucumbers' tiny limestone plates are found
  // in Ordovician rocks
  seaCucumber: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Sea cucumber', era: [470, 0], link: 2, body: 'neutral', tol: ['cold', 'depth'], o2: 0,
    att: 4, def: 4, dmg: [2, 3], hp: 10, speed: 3, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 4, traits: ['shooter'], shape: 'cucumber',
    fact: 'A soft relative of sea urchins that eats mud. When attacked, some sea cucumbers shoot sticky threads out of their back end. Their tiny limestone plates are found in Ordovician rocks.' },
  stromatoporoid: { kingdom: 'wild', tier: 3, form: 'wild', name: 'Stromatoporoid', era: [485, 359], link: 2, body: 'limestone', tol: [], o2: 0,
    att: 4, def: 12, dmg: [3, 6], hp: 40, speed: 0, growth: 4, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['immobile'], shape: 'sponge',
    fact: 'A sponge that built reefs of limestone.' },
  // session 10f: the marine single cells with mineral shells. `kin: 'micro'` — wild on the map, but in a Microworld army
  // they count as its own cells (sim/combat.js battleStack: Division, the virus; sim/battle.js armyComfort). A
  // foraminifer's chalk shell is a limestone body (acid hits it × PH_MULT), slow and hard to hurt; a radiolarian's
  // glass (silica) spines carry the sticky threads it catches food with: a small shooter. `more`, `home`, `see` go to
  // its atlas card (data/atlas.js atlasBuild).
  foraminifer: { kingdom: 'wild', kin: 'micro', tier: 2, form: 'wild', name: 'Foraminifer', era: [540, 0], link: 2, body: 'limestone', tol: ['depth'], o2: 0,
    att: 3, def: 8, dmg: [1, 3], hp: 12, speed: 3, growth: 8, cost: { protein: 1.5, sugar: 1.5 }, shots: 0, traits: [], shape: 'foram',
    fact: 'A single cell in a shell of many rooms, like a tiny snail. Chalk cliffs are made of countless tiny shells, many of them like this.',
    more: 'The shell is calcium carbonate, CaCO₃: the same stuff as a snail shell, limestone and school chalk. Thin threads of the cell come out through tiny holes and catch food. The first foraminifera glued their shells of sand grains; in the game the shell is already chalk.',
    home: 'With an adult: put a piece of chalk and a small sea shell into two glasses of vinegar. Both fizz the same way: they are made of the same calcium carbonate.',
    see: ['shellRocks', 'acidsBases'] },
  radiolarian: { kingdom: 'wild', kin: 'micro', tier: 2, form: 'wild', name: 'Radiolarian', era: [515, 0], link: 2, body: 'neutral', tol: ['cold'], o2: 0,
    att: 4, def: 3, dmg: [1, 3], hp: 8, speed: 4, growth: 8, cost: { protein: 1.5, sugar: 1.5 }, shots: 4, traits: ['shooter'], shape: 'radiolarian',
    fact: 'A single cell that drifts in the plankton inside a skeleton of glass, like a lace ball with long spines.',
    more: 'The skeleton is silica, SiO₂: the stuff of glass and sand. Sticky threads along the spines catch food far from the cell. In the game it "shoots": really the food sticks to its threads. On the deep sea floor their skeletons turn into hard stone, chert.',
    home: 'With an adult: put a sea shell and a glass marble into vinegar. The shell fizzes, the glass does not: acid dissolves calcium carbonate, but not silica.',
    see: ['shellRocks', 'plankton'] },
  bacteriophage: { kingdom: 'wild', tier: 1, form: 'wild', name: 'Bacteriophage', era: [3500, 0], kinEra: true, link: null, body: 'neutral', tol: ['cold', 'depth', 'stagnant'], o2: 0,
    att: 3, def: 1, dmg: [1, 3], hp: 2, speed: 6, growth: 20, cost: { protein: 0.5, sugar: 0.5 }, shots: 0, traits: ['antiMicro'], shape: 'virus', noJoin: true,
    fact: 'A virus that attacks bacteria. On its own it is not alive: it needs a cell to make copies of itself.' },
  greatAnomalocaris: { kingdom: 'wild', tier: 5, form: 'wild', boss: true, name: 'Great Anomalocaris', era: [520, 499], link: 4, body: 'neutral', tol: [], o2: 0,
    att: 22, def: 18, dmg: [30, 50], hp: 900, speed: 8, growth: 0, cost: { protein: 60, sugar: 40 }, shots: 0, traits: ['doubleStrike', 'lunge'], shape: 'shrimp',
    fact: 'The Master of the Era: an Anomalocaris bigger than any other.' }
};
