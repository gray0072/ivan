// Pictures of the drawing board (tools/look.html), a steps file for tools/cdp.js. LOOK=cars,parts chooses sheets, GREY=1 takes every scene once more in grey.
// Usage: bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/look.js <outdir> --port 9412
const path = require('path');

module.exports = async ({ page: load, phone, desktop, ev, shot, log }) => {
  const url = 'file:///' + path.join(__dirname, 'look.html').replace(/\\/g, '/'), only = (process.env.LOOK || '').split(',').filter(Boolean), want = (n) => !only.length || only.some((o) => n.startsWith(o));
  const sheet = async (name, js) => { if (!want(name)) return; const r = await ev(js); if (r) log(name, r); await shot(name); };
  const page = async (u, ms) => { await load(u, ms); for (let i = 0; i < 80 && await ev(`typeof Look`) !== 'object'; i++) await new Promise((r) => setTimeout(r, 250)); };          // a busy computer loads the page slowly
  await desktop(1500, 900); await page(url, 900); await ev(`document.documentElement.classList.add('shot')`);
  await sheet('cars', `Look.sheet('cars')`);
  await sheet('cars-close', `Look.sheet('cars', 0, 3, 2)`);
  await sheet('air', `Look.sheet('cars', 0, 7, 4, { bowl: true })`); await sheet('air-close', `Look.sheet('cars', 0, 3, 2, { bowl: true, energy: 0.35 })`); await sheet('air-loads', `Look.sheet('loads', 0, ['melon', 'melon', 'melon'], { bowl: true })`);          // on the Moon
  await sheet('loads', `Look.sheet('loads')`); await sheet('loads-mixed', `Look.sheet('loads', 0, ['crate', 'cake', 'eggs'])`); await sheet('loads-small', `Look.sheet('loads', 19)`);
  await sheet('parts', `Look.sheet('parts')`);
  await sheet('cargo', `Look.sheet('cargo')`);
  await sheet('faces', `Look.sheet('faces')`);
  await sheet('plants', `Look.sheet('plants')`);
  await sheet('b-tags', `Look.sheet('bars')`);
  await sheet('profiles', `Look.sheet('profiles')`);
  await sheet('folk', `Look.sheet('folk2')`); await sheet('far', `Look.sheet('far')`);
  for (const r of ['forest', 'canyon', 'snow', 'volcano', 'summit', 'moon']) await sheet('grow-' + r, `Look.sheet('plants', '${r}')`);
  // the road, at the reference phone
  const scene = async (name, id, o = '{}') => { if (!want(name)) return; log(name, JSON.stringify(await ev(`Look.scene('${id}', ${o})`))); await shot(name); if (process.env.GREY) { await ev(`Render.canvas.style.filter = 'grayscale(1)'; 0`); await shot(name + '-grey'); await ev(`Render.canvas.style.filter = ''; 0`); } };
  await phone(873, 393);
  await scene('s1-start', 'valley-1', '{ t: 0.4 }');
  await scene('s1-hill', 'valley-1', '{ x: 34 }');
  await scene('s1-dirt', 'valley-1', '{ x: 104 }');
  await scene('s3-crest', 'valley-3', `{ x: 40, build: { clearance: 3, wheelF: 3, wheelR: 3, paint: 'green' } }`);
  await scene('s4-climb', 'valley-4', `{ x: 126, build: { engine: 'diesel', wheelR: 3, paint: 'blue' } }`);
  await scene('s5-bridge', 'valley-5', '{ x: 72 }');
  await scene('s5-fall', 'valley-5', '{ x: 178 }');
  await scene('night', 'valley-1', "{ x: 40, weather: 'night' }");
  await scene('jump', 'valley-3', "{ x: 40, air: 1.5, build: { gear: 'fast', paint: 'violet' } }");
  await scene('endless', 'valley', '{ endless: true, x: 150 }');
  // regions 2 to 4: f = forest, c = canyon, w = winter
  const T = `build: { gear: 'tracks', engine: 'diesel', paint: 'red' }`;
  await scene('f-mud', 'look-forest', `{ at: 14, t: 1.4, ${T} }`);
  await scene('f-tunnel', 'look-forest', '{ at: 60, t: 0.8 }');
  await scene('f-bridge', 'look-forest', '{ at: 90, t: 1.6 }');
  await scene('f-race', 'look-race', '{ t: 3.4 }');
  await scene('f-sulk', 'look-race', `{ at: 60, t: 4, build: { gear: 'fast' } }`);
  await scene('f-end', 'look-forest', '{ at: 168, t: 0.6 }');
  await scene('f-alive', 'look-forest', '{ at: 168, t: 99, after: 2.6 }');
  for (const w of ['', 'night']) {                                    // what bars the road
    const n = w && '-night', bar = (name, at, t, build = {}, o = {}) => scene('b-' + name + n, 'look-bars', JSON.stringify({ at, t, build, weather: w || null, ...o }));
    await bar('gate', 8, 2.6);
    await bar('heavy', 25, 3.6, { engine: 'diesel', energy: 'tankL', length: 4 });
    await bar('long', 40, 4, { length: 4 });
    await bar('short', 40, 3.8);
    await bar('fence', 56.5, 1.9, { gear: 'fast' });
    await bar('hop', 56.5, 2.6, { gadget: 'spring' });
    await bar('bog', 74, 2.2);
    await bar('gas', 106, 2.4);
    await bar('glaze', 146, 7.5, { gadget: 'winch', length: 3 });
    await bar('hook', 146, 12, { gadget: 'winch', length: 3 });
    const shape = (name, at, t, build) => scene('b-' + name + n, 'look-shapes', JSON.stringify({ at, t, build, weather: w || null }));
    await shape('beam', 9, 3, { clearance: 3 });
    await shape('under', 9, 1.9, { clearance: 1 });
    await shape('stumps', 22, 3, { clearance: 1 });
    await shape('over', 22, 3.4, { clearance: 3 });
    await shape('grid', 45, 3, {});
    await shape('rolls', 45, 2.9, { wheelF: 4, wheelR: 4, clearance: 2 });
    await shape('buttons', 65, 4.2, { length: 1 });
    await shape('reach', 65, 3.9, { length: 4 });
  }
  await scene('c-sand', 'look-canyon', '{ at: 18, t: 1.5, input: () => ({ gas: 1, brake: 0 }) }');
  await scene('c-rocks', 'look-canyon', '{ at: 48, t: 0.7 }');
  await scene('c-fall', 'look-canyon', '{ at: 88, t: 2.6 }');
  await scene('c-lost', 'look-canyon', '{ at: 88, t: 9, after: 3.4, input: (r) => ({ gas: r.car.body.x < 96 ? 1 : 0, brake: r.car.body.x > 96 && r.speed > 0.4 ? 1 : 0 }) }');
  await scene('c-tunnel', 'look-canyon', '{ at: 113, t: 0.8, view: { } }');
  await scene('c-wall', 'look-canyon', `{ at: 170, t: 3.2, input: () => ({ gas: 1, brake: 0 }), build: { gear: 'sticky', paint: 'blue' } }`);
  await scene('c-end', 'look-canyon', '{ at: 225, t: 0.4 }');
  await scene('c-alive', 'look-canyon', '{ at: 225, t: 99, after: 2.6 }');
  await scene('w-ice', 'look-snow', `{ at: 18, t: 1, build: { gear: 'studs', paint: 'orange' } }`);
  await scene('w-den', 'look-snow', `{ at: 62, t: 0.5, build: { gear: 'tracks' } }`);
  await scene('w-lake', 'look-snow', `{ at: 84, t: 1.1, build: { engine: 'diesel' } }`);
  await scene('w-avalanche', 'look-snow', `{ at: 116, t: 2.4, build: { gear: 'tracks' } }`);
  await scene('w-near', 'look-snow', `{ at: 116, t: 1.1, build: { gear: 'tracks' } }`);
  await scene('w-alive', 'look-snow', `{ at: 214, t: 99, after: 2.6, event: false, build: { gear: 'tracks' } }`);
  await scene('w-night', 'look-snow', `{ at: 62, t: 0.5, weather: 'night', build: { gear: 'tracks' } }`);
  // regions 5 to 7: v = volcano, u = summit, l = the lamp, m = Moon
  await scene('v-start', 'look-volcano', '{ t: 0.4 }');
  await scene('v-cave', 'look-volcano', '{ at: 30, t: 1.0 }');
  await scene('v-low', 'look-volcano', '{ at: 46, t: 0.8 }');
  await scene('v-hot', 'look-volcano', '{ at: 112, t: 0.8 }');
  await scene('v-loop', 'look-volcano', '{ at: 138, t: 0.6 }');
  await scene('v-lava', 'look-volcano', '{ at: 166, t: 0.8 }');
  await scene('v-flood', 'look-lava', '{ at: 20, t: 5 }');
  await scene('v-alive', 'look-lava', '{ at: 128, t: 99, after: 2.6, event: false }');
  await scene('u-start', 'look-summit', '{ t: 0.4 }');
  await scene('u-wind', 'look-summit', '{ at: 26, t: 1.2 }');
  await scene('u-bridge', 'look-summit', '{ at: 80, t: 0.8 }');
  await scene('u-crash', 'look-summit', '{ at: 128, t: 0.9 }');
  await scene('l-up', 'look-lamp', '{ at: 60, t: 0.6 }');
  await scene('l-end', 'look-lamp', '{ at: 88, t: 99, after: 6.6 }');
  await scene('m-start', 'look-moon', '{ t: 0.4 }');
  await scene('m-road', 'look-moon', '{ at: 24, t: 0.8 }');
  await scene('m-alive', 'look-moon', '{ at: 140, t: 99, after: 2.6 }');
  // the camera: a long jump, and a fast machine
  await scene('jump-long', 'look-jump', `{ x: 60, air: 0.9, input: () => ({ gas: 1, brake: 0 }), build: { gear: 'fast', engine: 'turbo' } }`);
  await scene('fast', 'look-jump', `{ x: 78, input: () => ({ gas: 1, brake: 0 }), build: { gear: 'fast', engine: 'turbo' } }`);
  for (const r of ['forest', 'canyon', 'snow', 'volcano', 'summit', 'moon']) await scene('region-' + r, 'valley-1', `{ x: 34, region: '${r}' }`);
  await scene('s1-end', 'valley-1', '{ t: 99, after: 0.6 }');
  await phone(393, 873); await scene('portrait', 'valley-1', '{ x: 34 }');
  await desktop(1366, 768); await scene('desktop', 'valley-1', '{ x: 34 }');
  // LOOK=smooth: a real drive, the longest gaps. LOOK=perf: a frame in ms with the raster done; WAY= the ways: '' the graphics card, ?soft the processor alone, ?card in between (ROAD=look-forest AT=40: another place)
  if (want('smooth')) { await phone(873, 393); await page(url, 900); await ev("Look.scene('valley-1', { t: 0, view: { prepare: true } }); 0"); log('smooth', JSON.stringify(await ev('Look.smooth(8)'))); }
  // ROAD may be a list; TIMES=3 repeats every measurement (the least of the medians is the cost on a quiet computer)
  if (want('perf')) for (const q of (process.env.WAY || ',?card,?soft').split(',')) for (const road of (process.env.ROAD || 'valley-1').split(',')) {
    await phone(873, 393); await page(url + q, 900); const from = process.env.ROAD && road !== 'valley-1' ? `{ at: ${process.env.AT || 20}, t: 0.5 }` : '{ x: 30 }', at = `Render.setQuality('${process.env.LEVEL || 'high'}'); Look.scene('${road}', ${from}); 0`;
    await ev("Look.scene('valley-1', { t: 0 }); 0"); await ev(at); await ev('Look.perf(); 0');
    for (let i = 0; i < +(process.env.TIMES || 1); i++) { await ev(at); log('perf' + q, road, JSON.stringify(await ev('Look.perf()'))); }
    await ev(at); log('cost' + q, road, JSON.stringify(await ev('Look.cost()')));
  }
};
