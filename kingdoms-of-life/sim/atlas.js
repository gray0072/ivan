'use strict';

// Kingdoms of Life — opening the cards of the Atlas of Life (spec/learning.md › Atlas of Life, data/atlas.js). A card
// opens at the first meeting: a creature in a battle, hired or evolved; a molecule assembled; an atom from a source;
// a biome the Leader swims into; a fossil studied; a concept the moment it first works (photosynthesis on the first
// night the Algae Garden makes sugar, the cycle of matter at the first Marine Snow, adaptation at the first
// environment variant or settlement, acids and bases / food chains / respiration in a battle — sim/battle.js, the
// mutations at the first mutation of the week — sim/evolution.js; the Microworld's: Cells with its first creature,
// Chemosynthesis with the sulfur bacterium or the Vent Bacteria, the virus with a bacteriophage, Microorganisms at the
// first Division, Decomposers at a won battle where bacteria broke the snow down); the catastrophe's card. G.atlas holds
// { cardId: day }, G.atlasNew the cards not looked at yet. The cards a game starts with (its own creatures, C H O, the
// capital's biome) are open but not "new". The progress (sim/save.js Progress) keeps the cards of every game.
// No DOM: emits `atlas {card}`. Used by sim/battle.js, sim/evolution.js, sim/state.js (atlasStart), ui/atlas.js, the tools.

// opens a card → true when it was not open before
function atlasOpen(id) {
  if (!G || !ATLAS[id] || G.atlas[id]) return false;
  G.atlas[id] = G.day;
  if (!G.atlasNew) G.atlasNew = {};
  G.atlasNew[id] = true;
  GameEvents.emit('atlas', { card: id });
  return true;
}

// session 15d (the owner's note 6: "the Atlas button glows all the time; why?"): the cause — about 30 cards open in a
// chapter, one at almost every new thing, and the button's dot stayed until each one was opened by itself, so it was
// lit nearly all game. Now the dot means "new cards since you last looked": opening the Atlas shows them (each keeps its
// own "new" mark inside until it is read) and the dot goes out. G.atlasShown { id: true }: the new cards the Atlas
// has shown. A card that is new and not in this chapter's list is shown among the new ones too (it was never listed,
// so it could never be read).
function atlasDot() {
  if (!G || !G.atlasNew) return false;
  return Object.keys(G.atlasNew).some((id) => ATLAS[id] && !(G.atlasShown && G.atlasShown[id]));
}
function atlasLooked(ids) {
  if (!G.atlasShown) G.atlasShown = {};
  for (const id of ids) G.atlasShown[id] = true;
}

// the cards a new game starts with (not marked new): the starting army, the atoms of the water and the capital
function atlasStart() {
  const open = (id) => { if (ATLAS[id] && !G.atlas[id]) G.atlas[id] = G.day; };
  for (const l of G.leaders) for (const s of l.army) open('u:' + s.u);
  for (const a of ['C', 'H', 'O']) open('a:' + a);
  for (const c of G.colonies) open('b:' + biomeAt(c.x, c.y));
}

// the cards chapter `ch` can open: not a creature of a later chapter, nor of a kingdom not playable yet
function atlasOfChapter(ch = 1) {
  return Object.keys(ATLAS).filter((id) => {
    const c = ATLAS[id];
    // session 11a: a biome card belongs to the chapter of its map, a creature of a later chapter waits for it
    if (c.biome) return c.chapter === ch;
    // session 11e: a catastrophe or a fossil card of a chapter belongs to that chapter only; session 11f: the other
    // hand-written cards of a chapter (its concepts) count from it on
    if (!c.unit) return !c.chapter || c.chapter === ch || (c.chapter < ch && c.section !== 'catastrophes' && c.section !== 'fossils');
    const u = UNITS[c.unit];
    if (u.later && u.later > ch) return false;
    if (u.chapter && u.chapter > ch) return false;
    return u.kingdom === 'wild' || PLAYABLE_KINGDOMS.includes(u.kingdom) || chapterKingdoms(ch).includes(u.kingdom) || CHAPTERS[ch].hunters.some((h) => h.u === c.unit);
  });
}

