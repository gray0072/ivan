'use strict';

// City Builder — the main loop and the flow: the start menu, a new or continued city, playing,
// the pause, the titles and the end of the game, moving a building and the cheats. It turns taps, drags and keys into building
// (sim/build.js), runs sim/ each frame at the chosen speed and hands the renderer what to draw.

let state = 'menu';       // 'menu' | 'playing' | 'paused' | 'milestone'
let preview = false;      // the city on screen is only the menu's background (nothing saved)
let hover = null;         // the tile under the mouse
let hoverAt = null;       // the map point under the mouse (fractional), to centre a ghost on it
let pointer = null;       // the last pointer position, for the price tip
let lastTouch = isCoarsePointer;
let lineDrag = null;      // a line of road / embankment / bulldozer being drawn: { tool, x0, y0, x1, y1 }
let pending = null;       // a big building tapped on a touch screen, waiting for ✔: { type, x, y, once: put the tool away after it, clear: what stands there goes for it }
let moving = null;        // the building that is being moved to another place (its ghost follows the pointer, or waits in `pending`)
let doomed = null;        // the building the Bulldozer was tapped on with a finger, waiting for ✔ or a second tap
let overlayOn = false;    // the happiness faces over the houses
let lastSpeed = 1;
let confirmFrom = 'menu';

const $ = (id) => document.getElementById(id);

// ---------- what is being placed ----------
// a building centred on the map point (u, v)
function ghostAt(type, u, v) {
  const d = BUILDINGS[type];
  return ghostOn(type, Math.floor(u - d.w / 2 + 0.5), Math.floor(v - d.h / 2 + 0.5));
}
function ghostOn(type, x, y) {
  const clear = !moving && pending && pending.clear && pending.x === x && pending.y === y;
  const c = moving ? moveCheck(moving, x, y) : clear ? clearCheck(type, x, y) : placeCheck(type, x, y);
  return { type, x, y, ok: c.ok, gone: clear ? c.list : null, cost: c.cost, reason: whyNot(c), b: moving, noRoad: c.ok && needsRoad({ type }) && !roadsAround({ type, x, y }).some((i) => run.linked[i]) };
}
// why something can't be done; for want of money, how much is missing
function whyNot(c) { return c.short ? tr('Not enough money: {cost} more needed', { cost: money(c.short) }) : c.reason ? tr(c.reason) : ''; }
function currentView() {
  const tool = Toolbar.tool;
  let ghost = null, line = null;
  if (state === 'playing' || state === 'paused') {
    if (lineDrag) {
      const tiles = lineTiles(lineDrag.x0, lineDrag.y0, lineDrag.x1, lineDrag.y1);
      const plan = linePlan(lineDrag.tool, tiles);
      line = { tool: lineDrag.tool, tiles, steps: plan.steps, cost: plan.cost };
    } else if (pending) ghost = ghostOn(pending.type, pending.x, pending.y);
    else if (moving && hover && !lastTouch) ghost = ghostAt(moving.type, hoverAt.u, hoverAt.v);
    else if (tool && BUILDINGS[tool] && hover && !lastTouch) {
      ghost = ghostAt(tool, hoverAt.u, hoverAt.v);
    }
  }
  // what a click would open, and with the Bulldozer what it would take (render/pick.js)
  const free = state === 'playing' && !ghost && !line && !moving, meant = free && pointer && !lastTouch && (!tool || tool === 'bulldoze') ? Pick.under(pointer) : null;
  const mark = free && tool === 'bulldoze' && doomed ? doomed : meant && meant.b;
  const smoked = ghost && ghost.type === 'factory' && ghost.ok ? smokedHouses(ghost.x, ghost.y) : null;
  // the houses the Old Town Square would keep small, and the buildings that would have to go for a project
  const held = ghost && ghost.type === 'oldTown' ? squareHomes(ghost.x, ghost.y).homes : null;
  return { smoked, held, gone: ghost && ghost.gone, bare: bareOf(ghost, moving ? moving.type : tool), tool: moving ? 'move' : tool, hover: lastTouch || state !== 'playing' || mark ? null : meant && tool ? meant : hover, mark, ghost, line, selected: Info.building, overlay: overlayOn, asks: state === 'menu' ? null : Wishes.signs(moving ? null : tool) };
}

// the houses the smoke of a factory standing at (x, y) would reach
function smokedHouses(x, y) {
  const d = moving ? def(moving) : BUILDINGS.factory, list = [];
  if (d.effect.happy) eachInReach({ x, y }, d, d.effect.radius, (i) => { const b = run.byId.get(run.occ[i]); if (b && b.type === 'house' && !b.ruin) list.push(b); });
  return list;
}

// A fire station in the hand: the buildings that no other one would come to, and with its ghost on the map without those it
// would cover itself (null: another tool). Worked out again only when the ghost or the city has changed
let bareAt = '', bareNow = null;
function bareOf(ghost, type) {
  if (type !== 'fireStation') return null;
  const all = unprotected(moving), at = ghost ? { x: ghost.x, y: ghost.y, type, up: moving ? moving.up : 0 } : null;
  const key = [city.seed, run.rev, city.month, moving ? moving.id : 0, ghost ? ghost.x + ',' + ghost.y : ''].join();
  if (key !== bareAt) { bareAt = key; bareNow = { all, list: at ? all.filter((b) => stationGap(at, b) > def(at).cover) : all }; }
  return bareNow;
}

