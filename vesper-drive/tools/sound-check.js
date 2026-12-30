'use strict';

// Vesper Drive — the sound measured, never played: every short sound, the four engines, tyres on every road, wind, rain, 40 s of each
// piece of music and a mixed drive are rendered by core/engine.js, core/music.js and core/audio.js on an OfflineAudioContext in headless
// Chrome through the game's own desk, and compared with LIMITS. A steps file for tools/cdp.js:
//
//   bash vesper-drive/tools/cpu4.sh node --experimental-websocket tools/cdp.js vesper-drive/tools/sound-check.js <out-dir> --port 9354 --wait 1800
//   WAV=1   also writes every sound as a .wav into <out-dir>, for a person who can listen
//
// peak: 1 = full scale; loud: LUFS (ITU BS.1770 weighting), short sounds their loudest 0.2 s; high: the share of the power above 4 kHz in
// dB; hole: the longest silence in a piece, s. The last line is "sound: N sounds, 0 out of the limits".

const fs = require('fs'), path = require('path');
const LIMITS = {
  peak: 0.92, engine: [-42, -19], idleUnder: 5, spread: 6, engineHigh: -20, short: [-34, -8], music: [-34, -20], musicHigh: -14, hole: 2.5, drive: [-26, -12],
  must: ['count', 'go', 'gate', 'lap', 'win', 'up', 'down', 'hit', 'horn'], over: -6              // dB: these may be at most so much under the loudest engine
};

function inPage() {
  const SR = 44100, rng = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const biquad = (x, b, a) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const highpass = (x, f, q = Math.SQRT1_2) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / 2 / q, n = 1 + al; return biquad(x, [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n], [-2 * c / n, (1 - al) / n]); };
  // the ear's weighting: +4 dB above about 1.7 kHz, then a high-pass at 38 Hz
  const weight = (x) => { const A = Math.pow(10, 4 / 40), w = 2 * Math.PI * 1682 / SR, c = Math.cos(w), al = Math.sin(w) / 2 / 0.71, s = 2 * Math.sqrt(A) * al, a0 = (A + 1) - (A - 1) * c + s; return highpass(biquad(x, [A * ((A + 1) + (A - 1) * c + s) / a0, -2 * A * ((A - 1) + (A + 1) * c) / a0, A * ((A + 1) + (A - 1) * c - s) / a0], [2 * ((A - 1) - (A + 1) * c) / a0, ((A + 1) - (A - 1) * c - s) / a0]), 38, 0.5); };
  const power = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s / Math.max(1, b - a); }, db = (p) => 10 * Math.log10(Math.max(1e-12, p));
  function wav(x) { const b = new Uint8Array(44 + x.length * 2), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true); for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
  function measure(x, from, to, held) {
    const a = Math.round(from * SR), b = Math.round(to * SR), k = weight(x), hp = highpass(highpass(x, 4000), 4000); let peak = 0, loud = 0, hole = 0, quiet = 0;
    for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
    if (held) loud = power(k, a, b); else for (let i = 0; i + 8820 <= x.length; i += 2205) loud = Math.max(loud, power(k, i, i + 8820));
    for (let i = a; i + 4410 <= b; i += 4410) { if (power(x, i, i + 4410) < 1e-6) quiet += 0.1; else { hole = Math.max(hole, quiet); quiet = 0; } }
    return { peak, loud: db(loud) - 0.691, high: db(power(hp, a, b)) - db(power(x, a, b)), hole: Math.max(hole, quiet), bad: x.some((v) => !isFinite(v)) };
  }
  async function take(sec, from, held, fn, w) { const c = new OfflineAudioContext(1, Math.round(sec * SR), SR), desk = soundDesk(c); fn(c, desk); const x = (await c.startRendering()).getChannelData(0); return [measure(x, from, sec, held), w ? wav(x) : null]; }
  const st = (o) => Object.assign({ voice: 'four', rpm: 0, load: 0, gear: 1, boost: 0, nitro: false, speed: 0, slip: 0, surface: 'asphalt', wet: 0, air: false }, o);
  return {
    held: (o, w) => take(3, 1, true, (c, d) => heldSounds(c, d.held, rng(5)).car(st(o), 0), w),
    rain: (w) => take(4, 2, true, (c, d) => heldSounds(c, d.held, rng(5)).rain(1, 0), w),
    short: (n, k, w) => take(2.4, 0, false, (c, d) => shortSounds(c, d.fx, rng(9)).play(n, { k, at: 0.02 }), w),
    music: (n, sec, w) => take(sec, 1, true, (c, d) => { const m = musicPlayer(c, d.music, rng(3)); m.play(n, 0); m.fill(sec); }, w),
    // 20 s through the gears with slides, hits, nitro and the race music: the fullest mix there is
    drive: (voice, w) => take(20, 0, true, (c, d) => {
      const h = heldSounds(c, d.held, rng(5)), s = shortSounds(c, d.fx, rng(9)), m = musicPlayer(c, d.music, rng(3)); m.play('race', 0); m.fill(20);
      for (let t = 0; t < 19.5; t += 1 / 20) { const g = t % 3.2, slide = t > 9 && t < 12; h.car(st({ voice, rpm: 0.4 + 0.18 * g, load: slide ? 0.7 : 1, speed: 10 + t * 3, boost: Math.min(1, g / 1.5), slip: slide ? 0.8 : 0.05, nitro: t > 14 && t < 17 }), t); }
      [3.2, 6.4, 9.6, 12.8, 16].forEach((t) => s.play('blowoff', { k: 0.9, at: t })); [[7, 'hit', 1], [12.2, 'land', 1], [13, 'hit', 0.6], [14, 'nitro', 1], [17.5, 'lap', 1], [18, 'hit', 1], [18.1, 'horn', 1]].forEach(([at, n, k]) => s.play(n, { k, at }));
    }, w),
    names: () => shortSounds(new OfflineAudioContext(1, 100, SR), null).names
  };
}

