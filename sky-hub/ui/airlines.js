'use strict';

// Sky Hub — the Airlines screen (SPEC.md › Screens: "Airlines", key A; it stops the game while open): the waiting
// offer (game.offer: the airline's logo, its kind, the flights a day it wants on which aircraft, the charges it would
// pay, the three terms → Accept / a discount / a partnership / Not now; round 7 · group G: the first offer before rank 2 is one deal, Accept and its year), who flies here (logo, kind, flights a
// day, aircraft, mood, its terminal, a discount running), "Who comes if…" (Airlines.whoComes(): what each next one
// lacks; round 7 · group G: only the airlines whose blockers open at this rank or the next, the later kinds one line a rank) and the market in one line that leads to Development's bottlenecks (Market.blocks, round 7 · Д+Е). Also the small notice on the map when an offer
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
      ' · ' + esc(tr('asks until {date}', { date: Calendar.label(o.until, 'gen') })) + '</p></div></div>';
    h += '<div class="facts">' +
      '<div><span>' + esc(tr('Flights a day')) + '</span><b>' + o.flights + '</b></div>' +
      '<div><span>' + esc(tr('Aircraft')) + '</span><b>' + esc(typeName(o.type)) + '</b></div>' +
      '<div><span>' + esc(tr('Terminal')) + '</span><b>' + esc(t ? bTitle(t) : tr('none needed')) + (o.fallback ? ' ⚠️' : '') + '</b></div>' +
      '<div><span>' + esc(tr('Charges')) + '</span><b>' + esc(tr(CHARGE_NAMES[o.charges] || 'Normal')) + '</b></div></div>';
    if (o.fallback) h += '<p class="warn">⚠️ ' + esc(tr('No terminal of its own kind: it flies from another one and is less happy')) + '</p>';
    // round 4 · B32: what each answer brings a month (a rough figure: the airline's flights at this airport's income per flight, less what they cost), now and in its season
    let ev = null;
    try { ev = Invest.offer(o); } catch (e) { ev = null; }
    const sign = (n) => (n < 0 ? '−' : '+') + fmtMoney(Math.abs(n));
    // (round 7 · group G) the first offer of the game, before rank LEVEL_RANK[1]: one deal, Accept and one line of what it brings in a year
    // (round 9 · 9: "+78 M a year" read as the night report's Earned, which is after the upkeep and the wages: the line says what it counts)
    if (Airlines.simpleOffer(o)) {
      const year = ev && ev.accept && ev.accept.total[MONTHS_PER_YEAR];
      return h + '<div class="offerTerms simple"><div class="term first"><button class="btn primary" data-offer="accept">' + esc(tr('Accept')) + '</button>' +
        (year ? '<p class="money">' + esc(tr('About {money} a year from its flights, before the airport\'s upkeep and wages', { money: sign(year) })) + '</p>' : '') + '</div></div>' +
        '<div class="btnRow"><button class="btn secondary" data-offer="no">' + esc(tr('Not now')) + '</button></div></div>';
    }
    // (final pass, rule 1: two paragraphs stood above the buttons) one short line when the airport is short of room; the explanations are folded under the table
    // (round 9 · 30) what is short, by name (the runway, C stands, a terminal's security …), and the way to the bottlenecks
    if (ev && ev.full) {
      const what = (ev.shortWhat || []).map((x) => x.res === 'runway' ? tr('the runway') : /^stand[CEF]$/.test(x.res) ? tr('{code} stands', { code: x.res.slice(-1) })
        : (x.term && run.byId.get(x.term) ? Market.termLabel(run.byId.get(x.term)) + ': ' : '') + (Market.resWord(x.res) || x.res)).filter(Boolean);
      h += '<p class="warn short">⚠️ ' + esc(what.length ? tr('Short of room for its flights ({what}): the figures are cut', { what: what.join(', ') }) : tr('Short of room for its flights: the figures are cut')) +
        ' <button class="btn small" data-act="blocks">' + esc(tr('What to build')) + ' ▸</button></p>';
    }
    // (round 6 · group 6) the terms to choose from: what each gives now and later, in the airport's own money; round 7 · Д+Е: the sums in one table under the terms
    const T = Airlines.terms(o), keys = Object.keys(T), H = OFFER_HORIZONS;
    const best = {};
    if (ev) {
      const top = (f) => keys.reduce((b, k) => (f(ev[k]) > f(ev[b]) + 0.5 ? k : b), keys[0]);
      best.first = top((x) => x.total[H[0]]); best.long = top((x) => x.total[H[1]]); best.far = top((x) => x.total[H[2]]); best.flights = top((x) => x.after);
    }
    const names = { accept: tr('Accept at full fees'), discount: tr('Discount for {y} years', { y: Math.round(T.discount ? T.discount.months / 12 : 2) }), partner: T.partner ? tr('Partnership for {y} years', { y: Math.round(T.partner.months / 12) }) : '' };
    const help = '<details class="termsHelp"><summary>' + esc(tr('How to choose')) + '</summary><p class="fine">' + esc(T.discount && T.discount.old ? tr('A discount cuts the airline\'s fees for two years and brings one more flight a day at once. The money is for this airport as it is now.')
      : tr('Pick what you want first. A discount costs you fees now and pays back with the flights the airline adds when the deal ends; full fees give the most money at first. The figures are for this airport as it is now.')) + '</p>' +
      (ev && ev.full ? '<p class="fine">' + esc(tr('The airport is short of what it would use: its flights may have no room, so the figures are cut and the flights a deal adds are not counted')) + '</p>' : '') + '</details>';
    h += '<div class="offerTerms">';
    for (const k of keys) {
      const t = T[k];
      h += '<div class="term' + (k === 'accept' ? ' first' : '') + '"><button class="btn' + (k === 'accept' ? ' primary' : '') + '" data-offer="' + k + '">' + esc(t.old ? tr('Discount for {y} years', { y: Math.round(t.months / 12) }) + ' (' + tr('+1 flight, −{p} % fees', { p: Math.round(t.cut * 100) }) + ')' : names[k]) + '</button><ul>' +
        '<li>' + esc(tr('{n} flight a day now|{n} flights a day now', { n: t.flights })) + '</li>' +
        '<li>' + esc(t.cut ? tr('Fees −{p} % for {m} months', { p: Math.round(t.cut * 100), m: t.months }) : tr('Full fees')) + '</li>' +
        (t.bonus ? '<li>' + esc(tr('When it ends: +{n} flight a day ({t} in all)|When it ends: +{n} flights a day ({t} in all)', { n: t.bonus, t: t.flights + t.bonus })) + '</li>' : '');
      h += '</ul></div>';
    }
    h += '</div>';
    // (round 7 · Д+Е, rule 9: "compare in a table") what each deal takes in over 1, 3 and 5 years and the flights a day once it ends, the best of each column ★
    if (ev) {
      const cell = (v, on) => '<td' + (on ? ' class="best"' : '') + '>' + v + (on ? ' ★' : '') + '</td>';
      h += '<table class="offerTbl"><tr><th></th>' + H.map((m) => '<th>' + esc(fmtMonths(m)) + '</th>').join('') + '<th>' + esc(tr('flights later')) + '</th></tr>' +
        keys.map((k) => { const t = T[k], v = ev[k], name = k === 'accept' ? tr('Full fees') : t.old ? tr('Discount for {y} years', { y: Math.round(t.months / 12) }) : names[k];
          return '<tr><td>' + esc(name) + '</td>' + cell(fmtMoney(v.total[H[0]]), keys.length > 1 && best.first === k) + cell(fmtMoney(v.total[H[1]]), keys.length > 1 && best.long === k) +
            cell(fmtMoney(v.total[H[2]]), keys.length > 1 && best.far === k) + cell(String(t.flights + (t.bonus || 0)), keys.length > 1 && best.flights === k && v.after > ev.accept.after) + '</tr>'; }).join('') + '</table>' +
        '<p class="fine">' + esc(tr('★ the most in its column')) + '</p>';
    }
    h += help;
    h += '<div class="btnRow"><button class="btn secondary" data-offer="no">' + esc(tr('Not now')) + '</button></div></div>';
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
    if (!ids.length && !game.offer) h += '<p class="muted">' + esc(tr('No airline yet. The first offer comes once the airport works: a terminal, a stand, a runway, a tower and a fire station.')) + '</p>';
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
        const disc = al.disc && game.month < al.disc.until ? ' · ' + (al.disc.bonus ? tr('discount {p} % until {date}, then +{n} flight|discount {p} % until {date}, then +{n} flights', { p: Math.round(al.disc.share * 100), date: Calendar.label(al.disc.until, 'gen'), n: al.disc.bonus }) : tr('discount {p} % until {date}', { p: Math.round(al.disc.share * 100), date: Calendar.label(al.disc.until, 'gen') })) : '';
        const why = Airlines.moodWhy(id);   // (playtest round 4 · D44: the cause beside the mood)
        h += '<div class="al">' + logo(id, 40) + '<div class="alMain"><b>' + esc(label(id)) + '</b><span class="muted">' + esc(kindName(id)) + ' · ' +
          esc(typeName(al.type)) + (t ? ' · ' + esc(bTitle(t)) : '') + esc(disc) + (al.fallback ? ' ⚠️' : '') + '</span>' +
          (why ? '<span class="moodWhy">' + esc(tr('Mood: {why}', { why })) + '</span>' : '') + '</div>' +
          '<div class="alNum"><b>' + Airlines.flightsToday(id) + '</b><span class="muted">' + esc(tr('a day')) + '</span></div>' + mood(al.mood) + '</div>';
      }
      h += '</div>';
    }
    // who comes if
    // (playtest round 4 · D19) the airlines that can come now, then the nearest one of each kind with what it lacks
    // (round 5 · J3) the ones that can come now by kind, a company's arms as one name; (J2) the next ones carry their kind's tag when the name is shared
    const who = Airlines.whoGroups();
    if (who.now.length || who.next.length || who.later.length) {
      h += '<h3>' + esc(tr('Who comes if…')) + '</h3><div class="alList who">';
      if (who.now.length) {
        // (round 9 · 6: full stands hold back only the airlines of their code, so the block waits only when every airline in it does)
        const wait = who.now.every((w) => w.wait);
        h += '<div class="al nowLine"><div class="alMain"><b>' + esc(wait ? Airlines.waitText() || tr('Waiting: too many late tasks') : tr('Can come now')) + ' (' + who.nowCount + ')</b>' +
          who.groups.map((g) => '<span class="nowKind"><i>' + esc(groupName(g.kind)) + '</i> ' + esc(g.items.slice(0, WHO_NOW_NAMES).map((it) => it.text).join(', ') +
            (g.items.length > WHO_NOW_NAMES ? ' ' + tr('and {n} more', { n: g.items.length - WHO_NOW_NAMES }) : '')) + '</span>').join('') +
          '<small class="muted">' + esc(tr('Offers come about every {n} months, and the airlines here add flights only while nothing is full', { n: AIRLINE_OFFER_MONTHS })) + '</small></div></div>';
      }
      // (final playtest · 8: the airlines that need the same in one row, "DHL, UPS, FedEx")
      for (const w of who.rows) h += '<div class="al">' + logo(w.id, 32) + '<div class="alMain"><b>' + esc(w.labels.join(', ')) + '</b><span class="muted">' +
        esc(w.kinds.map((k) => tr((AIRLINE_KINDS[k] || {}).name || '')).join(', ')) + '</span></div>' + '<div class="need">' + esc(w.text) + '</div></div>';
      if (who.more > 0) h += '<p class="fine">' + esc(tr('and {n} more', { n: who.more })) + '</p>';
      // (round 7 · group G) the kinds that wait for what opens two ranks ahead or more: one line a rank
      for (const L of who.later) h += '<p class="fine whoLater">🔒 ' + esc(L.kinds.map((k) => tr(AIRLINE_KINDS[k].name)).join(', ') + ' — ' + Lacks.rankShort(L.rank)) + '</p>';
      h += '</div>';
    }
    // the market in one line (round 7 · Д+Е, rule 6: the bottlenecks live in Development; this line leads there)
    let B = null;
    try { B = Market.blocks(); } catch (e) { B = null; }
    if (B) h += '<h3>' + esc(tr('The market')) + '</h3><p class="marketLine">🚧 ' + esc(B.head + ' · ' + (B.none || tr('{n} bottleneck|{n} bottlenecks', { n: B.count }))) +
      ' <button class="btn small" data-act="blocks">' + esc(tr('Development')) + ' ▸</button></p>';
    setHtml(panel, h);
    paintLogos();
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    if (b.dataset.act === 'blocks') { openScreen('development', { focus: 'blocks' }); return; }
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
