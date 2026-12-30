'use strict';

// Vesper Drive — plays the scores of data/music.js on any audio context: drums, bass, chords and a lead, all synthesised, with small
// changes from round to round (a note left out, a fill at the end of a part, an answer an octave up). musicPlayer(ctx, out, rnd) →
// { play(name | null), fill(until) }: fill() writes the notes up to that moment; core/audio.js calls it a few times a second a
// little ahead, tools/sound-check.js once for a whole offline rendering.

function musicPlayer(ctx, out, rnd = Math.random) {
  const SR = ctx.sampleRate, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const bus = ctx.createGain(); bus.connect(out);
  // everything but the drums makes room for the kick
  const room = ctx.createGain(); room.connect(bus);
  // an echo a dotted eighth long, softer each time
  const send = ctx.createGain(), echo = ctx.createDelay(1.2), back = ctx.createGain(), dull = ctx.createBiquadFilter();
  send.gain.value = 0.32; back.gain.value = 0.36; dull.type = 'lowpass'; dull.frequency.value = 2100;
  send.connect(echo).connect(dull).connect(back).connect(echo); dull.connect(room);

  // ---------- the drums, drawn once into buffers ----------
  function drawn(sec, fn) { const n = Math.round(sec * SR), b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = fn(i / SR, i / n) * Math.min(1, (n - i) / 200); return b; }
  function hiss(cut) { let l = 0; return () => { const x = rnd() * 2 - 1; l += (x - l) * cut; return x - l; }; }
  const kit = (() => {
    const h1 = hiss(0.55), h2 = hiss(0.55), sn = hiss(0.18), cl = hiss(0.25), kn = hiss(0.1);
    return {
      k: [drawn(0.32, (t) => Math.sin(2 * Math.PI * (48 * t + 7.5 * (1 - Math.exp(-t * 38)) / 2.4)) * Math.exp(-t * 11) + kn() * 0.25 * Math.exp(-t * 260)), 0.62],
      s: [drawn(0.2, (t) => sn() * 0.55 * Math.exp(-t * 22) + Math.sin(2 * Math.PI * 186 * t) * 0.5 * Math.exp(-t * 26)), 0.34],
      c: [drawn(0.22, (t) => cl() * 0.6 * (Math.exp(-t * 24) * (t > 0.022 ? 1 : 0.6 * (1 - (t % 0.011) / 0.011)))), 0.34],
      h: [drawn(0.05, (t) => h1() * Math.exp(-t * 90)), 0.13],
      o: [drawn(0.2, (t) => h2() * Math.exp(-t * 20)), 0.10],
      r: [drawn(0.05, (t) => (Math.sin(2 * Math.PI * 830 * t) * 0.7 + Math.sin(2 * Math.PI * 1240 * t) * 0.4) * Math.exp(-t * 90)), 0.20]
    };
  })();
  function drum(v, at, k) {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = kit[v][0]; g.gain.value = kit[v][1] * k;
    s.connect(g).connect(bus); s.start(at);
    s.onended = () => g.disconnect();
    if (v === 'k') { room.gain.setTargetAtTime(0.72, at, 0.008); room.gain.setTargetAtTime(1, at + 0.07, 0.07); }
  }

  // ---------- the instruments: at, length in s, the MIDI note, strength ----------
  function voice(at, len, vol, shape, oscs, filt, wet) {
    const g = ctx.createGain(), [a, d, sus, r] = shape, end = at + Math.max(len, a) + r;
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + a);
    g.gain.setTargetAtTime(vol * sus, at + a, d); g.gain.setTargetAtTime(0, at + Math.max(len, a), r / 4);
    let to = g;
    if (filt) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = filt[3] || 0.7; f.frequency.setValueAtTime(filt[0], at); f.frequency.setTargetAtTime(filt[1], at, filt[2]); f.connect(g); to = f; }
    let live = oscs.length;
    for (const [type, f, k, det] of oscs) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
      if (k === 1) o.connect(to); else { const og = ctx.createGain(); og.gain.value = k; o.connect(og).connect(to); }
      o.start(at); o.stop(end); o.onended = () => { if (!--live) g.disconnect(); };
    }
    g.connect(room);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(send); }
  }
  const PLAY = {
    bass: (at, len, m, k) => { const f = hz(m); voice(at, len, 0.24 * k, [0.006, 0.12, 0.55, 0.06], [['sawtooth', f, 0.5], ['sine', f, 0.8]], [900, 260, 0.09, 1.2]); },
    pad: (at, len, m, k) => { const f = hz(m); voice(at, len, 0.034 * k, [0.35, 0.6, 0.8, 0.7], [['sawtooth', f, 1, -7], ['sawtooth', f, 1, 6]], [500, 1100, 0.9], 0.3); },
    arp: (at, len, m, k) => voice(at, 0.05, 0.042 * k, [0.004, 0.07, 0.15, 0.12], [['triangle', hz(m), 1]], [2600, 900, 0.08], 0.7),
    keys: (at, len, m, k) => { const f = hz(m); voice(at, len, 0.055 * k, [0.006, 0.4, 0.35, 0.3], [['sine', f, 1], ['sine', f * 2, 0.22], ['triangle', f, 0.25]], [1500, 800, 0.3], 0.2); },
    pluck: (at, len, m, k) => { const f = hz(m); voice(at, Math.min(len, 0.25), 0.12 * k, [0.004, 0.14, 0.22, 0.2], [['triangle', f, 1], ['square', f, 0.13]], [3200, 1100, 0.1], 0.55); },
    glass: (at, len, m, k) => { const f = hz(m); voice(at, len, 0.075 * k, [0.03, 0.5, 0.6, 0.5], [['sine', f, 1], ['sine', f * 3, 0.10], ['triangle', f, 0.4, 5]], [2400, 1500, 0.4], 0.8); },
    saw: (at, len, m, k) => { const f = hz(m); voice(at, len, 0.062 * k, [0.006, 0.2, 0.6, 0.12], [['sawtooth', f, 1, -6], ['sawtooth', f, 0.8, 7], ['square', f / 2, 0.35]], [2600, 1500, 0.15, 1.1], 0.5); }
  };

  // ---------- the piece ----------
  let song = null, name = null, bar = 0, order = [], nextAt = 0, round = 0;
  const list = (s) => s.split(' ');
  const note = (step) => { const s = song.scale, n = s.length, o = Math.floor(step / n); return song.root + 12 * o + s[step - o * n]; };
  // the notes of a line of sixteenths: [place, length, step]
  function line(text) {
    const l = list(text), res = [];
    l.forEach((c, i) => { if (c === '.' || c === '-') return; let n = 1; while (l[i + n] === '-') n++; res.push([i, n, +c]); });
    return res;
  }
  function layOut() {
    order = [];
    for (const p of list(song.form)) { const part = song.parts[p], bars = list(part.bars); bars.forEach((c, i) => order.push({ part, i, last: i === bars.length - 1, chord: song.chords[c] })); }
  }
  function writeBar(at) {
    const b = order[bar % order.length], p = b.part, six = 60 / song.bpm / 4, when = (i) => at + i * six + (i % 2 ? song.swing * six : 0), later = round > 0;
    if (p.drums) song.drumsets[p.drums].forEach((l) => list(l).forEach((c, i) => {
      if (c === '.' || (b.last && i >= 12 && c !== 'k')) return;
      if (c === 'h' && rnd() < 0.08) return;
      drum(c, when(i), (i % 4 === 0 ? 1 : 0.75) * (0.88 + rnd() * 0.2));
    }));
    // the end of a part: one of three short fills
    if (p.drums && b.last) [['s', 12], ['r', 13], ['s', 14], ['s', 15]].slice(Math.floor(rnd() * 3)).forEach(([v, i], n) => drum(v, when(i), 0.45 + n * 0.15));
    for (const [i, n, s] of line(song.basses[p.bass])) { const low = note(b.chord[0] + s); PLAY.bass(when(i), n * six * 0.85, low >= song.root + 14 ? low - 24 : low - 12, i === 0 ? 1 : 0.85); }
    if (p.pad) b.chord.forEach((s) => PLAY.pad(at, 15 * six, note(s), 1));
    if (p.keys) for (const i of rnd() < 0.5 ? [0, 7] : [0, 10]) b.chord.forEach((s, j) => PLAY.keys(when(i) + j * 0.012, six * 5, note(s), i ? 0.7 : 1));
    if (p.arp) for (let i = 0; i < 16; i += 2) if (rnd() < 0.86) PLAY.arp(when(i), six, note(b.chord[[0, 2, 1, 3, 2, 1, 3, 2][(i / 2 + bar) % 8]]) + 12, i % 8 ? 0.8 : 1);
    const m = p.lead[b.i];
    if (m) {
      const up = later && b.i >= 2 && rnd() < 0.3 ? 7 : 0;
      for (const [i, n, s] of line(song.motifs[m])) {
        if (later && i % 4 && rnd() < 0.12) continue;
        PLAY[song.lead](when(i), n * six * 0.92, note(s + up) + song.leadUp, i === 0 ? 1 : 0.86);
      }
    }
  }
  function play(id, at) {
    if (id === name) return;
    name = MUSIC[id] ? id : null; song = MUSIC[name] || null;
    bar = 0; round = 0; nextAt = 0;
    const t = at === undefined ? ctx.currentTime : at;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(0, t, 0.12);
    if (!song) return;
    layOut();
    echo.delayTime.setValueAtTime(60 / song.bpm * 0.75, t);
    nextAt = t + (at === undefined ? 0.55 : 0.05);
    bus.gain.setTargetAtTime(1, nextAt - 0.04, 0.01);
  }
  function fill(until) {
    if (!song) return;
    // after a sleep the piece goes on from now instead of playing what was missed at once
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < until) { writeBar(nextAt); nextAt += 240 / song.bpm; if (++bar % order.length === 0) round++; }
  }
  return { play, fill, get name() { return name; } };
}
