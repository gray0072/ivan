'use strict';

// Kingdoms of Life — the mentor's stage hints (spec/learning.md › Tutorial in chapter 1, docs/game-ui.md rule 14), the
// same for all four mentors. A hint is at most two short sentences for a 10-year-old. `pop`: a queued pop-up of its own
// (one window at a time) with an optional button that leads to the place of the act (`btn`, done by ui/mentor.js);
// `inline`: a line with the mentor's portrait at the top of the window it belongs to (the battle's confirm card, the
// week's pop-up…), so it never opens a second window. {params} are filled from the data by ui/mentor.js — never a
// typed number. A hint shows in every new game and counts as seen (G.hints) only after HINT_READ_MS on screen; all
// can be switched off in the menu. `TUTORIAL` is the next-step line (session 9a: up to the first settlement, then the count of
// biomes): the first step not done and not skipped is pointed at (an arrow on the map or a glowing button) and its line leads to the place.
// Used by ui/mentor.js; the texts are checked for Russian by tools/data-check.js.

const HINTS = {
  welcome: { kind: 'pop', btn: 'Assemble glucose',
    text: 'Life is chemistry: atoms make molecules, and molecules make creatures. Let us start with glucose, the sugar of life!' },
  firstBlueprint: { kind: 'inline',
    text: 'A blueprint shows how atoms join into a molecule. Put each ball in its place, like a model kit.' },
  capital: { kind: 'pop', btn: 'Threat map',
    text: 'Your capital is in the {biome}. In {n} days the {cat} comes and it vanishes: settle places that stay!' },
  firstBattle: { kind: 'inline',
    text: 'A battle! The forecast shows your chances. Win, and what the neutral guards is yours.' },
  firstShortage: { kind: 'pop', btn: 'Show the way',
    text: 'The {b} ran short of {atoms} last night. Capture more sources, or trade at the Metabolism Exchange.' },
  firstHunter: { kind: 'inline',
    text: 'Hunters roam the sea now. The red arrow shows where each one swims tonight: step aside, or beat it.' },
  firstMutation: { kind: 'inline',
    text: 'A mutation is a random change in a gene. Nobody chooses it: the environment decides who survives.' },
  firstEvolve: { kind: 'inline',
    text: 'Only new creatures change, never the old ones. Pick the variant that lets them live where you need them.' },
  firstSettle: { kind: 'inline',
    text: 'Only settlements keep life through the {cat}. Leave creatures that can live here after it, too.' },
  midCheck: { kind: 'pop', btn: 'Will survive',
    text: 'Half the time before the {cat} is gone, and life would stay in only {will} of {k} biomes. Start more settlements!' },
  catWarn7: { kind: 'pop', btn: 'Will survive',
    text: 'The {cat} comes in {n} days! Only creatures that can live in the new conditions survive: life stays in {will} of {k} biomes.' },
  catWarn1: { kind: 'pop', btn: 'Will survive',
    text: 'Tomorrow the {cat} comes. Life goes on only in the settlements that can live through it.' },
  // session 8b (tools/mistakes-check.js): the mistakes that cost a chapter, said when they are seen
  assembleBp: { kind: 'pop', btn: 'Assemble',
    text: 'You have the {mol} blueprint and its atoms. Assemble it: it opens the {b}.' },
  centre: { kind: 'pop', btn: 'Colony Centre',
    text: 'Raise the Colony Centre: it gives more carbon every day, and every building is made of carbon.' },
  sugarFloor: { kind: 'pop', btn: 'Algae Garden',
    text: 'Only {n} Sugar left, and no Algae Garden yet! Build it first: it makes new Sugar every night.' },
  // session 10d: the first piece of the fossil map
  firstFossil: { kind: 'pop', btn: 'Fossil map',
    text: 'Each fossil you study uncovers a piece of the fossil map. Study {n}, and it shows where a whole fossil bed lies hidden!' },
  resultLoss: { kind: 'inline',
    text: 'Do not give up! See what was missing below, and try again from the start of a week.' },
  // ── session 11f: chapter 2 "Onto Land" (spec/chapter2.md › 12.3): the welcome, the capital on day 3, and one hint at
  // the first time of each new thing of the two realms (ui/mentor.js says them on the game's events) ──
  welcome2: { kind: 'pop', btn: 'Leader Incubator',
    text: 'Now there are two worlds: water and land. A fish cannot walk and a millipede cannot swim, so you need two armies.' },
  capital2: { kind: 'pop', btn: 'Threat map',
    text: 'The sea will lose its oxygen. Your home on the coast lives on only if air-breathers guard it.' },
  firstRealm: { kind: 'pop', btn: 'Show the way',
    text: 'Every creature breathes either water or air. An army goes only where all of its creatures can breathe.' },
  firstMixed: { kind: 'pop', btn: 'Leader card',
    text: 'This army has water and land creatures. It can only go where water and land meet: the coast and the fords.' },
  firstFord: { kind: 'pop',
    text: 'A ford is a shallow place in the river. Land armies cross the river here, and water armies swim through.' },
  landWater: { kind: 'pop', btn: 'Open the colony',
    text: 'On land water is not free. Each Sugar of the Plant Meadow needs 1 Water, and Roots bring more.' },
  firstAmphibious: { kind: 'pop', btn: 'Leader card',
    text: '{unit} lives in water and on land! An army of them can go everywhere.' },
  // session 11f: the first pulse of chapter 2's catastrophe (sim/chapter.js pulse): a week before it, a colony it kills, and after it
  pulseWarn: { kind: 'pop', btn: 'Threat map',
    text: 'In {n} days the first pulse comes: the Great Reef dies and the Shelf Sea gets stagnant water, with little oxygen.' },
  pulseRisk: { kind: 'pop', btn: 'Open the colony',
    text: 'Your colony in the {biome} will not live through the first pulse. Bring creatures that can live in stagnant water, or settle somewhere else.' },
  pulse1: { kind: 'pop', btn: 'Threat map',
    text: 'The first pulse came: the reef is dead, and the Algae Gardens make half the Sugar. The Plant Meadow on land does not need the sea.' },
  // session 12e: chapter 3's first pulse, the swamp dries (spec/chapter3.md › 10.1): from day 3 the home, a week and a
  // day before it, the home's creatures and a colony it takes, and after it (the capital stands until the end)
  capital3: { kind: 'pop', btn: 'Show the way',
    text: 'The swamp will dry. Your home needs animals that lay eggs with shells, or plants with seeds.' },
  pulseWarn3: { kind: 'pop', btn: 'Threat map',
    text: 'In {n} days the swamp dries and the great forest breaks apart. Only creatures that live where it is dry stay alive there.' },
  pulseNear3: { kind: 'pop', btn: 'Threat map',
    text: 'Tomorrow the swamp dries! Creatures of wet places in the swamp will die.' },
  homeDry3: { kind: 'pop', btn: 'Show the way',
    text: '{have} creatures in your home need wet places: they die when the swamp dries. Put egg-layers or seed plants into its garrison.' },
  pulseRisk3: { kind: 'pop', btn: 'Open the colony',
    text: 'Your colony in the {biome} will not live through the first pulse. Bring creatures that live where it is dry, or settle somewhere else.' },
  pulse1Dry: { kind: 'pop', btn: 'Show the way',
    text: 'The swamp is dry now. Your home stands until the end, but then it needs {n} creatures that live where it is dry.' },
  // session 12f: chapter 3's welcome and one hint at the first time of each new thing (spec/chapter3.md › 12.3; ui/mentor.js)
  welcome3: { kind: 'pop', btn: 'Air of the planet',
    text: 'The air is richer in oxygen than ever, and the giants grow. But the swamp will dry: your home needs creatures that live where it is dry.' },
  peatChoice: { kind: 'pop', btn: 'Open the colony',
    text: 'The Peat Bog buries carbon you could build with. Less carbon now, more oxygen for the giants. You can pause it on its card.' },
  fireWeek3: { kind: 'pop', btn: 'Show on the map',
    text: 'So much oxygen that plants burn easily! A fire is coming next week: move your Leaders out of the marked patch, or pause the Peat Bogs.' },
  firstFlyer: { kind: 'pop', btn: 'Leader card',
    text: '{unit} can fly! An army of only flyers crosses rivers, but it never stops over the water.' },
  floraBattle: { kind: 'inline',
    text: 'Plants are slow, and rooted ones never move. Let the enemy come to them, and keep them alive with Thick Bark and Regrow.' },
  forestGrows: { kind: 'pop', btn: 'Show on the map',
    text: 'The forest grows! Each week a colony of Flora turns one tile round it into forest, and Flora moves fast there.' },
  town3: { kind: 'pop', btn: 'Open the town',
    text: 'Your settlement is a town now! Its Nests hire creatures too, so it can keep its own garrison when the swamp dries.' },
  // session 13e: chapter 4 (spec/chapter4.md › 10.1, decision 10): from day 3 the home in the rift that lava covers at
  // the end, a week and a day before the Long Rain, a colony it takes, and after it the new lake
  rift4: { kind: 'pop', btn: 'Show the way',
    text: 'This valley is where the Earth will crack open. Your home will not last: find a second home far from the rift.' },
  pulseWarn4: { kind: 'pop', btn: 'Threat map',
    text: 'In {n} days the Long Rain comes: the salt flat becomes a lake. Land creatures there will die.' },
  pulseNear4: { kind: 'pop', btn: 'Threat map',
    text: 'Tomorrow the salt flat floods! Land creatures on it will die.' },
  pulseRisk4: { kind: 'pop', btn: 'Open the colony',
    text: 'Your colony in the {biome} will not live through the Long Rain. Bring creatures that can live in water, or settle somewhere else.' },
  pulse1Rain4: { kind: 'pop', btn: 'Threat map',
    text: 'The salt flat is a lake now: water creatures can settle it. At the end acid rain makes it sour, so they must tolerate ⚗ acidic water.' },
  // session 14e: chapter 5 (spec/chapter5.md › 10.1, 12.3): from day 3 the dark winter of the end, a week and a day
  // before the High Sea, a colony it takes, after it the far side only by raft; a week and a day before the asteroid
  // and a colony on the Reef Shelf
  dark5: { kind: 'pop', btn: 'Will survive',
    text: 'At the end a dark winter comes: only creatures that eat dead things, sleep as seeds or eggs, or hide underground will live. Look for 🌑 on their cards.' },
  bridge5: { kind: 'pop', btn: 'Threat map',
    text: 'In {n} days the sea rises and floods the Lowland. Land creatures there will die, and the land way south closes: cross now or stay.' },
  pulseNear5: { kind: 'pop', btn: 'Threat map',
    text: 'Tomorrow the sea floods the Lowland! Land creatures on it will die.' },
  pulseRisk5: { kind: 'pop', btn: 'Open the colony',
    text: 'Your colony in the {biome} will not live through the High Sea. Bring creatures that can live in water, or settle somewhere else.' },
  pulse1Sea5: { kind: 'pop', btn: 'Threat map',
    text: 'The Lowland is sea now: water creatures can settle it. The far south is reached only by the drift raft, by water or by flyers.' },
  impactWarn5: { kind: 'pop', btn: 'Light',
    text: 'In {n} days the asteroid falls. Dust hides the sun, and plants make almost no Sugar: keep Sugar for creatures that live in the dark.' },
  impactNear5: { kind: 'pop', btn: 'Threat map',
    text: 'Tomorrow the asteroid falls! The Reef Shelf dies, and the sky goes dark.' },
  impactRisk5: { kind: 'pop', btn: 'Open the colony',
    text: 'Your colony in the {biome} will not live through the asteroid: it falls there. Settle somewhere else.' },
  // session 14f: chapter 5's welcome (with the Light card), the first starving of the dark week and the home short of 🌑
  // creatures in week 5 (spec/chapter5.md › 12.3; the warnings dark5, bridge5, pulseNear5 and impact*5 are 14e's above)
  welcome5: { kind: 'pop', btn: 'Light',
    text: 'The dinosaurs rule a warm world. All food starts with light: plants make sugar in the sun. Watch the Light chip.' },
  starve5: { kind: 'pop', btn: 'Will survive',
    text: 'The food chain falls from the bottom: no light, no plants, no plant eaters. The wild groups that starve leave their places free.' },
  capital5: { kind: 'pop', btn: 'Show the way',
    text: 'Your home has only {have} of {n} creatures that live in the dark. In the dark winter it dies without them: look for 🌑.' },
  // session 16c: tonight's Sugar will not feed the warm-blooded creatures (ui/climate.js hintCheck; the way: the Sugar
  // building of the capital, else the stock card)
  warmHungry: { kind: 'pop', btn: 'Show the way',
    text: 'Warm blood burns Sugar every night, and tonight there is not enough for {list}. Hungry creatures fight with −{a} Attack: make more Sugar.' },
  // session 16e: chapter 6's warnings (spec/chapter6.md › 10.1, 5.3; ui/mentor.js), as 14e's: from day 3 the hard frost
  // of the end; a week and a day before the Great Cooling (Antarctica freezes) and a colony it takes; a week and a day
  // before the sea falls (the Shallow Shelf becomes land) and a colony it takes; after it the land bridge; a week before
  // the end a capital short of 🧊 creatures
  ice6: { kind: 'pop', btn: 'Will survive',
    text: 'At the end the ice age comes: hard frost 🧊 on the north, and an ice sheet over Scandinavia. Only creatures with 🧊 on their card live there: fur, feathers, fat, antifreeze or sleep.' },
  coolWarn6: { kind: 'pop', btn: 'Threat map',
    text: 'In {n} days the Earth cools and ice covers Antarctica: nothing will live there. Take your armies and settlers away from it.' },
  coolNear6: { kind: 'pop', btn: 'Threat map',
    text: 'Tomorrow ice covers Antarctica! An army there will be pushed off, and a colony there dies.' },
  coolRisk6: { kind: 'pop', btn: 'Open the colony',
    text: 'Your colony in the {biome} will not live through the Great Cooling: the ice covers it. Settle somewhere else.' },
  seaWarn6: { kind: 'pop', btn: 'Threat map',
    text: 'In {n} days the sea falls 120 m and the Shallow Shelf becomes land. Sea creatures there will lose their home, and then a land army can walk to America.' },
  seaNear6: { kind: 'pop', btn: 'Threat map',
    text: 'Tomorrow the sea falls! The Shallow Shelf becomes land.' },
  seaRisk6: { kind: 'pop', btn: 'Open the colony',
    text: 'Your colony in the {biome} will not live when the sea falls: it becomes land. Bring land creatures to it, or settle somewhere else.' },
  bridge6: { kind: 'pop', btn: 'Show on the map',
    text: 'The Shallow Shelf is land now: a land bridge to America. The Master of the Era waits there in the Prairie.' },
  iceHome6: { kind: 'pop', btn: 'Open the colony',
    text: 'The ice comes in {n} days. Your capital counts only if {need} creatures that stand 🧊 guard it, and it has {have}.' },
  // session 16f: chapter 6's welcome (with the Temperature card), the first night the warm-blooded ate and the Mammals'
  // first battle (inline in the battle's card: Together); spec/chapter6.md › 12.3. The warnings ice6, cool*6, sea*6,
  // bridge6 and iceHome6 are 16e's above, not repeated.
  welcome6: { kind: 'pop', btn: 'Temperature',
    text: 'The Earth is hot now, but it will cool step by step. At the end ice covers the north: watch the Temperature chip.' },
  warmNight6: { kind: 'pop', btn: 'Show the way',
    text: 'Warm blood burns Sugar every night to keep the body warm: tonight {n} Sugar. Keep making Sugar, or your warm creatures go hungry.' },
  together6: { kind: 'inline',
    text: 'Mammals fight better side by side: each friend beside a stack gives +1 Attack and +1 Defence, up to +{max}.' },
  // session 13f: chapter 4's welcome (with the calendar) and one hint at the first time of each new thing (spec/chapter4.md
  // › 12.3; ui/mentor.js, the Reptiles' battle line in ui/battle.js)
  welcome4: { kind: 'pop', btn: 'Calendar',
    text: 'Pangaea is one huge, dry continent. Wet and dry weeks take turns: the calendar shows them all.' },
  dryWeek: { kind: 'pop', btn: 'Calendar',
    text: 'A dry week! Land Meadows make less Water, and armies on dry land are thirsty. Drink at a waterhole or wait for the rain.' },
  waterhole1: { kind: 'pop', btn: 'Show on the map',
    text: 'A waterhole! A Leader who drinks there is not thirsty for {n} days. Each Leader can drink once a week.' },
  bask1: { kind: 'inline',
    text: 'Reptiles warm up in the sun. Use Bask before a strike: +{att} Attack and +{speed} Speed.' },
  town4: { kind: 'pop', btn: 'Open the town',
    text: 'Your town stands far from the rift! It hires its own creatures, so life goes on when lava covers the capital.' },
  // session 11g2 (tools/mistakes-check.js --ch 2): two mistakes that lost chapter 2 with no word before, said two weeks
  // before the end (LATE_WARN_LEFT); the button leads to the way out (ui/mentor.js airGo, landGo)
  airHome: { kind: 'pop', btn: 'Show the way',
    text: 'Your capital has only {have} of {n} air-breathers in its garrison. When the sea loses its oxygen, the capital dies without them!' },
  noLand: { kind: 'pop', btn: 'Show the way',
    text: 'Life would stay in only {will} of {k} biomes, and you have no colony on land yet. Send a Leader with land creatures to the {land}.' }
};

