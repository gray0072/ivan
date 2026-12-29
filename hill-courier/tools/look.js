// Pictures of the drawing board (tools/look.html), a steps file for tools/cdp.js. LOOK=cars,parts chooses sheets.
// Usage: bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/look.js <outdir> --port 9412
const path = require('path');

module.exports = async ({ page, phone, desktop, ev, shot, log }) => {
  const url = 'file:///' + path.join(__dirname, 'look.html').replace(/\\/g, '/'), only = (process.env.LOOK || '').split(',').filter(Boolean), want = (n) => !only.length || only.some((o) => n.startsWith(o));
  const sheet = async (name, js) => { if (!want(name)) return; const r = await ev(js); if (r) log(name, r); await shot(name); };
  await desktop(1500, 900); await page(url, 900); await ev(`document.documentElement.classList.add('shot')`);
  await sheet('cars', `Look.sheet('cars')`);
  await sheet('cars-close', `Look.sheet('cars', 0, 3, 2)`);
  await sheet('parts', `Look.sheet('parts')`);
  await sheet('cargo', `Look.sheet('cargo')`);
  await sheet('faces', `Look.sheet('faces')`);
  await sheet('plants', `Look.sheet('plants')`);
  await sheet('profiles', `Look.sheet('profiles')`);
  // the road, at the reference phone
  const scene = async (name, id, o = '{}') => { if (!want(name)) return; log(name, JSON.stringify(await ev(`Look.scene('${id}', ${o})`))); await shot(name); };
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
  for (const r of ['forest', 'canyon', 'snow', 'volcano', 'summit', 'moon']) await scene('region-' + r, 'valley-1', `{ x: 34, region: '${r}' }`);
  await scene('s1-end', 'valley-1', '{ t: 99, after: 0.6 }');
  await phone(393, 873); await scene('portrait', 'valley-1', '{ x: 34 }');
  await desktop(1366, 768); await scene('desktop', 'valley-1', '{ x: 34 }');
  // a frame in ms, drawn by the graphics card and by the processor alone, with the reading back of one pixel
  if (want('perf')) for (const q of ['?card', '?soft']) { await phone(873, 393); await page(url + q, 900); const at = "Render.setQuality('high'); Look.scene('valley-1', { x: 30 });"; await ev("Look.scene('valley-1', { t: 0 }); 0"); await ev(at + '0'); await ev('Look.perf(); 0'); await ev(at + '0'); log('perf' + q, JSON.stringify(await ev('Look.perf()'))); await ev(at + '0'); log('cost' + q, JSON.stringify(await ev('Look.cost()'))); }
};