// the events that open cards
// a creature met: its card; the Microworld's concepts (cells, chemosynthesis, the virus) open with their creatures
function atlasMeet(u) {
  atlasOpen('u:' + u);
  const U = UNITS[u];
  if (!U) return;
  if (U.kingdom === 'micro' || U.kin === 'micro') atlasOpen('cells');
  // session 10f: a shell of chalk or a skeleton of glass — the rocks made of them
  if (u === 'foraminifer' || u === 'radiolarian') atlasOpen('shellRocks');
  if (u === 'sulfurBacterium') atlasOpen('chemosynthesis');
  if (U.traits.includes('antiMicro')) atlasOpen('virus');
}
GameEvents.on('battleStart', ({ battle }) => { for (const s of battle.stacks) atlasMeet(s.u); });
GameEvents.on('battleNote', ({ what }) => { if (what === 'division') atlasOpen('microbes'); });
GameEvents.on('hired', ({ unit }) => atlasMeet(unit));
// session 8a: a neutral joined, a dwelling's creatures hired, a carcass, a dwelling taken, a tide pool
GameEvents.on('joined', ({ unit }) => atlasMeet(unit));
GameEvents.on('dwellingHired', ({ unit }) => atlasMeet(unit));
GameEvents.on('carcass', () => atlasOpen('foodFall'));
// (session 14f: chapter 5's dwellings open their cards by DWELLING_CARDS_5, below — data/objects.js is 14d's; session 16f:
// chapter 6's by DWELLING_CARDS_6, not the polyps' card)
GameEvents.on('dwellingTaken', ({ obj }) => atlasOpen((DWELLING_KINDS[obj.unit] || {}).card || DWELLING_CARDS_5[obj.unit] || DWELLING_CARDS_6[obj.unit] || 'jellyfishLife'));
GameEvents.on('trained', () => atlasOpen('tides'));
// session 10d: the first piece of the fossil map (the fossil bed's card opens when it is dug: sim/fossils.js)
GameEvents.on('fossilPiece', () => atlasOpen('fossilHunt'));
GameEvents.on('evolved', ({ unit, kind }) => { atlasMeet(unit); if (kind === 'env') atlasOpen('adaptation'); });
GameEvents.on('built', ({ key }) => { if (key === 'ventBacteria') atlasOpen('chemosynthesis'); });
GameEvents.on('assembled', ({ mol }) => atlasOpen('m:' + mol));
GameEvents.on('captured', ({ obj }) => { atlasOpen('a:' + obj.atom); for (const k in obj.extra || {}) atlasOpen('a:' + k); });
GameEvents.on('visited', ({ res }) => {
  if (!res) return;
  if (res.kind === 'fossil' && res.card) atlasOpen(res.card);
  if (res.kind === 'snow') atlasOpen('cycle');
});
GameEvents.on('moved', ({ leader }) => { if (G && leader) atlasOpen('b:' + biomeAt(leader.x, leader.y)); });
GameEvents.on('settled', ({ colony }) => { atlasOpen('adaptation'); atlasOpen('b:' + biomeAt(colony.x, colony.y)); });
GameEvents.on('dayEnd', (out) => { if (out && out.made && out.made.made && out.made.made.sugar > 0) atlasOpen('photosynthesis'); });