// the tutorial's steps in order: the first one not done is the next step (ui/mentor.js knows how each is done and
// where it points)
const TUTORIAL = [
  { id: 'glucose', text: 'Assemble glucose' },
  { id: 'garden', text: 'Build the Algae Garden' },
  { id: 'lime', text: 'Capture the Limestone Rock' },
  { id: 'glycine', text: 'Pick up the glycine blueprint' },
  { id: 'asmGlycine', text: 'Assemble glycine' },
  { id: 'protein', text: 'Build the Protein Factory' },
  // session 9a: on to the first settlement
  { id: 'nitrogen', text: 'Capture the Upwelling: nitrogen for DNA' },
  { id: 'dnaBp', text: 'Win the DNA link blueprint' },
  { id: 'asmDna', text: 'Assemble the DNA link' },
  { id: 'genes', text: 'Build the Gene Vault' },
  { id: 'evolve', text: 'Open {unit} in the Evolution' },
  { id: 'hire', text: 'Hire {n} settlers: {unit}' },
  { id: 'settle', text: 'Swim to the {biome} and start a settlement' },
  { id: 'more', text: 'Now settle {k} biomes that stay: {will} of {k}' }
];

// session 11b: the start of chapter 2's goal line (spec/chapter2.md decision 14 and › 12.3): two realms need two
// armies, so the line asks early for the second Leader; session 11f: then on to the first colony on land, its Water,
// air-breathers at home (the coast will be dry land at the end) and the count of biomes, one of them on land
const TUTORIAL_CH2 = [
  { id: 'incubator', text: 'Build the Leader Incubator: one Leader for the sea, one for the land' },
  { id: 'leader2', text: 'Hatch the second Leader: one for the sea, one for the land' },
  { id: 'genes', text: 'Build the Gene Vault' },
  { id: 'silt', text: 'Capture the River Silt: phosphorus from the river' },
  { id: 'nitrogen', text: 'Capture the Upwelling: nitrogen for DNA' },
  { id: 'air', text: 'Get your first air-breathers: {unit}' },
  { id: 'cellulose', text: 'Pick up the cellulose blueprint: it opens the Plant Meadow' },
  { id: 'landHire', text: 'Hire {n} settlers for the land: {unit}' },
  { id: 'land', text: 'Found a colony on land in the {biome}' },
  { id: 'water', text: 'Assemble water: a gift from your mentor' },
  { id: 'meadow', text: 'Build the Plant Meadow in your land colony' },
  { id: 'roots', text: 'Build Roots: more Water for the Plant Meadow' },
  { id: 'home', text: 'Put {n} air-breathers into the capital\'s garrison: {have} of {n}' },
  { id: 'more2', text: 'Now settle {k} biomes that stay, one of them on land: {will} of {k}' }
];

