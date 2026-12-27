'use strict';

// City Builder — game events turned into sounds: the only file that plays them during the game
// (core/audio.js has the recipes). Several events in one moment (a line of embankment, a flood
// damaging many houses) play one sound. A sound starts after the frame it belongs to: building its nodes for
// the first time takes some 20 ms on a phone, and the month's step is in the same frame.

(() => {
  let lastAt = {};
  const later = (fn) => setTimeout(fn, 0);
  const once = (name, fn, gap = 0.08) => {
    const now = performance.now() / 1000;
    if (now - (lastAt[name] || 0) < gap) return;
    lastAt[name] = now;
    later(fn);
  };
  GameEvents.on('built', (e) => once('build', () => (e.big ? Sfx.bigBuild() : Sfx.build())));
  GameEvents.on('roadBuilt', () => once('road', Sfx.road));
  GameEvents.on('bulldozed', () => once('bulldoze', Sfx.bulldoze));
  GameEvents.on('cantBuild', () => once('error', Sfx.error, 0.3));
  GameEvents.on('repaired', () => once('repair', Sfx.repair));
  GameEvents.on('upgraded', () => once('upgrade', Sfx.upgrade));
  GameEvents.on('heliOut', (e) => e.calm || once('heli', Sfx.heli, 1));
  GameEvents.on('month', (e) => { if (e.income > 0) later(() => Sfx.coins(Math.ceil(e.income / 500))); });
  GameEvents.on('houseGrew', () => once('grow', Sfx.grow, 0.4));
  // (a fire in a station's cover is no alarm, and told once a year: sim/disasters.js)
  GameEvents.on('fire', (e) => e.safe || once('alarm', Sfx.alarm, 3));
  GameEvents.on('fireSpread', (e) => e.safe || once('alarm', Sfx.alarm, 3));
  GameEvents.on('burnedDown', () => once('burn', Sfx.burnDown));
  GameEvents.on('extinguished', (e) => e.calm || once('splash', Sfx.splashOut));
  GameEvents.on('flood', () => Sfx.flood());
  GameEvents.on('milestone', (e) => later(e.index === MILESTONES.length - 1 ? Sfx.capital : Sfx.milestone));
  GameEvents.on('debt', () => Sfx.debt());
  GameEvents.on('rescued', () => Sfx.rescue());
  GameEvents.on('moved', () => once('build', Sfx.build));
  GameEvents.on('rebuilt', () => once('build', Sfx.bigBuild));
  GameEvents.on('closed', () => once('close', Sfx.shut));
  GameEvents.on('opened', () => once('open', Sfx.open));
  GameEvents.on('wish', () => once('wish', Sfx.wish));
  GameEvents.on('festival', () => once('festival', Sfx.festival));
  GameEvents.on('festivalOver', () => once('thanks', Sfx.thanks));
  GameEvents.on('star', () => once('thanks', Sfx.thanks));      // (the loss of one makes no sound)
  GameEvents.on('wishDone', () => once('thanks', Sfx.thanks));
})();
