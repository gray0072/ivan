'use strict';

// Starglass — the sounds measured, never heard: tools/sound-page.js renders them without speakers in a muted Chrome, here is what they
// must be: no peak above 0.9, each effect as loud as its size asks (SOUND_LOUD) and still there on a phone's small speaker, silence
// before and after, no clicks, every note of the music audible, no long holes, Sound Off = zero, the limiter holds a crowd of blows.
//   node starglass/tools/t.js starglass/tools/check.js sound        (SHOW=1: the whole table) · PORT=9345
const { spawnSync } = require('child_process'), os = require('os'), path = require('path'), load = require('../sim-load');
module.exports = { name: 'sound', run() {
  const tools = path.resolve(__dirname, '..'), repo = path.resolve(tools, '../..');
  const r = spawnSync(process.execPath, ['--require', path.join(tools, 'mute-chrome.js'), '--experimental-websocket', path.join(repo, 'tools/cdp.js'), path.join(tools, 'sound-page.js'),
    path.join(os.tmpdir(), 'starglass-sound'), '--port', process.env.PORT || '9345', '--limit', '170'], { encoding: 'utf8' });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('SOUND '));
  if (!line) throw new Error('no measurement: ' + r.stdout + r.stderr);
  if (/PAGE EXCEPTION|PAGE ERROR/.test(r.stdout)) throw new Error(r.stdout.split('\n').filter((l) => l.startsWith('PAGE')).join('\n'));
  const S = JSON.parse(line.slice(6)), bad = [], ctx = load(), { SOUND_LOUD, MUSIC_LOUD } = ctx.run('({ SOUND_LOUD, MUSIC_LOUD })'), must = (ok, text) => { if (!ok) bad.push(text); };
  if (process.env.SHOW) { console.table(S.effects); console.table(S.music); console.log(S.off, S.crowd, S.live); }
  if (typeof S.effects !== 'object' || typeof S.music !== 'object') throw new Error(S.effects + ' ' + S.music);
  for (const id in S.effects) {
    const e = S.effects[id], [lo, hi] = SOUND_LOUD[e.size];
    must(e.peak <= 0.9, id + ': peak ' + e.peak);
    must(e.loud >= lo && e.loud <= hi, id + ' (' + e.size + '): ' + e.loud + ' LUFS, wanted ' + lo + ' … ' + hi);
    must(e.phone >= e.loud - 14, id + ': on a phone only ' + e.phone + ' of ' + e.loud + ' LUFS');
    must(e.before === 0, id + ': sounds before its time');
    must(e.first < 0.05, id + ': begins with a click, ' + e.first);
    must(e.early > 0.004, id + ': silent at the start');
    must(e.end <= e.dry, id + ': still sounds after its length, ' + e.end);
    must(e.tail < 0.001, id + ': never ends, ' + e.tail);
  }
  const probe = S.music.probe; delete S.music.probe;
  must(probe > 0.005, 'the click detector is blind: ' + probe);
  for (const m in S.music) {
    const e = S.music[m];
    must(e.peak <= 0.9, m + ': peak ' + e.peak);
    must(e.loud >= MUSIC_LOUD[0] && e.loud <= MUSIC_LOUD[1], m + ': ' + e.loud + ' LUFS');
    must(e.phone >= e.loud - 12, m + ': on a phone only ' + e.phone + ' LUFS');
    must(e.first === 0 && e.click < (m === 'battle' ? 0.006 : 0.003), m + ': a click at ' + e.at + ' s, ' + e.click);
    must(e.fadeClick < 0.003 && e.faded < 0.002, m + ': cut off with a click at ' + e.fadeAt + ' s, ' + e.fadeClick + ', left ' + e.faded);
    must(!e.mute, m + ': ' + e.mute + ' notes are not heard');
    must(e.longest <= 4, m + ': a hole of ' + e.longest + ' s');
  }
  must(S.off === 0, 'Sound Off still gives ' + S.off);
  must(S.crowd <= 0.91, 'twelve blows at once reach ' + S.crowd);
  const L = S.live, is = (k, want) => must(L[k] === want, 'live, ' + k + ': ' + JSON.stringify(L[k]) + ', expected ' + want);
  is('before', 'none false'); is('gesture', 'running true'); must(L.music && L.music.on && L.music.live > 0, 'live: no music ' + JSON.stringify(L.music)); is('blend', true);
  is('off', '0 false false'); is('offState', 'suspended'); is('on', '1 true'); is('musicOff', '0 false'); is('idle', 'suspended'); is('reload', 'false none false');
  // the music follows the page: the map, a glance into the castle, the castle, a battle, the end, the start screen
  must(S.scenes === 'phase phase castle battle phase win null', 'the music of the screens: ' + S.scenes);
  if (bad.length) throw new Error(bad.length + ' faults\n  ' + bad.join('\n  '));
  const all = Object.values(S.effects).map((e) => e.loud), slow = Math.max(...Object.values(S.music).map((e) => e.ms));
  return all.length + ' effects at ' + Math.min(...all) + ' … ' + Math.max(...all) + ' LUFS, ' + Object.keys(S.music).length + ' pieces, a minute of music rendered in ' + slow + ' ms at most';
} };
