'use strict';

// Sky Hub — placing what the build bar holds (SPEC.md › Building: free-form construction, as City Builder): the ghost under the pointer
// (green where it can stand, yellow where it stands but will not work yet, red where not, the price or the reason next
// to it, every warning under it), turned with ↻ / T (a terminal or an oriented building by its front, a runway by its
// axis); a tap or a click builds; a drag draws a line (taxiway, road, fence: an L from the first tile) or a rectangle
// (apron, land, houses, the bulldozer) with its total price, built as far as the money goes; on a touch screen a big
// building first stands as a ghost, moved by a tap, then ✔ / ✖. Track C: a line or a rectangle that costs more than
// CONFIRM_SHARE of the money (or leaves too little, or a bulldozer that takes down buildings worth more than
// CONFIRM_DEMOLISH) is not built at once but asked about: "Build for X? (Y % of your money)" with ✔ / ✖ (Enter / Esc); a
// refusal for money says how much is short and what the bank would lend; the bulldozer says what it takes down and
// what comes back; the card's Move (free) picks a building up and sets it down with the ghost. A road tunnel is dragged from one end
// to the other (its length; a tap is one tile under the ground, across the taxiway there by itself; ↻ / T turns it); in hand from
// its card, a drag gives it a new length (the new tiles paid, nothing back for fewer). Everything goes through
// sim/actions.js after sim/placement.js' placeCheck. game.js passes the map gestures here and draws `Placing.view()`.

