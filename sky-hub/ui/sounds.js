'use strict';

// Sky Hub — the game's events turned into sounds (spec/code.md › Events): the only file that plays them during the
// game (core/audio.js has the recipes and the master gain the Sound switch sets). Several events in one moment (a
// line of tiles, a cheat finishing many buildings) play one sound.

(() => {
  const lastAt = {};
  const once = (name, fn, gap = 0.08) => {
    const now = performance.now() / 1000;
    if (now - (lastAt[name] || 0) < gap) return;
    lastAt[name] = now;
    fn();
  };
  GameEvents.on('placed', (e) => once('build', () => (e.nights > 0 || e.b.w * e.b.h >= 6 ? Sfx.bigBuild() : Sfx.build())));
  GameEvents.on('lineBuilt', (e) => { if (e.count) once('pave', Sfx.pave); });
  GameEvents.on('landBought', (e) => { if (e.count) once('land', Sfx.land); });
  GameEvents.on('housesBought', (e) => { if (e.count) once('land', Sfx.land); });
  GameEvents.on('bulldozed', (e) => { if (e.count) once('bulldoze', Sfx.bulldoze); });
  GameEvents.on('demolished', () => once('bulldoze', Sfx.bulldoze));
  GameEvents.on('cantBuild', () => once('error', Sfx.error, 0.3));
  GameEvents.on('expandStarted', () => once('build', Sfx.bigBuild));
  GameEvents.on('runwayExtendStarted', () => once('build', Sfx.bigBuild));
  GameEvents.on('upgraded', () => once('upgrade', Sfx.upgrade));
  GameEvents.on('completed', (e) => { if (e.b && e.b.type !== 'standC' && e.b.type !== 'parking' && e.b.type !== 'busStop' && e.b.type !== 'standE' && e.b.type !== 'standF') once('done', Sfx.done, 0.5); });
  GameEvents.on('night', (e) => { if (e.report && (e.report.spent > 0 || e.report.income > 0)) Sfx.coins(Math.ceil((e.report.spent + e.report.income) / (20 * MIO))); });
  GameEvents.on('cheat', () => once('cheat', Sfx.cheat));
})();
