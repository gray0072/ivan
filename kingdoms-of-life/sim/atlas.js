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
GameEvents.on('dwellingTaken', ({ obj }) => atlasOpen((DWELLING_KINDS[obj.unit] || {}).card || 'jellyfishLife'));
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
  if (obj && obj.id === 'fos3') atlasOpen('whoWalked');
});
GameEvents.on('moved', ({ leader }) => { if (ch2() && leader && biomeAt(leader.x, leader.y) === 'greatReef') atlasOpen('gotlandReef'); });
GameEvents.on('dug', () => { if (ch2()) atlasOpen('ichthySweden'); });
// the air and the pulses, after each day: fire at FIRE_O2, the CO₂ bar a whole step down, the water cycle the day after
// the first land colony, the algae bloom at the first pulse of the catastrophe (its day, read from the chapter's data)
GameEvents.on('dayEnd', () => {
  if (!ch2() || G.result) return;
  const ch = chapterData();
  if (G.o2 >= FIRE_O2) atlasOpen('fireOxygen');
  if (ch.co2Start && G.co2 <= ch.co2Start - 1) atlasOpen('co2Climate');
  if (G.ch2Cards && G.ch2Cards.water && G.day >= G.ch2Cards.water) atlasOpen('waterCycle');
  const p1 = ch.cat.pulses && ch.cat.pulses[0];
  if (p1 && G.day >= p1.days[G.difficulty]) atlasOpen('algaeBloom');
});
// the end of chapter 2: the extinction, the climate, the Baltic Sea today
GameEvents.on('chapterEnd', () => { if (ch2()) for (const id of ['devonianExtinction', 'co2Climate', 'algaeBloom', 'baltic']) atlasOpen(id); });
