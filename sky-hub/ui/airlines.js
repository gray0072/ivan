'use strict';

// Sky Hub — the Airlines screen (SPEC.md › Экраны: "Авиакомпании", key A; it stops the game while open): the waiting
// offer (game.offer: the airline's logo, its kind, the flights a day it wants on which aircraft, the charges it would
// pay, the discount it asks → Accept / With a discount for 2 years / Not now), who flies here (logo, kind, flights a
// day, aircraft, mood, its terminal, a discount running), "Who comes if…" (Airlines.whoComes(): what each next one
// lacks) and the market's bottleneck line (Market.summary().line). Also the small notice on the map when an offer
// arrives, which opens this screen. game.js opens it through openScreen('airlines').

const AirlinesScreen = (() => {
  const panel = document.getElementById('airlinesPanel');
  const notice = document.getElementById('offerNotice');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // the notice's logo is one image; the screen's logos (44 and more in a long game) are canvases drawn straight after the HTML is set
  // (round 5 · J4: 44 images as PNG data URLs took half a second to open the screen, the canvases a few hundredths)
  const logoImg = (id, n) => {
    const a = AIRLINES[id];
    if (!a || typeof EmblemArt === 'undefined') return '<span class="logo blank"></span>';
    return '<img class="logo" width="' + n + '" height="' + n + '" alt="" src="' + EmblemArt.url(a.livery, n * 2) + '">';
  };
  const logo = (id, n) => {
    if (!AIRLINES[id] || typeof EmblemArt === 'undefined') return '<span class="logo blank"></span>';
    return '<canvas class="logo" data-lv="' + id + '" data-n="' + n + '" width="' + n * 2 + '" height="' + n * 2 + '" aria-hidden="true"></canvas>';
  };
  function paintLogos() {
    for (const cv of panel.querySelectorAll('canvas.logo[data-lv]')) {
      const a = AIRLINES[cv.dataset.lv], n = +cv.dataset.n;
      cv.style.width = cv.style.height = n + 'px';
      if (a) EmblemArt.logo(cv.getContext('2d'), a.livery, 0, 0, n * 2);
    }
  }
  const kindName = (id) => tr((AIRLINE_KINDS[AIRLINES[id].kind] || {}).name || '');
  const label = (id) => Airlines.label(id);   // (round 5 · J2) the name, with its kind's tag when the company has an arm of another kind
  // (round 5 · J4) the filter of "Flying here" by kind: 'all' or a kind; (J3) the headings of the kinds that can come now
  let filter = 'all';
  const GROUP_NAMES = { business: 'Business jets' };
  const groupName = (k) => tr(GROUP_NAMES[k] || AIRLINE_KINDS[k].tag);
  const typeName = (t) => (AIRCRAFT[t] ? AIRCRAFT[t].name : '');
  const CHARGE_NAMES = { low: 'Low', normal: 'Normal', high: 'High' };
  function mood(v) {
    const face = v >= 70 ? '😀' : v >= 50 ? '🙂' : v >= 30 ? '😐' : '😠';
    return '<span class="mood ' + (v >= 50 ? 'ok' : v >= 30 ? 'mid' : 'bad') + '">' + face + ' ' + Math.round(v) + '</span>';
  }

  function offerHtml(o) {
    const a = AIRLINES[o.airline], t = o.term && run.byId.get(o.term);
    let h = '<div class="offer"><div class="offerHead">' + logo(o.airline, 56) + '<div><h2>' + esc(label(o.airline)) + '</h2><p class="muted">' + esc(kindName(o.airline)) +
      ' · ' + esc(tr('asks until {date}', { date: Calendar.label(o.until) })) + '</p></div></div>';
    h += '<div class="facts">' +
      '<div><span>' + esc(tr('Flights a day')) + '</span><b>' + o.flights + '</b></div>' +
      '<div><span>' + esc(tr('Aircraft')) + '</span><b>' + esc(typeName(o.type)) + '</b></div>' +
      '<div><span>' + esc(tr('Terminal')) + '</span><b>' + esc(t ? tr(bName(t)) : tr('none needed')) + (o.fallback ? ' ⚠️' : '') + '</b></div>' +
      '<div><span>' + esc(tr('Charges')) + '</span><b>' + esc(tr(CHARGE_NAMES[o.charges] || 'Normal')) + '</b></div>' +
      '<div><span>' + esc(tr('Discount asked')) + '</span><b>' + Math.round(o.discount * 100) + ' %</b></div></div>';
    if (o.fallback) h += '<p class="warn">⚠️ ' + esc(tr('No terminal of its own kind: it flies from another one and is less happy')) + '</p>';
    // round 4 · B32: what each answer brings a month (a rough figure: the airline's flights at this airport's income per flight, less what they cost), now and in its season
    let ev = null;
    try { ev = Invest.offer(o); } catch (e) { ev = null; }
    const worth = (v) => {
      if (!v) return '';
      const sign = (n) => (n < 0 ? '−' : '+') + fmtMoney(Math.abs(n));
      const txt = ev.seasonal ? tr('≈ {a} a month now, {b} in season', { a: sign(v.now), b: sign(v.peak) }) : tr('≈ {a} a month', { a: sign(v.now) });
      return '<span class="worth' + (v.now <= 0 && v.peak <= 0 ? ' bad' : '') + '">' + esc(txt) + '</span>';
    };
    if (ev && ev.full) h += '<p class="warn">' + esc(tr('The airport is short of what it would use: its flights may have no room, so the figures are cut and the extra flight of the discount is not counted')) + '</p>';
    h += '<div class="btnRow">' +
      '<button class="btn default" data-offer="accept">' + esc(tr('Accept')) + worth(ev && ev.accept) + '</button>' +
      '<button class="btn" data-offer="discount">' + esc(tr('With a discount for 2 years')) + ' <small>(' + esc(tr('+1 flight, −{p} % fees', { p: Math.round(o.discount * 100) })) + ')</small>' + worth(ev && ev.discount) + '</button>' +
      '<button class="btn secondary" data-offer="no">' + esc(tr('Not now')) + '</button></div></div>';
    return h;
  }

  function render() {
    let h = '<div class="scrHead"><h1>✈️ ' + esc(tr('Airlines')) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    if (game.offer && AIRLINES[game.offer.airline]) h += offerHtml(game.offer);
    // (playtest round 4 · D17) the airlines hold back because the duty officer does too many of the jobs: the cause, on the screen
    const hold = Airlines.holdBack();
    if (hold) h += '<p class="marketLine holdBack">🚧 ' + esc(hold.text) + '</p>';
    // who flies here
    const ids = Object.keys(game.airlines);
    h += '<h3>' + esc(tr('Flying here')) + (ids.length ? ' (' + ids.length + ')' : '') + '</h3>';
    if (!ids.length) h += '<p class="muted">' + esc(tr('No airline yet. The first offer comes once the airport works: a runway, a tower, a fire station, a terminal and a stand.')) + '</p>';
    else {
      // (round 5 · J4) a filter by kind (chips with their counts) once the list is long
      const counts = {};
      for (const id of ids) counts[AIRLINES[id].kind] = (counts[AIRLINES[id].kind] || 0) + 1;
      if (filter !== 'all' && !counts[filter]) filter = 'all';
      if (ids.length > AL_FILTER_MIN) {
        h += '<div class="alFilter" role="group" aria-label="' + esc(tr('Filter by kind')) + '">' +
          [['all', tr('All'), ids.length]].concat(WHO_NOW_ORDER.filter((k) => counts[k]).map((k) => [k, tr(AIRLINE_KINDS[k].tag), counts[k]]))
            .map(([k, name, n]) => '<button class="btn toggle' + (filter === k ? ' on' : '') + '" data-kf="' + k + '">' + esc(name) + ' <small>' + n + '</small></button>').join('') + '</div>';
      }
      h += '<div class="alList">';
      for (const id of ids.filter((x) => filter === 'all' || AIRLINES[x].kind === filter).sort((x, y) => game.airlines[y].flights - game.airlines[x].flights)) {
        const al = game.airlines[id], t = al.term && run.byId.get(al.term);
        const disc = al.disc && game.month < al.disc.until ? ' · ' + tr('discount {p} % until {date}', { p: Math.round(al.disc.share * 100), date: Calendar.label(al.disc.until) }) : '';
        const why = Airlines.moodWhy(id);   // (playtest round 4 · D44: the cause beside the mood)
        h += '<div class="al">' + logo(id, 40) + '<div class="alMain"><b>' + esc(label(id)) + '</b><span class="muted">' + esc(kindName(id)) + ' · ' +
          esc(typeName(al.type)) + (t ? ' · ' + esc(tr(bName(t))) : '') + esc(disc) + (al.fallback ? ' ⚠️' : '') + '</span>' +
          (why ? '<span class="moodWhy">' + esc(tr('Mood: {why}', { why })) + '</span>' : '') + '</div>' +
          '<div class="alNum"><b>' + Airlines.flightsToday(id) + '</b><span class="muted">' + esc(tr('a day')) + '</span></div>' + mood(al.mood) + '</div>';
      }
      h += '</div>';
    }
    // who comes if
    // (playtest round 4 · D19) the airlines that can come now, then the nearest one of each kind with what it lacks
    // (round 5 · J3) the ones that can come now by kind, a company's arms as one name; (J2) the next ones carry their kind's tag when the name is shared
    const who = Airlines.whoGroups();
    if (who.now.length || who.next.length) {
      h += '<h3>' + esc(tr('Who comes if…')) + '</h3><div class="alList who">';
      if (who.now.length) {
        const wait = who.now.some((w) => w.wait);
        h += '<div class="al nowLine"><div class="alMain"><b>' + esc(wait ? tr('Waiting: too many late tasks') : tr('Can come now')) + ' (' + who.nowCount + ')</b>' +
          who.groups.map((g) => '<span class="nowKind"><i>' + esc(groupName(g.kind)) + '</i> ' + esc(g.items.slice(0, WHO_NOW_NAMES).map((it) => it.text).join(', ') +
            (g.items.length > WHO_NOW_NAMES ? ' ' + tr('and {n} more', { n: g.items.length - WHO_NOW_NAMES }) : '')) + '</span>').join('') +
          '<small class="muted">' + esc(tr('Offers come about every {n} months, and the airlines here add flights only while nothing is full', { n: AIRLINE_OFFER_MONTHS })) + '</small></div></div>';
      }
      // (final playtest · 8: the airlines that need the same in one row, "DHL, UPS, FedEx")
      for (const w of who.rows) h += '<div class="al">' + logo(w.id, 32) + '<div class="alMain"><b>' + esc(w.labels.join(', ')) + '</b><span class="muted">' +
        esc(w.kinds.map((k) => tr((AIRLINE_KINDS[k] || {}).name || '')).join(', ')) + '</span></div>' + '<div class="need">' + esc(w.text) + '</div></div>';
      if (who.more > 0) h += '<p class="fine">' + esc(tr('and {n} more', { n: who.more })) + '</p>';
      h += '</div>';
    }
    // the market: what is short and who is not served
    let line = '', seg = '';
    try { line = Market.summary().line; seg = Market.unservedLine(); } catch (e) { line = ''; }
    if (line) h += '<h3>' + esc(tr('The market')) + '</h3><p class="marketLine">🚧 ' + esc(line) + '</p>' + (seg ? '<p class="marketLine segLine">👥 ' + esc(seg) + '</p>' : '');
    panel.innerHTML = h;
    paintLogos();
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    if (b.dataset.kf) { filter = b.dataset.kf; Sfx.click(); render(); return; }
    if (b.dataset.offer) {
      const o = game.offer, r = Actions.answerOffer(b.dataset.offer);
      if (!r.ok) { Hud.banner(r.reason); Sfx.error(); }
      else if (o && b.dataset.offer !== 'no') { Hud.banner('🤝 ' + tr('{name} will fly here', { name: label(o.airline) })); Sfx.done(); }
      else Sfx.click();
      render();
    }
  });

  // the notice on the map while an offer waits (until it is opened or answered)
  // round 3 · U7: the FIRST offer of an airport stops the time once (a pill that glows) until it is opened, dismissed or the time is
  // started by hand: at 4× the months used to pass with the offer unanswered (it goes after OFFER_KEEP_MONTHS)
  let seen = null, firstFor = null, holdFor = null;
  function updateNotice(playing) {
    const o = game && game.offer;
    const show = playing && o && seen !== o.id && AIRLINES[o.airline];
    notice.hidden = !show;
    if (!show) { holdFor = null; return; }
    if (!firstFor && !Object.keys(game.airlines || {}).length && (game.offersMade || 0) <= 1) {
      firstFor = o.id; holdFor = o.id;
      if (run.speed) setSpeed(0);
      Sfx.done();
    }
    if (holdFor === o.id && run.speed) holdFor = null;       // the player started the time himself: no more holding
    const first = holdFor === o.id;
    const key = o.id + (first ? ':first' : '');
    if (notice.dataset.key !== key) {
      notice.dataset.key = key;
      notice.dataset.id = o.id;
      notice.classList.toggle('first', first);
      notice.innerHTML = logoImg(o.airline, 30) + '<span>' + (first ? '⏸ ' : '') + esc(tr('{name} wants to fly here: {n} a day', { name: label(o.airline), n: o.flights })) +
        '</span><b>' + esc(tr('Open')) + ' ▸</b>' + (first ? '<i class="later" data-later="1" title="' + esc(tr('Later')) + '">✖</i>' : '');
    }
  }
  notice.addEventListener('click', (e) => {
    if (e.target.closest('[data-later]')) { seen = notice.dataset.id; holdFor = null; notice.hidden = true; Sfx.click(); setSpeed(lastSpeed || SPEED_DEFAULT); return; }
    if (game && game.offer) seen = game.offer.id;
    holdFor = null;
    openScreen('airlines');
  });

  function open() { if (game && game.offer) seen = game.offer.id; render(); }

  return { open, render, updateNotice };
})();
