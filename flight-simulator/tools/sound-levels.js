'use strict';

// How loud the game sounds, without a loudspeaker: a steps file for tools/cdp.js that runs core/audio.js and ui/sounds.js
// against an OfflineAudioContext and prints the level of each state and event. BAD: silent, clipped, or a sound that drowns
// the rest; "sound: ok" at the end. Run it after a change of a volume or a new sound.
//   node --experimental-websocket tools/cdp.js flight-simulator/tools/sound-levels.js [out-dir] [--port N]
const fs = require('fs'), path = require('path');
const src = ['core/audio.js', 'ui/sounds.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n')
  .replace('new C()', 'O').replace(/ac\.state === 'running'/, 'true').replace(/ac\.currentTime/g, 'clock.t');
// name, seconds, the state to set, the event fired half a second later, the lowest and the highest level wanted (dB, rms of the loudest half second)
const CASES = `[
  ['menu music', 7, () => { g.mode = 'menu'; }, null, -45, -18],
  ['cruise and day music', 7, () => { g.mode = 'play'; g.env = 'day'; p.speed = V_CRUISE; }, null, -40, -16],
  ['boost', 4, () => { p.speed = V_BOOST; p.boosting = true; }, null, -38, -14],
  ['guns', 2.5, () => { p.boosting = false; p.speed = V_CRUISE; }, (k) => { if (k < 24 && k % 4 === 0) E.emit('shot', {}); }, -36, -13],
  ['pop', 2.5, null, (k) => { if (!k) E.emit('pop', { target: { r: 11, kind: 'balloon' }, points: 1, combo: 3 }); }, -34, -12],
  ['ring', 2.5, null, (k) => { if (!k) E.emit('ring', { n: 2, of: 4 }); }, -34, -12],
  ['radio', 2.5, null, (k) => { if (!k) s.Sounds.radio('baron'); }, -36, -13],
  ['damage', 2.5, null, (k) => { if (!k) E.emit('damage', { by: 'ground' }); }, -32, -8],
  ['perfect landing', 3, null, (k) => { if (!k) E.emit('touchdown', { grade: 'perfect' }); }, -32, -10],
  ['thunder', 3.5, null, (k) => { if (!k) E.emit('bolt', { near: 1 }); }, -30, -7],
  ['storm music', 7, () => { g.env = 'storm'; }, null, -40, -14],
  ['sound off', 2, () => { set.sound = false; E.emit('setting', { name: 'sound', value: 'off' }); }, null, -200, -60]
]`;

module.exports = async ({ page, desktop, ev, log }) => {
  await desktop(600, 340);
  await page('flight-simulator', 1500);
  const r = await ev(`(async () => {
    const list = {}, E = { on(n, f) { (list[n] = list[n] || []).push(f); }, emit(n, d) { (list[n] || []).forEach((f) => f(d || {})); } };
    const g = { mode: 'menu', env: 'day', step: null }, p = { state: 'fly', speed: 0, boosting: false }, set = { sound: true }, clock = { t: 0 };
    const probe = {}, CASES = ${CASES}, SR = 22050, total = CASES.reduce((n, c) => n + c[1], 0), O = new OfflineAudioContext(1, SR * total, SR);
    const s = new Function('GameEvents', 'Settings', 'G', 'P', 'Mission', 'O', 'clock', ${JSON.stringify(src + '\nreturn { Snd, Sounds };')})(E, { is: () => set.sound }, g, p, { progress: () => null }, O, clock);
    let at = 0;
    s.Snd.unlock();
    for (const [, len, before, during] of CASES) {
      for (let i = 0; i < len * 30; i++) { clock.t = at + i / 30; if (!i && before) before(); s.Sounds.update(1 / 30); if (i >= 15 && during) during(i - 15); }
      at += len;
    }
    const d = (await O.startRendering()).getChannelData(0), out = [];
    at = 0;
    for (const [name, len, , , lo, hi] of CASES) {
      let best = 0, peak = 0;
      // from 0.4 s on: the sound before it has died away
      for (let a = at + 0.4; a + 0.5 <= at + len; a += 0.25) { let q = 0; for (let i = Math.floor(a * SR); i < (a + 0.5) * SR; i++) { q += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); } best = Math.max(best, Math.sqrt(q / SR * 2)); }
      const db = 20 * Math.log10(best + 1e-9);
      out.push([(db < lo || db > hi || peak > 1) ? 'BAD' : 'ok ', name, db.toFixed(1) + ' dB', 'peak ' + peak.toFixed(2)].join('  '));
      at += len;
    }
    return out;
  })()`);
  if (!Array.isArray(r)) { log('BAD ' + r); return; }
  r.forEach((x) => log(x));
  log(r.some((x) => x.startsWith('BAD')) ? 'sound: bad' : 'sound: ok');
};