// ── session 11f: the cards of chapter 2 "Onto Land" (data/atlas.js, spec/chapter2.md › 12.2), each at its first
// meeting; only in a chapter with both realms (chapter 1 opens none of them) ──
const CH2_MEET = {
  tiktaalik: ['lungsFirst'], ichthyostega: ['finsToes', 'twoWorlds'], lichen: ['partners'], rootFungus: ['partners'], prototaxites: ['giant'],
  pneumodesmus: ['breathingHoles'], eoarthropleura: ['breathingHoles'], trigonotarbid: ['breathingHoles'], gondwanascorpio: ['breathingHoles'],
  springtail: ['firstInsects'], climatius: ['jaws'], dunkleosteus: ['jaws', 'ageOfFishes'], goniatite: ['ammonoids'], soilBacterium: ['nitrogenAir'],
  cephalaspis: ['ageOfFishes'], bothriolepis: ['ageOfFishes'], coccosteus: ['ageOfFishes'], greatDunkleosteus: ['ageOfFishes']
};
const ch2 = () => G && twoRealms();
// a creature of chapter 2 met: its concept cards; the first creature that breathes air opens "Two worlds"
function atlasMeet2(u) {
  if (!ch2() || !UNITS[u]) return;
  for (const id of CH2_MEET[u] || []) atlasOpen(id);
  if (UNITS[u].kingdom !== 'wild' && realmConds(UNITS[u].tol).includes('land')) atlasOpen('twoWorlds');
}
// a colony on a land tile (the 🐾 condition)
const onLand = (c) => (condAt(c.x, c.y) || []).includes('land');
GameEvents.on('battleStart', ({ battle }) => { for (const s of battle.stacks) atlasMeet2(s.u); });
GameEvents.on('hired', ({ unit }) => atlasMeet2(unit));
GameEvents.on('joined', ({ unit }) => atlasMeet2(unit));
GameEvents.on('dwellingHired', ({ unit }) => atlasMeet2(unit));
GameEvents.on('evolved', ({ unit }) => atlasMeet2(unit));
// the first realm refusal (sim/realms.js realmBlock): two worlds
GameEvents.on('refused', (r) => { if (ch2() && r && r.realm && r.block && !r.guardBlock) atlasOpen('twoWorlds'); });
// the first land colony: why land is hard, and the water cycle the day after (one a day)
GameEvents.on('settled', ({ colony }) => { if (ch2() && onLand(colony)) { atlasOpen('whyLandHard'); if (!G.ch2Cards) G.ch2Cards = {}; if (!G.ch2Cards.water) G.ch2Cards.water = G.day + 1; } });
GameEvents.on('built', ({ key, level }) => {
  if (!ch2()) return;
  if (key === 'meadow') atlasOpen(level >= 3 ? 'firstForest' : 'firstPlants');
  if (key === 'roots') atlasOpen('rootsSoil');
});
GameEvents.on('assembled', ({ mol }) => {
  if (!ch2()) return;
  if (mol === 'ozone') atlasOpen('ozoneShield');
  if (mol === 'lignin') atlasOpen('wood');
  if ((mol === 'chlorophyll' || mol === 'haem') && G.bp.assembled.includes('chlorophyll') && G.bp.assembled.includes('haem')) atlasOpen('twins');
});
GameEvents.on('captured', ({ obj }) => { if (ch2() && obj.kind === 'soilBacteria') atlasOpen('nitrogenAir'); });
GameEvents.on('visited', ({ obj, res }) => {
  if (!ch2() || !res) return;
  if (res.humus) atlasOpen('humusSoil');
  if (obj && obj.id === 'fos3' && G.chapter === 2) atlasOpen('whoWalked');
});
GameEvents.on('moved', ({ leader }) => { if (ch2() && leader && biomeAt(leader.x, leader.y) === 'greatReef') atlasOpen('gotlandReef'); });
GameEvents.on('dug', () => { if (ch2() && G.chapter === 2) atlasOpen('ichthySweden'); });
// the air and the pulses, after each day: fire at FIRE_O2, the CO₂ bar a whole step down, the water cycle the day after
// the first land colony, the algae bloom at the first pulse of the catastrophe (its day, read from the chapter's data)
GameEvents.on('dayEnd', () => {
  if (!ch2() || G.result) return;
  const ch = chapterData();
  if (G.o2 >= FIRE_O2) atlasOpen('fireOxygen');
  if (ch.co2Start && G.co2 <= ch.co2Start - 1) atlasOpen('co2Climate');
  if (G.ch2Cards && G.ch2Cards.water && G.day >= G.ch2Cards.water) atlasOpen('waterCycle');
  const p1 = ch.cat.pulses && ch.cat.pulses[0];
  // (session 12f: chapter 2's own pulse card; chapter 3's pulses open theirs by `card`)
  if (p1 && G.chapter === 2 && G.day >= p1.days[G.difficulty]) atlasOpen('algaeBloom');
});
// the end of chapter 2: the extinction, the climate, the Baltic Sea today
GameEvents.on('chapterEnd', () => { if (ch2() && G.chapter === 2) for (const id of ['devonianExtinction', 'co2Climate', 'algaeBloom', 'baltic']) atlasOpen(id); });