// session 12f: chapter 3's goal line (spec/chapter3.md › 12.3): the Peat and the coal blueprint, then the egg or the seed
// home before the swamp dries (pulse 1; the Upwelling's nitrogen first: without it the Gene Vault stops on Easy), the second Leader, a second home on dry land and its Town Hall, the Cold Sea's
// acid before the end, and the count of biomes. The ids shared with chapter 2 (genes, incubator, leader2) are done the
// same way.
const TUTORIAL_CH3 = [
  { id: 'peat', text: 'Capture the Peat: carbon next to your home' },
  { id: 'coal', text: 'Pick up the coal blueprint: it opens the Peat Bog' },
  { id: 'genes', text: 'Build the Gene Vault' },
  { id: 'nitrogen', text: 'Capture the Upwelling: nitrogen for DNA' },
  { id: 'dry', text: 'Get creatures of dry land: {unit}' },
  { id: 'dryHome', text: 'Put {n} creatures of dry land into the capital\'s garrison: {have} of {n}' },
  { id: 'incubator', text: 'Build the Leader Incubator: one Leader for the sea, one for the land' },
  { id: 'leader2', text: 'Hatch the second Leader: one for the sea, one for the land' },
  { id: 'second', text: 'Build a second home in the {biome}: it will not dry' },
  { id: 'townHall', text: 'Build the Town Hall in the {biome}: a second home' },
  { id: 'acid', text: 'Your settlers in the {biome} need {unit}: the water turns sour' },
  { id: 'more3', text: 'Now settle {k} biomes that stay: {will} of {k}' }
];

