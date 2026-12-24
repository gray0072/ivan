'use strict';

// Kingdoms of Life — the kingdoms of life and their Leaders' instincts (spec/kingdoms.md › Kingdoms, spec/battle.md ›
// The Leader's instincts). A kingdom has its trait (one number per effect), the three instincts it opens at Leader
// levels 1, 3 and 6, a flag colour and emblem for the map, and the Leader names (proper names, shown through tr() so a
// language may spell them its own way). A trait's text is one short line of the start screen's card, its numbers
// filled from the trait ({shot}, {move}, {regrow}, {tiers}: ui/start.js). `chapter` is when the kingdom appears; only chapter 1's are playable in the
// prototype (PLAYABLE_KINGDOMS in constants.js). Instinct numbers are a draft for session 4 (sim/instincts.js).
// `lines` (session 11a): the five levels of each chapter, [base, developed] pairs by level — a kingdom's creatures are
// per chapter (spec/chapter2.md › 6.1); sim/state.js baseUnitOf / devUnitOf read them, never UNITS[…].dev.
// Used by sim/state.js (names, trait), sim/path.js (the Swimmers' move points), render/, the start screen and the cards.

const KINGDOMS = {
  arthropods: {
    name: 'Arthropods', chapter: 1, color: '#ff7a3d', emblem: 'trilobite',
    trait: { name: 'Chitin', text: '−{shot} % damage from shots', shotDamage: 0.8 },
    style: 'Tough, a lot of armour',
    instincts: ['rollUp', 'moult', 'ambush'],
    leaderNames: ['Carapax', 'Pincer', 'Antenna', 'Segmenta', 'Chitina', 'Mandible', 'Spiny', 'Clawdia'],
    lines: {
      1: [['trilobite', 'asaphus'], ['chasmataspis', 'lunataspis'], ['seaScorpion', 'megalograptus'], ['anomalocaris', 'aegirocassis'], ['pentecopterus', 'jaekelopterus']],
      2: [['phacops', 'gerastos'], ['pneumodesmus', 'eoarthropleura'], ['trigonotarbid', 'gondwanascorpio'], ['eurypterus', 'mixopterus'], ['pterygotus', 'jaekelopterus']],
      // chapter 3 (session 12a): the giants of the coal swamps
      3: [['euproops', 'paleolimulus'], ['archimylacris', 'stenodictya'], ['eophrynus', 'pulmonoscorpius'], ['euphoberia', 'arthropleura'], ['meganeura', 'meganeuropsis']],
      // chapter 4 (session 13a): the survivors of drought (spec/chapter4.md › 6.4)
      4: [['euestheria', 'triops'], ['triassoblatta', 'triamyxa'], ['rosamygale', 'triassaraneus'], ['pemphix', 'crayfish'], ['mesotitan', 'gigatitan']],
      5: [['eosestheria', 'triops'], ['kalligramma', 'stinglessBee'], ['mesolimulus', 'callichimaera'], ['waterBug', 'lethocerus'], ['termiteMound', 'antColony']],
      // chapter 6 (session 16a, spec/chapter6.md › 6.5): krill, the mourning cloak and the wood ant live in 🧊
      6: [['copepod', 'krill'], ['prodryas', 'mourningCloak'], ['amberAnt', 'woodAnt'], ['titanomyrma', 'armyAnts'], ['leafcutter', 'hive']]
    }
  },
  sea: {
    name: 'Sea Dwellers', chapter: 1, color: '#ffd54a', emblem: 'shell',
    trait: { name: 'Swimmers', text: '+{move} Leader move points a day', leaderMove: 2 },
    style: 'Fast, limestone shells',
    instincts: ['siltCloud', 'shoal', 'jetDash'],
    leaderNames: ['Marina', 'Finn', 'Pearl', 'Coral', 'Tentacla', 'Bubbles', 'Nautila', 'Urchin'],
    lines: {
      1: [['pikaia', 'conodont'], ['urchin', 'starfish'], ['arandaspis', 'astraspis'], ['orthoceras', 'actinoceras'], ['endoceras', 'endocerasGiganteum']],
      2: [['climatius', 'cheirolepis'], ['bactrites', 'goniatite'], ['tiktaalik', 'ichthyostega'], ['coccosteus', 'dunkleosteus'], ['eusthenopteron', 'hyneria']],
      // chapter 3 "Sea Dwellers and four-legged" (session 12a): the shelled egg (Hylonomus) and the sail (Dimetrodon)
      3: [['akmonistion', 'falcatus'], ['goniatites', 'metacoceras'], ['proterogyrinus', 'hylonomus'], ['ophiacodon', 'dimetrodon'], ['edestus', 'helicoprion']],
      // chapter 4 (session 13a): back to the water — fish, nautiloids, the last giant amphibians and the sea reptiles
      // (spec/chapter4.md › 6.3; the land reptiles are the Reptiles' own)
      4: [['perleidus', 'ceratodus'], ['ceratites', 'germanonautilus'], ['gerrothorax', 'mastodonsaurus'], ['nothosaurus', 'tanystropheus'], ['cymbospondylus', 'shonisaurus']],
      5: [['leptolepis', 'sturgeon'], ['dactylioceras', 'eutrephoceras'], ['santanachelys', 'archelon'], ['plesiosaurus', 'elasmosaurus'], ['tylosaurus', 'mosasaurus']],
      // chapter 6 (session 16a, spec/chapter6.md › 6.4): the cold fish and the sea mammals (seals and whales are here)
      6: [['knightia', 'herring'], ['cod', 'icefish'], ['puijila', 'ringedSeal'], ['ambulocetus', 'basilosaurus'], ['livyatan', 'blueWhale']]
    }
  },
  micro: {
    name: 'Microworld', chapter: 1, color: '#c77dff', emblem: 'cell',
    trait: { name: 'Division', text: 'levels {tiers} get back {regrow} % of their dead each round', regrowTiers: [1, 2], regrow: 0.1 },
    style: 'A cheap swarm, hatches at any O₂',
    instincts: ['growthBurst', 'cyst', 'acidBurst'],
    leaderNames: ['Cilia', 'Flagella', 'Vacuola', 'Plasma', 'Spora', 'Nucleo', 'Mitto', 'Ribo'],
    lines: {
      1: [['bacterium', 'sulfurBacterium'], ['chlamydomonas', 'volvox'], ['amoeba', 'arcella'], ['paramecium', 'stentor'], ['cyanoMat', 'stromatolite']],
      5: [['bacterium', 'nostoc'], ['coccolith', 'diatom'], ['rootWeb', 'mould'], ['paramecium', 'dinoflagellate'], ['cyanoMat', 'coccolithBloom']],
      // chapter 2 "Microworld and fungi": the soil bacterium, the lichen, the root fungus, Prototaxites
      2: [['bacterium', 'soilBacterium'], ['chlamydomonas', 'lichen'], ['chytrid', 'rootFungus'], ['paramecium', 'stentor'], ['nematothallus', 'prototaxites']],
      // chapter 3 (session 12a): the green sulfur bacterium and the white-rot fungus (chapter 2's root fungus is the base)
      3: [['bacterium', 'greenSulfur'], ['chlamydomonas', 'lichen'], ['rootFungus', 'whiteRot'], ['paramecium', 'stentor'], ['cyanoMat', 'stromatolite']],
      // chapter 4 (session 13a): the desert crust, the first coccolithophore, the root-web fungus (spec/chapter4.md › 6.5)
      4: [['bacterium', 'desertCrust'], ['chlamydomonas', 'coccolith'], ['rootFungus', 'rootWeb'], ['paramecium', 'stentor'], ['cyanoMat', 'stromatolite']],
      // chapter 6 (session 16a, spec/chapter6.md › 6.6): life in the frost (the root fungus is the base of the lichen:
      // chapter 2's lichen is a level 2)
      6: [['bacterium', 'permafrost'], ['chlamydomonas', 'snowAlga'], ['rootFungus', 'reindeerLichen'], ['paramecium', 'planktonForam'], ['nummulites', 'seaIceAlgae']]
    }
  },
  // later chapters: listed so the structure is built for them (spec/kingdoms.md)
  // session 12a: Flora's line of chapter 3 is data only (spec/chapter3.md › 6.5); it becomes playable in session 12b
  // session 12b: Flora, the fourth kingdom (spec/chapter3.md › 6.5): playable from chapter 3 on (its `lines` start
  // there); its Leader is the Spore Wind (Art.leader draws spores round the flag), its creatures slow or rooted
  flora: {
    name: 'Flora', chapter: 3, color: '#66bb6a', emblem: 'leaf',
    trait: { name: 'Photosynthesis in the Nests', text: 'each Nest makes +{sugar} Sugar a day; forest grows round its colonies', nestSugar: 2, forest: true },
    style: 'Slow and tough: they make their own Sugar',
    instincts: ['thickBark', 'regrowRoots', 'seedRain'],
    leaderNames: ['Zephyr', 'Mistral', 'Monsoon', 'Sirocco', 'Bora', 'Foehn', 'Breeze', 'Passat'],
    lines: {
      3: [['chara', 'moss'], ['sphenophyllum', 'calamites'], ['psaronius', 'medullosa'], ['sigillaria', 'lepidodendron'], ['cordaites', 'walchia']],
      // chapter 4 (session 13a): the plants of the recovery and the desert (spec/chapter4.md › 6.6)
      4: [['chara', 'moss'], ['pleuromeia', 'isoetites'], ['dictyophyllum', 'dicroidium'], ['voltzia', 'petrifiedTree'], ['ginkgoites', 'bjuvia']],
      5: [['osmundaPulchella', 'tempskya'], ['williamsonia', 'archaefructus'], ['araucaria', 'wollemia'], ['archaeanthus', 'magnolia'], ['metasequoia', 'sequoia']],
      // chapter 6 (session 16a, spec/chapter6.md › 6.6): grass, the cold and the warm south
      6: [['azolla', 'peatMoss'], ['earlyGrass', 'c4grass'], ['wildRose', 'dryas'], ['amberTree', 'spruce'], ['nypa', 'baobab']]
    } },
  fungi: { name: 'Fungi', chapter: 2, color: '#a1887f', emblem: 'mushroom', trait: { name: 'Decay', text: 'Marine Snow gives twice as many atoms', snowMult: 2 }, instincts: [], leaderNames: [] },
  // session 13a: the Reptiles' line of chapter 4 (spec/chapter4.md › 6.2); session 13b: the fifth kingdom, playable
  // from chapter 4 on (its `lines` start there). "Scales": every Reptile tolerates ☀ (`trait.tol`, tools/data-check.js),
  // so the desert is home: no ☀ penalty on the map or in battle. Its Leader is a flag with a scale emblem and a small
  // sun behind it (art/leaders.js), its names words of the desert and the sun; the flag is teal (Flora is green)
  reptiles: {
    name: 'Reptiles', chapter: 4, color: '#3fbfa8', emblem: 'scale',
    trait: { name: 'Scales', text: 'every Reptile tolerates drought: the desert is home', tol: ['drought'] },
    style: 'Strong and expensive: few stacks, hard to kill',
    instincts: ['bask', 'tailDrop', 'boom'],
    leaderNames: ['Scute', 'Basker', 'Ember', 'Dune', 'Flint', 'Sunback', 'Sandy', 'Ochre'],
    lines: { 4: [['megachirella', 'clevosaurus'], ['icarosaurus', 'eudimorphodon'], ['euparkeria', 'eoraptor'], ['rutiodon', 'mystriosuchus'], ['herrerasaurus', 'plateosaurus']],
      5: [['heterodontosaurus', 'oryctodromeus'], ['archaeopteryx', 'asteriornis'], ['stegosaurus', 'ankylosaurus'], ['allosaurus', 'giganotosaurus'], ['brachiosaurus', 'argentinosaurus']],
      // chapter 6 (session 16a, spec/chapter6.md › 6.3): the survivors and the birds (birds are dinosaurs: they stay here)
      6: [['amberGecko', 'commonLizard'], ['giantPenguin', 'emperorPenguin'], ['stupendemys', 'aldabraTortoise'], ['phorusrhacos', 'titanis'], ['titanoboa', 'megalania']] } },
  // session 16a: the Mammals' line of chapter 6 (spec/chapter6.md › 6.2); session 16b: the sixth kingdom, playable in
  // chapter 6 (CHAPTERS[6].kingdoms; decisions 1–5). The id stays `warm`, the name on the screen is "Mammals". "Warm
  // blood": every Mammal tolerates 🧊 (`trait.tol`, tools/data-check.js) and eats Sugar every night (the rule is
  // session 16c's, sim/economy.js; the trait line says it). Its Leader is a small furry creature holding a deep red flag
  // with a paw (art/leaders.js: Purgatorius, the second Leader a Norway lemming); the spec's #ef5350 stood too close to
  // the Arthropods' orange on the map and the start cards, so the flag is #d32f2f. Session 16d: its battle rule
  // Together (`battleRule`, sim/combat.js togetherOf: + Attack and Defence for each own stack next to a Mammal stack)
  // and the instincts Huddle, Pack Hunt and Alarm Call (16b's `soon` line is gone)
  warm: {
    name: 'Mammals', chapter: 6, color: '#d32f2f', emblem: 'paw',
    trait: { name: 'Warm blood', text: 'warm-blooded: lives in 🧊 hard frost, eats Sugar every night, stronger side by side', tol: ['severeCold'] },
    style: 'Team play: herds, packs and families',
    battleRule: 'together',
    instincts: ['huddle', 'packHunt', 'alarmCall'],
    leaderNames: ['Whisker', 'Tusk', 'Woolly', 'Snowpaw', 'Hoof', 'Muzzle', 'Bristle', 'Snug'],
    lines: { 6: [['purgatorius', 'lemming'], ['icaronycteris', 'northernBat'], ['eurohippus', 'steppeHorse'], ['hyaenodon', 'wolf'], ['paraceratherium', 'mammoth']] } }
};

