'use strict';

// Kingdoms of Life — the start card of a later chapter (session 11a, spec/chapter2.md › 4 "From chapter 1 to
// chapter 2"), opened from the Earth screen once the chapter before is passed. The view `chapterStart` ({ n, back }):
// the decision first — the kingdom (chosen again; the one that last passed the chapter before is picked first), the
// difficulty (what it means in this chapter) and Start; a saved game that is not over is asked about first (it is
// replaced). Then the intro of the era and the legacy of the chapter before: its best stars and what each gives
// (LEGACY_STARS), the molecules known from it. Space / Enter press Start only after the question about a saved game.
// Used by ui/results.js (the Earth screen) and tools/shots.js.

const ChapterUI = (() => {
  let pick = null;   // { n, kingdom, difficulty, ask }

  // the intro of each later chapter: three sentences (spec/chapter2.md › 4)
  const INTRO = {
    2: 'The ice went away. For 80 million years your kingdom has lived in the warm seas again. Now something new is happening at the shore: green.',
    // session 12a (spec/chapter3.md › 4)
    3: 'The dead water is gone. For 20 million years forests have grown in warm swamps, and the air is richer than ever. Something huge is moving in the ferns.',
    // session 13a (spec/chapter4.md › 4)
    4: 'The Great Dying is over. The land is one huge red desert, and the rain comes only in its season. Something with scales is waiting at the waterhole.',
    // session 14a (spec/chapter5.md › 4)
    5: 'The volcanoes are quiet and the dinosaurs are everywhere. Pangaea is breaking apart, and warm seas cover the land. Far away, a rock from space is already on its way.',
    // session 16a (spec/chapter6.md › 4)
    6: 'The dinosaurs are gone, and small furry animals take the empty world. The Earth is hot now, but it will cool step by step. At the end, ice will cover the north.'
  };
  // session 12a: what the known molecules let the capital have from day 1 (chapter 3: the Plant Meadow too)
  const KNOWN_LINE = {
    2: 'You know how to build {list}: the Algae Garden and the Protein Factory stand in your capital from day 1.',
    3: 'You know how to build {list}: the Algae Garden, the Plant Meadow and the Protein Factory stand in your capital from day 1, and Roots and the Grove need no new assembly.'
  };
  KNOWN_LINE[4] = KNOWN_LINE[3];   // session 13a: chapter 4 starts with the same buildings
  // session 14a: chapter 5 knows starch and wax too, so every level of the Meadow is open
  KNOWN_LINE[5] = 'You know how to build {list}: the Algae Garden, the Plant Meadow and the Protein Factory stand in your capital from day 1, and Roots, the Grove, the Seed Meadow and the Cycad Garden need no new assembly.';
  KNOWN_LINE[6] = KNOWN_LINE[5];   // session 16a: chapter 6 starts with chapter 5's buildings
  // session 12a: what the chapter is still missing (spec/chapter3.md › 14: each session ends playable)
  const BUILDING = {
    2: 'This chapter is still being built: it can be won and lost, but its balance comes in the next version.',
    // (session 12e: chapter 3 can be won and lost: its line "… it cannot be won yet" is gone; session 13e: chapter 4's
    // too — "… play it to the end with five kingdoms, but the monsoon and the balance come in the next versions")
    // (session 14a: chapter 5 was a frame — "… but its dinosaurs, light and dark, rafts and balance come in the next
    // versions"; session 14g: they are all in, the balance too, so its line is gone)
    // session 16a: chapter 6 is a frame (spec/chapter6.md › 14): its map, data and pulses, without the rules of 16b–16i;
    // session 16b: the Mammals are in (six kingdoms), their creatures' rules, warm blood's food and the balance are not
    // (session 16e: warm blood's food (16c) and the whole ice age are in; the battle rules come with 16d, so the line
    // names only what is left after both: the balance, the Mammals' own drawings, the lessons)
    6: 'This chapter is still being built: you can play it to the end with six kingdoms, warm blood and the whole ice age, but the balance, the mammals\' own pictures and the lessons come in the next versions.'
  };

  UI.views.chapterStart = (data) => {
    const n = data.n, ch = CHAPTERS[n], from = ch.legacy ? ch.legacy.from : n - 1;
    const prev = Progress.get().chapters[from] || {};
    if (!pick || pick.n !== n) {
      const kings = chapterKingdoms(n);
      pick = { n, kingdom: kings.includes(prev.last) ? prev.last : Settings.kingdom(), difficulty: Settings.difficulty(), ask: false };
    }
    const kings = chapterKingdoms(n);
    const busy = Save.has() && (!G || !G.result);   // a saved game still going on would be replaced
    let html = '<h2>' + tr('Chapter {n}: {name}', { n, name: tr(ch.name) }) + '</h2>';
    // (session 16a: chapter 6 runs up to the last ice age, its era ends at 0)
    html += '<p class="grey">' + tr(ch.eraName) + ', ' + (ch.era[1] > 0 ? tr('{a}–{b} million years ago', { a: ch.era[0], b: ch.era[1] }) : tr('from {a} million years ago to the last ice age', { a: ch.era[0] })) + '</p>';
    // the decision: the kingdom, the difficulty, Start (session 13b: five kingdoms stand in one row of narrower cards, the
    // flag over the name: `.chPick.many`, spec/chapter4.md › 2 decision 15; session 16b: six in chapter 6, the window
    // wider for them, `.six`, spec/chapter6.md › 2 decision 5)
    html += '<div class="decide chPick' + (kings.length > 4 ? ' many' : '') + (kings.length > 5 ? ' six' : '') + '" role="group">' + kings.map((k) => '<button class="kPick" data-act="king" data-k="' + k + '" aria-pressed="' + (k === pick.kingdom) + '">' +
      Cards.pic((c, s) => Art.leader(k, c, s / 2, s / 2 + 1, s * 0.95), 28) + '<span>' + tr(KINGDOMS[k].name) + '</span></button>').join('') + '</div>';
    // session 12b: the picked kingdom's trait in one line (a new kingdom, Flora, is new to everyone)
    html += '<p class="kTraitLine">' + Txt.kingdomTrait(pick.kingdom) + '</p>';
    html += '<div class="decide"><div class="diffPick" role="group">' + DIFFICULTIES.map((d) => '<button data-act="diff" data-d="' + d + '" aria-pressed="' + (d === pick.difficulty) + '">' +
      trIn('difficulty', d[0].toUpperCase() + d.slice(1)) + '</button>').join('') + '</div>';
    if (pick.ask) html += '</div><div class="decide best warn"><span class="lead">' + tr('The saved game will be lost.') + '</span><button class="btn primary" data-act="cancel" data-default>' + tr('Cancel') + '</button>' +
      '<button class="btn danger" data-act="go">' + tr('Start chapter {n}', { n }) + '</button></div>';
    else html += '<button class="btn primary" data-act="start"' + (busy ? '' : ' data-default') + '>' + tr('Start chapter {n}', { n }) + '</button></div>';
    const d = pick.difficulty;
    const dp = { days: ch.cat.days[d], cat: catLow(tr(ch.cat.name)), k: ch.K[d] };
    html += '<p class="grey">' + (ch.needLand ? tr('{days} days before the {cat}, life in {k} biomes needed, one of them on land.', dp) : tr('{days} days before the {cat}, life in {k} biomes needed.', dp)) + '</p>';
    // session 16b: what of a new kingdom comes later (the Mammals' Together and instincts, session 16d), under the
    // decision so Start stays in sight
    if (KINGDOMS[pick.kingdom].soon) html += '<p class="grey kSoon">' + tr(KINGDOMS[pick.kingdom].soon) + '</p>';
    if (INTRO[n]) html += '<p>' + tr(INTRO[n]) + '</p>';
    // session 11f: what survived the chapter before (its biggest stack in a settlement that lived, Progress.record)
    const sv = prev.survivor;
    if (INTRO[n] && sv && UNITS[sv.u] && BIOMES[sv.biome]) html += '<p>' + tr('Your {unit} held on in the {biome}. Their far descendants are here.', { unit: Txt.unit(sv.u), biome: Txt.biome(sv.biome) }) + '</p>';
    // the legacy of the chapter before
    if (ch.legacy) {
      const st = Progress.stars(from).stars;
      html += '<h3>' + tr('From chapter {n}', { n: from }) + ' ' + ResultsUI.starsHtml(st) + '</h3>';
      const rows = [
        [1, tr('Your Leader starts at level {n}.', { n: LEGACY_STARS[1].leaderLevel })],
        [2, tr('+{p} % atoms at the start.', { p: Math.round((LEGACY_STARS[2].atoms - 1) * 100) })],
        [3, tr('The {mol} molecule waits in the store from day 1.', { mol: tr(MOLECULES[ch.legacy.mol || LEGACY_STARS[3].mol].name) })]
      ];
      html += '<table class="tbl stars3"><tbody>' + rows.map(([s, t]) => '<tr><td>' + ResultsUI.starsHtml(s, s) + '</td><td>' + t + '</td><td class="num">' +
        (st >= s ? '<span class="ok">✓</span>' : '<span class="grey">—</span>') + '</td></tr>').join('') + '</tbody></table>';
      const known = (ch.legacy.known || []).filter((m) => MOLECULES[m]).map((m) => tr(MOLECULES[m].name));
      html += '<p>' + tr(KNOWN_LINE[n] || KNOWN_LINE[2], { list: known.join(', ') }) + '</p>';
      const arts = (prev.mols || []).filter((m) => MOLECULES[m] && MOLECULES[m].kind === 'artifact').map((m) => tr(MOLECULES[m].name));
      if (arts.length) html += '<p>' + tr('Blueprints you assembled before are in the Blueprint Book: {list}.', { list: arts.join(', ') }) + '</p>';
    }
    // session 11e: the chapter can be won and lost now (11f: its atlas cards and goal line are in); its balance comes in 11g
    if (BUILDING[n]) html += '<p class="grey">' + tr(BUILDING[n]) + '</p>';
    const start = () => { const k = pick.kingdom, df = pick.difficulty; pick = null; UI.closeAll(); Play.newGame(k, df, n); };
    return {
      html, cls: 'wide chapterWin' + (kings.length > 5 ? ' six' : ''), onOpen: Cards.drawPics,
      actions: {
        king: (b) => { pick.kingdom = b.dataset.k; pick.ask = false; UI.refresh(); },
        diff: (b) => { pick.difficulty = b.dataset.d; Settings.setDifficulty(pick.difficulty); pick.ask = false; UI.refresh(); },
        start: () => { if (busy) { pick.ask = true; UI.refresh(); } else start(); },
        cancel: () => { pick.ask = false; UI.refresh(); },
        go: start
      }
    };
  };

  return { get pick() { return pick; } };
})();