// session 13f: chapter 4's goal line (spec/chapter4.md › 12.3): the calendar of the monsoon, the Horsetail Reeds, the Gene
// Vault, the Lake Mud's nitrogen, the settlers for a biome that stays, a drink at a waterhole on the way, the colony and
// its Town Hall far from the rift — before the Long Rain (pulse 1), as the capital in the rift dies at the end — then the
// second Leader, the lake's acid and the count of biomes. The ids shared with chapters 2 and 3 (genes, incubator,
// leader2, acid, more3) are done the same way. (The wax blueprint and the Cycad Garden are not on the line: the town
// comes first, Risk 4.)
const TUTORIAL_CH4 = [
  { id: 'calendar', text: 'Open the calendar: wet and dry weeks' },
  { id: 'reeds', text: 'Capture the Horsetail Reeds: carbon next to your home' },
  { id: 'genes', text: 'Build the Gene Vault' },
  { id: 'mud', text: 'Capture the Lake Mud: nitrogen for DNA' },
  { id: 'home4', text: 'Get {n} settlers for the {biome}: {unit}' },
  { id: 'drink', text: 'Drink at a waterhole: no thirst for {n} days' },
  { id: 'settle4', text: 'Found a colony in the {biome}: it stays when the rift opens' },
  { id: 'town4', text: 'Build the Town Hall in the {biome}: your home in the rift will not last' },
  { id: 'incubator', text: 'Build the Leader Incubator: one Leader for the sea, one for the land' },
  { id: 'leader2', text: 'Hatch the second Leader: one for the sea, one for the land' },
  { id: 'acid', text: 'Your settlers in the {biome} need {unit}: the water turns sour' },
  { id: 'more3', text: 'Now settle {k} biomes that stay: {will} of {k}' }
];