// ── session 12f: the cards of chapter 3 "Forests and Giants" (data/atlas.js, spec/chapter3.md › 12.2), each at its first
// meeting; only in chapter 3 ──
const CH3_MEET = {
  arthropleura: ['giantInsects', 'arthropleuraBig'], meganeura: ['giantInsects', 'griffinfly'], meganeuropsis: ['giantInsects', 'griffinfly'],
  sigillaria: ['scaleTrees'], lepidodendron: ['scaleTrees'], calamites: ['horsetails'], psaronius: ['spores'], medullosa: ['seedCard'],
  hylonomus: ['eggShell'], ophiacodon: ['synapsids'], dimetrodon: ['notDinosaur'], varanops: ['synapsids'], edaphosaurus: ['synapsids'],
  greatInostrancevia: ['synapsids'], whiteRot: ['woodRot'], phillipsia: ['lastTrilobites'], lystrosaurus: ['survivors'], glossopteris: ['plantGroups']
};
const ch3 = () => G && G.chapter === 3;
function atlasMeet3(u) {
  if (!ch3() || !UNITS[u]) return;
  for (const id of CH3_MEET[u] || []) atlasOpen(id);
  const U = UNITS[u];
  if ((U.traits || []).includes('fly')) atlasOpen('firstFlyers');
  // a plant of Flora's line (or a wild one of its kin): the five groups of plants
  if (U.kingdom === 'flora' || U.kin === 'flora') atlasOpen('plantGroups');
}
GameEvents.on('battleStart', ({ battle }) => { for (const s of battle.stacks) atlasMeet3(s.u); });
for (const ev of ['hired', 'joined', 'dwellingHired', 'evolved']) GameEvents.on(ev, ({ unit }) => atlasMeet3(unit));
// a seed and an egg: when both are open
GameEvents.on('atlas', ({ card }) => { if (ch3() && (card === 'seedCard' || card === 'eggShell') && G.atlas.seedCard && G.atlas.eggShell) atlasOpen('seedEgg'); });
GameEvents.on('built', ({ key, level }) => {
  if (!ch3()) return;
  if (key === 'peatBog') {
    atlasOpen('coalForest'); atlasOpen('peatSweden');
    if (G.colonies.filter((c) => c.b.peatBog).length >= 2) atlasOpen('woodRot');
  }
  if (key === 'meadow' && level >= 4) atlasOpen('seedCard');
});
GameEvents.on('assembled', ({ mol }) => {
  if (!ch3()) return;
  if (mol === 'coal') atlasOpen('coalForest');
  if (mol === 'calciumCarbonate') for (const id of ['eggsSoft', 'limeLakes', 'sourSea']) atlasOpen(id);
  if (mol === 'starch') atlasOpen('starchCellulose');
});
GameEvents.on('visited', ({ obj, res }) => {
  if (!ch3() || !res) return;
  if (res.charcoal) atlasOpen('charcoal');
  if (obj && obj.card === 'fossilGlossopteris') atlasOpen('glossopteris');
});
GameEvents.on('moved', ({ leader }) => {
  if (!ch3() || !leader) return;
  const b = biomeAt(leader.x, leader.y);
  if (b === 'southForest') atlasOpen('pangaea');
  if (b === 'coldSea') atlasOpen('iceSouth');
});
GameEvents.on('fireWarn', () => { if (ch3()) atlasOpen('tooMuchO2'); });
GameEvents.on('fire', () => { if (ch3()) atlasOpen('tooMuchO2'); });
// the days: the air of the giants after the first day (Flora: plants never walk too), the scale trees of the swamp after
// the second; the first Coal Seam (pulse 1 turns the bogs: sim/air.js pulseAir)
GameEvents.on('dayEnd', () => {
  if (!ch3() || G.result) return;
  atlasOpen('airGiants');
  if (G.kingdom === 'flora') atlasOpen('plantsNeverWalk');
  if (G.day >= 2) atlasOpen('scaleTrees');
  if (G.colonies.some((c) => c.coalSeam)) atlasOpen('coalToday');
});
// the end of chapter 3: the sour sea, the survivors, the last trilobites, the steel of today
GameEvents.on('chapterEnd', () => { if (ch3()) for (const id of ['greatDying', 'sourSea', 'survivors', 'lastTrilobites', 'steelNoCoal']) atlasOpen(id); });

