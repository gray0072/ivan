'use strict';

// Starglass — the instruments: what every sound and every note is built from (our own recipes, no sound files). Each takes
// `a` = { c: an AudioContext or an OfflineAudioContext, out: where to go } and a start time in seconds, plays once and cleans
// up after itself. Every envelope begins at 0 and ends at 0, so nothing clicks. Used by core/effects.js, core/audio.js.
//   env · tone · noise                         the raw parts
//   glass · bell · comb · bow · pad · pluck · wood · tick · drum · wind   (a, t, { f, d, v, p })   the voices of the music:
//                                              f = Hz, d = seconds, v = volume 0…1, p = place −1 (left) … 1 (right)

const Instruments = (() => {
  const FLOOR = 0.0001;               // −80 dB: from here an envelope goes to a true 0

  // a gain that rises in `att` to `peak`, stays for `hold` and dies away by `dur`
  function env(a, t, att, peak, dur, hold = 0) {
    const g = a.c.createGain(), top = t + att, end = Math.max(t + dur, top + hold + 0.02);
    g.gain.value = 0;      // a new gain stands at 1: without this a note that starts between two samples may let one through at full height, a click
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, top);
    if (hold) g.gain.setValueAtTime(peak, top + hold);
    g.gain.exponentialRampToValueAtTime(FLOOR, end);
    g.gain.linearRampToValueAtTime(0, end + 0.01);
    return g;
  }
  // a rise and a fall, both slow (pads, wind)
  function swell(a, t, peak, dur, rise, fall) {
    const g = a.c.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + rise);
    g.gain.setValueAtTime(peak, t + Math.max(rise, dur - fall));
    g.gain.linearRampToValueAtTime(0, t + Math.max(rise, dur - fall) + fall);
    return g;
  }
  function keep(a, node) { if (a.live) a.live.add(node); node.onended = () => { if (a.live) a.live.delete(node); node.disconnect(); }; return node; }
  function osc(a, t, f, f1, dur, type) {
    const o = a.c.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f1 && f1 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
    return keep(a, o);
  }
  function place(a, p) {
    if (!p || !a.c.createStereoPanner) return a.out;
    const n = a.c.createStereoPanner();
    n.pan.value = p;
    n.connect(a.out);
    return n;
  }

  // a tone gliding from f to f1
  function tone(a, t, f, f1, dur, vol, type, att = 0.005) { osc(a, t, f, f1, dur, type).connect(env(a, t, att, vol, dur)).connect(a.out); }

  const bufs = new WeakMap();
  function noiseBuf(c) {
    let b = bufs.get(c);
    if (b) return b;
    const n = Math.floor(c.sampleRate * 2);
    b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    let s = 0x1d872b41;
    for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = ((s >>> 0) / 4294967296) * 2 - 1; }
    // the end flows into the beginning: a loop without a tick
    const m = Math.floor(c.sampleRate * 0.05);
    for (let i = 0; i < m; i++) { const k = i / m; d[n - m + i] = d[n - m + i] * Math.cos(k * Math.PI / 2) + d[i] * Math.sin(k * Math.PI / 2); }
    for (let i = 0; i < n - m; i++) d[i] = d[i + m];
    bufs.set(c, b);
    return b;
  }
  function hiss(a, t, dur, type, f, f1, q) {
    const s = a.c.createBufferSource(), fl = a.c.createBiquadFilter(), b = noiseBuf(a.c);
    s.buffer = b; s.loop = true; s.loopEnd = b.duration - 0.05;
    fl.type = type; fl.Q.value = q || 0.7;
    fl.frequency.setValueAtTime(f, t);
    if (f1 && f1 !== f) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    s.connect(fl);
    s.start(t, (t * 0.618) % 1.7);
    s.stop(t + dur + 0.05);
    keep(a, s);
    return fl;
  }
  // filtered noise, the filter gliding from f to f1
  function noise(a, t, dur, vol, type, f, f1, q, att = 0.004) { hiss(a, t, dur, type, f, f1, q).connect(env(a, t, att, vol, dur)).connect(a.out); }

  // partials: [ratio, share of the volume, share of the length]
  function ring(a, t, o, parts, att) {
    const out = place(a, o.p), b = { ...a, out };
    for (const [r, v, d] of parts) { const f = o.f * r; if (f < 9000) osc(b, t, f, f, o.d * d, 'sine').connect(env(b, t, att, o.v * v, o.d * d)).connect(out); }
  }
  // a struck tube of glass: a clear tone and two high ones that do not belong to its scale
  function glass(a, t, o) { ring(a, t, o, [[1, 0.8, 1], [2.76, 0.16, 0.3], [5.4, 0.05, 0.12]], 0.004); }
  // a small bronze bell with a hum an octave below
  function bell(a, t, o) { ring(a, t, o, [[0.5, 0.22, 1], [1, 0.6, 0.85], [2.4, 0.16, 0.4], [3.01, 0.1, 0.25]], 0.005); }
  // a tooth of a clockwork comb
  function comb(a, t, o) { ring(a, t, o, [[1, 0.8, 1], [2, 0.12, 0.4], [6.27, 0.05, 0.08]], 0.003); }
  // a wet finger on the rim of a glass: comes slowly, beats a little
  function bow(a, t, o) {
    const out = place(a, o.p), g = swell(a, t, o.v * 0.5, o.d, Math.min(1.1, o.d * 0.35), Math.min(1.6, o.d * 0.5));
    osc(a, t, o.f, o.f, o.d + 0.1).connect(g); osc(a, t, o.f + 0.7, o.f + 0.7, o.d + 0.1).connect(g);
    g.connect(out);
  }
  // soft light behind the notes
  function pad(a, t, o) {
    const fl = a.c.createBiquadFilter(), g = swell(a, t, o.v * 0.5, o.d, Math.min(2.6, o.d * 0.3), Math.min(3.4, o.d * 0.4));
    fl.type = 'lowpass'; fl.Q.value = 0.4; fl.frequency.value = Math.min(1500, o.f * 3.2);
    osc(a, t, o.f * 0.9985, 0, o.d + 0.1, 'triangle').connect(fl); osc(a, t, o.f * 1.0015, 0, o.d + 0.1, 'triangle').connect(fl);
    fl.connect(g).connect(place(a, o.p));
  }
  // a low string of the clock's case
  function pluck(a, t, o) {
    const fl = a.c.createBiquadFilter(), out = place(a, o.p);
    fl.type = 'lowpass'; fl.Q.value = 0.8;
    fl.frequency.setValueAtTime(Math.min(3200, o.f * 9), t); fl.frequency.exponentialRampToValueAtTime(o.f * 2, t + o.d * 0.5);
    osc(a, t, o.f, 0, o.d, 'triangle').connect(fl); osc(a, t, o.f * 2.003, 0, o.d, 'sine').connect(env(a, t, 0.004, o.v * 0.22, o.d * 0.5)).connect(out);
    fl.connect(env(a, t, 0.006, o.v * 0.8, o.d)).connect(out);
  }
  function wood(a, t, o) { const b = { ...a, out: place(a, o.p) }; tone(b, t, o.f, o.f * 0.82, o.d || 0.09, o.v * 0.7, 'sine', 0.002); tone(b, t, o.f * 2.62, o.f * 2.4, 0.035, o.v * 0.3, 'sine', 0.002); }
  function tick(a, t, o) { const b = { ...a, out: place(a, o.p) }; noise(b, t, 0.022, o.v * 0.8, 'bandpass', o.f, o.f, 4, 0.0015); tone(b, t, o.f, o.f * 0.9, 0.03, o.v * 0.25, 'sine', 0.0015); }
  // a felt drum; the tone an octave up is what a phone can play
  function drum(a, t, o) { tone(a, t, o.f * 1.7, o.f, o.d || 0.32, o.v * 0.75, 'sine', 0.004); tone(a, t, o.f * 5.2, o.f * 4.4, 0.16, o.v * 0.34, 'sine', 0.003); noise(a, t, 0.06, o.v * 0.4, 'bandpass', 900, 500, 0.8); }
  // wind over the plateau: noise whose colour drifts
  function wind(a, t, o) {
    const fl = hiss(a, t, o.d, 'bandpass', o.f, o.f, 1.6);
    fl.frequency.cancelScheduledValues(t); fl.frequency.setValueAtTime(o.f, t);
    fl.frequency.linearRampToValueAtTime(o.f * 1.7, t + o.d * 0.4); fl.frequency.linearRampToValueAtTime(o.f * 0.9, t + o.d);
    fl.connect(swell(a, t, o.v, o.d, o.d * 0.4, o.d * 0.45)).connect(a.out);
  }

  return { env, tone, noise, glass, bell, comb, bow, pad, pluck, wood, tick, drum, wind };
})();
