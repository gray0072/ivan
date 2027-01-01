'use strict';

// Hill Courier — the sound measured, because an agent hears nothing: every short sound, every engine at idle, half and full load, the
// wind, 20 s of the music of every region and 25 s of a real drive (the bot, the sim's events through ui/sounds.js) are rendered by the
// game's own core/audio.js on an OfflineAudioContext in headless Chrome and compared with LIMITS. A steps file for tools/cdp.js:
//
//   bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js hill-courier/tools/sound-check.js <out-dir> --port 9421
//   ONLY=short,engine,music,drive   only some;   WAV=1   writes every sound as a .wav into <out-dir>, for a person who can listen
//
// Columns: peak (1 = full scale); loud: the loudest 0.2 s, held sounds the middle, in LUFS (the ear's weighting, ITU BS.1770); phone: the
// same behind a small loudspeaker (nothing below 350 Hz); high: the share of the power above 3 kHz in dB; start, end: how far the
// curve jumps out of the silence and back into it (a click). The last line is "sound: N sounds, 0 out of the limits".
// Run it after every change of core/audio.js or ui/sounds.js.

const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const LIMITS = {
  peak: 0.89,                 // nothing clips, alone or in a drive
  click: 0.02,                // a jump at the start or the end that one would hear as a click
  fxOver: 3,                  // dB: a sound that tells something is at least this much louder than any engine at full load …
  fxMost: -9,                 // LUFS: … and none is louder than this
  engine: [-46, -28],         // LUFS of an engine, from idle to full load
  enginePhone: -44,           // LUFS: at full load a small loudspeaker still lets it hear
  spread: 5,                  // dB between the loudest and the quietest engine at full load
  heldHigh: -26,              // dB: hardly anything above 3 kHz in a sound that lasts (engine, music)
  windHigh: -12,
  music: [-42, -29],          // LUFS: quiet, but there
  musicUnder: 6,              // dB under the engine at full load
  silence: 4.5,               // s: the longest hole in the music, a rest and not a fault
  drive: [-34, -20]           // LUFS of a whole drive
};
// sounds that only answer a press or go with something seen: they may be quieter than the engine
const QUIET = /^(press|tick|notch|refuse|spring|paper|soft|glass|egg|wood|starNo|star|gift|upgrade|hiss|low)$/;
const STRONG = ['land', 'spring', 'wood', 'metal', 'soft', 'glass', 'egg', 'splash'];             // these have a strength 0..1

