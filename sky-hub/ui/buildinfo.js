'use strict';

// Sky Hub — what a building is for, on screen (playtest round 6 · group 3: "show when and why to build a building and what it gives now; once it is built,
// whether more is needed"). One place for it: the static "why and when" of data/buildings.js and the live lines of sim/buildinfo.js, drawn
//  - as the info panel of the build bar (#toolInfo, inside #buildbar above the tabs): it shows for the tool in hand — and for a locked one a tap has
//    just been refused — with the price (and what is lacking, via Lacks), the nights, the running cost, then whether one more is needed (round 7 · Д+Е:
//    the decision first), what it gives now, and why and when to build it (folded once read: game.ui.whySeen); on a phone the price and the verdict, the
//    rest behind "more ▸"; a tap on its title folds it to one line, ✖ puts it away until the next pick;
//  - on a building's card (ui/cards.js: BuildInfoUI.cardHtml): what it gives now and whether one more is needed, a car park's income and costs, a jet
//    bridge's effect.
// The panel redraws only when its text changes. Used by ui/buildbar.js (show / hide / refresh) and ui/cards.js.

const BuildInfoUI = (() => {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const panel = document.getElementById('toolInfo');
  let shown = null, folded = false, hidden = false, last = '', at = 0, cardAt = 0, cardKey = '', cardOut = '';
  let whyOpen = false, moreOpen = false, whyFor = null;   // round 7 · Д+Е: the folded "why" opened, the phone's "more" opened, the tool whose "why" was on screen

  // the data a tool stands for: its type, its option and its static text
  function opt(t) { return t.type === 'runway' ? { len: t.len } : t.type === 'terminal' ? { kind: t.kind } : {}; }
  function whyOf(t) {
    if (t.type === 'terminal') return tr(TERMINAL_KINDS[t.kind].why) + ' ' + tr(BUILDINGS.terminal.why);
    return tr(t.why || (BUILDINGS[t.type] && BUILDINGS[t.type].why) || '', BuildInfo.whyParams(t.type));   // round 7 · A5: runway lengths from data/aircraft.js
  }
  function nightsOf(t) {
    if (t.type === 'runway') return BUILDINGS.runway.nights[t.len];
    if (t.type === 'terminal') return TERMINALS[t.kind][0].nights;
    return (BUILDINGS[t.type] && BUILDINGS[t.type].nights) || 0;
  }
  function staffOf(t) {
    if (t.type === 'terminal') return TERMINALS[t.kind][0].staff;
    return (BUILDINGS[t.type] && BUILDINGS[t.type].staff) || 0;
  }
  const li = (s, cls) => '<li' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(s) + '</li>';

  // the live lines of a type, apart (round 7 · Д+Е, rule 1): the "need more?" verdict first, then the "gives now" list and the payback — no payback when the
  // verdict is No (a "Pays back in 3 months" under "Not yet" was a contradiction)
  function verdictHtml(info) {
    return info.more ? '<p class="biMore ' + (info.more.need === true ? 'yes' : info.more.need === false ? 'no' : 'maybe') + '">' + esc(tr('Do you need more?')) + ' ' + esc(info.more.text) + '</p>' : '';
  }
  function nowHtml(info) {
    let h = '';
    if (info.now.length) h += '<ul class="biNow">' + info.now.map((s) => li(s)).join('') + '</ul>';
    if (info.pays && !(info.more && info.more.need === false)) h += '<p class="biPays ' + (info.pays.need ? 'mid' : info.pays.pays ? 'ok' : 'bad') + '">' + (info.pays.need ? '🧱 ' : '💰 ') + esc(info.pays.text) + '</p>';
    return h;
  }
  function liveHtml(info) { return verdictHtml(info) + nowHtml(info); }
  // the tools whose live lines are shown: a building or a terminal, and (round 6 · group 7) the Level hills tool, (round 7 · К) Buy houses (the other drag
  // tools are not described live)
  const hasLive = (t) => t.type === 'levelHills' || t.type === 'buyHouses' || (!t.drag && (!!BUILDINGS[t.type] || t.type === 'terminal'));
  function safeInfo(t) {
    try { return BuildInfo.of(t.type, opt(t)); } catch (e) { return { now: [], more: null, pays: null, built: 0, queued: 0, cost: 0 }; }
  }

  // ---------- the build bar's panel ----------
  // the line of what the tool costs and what it needs: the price, the nights, the running cost; and, when the money or the rank is short, what is lacking
  function costLine(t, locked, rankText) {
    const price = BuildBar.toolPrice(t), parts = [];
    parts.push('<b>' + esc(t.drag ? tr('{money} a tile', { money: fmtMoney(price) }) : fmtMoney(price)) + '</b>');
    const n = nightsOf(t);
    if (n) parts.push(esc(n === 1 ? tr('1 night') : tr('{n} nights', { n })));
    else if (!t.drag && t.type !== 'bulldoze') parts.push(esc(tr('built at once')));
    const info = hasLive(t) ? safeInfo(t) : null;
    if (info && info.cost > 0) parts.push(esc(tr('{money} a month to run', { money: fmtMoney(info.cost) })));
    const st = staffOf(t);
    if (st) parts.push(esc(tr('{n} staff', { n: st })));
    let h = '<p class="biCost">' + parts.join(' · ') + '</p>';
    // what is lacking: the rank first, then the money (the same words as every other button: Lacks)
    const need = [];
    if (locked) need.push(rankText);
    const m = t.drag ? null : Lacks.money(price);
    if (m) need.push(m.text);
    if (need.length) h += '<p class="biNeed">' + esc(need.join(' · ')) + '</p>';
    return h;
  }
  // (round 7 · Д+Е, rule 1) the panel from the top: the price · nights line, "Do you need more?" with its reason, what it gives now; the generic "Why and when"
  // paragraph is open the first time a tool is shown in a game, then folded behind its title (game.ui.whySeen, kept in the save). On a phone (a short or narrow
  // screen) only the name, the price line and the verdict, the rest behind "more ▸"
  const smallScreen = () => innerHeight <= 520 || innerWidth <= 520;
  function whySeen(id) { return !!(game && game.ui && game.ui.whySeen && game.ui.whySeen[id]); }
  function markWhy(id) { if (!id || !game || !game.ui) return; game.ui.whySeen = game.ui.whySeen || {}; game.ui.whySeen[id] = 1; }
  function renderTool(t, locked, rankText) {
    const name = BuildBar.toolName(t);
    let h = '<div class="biHead"><button class="biTitle" data-bi="fold" aria-expanded="' + (!folded) + '"><b>💡 ' + esc(name) + '</b><span>' + (folded ? '▸' : '▾') + '</span></button>' +
      '<button class="biX" data-bi="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    if (folded) return h;
    const info = hasLive(t) ? safeInfo(t) : { now: [], more: null, pays: null };
    const sec = (title, body) => '<div class="biSec"><h4>' + esc(title) + '</h4>' + body + '</div>';
    h += '<div class="biBody">' + costLine(t, locked, rankText) + verdictHtml(info);
    if (smallScreen() && !moreOpen) return h + '<button class="biLink" data-bi="more">' + esc(tr('more')) + ' ▸</button></div>';
    const why = whyOf(t), now = nowHtml(info);
    h += '<div class="biCols">';
    if (now || hasLive(t)) {
      const built = info.built ? tr('{n} built', { n: info.built }) + (info.queued ? ' · ' + tr('{n} being built', { n: info.queued }) : '') : info.queued ? tr('{n} being built', { n: info.queued }) : tr('None built yet');
      if (now || !t.drag) h += sec(tr('What it gives now') + (t.drag ? '' : ' · ' + built), now);
    }
    if (why) {
      if (!whySeen(t.id) || whyOpen) { h += sec(tr('Why and when to build it'), '<p>' + esc(why) + '</p>'); whyFor = t.id; }
      else h += '<button class="biLink" data-bi="why">' + esc(tr('Why and when to build it')) + ' ▸</button>';
    }
    h += '</div></div>';
    return h;
  }
  function draw(html) {
    if (html === last) return;
    last = html;
    setHtml(panel, html);
    panel.hidden = !html;
    if (typeof BuildBar !== 'undefined') BuildBar.measure();
  }
  // show the tool t (a BUILD_TOOLS entry; `locked`: the rank text when it is not open yet) or put the panel away (t = null)
  function show(t, locked, rankText) {
    // the "why" that was on screen counts as read once the panel moves to another tool or goes away
    if (whyFor && (!t || t.id !== whyFor)) { markWhy(whyFor); whyFor = null; }
    if (!t || !shown || shown.t.id !== t.id) { whyOpen = false; moreOpen = false; }
    shown = t ? { t, locked: !!locked, rankText: rankText || '' } : null;
    if (t) hidden = false;
    refresh(true);
  }
  // (the live lines are worked out at most once a second)
  function refresh(force) {
    if (!game || !shown || hidden) { draw(''); return; }
    const now = performance.now();
    if (!force && now - at < 1000 && last) return;
    at = now;
    draw(renderTool(shown.t, shown.locked && game.rank < BuildBar.unlockRank(shown.t), shown.rankText));
  }
  if (panel) panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bi]');
    if (!b) return;
    if (b.dataset.bi === 'fold') folded = !folded;
    else if (b.dataset.bi === 'close') { hidden = true; if (whyFor) { markWhy(whyFor); whyFor = null; } }
    else if (b.dataset.bi === 'why') whyOpen = true;
    else if (b.dataset.bi === 'more') moreOpen = true;
    Sfx.click();
    refresh(true);
  });

  // ---------- a building's card ----------
  // what the building gives now and whether more is needed (a built building), with a car park's income and costs and a jet bridge's effect
  function cardHtml(b) {
    if (b.type === 'terminal') return '';
    // (worked out at most once a second for a building: the card is redrawn every third of a second)
    const key = b.id + ':' + (b.build ? 1 : 0) + ':' + game.buildings.length + ':' + I18N.lang, now = performance.now();
    if (key === cardKey && now - cardAt < 1000) return cardOut;
    cardKey = key; cardAt = now;
    return (cardOut = cardBuild(b));
  }
  function cardBuild(b) {
    const t = { type: b.type, len: b.len }, info = safeInfo(t);
    let h = '<div class="biCard">';
    if (/^parking/.test(b.type) && !b.build) h += carParkHtml(b);
    else if (info.now.length) h += '<h3>' + esc(tr('What it gives now')) + '</h3>' + liveHtml(Object.assign({}, info, { pays: null }));
    if (/^parking/.test(b.type)) { const m = info.more; if (m) h += '<p class="biMore ' + (m.need === true ? 'yes' : m.need === false ? 'no' : 'maybe') + '">' + esc(tr('Do you need more?')) + ' ' + esc(m.text) + '</p>'; }
    return h + '</div>';
  }
  // the car park: what it earns and what it costs a month, and why (the cars, the places)
  function carParkHtml(b) {
    const c = BuildInfo.carPark(b), M = (n) => fmtMoney(Math.round(n));
    let h = '<h3>' + esc(tr('Income and costs')) + '</h3>';
    const row = (k, v, cls) => '<div class="row"><span>' + esc(k) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(v) + '</b></div>';
    h += row(tr('Places'), tr('{n} · up to {cars} cars a day', { n: fmtNum(c.places), cars: Math.round(c.cars) }));
    h += row(tr('Parking income a month'), '+' + M(c.income), 'ok');
    h += row(tr('Upkeep and wages a month'), '−' + M(c.upkeep + c.wages));
    h += row(tr('Left a month'), (c.net >= 0 ? '+' : '−') + M(Math.abs(c.net)), c.net >= 0 ? 'ok' : 'bad');
    h += '<p class="fine">' + esc(c.fromBooks ? tr('Income: the fee of {fee} a car for each driver who parks, last month\'s books, this car park\'s share by its places.', { fee: M(c.fee) })
      : tr('Income: about {fee} a car for each driver who parks; an estimate until a month is booked.', { fee: M(c.fee) })) + '</p>';
    h += '<p class="fine">' + esc(tr('About {n} cars a day want to park (the drivers among the departing passengers); all your car parks hold {m} a day.', { n: Math.round(c.want), m: Math.round(c.allCars) })) + '</p>';
    return h;
  }
  // a stand's jet bridge: what the upgrade does, with the real minutes, what it costs and when it is worth buying (the card's button is in ui/cards.js)
  function bridgeHtml() {
    const j = BuildInfo.bridge(), M = (n) => fmtMoney(Math.round(n));
    const min = (x) => Math.round(x * 10) / 10;
    let h = '<h3>' + esc(tr('The jet bridge')) + '</h3><ul class="biNow">';
    h += li(tr('Passengers board and leave {p} % faster: an {a} turnaround saves {m} min ({n} passengers), a {b} saves {k} min', { p: Math.round((1 - j.x) * 100), a: j.a320.name, m: min(j.a320.saved), n: j.a320.pax, b: j.b789.name, k: min(j.b789.saved) }));
    h += li(tr('No stairs truck comes to the plane'));
    h += li(tr('The long-haul airlines ({n} of them) fly here only when an E or F stand has a jet bridge', { n: j.longhaul }));
    h += li(tr('Costs {price}, and {month} a month with one more member of staff', { price: M(j.price), month: M(j.month) }));
    h += '</ul><p class="fine">' + esc(tr('It earns nothing by itself: a stand next to a terminal is a contact stand without it (no apron bus, no walk for the passengers); the bridge only speeds the boarding up. It is worth buying for the long-haul airlines.')) + '</p>';
    return h;
  }

  return { show, refresh, cardHtml, bridgeHtml, carParkHtml, whyOf, get shown() { return shown; }, get open() { return !!shown && !hidden && !folded && !!panel && !panel.hidden; } };
})();
