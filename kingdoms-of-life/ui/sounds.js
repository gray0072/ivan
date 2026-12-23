'use strict';

// Kingdoms of Life — ui/sounds.js: the game's events turned into sounds, in one place (spec/tech.md › Sound,
// docs/code-layout.md). It listens to GameEvents and plays the effects of core/audio.js: a bubble for a button tap, a
// quiet step on every SOUND_STEP_EVERY-th step of a Leader (a whoosh for a current or a whirlpool), a chime for a source
// captured or a find picked up, a shimmer for a blueprint found, a chord for a molecule assembled, a click for a right
// piece and a soft "boo-boop" for a wrong one or a refusal, a knock and a chime for a building, bubbles for creatures
// hired, a bell at the end of a day and three at a new week, a page for an atlas card; in a battle drums at its start,
// then a swish for a move, a thump for a hit, a "pew" for a shot, falling bubbles for a stack that dies, a shimmer for
// an instinct — each when its animation starts (render/battle.js emits battleAnim), not when the sim decided it — and
// a fanfare or a sad tune when the result opens (a new level's arpeggio after it); a low rumble for the catastrophe, then on the map a chime for each settlement that lives on and a sad note for each one lost, a small note for each star of a won result;
// two soft notes for a warning toast. Every effect has a gap before it may come again (SOUND_GAP_MS) and at most
// SOUND_MAX_PER_S start in a second; "Await the catastrophe" (Play.skipping) is silent but for the catastrophe.
// A button's tap is played only when the press makes no sound of its own (the next tick). Loaded after the other ui/
// files and before game.js; it subscribes when it loads.
//
//   Sounds.play(id, opts) → bool    an effect through the throttle (the ids: AudioEngine.ids())

const Sounds = (() => {
  const last = {};               // id → the ms it last played
  let recent = [];               // the ms of the effects of the last second
  let tapPending = false, steps = 0, levelWaits = false;
  const ALWAYS = ['victory', 'defeat', 'catastrophe', 'assemble', 'levelUp', 'week', 'blueprint'];
  const skipping = () => typeof Play !== 'undefined' && Play.skipping;
  const inBattle = () => (typeof G !== 'undefined' && G && !!G.battle) || (typeof BattleUI !== 'undefined' && BattleUI.on);

  function play(id, opts) {
    tapPending = false;
    const now = Date.now();
    const gap = SOUND_GAP_MS[id] !== undefined ? SOUND_GAP_MS[id] : SOUND_GAP_DEFAULT_MS;
    if (last[id] && now - last[id] < gap) return false;
    recent = recent.filter((t) => now - t < 1000);
    if (recent.length >= SOUND_MAX_PER_S && !ALWAYS.includes(id)) return false;
    last[id] = now;
    recent.push(now);
    return AudioEngine.play(id, opts);
  }

  const on = (type, fn) => GameEvents.on(type, (d) => { try { fn(d || {}); } catch (e) { console.error('Sounds', type, e); } });

  // ── a tap on a button: a bubble, unless the press made a sound of its own in the same tick ──
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest && e.target.closest('button, [data-act], .kCard');
      if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      tapPending = true;
      setTimeout(() => { if (tapPending) play('tap'); }, 0);
    }, true);
  }

  // ── the map ──
  on('moved', (d) => {
    if (skipping()) return;
    if (d.jump) { play('whoosh'); return; }
    if (++steps % SOUND_STEP_EVERY === 0) play('step', { pitch: 0.9 + Math.random() * 0.2 });
  });
  on('captured', () => play('capture'));
  on('visited', ({ res }) => {
    if (!res) return;
    if (res.kind === 'current' || res.kind === 'whirlpool' || (res.kind === 'raft' && res.to)) play('whoosh');   // session 14d: a drift raft too
    else if (res.kind === 'snow' || res.kind === 'fossil' || res.kind === 'spring') play('pickup');
  });
  on('blueprint', () => play('blueprint'));
  on('fled', () => play('flee'));
  on('hunterAttack', () => play('warn'));
  on('dayEnd', (d) => { if (!skipping()) play(d.week ? 'week' : 'day'); });
  on('atlas', () => { if (!skipping()) play('atlas'); });
  on('catastrophe', () => play('catastrophe'));
  // session 9c: the settlements on the map after the ice (render/adventure.js), the stars of a won result (ui/results.js)
  on('catFlag', (d) => play(d.survives ? 'settle' : 'flee'));
  on('resultStar', (d) => play('pickup', { pitch: 1 + (d.i || 0) * 0.2 }));

  // ── the colony, molecules, the Leader ──
  on('assembled', () => play('assemble'));
  on('piecePlaced', (d) => play(d.ok ? 'place' : 'wrong'));
  on('refused', () => play('wrong'));
  on('built', () => play('build'));
  on('settled', () => play('settle'));
  on('hired', (d) => play('hire', { n: Math.ceil((d.n || 1) / 4) }));
  on('leaderHired', () => play('hire', { n: 4 }));
  on('traded', () => play('trade'));
  on('transferred', () => play('place'));
  on('rearranged', () => play('place'));
  on('equipped', () => play('place'));
  on('unequipped', () => play('place', { pitch: 0.8 }));
  on('evolved', () => play('evolve'));
  on('skill', () => play('pickup'));
  // a level reached in a battle waits for the result's tune
  on('levelUp', () => { if (inBattle()) levelWaits = true; else play('levelUp'); });

  // ── a battle: the sounds come with the animations (render/battle.js) ──
  on('battleStart', () => { levelWaits = false; play('battle'); });
  on('battleAnim', (a) => {
    if (a.kind === 'move') play('bMove');
    else if (a.kind === 'hit') {
      if (a.immune) { play('place', { pitch: 0.7 }); return; }
      play(a.how === 'shot' ? 'bShot' : 'bHit');
      if (a.after <= 0 && a.before > 0) play('bDeath', { at: 0.12 });
    } else if (a.kind === 'instinct') play('instinct');
    else if (a.kind === 'note' && (a.what === 'regen' || a.what === 'division' || a.what === 'spawn' || a.what === 'resin' || a.what === 'sprout' || a.what === 'tail')) play('trade');
  });

  // ── results and warnings ──
  on('uiOpen', ({ name, data, refresh }) => {
    if (refresh) return;
    if (name === 'battleResult' && data && data.res) {
      const r = data.res;
      play(r.won ? 'victory' : r.retreat || r.standoff ? 'flee' : 'defeat');
      if (levelWaits) { levelWaits = false; setTimeout(() => play('levelUp'), 1300); }
    } else if (name === 'result' && typeof G !== 'undefined' && G && G.result) play(G.result.passed ? 'victory' : 'defeat');
  });
  on('toastShown', (d) => { if (d.kind === 'warn' && !skipping()) play('warn'); });

  return { play };
})();
