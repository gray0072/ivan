'use strict';

// Starglass — a steps file for tools/cdp.js, started by tools/checks/sound.js: renders every effect and a minute of every piece of music
// into memory (OfflineAudioContext: no speakers are involved, and Chrome is muted besides), measures them and logs one line
// "SOUND {json}". By hand, with the table:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/sound-page.js <out-dir> --port <yours>
module.exports = async ({ desktop, page, ev, key, sleep, log }) => {
  await desktop(1280, 720);
  await page('starglass', 700);
  for (let i = 0; i < 60 && (await ev(`typeof AudioEngine + typeof EFFECTS + typeof MOODS`)) !== 'objectobjectobject'; i++) await sleep(500);      // a busy computer loads slowly
  await ev(`(() => {
    // loudness after ITU-R BS.1770 (K-weighting at 44.1 kHz): the loudest 0.4 s, or the whole; both channels
    const biquad = (d, [b0, b1, b2, a1, a2]) => { const o = new Float32Array(d.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; };
    const pass = (type, f, q, r) => { const w = 2 * Math.PI * f / r, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, h = type === 'high'; return [(h ? 1 + c : 1 - c) / 2 / a0, (h ? -(1 + c) : 1 - c) / a0, (h ? 1 + c : 1 - c) / 2 / a0, -2 * c / a0, (1 - al) / a0]; };
    const K1 = [1.5308412300498355, -2.6509799951536985, 1.1690790799210682, -1.6636551132560204, 0.7125954280732254], K2 = [1, -2, 1, -1.9891696736297957, 0.9891990357870394];
    const chans = (b) => [b.getChannelData(0), b.getChannelData(1)];
    window.M = {
      peak: (b) => Math.max(...chans(b).map((d) => { let m = 0; for (const v of d) { const a = Math.abs(v); if (a > m) m = a; } return m; })),
      loud(b, win, hp, upTo) {
        const r = b.sampleRate, N = upTo ? Math.min(b.length, Math.ceil(upTo * r)) : b.length, n = win ? Math.floor(win * r) : N, ds = chans(b).map((c) => { const d = c.subarray(0, N); let x = biquad(biquad(d, K1), K2); if (hp) x = biquad(biquad(x, pass('high', hp, 0.71, r)), pass('high', hp, 0.71, r)); return x; });
        let sum = 0, best = 0;
        for (let i = 0; i < N; i++) { for (const d of ds) { sum += d[i] * d[i]; if (i >= n) sum -= d[i - n] * d[i - n]; } if (sum > best) best = sum; }
        return +(-0.691 + 10 * Math.log10(Math.max(best, 1e-12) / n)).toFixed(1);
      },
      top(b, from, to) { let m = 0; const r = b.sampleRate; for (const d of chans(b)) for (let i = Math.max(0, Math.floor(from * r)); i < Math.min(d.length, to * r); i++) m = Math.max(m, Math.abs(d[i])); return m; },
      // a click is a jump: it fills the band above 15 kHz, where no instrument plays
      click(b) { let m = 0, at = 0; const r = b.sampleRate; for (const d of chans(b)) { let x = d; for (let i = 0; i < 3; i++) x = biquad(x, pass('high', 15000, 0.71, r)); for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > m) { m = Math.abs(x[i]); at = i / r; } } return { m, at: +at.toFixed(2) }; }
    };
  })()`);
  const out = { effects: {}, music: {} };
  out.effects = await ev(`(async () => {
    const res = {};
    for (const id in EFFECTS) {
      let len = 0;
      const b = await AudioEngine.offline(5, (k) => { len = k.play(id, 0.1, {}); }, { raw: true });
      const dry = EFFECTS[id].wet ? 0.03 : 0.002;
      res[id] = { size: EFFECTS[id].size, len: +len.toFixed(2), peak: +M.peak(b).toFixed(3), loud: M.loud(b, 0.4, 0, len + 0.6), phone: M.loud(b, 0.4, 350, len + 0.6), before: M.top(b, 0, 0.1), first: +M.top(b, 0.1, 0.1002).toFixed(4), early: +M.top(b, 0.1, 0.25).toFixed(4), end: +M.top(b, 0.1 + len + 0.12, 0.1 + len + 0.2).toFixed(4), tail: +M.top(b, 4.9, 5).toFixed(5), dry };
    }
    return res;
  })()`);
  out.music = await ev(`(async () => {
    const res = {};
    // the detector itself: a tone cut off in the middle of a wave must be seen
    { const c = new OfflineAudioContext(2, 44100, 44100), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 331; g.gain.value = 0.05; o.connect(g).connect(c.destination); o.start(0); g.gain.setValueAtTime(0, 0.5011); res.probe = M.click(await c.startRendering()).m; }
    for (const mood in MOODS) {
      let s = null; const t0 = performance.now();
      const b = await AudioEngine.offline(60, (k) => { s = k.score(mood, { seed: 11, figure: 5 }); }, { raw: true });
      const ms = Math.round(performance.now() - t0);
      // a note is heard: there is sound just after each of them
      const mute = s.notes.filter((n) => n.i !== 'wind' && n.i !== 'pad' && n.t < 59 && M.top(b, n.t, n.t + (n.i === 'bow' ? 0.9 : 0.15)) < 0.004).length;
      let still = 0, longest = 0; for (let t = 0; t < Math.min(60, s.end); t += 0.25) { still = M.top(b, t, t + 0.25) < 0.0015 ? still + 0.25 : 0; longest = Math.max(longest, still); }
      const c = M.click(b);
      // cut off in the middle, as when the screen changes
      const f = await AudioEngine.offline(12, (k) => { k.score(mood, { seed: 11, figure: 5 }); k.stop(8); }, { raw: true }), fc = M.click(f);
      res[mood] = { ms, notes: s.notes.length, end: +s.end.toFixed(1), peak: +M.peak(b).toFixed(3), loud: M.loud(b), top: M.loud(b, 0.4), phone: M.loud(b, 0, 350), mute, longest, click: +c.m.toFixed(5), at: c.at, first: M.top(b, 0, 0.14), fadeClick: +fc.m.toFixed(5), fadeAt: fc.at, faded: +M.top(f, 11.9, 12).toFixed(5) };
    }
    return res;
  })()`);
  out.off = await ev(`(async () => M.peak(await AudioEngine.offline(8, (k) => { k.play('week', 0.1); k.score('battle', { seed: 1 }); }, { sound: false })))()`);
  out.crowd = await ev(`(async () => M.peak(await AudioEngine.offline(4, (k) => { k.score('battle', { seed: 1 }); for (let i = 0; i < 12; i++) k.play(['wallFalls', 'hit-bell', 'hit-deep', 'battle'][i % 4], 1); })))()`);
  // the live engine, muted: silent before a gesture, Sound Off at once, off after a reload from the first moment
  const live = out.live = {};
  live.before = await ev(`AudioEngine.state() + ' ' + AudioEngine.play('tap')`);
  await key('a', 'KeyA'); await sleep(500);
  live.gesture = await ev(`AudioEngine.state() + ' ' + AudioEngine.play('day')`);
  await ev(`AudioEngine.music('noon', { seed: 3, figure: 3, gap: 0.1 })`); await sleep(1500);
  live.music = await ev(`AudioEngine.playing()`);
  await ev(`AudioEngine.music('dawn', {})`);
  live.blend = await ev(`AudioEngine.playing().on`);
  live.off = await ev(`(() => { Settings.setSound(false); return AudioEngine.nodes().master.gain.value + ' ' + AudioEngine.play('day') + ' ' + AudioEngine.playing().on; })()`);
  await sleep(400); live.offState = await ev(`AudioEngine.state()`);
  live.on = await ev(`(() => { Settings.setSound(true); return AudioEngine.nodes().master.gain.value + ' ' + AudioEngine.play('day'); })()`);
  live.musicOff = await ev(`(() => { AudioEngine.setMusic(false); return AudioEngine.nodes().music.gain.value + ' ' + AudioEngine.playing().on; })()`);
  await ev(`AudioEngine.setMusic(true); AudioEngine.music(null)`);
  out.scenes = await ev(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), seen = [], look = async (ms) => { await wait(ms); const m = AudioEngine.playing().mood; seen.push(m && MOODS[m].map ? (m === Sky.phase() ? 'phase' : 'wrong phase') : String(m)); };
    Turn.newGame({ mission: 'm1', difficulty: 'medium', seed: 5 }); document.body.classList.add('playing'); await look(50);
    const s = document.getElementById('screens'), b = document.getElementById('battle');
    s.innerHTML = '<div class="veil"><section class="win" data-name="castle"></section></div>'; await look(300); await look(1500);
    s.innerHTML = ''; b.hidden = false; await look(50); b.hidden = true; await look(50);
    G.over = 'won'; GameEvents.emit('won', {}); await look(50);
    document.body.classList.remove('playing'); await look(50);
    return seen.join(' ');
  })()`);
  await sleep(8500);
  live.idle = await ev(`AudioEngine.state()`);
  await ev(`Settings.setSound(false)`);
  await page('starglass', 600); await key('a', 'KeyA'); await sleep(300);
  live.reload = await ev(`AudioEngine.sound() + ' ' + AudioEngine.state() + ' ' + AudioEngine.play('day')`);
  await ev(`Settings.setSound(true)`);
  log('SOUND ' + JSON.stringify(out));
};