// How happy a new house would be here: the figure, and below it what would help it to grow or, where it does well, the two things
// that count the most
function happyHere(g) {
  const h = lotHappiness(g.x, g.y), has = (text) => h.parts.some((p) => p.text === text);
  const parts = h.parts.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 2).map((p) => tr(p.text) + ' ' + (p.delta > 0 ? '+' : '−') + Math.abs(p.delta));
  const help = tintLevel(h.value) < 2 || h.parts.some((p) => p.delta <= -15) ? '' : !has('Park nearby') ? tr('A park near it would help it to grow') : !has('Shop nearby') ? tr('A shop near it would help it to grow') : '';
  return { text: tr('Happiness of a house here: {n}', { n: h.value }) + (help ? '\n' + help : parts.length ? '\n' + parts.join(', ') : ''), wet: floodMayReach(g.x, g.y), level: tintLevel(h.value) };
}
// what the colours of the map mean while a tool is in the hand (tintOf): the strip over the toolbar, for a finger as for a mouse
const firstStreet = () => city.milestone < 1;       // every lot of it is plain land: that is no mistake
let legendShown = '';
function updateLegend(v) {
  const type = v.ghost ? v.ghost.type : v.tool, tint = type && !pending && !moving ? tintOf(type) : null;
  const bare = v.bare && !pending && !moving && city.buildings.length ? (v.bare.all.length ? 'bare' : 'none') : '';     // the 🔥 signs of a fire station in the hand
  const now = tint ? type + I18N.lang + firstStreet() : bare ? bare + I18N.lang : '';
  if (now === legendShown) return;
  legendShown = now;
  const e = $('legend');
  e.hidden = !now;
  if (bare) e.innerHTML = '<span>' + (bare === 'none' ? '🚒 ' + tr('Every building has a fire station near') : '🔥 ' + tr('No fire station would come here')) + '</span>';
  if (!tint) return;
  const texts = type === 'house' ? [tr('A house here: very happy'), tr('happy'), firstStreet() ? tr('a park or a shop near helps') : tr('it stays small for now'), tr('nobody moves in')] : [BUILDINGS[type].wantsUni ? tr('A university is near') : tr('It can stand here, on the shore')];
  e.innerHTML = texts.map((t, k) => '<span><i class="tint' + k + '"></i>' + t + '</span>').join('');
}

// how full a service would be where its ghost stands: 'Visitors here: 60 / 100'
function visitorsHere(g) {
  const d = moving ? def(moving) : BUILDINGS[g.type];
  const n = d.serves && crowdsOn() ? visitorsAt(g.type, d, g.x, g.y, moving) : 0;
  return n ? tr('Visitors here: {n} / {m}', { n: number(n), m: number(d.serves) }) : '';
}

// what an office, a harbour, a hotel or a station would do where its ghost stands: { note, warn }
function earnsHere(g) {
  const d = moving ? def(moving) : BUILDINGS[g.type];
  if (d.wantsUni) {
    const n = desksAt(d, g.x, g.y);
    return n < d.jobs ? { warn: tr('Desks {n} / {m}: no university nearby.', { n, m: d.jobs }) } : { note: tr('Desks {n} / {m}: a university is near.', { n, m: d.jobs }) };
  }
  if (!moving && g.type === 'station') return Trains.here();
  if (moving || !(d.trade || d.perGuest)) return {};
  const e = earners(), more = earnsMore(d, g.type, e), cost = Math.round(d.upkeep * DIFFICULTY[city.difficulty].upkeepMul);
  const text = d.trade ? tr('It would earn {cost} a month', { cost: money(more) }) : e.hotels.length ? tr('One more hotel: {cost} more a month from all hotels', { cost: money(more) }) : tr('It would earn {cost} a month', { cost: money(more) });
  return more > cost ? { note: text } : { warn: text + '. ' + tr('Its upkeep is {cost}.', { cost: money(cost) }) };
}

// what the place is worth as a centre: the apartment blocks a hospital there would let grow into towers. For the clinic in the
// hand, whose next level it is, and for one that is moved; from the title on that has a hospital ahead
function towersHere(g) {
  if (g.type !== 'clinic' || !city.buildings.some((b) => b.type === 'house' && b.level === BLOCK_LEVEL)) return '';
  const t = towersAt(g.x, g.y, moving);
  return t.homes ? tr('A hospital here: {n} apartment blocks may become towers, +{m} residents', { n: t.homes, m: number(t.people) }) : tr('A hospital here: no apartment block to become a tower');
}