// ---------- in the page ----------
function inPage(AUDIO, SOUNDS) {
  const SR = 48000;
  const chance = (seed) => { const m = Object.create(Math); let s = seed; m.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; for (const k of Object.getOwnPropertyNames(Math)) if (k !== 'random') m[k] = Math[k]; return m; };
  // a Sound of its own on an offline context; every(dt, fn) runs fn(t) while it renders
  function studio(seconds) {
    const ctx = new OfflineAudioContext(1, Math.ceil(seconds * SR), SR), clock = [];
    Object.defineProperty(ctx, 'state', { get: () => 'running' });
    const save = { data: { sound: true, music: true }, write() {} }, silent = { addEventListener() {}, hidden: false };
    const press = [], win = { AudioContext: function () { return ctx; }, addEventListener(e, f) { press.push(f); } }, M = chance(7);
    const tick = (fn, ms) => { clock.push([ms / 1000, fn]); return clock.length; };
    const S = new Function('window', 'document', 'Save', 'Math', 'setInterval', 'clearInterval', AUDIO + '\n;return Sound;')(win, silent, save, M, tick, () => {});
    press[0]();                                                                     // the first press of the player makes the context
    return {
      S, ctx,
      async render(step = 0, fn = null) {
        const jobs = clock.slice(); if (fn) jobs.push([step, fn]);
        const at = new Map(); for (const [dt, f] of jobs) for (let t = dt; t < seconds - 0.01; t += dt) { const q = Math.round(t * SR / 128); at.set(q, [...(at.get(q) || []), f]); }        // the context stops once for all that falls on one moment
        for (const [q, l] of at) ctx.suspend(q * 128 / SR).then(() => { l.forEach((f) => f()); ctx.resume(); });
        return (await ctx.startRendering()).getChannelData(0);
      }
    };
  }
  const biquad = (x, b, a) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const kWeight = (x) => biquad(biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]), [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]);
  const high = (x, f) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2, a0 = 1 + al; return biquad(x, [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0], [1, -2 * c / a0, (1 - al) / a0]); };
  const db = (p) => 10 * Math.log10(Math.max(1e-12, p)), power = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s / Math.max(1, b - a); };
  const lufs = (p) => db(p) - 0.691;
  function loudest(k, win = 0.2) { const n = Math.round(win * SR), h = n >> 2; let m = 0; for (let i = 0; i === 0 || i + n <= k.length; i += h) m = Math.max(m, power(k, i, Math.min(k.length, i + n))); return m; }
  function wav(x) { let s = ''; const b = new Uint8Array(44 + x.length * 2), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true); for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
  // held: [from, to] in s, measured as a whole; else the loudest 0.2 s
  function measure(x, held) {
    let peak = 0, a = -1, z = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > peak) peak = v; if (v > 1e-6) { if (a < 0) a = i; z = i; } }
    const cut = held ? x.subarray(Math.round(held[0] * SR), Math.round(held[1] * SR)) : x, k = kWeight(x), kc = held ? k.subarray(Math.round(held[0] * SR), Math.round(held[1] * SR)) : k;
    const small = kWeight(high(high(x, 350), 350)), sc = held ? small.subarray(Math.round(held[0] * SR), Math.round(held[1] * SR)) : small;
    const jump = (i, j) => { let m = 0; for (let q = Math.max(0, i); q < Math.min(x.length, j); q++) m = Math.max(m, Math.abs(x[q])); return m; };
    const level = held ? power(kc) : loudest(k), at = held ? power(sc) : loudest(small);
    // the longest time below a fortieth of the peak
    let hole = 0, from = Math.max(0, a), step = 480; for (let i = Math.max(0, a); i + step <= x.length; i += step) if (jump(i, i + step) > peak / 40) from = i + step; else hole = Math.max(hole, i + step - from);
    return { peak: +peak.toFixed(3), loud: +lufs(level).toFixed(1), phone: +lufs(at).toFixed(1), high: +(db(power(high(high(cut, 3000), 3000))) - db(power(cut))).toFixed(1), start: a < 0 ? 0 : +jump(a, a + 24).toFixed(4), end: +jump(z - 24, z + 1).toFixed(4), len: a < 0 ? 0 : +((z - a) / SR).toFixed(2), hole: +(hole / SR).toFixed(1) };
  }
  const T = {
    async short(name, k, w) { const s = studio(3.2); s.S.play(name, k); const x = await s.render(); return [measure(x), w && wav(x)]; },
    async engine(type, rev, load, w) { const s = studio(4); s.S.engine(type, rev, load); const x = await s.render(3, () => s.S.quiet()); return [measure(x, [1, 3]), w && wav(x)]; },
    async wind(k, w) { const s = studio(4); s.S.wind(k); const x = await s.render(3, () => s.S.quiet()); return [measure(x, [1, 3]), w && wav(x)]; },
    async music(name, w) { const s = studio(20); s.S.tune(name); const x = await s.render(); return [measure(x, [1, 20]), w && wav(x)]; },
    // the bot drives; the engine, the wind and the effects as in the game, with the music
    async drive(id, build, w) {
      const L = 25, s = studio(L), quiet = { now: () => s.ctx.currentTime * 1000 };
      const live = [], ev = { on: (n, f) => { live.push(Events.on(n, f)); } };
      const Snd = new Function('Sound', 'Events', 'performance', SOUNDS + '\n;return Sounds;')(s.S, ev, quiet), d = Progress.get(id);
      const run = Sim.create({ track: Track.compile(d, 7), build: Build.fix(Object.assign(Build.default(), build)), cargo: d.cargo, difficulty: 'easy', upgrades: {}, seed: 5 });
      s.S.tune(d.region); Snd.on = true; let acc = 0;
      const x = await s.render(1 / 60, () => { const input = Bot.drive(run); acc += 1 / 60; while (acc >= Sim.DT) { acc -= Sim.DT; Sim.step(run, input); } Snd.frame(run, input, 1 / 60); });
      live.forEach((off) => off()); Snd.on = false; return [Object.assign(measure(x, [0, L]), { x: Math.round(run.car.body.x), over: run.over }), w && wav(x)];
    }
  };
  return T;
}

