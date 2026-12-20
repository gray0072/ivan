'use strict';

// Sky Hub — the card "What changed in your airport" (2026-12-20, the owner: "on saved maps sell what overlaps the bigger terminal, pause and tell the
// player what happened"): an older save's terminals got their apron reserve (sim/reserve.js Reserve.migrate → game.resReport): the plots shallower,
// the reserve in front of them cleared — the buildings sold for their whole value, the roads taken up and paid back —, the stands moved to where the
// terminals' sizes let them stand. Shown once, over the paused map, when that game is played (continued or a checkpoint restored); its button
// closes it and the report is forgotten. Opened through openScreen('changes') (game.js), like the rank's card.

const ChangesCard = (() => {
  const panel = document.getElementById('changesPanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let timer = 0;

  function render() {
    const r = game && game.resReport;
    if (!r) return;
    let h = '<h1>' + esc(tr('What changed in your airport')) + '</h1>';
    h += '<p>' + esc(tr('The terminals now keep three rows of apron in front of them for their stands. A large terminal opens gates there: up to 12 stands, 18 at an international one, along piers.')) + '</p>';
    const L = [];
    if (r.shallower) L.push(tr('{n} terminal is shallower on the plane side: that ground is now its apron reserve.|{n} terminals are shallower on the plane side: that ground is now their apron reserve.', { n: r.shallower }));
    if (r.sold.length) {
      const names = {};
      for (const s of r.sold) names[s.name] = (names[s.name] || 0) + 1;
      L.push(tr('Sold, because they stood on a reserve: {list}.', { list: Object.keys(names).map((n) => tr(n) + (names[n] > 1 ? ' × ' + names[n] : '')).join(', ') }));
    }
    if (r.roads) L.push(tr('Road and fence tiles taken up from the reserves: {n}.', { n: r.roads }));
    if (r.refund) L.push(tr('Paid back in full: {money}.', { money: fmtMoney(r.refund) }));
    if (r.moved) L.push(tr('Stands moved to where the terminal\'s size lets them stand, the apron under them paved for free: {n}.', { n: r.moved }));
    if (r.kept) L.push(tr('Stands that found no free place keep working where they are: {n}.', { n: r.kept }));
    if (L.length) h += '<ul>' + L.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
    h += '<p class="fine">' + esc(tr('The game is paused. Check the roads and the taxiways to your terminals, then press ▶.')) + '</p>';
    h += '<div class="btnRow"><button class="btn default" data-act="close">' + esc(tr('Continue')) + '</button></div>';
    setHtml(panel, h);
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.act === 'close') { if (game) delete game.resReport; closeScreen(); }
  });
  // a game with a report: the card as soon as the game is on screen (after the menu, the checkpoint's screen)
  function show() {
    if (!game || !game.resReport || preview) return;
    if (state !== 'playing') { timer = setTimeout(show, 500); return; }
    if (typeof NightReport !== 'undefined' && NightReport.visible) { timer = setTimeout(show, 500); return; }
    if (typeof setSpeed === 'function') setSpeed(0);
    openScreen('changes');
  }
  GameEvents.on('loaded', () => { clearTimeout(timer); if (game && game.resReport) timer = setTimeout(show, 300); });
  GameEvents.on('newGame', () => clearTimeout(timer));

  return { open: render, show };
})();