const nameOf = (b) => tr(b.ruin ? 'Ruins' : b.type === 'house' ? HOUSE_LEVEL_NAMES[b.level] : def(b).name);
// the price (or why not) next to the pointer, or above a ghost waiting for ✔; a second line warns of a factory's smoke or says how full a service would be
// ✔ says what it does where something would be pulled down for it
let okSaid = '';
function sayOk(v) {
  const now = v.gone && v.gone.length && pending ? tr('Pull down and build') : '';
  if (now === okSaid) return;
  okSaid = now;
  $('placeOk').textContent = now ? '🚜 ' + now : '✔';
  $('confirmBar').classList.toggle('said', !!now);
}
// Where the tip of a square's ghost stands so that it hides none of the signs on the houses round it: above the highest one in its width, or, where
// the HUD is in the way, under the lowest; with no room there either, where it was
function overSigns(list, x, y, tip) {
  const w = tip.offsetWidth, h = tip.offsetHeight, signs = list.map((b) => Renderer.mapToScreen(b.x + 0.5, b.y + 0.5, Scene.heightOf(b) + 18)).filter(([sx]) => sx > x - 16 && sx < x + w + 16).map(([, sy]) => sy);
  if (!signs.length) return y;
  const up = Math.min(...signs) - 18 - h, low = Math.max(...signs) + 22;
  return up > $('hud').getBoundingClientRect().bottom + 4 ? up : low + h < $('confirmBar').getBoundingClientRect().top - 4 ? low : y;
}
let tipShown = '';        // the tip as it stands: it is touched only when it changes
function updateTip(v) {
  sayOk(v);
  const tip = $('tip');
  let text = '', warn = '', note = '', tall = '', bad = false, x = 0, y = 0;
  if (v.line && v.line.steps.length) {
    text = (v.line.tool === 'bulldoze' ? '🚜 ' : '') + costText(v.line.cost);
    bad = v.line.cost > 0 && v.line.cost > city.money;
    if (bad) warn = whyNot(tooDear(v.line.cost));
  } else if (v.mark && v.tool === 'bulldoze') {
    // its name and what comes back for it
    const cost = demolishCost(v.mark);
    text = '🚜 ' + nameOf(v.mark) + ' ' + costText(cost);
    bad = cost > 0 && cost > city.money;
  } else if (v.ghost) {
    text = v.ghost.ok ? money(v.ghost.cost) : v.ghost.reason;
    bad = !v.ghost.ok;
    const smoked = v.smoked ? v.smoked.length : 0;
    if (v.ghost.noRoad) warn = tr('No road here: it will not work');
    if (smoked) warn += (warn ? '\n' : '') + tr('Smoke would reach {n} houses', { n: smoked });
    note = v.ghost.ok ? visitorsHere(v.ghost) : '';
    if (v.ghost.type === 'house' && v.ghost.ok) { const h = happyHere(v.ghost); if (h.level > 2) warn += (warn ? '\n' : '') + h.text; else note = h.text; if (h.wet) warn += (warn ? '\n' : '') + tr('A flood can reach it'); }
    const bare = v.ghost.ok ? treesLost(v.ghost.x, v.ghost.y, BUILDINGS[v.ghost.type].w, BUILDINGS[v.ghost.type].h) : 0;
    if (bare) warn += (warn ? '\n' : '') + tr('Houses that would lose their trees: {n}', { n: bare });
    if (v.ghost.ok || pending) { const e = earnsHere(v.ghost); warn = warn || e.warn || ''; note = note || e.note || ''; }
    if (v.ghost.type === 'oldTown' && (v.ghost.ok || pending)) { const s = Fair.squareHere(v.ghost.x, v.ghost.y); note = s.note || note; if (s.warn) warn += (warn ? '\n' : '') + s.warn; }
    if (v.gone && v.gone.length) { const homes = v.gone.filter((b) => b.type === 'house'); warn += (warn ? '\n' : '') + (homes.length ? tr('Homes that would go: {n}, residents: {m}', { n: homes.length, m: number(homes.reduce((s, b) => s + (b.residents || 0) + (b.away || 0), 0)) }) : tr('Buildings that would go: {n}', { n: v.gone.length })); }
    tall = v.ghost.ok ? towersHere(v.ghost) : '';
    if (v.bare && v.ghost.ok && city.buildings.length) { const n = v.bare.all.length - v.bare.list.length, s = tr('Buildings it would protect: {n}', { n }); if (n) note = s; else warn = s; }
  }
  if (text && pending) {
    const d = BUILDINGS[pending.type];
    [x, y] = Renderer.mapToScreen(pending.x + d.w / 2, pending.y + d.h / 2, spriteHeight(pending.type, 1) + 20);
    x = Math.max(4, x - 30); y -= warn || note ? 18 : 0;
  } else if (text && doomed) {
    const d = def(doomed);
    [x, y] = Renderer.mapToScreen(doomed.x + d.w / 2, doomed.y + d.h / 2, Scene.heightOf(doomed));
    x = Math.max(4, x - 50); y = Math.max(4, y - 46);
  } else if (text && pointer) {
    x = pointer.x + 18; y = pointer.y + 14;
  } else text = '';
  const now = text && text + warn + note + tall + bad + x + ',' + y + ',' + window.innerWidth;
  if (now === tipShown) return;
  tipShown = now;
  if (!text) { tip.style.display = 'none'; return; }
  tip.textContent = text;
  if (warn) { const w = document.createElement('div'); w.className = 'warn'; w.textContent = warn; tip.appendChild(w); }
  if (note) { const n = document.createElement('div'); n.className = 'note'; n.textContent = note; tip.appendChild(n); }
  if (tall) { const n = document.createElement('div'); n.className = 'note tall'; n.textContent = tall; tip.appendChild(n); }
  tip.classList.toggle('bad', bad);
  tip.style.display = 'block';
  // (its width is not asked for: that would make the browser lay out the whole page here, with every figure of the HUD that a month has
  // changed; styles.css keeps it on the screen by --x)
  tip.style.setProperty('--x', Math.round(Math.max(4, x)) + 'px');
  // above a ghost that waits, the lines about the towers go up, not over it; nor over the signs on what would have to go or stay small
  tip.style.top = Math.round(v.gone && v.gone.length ? y - tip.offsetHeight - 40 : v.held && v.held.length && pending ? overSigns(v.held, x, y, tip) : tall && pending ? y - tip.lastChild.offsetHeight : y) + 'px';
}

