'use strict';

// Sky Hub — the game's events turned into sounds (spec/code.md › Events): the only file that plays them during the
// game (core/audio.js has the recipes and the master gain the Sound switch sets). Several events in one moment (a
// line of tiles, a cheat finishing many buildings) play one sound. Session 2: every frame `Sounds.update` sets the
// ambience — the jet and propeller engines of the aircraft moving near the screen's centre (louder up close and when
// zoomed in, a take-off loudest), the terminals' hum rising with the people on the screen —, a soft chime when a
// flight starts boarding, a ping for a new task, a low note for a missed one, a tune for an airline's offer. Session 3:
// a chord when a system starts or comes back, a sad trombone when one breaks, a strike's whistle, the union's knock
// (talks, a pair of candidates), a chief's bell, a power cut. Session 4: the fanfare of a new rank (and the final), the
// snow ploughs going out, the fire engine's siren for an incident (an airprox, a bird strike, a medical landing),
// a chime for the owner's asks (coins when one pays), a sad trombone when the owner fires the director, and the
// thunder after a lightning flash over the map (Sky.flash) while a storm is on. Session 5: an engine fades with the
// square of its distance (a far one is a murmur, not half as loud as one beside you), and the baggage belts rattle by
// the people at the claims near the screen's centre, heard only zoomed in (BELT_MIN_ZOOM).

