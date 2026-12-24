'use strict';

// Kingdoms of Life — the chapters of the campaign (spec/world.md › Eras). A chapter has its era (millions of years ago,
// from → to: a creature is available if its era overlaps it), its map (an id of MAPS below; data/maps/<id>.js, loaded before this file, declares MAP_<ID>), the
// catastrophe (`cat`: its name, the HUD's icon, the days before it by difficulty, how each biome changes —
// `changes[biome]` = the conditions after, null when the biome vanishes), K (biomes with life needed by difficulty), the
// planet O₂ at the start, the Master of the Era (a unit of data/units.js, its lair is on the map), the hunters (units;
// those of the player's kingdom or `notFor` it are skipped, DIFFICULTY.hunters of the rest come out from
// HUNTER_START_WEEK), the kingdoms that can be played, and the extinction fact of the result screen. Chapters 2–6 come
// after the prototype.
// Used by sim/state.js (newGame), sim/chapter.js (session 5), the HUD and the tools.

const CHAPTERS = {
  1: {
    name: 'First Seas', era: [540, 445], eraName: 'Cambrian – Ordovician', map: 'ch1',
    cat: {
      name: 'Glaciation', icon: '❄', days: { easy: 56, medium: 42, hard: 42 },
      changes: { shallows: null, reef: null, equator: [], mud: ['cold'], cold: ['cold'], depths: ['depth'], smokers: ['depth', 'stagnant'] },
      card: 'glaciation',
      why: 'The Ordovician glaciation: the climate cools, ice covers the South Pole and the sea retreats.',
      fact: 'In the Ordovician glaciation about 85 % of species of sea animals died out.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 11,
    boss: 'greatAnomalocaris',
    // sea scorpions hunted animals, not microbes (and 6 of them beat any Microworld garrison of the depths: session 6b);
    // the jellyfish 14 → 12 in session 10b: split since 9b, they took the Microworld's depths settlement after its guard;
    // the sea scorpions (only the Sea Dwellers meet them) 6 → 4 in session 10b, see docs/balance.md; the jellyfish
    // 12 → 10, and 8 for the Microworld (`nFor`, sim/state.js stackN), in session 10g
    hunters: [{ u: 'conodont', n: 20 }, { u: 'seaScorpion', n: 4, notFor: ['micro'] }, { u: 'jellyfish', n: 10, nFor: { micro: 8 } }, { u: 'hallucigenia', n: 22 }],
    kingdoms: ['arthropods', 'sea', 'micro']
  },
  // session 11a (spec/chapter2.md): the data and the frame. The catastrophe comes in two pulses (`cat.pulses`, played
  // from session 11e: sim/chapter.js pulse); `cat.days` / `cat.changes` are the last pulse's day and the final state of
  // every biome (the river and the fords keep their own conditions; tools/chapter-check.js checks that the pulses one
  // after the other give it). A pulse: its name, its day by difficulty, its changes (biomes not named keep their
  // conditions), its banner on the map (`banner`), the atlas card it opens (`card`), `garden`: what the Algae Gardens
  // make after it (× 0.5: the water is poor in oxygen and murky), `show`: the colour of the front of its show on the
  // map. `deadPassable`: a dead biome stays passable (it is still water), but nothing lives there. `capitalCounts`: the
  // capital counts for its biome in the goal when its garrison lives through the end (chapter 1's capital always dies
  // with the Warm Shallows). `realms`: the map has both realms (sim/habitat.js twoRealms: the realm icons show).
  // `needLand`: at least this many of the K biomes must be on land (a biome whose final conditions have 🐾).
  // `start`: the chapter's own start (sim/state.js chapterStart; × DIFFICULTY.start); `legacy`: what the stars of the
  // chapter before give (LEGACY_STARS in constants.js) and the building molecules known from it. `opens` (session
  // 11b): a building that opens otherwise than data/buildings.js says (sim/colony.js buildingOpen).
  2: {
    name: 'Onto Land', era: [443, 359], eraName: 'Silurian – Devonian', map: 'ch2', realms: true,
    cat: {
      name: 'Dead Water', icon: '🌊', deadPassable: true, capitalCounts: true, card: 'devonianExtinction',
      days: { easy: 63, medium: 42, hard: 42 },
      changes: { shelf: null, greatReef: null, deepBasin: ['water', 'depth'], coast: ['land'], swamp: ['water', 'stagnant'], forest: ['land', 'cold'], upland: ['land', 'drought'] },
      pulses: [
        { name: 'The reef dies', days: { easy: 35, medium: 24, hard: 24 }, changes: { greatReef: null, shelf: ['water', 'stagnant'] },
          banner: 'The sea is short of oxygen.', card: 'algaeBloom', garden: 0.5, show: 'bloom' },
        { name: 'Dead Water', days: { easy: 63, medium: 42, hard: 42 }, changes: { shelf: null, coast: ['land'], forest: ['land', 'cold'] },
          banner: 'The sea has no oxygen left.', card: 'devonianExtinction', show: 'dead' }
      ],
      // the picture chain of the result (decision 8: the cause shown, never a rule): each picture and its words
      chain: [{ pic: 'forest', text: 'Forests grow' }, { pic: 'soil', text: 'Roots make soil' }, { pic: 'river', text: 'Rivers carry it to the sea' },
        { pic: 'algae', text: 'Algae bloom' }, { pic: 'bacteria', text: 'Bacteria eat the dead algae' }, { pic: 'noOxygen', text: 'No oxygen is left' }],
      chainNote: 'Many scientists think this is how it happened. The same thing happens in the Baltic Sea today, on a small scale.',
      why: 'The Late Devonian extinction: the warm seas lose their oxygen, and the climate cools.',
      fact: 'In the Late Devonian about three quarters of all species died out, most of them in warm shallow seas.'
    },
    K: { easy: 2, medium: 3, hard: 3 }, needLand: 1,
    o2Start: 15,
    o2Need: { 4: 16, 5: 17 },
    // session 11c: the CO₂ bar of the air card, in times today's air (spec/chapter2.md › 7.4: only shown, no rule)
    co2Start: 10,
    boss: 'greatDunkleosteus',
    // session 11g2: Medium and Hard 42 days (pulse 1 on day 25, was 49 and 29: the bot showed spare weeks, spec/chapter2.md
    // › 11 "the days go down, not the map"); the shark hunter 4 for the Sea Dwellers (`nFor`; docs/balance.md › Session 11g2)
    hunters: [{ u: 'stethacanthus', n: 5, nFor: { sea: 4 } }, { u: 'centipede', n: 10 }, { u: 'climatius', n: 20 }, { u: 'trigonotarbid', n: 6, notFor: ['micro'] }],
    kingdoms: ['arthropods', 'sea', 'micro'],
    // session 11j: Sugar 30 → 35 (the 11h playtest: the Incubator, the second Leader and the Gene Vault waited on Sugar
    // from day 1 to day 8; more than 35 made every good row win 90–100 %: docs/balance.md › Session 11j)
    start: { stock: { C: 80, N: 25, P: 6, sugar: 35, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 1, known: ['glucose', 'glycine', 'nucleotide'] },
    // session 11b (decision 14): the Leader Incubator opens at Colony Centre 1: one Leader for the sea, one for the land
    opens: { incubator: { centre: 1 } },
    // session 11g2 (the 11h playtest): `prices` — a building's levels at this chapter's price (sim/colony.js buildCost).
    // The Incubator is the goal line's first step, and 120 C waited for days on a start of 80 C (56 on Hard)
    prices: { incubator: [{ sugar: 20, C: 60 }] },
    // session 11j: `unitCosts` — a creature's price in this chapter (sim/state.js unitPrice: hiring and its card; the
    // body's own `cost` stays for Marine Snow and the battle). The Microworld's bacteria 0.6 → 0.8 (the soil bacterium
    // × DEV_COST_MULT): "hire everything" made armies of 50–75 that took every guard. `hunterCount`: Expert has 3
    // hunters (spec/chapter2.md › 11; the third one is a water hunter for the Arthropods and the Microworld, a land one
    // for the Sea Dwellers)
    unitCosts: { bacterium: { protein: 0.8, sugar: 0.8 }, soilBacterium: { protein: 1.05, sugar: 1.05 } },
    hunterCount: { hard: 3 }
  },
  // session 12e (spec/chapter3.md › 10, "12e as built"): the pulses are played. A pulse may also have: `icon` (its sign in
  // the HUD's countdown, the threat card, its banner and window; else `cat.icon`), `garden` as an object by biome (the
  // Algae Gardens of colonies in that biome × the number: the dried swamp's stop, 0), `wilds` (the wild groups of the
  // biomes it changes live through it like the colonies: a stack that cannot live there dies, a group with none left is
  // gone), `from` ({ x, y }: the tile its show on the map spreads from; else the capital) and `glow` (the show's red glow
  // at `from`: the volcanic fissure). `cat.chainTitle`: the heading of the picture chain (else "Why the sea died");
  // `cat.capitalTip`: the tip of a loss whose capital died ({n}: SETTLE_MIN).
  // session 12a (spec/chapter3.md › 10.3, the owner's decisions of section 2 as recommended): the data and the frame.
  // Two pulses: "The forest breaks apart" (the Carboniferous Rainforest Collapse: the Coal Swamp dries) and "The Great
  // Dying" (the end-Permian: the warm sea and the Sea-lily Meadow die, the Cold Sea turns sour, the deep loses its
  // oxygen, the south dries). Played from session 12e: the pulse fields `peatToCoal` (each Peat Bog becomes a Coal
  // Seam) and `co2` (the CO₂ bar's show), `capitalSafeUntilEnd` (the capital is not lost before the end), and the swamp's
  // Algae Gardens that stop at pulse 1 are read there. `legacy.mol`: the molecule ★★★ of the chapter before puts in the
  // store (its Master's: bone mineral; LEGACY_STARS[3].mol when not given). `hunters[].for`: only for those kingdoms
  // (the plant eater hunts Flora; Flora is a kingdom of this chapter from session 12b). No land rule (decision 16).
  3: {
    name: 'Forests and Giants', era: [359, 252], eraName: 'Carboniferous – Permian', map: 'ch3', realms: true,
    cat: {
      // (the name goes into "the {cat}" lines; the last pulse's name is the HUD's "The Great Dying in: N days"; the
      // atlas cards greatDying and rainforestCollapse of the chapter and its pulses: session 12f, data/atlas.js)
      name: 'Great Dying', icon: '🌋', deadPassable: true, capitalCounts: true, capitalSafeUntilEnd: true, card: 'greatDying',
      days: { easy: 64, medium: 50, hard: 50 },
      changes: { coalSwamp: ['land', 'drought'], shelf3: null, crinoids: null, deepOcean: ['water', 'depth', 'stagnant'],
        coldSea: ['water', 'acid'], upland3: ['land', 'drought'], southForest: ['land', 'drought'] },
      pulses: [
        { name: 'The forest breaks apart', icon: '🌳', days: { easy: 36, medium: 29, hard: 29 }, changes: { coalSwamp: ['land', 'drought'] },
          banner: 'The swamp dries. The great forest breaks into islands.', card: 'rainforestCollapse', show: 'dry', peatToCoal: true, garden: { coalSwamp: 0 }, wilds: true, from: { x: 27, y: 12 } },
        { name: 'The Great Dying', icon: '🌋', days: { easy: 64, medium: 50, hard: 50 },
          changes: { shelf3: null, crinoids: null, deepOcean: ['water', 'depth', 'stagnant'], coldSea: ['water', 'acid'], southForest: ['land', 'drought'] },
          banner: 'Volcanoes made the sea hot and sour.', card: 'greatDying', show: 'volcano', co2: 8, from: { x: 37, y: 2 }, glow: true }
      ],
      chainTitle: 'Why so much life died',
      capitalTip: 'Your home in the swamp kept only creatures of wet places. Put {n} that lay eggs with shells, or plants with seeds, into its garrison.',
      chain: [{ pic: 'volcano', text: 'Volcanoes erupt' }, { pic: 'gas', text: 'CO₂ and SO₂ fill the air' }, { pic: 'heat', text: 'Hot climate, acid rain' },
        { pic: 'sourSea', text: 'The sea gets warm and sour' }, { pic: 'shell', text: 'Shells dissolve, the deep loses its oxygen' }, { pic: 'dying', text: 'Most life dies' }],
      chainNote: 'Many scientists think this is how it happened. Today CO₂ from burning coal and oil is making the sea a little more sour too.',
      why: 'The end-Permian extinction: huge volcanoes in Siberia warm the climate and make the sea sour and short of oxygen.',
      fact: 'In the Great Dying about 8 or 9 of every 10 kinds of sea animals died out: the worst extinction ever.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 21, o2Need: { 4: 23, 5: 25 }, co2Start: 2,
    // session 12c (spec/chapter3.md › 7.2): the CO₂ bar's floor and the fire weeks from FIRE_RISK_O2 (sim/air.js)
    // `co2PerSugar`: the bar falls slower than chapter 2's (from 2 to the floor over the chapter); `o2Rot`: the share of
    // the O₂ above o2Start that dead plants rot away each week (without a bog the air rises slower and levels off)
    co2Min: 1, co2PerSugar: 0.0015, o2Rot: 0.05, fire: true,
    boss: 'greatInostrancevia',
    hunters: [{ u: 'orthacanthus', n: 6, notFor: ['flora'] }, { u: 'varanops', n: 8, notFor: ['flora'] },
      { u: 'meganeura', n: 4, notFor: ['micro', 'flora'] }, { u: 'edaphosaurus', n: 6, for: ['flora'] }],
    kingdoms: ['arthropods', 'sea', 'micro', 'flora'],
    start: { stock: { C: 90, N: 25, P: 6, sugar: 30, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, meadow: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 2, known: ['glucose', 'glycine', 'nucleotide', 'water', 'cellulose', 'lignin'], mol: 'boneMineral' },
    opens: { incubator: { centre: 1 } },
    // session 12g (docs/balance.md › Session 12g): the Incubator at chapter 2's price — at 120 C the second Leader hatched
    // on day 14–17 and the decent bot won no Medium game but Flora's
    prices: { incubator: [{ sugar: 20, C: 60 }] }
  },
  // session 13a (spec/chapter4.md › 10.3, the owner's decisions of section 2 as recommended): the data and the frame.
  // Two pulses: "The Long Rain" (the Carnian Pluvial Episode: the salt flat of the Lake Basin becomes a lake) and "The
  // volcanoes of the rift" (the end-Triassic: lava fills the Rift Valley and the capital is lost — `capitalCounts` off —,
  // the Tethys dies, the lake turns sour, the Upland dries, the deep loses its oxygen). `monsoon` (new, read from
  // session 13c): the weather of each week by difficulty, 'wet' or 'dry'. Not yet, as 12a did for chapter 3: the atlas
  // cards of the catastrophe and its pulses (`card`: longRain, endTriassic, session 13f), the shows `rain` and the
  // picture `fernSpike` (13e; until then the plain front and picture), `unitCosts` and `hunterCount` (13g, if the bot
  // asks). Session 13b: the Reptiles are the fifth kingdom of `kingdoms` (chapterKingdoms(4) offers all five). The capital stands in
  // the rift, a meeting place, so both realms of the start army stand there (no `harbour`).
  // Session 13e (spec/chapter4.md › 10, decision 10): the capital is lost at the end with the rift, as chapter 1's was
  // (`capitalCounts` off, and no `capitalSafeUntilEnd`: pulse 1 does not touch the rift, and chapter 3's rules of a home
  // that stands — its hints, its quest — are not this chapter's); a town counts like any settlement. `dead` (new): the
  // words of a biome that dies (the threat card's "dies: …", the fate's "… : nobody survived", the survival list's "At
  // the end: your capital (lava)"). Pulse 1's sign is 🌊 (the flood), not the monsoon's 🌧 of the HUD's weather chip;
  // `drowns` (new): the blueprints on the tiles it floods are lost (the salt); `haze` (new): the way the volcanoes' haze
  // moves (east here; west by default, chapter 3). The shows `rain` and `volcano` with lava along the rift, the chain's
  // `fernSpike` picture: render/adventure.js, ui/results.js.
  4: {
    name: 'Dawn of the Reptiles', era: [252, 201], eraName: 'Triassic', map: 'ch4', realms: true,
    monsoon: { easy: ['wet', 'dry', 'wet', 'dry', 'wet', 'wet', 'dry', 'wet', 'dry', 'wet'],
      medium: ['wet', 'dry', 'dry', 'wet', 'wet', 'dry', 'dry', 'dry'], hard: ['wet', 'dry', 'dry', 'dry', 'wet', 'dry', 'dry', 'dry'] },
    cat: {
      // (session 13f: the atlas cards of the catastrophe and its pulses, `card`: longRain, endTriassic — data/atlas.js)
      name: 'Triassic extinction', icon: '🔥', deadPassable: true, capitalCounts: false, card: 'endTriassic',
      dead: { rift: { will: 'dies: lava covers it', did: 'Lava covered the valley', short: 'lava' },
        tethys: { will: 'dies: the sea turns sour, its reefs dissolve', did: 'The sea turned sour and its reefs dissolved', short: 'sour sea' } },
      days: { easy: 64, medium: 50, hard: 50 },
      // (the final state of every biome where life can be at the end: the desert, the Polar Forest and the Boreal Sea
      // do not change, the refuges of 5.2)
      changes: { rift: null, lakeBasin: ['water', 'acid'], desert: ['land', 'drought'], upland4: ['land', 'drought'], polar4: ['land', 'cold'],
        tethys: null, boreal: ['water', 'cold'], panthalassa: ['water', 'depth', 'stagnant'] },
      pulses: [
        { name: 'The Long Rain', icon: '🌊', days: { easy: 36, medium: 29, hard: 29 }, changes: { lakeBasin: ['water'] }, wilds: true, drowns: true,
          banner: 'It rains and rains. The salt flat becomes a lake.', card: 'longRain', show: 'rain', from: { x: 1, y: 14 } },
        { name: 'The volcanoes of the rift', icon: '🔥', days: { easy: 64, medium: 50, hard: 50 },
          changes: { rift: null, lakeBasin: ['water', 'acid'], tethys: null, upland4: ['land', 'drought'], panthalassa: ['water', 'depth', 'stagnant'] },
          banner: 'The Earth cracked open. Lava, heat and acid rain!', card: 'endTriassic', show: 'volcano', glow: true, haze: 'east', from: { x: 15, y: 20 }, co2: 10 }
      ],
      chainTitle: 'Why so much life died',
      chain: [{ pic: 'volcano', text: 'Volcanoes erupt in the rift' }, { pic: 'gas', text: 'CO₂ and SO₂ fill the air' },
        { pic: 'heat', text: 'Short cold winters, then heat and acid rain' }, { pic: 'sourSea', text: 'Lakes and the shallow sea get sour' },
        { pic: 'fernSpike', text: 'Forests burn, ferns come back first' }, { pic: 'dying', text: 'Most life dies; the dinosaurs take over' }],
      chainNote: 'Many scientists think this is how it happened. Acid rain made Swedish lakes sour too, 50 years ago.',
      capitalTip: 'Lava covered your home in the rift. Build homes far from the rift in time, with {n} creatures that can live there at the end.',
      why: 'The end-Triassic extinction: huge volcanoes where Pangaea split made the world hot and the lakes and the sea sour.',
      fact: 'About three of every four kinds of living things died out. The dinosaurs survived and took over the world.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 17, o2Need: { 4: 18, 5: 19 }, o2Rot: 0.05, co2Start: 5, co2Min: 1, co2PerSugar: 0.0015,
    boss: 'greatPostosuchus',
    hunters: [{ u: 'hybodus', n: 6, notFor: ['flora'] }, { u: 'cynognathus', n: 6, notFor: ['flora'] },
      { u: 'coelophysis', n: 8, notFor: ['reptiles', 'flora'] }, { u: 'placerias', n: 6, for: ['flora'] }],
    kingdoms: ['arthropods', 'sea', 'micro', 'flora', 'reptiles'],
    start: { stock: { C: 90, N: 25, P: 6, sugar: 35, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, meadow: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 3, known: ['glucose', 'glycine', 'nucleotide', 'water', 'cellulose', 'lignin', 'starch'], mol: 'cysteine' },
    opens: { incubator: { centre: 1 } },
    prices: { incubator: [{ sugar: 20, C: 60 }] }
  },
  // session 14a (spec/chapter5.md › 10.3, the owner's decisions of section 2 as recommended): the data and the frame.
  // Two events in three steps: pulse 1 "The High Sea" (the Lowland, the land bridge, becomes sea: the land splits in
  // two), pulse 2 "The asteroid" (the impact: the Reef Shelf dies where it falls, Light falls) and the end "The dark
  // winter" (🌑 Dark on every biome with light; the Deep was dark already). The capital counts (`capitalCounts`, as
  // chapter 2): its Delta lives on with SETTLE_MIN creatures of its garrison that tolerate 🌑. New fields, data only
  // until their sessions: `light` (the planet's Light at the start, %; a pulse's `light` by difficulty — read from
  // session 14c), `starve` (the wild food chain starves link by link after the impact, never the player's stacks:
  // 14c/14e), the shows `impact` and `dark` (14e; until then the plain front) and the chain's pictures asteroid, dust,
  // noSugar, starve, burrow (14e; until then the plain picture). The atlas cards of the catastrophe and its pulses
  // (`card`: highSea, asteroidCard, darkWinter — session 14f, data/atlas.js). Not yet, as 13a did: `unitCosts` and `hunterCount`
  // (14g, if the bot asks). The capital stands in the Delta, a meeting place, so both realms of the start army stand
  // there (no `harbour`). `cat.changes` names every biome where life can be at the end, also the Deep that does not
  // change (data-check's reach table takes the biomes that stay from its keys).
  5: {
    name: 'Age of Dinosaurs', era: [201, 66], eraName: 'Jurassic – Cretaceous', map: 'ch5', realms: true,
    light: 100,
    // the biomes of the capital's side, reached without the drift rafts after pulse 1 (spec › 5.2; data-check asks
    // every kingdom to reach at least three of them, the 13g lesson)
    homeSide: ['delta', 'conifer5', 'polar5', 'chalkSea', 'polarSea'],
    cat: {
      name: 'Cretaceous extinction', icon: '🌑', deadPassable: true, capitalCounts: true, card: 'darkWinter',
      dead: { shelf5: { will: 'dies: the asteroid falls here', did: 'The asteroid fell here', short: 'crater' } },
      days: { easy: 64, medium: 50, hard: 50 },
      // the final state of every biome where life can be at the end (the 12a / 13a rule): 🌑 on every lit one
      changes: { delta: ['dark'], conifer5: ['land', 'dark'], polar5: ['land', 'cold', 'dark'], gondwana: ['land', 'drought', 'dark'],
        lowland: ['water', 'dark'], chalkSea: ['water', 'dark'], polarSea: ['water', 'cold', 'dark'], shelf5: null, deep5: ['water', 'depth'] },
      pulses: [
        { name: 'The High Sea', icon: '🌊', days: { easy: 36, medium: 29, hard: 29 }, changes: { lowland: ['water'] }, wilds: true, drowns: true, card: 'highSea',
          banner: 'The sea rises. The bridge between the continents is gone.', show: 'rain', from: { x: 18, y: 14 } },
        { name: 'The asteroid', icon: '💥', days: { easy: 57, medium: 43, hard: 43 }, changes: { shelf5: null }, wilds: true,
          light: { easy: 10, medium: 5, hard: 0 }, co2: 5, starve: [{ after: 1, links: [1, 2] }, { after: 3, links: [3, 4] }], card: 'asteroidCard',
          banner: 'A rock from space hit the sea. Dust and smoke hide the sun.', show: 'impact', glow: true, from: { x: 6, y: 25 } },
        { name: 'The dark winter', icon: '🌑', days: { easy: 64, medium: 50, hard: 50 },
          changes: { delta: ['dark'], conifer5: ['land', 'dark'], polar5: ['land', 'cold', 'dark'], gondwana: ['land', 'drought', 'dark'],
            lowland: ['water', 'dark'], chalkSea: ['water', 'dark'], polarSea: ['water', 'cold', 'dark'] },
          banner: 'No light reaches the ground for months. Nothing grows.', show: 'dark' }
      ],
      chainTitle: 'Why so much life died',
      chain: [{ pic: 'asteroid', text: 'An asteroid hits the Earth' }, { pic: 'dust', text: 'Dust and smoke hide the sun' },
        { pic: 'noSugar', text: 'Plants and plankton stop making sugar' }, { pic: 'starve', text: 'Plant eaters starve, then hunters' },
        { pic: 'burrow', text: 'Eaters of the dead, seeds and the small in burrows live on' }, { pic: 'fernSpike', text: 'Ferns come back first; birds and mammals take the world' }],
      chainNote: 'Most scientists think this is how it happened. Some think the volcanoes of India helped. Scientists from Uppsala found that the asteroid fell in spring.',
      capitalTip: 'In the dark your home kept only creatures that need fresh food. Put {n} that eat dead things, sleep as seeds or eggs, or hide underground into its garrison.',
      why: 'An asteroid hit the Earth. Dust and smoke hid the sun, and without light plants could not make food.',
      fact: 'About three of every four kinds of living things died out, all the dinosaurs but the birds among them.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 21, o2Need: { 4: 22, 5: 23 }, o2Rot: 0.05, co2Start: 4, co2Min: 1, co2PerSugar: 0.0015,
    boss: 'greatTyrannosaurus',
    hunters: [{ u: 'cretoxyrhina', n: 5, notFor: ['flora'] }, { u: 'velociraptor', n: 6, notFor: ['flora'] },
      { u: 'quetzalcoatlus', n: 3, notFor: ['micro', 'flora'] }, { u: 'triceratops', n: 5, for: ['flora'] }],
    kingdoms: ['arthropods', 'sea', 'micro', 'flora', 'reptiles'],
    start: { stock: { C: 90, N: 30, P: 6, sugar: 35, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, meadow: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 4, known: ['glucose', 'glycine', 'nucleotide', 'water', 'cellulose', 'lignin', 'starch', 'wax'], mol: 'vitaminD' },
    opens: { incubator: { centre: 1 } },
    prices: { incubator: [{ sugar: 20, C: 60 }] }
  },
  // session 16a (spec/chapter6.md › 10.3, the owner's decisions of section 2 as recommended): the data and the frame. The
  // ice age in three steps: pulse 1 "The Great Cooling" (Antarctica dies under its ice sheet, the Savanna and the Prairie
  // dry, the Amber Forest gets ❄), pulse 2 "The sea falls" (the Shallow Shelf becomes land — the land bridge —, the
  // Coastal Sea gets ❄) and the end "The Last Glacial Maximum" (🧊 Hard frost on the Lake Forest, the Steppe, the Shelf
  // and the Polar Sea; the Amber Forest dies under the ice sheet over Scandinavia). New pulse fields: `dies` (the biomes
  // that die at the pulse: the loop under CHAPTERS writes them into its `changes` as null, so every reader sees a dead
  // biome as before), `dries` (the biomes it turns from water to land, as `changes` says: water stacks there die or move
  // off, sim/chapter.js keeps the list in the pulse's record for the window of session 16e) and `temp` (the planet's
  // Temperature after it, °C, with the chapter's `temp` at the start: data only until the chip of session 16c). A dead
  // biome is a wall of ice (`deadPassable: false`). The capital counts (`capitalCounts`, `capitalSafeUntilEnd`): the Lake
  // Forest lives on with SETTLE_MIN creatures of its garrison that tolerate 🧊. The shows `iceSouth`, `seaFalls` and
  // `iceSheet` fall back to the plain ice front, the chain's pictures to the plain picture, until 16e; the atlas cards of
  // the catastrophe and its pulses come in 16f; the Mammals (`warm`) join `kingdoms` in 16b; `unitCosts`, `hunterCount`
  // and `nFor` in 16g if the bot asks. The capital stands on the coast, a harbour (data/maps/ch6.js).
  6: {
    name: 'Age of Mammals', era: [66, 0], eraName: 'Cenozoic', map: 'ch6', realms: true,
    temp: 27,
    // the biomes of the home side (spec › 5.2: all but the Prairie, the far side); data-check asks every kingdom to
    // reach at least three of them
    homeSide: ['lakeForest', 'steppe', 'savanna', 'rainforest', 'shelf6', 'coast6', 'polar6', 'deep6'],
    cat: {
      name: 'Ice Age', icon: '🧊', deadPassable: false, capitalCounts: true, capitalSafeUntilEnd: true, card: 'iceAgeCard',
      dead: { antarctica: { will: 'dies: the ice sheet covers it', did: 'The ice sheet covered it', short: 'ice sheet' },
        scandia: { will: 'dies: the ice sheet covers it', did: 'The ice sheet covered it', short: 'ice sheet' } },
      days: { easy: 64, medium: 50, hard: 50 },
      // the final state of every biome where life can be at the end (the 12a / 13a rule), the Rainforest and the Deep
      // that do not change too (data-check's reach table takes the biomes that stay from its keys)
      changes: { lakeForest: ['land', 'severeCold'], scandia: null, steppe: ['land', 'severeCold'], savanna: ['land', 'drought'], rainforest: ['land'],
        antarctica: null, shelf6: ['land', 'severeCold'], prairie: ['land', 'drought'], coast6: ['water', 'cold'], polar6: ['water', 'severeCold'], deep6: ['water', 'depth'] },
      pulses: [
        { name: 'The Great Cooling', icon: '❄', days: { easy: 36, medium: 29, hard: 29 }, changes: { savanna: ['land', 'drought'], prairie: ['land', 'drought'], scandia: ['land', 'cold'] },
          dies: ['antarctica'], wilds: true, co2: 2.5, temp: 20, card: 'greatCooling',
          banner: 'The Earth cools. Ice covers Antarctica, and grass takes the place of the forests.', show: 'iceSouth', from: { x: 18, y: 25 } },
        { name: 'The sea falls', icon: '🌊', days: { easy: 57, medium: 43, hard: 43 }, changes: { coast6: ['water', 'cold'], shelf6: ['land'] },
          dries: ['shelf6'], wilds: true, co2: 1.4, temp: 16, card: 'seaFallsCard',
          banner: 'Water is locked in the ice and the sea falls 120 m. Now you can walk to America.', show: 'seaFalls', from: { x: 31, y: 4 } },
        { name: 'The Last Glacial Maximum', icon: '🧊', days: { easy: 64, medium: 50, hard: 50 },
          changes: { lakeForest: ['land', 'severeCold'], steppe: ['land', 'severeCold'], shelf6: ['land', 'severeCold'], polar6: ['water', 'severeCold'] },
          dies: ['scandia'], co2: 0.65, temp: 9,
          banner: 'The ice sheet covers Scandinavia. Hard frost lies on the north.', show: 'iceSheet', from: { x: 8, y: 2 } }
      ],
      // (session 16e: the dead biomes are drawn as an ice sheet, render/adventure.js; the chain has eight pictures in
      // CHAIN_ART, ui/results.js: the feedback "colder still" and the land bridges, spec › 10.2)
      deadLook: 'ice',
      chainTitle: 'Why the ice came',
      chain: [{ pic: 'co2Falls', text: 'CO₂ in the air falls' }, { pic: 'cools', text: 'The Earth cools' }, { pic: 'snowStays', text: 'Snow stays through the summer' },
        { pic: 'albedo', text: 'White ice sends the sunlight back' }, { pic: 'colder', text: 'So it gets colder still' }, { pic: 'iceSheets', text: 'Ice sheets grow, the sea falls' },
        { pic: 'bridges', text: 'Land bridges open between the continents' },
        { pic: 'furLives', text: 'Fur, feathers, fat, antifreeze and sleep live on in the north' }],
      chainNote: 'The giants (mammoths, woolly rhinos, cave bears) lived through the cold. They died out when the ice melted. Scientists argue why: the fast warming, people\'s hunting, or both.',
      capitalTip: 'In the hard frost your home kept only creatures that need warmth. Put {n} that stand 🧊 hard frost into its garrison: fur, feathers, blubber, antifreeze or sleep.',
      why: 'The ice age: the CO₂ in the air fell, the Earth cooled, and ice sheets covered the north.',
      fact: 'At the coldest time of the last ice age the ice over Sweden was about 3 km thick, and the sea was 120 m lower than today.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 21, o2Need: { 4: 22, 5: 23 }, o2Rot: 0.05, co2Start: 4, co2Min: 0.5, co2PerSugar: 0.0015,
    boss: 'greatSmilodon',
    // (session 16d, as 13a kept the Coelophysis hunters off the Reptiles: the cave lion and Homotherium, kin of the
    // Mammals, do not hunt them (`notFor`); the terror bird Titanis, which came to North America over the Panama bridge
    // and hunted its mammals, hunts the Mammals instead, so they meet a land hunter as every kingdom does)
    hunters: [{ u: 'orca', n: 3, notFor: ['flora'] }, { u: 'caveLion', n: 5, notFor: ['flora', 'warm'] },
      { u: 'homotherium', n: 4, notFor: ['micro', 'flora', 'warm'] }, { u: 'steppeBison', n: 5, for: ['flora'] }, { u: 'titanis', n: 2, for: ['warm'] }],
    // session 16b: the Mammals (`warm`) are the sixth kingdom (chapterKingdoms(6) offers all six; chapters 1–5 do not)
    kingdoms: ['arthropods', 'sea', 'micro', 'flora', 'reptiles', 'warm'],
    // chapter 5's start and buildings plus 5 Sugar (decision 17: warm blood eats from day 1)
    start: { stock: { C: 90, N: 30, P: 6, sugar: 40, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, meadow: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 5, known: ['glucose', 'glycine', 'nucleotide', 'water', 'cellulose', 'lignin', 'starch', 'wax'], mol: 'collagen' },
    opens: { incubator: { centre: 1 } },
    prices: { incubator: [{ sugar: 20, C: 60 }] }
  }
};
// session 16a: a pulse's `dies` (chapter 6) is written into its `changes` as null (the biome dies there), so the code
// that reads `changes` (sim/habitat.js condStage, the tools) sees it as every dead biome before
for (const ch of Object.values(CHAPTERS)) for (const p of ch.cat.pulses || []) for (const b of p.dies || []) p.changes[b] = null;

// the hand-made maps by id (CHAPTERS[n].map)
const MAPS = { ch1: MAP_CH1, ch2: MAP_CH2, ch3: MAP_CH3, ch4: MAP_CH4, ch5: MAP_CH5, ch6: MAP_CH6 };

// the six eras of the campaign for the Earth screen (spec/world.md › Eras): the chapter, its name, the era, the
// catastrophe at its end and its sign, and what life settles there (the globe fills with it). Only chapter 1 is in
// the prototype (CHAPTERS above); the others are shown as grey one-liners "comes later".
// (session 16i: `globe` — the kingdom whose colour fills this era's place on the globe, so the whole globe shows all six
// kingdoms: the seas the Sea Dwellers, the coasts the first land animals (Arthropods), the forests Flora, the deserts the
// Microworld's desert crust, the continents the dinosaurs (Reptiles), the poles the Mammals; ui/finale.js, ui/results.js)
const ERAS = [
  { n: 1, name: 'First Seas', era: 'Cambrian – Ordovician', cat: 'Ordovician glaciation', icon: '❄', life: 'the seas', globe: 'sea' },
  { n: 2, name: 'Onto Land', era: 'Silurian – Devonian', cat: 'Late Devonian extinction', icon: '🌊', life: 'the coasts', globe: 'arthropods' },
  { n: 3, name: 'Forests and Giants', era: 'Carboniferous – Permian', cat: 'Permian extinction', icon: '🌋', life: 'the forests', globe: 'flora' },
  { n: 4, name: 'Dawn of the Reptiles', era: 'Triassic', cat: 'Triassic extinction', icon: '🔥', life: 'the deserts', globe: 'micro' },
  { n: 5, name: 'Age of Dinosaurs', era: 'Jurassic – Cretaceous', cat: 'the asteroid', icon: '💥', life: 'the continents', globe: 'reptiles' },
  { n: 6, name: 'Age of Mammals', era: 'Cenozoic', cat: 'the ice age', icon: '🧊', life: 'the poles', globe: 'warm' }
];
