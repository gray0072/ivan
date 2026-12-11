'use strict';

// Sky Hub — placing what the build bar holds (SPEC.md › Строительство, as City Builder): the ghost under the pointer
// (green where it can stand, red where not, the price or the reason next to it, the first warning under it), turned
// with ⟳ / T (a terminal or an oriented building by its front, a runway by its axis); a tap or a click builds; a drag
// draws a line (taxiway, road, fence, bulldozer: an L from the first tile) or a rectangle (apron, land, houses) with
// its total price, built as far as the money goes; on a touch screen a big building first stands as a ghost, moved by
// a tap, then ✔ / ✖. Everything goes through sim/actions.js after sim/placement.js' placeCheck. game.js passes the map
// gestures here and draws `Placing.view()`.

const Placing = (() => {
  const $ = (id) => document.getElementById(id);
  let dir = 0, axis = 'x';
  let hover = null, hoverAt = null, pointer = null, lastTouch = isCoarsePointer;
  let drag = null;          // { tool, x0, y0, x1, y1, check }
  let pending = null;       // { tool, u, v } a ghost waiting for ✔ on a touch screen
  let ghostCache = null;    // { key, ghost }
  let moving = null;        // { b, tool } a building picked up by the card's Move, to be set down somewhere

  const toolOf = (id) => (id ? TOOL_BY_ID[id] : null);
  const curId = () => (moving ? moving.tool : BuildBar.tool);
  function isBig(t) {
    if (!t || t.drag) return false;
    if (t.type === 'runway' || t.type === 'terminal') return true;
    const d = BUILDINGS[t.type];
    return d.w * d.h > 1;
  }

  // the side facing the start plot's runway (sim/mapgen.js' frame: b = 0 is the runway's side)
  function defaultDir() {
    const F = game && game.plot && game.plot.frame;
    if (!F) return 0;
    const k = SIDE_STEP.findIndex(([dx, dy]) => dx === -F.bx && dy === -F.by);
    return k < 0 ? 0 : k;
  }
  function picked(id) {
    clear();
    const t = toolOf(id);
    if (!t) return;
    if (t.type === 'runway') axis = curSite().runwayAxis || game.plot.axis || 'x';
    else if (BuildBar.oriented(t)) dir = defaultDir();
  }

  // the placement of tool t with the pointer at the map point (u, v): { o, check }
  function ghostAt(id, u, v) {
    const t = toolOf(id);
    const key = (moving ? 'mv' + moving.b.id : '') + id + ':' + Math.floor(u * 2) + ':' + Math.floor(v * 2) + ':' + dir + ':' + axis + ':' + MapView.version + ':' + Math.round(game.money / 1000);
    if (ghostCache && ghostCache.key === key) return ghostCache.ghost;
    let o;
    if (t.type === 'runway') o = { x: Math.floor(u), y: Math.floor(v), axis };
    else {
      const fp = t.type === 'terminal' ? footprint('terminal', { kind: t.kind, dir }) : footprint(t.type, { dir: BUILDINGS[t.type].oriented ? dir : 0 });
      o = { x: Math.floor(u - fp.w / 2 + 0.5), y: Math.floor(v - fp.h / 2 + 0.5), dir: BuildBar.oriented(t) ? dir : 0 };
    }
    const check = moving ? moveCheck(moving.b, o) : placeCheck(id, o);
    const ghost = { tool: id, o, check, fp: check.fp };
    ghostCache = { key, ghost };
    return ghost;
  }

  function view() {
    const id = curId();
    let ghost = null, line = null;
    if (drag) line = { tool: drag.tool, check: drag.check };
    else if (pending) ghost = ghostAt(pending.tool, pending.u, pending.v);
    else if (id && !toolOf(id).drag && hoverAt && !lastTouch) ghost = ghostAt(id, hoverAt.u, hoverAt.v);
    return { tool: id, ghost, line, hover: lastTouch ? null : hover };
  }

  // ---------- the tip by the pointer ----------
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function updateTip(v, playing) {
    const tip = $('tip');
    let html = '', x = 0, y = 0;
    if (playing && v.line && v.line.check) {
      const c = v.line.check;
      if (c.steps && c.steps.length) {
        html = (v.line.tool === 'bulldoze' ? '🚜 ' : '') + '<b' + (c.ok ? '' : ' class="bad"') + '>' + esc(fmtMoney(c.cost)) + '</b> · ' +
          esc(tr('{n} tiles', { n: c.steps.length }));
        if (!c.ok && c.reason) html += '<div class="bad">' + esc(c.detail || c.reason) + '</div>';
        else if (c.warnings && c.warnings.length) html += '<div class="warn">' + esc(c.warnings[c.warnings.length - 1]) + '</div>';
      } else if (c.reason) html = '<span class="bad">' + esc(c.detail || c.reason) + '</span>';
    } else if (playing && v.ghost) {
      const c = v.ghost.check;
      html = c.ok ? '<b>' + esc(fmtMoney(c.cost)) + '</b>' : '<span class="bad">' + esc(c.detail || c.reason || '') + '</span>';
      const w = (c.warnings || []).filter((s) => !/^(Clearing|Embankment)/.test(s) || c.ok);
      // round 3 · U14: two warnings (the choice ones — crosswind, houses and their "other axis" figures — often come second)
      for (const s of w.slice(0, 2)) html += '<div class="warn">' + esc(s) + '</div>';
    }
    if (html && pending && v.ghost && v.ghost.fp) {
      const fp = v.ghost.fp;
      [x, y] = Iso.mapToScreen(fp.x + fp.w / 2, fp.y + fp.h / 2, 30);
      x -= 40; y -= 40;
    } else if (html && pointer) {
      x = pointer.x + 18; y = pointer.y + 16;
    } else html = '';
    if (!html) { if (tip.style.display !== 'none') tip.style.display = 'none'; return; }
    if (tip.dataset.html !== html) { tip.dataset.html = html; tip.innerHTML = html; }
    tip.style.display = 'block';
    tip.style.left = Math.round(clamp(x, 4, window.innerWidth - tip.offsetWidth - 4)) + 'px';
    tip.style.top = Math.round(clamp(y, 4, window.innerHeight - tip.offsetHeight - 4)) + 'px';
  }

  // ---------- doing it ----------
  function place(id, o) {
    const r = Actions.place(id, o);
    if (r.ok) {
      const w = (r.warnings || []).filter((s) => !/^(Clearing|Embankment|Money for)/.test(s));
      if (w.length) Hud.banner('⚠️ ' + w[0]);
    }
    return r;
  }
  function applyDrag(d) {
    const r = Actions.tiles(d.tool, d.x0, d.y0, d.x1, d.y1);
    return r;
  }
  function clear() {
    drag = null;
    moving = null;
    pending = null;
    $('confirmBar').hidden = true;
    ghostCache = null;
  }
  function confirm() {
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
    } else dir = (dir + 1) % 4;
    ghostCache = null;
    Sfx.click();
    return true;
  }

  // the card's Move: b is in hand until it is set down (a click, or ✔ on a touch screen) or Esc
  function doMove(o) {
    const b = moving.b, name = tr(bName(b));
    const r = Actions.move(b.id, o);
    if (r.ok) { Hud.banner(tr('{name} moved: {money}', { name, money: fmtMoney(r.cost) })); clear(); }
    return r;
  }
  function startMove(b) {
    BuildBar.pick(null);
    clear();
    const t = toolOfBuilding(b);
    if (!t) return;
    moving = { b, tool: t.id };
    if (t.type === 'runway') axis = b.axis; else dir = b.dir || 0;
    $('rotBtn').hidden = !BuildBar.oriented(t);
    Hud.banner(tr('Pick a new place for it · Esc cancels'));
    if (lastTouch) {
      pending = { tool: t.id, u: b.x + b.w / 2, v: b.y + b.h / 2 };
      $('confirmBar').hidden = false;
      $('placeRot').hidden = !BuildBar.oriented(t);
    }
  }

  // ---------- the map's gestures (from game.js) ----------
  function onHover(x, y) {
    lastTouch = false;
    pointer = x === null ? null : { x, y };
    hover = x === null ? null : Iso.tileAt(x, y);
    hoverAt = x === null ? null : Iso.screenToMap(x, y);
  }
  // → true when the tap was a building action (else game.js opens a card)
  function onTap(x, y, touch) {
    lastTouch = touch;
    const id = curId(), t = toolOf(id);
    if (!t) return false;
    const m = Iso.screenToMap(x, y), tile = Iso.tileAt(x, y);
    if (t.drag) {
      if (tile) applyDrag({ tool: id, x0: tile.x, y0: tile.y, x1: tile.x, y1: tile.y });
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
    place(id, ghostAt(id, m.u, m.v).o);
    return true;
  }
  function onDragStart(x, y, touch) {
    lastTouch = touch;
    const id = BuildBar.tool, t = toolOf(id);
    if (t && t.drag) {
      const m = Iso.screenToMap(x, y);
      const tx = clamp(Math.floor(m.u), 0, game.W - 1), ty = clamp(Math.floor(m.v), 0, game.H - 1);
      drag = { tool: id, x0: tx, y0: ty, x1: tx, y1: ty, check: null };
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
    drag.check = placeCheck(drag.tool, drag);
  }
  function onDragEnd() {
    if (!drag) return;
    const d = drag;
    drag = null;
    applyDrag(d);
  }
  function onCancel() { drag = null; }

  $('placeOk').addEventListener('click', confirm);
  $('placeNo').addEventListener('click', clear);
  $('placeRot').addEventListener('click', rotate);
  $('rotBtn').addEventListener('click', rotate);

  return {
    view, updateTip, clear, confirm, rotate, picked, startMove, onHover, onTap, onDragStart, onDragMove, onDragEnd, onCancel,
    get busy() { return !!(drag || pending || moving); }, get moving() { return moving ? moving.b : null; }, get dir() { return dir; }, get axis() { return axis; }
  };
})();