const Sounds = (() => {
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
  GameEvents.on('deskBought', () => once('upgrade', Sfx.build));
  GameEvents.on('completed', (e) => { if (e.b && e.b.type !== 'standC' && e.b.type !== 'parking' && e.b.type !== 'busStop' && e.b.type !== 'standE' && e.b.type !== 'standF') once('done', Sfx.done, 0.5); });
  GameEvents.on('night', (e) => { if (e.report && (e.report.spent > 0 || e.report.income > 0)) Sfx.coins(Math.ceil((e.report.spent + e.report.income) / (20 * MIO))); });
  GameEvents.on('cheat', () => once('cheat', Sfx.cheat));
  GameEvents.on('taskNew', () => once('task', Sfx.task, 0.4));
  GameEvents.on('taskExpired', () => once('missed', Sfx.missed, 0.5));
  GameEvents.on('offer', () => once('offer', Sfx.offer, 1));
  GameEvents.on('airlineJoined', () => once('done', Sfx.done, 0.5));
  // session 3: people and systems (SPEC.md › Sound: a chord when a system starts, a sad trombone when one breaks)
  GameEvents.on('levelSet', (e) => once('level', e.to >= 2 && e.to > e.from ? Sfx.chord : e.to > e.from ? Sfx.done : Sfx.click, 0.5));
  GameEvents.on('systemDown', (e) => { if (e.why !== 'linked' && e.why !== 'power') once('down', Sfx.trombone, 2); });
  GameEvents.on('systemUp', () => once('up', Sfx.chord, 2));
  GameEvents.on('powerCut', (e) => once('power', e.saved ? Sfx.click : Sfx.power, 2));
  GameEvents.on('strikeStart', () => once('strike', Sfx.strike, 2));
  GameEvents.on('strikeEnd', () => once('done', Sfx.done, 0.5));
  GameEvents.on('talksDue', () => once('knock', Sfx.knock, 1));
  GameEvents.on('talksAnswered', (e) => { if (!e.auto) once('talks', e.accepted ? Sfx.done : Sfx.missed, 0.5); });
  GameEvents.on('chiefCandidates', () => once('knock', Sfx.knock, 1));
  GameEvents.on('chiefHired', () => once('bell', Sfx.bell, 0.5));
  GameEvents.on('chiefLeft', () => once('missed', Sfx.missed, 0.5));
  GameEvents.on('drill', () => once('upgrade', Sfx.upgrade, 0.5));
  GameEvents.on('trained', () => once('upgrade', Sfx.upgrade, 0.5));
  GameEvents.on('vettingDone', () => once('done', Sfx.done, 0.5));
  // session 4: growth, the weather, incidents
  GameEvents.on('rank', (e) => { if (e.rank > e.from) once('fanfare', Sfx.fanfare, 3); });
  GameEvents.on('title', () => once('fanfare', Sfx.fanfare, 3));   // "Airport of the decade" (round 3 · LATE)
  GameEvents.on('record', () => once('done', Sfx.done, 1));
  GameEvents.on('ploughed', () => once('plough', Sfx.plough, 4));
  GameEvents.on('airprox', () => once('siren', Sfx.siren, 4));
  GameEvents.on('birdStrike', () => once('siren', Sfx.siren, 4));
  GameEvents.on('event', (e) => { if (e.ev && e.ev.id === 'medical') once('siren', Sfx.siren, 4); else if (e.ev && e.ev.kind === 'trouble') once('missed', Sfx.missed, 1); });
  GameEvents.on('askNew', () => once('ask', Sfx.askChime, 1));
  GameEvents.on('askDone', () => { once('ask', Sfx.askChime, 1); once('coins', () => Sfx.coins(3), 1); });
  GameEvents.on('askFailed', () => once('missed', Sfx.missed, 1));
  GameEvents.on('bankrupt', () => once('down', Sfx.trombone, 2));
  GameEvents.on('safetyClosed', () => once('missed', Sfx.missed, 1));
  GameEvents.on('resurfaced', () => once('upgrade', Sfx.upgrade, 0.5));

  // ---------- every frame ----------
  const boarding = new Set();
  let flashWas = 0;
  // thunder a moment after a lightning flash (the storm over the map, render/sky.js)
  function thunder() {
    const w = game.day && game.phase === 'day' ? Weather.now(Month.now()) : null;
    const f = w && w.storm > 0.05 ? Sky.flash(performance.now() / 1000, w.storm) : 0;
    if (f > 0.6 && flashWas <= 0.6) once('thunder', () => Sfx.thunder(0.4 + Math.random() * 0.8), 2);
    flashWas = f;
  }
  function update(playing) {
    if (!audioCtx) return;
    if (playing && game) thunder();
    if (!playing || !game || !game.day || game.phase !== 'day' || !run.speed) { Ambience.set(0, 0, 0, 0); return; }
    const zoom = Iso.cam.zoom, c = Iso.screenToMap(Iso.W / 2, Iso.H / 2), hear = ENGINE_HEAR_TILES / Math.max(0.25, zoom);
    const near = clamp(zoom / 1.2, 0.25, 1);
    let jet = 0, prop = 0;
    for (const f of Traffic.flights()) {
      const p = f.pos, d = Math.hypot(p.u - c.u, p.v - c.v);
      if (d > hear) continue;
      const moving = f.st !== 'turn' && f.st !== 'hold' && f.st !== 'holdShort';
      const power = f.st === 'takeoff' ? 1 : f.st === 'approach' ? 0.7 : moving ? 0.35 : f.st === 'holdShort' ? 0.25 : 0.08;
      const fall = 1 - d / hear, l = power * fall * fall * near;
      if (AIRCRAFT[f.type] && AIRCRAFT[f.type].engines === 'prop') prop = Math.max(prop, l); else jet = Math.max(jet, l);
      // a chime as boarding starts
      if (f.tr && f.tr.board !== null && !boarding.has(f.id)) {
        boarding.add(f.id);
        if (d < hear * 0.6) once('chime', Sfx.chime, 3);
      }
    }
    let people = 0, claim = 0;
    for (const b of Terminal.list()) {
      const d = Math.hypot(b.x + b.w / 2 - c.u, b.y + b.h / 2 - c.v);
      if (d > hear) continue;
      const cr = Terminal.crowd(b), k = 1 - d / hear;
      people += (cr.checkin + cr.security + cr.passport + cr.claim + cr.airside) * k;
      claim += (cr.claim || 0) * k * k;
    }
    const inside = clamp((zoom - BELT_MIN_ZOOM) / 0.8, 0, 1);
    Ambience.set(jet, prop, clamp(people / HUM_FULL_CROWD, 0, 1) * near, clamp(claim / BELT_FULL_CROWD, 0, 1) * inside);
  }
  GameEvents.on('dawn', () => boarding.clear());

  return { update };
})();