function clearPlacing() {
  lineDrag = null;
  pending = null;
  moving = null;
  doomed = null;
  $('confirmBar').hidden = true;
}

// a building is moved: its ghost follows the pointer, a finger taps the new place and then ✔; Esc or ✖ leaves it where it is
function startMove(b) {
  Toolbar.pick(null);
  clearPlacing();
  closeCards();
  moving = b;
  $('placeOk').hidden = true;
  $('confirmBar').hidden = false;
  Hud.showBanner(tr('Pick the new place'), true);
}
// a place that the way-out card found: its ghost waits there for ✔
function propose(type, x, y, clear) {
  const d = BUILDINGS[type];
  Toolbar.pick(type, false, true);
  pending = { type, x, y, once: true, clear };
  $('placeOk').hidden = $('confirmBar').hidden = false;
  Renderer.centerOn(x + d.w / 2, y + d.h / 2);
}

// the map moves as little as it must for the building to be seen beside its open card
function besideCard(b) {
  const r = $('info').getBoundingClientRect(), d = def(b), M = 16, u = b.x + d.w / 2, v = b.y + d.h / 2;
  const [x, low] = Renderer.mapToScreen(u, v, -(d.w + d.h) * TILE_HH / 2), top = Renderer.mapToScreen(u, v, Scene.heightOf(b))[1];
  const half = (d.w + d.h) * TILE_HW / 2 * Renderer.cam.zoom, hud = $('hud').getBoundingClientRect().bottom;
  if (x + half < r.left || x - half > r.right || low < r.top || top > r.bottom) return;
  // a card across the screen has its room above it, one at the side beside it
  if (r.width > innerWidth * 0.6) { if (r.top - hud > 60) Renderer.panBy(0, Math.max(r.top - M - low, Math.min(0, hud + 4 - top))); } else if (r.left > innerWidth - r.right) Renderer.panBy(r.left - M - half - x, 0); else Renderer.panBy(r.right + M + half - x, 0);
}

// ---------- the map's gestures ----------
function tileClamped(x, y) {
  const m = Renderer.screenToMap(x, y);
  return { x: clamp(Math.floor(m.u), 0, MAP_SIZE - 1), y: clamp(Math.floor(m.v), 0, MAP_SIZE - 1) };
}
Object.assign(Input.handlers, {
  hover(x, y) {
    lastTouch = false;
    pointer = x === null ? null : { x, y };
    hover = x === null ? null : Renderer.tileAt(x, y);
    hoverAt = x === null ? null : Renderer.screenToMap(x, y);
  },
  tap(x, y, touch) {
    lastTouch = touch;
    if (state !== 'playing') return;
    ensureAudio();
    if (moving) {
      if (!Renderer.tileAt(x, y)) return;
      const m = Renderer.screenToMap(x, y), g = ghostAt(moving.type, m.u, m.v);
      if (touch) { pending = { type: g.type, x: g.x, y: g.y }; $('placeOk').hidden = false; } else if (moveBuilding(moving, g.x, g.y)) clearPlacing();
      return;
    }
    const tool = Toolbar.tool;
    if (!tool || tool === 'bulldoze') {
      const p = Pick.at(x, y), b = p && p.b;
      if (!tool) {
        closeCards();
        if (p && p.sign === 'road') { Toolbar.pick('road'); Hud.showBanner(tr('This road does not lead to the highway yet: draw it on.'), true); return; }
        if (!b) return;
        Sfx.click();
        if (p.sign === 'wish') Wishes.go(); else { Info.open(b); besideCard(b); }
        return;
      }
      // a finger marks the building first and takes it with the second tap or with ✔; roads and trees go at once
      if (p && b && touch && b !== doomed) { doomed = b; $('placeOk').hidden = $('confirmBar').hidden = false; return; }
      if (p) applyLine(tool, [[p.x, p.y]]);
      clearPlacing();
      return;
    }
    const t = Renderer.tileAt(x, y);
    if (!t) return;
    if (tool === 'road' || tool === 'trees') { applyLine(tool, [[t.x, t.y]]); return; }
    const d = BUILDINGS[tool];
    const m = Renderer.screenToMap(x, y);
    const g = ghostAt(tool, m.u, m.v);
    if (touch && d.w * d.h > 1) {
      pending = { type: tool, x: g.x, y: g.y };
      $('placeOk').hidden = $('confirmBar').hidden = false;
      return;
    }
    if (pending) clearPlacing();
    placeBuilding(tool, g.x, g.y);
  },
  dragStart(x, y, touch) {
    lastTouch = touch;
    const tool = Toolbar.tool;
    if (state === 'playing' && tool && LINE_TOOLS.includes(tool)) {
      const t = Renderer.tileAt(x, y);
      if (t) { if (doomed) clearPlacing(); lineDrag = { tool, x0: t.x, y0: t.y, x1: t.x, y1: t.y }; return 'line'; }
    }
    return 'pan';
  },
  dragMove(x, y) {
    pointer = { x, y };
    if (!lineDrag) return;
    const t = tileClamped(x, y);
    lineDrag.x1 = t.x; lineDrag.y1 = t.y;
  },
  dragEnd() {
    if (!lineDrag) return;
    ensureAudio();
    applyLine(lineDrag.tool, lineTiles(lineDrag.x0, lineDrag.y0, lineDrag.x1, lineDrag.y1));
    lineDrag = null;
  },
  cancel() { lineDrag = null; },
  pan(dx, dy) { if (state === 'playing' || state === 'menu') Renderer.panBy(dx, dy); },
  zoom(f, x, y) { if (state === 'playing') Renderer.zoomAt(f, x, y); },
  key: onKey
});