// ── session 13f: the cards of chapter 4 "Dawn of the Reptiles" (data/atlas.js, spec/chapter4.md › 12.2), each at its first
// meeting; only in chapter 4 ──
const CH4_MEET = {
  ceratites: ['trias'], lystrosaurus: ['ourFamilyLost'], thrinaxodon: ['ourFamilyLost'], cynognathus: ['ourFamilyLost'], placerias: ['ourFamilyLost'],
  rutiodon: ['crocsRuled'], mystriosuchus: ['crocsRuled'], desmatosuchus: ['crocsRuled'], greatPostosuchus: ['crocsRuled'],
  eoraptor: ['firstDinos'], herrerasaurus: ['firstDinos'], plateosaurus: ['firstDinos'], coelophysis: ['firstDinos'], eudimorphodon: ['firstPterosaurs'],
  tanystropheus: ['fishingNeck', 'backToSea'], nothosaurus: ['backToSea'], placodus: ['backToSea'], mixosaurus: ['backToSea'],
  cymbospondylus: ['backToSea', 'biggestSea'], shonisaurus: ['backToSea', 'biggestSea'],
  gerrothorax: ['lastAmphibians'], mastodonsaurus: ['lastAmphibians'], metoposaurus: ['lastAmphibians'],
  euestheria: ['eggsWait'], triops: ['eggsWait'], triamyxa: ['beetleDung'], pemphix: ['crayfishCard'], crayfish: ['crayfishCard'],
  desertCrust: ['desertCrustCard'], coccolith: ['chalkAlgae'], rootWeb: ['fungiWater'], voltzia: ['petrifiedForest'], petrifiedTree: ['petrifiedForest'],
  dictyophyllum: ['skanePlants'], bjuvia: ['skanePlants']
};
const ch4 = () => G && G.chapter === 4;
function atlasMeet4(u) {
  if (!ch4() || !UNITS[u]) return;
  for (const id of CH4_MEET[u] || []) atlasOpen(id);
  // the first Reptile of the player's army: why reptiles win the desert, and the three ways to get rid of nitrogen
  if (UNITS[u].kingdom === 'reptiles') { atlasOpen('reptilesDesert'); atlasOpen('nitrogenWaste'); }
}
GameEvents.on('battleStart', ({ battle }) => { for (const s of battle.stacks) atlasMeet4(s.u); });
for (const ev of ['hired', 'joined', 'dwellingHired', 'evolved']) GameEvents.on(ev, ({ unit }) => atlasMeet4(unit));
GameEvents.on('battleInstinct', (note) => {
  if (!ch4() || !note) return;
  const card = { bask: 'basking', tailDrop: 'tailDrop', boom: 'boomRoar' }[note.id];
  if (card) atlasOpen(card);
});
GameEvents.on('assembled', ({ mol }) => {
  if (!ch4()) return;
  const card = { wax: 'waxCard', trehalose: 'dryAlive', salt: 'saltStays', vitaminD: 'sunSkin' }[mol];
  if (card) atlasOpen(card);
  // starch and cellulose are known from chapter 3: the third glucose + glucose makes the three
  if (mol === 'trehalose' && ['starch', 'cellulose'].every((m) => G.bp.assembled.includes(m) || G.bp.known.includes(m))) atlasOpen('threeSugars');
});
GameEvents.on('built', ({ key, level }) => {
  if (!ch4()) return;
  if (key === 'meadow' && level >= 5) atlasOpen('waxCard');
  if (key === 'nest4' || key === 'nest5') atlasOpen('thinAir');
});
// a drink at a waterhole; salt's drink next to the water: the salt glands
GameEvents.on('drank', ({ how }) => { if (ch4()) { atlasOpen('waterholeCard'); if (how === 'sea') atlasOpen('saltGlands'); } });
GameEvents.on('visited', ({ obj }) => { if (ch4() && obj && obj.t === 'lookout') atlasOpen('petrifiedForest'); });
GameEvents.on('moved', ({ leader }) => {
  if (!ch4() || !leader) return;
  const b = biomeAt(leader.x, leader.y);
  if (b === 'tethys') atlasOpen('dolomites');
  if (b === 'boreal') atlasOpen('svalbardIchthy');
  if (b === 'polar4') atlasOpen('coldNorthDinos');
});
// the calendar and the air card, first open
GameEvents.on('uiOpen', ({ name }) => { if (ch4() && name === 'monsoon') atlasOpen('megamonsoon'); if (ch4() && name === 'air') atlasOpen('coalGap'); });
// the days: the red desert after the first day (the Reptiles: their desert too), the first dry week, the coal gap on day
// 3, the thin air in week 2; a colony on the lake after the Long Rain
GameEvents.on('dayEnd', () => {
  if (!ch4() || G.result) return;
  atlasOpen('pangaeaDesert');
  if (G.kingdom === 'reptiles') atlasOpen('reptilesDesert');
  if (typeof weatherOf === 'function' && weatherOf(weekOf(G.day + 1)) === 'dry') atlasOpen('megamonsoon');
  if (G.day >= 3) atlasOpen('coalGap');
  if (G.day >= DAYS_PER_WEEK + 1) atlasOpen('thinAir');
  if (G.colonies.some((c) => !c.dead && biomeAt(c.x, c.y) === 'lakeBasin' && (condAt(c.x, c.y) || []).includes('water'))) atlasOpen('sourLakes');
});
// the end of chapter 4: the sour lakes, the crocodile side, the dinosaurs in the cold
GameEvents.on('chapterEnd', () => { if (ch4()) for (const id of ['endTriassic', 'sourLakes', 'crocsRuled', 'coldNorthDinos']) atlasOpen(id); });