// ---------- outside ----------
module.exports = async ({ page, desktop, ev, log, sleep }) => {
  await desktop(900, 500); await page('hill-courier', 1200);
  for (let i = 0; i < 60 && await ev(`typeof Flow === 'object' && UI.name`) !== 'title'; i++) await sleep(250);
  await ev(`Sound.set(false); Flow.demo(false); 1`);
  const ok = await ev(`window.T = (${inPage})(${JSON.stringify(read('core/audio.js'))}, ${JSON.stringify(read('ui/sounds.js'))}); Sound.names`);
  if (!Array.isArray(ok)) throw new Error('no sounds: ' + ok);
  const out = process.argv[3] ? path.resolve(process.argv[3]) : __dirname, w = process.env.WAV ? 1 : 0, only = (process.env.ONLY || 'short,engine,music,drive').split(',');
  let n = 0; const bad = [], rows = {}, L = LIMITS, pad = (v, k) => String(v).padStart(k);
  const take = async (kind, name, js) => {
    const r = await ev(js); n++; if (!Array.isArray(r)) { bad.push(kind + ' ' + name + ': ' + r); return null; }
    const q = r[0]; if (r[1]) fs.writeFileSync(path.join(out, (kind + '-' + name).replace(/[^\w.-]+/g, '-') + '.wav'), Buffer.from(r[1], 'base64'));
    log((kind + ' ' + name).padEnd(26) + 'peak ' + pad(q.peak.toFixed(2), 5) + '  loud ' + pad(q.loud, 6) + '  phone ' + pad(q.phone, 6) + '  high ' + pad(q.high, 6) + '  start ' + pad(q.start.toFixed(3), 6) + '  end ' + pad(q.end.toFixed(3), 6) + '  ' + q.len + ' s' + (kind === 'music' ? ', hole ' + q.hole + ' s' : '') + (q.x ? ', to ' + q.x + ' m ' + (q.over || '') : ''));
    (rows[kind] = rows[kind] || {})[name] = q; const no = (c, t) => { if (c) bad.push(kind + ' ' + name + ': ' + t); };
    no(q.peak > L.peak, 'peak ' + q.peak); no(q.len === 0, 'silent'); no(q.start > L.click, 'starts with a click, ' + q.start); if (kind !== 'music' && kind !== 'drive') no(q.end > L.click, 'ends with a click, ' + q.end);
    return q;
  };
  const between = (v, r) => v >= r[0] && v <= r[1];
  if (only.includes('engine')) {
    for (const t of ['petrol', 'diesel', 'electric', 'turbo']) for (const [name, rev, load] of [['idle', 0, 0], ['half', 0.5, 0.5], ['full', 1, 1]]) { const q = await take('engine', t + ' ' + name, `T.engine('${t}', ${rev}, ${load}, ${w})`); if (!q) continue; if (!between(q.loud, L.engine)) bad.push(`engine ${t} ${name}: ${q.loud} LUFS`); if (q.high > L.heldHigh) bad.push(`engine ${t} ${name}: ${q.high} dB of it above 3 kHz`); if (name === 'full' && q.phone < L.enginePhone) bad.push(`engine ${t}: not heard on a phone, ${q.phone}`); }
    for (const k of [0.5, 1]) { const q = await take('wind', k, `T.wind(${k}, ${w})`); if (q && q.high > L.windHigh) bad.push(`wind ${k}: ${q.high} dB of it above 3 kHz`); }
  }
  const full = Object.entries(rows.engine || {}).filter((e) => / full$/.test(e[0])).map((e) => e[1].loud), top = Math.max(...full);
  if (full.length && top - Math.min(...full) > L.spread) bad.push('the engines are ' + (top - Math.min(...full)).toFixed(1) + ' dB apart');
  if (only.includes('short')) for (const name of ok) for (const k of STRONG.includes(name) ? [0.3, 1] : [1]) {
    const q = await take('short', name + (STRONG.includes(name) ? ' ' + k : ''), `T.short('${name}', ${name === 'star' ? 2 : k}, ${w})`); if (!q) continue;
    if (q.loud > L.fxMost) bad.push(`short ${name} ${k}: too loud, ${q.loud}`); if (full.length && k === 1 && !QUIET.test(name) && q.loud < top + L.fxOver) bad.push(`short ${name}: lost under the engine, ${q.loud} against ${top}`);
  }
  if (only.includes('music')) for (const t of ['garage', 'valley', 'forest', 'canyon', 'snow', 'volcano', 'summit', 'moon']) {
    const q = await take('music', t, `T.music('${t}', ${w})`); if (!q) continue; if (!between(q.loud, L.music)) bad.push(`music ${t}: ${q.loud} LUFS`); if (q.high > L.heldHigh) bad.push(`music ${t}: ${q.high} dB of it above 3 kHz`); if (q.hole > L.silence) bad.push(`music ${t}: ${q.hole} s of silence`); if (full.length && q.loud > Math.min(...full) - L.musicUnder) bad.push(`music ${t}: not under the engine`);
  }
  if (only.includes('drive')) for (const [id, b] of [['valley-1', {}], ['valley-4', { engine: 'diesel' }], ['canyon-11', { engine: 'turbo' }]]) { const q = await take('drive', id, `T.drive('${id}', ${JSON.stringify(b)}, ${w})`); if (q && !between(q.loud, L.drive)) bad.push(`drive ${id}: ${q.loud} LUFS`); }
  for (const b of bad) log('OUT  ' + b);
  log('sound: ' + n + ' sounds, ' + bad.length + ' out of the limits');
  if (bad.length) throw new Error(bad.length + ' out of the limits');
};
