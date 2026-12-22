'use strict';

// Kingdoms of Life — the Atlas of Life (spec/learning.md › Atlas of Life; data/atlas.js, sim/atlas.js), phone first:
//   - `atlas` ({ section, back }): the book. The decision first: the new cards to read (each a button); then the
//     sections that have an open card (tabs, the counter "Chapter atlas: N / M"), the open cards of the section as
//     tiles with their pictures; what is not found yet is one grey line with where to look (docs/game-ui.md rule 2).
//     Works without a game too (from the start screen or the Earth screen: the cards of the progress);
//   - `atlasCard` ({ id, back }): one card — its picture, the name, the time line, the fact (Basic), the "More"
//     paragraph (Advanced), what it does in the game, and an experiment to do at home with an adult. Reading it takes
//     its "new" mark off.
// A new card makes one toast at the bottom (several opened together make one line, rule 11) that leads to it.
// Used by game.js (the Atlas button, key A, the toast), the menu, the result and the Earth screen.

const AtlasUI = (() => {
  // the picture of a card: the creature, the molecule, the atom, the biome, or the sign of a concept
  const ICON = { photosynthesis: '☀', respiration: '💨', acidsBases: '🧪', foodChains: '🔗', mutations: '🎲', adaptation: '❄', cycle: '♻', glaciation: '🧊', fossilHunt: '🧩' };
  const FOSSIL_UNIT = { fossilTrilobite: 'trilobite', fossilHallucigenia: 'hallucigenia', fossilAnomalocaris: 'anomalocaris', fossilOrthoceras: 'orthoceras',
    fossilEurypterus: 'eurypterus', fossilTiktaalik: 'tiktaalik', fossilGoniatite: 'goniatite' };
  // session 11f: a plant fossil (Cooksonia: a forked stem with caps; Archaeopteris: a branch with leaves)
  const FOSSIL_PLANT = { fossilCooksonia: 'fork', fossilArchaeopteris: 'frond' };
  // the Microworld's concepts show the creature they are about
  const CONCEPT_UNIT = { cells: 'chlamydomonas', microbes: 'bacterium', virus: 'bacteriophage', decomposers: 'bacterium', chemosynthesis: 'sulfurBacterium', shellRocks: 'foraminifer', plankton: 'radiolarian' };
  // the concepts of the map objects (session 8a) show the object
  const CONCEPT_OBJ = { foodFall: 'carcass', jellyfishLife: 'dwelling', tides: 'tidepool' };
  // session 11f, the cards of chapter 2: a creature, a molecule, an atom, a biome or a map object for each (never a font
  // glyph); the twins show chlorophyll and haem side by side (green with Mg, red with Fe)
  Object.assign(CONCEPT_UNIT, { twoWorlds: 'tiktaalik', whyLandHard: 'ichthyostega', lungsFirst: 'tiktaalik', finsToes: 'ichthyostega', whoWalked: 'ichthyostega',
    ichthySweden: 'ichthyostega', partners: 'lichen', giant: 'prototaxites', breathingHoles: 'pneumodesmus', firstInsects: 'springtail', ageOfFishes: 'dunkleosteus',
    jaws: 'climatius', ammonoids: 'goniatite', nitrogenAir: 'soilBacterium' });
  // (the catastrophe's cards algaeBloom and devonianExtinction show the picture of its chain: CHAIN_PIC)
  Object.assign(CONCEPT_OBJ, { humusSoil: 'humus', rootsSoil: 'humus' });
  const CONCEPT_MOL = { waterCycle: 'water', firstPlants: 'cellulose', wood: 'lignin', ozoneShield: 'ozone' };
  const CONCEPT_BIOME = { gotlandReef: 'greatReef', firstForest: 'forest', co2Climate: 'upland', baltic: 'swamp' };
  const CONCEPT_ATOM = { fireOxygen: 'O' };
  const CHAIN_PIC = { algaeBloom: 'algae', devonianExtinction: 'noOxygen' };
  function picture(id, size) {
    const c = ATLAS[id];
    if (ICON[id]) return '<span class="atIcon" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.6) + 'px">' + ICON[id] + '</span>';
    return Cards.pic((ctx, s) => {
      if (id === 'twins') { Art.molecule('chlorophyll', ctx, s * 0.28, s / 2, s * 0.52); Art.molecule('haem', ctx, s * 0.74, s / 2, s * 0.46); return; }
      if (c.unit || CONCEPT_UNIT[id]) Art.unit(c.unit || CONCEPT_UNIT[id], ctx, s / 2, s / 2, s * 0.9);
      else if (c.mol || CONCEPT_MOL[id]) Art.molecule(c.mol || CONCEPT_MOL[id], ctx, s / 2, s / 2, s * 0.92);
      else if (c.atom || CONCEPT_ATOM[id]) Art.atomBall(c.atom || CONCEPT_ATOM[id], ctx, s / 2, s / 2, s * 0.32);
      else if (c.biome || CONCEPT_BIOME[id]) { const b = c.biome || CONCEPT_BIOME[id]; ctx.fillStyle = BIOMES[b].color; ctx.fillRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8); }
      else if (id === 'fossilBed' || id === 'rhynie') Art.object({ t: 'bed', dug: true }, ctx, s / 2, s / 2, s * 1.15);
      // session 11e: the catastrophe of chapter 2 shows a picture of its chain (ui/results.js)
      else if (CHAIN_PIC[id]) ResultsUI.chainArt[CHAIN_PIC[id]](ctx, s);
      else if (c.section === 'fossils') fossil(id, ctx, s);
      else if (CONCEPT_OBJ[id]) Art.object({ t: CONCEPT_OBJ[id], used: [] }, ctx, s / 2, s / 2, s * 0.95);
    }, size);
  }
  // a fossil: a grey stone with the creature pressed into it (a graptolite: a saw-toothed line)
  function fossil(id, ctx, s) {
    ctx.fillStyle = '#9e958a'; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(s / 2, s / 2, s * 0.44, s * 0.38, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const u = FOSSIL_UNIT[id];
    if (u) { ctx.globalAlpha = 0.55; ctx.filter = 'grayscale(1) brightness(0.6)'; Art.unit(u, ctx, s / 2, s / 2, s * 0.62); ctx.filter = 'none'; ctx.globalAlpha = 1; return; }
    ctx.strokeStyle = '#4e463d'; ctx.fillStyle = '#4e463d'; ctx.lineWidth = Math.max(1.5, s * 0.04);
    if (FOSSIL_PLANT[id] === 'fork') {
      const br = (x, y, a, l, d) => { const x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        if (d) { br(x2, y2, a - 0.45, l * 0.8, d - 1); br(x2, y2, a + 0.45, l * 0.8, d - 1); } else { ctx.beginPath(); ctx.arc(x2, y2, s * 0.045, 0, Math.PI * 2); ctx.fill(); } };
      br(s / 2, s * 0.8, 0, s * 0.2, 2); return;
    }
    if (FOSSIL_PLANT[id] === 'frond') {
      ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.78); ctx.lineTo(s * 0.7, s * 0.22); ctx.stroke();
      for (let i = 1; i <= 6; i++) { const t = i / 7, x = s * (0.3 + 0.4 * t), y = s * (0.78 - 0.56 * t), l = s * 0.12 * (1 - t * 0.5);
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + d * l * 0.6, y + l * 0.35, l * 0.55, l * 0.22, d * 0.6, 0, Math.PI * 2); ctx.fill(); } }
      return;
    }
    ctx.beginPath(); ctx.moveTo(s * 0.2, s * 0.62);
    for (let i = 1; i <= 8; i++) ctx.lineTo(s * (0.2 + i * 0.075), s * (i % 2 ? 0.5 : 0.6) - i * s * 0.015);
    ctx.stroke();
  }

  // the params of the cards' game lines, from the constants (docs/game-ui.md rule 7)
  function params() {
    return { ph: fmtDec(PH_MULT), neutral: fmtDec(PH_NEUTRAL_MULT), food: fmtDec(FOOD_CHAIN_MULT, 2), week: FOOD_CHAIN_WEEK,
      regrow: Math.round(KINGDOMS.micro.trait.regrow * 100), virus: fmtDec(ANTI_MICRO_MULT), decomp: fmtDec(DECOMPOSER_SNOW_MULT), tide: TIDE_BONUS, fos: FOSSIL_MAP_SHOW, fire: FIRE_O2 };
  }

  // the cards opened (this game and the progress) and those of the chapter
  const openSet = () => Progress.atlas();
  const chapterCards = () => atlasOfChapter(G ? G.chapter : 1);
  const isNew = (id) => G && G.atlasNew && G.atlasNew[id];
  const title = (id) => esc(tr(ATLAS[id].title));
  const counter = (open) => { const all = chapterCards(); return tr('Chapter atlas: {n} / {m}', { n: all.filter((id) => open[id]).length, m: all.length }); };

  function tile(id, size) {
    return '<button class="atTile' + (isNew(id) ? ' new' : '') + '" data-act="card" data-id="' + id + '">' + picture(id, size || 44) +
      '<span>' + title(id) + '</span>' + (isNew(id) ? '<i class="dot"></i>' : '') + '</button>';
  }

  UI.views.atlas = (data) => {
    const open = openSet(), all = chapterCards();
    const sections = ATLAS_SECTIONS.filter((s) => all.some((id) => ATLAS[id].section === s.id && open[id]));
    const fresh = all.filter((id) => isNew(id));
    const sec = sections.find((s) => s.id === data.section) || (fresh.length ? null : sections[0]) || sections[0];
    let html = '<h2>📖 ' + tr('Atlas of Life') + ' <small class="grey">' + counter(open) + '</small></h2>';
    if (fresh.length) html += '<h3>' + tr('New cards') + '</h3><div class="atGrid">' + fresh.map((id) => tile(id)).join('') + '</div>';
    if (sections.length) {
      html += '<div class="atTabs" role="group">' + sections.map((s) => '<button data-act="sec" data-s="' + s.id + '" aria-pressed="' + (sec && s.id === sec.id) + '">' +
        tr(s.name) + ' <small>' + all.filter((id) => ATLAS[id].section === s.id && open[id]).length + '</small></button>').join('') + '</div>';
    }
    if (sec) {
      let list = all.filter((id) => ATLAS[id].section === sec.id && open[id]);
      if (sec.id === 'creatures') list = list.sort((a, b) => ((ATLAS[a].group === (G && G.kingdom)) ? 0 : 1) - ((ATLAS[b].group === (G && G.kingdom)) ? 0 : 1) || (UNITS[ATLAS[a].unit].tier - UNITS[ATLAS[b].unit].tier));
      // session 10d: the fossil map from the Fossils tab
      if (sec.id === 'fossils' && G && G.bed) html += '<div class="decide"><button class="btn" data-act="fosMap">🧩 ' + tr('Fossil map') + '</button></div>';
      html += '<div class="atGrid">' + list.map((id) => tile(id)).join('') + '</div>';
    }
    const left = all.filter((id) => !open[id]).length;
    if (left) html += '<p class="grey">' + tr('{n} more card to find: meet creatures in battle, assemble molecules, explore the biomes, study fossils.|{n} more cards to find: meet creatures in battle, assemble molecules, explore the biomes, study fossils.', { n: left }) + '</p>';
    const back = data.back;
    return {
      html, cls: 'wide atlasWin', onOpen: Cards.drawPics,
      actions: {
        card: (b) => UI.open('atlasCard', { id: b.dataset.id, back: { name: 'atlas', data: { section: ATLAS[b.dataset.id].section, back } } }),
        sec: (b) => UI.open('atlas', { section: b.dataset.s, back }),
        fosMap: () => UI.open('fossilMap', { back: { name: 'atlas', data: { section: 'fossils', back } } })
      }
    };
  };

  UI.views.atlasCard = (data) => {
    const id = data.id, c = ATLAS[id];
    if (G && G.atlasNew && G.atlasNew[id]) { delete G.atlasNew[id]; setTimeout(() => { if (typeof HUD !== 'undefined' && G) HUD.update(); }, 0); }
    // session 11f: reading the Ichthyostega card in chapter 2 opens the story of its finders (spec/chapter2.md › 12.2)
    if (id === 'u:ichthyostega' && G && twoRealms() && typeof atlasOpen === 'function') atlasOpen('ichthySweden');
    const sec = ATLAS_SECTIONS.find((s) => s.id === c.section);
    let sub = tr(sec.name);
    // (session 11f: one date for a find of one time, e.g. Tiktaalik 375, Rhynie 407)
    if (c.era) sub += ' · ' + (c.era[0] === c.era[1] ? tr('{a} million years ago', { a: c.era[0] }) : c.era[1] > 0 ? tr('{a}–{b} million years ago', { a: c.era[0], b: c.era[1] }) : tr('from {a} million years ago to today', { a: c.era[0] }));
    let html = '<div class="cardHead">' + picture(id, 72) + '<div><h2>' + title(id) + '</h2><p class="sub">' + sub + '</p></div></div>';
    if (c.mol) html += '<p class="formula">' + Txt.formula(MOLECULES[c.mol].formula) + '</p>';
    html += '<p class="lead">' + esc(tr(c.fact)) + '</p>';
    if (c.more && Settings.get('science') === 'advanced') html += '<p>' + esc(tr(c.more)) + '</p>';
    // in the game
    let game = c.game ? esc(tr(c.game, params())) : '';
    if (c.unit) {
      const u = UNITS[c.unit];
      game = tr('Level {n}', { n: u.tier }) + (u.link && typeof u.link === 'number' ? ' · ' + Txt.link(u.link) : '') +
        ' · ' + Txt.role(c.unit) + ' · ' + tr('tolerates: {c}', { c: Txt.condWords(u.tol) }) + (u.kingdom !== 'wild' && KINGDOMS[u.kingdom] ? ' · ' + tr(KINGDOMS[u.kingdom].name) : '') +
        Txt.traits(c.unit).map((t) => '<br>' + t).join('');   // session 11d
    } else if (c.biome) game = tr('Conditions: {c}.', { c: Txt.condWords(BIOMES[c.biome].cond) });
    else if (c.atom) game = ATOMS[c.atom].stored ? tr('Comes from atom sources on the map.') : tr('Comes free from the sea water.');
    if (game) html += '<h3>' + tr('In the game') + '</h3><p>' + game + '</p>';
    if (c.home) html += '<h3>' + tr('Try it at home') + '</h3><p class="fact learn">' + esc(tr(c.home)) + '</p>';
    if (c.more && Settings.get('science') !== 'advanced') html += '<p class="grey">' + tr('More in the Advanced science mode (menu).') + '</p>';
    // session 10f: the related cards that are open, each a button to it (back here)
    const open = openSet(), see = (c.see || []).filter((k) => ATLAS[k] && open[k]);
    if (see.length) html += '<h3>' + tr('See also') + '</h3><div class="atSee">' + see.map((k) => '<button class="atTile" data-act="see" data-id="' + k + '">' + picture(k, 28) + '<span>' + title(k) + '</span></button>').join('') + '</div>';
    return { html, cls: 'atCardWin', onOpen: Cards.drawPics,
      actions: { see: (b) => UI.open('atlasCard', { id: b.dataset.id, back: { name: 'atlasCard', data } }) } };
  };

  // new cards → one toast that leads to them: the cards of one moment make one line, and a card opened while that line is
  // still on screen joins it ("3 new atlas cards"), never a second line (docs/game-ui.md rule 11)
  let batch = [], batchT = 0, shown = [];
  function onCard(card) {
    batch.push(card);
    if (batchT) return;
    batchT = setTimeout(() => {
      const all = (UI.hasToast('atlas') ? shown : []).concat(batch);
      const list = all.filter((x, i) => all.indexOf(x) === i);
      batch = []; batchT = 0;
      if (!list.length || !G) return;
      shown = list;
      if (list.length === 1) UI.toast('📖 ' + tr('New atlas card: {name}', { name: title(list[0]) }), 'good', () => UI.open('atlasCard', { id: list[0] }), 'atlas');
      else UI.toast('📖 ' + tr('{n} new atlas cards', { n: list.length }), 'good', () => UI.open('atlas'), 'atlas');
      if (typeof HUD !== 'undefined') HUD.update();
    }, ATLAS_TOAST_MS);
  }

  return { onCard, picture, counter: () => counter(openSet()) };
})();
