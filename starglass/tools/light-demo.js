'use strict';

// Starglass — mission 8 in pictures: the drawings of session 8a, the whole land dark and with all three lamps, every lamp before and after, a beam round two
// glasses into a castle, a guard on his floe, the question at a lamp, the fog of the first days, a phone. A steps file for tools/cdp.js; SHOTS (names,
// comma separated) takes only some.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/light-demo.js <outdir> --port 9363 --limit 300 --wait 7200
module.exports = async ({ page, desktop, phone, ev, shot, log, sleep }) => {
  const want = (process.env.SHOTS || '').split(',').filter(Boolean), yes = (n) => !want.length || want.some((w) => n.startsWith(w));
  const painted = `new Promise((r) => { const t0 = Date.now(), f = () => { MapView.draw(performance.now()); if (!Ground.ready) Ground.work(60); if ((Ground.ready && !LightView.moving) || Date.now() - t0 > 40000) r(Date.now() - t0); else setTimeout(f, 10); }; setTimeout(f, 300); })`;
  const at = async (x, y, z) => { await ev(`MapView.setZoom(${z}); Layers.show(0, ${x}, ${y})`); const ms = await ev(painted); await sleep(200); return ms; };
  const begin = (lift) => ev(`(() => { localStorage.clear(); I18N.set('en'); UI.close && UI.close(); Play.start({ mission: 'm8', difficulty: 'medium' }); ${lift ? "Fog.lift('you'); Play.sync();" : ''} return G.mission; })()`);
  const alone = (on) => ev(`document.getElementById('hud').style.visibility = '${on ? 'hidden' : ''}'`), quiet = () => ev('(() => { for (let i = 0; i < 12 && UI.busy; i++) UI.close(); })()');
  // the lamps as if they had been lit long ago: { lamp or glass: its aim }
  const lit = async (o) => { await ev(`(() => { const o = ${JSON.stringify(o)}; for (const id of [...Object.keys(MISSIONS.m8.light.lamps), ...Object.keys(MISSIONS.m8.light.glasses)]) { const q = G.objects[id]; q.owner = o[id] ? 'you' : null; q.state = o[id] ? 'lit' : MISSIONS.m8.light.lamps[id] ? 'dark' : 'dusty'; q.guard = o[id] ? null : q.guard; if (o[id]) G.light.aim[id] = o[id]; } Fog.lift('you'); Fog.pack(); Save.write('day'); Play.load('day'); })()`); await sleep(500); await quiet(); };
  await desktop(1280, 720); await page('starglass', 900);
  if (yes('art')) {
    await ev(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'sheet'; Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 99 }); document.body.append(c); const g = c.getContext('2d'); g.fillStyle = '#5a6296'; g.fillRect(0, 0, 1280, 720); const put = (x, y, k, t, o) => { g.save(); g.translate(x, y); g.scale(k, k); Art.object(g, t, o); g.restore(); };
      ['small', 'round', 'tall'].forEach((look, i) => { put(110 + i * 200, 380, 1.6, 'greatlamp', { look, state: 'dark' }); put(740 + i * 210, 380, 1.6, 'greatlamp', { look, state: 'lit', owner: 'you' }); }); ['oval', 'round', 'hand', 'window'].forEach((look, i) => { put(80 + i * 105, 660, 1.1, 'lookingglass', { look, state: 'dusty' }); put(510 + i * 105, 660, 1.1, 'lookingglass', { look, state: 'lit', owner: 'you' }); put(920 + i * 100, 660, 1, 'lookingglass', { look, state: 'covered' }); }); })()`);
    await shot('art'); await ev(`document.getElementById('sheet').remove()`);
  }
  log('mission', await begin(false)); await sleep(900); await quiet();
  if (yes('fog')) { await at(27, 82, 1); await shot('fog'); }
  await ev(`Fog.lift('you'); Play.sync()`);
  const places = { home: [27, 82], pupil: [48, 48], curfew: [18, 18], lightsout: [78, 16], dnd: [82, 78], brow: [28, 31], west: [14, 48], east: [82, 48] };
  for (const k in places) if (yes('d-' + k)) { log(k, 'painted ms', await at(...places[k], 1)); await shot('d-' + k); }
  const whole = async (name) => { await alone(true); await desktop(1844, 1844); await sleep(500); await at(48, 48, 0.6); await shot(name); await desktop(1280, 720); await alone(false); };
  if (yes('whole-dark')) await whole('whole-dark');
  for (const [name, o, x, y] of [['early', { earlybird: 'stitch' }, 21, 70], ['broad', { broadday: 'eyebrow' }, 44, 42], ['late', { lateriser: 'lightsout' }, 58, 14]]) if (yes(name)) { await lit({}); await at(x, y, 1); await shot(name + '-before'); await lit(o); await at(x, y, 1); await shot(name + '-after'); }
  if (yes('turn')) { await lit({}); await at(22, 70, 1); await ev(`(() => { const o = G.objects.earlybird, h = G.heroes.find((q) => q.side === 'you'); Heroes.place(h, o.x, o.y + 1); h.oil = 20; o.guard = null; Light.visit(h, o, 'aim:stitch'); Play.sync(); })()`); for (let i = 0; i < 6; i++) { await sleep(1500); log('turn', await ev('[Ground.changes, Ground.fading, Ground.ready, LightView.moving, World.build.log.length, UI.busy].join()')); await shot('turn-' + i); } await sleep(4000); await quiet(); }
  if (yes('ask')) { await ev(`(() => { const o = G.objects.broadday, h = G.heroes.find((q) => q.side === 'you'); o.guard = null; o.owner = null; Heroes.place(h, 48, 47); h.oil = 20; World.touch(); Play.sync(); UI.open('visit', { hero: h.id, thing: o.id, ask: Light.visit(h, o).ask, kind: 'greatlamp' }); LightView.show(Light.preview('broadday', 'eyebrow').shapes); })()`); await at(48, 46, 0.8); await sleep(400); await shot('ask'); await ev('LightView.show(null)'); await quiet(); }
  const all = { earlybird: 'shaving', shaving: 'eyebrow', broadday: 'monocle', monocle: 'dnd', lateriser: 'lightsout' };
  if (['whole-lit', 'l-', 'floe'].some(yes)) { await lit(all); if (yes('whole-lit')) await whole('whole-lit'); for (const [k, x, y] of [['l-shaving', 32, 52], ['l-monocle', 68, 54], ['l-dnd', 82, 74], ['l-lightsout', 76, 14], ['l-brow', 28, 31]]) if (yes(k)) { await at(x, y, 1); await shot(k); } }
  if (yes('floe')) { await lit({ earlybird: 'tear', broadday: 'thoughts', lateriser: 'blink' }); await at(45, 67, 1); await shot('floe'); }
  if (yes('phone')) { await phone(873, 393); await page('starglass', 900); await begin(true); await sleep(900); await quiet(); await at(24, 74, 0.8); await shot('phone-dark'); await lit(all); await at(30, 60, 0.8); await shot('phone-lit'); }
};