// session 14f: chapter 5's goal line (spec/chapter5.md › 12.3): the Light chip, the Delta Mud's nitrogen, the chlorophyll
// blueprint, the Gene Vault, the creature card's 🌑 (who lives in the dark), settlers that live in the dark for a biome
// of the home side and their colony, the second Leader, 8 creatures that live in the dark in the capital's garrison (the
// capital counts at the end) and the count of biomes. The bridge and the asteroid are 14e's warnings, not steps. The ids
// shared with chapters 1–4 (genes, incubator, leader2, more3) are done the same way; home5 and settle5 are chapter 4's
// home4 and settle4 for a biome of the home side, with creatures that live in every stage of it, the dark too.
const TUTORIAL_CH5 = [
  { id: 'light5', text: 'Tap the Light chip: plants need light' },
  { id: 'mud5', text: 'Capture the Delta Mud: nitrogen for DNA' },
  { id: 'chloro5', text: 'Pick up the chlorophyll blueprint: Sugar from light for your Leader' },
  { id: 'genes', text: 'Build the Gene Vault' },
  { id: 'card5', text: 'Who lives in the dark? See 🌑 on the card of {unit}' },
  { id: 'home5', text: 'Get {n} settlers that live in the dark for the {biome}: {unit}' },
  { id: 'settle5', text: 'Found a colony in the {biome}: it lives through the dark' },
  { id: 'incubator', text: 'Build the Leader Incubator: two Leaders settle two biomes at once' },
  { id: 'leader2', text: 'Hatch the second Leader: two Leaders settle two biomes at once' },
  { id: 'capital5', text: 'Put {n} creatures that live in the dark into the capital\'s garrison: {have} of {n}' },
  { id: 'more3', text: 'Now settle {k} biomes that stay: {will} of {k}' }
];

