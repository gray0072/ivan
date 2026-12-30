'use strict';

// Starglass — mission 2 in pictures: the real game, four places, the river as it freezes and thaws, the drawings of the new places, the
// spells of a battle, a phone. A steps file for tools/cdp.js; SHOTS (names, comma separated) takes only some.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/river-demo.js <outdir> --port 9348 --limit 240
module.exports = async ({ page, desktop, phone, ev, shot, log, sleep }) => {
  const want = (process.env.SHOTS || '').split(',').filter(Boolean), yes = (n) => !want.length || want.some((w) => n.startsWith(w));
  const painted = `new Promise((r) => { const t0 = Date.now(), f = () => { if (Ground.ready || Date.now() - t0 > 30000) r(Date.now() - t0); else setTimeout(f, 80); }; setTimeout(f, 300); })`;
  const at = async (x, y, z) => { await ev(`MapView.setZoom(${z}); MapView.centre(${x}, ${y})`); const ms = await ev(painted); await sleep(200); return ms; };
  const begin = (lift) => ev(`(() => { localStorage.clear(); I18N.set('en'); UI.close && UI.close(); Play.start({ mission: 'm2', difficulty: 'medium' }); ${lift ? "Fog.lift('you'); Play.sync();" : ''} return G.mission; })()`);
  // the sky moves on, as the morning does it, without the days between
  const day = (d) => ev(`(() => { G.day = ${d}; World.turn(); Play.sync(); return World.build.phase; })()`);
  await desktop(1280, 720); await page('starglass', 900);
  if (['start', 'home', 'bridge', 'pool', 'paywater', 'corner', 'whole', 'freeze', 'thaw', 'ice'].some(yes)) {
    log('mission', await begin(false)); await sleep(900); await ev('while (UI.busy) UI.close()');
    if (yes('start')) { await at(12, 32, 1); await shot('start-fog'); }
    await ev(`Fog.lift('you'); Play.sync()`);
    if (yes('home')) { log('painted ms', await at(15, 32, 1)); await shot('home'); }
    if (yes('bridge')) { await at(30, 42, 1); await shot('bridge'); }
    if (yes('pool')) { await at(35, 29, 1); await shot('pool'); }
    if (yes('paywater')) { await at(50, 27, 1); await shot('paywater'); }
    if (yes('corner')) { await at(54, 55, 1); await shot('corner'); }
    if (yes('freeze')) {
      await at(34, 34, 1); log('phase', await day(5));
      for (let i = 0; i < 80 && !(await ev('Ground.fading')); i++) await sleep(50);
      for (let i = 1; i <= 3; i++) { await sleep(480); await shot('freeze-' + i); }
      await ev(painted); await sleep(300); await shot('ice'); log('frame ms', await ev('MapView.times.slice(-60).reduce((a, b) => a + b, 0) / 60'), 'on the screen', await ev('Ground.phase'));
    }
    if (yes('thaw')) { log('phase', await day(5)); await at(34, 34, 1); log('phase', await day(7)); for (let i = 0; i < 80 && !(await ev('Ground.fading')); i++) await sleep(50); await sleep(1200); await shot('thaw'); await ev(painted); }
  }
  if (yes('art')) {
    await ev(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'sheet'; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 99 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#a2abd2'; g.fillRect(0, 0, 1280, 720);
      ['post', 'lodge', 'village', 'toll'].forEach((t, i) => { g.save(); g.translate([130, 420, 800, 1120][i], 400); g.scale(2.4, 2.4); Art.object(g, t, {}); g.restore(); g.save(); g.translate(250 + i * 220, 640); Art.object(g, t, {}); g.restore(); }); })()`);
    await shot('art'); await ev(`document.getElementById('sheet').remove()`);
  }
  if (yes('spells')) {
    await ev(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'sheet'; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 99 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#7c86b4'; g.fillRect(0, 0, 1280, 720); g.font = '13px sans-serif';
      Object.keys(SPELLS).filter((id) => !SPELLS[id].map).forEach((id, i) => { const x0 = (i % 5) * 256, y0 = Math.floor(i / 5) * 240; g.fillStyle = '#fff'; g.fillText(SPELLS[id].name, x0 + 12, y0 + 20); g.save(); g.beginPath(); g.rect(x0, y0, 256, 240); g.clip(); [0.35, 0.6].forEach((k, j) => { const x = x0 + 74 + j * 116; g.fillStyle = 'rgba(50,46,90,.6)'; g.beginPath(); g.ellipse(x, y0 + 172, 24, 34, 0, 0, 7); g.fill(); SpellFx.draw(g, id, k, { x, y: y0 + 200, w: 70, sx: x0 - 40, sy: y0 + 130, side: 1 }); }); g.restore(); }); })()`);
    await shot('spells'); await ev(`document.getElementById('sheet').remove()`);
  }
  if (yes('battle')) {
    await page('starglass', 900);
    await ev(`(() => { document.getElementById('screens').hidden = true; const hero = { id: 'yrsa', drill: 2, cover: 2, focus: 6, glow: 60, skills: { frostcraft: 1 }, spells: Object.keys(SPELLS) };
      BattleView.open(Battle.create({ att: { side: 'you', hero, army: [{ u: 'lamplighter', n: 34 }, { u: 'clockworkRam', n: 14 }, { u: 'astronomer', n: 7 }, { u: 'glassHeron', n: 5 }, null, null] }, def: { side: 'regent', hero: { drill: 2, cover: 2, focus: 2, glow: 16, skills: {}, spells: ['kindle', 'rime'] }, army: [{ u: 'duskPage', n: 40 }, { u: 'inkCrow', n: 20 }, { u: 'sealbearer', n: 13 }, { u: 'shadowFencer', n: 8 }, null, null] }, terrain: 'snow', phase: 'eclipse', seed: 7 }), () => {}); })()`);
    const turn = `new Promise((ok) => { const t0 = Date.now(), f = () => { const v = BattleView.state; if ((v && v.waiting && !v.busy) || Date.now() - t0 > 20000) ok(1); else setTimeout(f, 60); }; f(); })`;
    for (const [id, ms] of [['icicle', 0.5], ['grapple', 0.6], ['sleep', 0.5]]) {
      await ev(turn); const r = await ev(`(() => { const v = BattleView.state, B = v.B, side = Battle.active(B).side, t = Battle.alive(B, 'def').find((x) => Battle.canCast(B, side, '${id}', x).ok); if (!t) return 'nobody for ${id}'; v.waiting.done({ t: 'spell', id: '${id}', target: t.id }); return '${id} on ' + t.u; })()`);
      // the moment of the picture is a moment of the effect, not of the clock: a screenshot takes its time
      log(r, 'drawn', await ev(`new Promise((ok) => { const t0 = Date.now(), old = window.realFx = window.realFx || SpellFx.draw; let n = 0; window.lastFx = 0; SpellFx.draw = (c, i, k, p) => { n++; window.lastFx = k; old(c, i, k < ${ms} ? k : ${ms}, p); }; const f = () => { if (window.lastFx >= ${ms} || Date.now() - t0 > 3000) { ok(n + ' times, at ' + (window.lastFx || 0).toFixed(2)); } else setTimeout(f, 10); }; f(); })`)); await shot('battle-' + id); await ev('SpellFx.draw = window.realFx; 1'); await ev(turn); await ev(`BattleView.state.B.sides.att.cast = 0`);
    }
    log('book', await ev(`(() => { const b = document.querySelector('[data-id=spells]'); if (b) b.click(); return !!b; })()`)); await sleep(250); await shot('battle-book'); await ev('BattleView.close()');
  }
  if (yes('phone')) { await phone(873, 393); await page('starglass', 900); await begin(false); await sleep(900); await ev('while (UI.busy) UI.close()'); await at(13, 32, 0.8); await shot('phone'); }
};