// ---------- the keyboard ----------
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function onKey(e) {
  if (Screens.current) {
    if (ARROWS[e.code]) { e.preventDefault(); Screens.moveFocus(...ARROWS[e.code]); }
    else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); Screens.pressDefault(); }
    else if (e.code === 'Escape' && state === 'paused') resume();
    return;
  }
  if (state !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Escape') return;
  if (ARROWS[e.code]) { e.preventDefault(); return; }
  if (e.code === 'Escape') {
    if (lineDrag || pending || moving || doomed) clearPlacing();
    else if (Toolbar.tool) Toolbar.pick(null);
    else if (cardOpen()) closeCards();
    else pauseGame();
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (run.speed) { lastSpeed = run.speed; run.speed = 0; } else run.speed = lastSpeed || 1;
    return;
  }
  if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') { run.speed = Math.min(3, run.speed + 1); return; }
  if (e.key === '-' || e.code === 'NumpadSubtract') { run.speed = Math.max(0, run.speed - 1); return; }
  if (/^Digit\d$/.test(e.code) && !e.shiftKey) { cheat(+e.code.slice(5)); return; }
  // by the key's place, not its letter: R is R on a Russian keyboard too
  if (/^Key[A-Z]$/.test(e.code)) {
    const t = Toolbar.toolForKey(e.code.slice(3));
    if (t) Toolbar.pick(Toolbar.tool === t ? null : t);
  }
}
function panKeys(dt) {
  let dx = 0, dy = 0;
  for (const code in ARROWS) if (Input.keys[code]) { dx += ARROWS[code][0]; dy += ARROWS[code][1]; }
  if (dx || dy) Renderer.panBy(-dx * PAN_KEY_SPEED * dt, -dy * PAN_KEY_SPEED * dt);
}

// ---------- the cheats (keyboard only): the city no longer counts for the records ----------
function cheat(n) {
  let text = '';
  if (n >= 1 && n <= 3) {
    // 1: the next title; 2: Metropolis; 3: the Capital, with the end of the game
    const last = MILESTONES.length - 1, to = n === 1 ? Math.min(last, city.milestone + 1) : n === 2 ? last - 1 : last;
    for (let i = city.milestone + 1; i <= to; i++) city.titledAt[i] = city.month;
    city.milestone = Math.max(city.milestone, to);
    delete city.goal;
    if (n === 3) { city.cheated = true; run.happyDirty = true; refreshStats(); GameEvents.emit('milestone', { index: last, months: city.month, record: null }); return; }
    text = tr('Cheat: the city is a {title}', { title: tr(MILESTONES[city.milestone].name) });
  } else if (n === 4) {
    // another wish instead of the open one
    wishState().now = null;
    if (!askWish()) return;
    text = tr('Cheat: a wish');
  } else if (n === 5) {
    city.money += 10000;
    text = tr('Cheat: +$10 000');
  } else if (n === 6) {
    if (!startFire()) return;
    text = tr('Cheat: a fire');
  } else if (n === 7) {
    if (city.flood) return;
    startFlood();
    text = tr('Cheat: a flood');
  } else if (n === 8) {
    for (const h of city.buildings) if (h.type === 'house' && !h.ruin) { h.level = Math.min(HOUSE_TOP, h.level + 1); h.residents = HOUSE_CAPACITY[h.level]; }
    text = tr('Cheat: every house grows');
  } else if (n === 9) {
    for (const b of city.buildings) if (!b.ruin) { b.up = LEVELS[b.type].length - 1; if (b.type === 'worldFair') { b.halls = FAIR_HALLS.map((h) => h.id); delete b.fresh; } }
    text = tr('Cheat: every building upgraded');
  } else if (n === 0) {
    city.cheatUnlockAll = true;
    text = tr('Cheat: every building unlocked');
  } else return;
  city.cheated = true;
  run.happyDirty = true;
  Toolbar.refresh();
  Hud.showBanner('🧪 ' + text, true);
}

