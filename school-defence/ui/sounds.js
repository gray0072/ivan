'use strict';

// School Defence — which event of the game makes which sound (Sfx, core/audio.js). The same sound plays at most every
// SAME_MS, and the more sounds started in the last half second, the quieter the next one: forty zombies are a crowd, not
// a wall of noise. Also the sounds of the screens (UiSounds.tap, UiSounds.play) and the level of the music.

const UiSounds = (() => {
  const SAME_MS = 60, CROWD_MS = 500, CROWD_FULL = 5, CROWD_MAX = 22;
  const lastAt = {};
  let recent = [];
  const now = () => performance.now();
  // o: { vol, pitch, take: which of its variants, every: ms between two of the same, loud: not made quieter in a crowd }
  function play(name, o = {}) {
    const t = now();
    if (t - (lastAt[name] || -1e9) < Math.max(SAME_MS, o.every || 0)) return;
    recent = recent.filter((x) => t - x < CROWD_MS);
    if (!o.loud && recent.length >= CROWD_MAX) return;
    const crowd = o.loud ? 1 : Math.min(1, Math.sqrt(CROWD_FULL / Math.max(1, recent.length)));
    if (Sfx.play(name, { vol: (o.vol === undefined ? 1 : o.vol) * crowd, pitch: o.pitch, delay: o.delay, take: o.take })) { lastAt[name] = t; recent.push(t); }
  }
  const vary = (k = 0.08) => 1 - k + Math.random() * k * 2;
  const E = (type, fn) => GameEvents.on(type, fn);
  const bossSound = (kind) => (['strongman', 'bus', 'rockstar', 'digger', 'circus', 'mayor'].includes(kind) ? kind : 'horn');

  // A day has some 300 stones. Each throw and each knock is one of TAKES, never the same twice in a row, and the more of
  // them in the last seconds, the quieter: the first ones are heard well, a long hail is only a patter.
  const TAKES = 4, HAIL_MS = 6000, HAIL_SOFT = 0.16, HAIL_LEAST = 0.4;
  let stones = [], takeOf = {};
  const another = (id) => (takeOf[id] = ((takeOf[id] === undefined ? Math.floor(Math.random() * TAKES) : takeOf[id]) + 1 + Math.floor(Math.random() * (TAKES - 1))) % TAKES);
  const hail = () => Math.max(HAIL_LEAST, 1 / (1 + HAIL_SOFT * Math.max(0, stones.length - 2)));
  E('dayStart', () => { stones = []; });
  E('stone', () => {
    const t = now();
    stones = stones.filter((x) => t - x < HAIL_MS); stones.push(t);
    play(S.up.slingshot || S.def.special === 'slingshot' ? 'sling' : 'throw', { take: another('throw'), pitch: vary(0.06), vol: 0.85 * hail(), loud: true });
  });
  E('stumble', () => { play('knock', { take: another('knock'), pitch: vary(), vol: 0.9 * hail(), loud: true }); if (stones.length < 6) play('dizzy', { every: 700, vol: 0.8 }); });
  const SHOT = { chalk: 'chalk', tennis: 'tennis', balloon: 'lob', books: 'lob', static: 'zap', band: 'band', drone: 'drone', foam: 'foam' };
  E('shoot', (d) => { const s = SHOT[d.post && d.post.kind]; if (s) play(s, { pitch: vary(), vol: 0.8, every: s === 'foam' ? 280 : 60 }); if (d.shot && d.shot.kind === 'eraser') play('cough', { delay: 0.35, pitch: vary(), every: 400 }); });
  E('hit', (d) => play(d.kind === 'heavy' ? 'book' : 'hit', { pitch: vary(0.14), vol: d.kind === 'heavy' ? 0.9 : 0.55, every: d.kind === 'heavy' ? 60 : 90 }));
  E('splash', (d) => play(d.kind === 'burst' ? 'burst' : 'splash', { pitch: vary() }));
  E('zap', () => play('zap', { pitch: vary() }));
  E('armourBreak', () => play('clang', { pitch: vary() }));
  E('interrupt', (d) => play(d.what === 'balloon' ? 'pop' : d.z && d.z.boss ? 'cancel' : 'clang', { pitch: vary() }));
  E('slip', () => play('slip', { pitch: vary(), every: 150 }));
  E('push', () => play('push', { every: 150 }));
  E('jump', () => play('jump', { pitch: vary() }));
  E('ko', (d) => { play('yawn', { pitch: d.z.boss ? 0.6 : vary(0.18), vol: d.z.boss ? 1 : 0.75, every: 160 }); if (d.z.boss) play('bossdown', { loud: true }); });
  const SKILL = { desk: 'boing', soap: 'sticky', foam: 'geyser', drone: 'net' };        // tennis and static say it themselves
  E('skill', (d) => { const s = SKILL[d.post.kind]; if (s) play(s, { pitch: vary(), every: 200 }); });
  E('magnet', () => play('magnet', { pitch: vary() }));
  E('dose', () => play('dose', { pitch: vary(0.05), loud: true }));
  E('dawn', () => { play('dawn', { loud: true }); play('heli', { delay: 1.1, loud: true }); });
  E('cured', () => play('cured', { every: 120 }));
  E('spawn', () => play('uuh', { pitch: vary(0.22), vol: 0.6, every: 1600 }));
  E('bang', (d) => {
    play('bang', { pitch: vary(0.12), vol: 0.7, every: 140 });
    // a boss at the door: the siren again
    if (d.z && d.z.boss && d.target && !d.target.kind) play('alarm', { every: 2600, loud: true });
    // the barricade will not hold much longer: it is heard, too
    if (d.target && !d.target.kind && d.target.hp / d.target.hpMax < BARRICADE_DANGER) play('creak', { pitch: vary(0.15), every: 900, loud: true });
  });
  E('build', () => play('build', { loud: true }));
  E('upgrade', () => play('upgrade', { loud: true }));
  E('sell', () => play('sell', { loud: true }));
  E('postFall', () => play('break', { pitch: 1.3, vol: 0.7 }));
  E('barricadeBreak', () => play('break', { loud: true }));
  E('repair', () => play('hammer', { loud: true }));
  E('through', () => play('through', { loud: true }));
  E('mop', () => play('mop', { loud: true }));
  E('parts', () => play('parts', { pitch: vary(), vol: 0.55, every: 110 }));
  E('waveStart', (d) => play(d.last ? 'lastwave' : 'horn', { loud: true }));
  E('supplies', () => play('supplies', { loud: true }));
  E('waveClear', () => play('clear', { loud: true }));
  E('bossCome', (d) => play(bossSound(d.z && d.z.kind), { loud: true }));
  // a warning says "a stone now!"; the Circus rolls the drum: its show cannot be stopped
  E('bossCast', (d) => play(d.z.kind === 'circus' ? 'drum' : 'warn', { loud: true }));
  E('bossMove', (d) => play(d.move === 'cannon' ? 'cannon' : bossSound(d.z.kind), { vol: 0.9, loud: true }));
  E('bossNear', () => play('alarm', { every: 1500, loud: true }));
  E('bossCancel', () => play('cancel', { loud: true }));
  const TEACH = { chemistry: 'sticky', craft: 'repair', pe: 'burst', cook: 'soup', physics: 'surge', head: 'bell' };
  E('teacher', (d) => play(TEACH[d.id] || 'pick', { loud: true }));
  E('teacherReady', () => play('pick', { vol: 0.6, pitch: 1.3 }));
  E('dayStart', () => play('bell', { vol: 0.7, loud: true }));
  E('dayEnd', (d) => play(d.won ? 'won' : 'lost', { loud: true }));

  return { play, tap(b) { play(b && b.classList.contains('go') ? 'pick' : 'tap', { loud: true }); } };
})();