// ── session 14f: the cards of chapter 5 "Age of Dinosaurs" (data/atlas.js, spec/chapter5.md › 12.2), each at its first
// meeting; only in chapter 5 ──
const CH5_MEET = {
  brachiosaurus: ['sauropods'], argentinosaurus: ['sauropods'], oryctodromeus: ['diggingDino'], archaeopteryx: ['feathersFirst'], velociraptor: ['feathersFirst'],
  asteriornis: ['birdsDinos'], confuciusornis: ['birdsDinos'], hesperornis: ['birdsDinos'], tylosaurus: ['skaneSea', 'darkSeaLizards'], mosasaurus: ['darkSeaLizards'],
  leptoceratops: ['swedenDinos'], osmundaPulchella: ['fernChromosomes'], plesiosaurus: ['maryAnning'], elasmosaurus: ['wrongEnd'],
  dactylioceras: ['nautilusCard'], eutrephoceras: ['nautilusCard'], hoploscaphites: ['nautilusCard'], archaefructus: ['firstFlowers'], archaeanthus: ['firstFlowers'],
  magnolia: ['firstFlowers', 'pollinators'], stinglessBee: ['pollinators'], kalligramma: ['fakeButterfly'], wollemia: ['livingFossils'], metasequoia: ['livingFossils'],
  sequoia: ['livingFossils'], antColony: ['coloniesCard'], termiteMound: ['coloniesCard'], dinoflagellate: ['mareld'], diatom: ['glassHouses'], mould: ['fungiDead'],
  maiasaura: ['goodMothers'], greatTyrannosaurus: ['theKing'], mesodma: ['mammalsNight'], repenomamus: ['mammalsNight'], coccolithBloom: ['cretaChalk']
};
// the dwellings of chapter 5 (data/maps/ch5.js): the card each opens when it is taken
const DWELLING_CARDS_5 = { hoploscaphites: 'nautilusCard', kalligramma: 'fakeButterfly', dinoflagellate: 'mareld', maiasaura: 'goodMothers', archaeanthus: 'firstFlowers' };
const ch5 = () => G && G.chapter === 5;
function atlasMeet5(u) { if (ch5() && UNITS[u]) for (const id of CH5_MEET[u] || []) atlasOpen(id); }
GameEvents.on('battleStart', ({ battle }) => {
  if (!ch5()) return;
  for (const s of battle.stacks) atlasMeet5(s.u);
  // the first battle after the Light card: a tenth of the energy at each link
  if (G.atlas.lightNeeded) atlasOpen('energyTenth');
});
for (const ev of ['hired', 'joined', 'dwellingHired', 'evolved']) GameEvents.on(ev, ({ unit }) => atlasMeet5(unit));
GameEvents.on('assembled', ({ mol }) => {
  if (!ch5()) return;
  const card = { melanin: 'dinoColours', sucrose: 'sugarsOfSugar', collagen: 'oldProtein' }[mol];
  if (card) atlasOpen(card);
  if (mol === 'sucrose') atlasOpen('pollinators');
});
GameEvents.on('captured', ({ obj }) => {
  if (!ch5() || !obj) return;
  if (obj.kind === 'chalkOoze') atlasOpen('cretaChalk');
  if (obj.kind === 'rudistReef') { atlasOpen('vatteljus'); atlasOpen('clamReefs'); }
});
GameEvents.on('visited', ({ obj }) => {
  if (!ch5() || !obj) return;
  if (obj.t === 'raft') atlasOpen('raftsCard');
  if (obj.t === 'crater') { atlasOpen('siljan'); atlasOpen('iridium'); }
  if (obj.card === 'fossilKorsarod') atlasOpen('fernChromosomes');
  if (obj.card === 'fossilFeather') atlasOpen('feathersFirst');
  if (obj.card === 'fossilAnning') atlasOpen('maryAnning');
  if (obj.card === 'fossilMaiaEgg') atlasOpen('goodMothers');
});
GameEvents.on('moved', ({ leader }) => {
  if (!ch5() || !leader) return;
  const b = biomeAt(leader.x, leader.y);
  if (b === 'chalkSea') atlasOpen('cretaChalk');
  if (b === 'polar5') atlasOpen('polarNight');
  if (b === 'shelf5') atlasOpen('clamReefs');
  if (b === 'lowland' || b === 'gondwana') atlasOpen('atlanticBorn');
});
// the Light card, first open: plants need light
GameEvents.on('uiOpen', ({ name }) => { if (ch5() && name === 'light') atlasOpen('lightNeeded'); });
// the pulses: the High Sea (the rafts with it), the asteroid (the iridium, the volcanoes of India); the first starving
GameEvents.on('pulse', (rec) => {
  if (!ch5() || !rec) return;
  if (rec.k === 1) atlasOpen('raftsCard');
  if (rec.k === 2) { atlasOpen('iridium'); atlasOpen('deccan'); }
});
GameEvents.on('starve', () => { if (ch5()) atlasOpen('chainBottom'); });
// the days: why "Jurassic" after the first day, plants need light on day 2, the Atlantic once the bridge is seen
GameEvents.on('dayEnd', () => {
  if (!ch5() || G.result) return;
  atlasOpen('jurassicName');
  if (G.day >= 2) atlasOpen('lightNeeded');
  const low = objectById('siteLow');
  if (low && isSeen(low.x, low.y)) atlasOpen('atlanticBorn');
});
// the end of chapter 5: who lived through the dark, the fern spike, the small mammals after it, the volcanoes of India
GameEvents.on('chapterEnd', () => { if (ch5()) for (const id of ['darkWinter', 'whoLived', 'chainBottom', 'fernSpike', 'smallHidden', 'deccan']) atlasOpen(id); });