// the Leader's instincts: level = the Leader level it opens at, sugar = its price in battle (spec/battle.md)
const INSTINCTS = {
  rollUp: { kingdom: 'arthropods', level: 1, sugar: 2, name: 'Roll Up', target: 'own', defPct: 100, until: 'ownTurn',
    text: 'A stack gets +100 % Defence until its own turn.' },
  moult: { kingdom: 'arthropods', level: 3, sugar: 4, name: 'Moult', target: 'own', heal: 20, healPerIns: 6,
    text: 'A stack sheds its shell and gets back 20 + 6 × Instinct Health.' },
  ambush: { kingdom: 'arthropods', level: 6, sugar: 6, name: 'Ambush', target: 'own', actNow: true,
    text: 'A stack acts right now, out of turn.' },
  siltCloud: { kingdom: 'sea', level: 1, sugar: 2, name: 'Silt Cloud', target: 'enemyShooters', shotMult: 0.5, rounds: 2,
    text: 'Stir up the mud: enemy shooters shoot at half damage for 2 rounds.' },
  shoal: { kingdom: 'sea', level: 3, sugar: 4, name: 'Shoal', target: 'own', tiers: [1, 2], extraTurn: true,
    text: 'A level 1–2 stack acts once more.' },
  jetDash: { kingdom: 'sea', level: 6, sugar: 6, name: 'Jet Dash', target: 'own', teleport: true,
    text: 'Move one of your stacks to any free hex.' },
  growthBurst: { kingdom: 'micro', level: 1, sugar: 2, name: 'Growth Burst', target: 'own', tiers: [1, 2], growPct: 15,
    text: 'A level 1–2 stack gets +15 % creatures.' },
  cyst: { kingdom: 'micro', level: 3, sugar: 4, name: 'Cyst', target: 'own', immune: 1,
    text: 'A stack cannot be harmed for 1 round, but does not act.' },
  acidBurst: { kingdom: 'micro', level: 6, sugar: 6, name: 'Acid Burst', target: 'hex', radius: 1, dmg: 15, dmgPerIns: 6, acid: true,
    text: 'Acid damage to a hex and the six around it: 15 + 6 × Instinct.' },
  // session 12b: Flora's (spec/chapter3.md › 6.5)
  thickBark: { kingdom: 'flora', level: 1, sugar: 2, name: 'Thick Bark', target: 'own', defPct: 100, until: 'ownTurn',
    text: 'A stack gets +100 % Defence until its own turn.' },
  regrowRoots: { kingdom: 'flora', level: 3, sugar: 4, name: 'Regrow', target: 'own', heal: 20, healPerIns: 6,
    text: 'A stack grows back from its roots: 20 + 6 × Instinct Health.' },
  seedRain: { kingdom: 'flora', level: 6, sugar: 6, name: 'Seed Rain', target: 'own', sprout: 'moss', n: 5, nPerIns: 2,
    text: 'A new stack of 5 + 2 × Instinct mosses sprouts next to one of your stacks.' },
  // session 13b: the Reptiles' (spec/chapter4.md › 6.2): Bask (warmed by the sun: + Attack and + Speed until the end of
  // the stack's next turn), Tail Drop (the next strike on the stack this round misses), Boom (enemy stacks within
  // `range` hexes of the stack get − Attack for `rounds` rounds); sim/instincts.js, sim/combat.js
  bask: { kingdom: 'reptiles', level: 1, sugar: 2, name: 'Bask', target: 'own', bask: true, att: 2, speed: 2,
    text: 'A stack warms up in the sun: +2 Attack and +2 Speed until the end of its next turn.' },
  tailDrop: { kingdom: 'reptiles', level: 3, sugar: 4, name: 'Tail Drop', target: 'own', dodge: true,
    text: 'The next strike on a stack this round misses: it leaves its tail behind.' },
  boom: { kingdom: 'reptiles', level: 6, sugar: 6, name: 'Boom', target: 'own', range: 2, attDown: 2, rounds: 2,
    text: 'A deep boom: enemy stacks within 2 hexes of a stack get −2 Attack for 2 rounds.' },
  // session 16d: the Mammals' (spec/chapter6.md › 9.4): Huddle (+Defence for a stack and its friends next to it until
  // each one's next turn: Roll Up's way), Pack Hunt (an enemy stack −Defence until the round ends: Boom's way, on an
  // enemy: target 'enemy'), Alarm Call (every own stack +Attack and +Speed this round: Bask's way for all; target 'all')
  huddle: { kingdom: 'warm', level: 1, sugar: 2, name: 'Huddle', target: 'own', huddle: 2,
    text: 'A stack and every own stack next to it huddle close: +2 Defence until their next turn.' },
  packHunt: { kingdom: 'warm', level: 3, sugar: 4, name: 'Pack Hunt', target: 'enemy', defDown: 3,
    text: 'The pack surrounds one enemy stack: −3 Defence until the end of the round.' },
  alarmCall: { kingdom: 'warm', level: 6, sugar: 6, name: 'Alarm Call', target: 'all', alarm: true, att: 1, speed: 1,
    text: 'A loud whistle warns the herd: every own stack gets +1 Attack and +1 Speed this round.' }
};