const Placing = (() => {
  const $ = (id) => document.getElementById(id);
  let dir = 0, axis = 'x';
  let tAxis = 'x', tAuto = true;   // a road tunnel's axis; tAuto: it goes across the taxiway under the pointer until ↻ / T is pressed
  let auto = true, effDir = 0;   // (round 5 · group 3) the turn follows the pavement the ghost touches until ↻ / T is pressed; effDir is the one shown
  let hover = null, hoverAt = null, pointer = null, lastTouch = isCoarsePointer;
  let drag = null;          // { tool, x0, y0, x1, y1, check }
  let pending = null;       // { tool, u, v } a ghost waiting for ✔ on a touch screen
  let asking = null;        // { d, check, text } a line or a rectangle waiting for ✔ / Enter: it costs a lot
  let ghostCache = null;    // { key, ghost }
  let moving = null;        // { b, tool } a building picked up by the card's Move, to be set down somewhere
  let apronSeen = null;     // { v, none } whether the map has an apron yet (for the first apron's hint)
  let setDownAt = -1e9;     // when a building was last set down and the tool let go (PLACE_GRACE_MS: the clock still waits)

  const toolOf = (id) => (id ? TOOL_BY_ID[id] : null);
  const curId = () => (moving ? moving.tool : BuildBar.tool);
  function isBig(t) {
    if (!t || t.drag) return false;
    if (t.type === 'runway' || t.type === 'terminal' || t.type === 'tunnel') return true;
    const d = BUILDINGS[t.type];
    return d.w * d.h > 1;
  }

  function picked(id) {
    clear();
    const t = toolOf(id);
    if (!t) return;
    if (t.type === 'runway') axis = curSite().runwayAxis || game.plot.axis || 'x';
    else if (t.type === 'tunnel') { tAxis = 'x'; tAuto = true; }
    else if (BuildBar.oriented(t)) { dir = effDir = Facing.fallback(t.type); auto = true; }
  }

  // the placement of tool t with the pointer at the map point (u, v): { o, check }
  function ghostAt(id, u, v) {
    const t = toolOf(id);
    const key = (moving ? 'mv' + moving.b.id : '') + id + ':' + Math.floor(u * 2) + ':' + Math.floor(v * 2) + ':' + dir + (auto ? 'a' : 'm') + ':' + axis + ':' + tAxis + (tAuto ? 'a' : 'm') + ':' + MapView.version + ':' + Math.round(game.money / 1000) + ':' + game.rank;
    if (ghostCache && ghostCache.key === key) return ghostCache.ghost;
    let o;
    // (round 6 · group 7) a runway's ghost buys the land and fills the water beside it with the click (o.buy): the tip says how much
    if (t.type === 'runway') o = { x: Math.floor(u), y: Math.floor(v), axis, buy: true };
    // a road tunnel by the tile under the pointer, the middle of it: one tile under the ground (a moved one keeps its length), across the
    // taxiway there by itself (a drag sets both ends: spanGhost)
    else if (t.type === 'tunnel') {
      const x = Math.floor(u), y = Math.floor(v);
      o = { x, y, axis: tAuto && !moving ? tunnelAxisAt(x, y, tAxis) : tAxis, len: moving ? moving.b.len : 1, buy: true };
    } else {
      // (round 5 · group 3) a building with a front is turned to the taxiway, apron or road it touches, wherever the pointer is
      const best = auto && BuildBar.oriented(t) ? Facing.best(t.type, t.kind, u, v, dir) : null, d = best ? best.dir : dir;
      const fp = t.type === 'terminal' ? footprint('terminal', { kind: t.kind, dir: d }) : footprint(t.type, { dir: BUILDINGS[t.type].oriented ? d : 0 });
      // (round 7 · Ж) as a runway's: the land under it is bought, its hills levelled, its water filled with the click (o.buy) — the tip says so
      o = best ? { x: best.o.x, y: best.o.y, dir: d, buy: true } : { x: Math.floor(u - fp.w / 2 + 0.5), y: Math.floor(v - fp.h / 2 + 0.5), dir: BuildBar.oriented(t) ? d : 0, buy: true };
      if (BuildBar.oriented(t)) effDir = d;
    }
    const check = moving ? moveCheck(moving.b, o) : placeCheck(id, o);
    const ghost = { tool: id, o, check, fp: check.fp };
    ghostCache = { key, ghost };
    return ghost;
  }
  // a road tunnel dragged from one end to the other (a new one, or one in hand from its card's Move: a new length) → { tool, o, check, fp }
  function spanGhost(d) {
    const o = { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, buy: true };
    const check = moving ? moveCheck(moving.b, o) : placeCheck(d.tool, o);
    return { tool: d.tool, o, check, fp: check.fp };
  }
  const isSpan = (id) => { const t = toolOf(id); return !!t && !!t.span; };

  function view() {
    const id = curId();
    let ghost = null, line = null;
    if (drag && drag.span) ghost = drag.ghost;
    else if (drag) line = { tool: drag.tool, check: drag.check };
    else if (asking && asking.one) ghost = { tool: asking.one.tool, o: asking.one.o, check: asking.check, fp: asking.check.fp };
    else if (asking) line = { tool: asking.d.tool, check: asking.check };
    else if (pending) ghost = ghostAt(pending.tool, pending.u, pending.v);
    else if (id && !toolOf(id).drag && hoverAt && !lastTouch) ghost = ghostAt(id, hoverAt.u, hoverAt.v);
    return { tool: id, ghost, line, hover: lastTouch ? null : hover, moving: moving ? moving.b : null };
  }
  // the noise a runway ghost would make (house units), for the noise legend; null with no runway ghost
  function ghostNoise() {
    const v = view();
    return v.ghost && v.ghost.check && v.ghost.check.zones && v.ghost.check.noiseUnits !== undefined ? v.ghost.check.noiseUnits : null;
  }

  // ---------- what a purchase asks first ----------
  // the money a line or a rectangle really spends: its steps as far as the money goes
  function spending(c) {
    let m = game.money, sum = 0;
    for (const s of c.steps || []) { if (m < s.cost) break; m -= s.cost; sum += s.cost; }
    return sum;
  }
  // how many of a line's or a rectangle's steps the money pays
  function affordable(c) {
    let m = game.money, n = 0;
    for (const s of c.steps || []) { if (m < s.cost) break; m -= s.cost; n++; }
    return n;
  }
  // what a bulldozer would take down: { list: [b], value, back, text } or null with no building in it
  function bulldozeInfo(c) {
    const bs = (c.steps || []).filter((s) => s.b).map((s) => s.b);
    if (!bs.length) return null;
    const value = bs.reduce((s, b) => s + (b.value || 0), 0), back = Math.round(value * DEMOLISH_REFUND);
    return { list: bs, value, back };
  }
  function bulldozeLines(info) {
    const out = info.list.slice(0, 2).map((b) => tr('{name}: −{value}, back +{back}', { name: tr(bName(b)), value: fmtMoney(b.value || 0), back: fmtMoney(Math.round((b.value || 0) * DEMOLISH_REFUND)) }));
    if (info.list.length > 2) out.push(tr('and {n} more buildings', { n: info.list.length - 2 }));
    return out;
  }
  // the question a line or a rectangle asks before it is built, or '' (just build it)
  function question(toolId, c) {
    const t = toolOf(toolId);
    if (!t || !c || !c.steps || !c.steps.length || !c.ok) return '';
    const price = countryDef().price;
    if (t.type === 'bulldoze') {
      const info = bulldozeInfo(c);
      if (!info || info.value <= CONFIRM_DEMOLISH * price) return '';
      return tr('Demolish for good? {lines}', { lines: bulldozeLines(info).join(' · ') });
    }
    const spend = spending(c), n = affordable(c), m = c.steps.length;
    const buy = t.type === 'buyLand' || t.type === 'buyHouses', left = game.money - spend;
    const p = Math.round(spend / Math.max(1, game.money) * 100);
    // (round 5 · H8) the money covers only part of it: say so, with the tiles that will be built
    if (n > 0 && n < m) return tr(buy ? 'Buy {n} of {m} tiles for {money}? ({p} % of your money)' : 'Build {n} of {m} tiles for {money}? ({p} % of your money)', { n, m, money: fmtMoney(spend), p });
    const kind = confirmKind(spend);
    if (kind === 'share') return tr(buy ? 'Buy for {money}? ({p} % of your money)' : 'Build for {money}? ({p} % of your money)', { money: fmtMoney(spend), p });
    if (kind === 'keep') return tr(buy ? 'Buy for {money}? Only {left} would be left' : 'Build for {money}? Only {left} would be left', { money: fmtMoney(spend), left: fmtMoney(Math.max(0, left)) });
    return '';
  }
  // a single building (a click on the map, not a line): asked about when it costs a lot (a runway, a terminal); '' = build it
  function questionOne(c) {
    const all = c ? (c.total || c.cost) : 0;
    if (!c || !c.ok || !(all > 0)) return '';
    // (round 9 · 5: the fuel farm was built for 15 M beside no paving and did not work, without a word) a building that cannot work where it stands is asked about
    if ((c.warnings || []).indexOf(tr('No taxiway or apron next to it: draw a taxiway to it')) >= 0) return tr('Build it anyway for {money}? It will not work: {why}', { money: fmtMoney(all), why: tr('No taxiway or apron next to it: draw a taxiway to it') });
    const kind = confirmKind(all), p = Math.round(all / Math.max(1, game.money) * 100);
    if (kind === 'share') return tr('Build for {money}? ({p} % of your money)', { money: fmtMoney(all), p });
    if (kind === 'keep') return tr('Build for {money}? Only {left} would be left', { money: fmtMoney(all), left: fmtMoney(Math.max(0, game.money - all)) });
    return '';
  }
  function showAsk(text) {
    const box = $('askBox');
    box.innerHTML = '<b>' + esc(text) + '</b>' + (lastTouch ? '' : '<small>' + esc(tr('Enter builds · Esc cancels')) + '</small>');
    box.hidden = false;
    $('confirmBar').hidden = false;
    $('placeRot').hidden = true;
  }

  // ---------- the tip by the pointer ----------
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // the smallest apron that parks three stands, for the first apron's hint
  function apronHint() {
    if (!apronSeen || apronSeen.v !== MapView.version) apronSeen = { v: MapView.version, none: game.layer.indexOf(L_APRON) < 0 };
    if (!apronSeen.none) return '';
    const tiles = MINIMAL_AIRPORT.tiles.apron, rows = 2, price = BUILDINGS.apron.price * priceMul();
    return tr('The smallest apron for 3 stands: {rows} rows of {cols} tiles = {money}', { rows, cols: tiles / rows, money: fmtMoney(tiles * price) });
  }
  function lineTip(toolId, c) {
    const bull = toolId === 'bulldoze';
    const info = bull ? bulldozeInfo(c) : null;
    let html = '';
    if (c.steps && c.steps.length) {
      html = (bull ? '🚜 ' : '') + '<b' + (c.ok ? '' : ' class="bad"') + '>' + esc(fmtMoney(c.cost)) + '</b> · ' + esc(tr('{n} tile|{n} tiles', { n: c.steps.length }));
      if (info) for (const s of bulldozeLines(info)) html += '<div class="warn">' + esc(s) + '</div>';
      for (const s of lineGround(c)) html += '<div class="warn buyLine">' + esc(s) + '</div>';
      if (toolId === 'buyHouses') for (const s of housesLines(c)) html += '<div class="warn buyLine">' + esc(s) + '</div>';
      if (!c.ok && c.reason) {
        html += '<div class="bad">' + esc(c.short > 0 ? lackText(c.short, false, c.cost) : Lacks.text({ ok: false, reason: c.reason, detail: c.detail }, { price: false })) + '</div>';
        if (c.short > 0) { const a = loanAdvice(c.short); if (a) html += '<div class="warn">' + esc(a) + '</div>'; }
      } else if (c.warnings && c.warnings.length) html += c.warnings.slice(-2).map((w) => '<div class="warn">' + esc(w) + '</div>').join('');
      if (c.ok && !bull && game.money > 0) {
        const p = Math.round(spending(c) / game.money * 100);
        if (spending(c) >= CONFIRM_FLOOR * countryDef().price && p >= CONFIRM_SHARE * 100) html += '<div class="warn">' + esc(tr('{p} % of your money', { p })) + '</div>';
      }
      if (toolId === 'apron') { const h = apronHint(); if (h) html += '<div class="warn">' + esc(h) + '</div>'; }
    } else if (c.reason) html = '<span class="bad">' + esc(Lacks.text({ ok: false, reason: c.reason, detail: c.detail }, { price: false })) + '</span>';
    return html;
  }
  // (round 7 · К) what buying these houses gives: "Gives: the land is yours, about 14 houses move away" and the Neighbours line — the points the
  // noise over them took, or that quiet houses change nothing (sim/placement.js housesEffect)
  function housesLines(c) {
    const e = housesEffect((c.steps || []).map((s) => [s.x, s.y]));
    if (!e.tiles) return [];
    const out = [tr('Gives: the land is yours, about {n} house moves away|Gives: the land is yours, about {n} houses move away', { n: e.houses })];
    if (!e.loud) out.push(tr('Neighbours: no change, no noise over these houses'));
    else if (e.pts >= METER_PART_MIN) out.push(tr('Neighbours: +{n}, the noise over {h} house goes|Neighbours: +{n}, the noise over {h} houses goes', { n: Math.round(e.pts), h: e.loud, count: e.loud }));
    else out.push(tr('Neighbours: less than +1 now, few flights over {h} house|Neighbours: less than +1 now, few flights over {h} houses', { h: e.loud, count: e.loud }));
    return out;
  }
  // (round 7 · Ж) the land a drawn paving buys and the hills it levels on its way: "Land to buy: 6 tiles, 3 M", "Hills: 2 tiles, level them for 9 M"
  function lineGround(c) {
    const buy = [], hills = [];
    let land = 0, level = 0;
    for (const s of c.steps || []) { if (s.land) { buy.push([s.x, s.y]); land += s.land; } if (s.level) { hills.push([s.x, s.y]); level += s.level; } }
    return buy.length || hills.length ? groundLines({ buy, land, hills, level, water: [] }) : [];
  }
  function ghostTip(c, t, v) {
    const all = c.total || c.cost;
    const price = moving && !all ? tr('Move: free') : fmtMoney(all);
    const fx = c.fix && c.fix.go ? c.fix : null;
    let html;
    // (round 7 · Ж, rule 4) a building that takes its ground with it says the act first: "Level and build · 24 M", then each part with its price
    if (c.ok && fx) html = '<b>' + esc(fx.head + ' · ' + price) + '</b>' + fx.lines.map((s) => '<div class="warn buyLine">' + esc(s) + '</div>').join('');
    else if (c.ok) html = '<b>' + esc(price) + '</b>';
    else if (c.short > 0) {
      html = '<b>' + esc(price) + '</b> <span class="bad">' + esc(lackText(c.short, false, all)) + '</span>';
      const a = loanAdvice(c.short);
      if (a) html += '<div class="warn">' + esc(a) + '</div>';
    } else html = '<span class="bad">' + esc(Lacks.text({ ok: false, reason: c.reason, detail: c.detail }, { price: false })) + '</span>';
    if (!c.ok && c.fix && c.short > 0) html += c.fix.lines.map((s) => '<div class="warn buyLine">' + esc(s) + '</div>').join('');
    // (round 6 · group 7) a runway that takes land and water with it says what, first: the amber tiles are bought, the blue ones filled
    if (c.zones && (c.ok || c.soft || c.short > 0)) for (const s of runwayBuyLines(c)) html += '<div class="warn buyLine">' + esc(s) + '</div>';
    // (round 9 · 24) while the build guide leads the first airport, what its next steps bring (the apron, the runway, a taxiway,
    // the road) is not a warning: one calm line instead of the yellow ones
    const early = guiding(), next = nextSteps();
    const ahead = early ? (c.warnings || []).filter((s) => next.indexOf(s) >= 0).concat(c.lacks || []) : [];
    // a terminal that stands but will not work yet: yellow, and what it lacks
    if (c.ok && c.lacks && c.lacks.length && !early) html += '<div class="crit">' + esc(tr('This terminal will not work yet: {list}', { list: c.lacks.join(', ') })) + '</div>';
    if (c.ok && ahead.length) html += '<div class="hintLine">' + esc(tr('Works once the next steps of the build guide are done')) + '</div>';
    // (what a terminal lacks is said once, in the red line above)
    const said = (c.ok && c.lacks && c.lacks.length) || early ? next : [];
    const w = (c.warnings || []).filter((s) => (!/^(Clearing|Embankment)/.test(s) || c.ok) && said.indexOf(s) < 0);
    for (const s of w.slice(0, TIP_WARNINGS)) html += '<div class="warn">' + esc(s) + '</div>';
    // a runway: where to put it
    if (t && t.type === 'runway' && !moving && v) { const h = runwayAdvice(v); if (h) html += '<div class="hintLine">' + esc(h) + '</div>'; }
    // (round 9 · 29) what the ghost's colours mean
    if (t && t.type === 'runway') html += '<div class="hintLine">' + esc(tr('White band: the safety strip, keep it clear · orange to red: its noise · red houses: the neighbours who hear it')) + '</div>';
    // a road tunnel: its length, and how to change it
    if (t && t.type === 'tunnel' && c.fp && c.fp.len >= 1) html += '<div class="hintLine">' + esc(tr('Under the ground: {n} tile|Under the ground: {n} tiles', { n: c.fp.len }) + ' · ' + tr('drag from one end to the other for another length')) + '</div>';
    return html;
  }
  // (round 9 · 24) the build guide leads (ui/hints.js guide(): rank 1, no airline, the airport not working yet)
  function guiding() { return game.rank <= 1 && !Object.keys(game.airlines || {}).length && !Market.works().ok; }
  // the warnings the guide's next steps clear
  function nextSteps() { return [tr('No apron on the plane side'), tr('Not connected to a runway'), tr('No road'), tr('The road does not reach the highway')]; }
  // the first runway: the plot's edge, along its long side (the start plot's frame: b = 0 is the runway's side) —
  // said while the ghost is somewhere else (track C: a runway through the middle of the plot leaves no room for the rest)
  function runwayAdvice(g) {
    const P = game.plot, F = P && P.frame;
    if (!F || game.buildings.some((b) => b.type === 'runway') || curSite().runwayAxis) return '';
    const b = (g.o.x - F.ox) * F.bx + (g.o.y - F.oy) * F.by;
    if (axis === P.axis && b <= RUNWAY_STRIP + 1) return '';
    // (round 5 · group 3) with a terminal and its apron standing the runway goes beyond the apron, on the terminal's airside
    if (game.buildings.some((o) => o.type === 'terminal')) return tr('Best on the plane side, at the edge of your plot past the apron, along the terminal\'s front: keep the apron out of its safety strip');
    return tr('Best at the edge of your plot, along its long side: the buildings go on the other side');
  }
  function updateTip(v, playing) {
    const tip = $('tip');
    let html = '', x = 0, y = 0, box = null;
    if (asking) html = '';                 // the question box says it all
    else if (playing && v.line && v.line.check) html = lineTip(v.line.tool, v.line.check);
    else if (playing && v.ghost) html = ghostTip(v.ghost.check, toolOf(v.tool), v.ghost);
    else if (playing && v.tool && !asking && !drag && pointer && !lastTouch && toolOf(v.tool) && toolOf(v.tool).drag && hover) {
      // a line tool in hand with nothing drawn yet: the first apron's size, what the bulldozer is over
      if (v.tool === 'apron') html = esc(apronHint());
      else if (v.tool === 'bulldoze') {
        const c = placeCheck('bulldoze', { x0: hover.x, y0: hover.y, x1: hover.x, y1: hover.y }), info = bulldozeInfo(c);
        if (info) html = '🚜 ' + bulldozeLines(info).map((s) => esc(s)).join('<br>');
      }
    }
    if (html && pending && v.ghost && v.ghost.fp) {
      const fp = v.ghost.fp;
      // a ghost waiting for ✔ (a touch screen): the tip goes above its outline, below it when there is no room, so it never hides it
      const cs = [[fp.x, fp.y], [fp.x + fp.w, fp.y], [fp.x, fp.y + fp.h], [fp.x + fp.w, fp.y + fp.h]].map(([a, b]) => Iso.mapToScreen(a, b, 0));
      box = { cx: cs.reduce((s, p) => s + p[0], 0) / 4, top: Math.min.apply(null, cs.map((p) => p[1])), bottom: Math.max.apply(null, cs.map((p) => p[1])) };
    } else if (html && pointer) {
      x = pointer.x + 18; y = pointer.y + 16;
    } else html = '';
    if (!html) { if (tip.style.display !== 'none') tip.style.display = 'none'; return; }
    if (tip.dataset.html !== html) { tip.dataset.html = html; tip.innerHTML = html; }
    tip.style.display = 'block';
    if (box) x = box.cx - tip.offsetWidth / 2;
    // (final playtest · 2) never over the HUD's rows it would cross (a phone: the speeds and the round buttons under the chips): below them
    const left = Math.round(clamp(x, 4, window.innerWidth - tip.offsetWidth - 4)), right = left + tip.offsetWidth;
    let minTop = 4;
    const hud = $('hud');
    if (hud && !hud.hidden) {
      for (const el of hud.querySelectorAll('.hudRow > *')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height && r.left < right && r.right > left) minTop = Math.max(minTop, r.bottom + 6);
      }
    }
    if (box) { y = box.top - tip.offsetHeight - 10; if (y < Math.max(70, minTop)) y = box.bottom + 10; }
    tip.style.left = left + 'px';
    tip.style.top = Math.round(Math.max(minTop, Math.min(y, window.innerHeight - tip.offsetHeight - 4))) + 'px';
  }

  // ---------- doing it ----------
  function place(id, o) {
    const r = Actions.place(id, o);
    if (r.ok) {
      // (round 5) a runway, a terminal, a tower, a fire station, a fuel farm … is set down once: the hand is empty again;
      // a stand, a car park or a bus stop stays in it for the next one (PLACE_KEEP_TOOLS)
      if (PLACE_KEEP_TOOLS.indexOf(id) < 0 && BuildBar.tool === id) { setDownAt = performance.now(); BuildBar.pick(null); }
      const early = guiding(), next = nextSteps();
      if (r.lacks && r.lacks.length && !early) Hud.banner('⚠️ ' + tr('This terminal will not work yet: {list}', { list: r.lacks.join(', ') }));
      else {
        const w = (r.warnings || []).filter((s) => !/^(Clearing|Embankment|Money for)/.test(s) && !(early && next.indexOf(s) >= 0));
        if (w.length) Hud.banner('⚠️ ' + w[0]);
        else if (r.bought || r.filled || r.levelled) Hud.banner(buyBanner(r));
      }
    }
    return r;
  }
  // (round 6 · group 7) the line after a runway took land and water with it: "Land bought: 24 tiles · Water filled: 4 tiles · 76 M"
  function buyBanner(r) {
    const parts = [];
    if (r.bought) parts.push(tr('Land bought: {n} tile|Land bought: {n} tiles', { n: r.bought }));
    if (r.levelled) parts.push(tr('Hills levelled: {n} tile|Hills levelled: {n} tiles', { n: r.levelled }));
    if (r.filled) parts.push(tr('Water filled: {n} tile|Water filled: {n} tiles', { n: r.filled }));
    return '🏷️ ' + parts.join(' · ') + ' · ' + fmtMoney(r.cost);
  }
  // a line or a rectangle: asked about first when it costs a lot, else built at once
  function applyDrag(d) {
    const c = placeCheck(d.tool, d), q = question(d.tool, c);
    if (q) { asking = { d: { tool: d.tool, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, buy: true }, check: c, text: q }; showAsk(q); Sfx.click(); return { ok: false, asked: true }; }
    return Actions.tiles(d.tool, d.x0, d.y0, d.x1, d.y1, true);
  }
  function clear() {
    drag = null;
    moving = null;
    pending = null;
    asking = null;
    $('confirmBar').hidden = true;
    $('askBox').hidden = true;
    ghostCache = null;
  }
  function confirm() {
    if (asking) {
      const a = asking;
      asking = null;
      $('confirmBar').hidden = true;
      $('askBox').hidden = true;
      if (a.one) place(a.one.tool, a.one.o);
      else Actions.tiles(a.d.tool, a.d.x0, a.d.y0, a.d.x1, a.d.y1, true);
      return;
    }
    if (!pending) return;
    const g = ghostAt(pending.tool, pending.u, pending.v);
    const r = moving ? doMove(g.o) : place(pending.tool, g.o);
    if (r.ok) clear();
  }
  function rotate() {
    const t = toolOf(pending ? pending.tool : curId());
    if (!t || !BuildBar.oriented(t)) return false;
    if (t.type === 'runway') {
      if (curSite().runwayAxis) { Hud.banner(tr('In the valley a runway runs only along it')); return true; }
      axis = axis === 'x' ? 'y' : 'x';
    } else if (t.type === 'tunnel') {
      // the axis the ghost shows (it may have turned across a taxiway by itself) turns, and stays so
      const shown = ghostCache && ghostCache.ghost.tool === t.id && ghostCache.ghost.fp ? ghostCache.ghost.fp.axis : tAxis;
      tAxis = shown === 'x' ? 'y' : 'x'; tAuto = false;
    } else { dir = (effDir + 1) % 4; auto = false; }
    ghostCache = null;
    Sfx.click();
    return true;
  }

  // the card's Move: b is in hand until it is set down (a click, or ✔ on a touch screen) or Esc
  function doMove(o) {
    const b = moving.b, name = bTitle(b);
    const r = Actions.move(b.id, o);
    if (r.ok) {
      // (round 4b · I5) what the move broke (a contact stand now remote, a runway no taxiway reaches) is said with it
      const broke = r.moveWarnings && r.moveWarnings.length ? ' · ⚠️ ' + r.moveWarnings[0] : '';
      Hud.banner((r.cost > 0 ? tr('{name} moved: {money}', { name, money: fmtMoney(r.cost) }) : game.phase === 'night' && !run.speed ? tr('{name} moved: free. Press ▶ or Space to go on', { name }) : tr('{name} moved: free', { name })) + broke);
      clear();
    }
    return r;
  }
  function startMove(b) {
    BuildBar.pick(null);
    clear();
    const t = toolOfBuilding(b);
    if (!t) return;
    moving = { b, tool: t.id };
    if (t.type === 'runway') axis = b.axis;
    else if (t.type === 'tunnel') { tAxis = b.axis; tAuto = false; }
    else { dir = effDir = b.dir || 0; auto = true; }
    $('rotBtn').hidden = !BuildBar.oriented(t);
    Hud.banner(tr('Pick a new place for it: free · Esc cancels'));
    if (lastTouch) {
      pending = { tool: t.id, u: b.x + b.w / 2, v: b.y + b.h / 2 };
      $('confirmBar').hidden = false;
      $('placeRot').hidden = !BuildBar.oriented(t);
    }
  }

  // ---------- the map's gestures (from game.js) ----------
  function onHover(x, y) {
    lastTouch = false;
    // (round 9 · 23) the pointer over a panel, a tool button or the hint card is not over the map: no ghost, no tip there
    if (x !== null && !drag && typeof document !== 'undefined' && document.elementFromPoint) {
      const el = document.elementFromPoint(x, y);
      if (el && el.id !== 'map') x = y = null;
    }
    pointer = x === null ? null : { x, y };
    hover = x === null ? null : Iso.tileAt(x, y);
    hoverAt = x === null ? null : Iso.screenToMap(x, y);
  }
  // → true when the tap was a building action (else game.js opens a card)
  function onTap(x, y, touch) {
    lastTouch = touch;
    const id = curId(), t = toolOf(id);
    if (!t) return false;
    if (asking) { asking = null; $('confirmBar').hidden = true; $('askBox').hidden = true; }
    const m = Iso.screenToMap(x, y), tile = Iso.tileAt(x, y);
    if (t.drag) {
      if (tile) applyDrag({ tool: id, x0: tile.x, y0: tile.y, x1: tile.x, y1: tile.y, buy: true });
      return true;
    }
    if (moving) {
      if (touch) { pending = { tool: id, u: m.u, v: m.v }; ghostCache = null; $('confirmBar').hidden = false; $('placeRot').hidden = !BuildBar.oriented(t); }
      else doMove(ghostAt(id, m.u, m.v).o);
      return true;
    }
    if (touch && isBig(t)) {
      pending = { tool: id, u: m.u, v: m.v };
      ghostCache = null;
      $('confirmBar').hidden = false;
      $('placeRot').hidden = !BuildBar.oriented(t);
      return true;
    }
    // (round 5 · H8) a costly single building asks first, as a line does; the ✔ of a touch screen's ghost is the answer already
    const g = ghostAt(id, m.u, m.v), q = questionOne(g.check);
    if (q) { asking = { one: { tool: id, o: g.o }, check: g.check, text: q }; showAsk(q); Sfx.click(); return true; }
    place(id, g.o);
    return true;
  }
  function onDragStart(x, y, touch) {
    lastTouch = touch;
    if (isSpan(curId())) {
      if (asking) { asking = null; $('confirmBar').hidden = true; $('askBox').hidden = true; }
      pending = null; $('confirmBar').hidden = true;
      const m = Iso.screenToMap(x, y);
      const tx = clamp(Math.floor(m.u), 0, game.W - 1), ty = clamp(Math.floor(m.v), 0, game.H - 1);
      drag = { tool: curId(), x0: tx, y0: ty, x1: tx, y1: ty, span: true, ghost: null };
      drag.ghost = spanGhost(drag);
      return 'line';
    }
    const id = BuildBar.tool, t = toolOf(id);
    if (t && t.drag) {
      if (asking) { asking = null; $('confirmBar').hidden = true; $('askBox').hidden = true; }
      const m = Iso.screenToMap(x, y);
      const tx = clamp(Math.floor(m.u), 0, game.W - 1), ty = clamp(Math.floor(m.v), 0, game.H - 1);
      drag = { tool: id, x0: tx, y0: ty, x1: tx, y1: ty, check: null, buy: true };     // (round 7 · Ж: a paving takes its land and hills)
      drag.check = placeCheck(id, drag);
      return 'line';
    }
    return 'pan';
  }
  function onDragMove(x, y) {
    pointer = { x, y };
    if (!drag) return;
    const m = Iso.screenToMap(x, y);
    const tx = clamp(Math.floor(m.u), 0, game.W - 1), ty = clamp(Math.floor(m.v), 0, game.H - 1);
    if (tx === drag.x1 && ty === drag.y1) return;
    drag.x1 = tx; drag.y1 = ty;
    if (drag.span) { drag.ghost = spanGhost(drag); return; }
    drag.check = placeCheck(drag.tool, drag);
  }
  function onDragEnd() {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.span) { applySpan(d); return; }
    applyDrag(d);
  }
  // a road tunnel let go after a drag: built (or the one in hand set down), asked about first when it costs a lot; a drag that ends on
  // its first tile is a tap there (one tile under the ground)
  function applySpan(d) {
    if (d.x0 === d.x1 && d.y0 === d.y1) {
      const m = { u: d.x0 + 0.5, v: d.y0 + 0.5 };
      if (lastTouch) { pending = { tool: d.tool, u: m.u, v: m.v }; ghostCache = null; $('confirmBar').hidden = false; $('placeRot').hidden = false; return; }
      const g = ghostAt(d.tool, m.u, m.v);
      if (moving) { doMove(g.o); return; }
      const q = questionOne(g.check);
      if (q) { asking = { one: { tool: d.tool, o: g.o }, check: g.check, text: q }; showAsk(q); Sfx.click(); return; }
      place(d.tool, g.o);
      return;
    }
    const g = d.ghost || spanGhost(d);
    if (moving) { doMove(g.o); return; }       // (a refusal: its banner comes from the cantBuild event, game.js)
    const q = questionOne(g.check);
    if (q) { asking = { one: { tool: d.tool, o: g.o }, check: g.check, text: q }; showAsk(q); Sfx.click(); return; }
    place(d.tool, g.o);
  }
  function onCancel() { drag = null; }

  $('placeOk').addEventListener('click', confirm);
  $('placeNo').addEventListener('click', clear);
  $('placeRot').addEventListener('click', rotate);
  $('rotBtn').addEventListener('click', rotate);

  return {
    view, updateTip, clear, confirm, rotate, picked, startMove, ghostNoise, onHover, onTap, onDragStart, onDragMove, onDragEnd, onCancel,
    // a question (✔ / Enter, ✖ / Esc) or a ghost waits for the player's answer
    // a building was set down a moment ago and its tool let go (the clock of a new airport still waits: game.js)
    get lately() { return performance.now() - setDownAt < PLACE_GRACE_MS; },
    get confirmable() { return !!(asking || pending); },
    get busy() { return !!(drag || pending || moving || asking); }, get moving() { return moving ? moving.b : null; }, get dir() { return effDir; }, get axis() { return axis; }
  };
})();
