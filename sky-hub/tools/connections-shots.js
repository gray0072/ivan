'use strict';

// Sky Hub — the connections, drawn (round 5 · group 3), a steps file for tools/cdp.js: every building that joins a taxiway, an
// apron or a road (tools/connections-cases.js) on a cleared map, its four turns in a 2 × 2 block with three tiles of pavement
// on each side that joins, one screenshot per building (look at every one: the doors on the right side, the pavement running up
// to them), and a pixel check that the join is DRAWN: the ground alone is painted into a canvas (Ground.draw, without the
// buildings) and the point just inside the pavement's first tile, on the side of the building, must be nearer the pavement's colour than the grass's:
// the stub that Facing.padLinks asks for and render/airport.js draws. Prints each failed pixel and a count; a failed run says so.
// The pictures are written to <out-dir>/conn-<type>.png (the committed ones: docs/connections-fire.png … see SPEC).
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/connections-shots.js <out-dir> --limit 240
//   CONN=fire,fuel to take only those buildings

module.exports = async (h) => {
  await h.desktop(1280, 720);
  await h.page('sky-hub', 2500);
  await h.ev(`(() => { const s = document.createElement('script'); s.src = 'tools/connections-cases.js'; document.head.appendChild(s); })(); 1`);
  await h.sleep(500);
  await h.ev(`I18N.set('en'); Store.clearGame(); setSound(false); Hints.setOn(false);
    NewGame.onStart({ country: 'se', site: 'capital', seed: 3, difficulty: 'medium', name: 'Norrvik', code: 'NRV' }); Month.setSpeed(0);
    if (BuildBar.isOpen) BuildBar.toggle(); document.getElementById('notices').style.visibility = 'hidden'; Hud.clearBanner(); 1`);
  const only = process.env.CONN ? process.env.CONN.split(',') : null;
  const types = (await h.ev(`[...new Set(ConnCases.list().map((c) => c.type))]`)).filter((t) => !only || only.indexOf(t) >= 0);
  let bad = 0, total = 0;
  for (const type of types) {
    const info = await h.ev(`(() => {
      ConnCases.prepare();
      const cs = ConnCases.list().filter((c) => c.type === ${JSON.stringify(type)}), S = Math.max(...cs.map((c) => ConnCases.size(c)));
      const out = [];
      cs.forEach((c, k) => { const L = ConnCases.layout(c, 40 + (k % 2) * S, 40 + Math.floor(k / 2) * S); out.push({ id: c.id, ok: L.ok, reason: L.reason, pave: L.pave.map((p) => ({ side: p.side, kind: p.kind, t0: p.tiles[0] })) }); });
      Construction.finishAll(); Hud.clearBanner(); Cards.close(); if (BuildBar.isOpen) BuildBar.toggle();
      Iso.centerOn(40 + S, 40 + S, ${type === 'cargo' || type === 'rail' || type === 'terminal' || type === 'bagSystem' ? 0.8 : 1.25});
      return { out, S };
    })()`);
    await h.sleep(900);
    // the ground alone, into a canvas: asphalt where the join is
    const px = await h.ev(`(() => {
      const cv = document.createElement('canvas'); cv.width = Iso.cv.width; cv.height = Iso.cv.height;
      const g = cv.getContext('2d', { willReadFrequently: true });
      Iso.worldTransform(g); Ground.draw(g);
      const luma = (u, v) => { const [sx, sy] = Iso.mapToScreen(u, v, 0), d = g.getImageData(Math.round(sx * Iso.dpr), Math.round(sy * Iso.dpr), 1, 1).data; return Math.round(0.3 * d[0] + 0.59 * d[1] + 0.11 * d[2]); };
      const out = [], info = ${JSON.stringify(info.out)}, grass = luma(${40 + info.S}.5, ${40 + info.S}.5);
      for (const c of info) for (const p of c.pave) {
        if (p.kind === 'apron') continue;
        const to = SIDE_STEP[(p.side + 2) % 4], across = [to[1], to[0]];   // the step towards the building, and a sideways one (off the centre line)
        const u = p.t0[0] + 0.5 + to[0] * 0.46 + across[0] * 0.12, v = p.t0[1] + 0.5 + to[1] * 0.46 + across[1] * 0.12;
        // (the reference: the same sideways spot on the pavement's own middle, which is asphalt by construction)
        const ru = p.t0[0] + 0.5 - to[0] * 0.2 + across[0] * 0.12, rv = p.t0[1] + 0.5 - to[1] * 0.2 + across[1] * 0.12;
        out.push({ id: c.id, side: p.side, kind: p.kind, luma: luma(u, v), ref: luma(ru, rv), grass });
      }
      return out;
    })()`);
    for (const c of info.out) if (!c.ok) { bad++; h.log('FAIL ' + c.id + ' does not stand: ' + c.reason); }
    for (const p of px) { total++; if (p.luma > (p.ref + p.grass) / 2) { bad++; h.log('FAIL ' + p.id + ' side ' + p.side + ' (' + p.kind + '): the join is not drawn, the ground there is ' + p.luma + ' (the pavement ' + p.ref + ', the grass ' + p.grass + ')'); } }
    h.log('shot', await h.shot('conn-' + type));
  }
  h.log((total - bad) + ' of ' + total + ' joins drawn' + (bad ? ' — ' + bad + ' FAILED' : ''));
};