// session 16f: chapter 6's goal line (spec/chapter6.md › 12.3, 5.3): the Temperature chip, the Lake Mud's nitrogen, the Gene
// Vault, the creature card's 🧊 (who stands hard frost), settlers that stand it for a biome of the home side and their
// colony, the second Leader, 8 creatures that stand 🧊 in the capital's garrison (the capital counts at the end) and the
// count of biomes; a kingdom with no land creature at levels 1–2 (the Sea Dwellers) is sent to the Whale Pump for its
// nitrogen instead of the Lake Mud on land. The pulses are 16e's warnings, not steps. The ids shared with chapters 1–5 (genes, incubator, leader2,
// more3) are done the same way; home6 and settle6 are chapter 5's home5 and settle5 with creatures that live in every
// stage of the biome, the hard frost too.
const TUTORIAL_CH6 = [
  { id: 'temp6', text: 'Tap the Temperature chip: the Earth will cool' },
  { id: 'mud6', text: 'Capture the Lake Mud: nitrogen for DNA' },
  { id: 'pump6', text: 'Capture the Whale Pump in the Polar Sea: nitrogen for DNA' },
  { id: 'genes', text: 'Build the Gene Vault' },
  { id: 'card6', text: 'Who stands the hard frost? See 🧊 on the card of {unit}' },
  { id: 'home6', text: 'Get {n} settlers that stand 🧊 for the {biome}: {unit}' },
  { id: 'settle6', text: 'Found a colony in the {biome}: it lives through the ice age' },
  { id: 'incubator', text: 'Build the Leader Incubator: two Leaders settle two biomes at once' },
  { id: 'leader2', text: 'Hatch the second Leader: two Leaders settle two biomes at once' },
  { id: 'capital6', text: 'Put {n} creatures that stand 🧊 into the capital\'s garrison: {have} of {n}' },
  { id: 'more3', text: 'Now settle {k} biomes that stay: {will} of {k}' }
];