// ── session 16f: the cards of chapter 6 "Age of Mammals" (data/atlas.js, spec/chapter6.md › 12.2), each at its first
// meeting; only in chapter 6 ──
const CH6_MEET = {
  lemming: ['underSnow'], commonLizard: ['underSnow'], wolf: ['togetherCard'], muskOx: ['muskOxSweden', 'togetherCard'], emperorPenguin: ['togetherCard'],
  titanoboa: ['titanoboaHeat'], azolla: ['azollaCard'], eurohippus: ['teethGrass'], steppeHorse: ['teethGrass'], hipparion: ['teethGrass'],
  earlyGrass: ['grassBottom'], c4grass: ['grassBottom'], ambulocetus: ['whalesMammals'], basilosaurus: ['whalesMammals'], livyatan: ['whalesMammals'],
  blueWhale: ['biggestAnimal', 'whalesMammals'], puijila: ['ringedSealRelic'], ringedSeal: ['ringedSealRelic'], icefish: ['antifreeze'],
  mourningCloak: ['antifreeze'], permafrost: ['antifreeze'], copepod: ['saltFreeze'], krill: ['saltFreeze'], seaIceAlgae: ['saltFreeze'], hive: ['warmHive'],
  snowAlga: ['redSnow'], planktonForam: ['shellThermometer'], mammoth: ['giantsEnd'], woollyRhino: ['giantsEnd', 'paintedCaves'], caveLion: ['paintedCaves'],
  darwinius: ['ourFamily'], reindeer: ['reindeerPeople'], dryas: ['reindeerPeople'], giantDeer: ['giantDeerCard'], titanis: ['panamaBridge'],
  glyptodon: ['panamaBridge'], megatherium: ['panamaBridge'], spruce: ['oldTjikko'], greatSmilodon: ['smilodonCard'], smilodon: ['smilodonCard']
};
// the dwellings of chapter 6 (data/maps/ch6.js): the card each opens when it is taken (read by the `dwellingTaken`
// listener above, after DWELLING_KINDS' own `card`; before 16f they opened the polyps' card of chapter 1)
const DWELLING_CARDS_6 = { reindeer: 'reindeerPeople', gastornis: 'greatHeat', amberAnt: 'fossilAmberGecko', reindeerLichen: 'reindeerPeople', earlyGrass: 'grassBottom', puijila: 'ringedSealRelic' };
const ch6 = () => G && G.chapter === 6;
function atlasMeet6(u) {
  if (!ch6() || !UNITS[u]) return;
  for (const id of CH6_MEET[u] || []) atlasOpen(id);
  // the first Mammal: the mammals' card (and their warm blood)
  if (UNITS[u].kingdom === 'warm') atlasOpen('mammalsName');
}
GameEvents.on('battleStart', ({ battle }) => {
  if (!ch6()) return;
  for (const s of battle.stacks) atlasMeet6(s.u);
  // the first battle of a kingdom with Together (the Mammals): Together
  if (KINGDOMS[G.kingdom] && KINGDOMS[G.kingdom].battleRule === 'together') atlasOpen('togetherCard');
});
for (const ev of ['hired', 'joined', 'dwellingHired', 'evolved']) GameEvents.on(ev, ({ unit }) => atlasMeet6(unit));
GameEvents.on('assembled', ({ mol }) => {
  if (!ch6()) return;
  const card = { glycerol: 'antifreeze', fat: 'fatStore', taurine: 'taurineCats' }[mol];
  if (card) atlasOpen(card);
  if (mol === 'fat') atlasOpen('milkSugar');
});
// the Master beaten: its blueprint (taurine) and its card
GameEvents.on('blueprint', ({ mol, boss }) => { if (ch6() && boss) { atlasOpen('smilodonCard'); if (mol === 'taurine') atlasOpen('taurineCats'); } });
GameEvents.on('visited', ({ obj }) => {
  if (!ch6() || !obj) return;
  if (obj.card === 'fossilLaetoli') { atlasOpen('ourFamily'); atlasOpen('neanderthals'); }
  if (obj.card === 'fossilLyuba') atlasOpen('giantsEnd');
  if (obj.card === 'fossilPakicetus') atlasOpen('whalesMammals');
  if (obj.card === 'fossilPilgrimstad') atlasOpen('iceSweden');
  if (obj.card === 'fossilAmberGecko') atlasOpen('greatHeat');
  if (obj.t === 'lookout') atlasOpen('eskersCard');
});
GameEvents.on('captured', ({ obj }) => {
  if (!ch6() || !obj) return;
  if (obj.kind === 'whalePump') atlasOpen('biggestAnimal');
  if (obj.kind === 'weatheredRock') atlasOpen('lessCo2');
  if (obj.kind === 'amberResin') atlasOpen('fossilAmberGecko');
});
GameEvents.on('moved', ({ leader }) => {
  if (!ch6() || !leader) return;
  const b = biomeAt(leader.x, leader.y);
  if (b === 'scandia') atlasOpen('iceSweden');
  if (b === 'antarctica') atlasOpen('iceCores');
  if (b === 'savanna') atlasOpen('grassBottom');
  if (b === 'prairie') atlasOpen('panamaBridge');
  // (the Shallow Shelf walked on after the sea fell: the land bridges)
  if (b === 'shelf6' && (condAt(leader.x, leader.y) || []).includes('land')) atlasOpen('bridgesCard');
});
// the Temperature card, first open: the ice comes and goes; the air card (the CO₂ bar): the ice cores
GameEvents.on('uiOpen', ({ name }) => {
  if (!ch6()) return;
  if (name === 'temp') { atlasOpen('iceCycles'); if (G.pulses && G.pulses.length) atlasOpen('bolinIpcc'); }
  if (name === 'air') atlasOpen('iceCores');
});
// the first night the warm-blooded ate: warm blood costs food
GameEvents.on('warmFed', (rec) => { if (ch6() && rec && (rec.ate.length || rec.hungry.length)) atlasOpen('warmCost'); });
// the pulses: the Great Cooling (less CO₂, albedo, the red snow), the sea falling (the bridges, the ice cycles)
GameEvents.on('pulse', (rec) => {
  if (!ch6() || !rec) return;
  if (rec.k === 1) { atlasOpen('lessCo2'); atlasOpen('albedoCard'); }
  if (rec.k === 2) { atlasOpen('bridgesCard'); atlasOpen('iceCycles'); }
});
// the days: the great heat after the first day, the mammals on day 2, the less CO₂ on day 8; Sweden under the ice a
// week before the end
GameEvents.on('dayEnd', () => {
  if (!ch6() || G.result) return;
  atlasOpen('greatHeat');
  if (G.day >= 2) atlasOpen('mammalsName');
  if (G.day >= DAYS_PER_WEEK + 1) atlasOpen('lessCo2');
  if (daysLeft() <= CAT_WARN_DAYS[0]) atlasOpen('iceSweden');
});
// the end of chapter 6: Sweden after the ice (the varves, the land rising, the eskers), the giants' end, the first people
GameEvents.on('chapterEnd', () => { if (ch6()) for (const id of ['iceAgeCard', 'iceSweden', 'varvesCard', 'landRise', 'eskersCard', 'giantsEnd', 'reindeerPeople', 'oldGum']) atlasOpen(id); });
