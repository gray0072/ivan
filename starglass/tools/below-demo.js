'use strict';

// Starglass — mission 4 in pictures: both layers, the same place above and below, a link before and after, fog, the drawings of session 4a, a phone.
// A steps file for tools/cdp.js; SHOTS (names, comma separated) takes only some.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/below-demo.js <outdir> --port 9348 --limit 240
module.exports = async ({ page, desktop, phone, ev, shot, log, sleep }) => {
  const want = (process.env.SHOTS || '').split(',').filter(Boolean), yes = (n) => !want.length || want.some((w) => n.startsWith(w));
  const painted = `new Promise((r) => { const t0 = Date.now(), f = () => { MapView.draw(performance.now()); if (!Ground.ready) Ground.work(60); if (Ground.ready || Date.now() - t0 > 30000) r(Date.now() - t0); else setTimeout(f, 10); }; setTimeout(f, 300); })`;
  const at = async (l, x, y, z) => { await ev(`MapView.setZoom(${z}); Layers.show(${l}, ${x}, ${y})`); const ms = await ev(painted); await sleep(200); return ms; };
  const begin = (lift) => ev(`(() => { localStorage.clear(); I18N.set('en'); UI.close && UI.close(); Play.start({ mission: 'm4', difficulty: 'medium' }); ${lift ? "Fog.lift('you'); Play.sync();" : ''} return G.mission; })()`);
  const alone = (on) => ev(`document.getElementById('hud').style.visibility = '${on ? 'hidden' : ''}'`), quiet = () => ev('(() => { for (let i = 0; i < 9 && UI.busy; i++) UI.close(); })()');
  const sheet = async (name, draw) => { await ev(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'sheet'; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 99 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#2b2f5c'; g.fillRect(0, 0, 1280, 720); const put = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); }; ${draw} })()`); await shot(name); await ev(`document.getElementById('sheet').remove()`); };
  await desktop(1280, 720); await page('starglass', 900);
  if (yes('art')) {
    await sheet('art-things', `[['root'], ['dam'], ['bell'], ['lamp'], ['boiler']].forEach(([look], i) => { put(120 + i * 250, 200, 1.7, () => Art.object(g, 'link', { look })); put(120 + i * 250, 420, 1.7, () => Art.object(g, 'link', { look, state: 'done' })); });
      ['moth', 'iceAngler', 'mirrorStag'].forEach((unit, i) => put(110 + i * 190, 690, 1.6, () => Art.object(g, 'dwelling', { people: 'echofolk', unit }))); [['shaft', {}], ['shaft', { state: 'cold' }], ['portal', {}], ['portal', { state: 'cold' }], ['twin', {}], ['twin', { state: 'done' }], ['page', {}]].forEach(([t, o], i) => put(650 + i * 98, 690, 1.4, () => Art.object(g, t, o)));`);
    await sheet('art-scenery', `['glasscap', 'glasstree', 'hangroot', 'shards', 'icestone', 'drownlamp', 'oldwall', 'reedlight'].forEach((k, j) => { for (let v = 0; v < Math.min(8, SceneryArt.KINDS[k][0]); v++) put(70 + v * 78 + (j & 1) * 640, 160 + Math.floor(j / 2) * 170, 1.5, () => SceneryArt.draw(g, k, v)); });`);
    await sheet('art-units', `['moth', 'choirMoth', 'iceAngler', 'deepAngler', 'mirrorStag', 'secondStag'].forEach((u, i) => { put(110 + i * 212, 330, 1, () => Art.unit(g, u, { pose: 'idle', t: 0.6, size: 112, facing: 1 })); put(110 + i * 212, 600, 1, () => Art.unit(g, u, { pose: 'strike', t: 0.55, size: 76, facing: -1 })); put(60 + i * 212, 690, 1, () => Art.unit(g, u, { pose: 'move', t: 0.4, size: 44, facing: 1 })); });`);
  }
  if (['fog', 'same', 'root', 'wood', 'street', 'whole', 'home', 'isle', 'door', 'dam', 'mini'].some(yes)) {
    log('mission', await begin(false)); await sleep(900); await quiet();
    if (yes('fog')) {
      await ev(`(() => { const h = G.heroes.find((x) => x.side === 'you'); delete G.objects.gCellar; for (const [x, y] of [[13, 58], [18, 54], [19, 48], [22, 43], [27, 39], [31, 37]]) { h.l = 1; Heroes.place(h, x, y); Fog.step(h); } World.touch(); Play.sync(); })()`); await at(1, 24, 41, 1); await shot('fog');
    }
    await ev(`Fog.lift('you'); Play.sync()`);
    const places = { home: [0, 14, 56], street: [1, 57, 55], root: [1, 57, 24], wood: [1, 15, 17], isle: [0, 40, 35], vault: [1, 36, 36] };
    for (const k in places) if (yes(k)) { log(k, 'painted ms', await at(...places[k], 1)); await shot(k); }
    if (yes('same')) { await at(0, 34, 40, 1); await shot('same-above'); await at(1, 34, 40, 1); await shot('same-below'); log('frame ms', await ev('MapView.times.slice(-60).reduce((a, b) => a + b, 0) / 60')); }
    if (yes('mini')) await ev(`HUD.refresh()`);
    if (yes('whole')) { await alone(true); await desktop(1382, 1382); await sleep(500); for (const l of [0, 1]) { await at(l, 36, 36, 0.6); await shot('whole-' + (l ? 'below' : 'above')); } await desktop(1280, 720); await alone(false); }
    for (const [name, id, l, x, y] of [['door', 'door', 0, 56, 24], ['dam', 'dam', 0, 35, 44]]) if (yes(name)) {
      await at(l, x, y, 1); await shot(name + '-before'); await at(1, 36, 46, 1); log(name, await ev(`(() => { Links.apply('${id}'); Play.sync(); return World.build.log.length; })()`));
      const t0 = Date.now(); for (let i = 0; i < 300 && !(await ev(`MapView.l === ${l} && Ground.fading`)); i++) await sleep(60); log(name + ' seen after ms', Date.now() - t0, 'layer', await ev('MapView.l')); await sleep(900); await shot(name + '-change'); await ev(painted); for (let i = 0; i < 90 && (await ev('Layers.busy')); i++) await sleep(60); log('back on layer', await ev('MapView.l')); await at(l, x, y, 1); await shot(name + '-after');
    }
  }
  if (yes('battle')) {
    await page('starglass', 900); await ev(`(() => { document.getElementById('screens').hidden = true; BattleView.open(Battle.create({ att: { side: 'you', hero: { id: 'ilva', drill: 2, cover: 2, focus: 3, glow: 30, skills: {}, spells: ['rime'] }, army: [{ u: 'choirMoth', n: 18 }, { u: 'deepAngler', n: 9 }, { u: 'mirrorStag', n: 4 }, { u: 'lamplighter', n: 30 }, null, null] }, def: { side: 'neutral', army: [{ u: 'moth', n: 20 }, { u: 'iceAngler', n: 12 }, { u: 'secondStag', n: 3 }, null, null, null] }, terrain: 'under', phase: 'eclipse', seed: 5 }), () => {}, { undo: 1 }); })()`); await sleep(2600); await shot('battle'); await ev('BattleView.close()');
  }
  if (yes('phone')) { await phone(873, 393); await page('starglass', 900); await begin(true); await sleep(900); await quiet(); await at(1, 30, 38, 0.8); await shot('phone'); }
};