// ---------- the flow ----------
function focusCamera() {
  const houses = city.buildings.filter((b) => b.type === 'house');
  const zoom = isCoarsePointer ? ZOOM_START_PHONE : ZOOM_START;
  if (houses.length) {
    const u = houses.reduce((s, b) => s + b.x, 0) / houses.length, v = houses.reduce((s, b) => s + b.y, 0) / houses.length;
    Renderer.centerOn(u + 0.5, v + 0.5, zoom);
  } else {
    Renderer.centerOn(HIGHWAY_LEN + 3, city.highwayY + 0.5, zoom);
  }
}
// one card at a time
function cardOpen() { return Info.building || Budget.isOpen || People.isOpen || WayOut.isOpen || Title.isOpen || Upgrades.isOpen; }
function closeCards() { Info.close(); Budget.close(); People.close(); WayOut.close(); Title.close(); Upgrades.close(); }
function setPlayingUi(on) {
  Hud.setVisible(on);
  Toolbar.visible = on;
  if (!on) { closeCards(); clearPlacing(); updateTip({}); updateLegend({}); Steps.hide(); Wishes.hide(); }
}
function startPlaying() {
  state = 'playing';
  Screens.hide();
  setPlayingUi(true);
  Toolbar.refresh();
  ensureAudio();
  Ambience.start();
  enterFullscreen();
}
function continueGame() {
  if (preview) return;
  startPlaying();
}
function newGame(from) {
  const saved = Storage.loadCity();
  if (saved) { confirmFrom = from; Screens.confirmNew(saved); return; }
  reallyNew();
}
function reallyNew() {
  newCity(Screens.difficulty, undefined, Screens.mapKind);
  preview = false;
  run.speed = 1;
  overlayOn = false;
  $('overlayBtn').classList.remove('on');
  Toolbar.pick(null);
  focusCamera();
  refreshStats();
  Storage.saveCity(city);
  startPlaying();
}
function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  Input.reset();
  lineDrag = null;
  Storage.saveCity(city);
  Ambience.stop();
  Screens.show('pause');
}
function resume() {
  state = 'playing';
  Screens.hide();
  ensureAudio();
  Ambience.start();
  enterFullscreen();
}
function toMenu() {
  if (!preview) Storage.saveCity(city);
  state = 'menu';
  setPlayingUi(false);
  Ambience.stop();
  Screens.show('menu');
}

// ---------- the buttons ----------
$('continueBtn').addEventListener('click', continueGame);
$('newBtn').addEventListener('click', () => newGame('menu'));
$('helpBtn').addEventListener('click', () => { $('help').hidden = !$('help').hidden; });
$('resumeBtn').addEventListener('click', resume);
$('pauseBudgetBtn').addEventListener('click', () => { resume(); closeCards(); Budget.open(); });
$('pauseNewBtn').addEventListener('click', () => newGame('pause'));
$('pauseMenuBtn').addEventListener('click', toMenu);
$('confirmYes').addEventListener('click', reallyNew);
$('confirmNo').addEventListener('click', () => Screens.show(confirmFrom));
for (const id of ['msContinue', 'capContinue']) $(id).addEventListener('click', () => { fireworks.stop(); resume(); Toolbar.showNew(); });
$('moneyBtn').addEventListener('click', () => { const was = Budget.isOpen; closeCards(); if (!was) { clearPlacing(); Budget.open(); } });
$('popBtn').addEventListener('click', () => { const was = People.isOpen; closeCards(); if (!was) { clearPlacing(); People.open(); } });
const openTitle = (side) => { const was = Title.isOpen; closeCards(); if (!was) { clearPlacing(); Title.open(side); } };
$('msBtn').addEventListener('click', () => openTitle());
Steps.onGoal = openTitle;      // with the side of the card: the title or the stars
Steps.onPeople = () => { clearPlacing(); closeCards(); People.open(); };
People.onPick = (t) => { if (Toolbar.tool !== t) Toolbar.pick(t); };
People.onShowFaces = () => { if (!overlayOn) $('overlayBtn').click(); };
$('pauseBtn').addEventListener('click', pauseGame);
$('overlayBtn').addEventListener('click', () => { overlayOn = !overlayOn; $('overlayBtn').classList.toggle('on', overlayOn); });
document.querySelectorAll('.speeds button').forEach((b) => b.addEventListener('click', () => { run.speed = +b.dataset.speed; if (run.speed) lastSpeed = run.speed; }));
$('placeOk').addEventListener('click', () => {
  if (doomed) { applyLine('bulldoze', [[doomed.x, doomed.y]]); clearPlacing(); return; }
  if (!pending) return;
  const { type, x, y, once, clear } = pending, b = moving;
  if (b) { if (!moveBuilding(b, x, y)) return; } else if (clear) { if (!placeCleared(type, x, y)) return; } else placeBuilding(type, x, y);
  clearPlacing();
  if (once) Toolbar.pick(null);
});
$('placeNo').addEventListener('click', () => { const once = pending && pending.once; clearPlacing(); if (once) Toolbar.pick(null); });
mouseOnly($('confirmBar'));
Toolbar.onPick = (t) => { clearPlacing(); if (t) closeCards(); };
Info.onMove = WayOut.onMove = startMove;
Info.onShow = People.onShow = Title.onShow = Upgrades.onShow = (b, festivals) => { const d = def(b); closeCards(); Renderer.centerOn(b.x + d.w / 2, b.y + d.h / 2); Info.open(b, festivals); besideCard(b); };
WayOut.onPlace = Title.onPlace = (w) => propose(w.type, w.x, w.y, w.clear);
Title.onUpgrades = () => { closeCards(); Upgrades.open(); };
People.onBudget = () => { closeCards(); Budget.open(); };
Toolbar.onClear = (w) => { closeCards(); propose(w.type, w.x, w.y, true); };
WayOut.onTool = (w) => { Toolbar.pick(w.type, true); if (w.at) Renderer.centerOn(w.at.x + 0.5, w.at.y + 0.5); };
// the lot that is meant is seen: a ghost waits on it for ✔, with the tool in the hand for any other place
Wishes.onTool = (type, x, y) => { propose(type, x, y); pending.once = false; };
Wishes.onShow = Info.onShow;
Wishes.onPlace = (w) => { closeCards(); propose(w.type, w.x, w.y); };
Wishes.onTitle = () => openTitle();
// a star leads to the place where it is won
Title.onStar = (id) => {
  closeCards();
  if (id === 'happy') People.open();
  else if (id === 'rich') Budget.open();
  else Toolbar.pick(id === 'green' ? 'trees' : unprotected().length ? 'fireStation' : 'embankment', true);
};
Festivals.onHeld = (b) => { const d = def(b); closeCards(); Renderer.centerOn(b.x + d.w / 2, b.y + d.h / 2); };      // it is seen at once
Hud.onTrouble = (kind) => { Toolbar.pick(null); clearPlacing(); closeCards(); WayOut.open(kind); };
Hud.onShowMe = () => {
  const b = city.buildings.find((x) => x.fire && !isProtected(x)) || city.buildings.find((x) => x.fire);
  if (b) { const d = def(b); Renderer.centerOn(b.x + d.w / 2, b.y + d.h / 2); }
};

