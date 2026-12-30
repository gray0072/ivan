'use strict';

// Hill Courier — a delivery played in Chrome by the hand of a child, to be looked at: real touches on the pedals, four or five looks a
// second, a quarter of a second late, "gas all the time" at first and learning from every failure, as in tools/child-check.js, but
// on the real page with its camera, its pictures, its words and its failure cards. It takes a picture where each danger of the road is
// 1.2 s away at the first meeting and one of every failure card, and prints a diary. No pass or fail: somebody has to look at the pictures.
// A steps file for tools/cdp.js:
//
//   ONLY=forest-7,canyon-11 bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/play.js <out-dir> --port 9413 --limit 100
//   BUILD='{"length":4,"clearance":1}'   another machine   TRIES=4   at most   LANG_=ru   DIFF=easy   SEE=1.2   s before a danger   PNG=0

module.exports = async ({ page, phone, ev, shot, tap, send, sleep, log }) => {
  const E = process.env, tries = +(E.TRIES || 4), see = +(E.SEE || 1.2), pics = E.PNG !== '0';
  const touch = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  await phone(873, 393);
  await page(E.GAME || 'hill-courier', 1500);
  for (let i = 0; i < 80 && await ev(`typeof Flow === 'object' && UI.name`) !== 'title'; i++) await sleep(250);
  // the game stands still while a picture is taken: a touch that comes meanwhile would land at a wrong place
  await ev(`I18N.set('${E.LANG_ || 'ru'}'); window.still = false; { const s = Flow.step; Flow.step = (dt) => { if (!still) s(dt); }; }
    window.dangers = (tr) => { const out = []; let m = '';
      for (const [x, , mat] of tr.road) { if (mat !== m && /mud|sand|water|ice|snow/.test(mat) && x > 3) out.push([x, mat]); m = mat; }
      for (const w of tr.ways) out.push([w.from !== undefined ? w.from : w.x0, w.kind || 'fork']);
      for (const b of tr.bridges || []) out.push([b.x0, 'bridge']);
      for (const q of tr.things) if (/boulder|log|cow|rockdrop|rock/.test(q.type)) out.push([q.x, q.type]);
      for (const t of tr.trenches || []) out.push([t[0], 'ditch']);
      return out.sort((a, b) => a[0] - b[0]).filter((d, i, l) => !i || d[0] - l[i - 1][0] > 3); };
    window.look = () => { const r = Flow.run, b = r.car.body; return { mode: Flow.mode, dlg: UI.hasDialog, screen: UI.name, t: r.t, x: b.x, v: r.speed, a: b.a, w: b.w, air: r.car.air || 0, slope: Track.slopeAt(r.track, b.x, 1), bend: Track.slopeAt(r.track, b.x + 3 + r.speed * 0.5) - Track.slopeAt(r.track, b.x + 1), over: r.over, cause: r.cause, cow: document.getElementById('padHorn').classList.contains('call'), msg: document.getElementById('hudMsg').hidden ? '' : document.getElementById('hudMsg').textContent }; }; 1`);
  const picture = async (name) => { if (!pics) return; await ev('still = true; 1'); await sleep(60); await shot(name); await sleep(250); await ev('still = false; 1'); };

  for (const id of (E.ONLY || 'forest-6').split(',')) {
    // everything before it is delivered, its parts are open
    await ev(`(() => { Save.reset(); I18N.set('${E.LANG_ || 'ru'}'); const d = Save.data, all = Progress.list(), n = all.findIndex((x) => x.id === '${id}'); d.difficulty = '${E.DIFF || 'easy'}'; d.seen = { intro: true, pull: true, 'tip.pedals': true };
      all.slice(0, n).forEach((x) => { d.done[x.id] = { easy: { stars: [true, true, false], time: 50 } }; }); Progress.sync(); all.slice(0, n).forEach((x) => (x.opens || []).forEach(Progress.givePart)); (all[n].gives || []).forEach(Progress.givePart);
      d.build = Build.fix(Object.assign(Build.default(), ${E.BUILD || '{}'}), d.parts); Flow.start('${id}'); return JSON.stringify(d.build); })()`);
    const pads = {}; for (const [k, sel] of [['gas', '#padGas'], ['brake', '#padBrake'], ['horn', '#padHorn']]) pads[k] = null, pads[k + 'Sel'] = sel;
    const wait = async () => { for (let i = 0; i < 100 && await ev(`Flow.mode`) === 'load'; i++) await sleep(100); };
    await wait();
    for (const k of ['gas', 'brake', 'horn']) pads[k] = await ev(`(() => { const r = document.querySelector('${pads[k + 'Sel']}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    const list = await ev(`dangers(Flow.run.track)`), seen = new Set(), kid = { calm: 0, top: 99, nose: 0.75 };
    log(id + ': ' + list.map(([x, k]) => k + '@' + Math.round(x)).join(' '));
    let said = '';
    for (let n = 1; n <= tries; n++) {
      let q = [], down = '', s = null, t0 = Date.now();
      const press = async (want) => { if (want === down) return; const pts = []; if (want.includes('g')) pts.push([...pads.gas, 1]); if (want.includes('b')) pts.push([...pads.brake, 2]); if (want.includes('h')) pts.push([...pads.horn, 3]); if (down) await touch('touchEnd', []); if (pts.length) await touch('touchStart', pts); down = want; };
      for (;;) {
        s = await ev('look()');
        if (typeof s === 'string') { log(s); return; }
        if (s.over || s.dlg || Date.now() - t0 > 90000) break;
        if (s.msg && s.msg !== said) { said = s.msg; log('   ' + s.t.toFixed(0) + ' s, ' + Math.round(s.x) + ' m: "' + s.msg + '"'); }
        const near = list.findIndex(([x], i) => !seen.has(i) && s.x < x && x - s.x < Math.max(4, s.v * see) + 1.5);
        if (near >= 0) { seen.add(near); await press(''); await picture(id + '-' + String(Math.round(list[near][0])).padStart(3, '0') + '-' + list[near][1]); continue; }
        let gas = true, brake = false;
        if (kid.calm > 0 && s.air > 0.1) { gas = s.a < -0.35; if (kid.calm > 1 && s.a > 0.35) brake = true; }
        else { const lift = s.a - s.slope; if (lift > kid.nose || (lift > kid.nose * 0.6 && s.w > 0.6)) gas = false; }
        if (s.v > kid.top || (kid.top < 13 && s.bend < -0.25 && s.v > kid.top * 0.75)) gas = false;
        if (s.v > kid.top + 3) brake = true;
        if (/не едет|does not go up/i.test(s.msg)) kid.back = s.t + 5;                       // it reads the message at the wall and goes back
        if (kid.back > s.t) { gas = false; brake = true; }
        q.push([Date.now() + 230, (gas && !brake ? 'g' : '') + (brake ? 'b' : '') + (s.cow ? 'h' : '')]);
        while (q.length && q[0][0] <= Date.now()) await press(q.shift()[1]);
        await sleep(150);
      }
      await press('');
      if (!s.over) { log('   try ' + n + ': gave up at ' + Math.round(s.x) + ' m after 90 s'); break; }
      for (let i = 0; i < 40 && !await ev(`UI.hasDialog || UI.name === 'result'`); i++) await sleep(100);
      if (s.over === 'delivered') { log('   try ' + n + ': delivered in ' + s.t.toFixed(0) + ' s, stars ' + await ev(`Flow.run ? JSON.stringify(Sim.result(Flow.run).stars) : ''`)); break; }
      log('   try ' + n + ': ' + s.cause + ' at ' + Math.round(s.x) + ' m — ' + await ev(`document.querySelector('.box').innerText.replace(/\\s+/g, ' ').slice(0, 260)`));
      await sleep(250); if (pics && n < 4) { await shot(id + '-fail' + n); await sleep(300); }
      if (/^tip/.test(s.cause)) { kid.calm = Math.min(2, kid.calm + 1); kid.nose = Math.max(0.4, kid.nose - 0.12); if (kid.calm > 1) kid.top = Math.max(8, Math.min(13, kid.top) - 1); }
      else if (s.cause === 'cargo' || s.cause === 'fell') kid.top = Math.max(6.5, Math.min(13, kid.top) - 1.5);
      else kid.top = Math.min(99, kid.top + 4);
      if (n < tries) { const p = await ev(`(() => { const r = document.querySelector('[data-act="again"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); await tap(...p); await sleep(120); await wait(); kid.back = 0; }
    }
  }
  log('play: done');
};
