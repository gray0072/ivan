'use strict';

// School Defence — every sound of core/audio.js rendered into an offline context, a steps file for tools/cdp.js:
//   node --experimental-websocket tools/cdp.js school-defence/tools/sound-check.js
// Prints the length, the peak and the loudness (RMS of its loudest 50 ms) of each and fails on a silent, a clipped or a
// broken one, on an event of the contract that makes no sound it should, and when the Sound switch leaves anything on.

const fs = require('fs'), path = require('path');

module.exports = async ({ send, page, desktop, ev, log }) => {
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(__dirname, 'fixtures.js'), 'utf8') });
  await desktop(900, 500);
  await page('school-defence', 900);
  const list = await ev(`(async () => {
    const out = [];
    for (const name of Sfx.names) {
      const c = new OfflineAudioContext(1, 44100 * 3, 44100);
      Sfx._use(c);
      let err = '';
      try { Sfx.play(name); } catch (e) { err = String(e); }
      const d = (await c.startRendering()).getChannelData(0);
      let peak = 0, loud = 0, end = 0;
      for (let i = 0; i < d.length; i += 2205) { let s = 0; for (let j = i; j < Math.min(d.length, i + 2205); j++) { const v = Math.abs(d[j]); s += v * v; if (v > peak) peak = v; if (v > 0.002) end = j; } loud = Math.max(loud, Math.sqrt(s / 2205)); }
      out.push([name, +(end / 44100).toFixed(2), +peak.toFixed(3), +loud.toFixed(3), err]);
    }
    return out;
  })()`);
  if (!Array.isArray(list)) { log('FAIL ' + list); process.exitCode = 1; return; }
  let bad = 0;
  for (const [n, len, peak, loud, err] of list) {
    const wrong = err || (peak < 0.02 ? 'silent' : peak > 0.98 ? 'clipped' : !isFinite(peak) ? 'broken' : len > 2.6 ? 'too long' : '');
    if (wrong) bad++;
    log((wrong ? 'FAIL ' + wrong + ' ' : '     ') + n.padEnd(12) + ' ' + String(len).padEnd(5) + ' s  peak ' + String(peak).padEnd(6) + ' loud ' + loud);
  }
  // which sound each event of the contract makes
  const heard = await ev(`(() => {
    const real = Sfx.play, got = {}; let now = null; const wait = performance.now;
    got[now] = []; let t = 1e6; performance.now = () => t;
    Sfx.play = (n) => { got[now].push(n); return true; };
    const z = { kind: 'walker', id: 1, lane: 2, x: 5, y: 0, flags: {} }, b = Object.assign({}, z, { kind: 'bus', id: 2, boss: true });
    Fixtures.battle(12);
    // what the contract gives with an event, under what is said in the list
    const post = { id: 1, kind: 'chalk', lane: 2, col: 1, level: 1, mastery: null, hp: 100, hpMax: 100 };
    const full = () => ({ z, lane: 2, x: 5, r: 1, n: 5, parts: 5, wave: 1, move: 'x', what: 'x', points: [{ lane: 2, x: 4 }, { lane: 2, x: 5 }], target: S.barricades[2], post, shot: { kind: 'stone', x: 1, y: 2, lane: 2, tx: 5 } });
    for (const [e, d] of [['dayStart', {}], ['waveStart', { wave: 1 }], ['waveStart', { wave: 5, last: true }], ['waveClear', {}], ['bossCome', { z: b }], ['bossCast', { z: b }], ['bossCancel', { z: b }], ['dayEnd', { won: true }], ['dayEnd', { won: false }], ['spawn', { z }],
      ['shoot', { post: { kind: 'chalk' } }], ['shoot', { post: { kind: 'band' } }], ['stone', {}], ['hit', { z, kind: 'light' }], ['hit', { z, kind: 'heavy' }], ['armourBreak', { z }], ['stumble', { z }], ['interrupt', { z }], ['slip', { z }], ['push', { z }], ['ko', { z }], ['cured', { z }], ['jump', { z }], ['bang', { z }],
      ['build', {}], ['upgrade', {}], ['sell', {}], ['postFall', {}], ['repair', {}], ['barricadeBreak', { lane: 0 }], ['through', { z, lane: 0 }], ['mop', { z }], ['teacher', { id: 'cook' }], ['teacher', { id: 'head' }], ['teacherReady', {}], ['splash', {}], ['zap', {}], ['parts', {}]]) {
      now = e + (d.last ? ' last' : '') + (d.won === false ? ' lost' : '') + (d.id ? ' ' + d.id : '') + (d.post ? ' ' + d.post.kind : '') + (e === 'hit' ? ' ' + d.kind : ''); got[now] = []; t += 5000; GameEvents.emit(e, Object.assign(full(), d, d.post ? { post: Object.assign({}, post, d.post) } : null));
    }
    now = 'same twice'; got[now] = []; t += 5000; UiSounds.play('hit'); t += 20; UiSounds.play('hit'); t += 60; UiSounds.play('hit');
    Sfx.play = real; performance.now = wait;
    return got;
  })()`);
  if (typeof heard !== 'object') { log('FAIL ' + heard); process.exitCode = 1; return; }
  for (const [e, s] of Object.entries(heard)) if (e !== 'same twice' && e !== 'null' && !s.length) { bad++; log('FAIL no sound for ' + e); }
  if (!heard['same twice'] || heard['same twice'].length !== 2) { bad++; log('FAIL the same sound comes too often: ' + JSON.stringify(heard['same twice'])); }
  const off = await ev(`(async () => { const c = new OfflineAudioContext(1, 44100, 44100); Sfx._use(c); Sfx.play('won'); Sfx.set(false); const played = Sfx.play('won'); const d = (await c.startRendering()).getChannelData(0); return [played, Math.max(...d.map(Math.abs))]; })()`);
  if (off[0] || off[1] > 0.001) { bad++; log('FAIL the switch leaves a sound on: ' + off); }
  log(list.length + ' sounds, ' + (Object.keys(heard).length - 2) + ' events, ' + bad + ' problems');
  if (bad) process.exitCode = 1;
};