// ---------- what the logic reports ----------
GameEvents.on('cantBuild', (e) => Hud.showBanner(whyNot(e), true));
// (what the map or an alert shows by itself gets no message: a house that grew, a fire that is out, a building that is moved,
// opened, upgraded or all repaired, the water that rises)
GameEvents.on('repaired', (e) => { if (e.count && e.rest) Hud.showBanner(tr('Repaired: {n} of {all}. {cost} more for the rest.', { n: e.count, all: e.all, cost: money(e.rest) }), true); });
GameEvents.on('rebuilt', (e) => { if (e.rest) Hud.showBanner(tr('Rebuilt: {n} of {all}. {cost} more for the rest.', { n: e.count, all: e.all, cost: money(e.rest) }), true); });
GameEvents.on('closed', () => Hud.showBanner(tr('Closed: no upkeep until it opens again.'), true));
// after the frame of the month's step, not in it; the city of that month, unless it has been left or replaced since
GameEvents.on('month', () => { const c = city; setTimeout(() => { if (!preview && city === c) Storage.saveCity(city); }, 0); });
// a fire in the cover of a station asks nothing of the player
GameEvents.on('fire', (e) => { if (!e.safe) Hud.showBanner(tr('🔥 A fire, and no fire station near! It may jump to the next building.'), false, 'fire'); });
GameEvents.on('burnedDown', (e) => Hud.showBanner(e.year > 1 ? tr('Burnt down in a year: {n}. No fire station is near them.', { n: e.year }) : tr('A building burned down. Build a fire station nearby!'), false, 'fire'));
GameEvents.on('floodOver', (e) => Hud.showBanner(e.hit ? tr('The water has gone down. Repair the damaged buildings.') : tr('The water has gone down. Nothing was damaged!')));
GameEvents.on('milestone', (e) => {
  state = 'milestone';
  // one window at a time: what is open goes, and what waits (the ⚠ card, the chips) comes after the dialog
  clearPlacing();
  closeCards();
  Input.reset();
  Storage.saveCity(city);
  Toolbar.refresh();
  if (e.index < MILESTONES.length - 1) { Screens.showMilestone(e); return; }
  // the last title: the city is seen first, with its hall in the middle and the fireworks over it
  const hall = standing('hall');
  if (hall) Renderer.centerOn(hall.x + BUILDINGS.hall.w / 2, hall.y + BUILDINGS.hall.h / 2);
  Screens.showCapital(e);
  fireworks.start();
});
// the first money the residents put by for a title's project
GameEvents.on('box', (e) => Hud.showBanner('🐷 ' + tr('The project is missing, so the residents collect for it: {cost} a month.', { cost: money(e.each) })));
GameEvents.on('star', (e) => Hud.showBanner(tr('⭐ The city has won the star {name}! Stars: {n} of {m}', { name: tr(e.star.name), n: e.n, m: STARS.length })));
GameEvents.on('starLost', (e) => Hud.showBanner(tr('The star {name} has gone for now. Stars: {n} of {m}', { name: tr(e.star.name), n: e.n, m: STARS.length })));
// a disaster needs the map: these cards make room for it
for (const type of ['fire', 'flood']) GameEvents.on(type, (e) => { if (!e.safe) { WayOut.close(); Title.close(); Upgrades.close(); if (window.innerHeight <= 500) Budget.close(); } });

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (state === 'playing') pauseGame();
  else if (city && !preview) Storage.saveCity(city);
});
window.addEventListener('pagehide', () => { if (city && !preview) Storage.saveCity(city); });

