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
    // session 11e: a hand-written card of one chapter (the catastrophe of chapter 2, its fossil bed)
    if (!c.unit) return !c.chapter || c.chapter === ch;
    const u = UNITS[c.unit];
    if (u.later && u.later > ch) return false;
    if (u.chapter && u.chapter > ch) return false;
    return u.kingdom === 'wild' || PLAYABLE_KINGDOMS.includes(u.kingdom) || CHAPTERS[ch].hunters.some((h) => h.u === c.unit);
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