module.exports = async ({ page, desktop, ev, log, sleep }) => {
  await desktop(800, 450); await page('file:///' + path.join(__dirname, 'stub.html').replace(/\\/g, '/'), 300);
  for (let i = 0; i < 80 && await ev(`typeof UI === 'object' && UI.name`) !== 'title'; i++) await sleep(100);
  await ev(`Save.data.sound = 'off'; window.T = (${inPage})(); 1`);
  const out = path.resolve(process.argv[3] || '.'), w = !!process.env.WAV, L = LIMITS, bad = [], got = {}; let n = 0;
  const f = (v, k = 7) => v.toFixed(1).padStart(k);
  const take = async (name, js) => {
    const r = await ev(js); n++;
    if (!Array.isArray(r)) { bad.push(name + ': ' + r); return null; }
    const q = got[name] = r[0]; if (r[1]) fs.writeFileSync(path.join(out, name.replace(/\W+/g, '-') + '.wav'), Buffer.from(r[1], 'base64'));
    log(name.padEnd(24) + 'peak ' + q.peak.toFixed(2) + '  loud' + f(q.loud) + '  high' + f(q.high) + (name.startsWith('music') ? '  hole ' + q.hole.toFixed(1) : ''));
    if (q.bad) bad.push(name + ': not a number'); if (q.peak > L.peak) bad.push(name + ': peak ' + q.peak.toFixed(2)); return q;
  };
  const within = (name, q, r) => { if (q && (q.loud < r[0] || q.loud > r[1])) bad.push(name + ': ' + q.loud.toFixed(1) + ' LUFS, wanted ' + r); };
  const full = [];
  for (const v of ['four', 'six', 'eight', 'electric']) {
    const idle = await take('engine ' + v + ' idle', `T.held({ voice: '${v}', rpm: 0.08 }, ${w})`);
    const half = await take('engine ' + v + ' half', `T.held({ voice: '${v}', rpm: 0.5, load: 0.6 }, ${w})`), top = await take('engine ' + v + ' full', `T.held({ voice: '${v}', rpm: 0.97, load: 1 }, ${w})`);
    if (v !== 'electric') within('engine ' + v + ' idle', idle, L.engine);
    for (const [k, q] of [['half', half], ['full', top]]) { within('engine ' + v + ' ' + k, q, L.engine); if (q && q.high > L.engineHigh) bad.push('engine ' + v + ' ' + k + ': sharp, ' + q.high.toFixed(1)); }
    if (idle && top) { full.push(top.loud); if (top.loud - idle.loud < L.idleUnder) bad.push('engine ' + v + ': idle as loud as full'); }
  }
  if (Math.max(...full) - Math.min(...full) > L.spread) bad.push('the engines are ' + (Math.max(...full) - Math.min(...full)).toFixed(1) + ' dB apart');
  for (const s of ['asphalt', 'cobble', 'gravel', 'sand', 'metal']) await take('slide on ' + s, `T.held({ rpm: 0.5, load: 0.5, speed: 25, slip: 0.8, surface: '${s}' }, ${w})`);
  await take('turbo', `T.held({ rpm: 0.8, load: 1, boost: 1, speed: 30 }, ${w})`); await take('wind at 250', `T.held({ rpm: 0.7, load: 0.6, speed: 70 }, ${w})`); await take('nitro held', `T.held({ rpm: 0.8, load: 1, speed: 50, nitro: true }, ${w})`); await take('rain', `T.rain(${w})`);
  for (const s of await ev(`T.names()`)) { const q = await take('short ' + s, `T.short('${s}', 1, ${w})`); within('short ' + s, q, L.short); if (q && L.must.includes(s) && q.loud < Math.max(...full) + L.over) bad.push('short ' + s + ': lost under the engine'); }
  for (const m of ['day', 'night', 'race', 'garage']) { const q = await take('music ' + m, `T.music('${m}', 40, ${w})`); within('music ' + m, q, L.music); if (q && q.high > L.musicHigh) bad.push('music ' + m + ': sharp, ' + q.high.toFixed(1)); if (q && q.hole > L.hole) bad.push('music ' + m + ': silent for ' + q.hole.toFixed(1) + ' s'); }
  for (const v of ['four', 'eight']) within('drive ' + v, await take('drive ' + v, `T.drive('${v}', ${w})`), L.drive);
  for (const b of bad) log('OUT  ' + b);
  log('sound: ' + n + ' sounds, ' + bad.length + ' out of the limits');
  if (bad.length) throw new Error(bad.length + ' out of the limits');
};