// ---------- the main loop ----------
const frameDue = frameLimiter();
let lastT = performance.now(), uiT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (!frameDue(now)) return;
  const dt = Math.min(0.1, (now - lastT) / 1000), month = city.month;
  lastT = now;
  if (state === 'playing') {
    const sim = dt * SPEEDS[run.speed];
    if (sim > 0) { cityUpdate(sim); trafficUpdate(sim); } else refreshStats();
    panKeys(dt);
  }
  if (state === 'playing' || state === 'paused' || state === 'milestone') {
    Ambience.set(city.stats.population / 2000);
    Hud.update();
    uiT += dt;
    if (uiT > 0.25) { uiT = 0; Toolbar.refresh(); Info.refresh(); Budget.refresh(); People.refresh(); WayOut.refresh(); Title.refresh(); Upgrades.refresh(); Steps.refresh(); Wishes.refresh(); }
    // burnt, sold or on fire while it was in the hand
    if (moving && (!run.byId.has(moving.id) || moveBlocked(moving)) || doomed && !run.byId.has(doomed.id)) clearPlacing();
    if (state === 'playing' && uiT === 0) WayOut.watch(!cardOpen() && !Toolbar.tool && !pending && !moving && !lineDrag);
  }
  const v = currentView();
  Renderer.draw(v);
  // the frame in which a month ended has had enough to do: like the map, what the tool in the hand says of it follows in the next one
  if (state === 'playing' && city.month !== month) return;
  updateTip(state === 'playing' ? v : {});
  updateLegend(state === 'playing' ? v : {});
}

// how far down the HUD and how far up the toolbar reach (both wrap by the screen and the language): the alerts, the
// cards and the first steps stand between them (--hud, --bar and --alerts, the height of the alerts, in styles.css)
const edges = new ResizeObserver(() => {
  if ($('hud').hidden) return;
  document.documentElement.style.setProperty('--alerts', $('alerts').offsetHeight ? $('alerts').offsetHeight + 6 + 'px' : '0px');
  document.documentElement.style.setProperty('--hud', $('hud').offsetTop + $('hud').offsetHeight + 'px');
  document.documentElement.style.setProperty('--bar', $('toolbar').offsetHeight + 'px');
  Title.fit();
});
edges.observe($('hud'));
edges.observe($('toolbar'));
edges.observe($('alerts'));

// what is open now, as classes of the body (has-card, has-goal …): by them the message, the alerts and the chips make room for each other
// (styles.css). They change before the next picture, and only when something opens or closes
const cards = document.querySelectorAll('.card');
const OPEN = {
  card: () => [...cards].some((e) => !e.hidden),
  wayout: () => !$('wayout').hidden,
  title: () => !$('title').hidden || !$('upgrades').hidden,
  budget: () => !$('budget').hidden,
  fair: () => !$('info').hidden && ($('info').classList.contains('fair') || $('info').classList.contains('station')),
  fests: () => !$('info').hidden && $('info').classList.contains('fests'),
  festivals: () => !$('info').hidden && !!$('info').querySelector('.festBtn'),
  confirm: () => !$('confirmBar').hidden,
  legend: () => !$('legend').hidden,
  wish: () => !$('wish').hidden,
  capital: () => !$('capitalPanel').hidden,
  steps: () => !$('steps').hidden && !!$('steps').querySelector('ol'),
  goal: () => !$('steps').hidden && !!$('steps').querySelector('.goal'),
  both: () => !$('steps').hidden && !!$('steps').querySelector('.stall + .goal')      // the stall's line with the goal under it
};
const shownNow = new MutationObserver(() => { for (const k in OPEN) document.body.classList.toggle('has-' + k, OPEN[k]()); });
for (const e of [...cards, $('confirmBar'), $('legend'), $('wish'), $('capitalPanel')]) shownNow.observe(e, { attributes: true, attributeFilter: ['hidden'] });
for (const e of [$('info'), $('steps')]) shownNow.observe(e, { attributes: true, attributeFilter: ['hidden', 'class'], childList: true, subtree: true });

// the land behind the menu while there is no saved city: of the kind that is picked there
function previewCity(kind) { newCity('medium', 7, kind === 'random' ? 'river' : kind); preview = true; }
Screens.onMap = (kind) => { if (preview) { previewCity(kind); refreshStats(); focusCamera(); } };

function boot() {
  I18N.load();
  I18N.buildPickers();
  I18N.onChange(() => {
    Toolbar.refresh(); Hud.refresh(); Info.refresh(); Budget.relabel(); People.refresh(); WayOut.refresh(); Title.refresh(); Upgrades.relabel(); Steps.refresh(); Wishes.refresh();
    if (Screens.current === 'menu') Screens.renderMenu();
  });
  Input.attach($('game'));
  const saved = Storage.loadCity();
  if (saved) {
    city = Object.assign({ cheatUnlockAll: false, flood: null, debtMonths: 0 }, saved);
    reindex();
  } else {
    previewCity(Screens.mapKind);
  }
  refreshStats();
  focusCamera();
  Toolbar.build();
  Screens.show('menu');
  AppUpdate.watch(() => state === 'menu');
  requestAnimationFrame(loop);
}
boot();
