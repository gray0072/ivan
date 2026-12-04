'use strict';

// Sky Hub — screenshots of the UI, a steps file for tools/cdp.js: the start screen, each New game step, a fresh map,
// a minimal airport built through the UI as a player would (the build bar's tabs and tools clicked or tapped, the
// ghost placed on the map, ✔ on a touch screen, lines and rectangles dragged — the layout of tools/minimal-airport.js),
// a terminal under construction, the build bar, a building card, the Noise map and the night — on a desktop
// (1280 × 720), a phone in landscape (844 × 390) and in portrait (390 × 844). It prints what was built and any warning;
// cdp.js prints the page's errors. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots.js <out-dir> --limit 400
//   SHOTS=desktop (or phone, portrait; several with commas) to take only those
//
// The camera is moved from the console between the steps (Iso.centerOn), so the target is on the screen; every
// building itself goes through the page's own pointer events.

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  phone: { w: 844, h: 390, touch: true },
  portrait: { w: 390, h: 844, touch: true }
};

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, key, sleep, log, send } = api;
  const only = (process.env.SHOTS || 'desktop,phone,portrait').split(',');
  for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`I18N.set('en'); Store.clearGame(); setSound(false); Hints.setOn(false); 1`);
    const p = name + '-';
    const press = async (sel) => {
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
      if (!r) { log('missing ' + sel); return false; }
      if (S.touch) await tap(r[0], r[1]); else await click(r[0], r[1]);
      await sleep(250);
      return true;
    };

    // ---------- the screens ----------
    await shot(p + '01-start');
    await press('#newBtn');
    await shot(p + '02-country');
    await press('[data-country="se"]');
    await sleep(1800);
    await shot(p + '03-site');
    await press('[data-choose="capital"]');
    await shot(p + '04-difficulty');
    await press('[data-pickdiff="medium"]');
    await shot(p + '05-name');
    await press('#ngStart');
    await sleep(1500);
    await shot(p + '06-fresh-map');
    await ev(`Month.setSpeed(0); 1`);

    // ---------- the minimal airport through the UI ----------
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    const plan = await ev(`JSON.stringify(MinimalAirport.plan().map((s) => Object.assign(s, { fp: TOOL_BY_ID[s.tool].type === 'runway' || TOOL_BY_ID[s.tool].drag ? null : TOOL_BY_ID[s.tool].type === 'terminal' ? footprint('terminal', { kind: TOOL_BY_ID[s.tool].kind, dir: s.o.dir }) : footprint(TOOL_BY_ID[s.tool].type, { dir: s.o.dir || 0 }) })))`);
    const steps = JSON.parse(plan);
    for (const s of steps) {
      const tool = await ev(`JSON.stringify(TOOL_BY_ID['${s.tool}'])`).then(JSON.parse);
      if (await ev(`BuildBar.tool`) !== s.tool) {
        await press(`#tabs [data-tab="${tool.tab}"]`);
        await press(`#tools [data-tool="${s.tool}"]`);
      }
      // the point to aim at and the camera over it
      let u, v, u1, v1;
      if (tool.drag) { u = s.o.x0 + 0.5; v = s.o.y0 + 0.5; u1 = s.o.x1 + 0.5; v1 = s.o.y1 + 0.5; }
      else if (tool.type === 'runway') { u = s.o.x + 0.5; v = s.o.y + 0.5; }
      else { u = s.o.x + s.fp.w / 2; v = s.o.y + s.fp.h / 2; }
      const zoom = tool.type === 'runway' ? 0.3 : tool.drag ? 0.45 : 0.6;
      const cu = tool.drag ? (u + u1) / 2 : u, cv = tool.drag ? (v + v1) / 2 : v;
      await ev(`Iso.centerOn(${cu}, ${cv} + 1.5, ${zoom}); 1`);
      // turned as the plan wants
      if (s.o.dir !== undefined && !tool.drag && tool.type !== 'runway') {
        for (let k = 0; k < 4 && await ev(`Placing.dir`) !== s.o.dir; k++) { if (S.touch) await press('#rotBtn'); else await key('t', 'KeyT'); }
      }
      if (tool.type === 'runway' && await ev(`Placing.axis`) !== s.o.axis) { if (S.touch) await press('#rotBtn'); else await key('t', 'KeyT'); }
      const [x, y] = await ev(`Iso.mapToScreen(${u}, ${v})`);
      const before = await ev(`game.money`);
      if (tool.drag) {
        const [x1, y1] = await ev(`Iso.mapToScreen(${u1}, ${v1})`);
        const n = 8;
        if (S.touch) {
          await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          for (let k = 1; k <= n; k++) await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (x1 - x) * k / n, y: y + (y1 - y) * k / n }] });
          await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
          await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
          for (let k = 1; k <= n; k++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (x1 - x) * k / n, y: y + (y1 - y) * k / n, button: 'left', buttons: 1 });
          await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 });
        }
        if (s.what === 'apron' && name === 'desktop') { /* the rectangle is shown while dragging in 09 below */ }
      } else if (S.touch) {
        await tap(x, y);
        await sleep(150);
        if (await ev(`!document.getElementById('confirmBar').hidden`)) {
          if (s.what === 'terminal') await shot(p + '07-ghost-confirm');
          await press('#placeOk');
        }
      } else {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + 3, y });
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        await sleep(120);
        if (s.what === 'terminal') await shot(p + '07-ghost');
        await click(x, y);
      }
      await sleep(150);
      const after = await ev(`game.money`);
      log(name + ' ' + s.what + ' ' + s.tool + ': ' + (after < before ? 'built, ' + Math.round((before - after) / 1e5) / 10 + ' M' : 'NOT BUILT (' + (await ev(`document.getElementById('banner').textContent`)) + ')'));
    }
    await press(`#tools [data-tool="${await ev('BuildBar.tool')}"]`);   // put the tool down
    log(name + ' warnings: ' + await ev(`JSON.stringify(game.buildings.map((b) => [b.type, buildingWarnings(b).filter((w) => !/Crosswind|Hills/.test(w))]).filter((x) => x[1].length))`));
    log(name + ' buildings ' + await ev(`game.buildings.length`) + ', money ' + await ev(`fmtMoney(game.money)`));

    // ---------- the airport in pictures ----------
    await ev(`focusCamera(); Iso.centerOn(Iso.screenToMap(Iso.W / 2, Iso.H / 2).u, Iso.screenToMap(Iso.W / 2, Iso.H / 2).v, ${S.touch ? 0.55 : 0.8}); game.clock = 12 * 60; 1`);
    await sleep(800);
    await shot(p + '08-built-under-construction');
    // the build bar on another tab, a line being dragged (desktop only: shown while the button is held)
    if (!S.touch) {
      await press('#tabs [data-tab="apron"]');
      await press('#tools [data-tool="apron"]');
      const t = await ev(`(() => { const T = game.buildings.find((b) => b.type === 'terminal'); return [T.x, T.y, T.w, T.h]; })()`);
      const a = await ev(`Iso.mapToScreen(${t[0] - 6}, ${t[1] - 3})`), b = await ev(`Iso.mapToScreen(${t[0] - 2}, ${t[1] - 1})`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a[0], y: a[1] });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: a[0], y: a[1], button: 'left', clickCount: 1 });
      for (let k = 1; k <= 5; k++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a[0] + (b[0] - a[0]) * k / 5, y: a[1] + (b[1] - a[1]) * k / 5, button: 'left', buttons: 1 });
      await sleep(200);
      await shot(p + '09-dragging-apron');
      await key('Escape', 'Escape');
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b[0], y: b[1], button: 'left', clickCount: 1 });
      await press('#tools [data-tool="apron"]');
    } else {
      await press('#tabs [data-tab="terminals"]');
      await shot(p + '09-build-bar-terminals');
    }
    // the card of the terminal under construction, then finished
    const tc = await ev(`(() => { const T = game.buildings.find((b) => b.type === 'terminal'); return Iso.mapToScreen(T.x + T.w / 2, T.y + T.h / 2, 10); })()`);
    if (S.touch) await tap(tc[0], tc[1]); else await click(tc[0], tc[1]);
    await sleep(300);
    await shot(p + '10-card-under-construction');
    await ev(`Construction.finishAll(); Cards.refresh(); 1`);
    await sleep(500);
    await shot(p + '11-card-built');
    await ev(`Cards.close(); 1`);
    // the Noise map
    if (S.touch) await press('#noiseBtn'); else await key('n', 'KeyN');
    await ev(`Iso.centerOn(Iso.screenToMap(Iso.W / 2, Iso.H / 2).u, Iso.screenToMap(Iso.W / 2, Iso.H / 2).v, ${S.touch ? 0.22 : 0.3}); 1`);
    await sleep(900);
    await shot(p + '12-noise');
    if (S.touch) await press('#noiseBtn'); else await key('n', 'KeyN');
    // the night with its summary card
    await ev(`Month.night(); 1`);
    await sleep(700);
    await shot(p + '13-night');
    // the whole map zoomed out, the pause
    await ev(`Month.dawn(); game.clock = 13 * 60; Iso.centerOn(game.W / 2, game.H / 2, 0.01); 1`);
    await sleep(900);
    await shot(p + '14-whole-map');
    await ev(`focusCamera(); Iso.zoomAt(4, Iso.W / 2, Iso.H / 2); 1`);
    await sleep(900);
    await shot(p + '15-close-up');
    if (S.touch) await press('#pauseBtn'); else await key('Escape', 'Escape');
    await shot(p + '16-pause');
  }
};
