'use strict';

// Kingdoms of Life — chapter 3's air on the screen (session 12c; sim/air.js, spec/chapter3.md › 7.2–7.3):
//   - AirUI.fireHtml(fire, acts): the part of the week's pop-up (ui/evolution.js weekPopup) about a fire week — what
//     burnt last week (the colonies, the Leaders moved out, the Charcoal left), the patch that will burn in seven days
//     with the ways out (move the Leaders out, keep a Leader in a colony as a firebreak, pause the Peat Bogs: under
//     FIRE_RISK_O2 no fire comes), or that the fire did not come. Its button: Show on the map (the pop-up is small: one button; the Peat Bog's card pauses the bog).
//   - toasts: a pulse that turned Peat Bogs into Coal Seams.
// The map draws the patch and Burnt Ground (render/adventure.js drawFire); the Peat Bog's card is in ui/colony.js, the
// air card in ui/cards.js. Used by ui/evolution.js and game.js.

const AirUI = (() => {
  const where = (x, y) => Txt.biome(biomeAt(x, y));
  const colName = (id) => { const c = colonyById(id); return !c ? '' : c.capital ? tr('Capital') : Txt.biome(biomeAt(c.x, c.y)); };

  function fireHtml(fire, acts) {
    let html = '', btns = '';
    const b = fire.burnt;
    if (b) {
      html += '<p class="warn"><b>🔥 ' + tr('A fire burnt a patch of forest in the {biome}.', { biome: where(b.x, b.y) }) + '</b> ' +
        tr('Too much oxygen makes fires: this one used {n} % of the oxygen.', { n: fmtDec(-b.o2, 1) }) + '</p>';
      for (const c of b.colonies) html += '<p class="' + (c.saved ? 'ok' : 'warn') + '">' + (c.saved ? tr('Your Leader kept a firebreak round {name}: its plants are safe.', { name: colName(c.id) })
        : tr('The plants of {name} burnt: they make no Sugar for {n} days.', { name: colName(c.id), n: FIRE_NO_SUGAR_DAYS })) + '</p>';
      if (b.moved.length) html += '<p>' + tr('Your Leader walked out of the fire: nobody was hurt.') + '</p>';
      if (b.charcoal.length) html += '<p>' + tr('The fire left {n} piles of Charcoal: gather them for {c} C each.', { n: b.charcoal.length, c: CHARCOAL_C }) + '</p>';
    }
    if (fire.calm) html += '<p class="ok">' + tr('The air has less oxygen now: the fire did not come.') + '</p>';
    const w = fire.warn;
    if (w) {
      html += '<p class="warn"><b>🔥 ' + tr('Fire week! The air has {o} % oxygen.', { o: fmtDec(G.o2, 1) }) + '</b> ' +
        tr('In {n} days a patch of forest in the {biome} will burn: it is marked on the map.', { n: Math.max(0, w.day - G.day), biome: where(w.x, w.y) }) + '</p>';
      const ways = [];
      if (w.leaders.length) ways.push(tr('Move your Leaders out of the red patch, or they will have to run.'));
      for (const id of w.colonies) ways.push(tr('{name} is inside: keep a Leader in it as a firebreak, or its plants make no Sugar for a week.', { name: colName(id) }));
      if (G.colonies.some((c) => c.b.peatBog && !c.peatOff)) ways.push(tr('Pause your Peat Bogs: under {n} % oxygen no fire comes.', { n: FIRE_RISK_O2 }));
      if (ways.length) html += '<ul class="ways">' + ways.map((t) => '<li>' + t + '</li>').join('') + '</ul>';
      html += '<p class="fact">' + tr('Fire needs oxygen. The more oxygen, the easier plants burn: fire kept the air from getting richer still.') + '</p>';
      btns += '<button class="btn" data-act="fireMap">' + tr('Show on the map') + '</button>';
      acts.fireMap = () => { UI.closeAll(); Camera.centerOn(w.x, w.y, true); Render.dirty(); };
    }
    return { html, btns };
  }

  // the bogs became Coal Seams at a pulse (sim/air.js pulseAir)
  GameEvents.on('pulse', (rec) => {
    if (!rec || !rec.seams || !rec.seams.length) return;
    const n = rec.seams.reduce((a, s) => a + s.n, 0);
    UI.toast(tr('The swamp dried: your Peat Bog is a Coal Seam now. +{n} C a day: the carbon you buried comes back as coal.', { n }), 'good');
  });

  return { fireHtml };
})();
