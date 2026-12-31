'use strict';

// Starglass — what is heard when: the game's events (GameEvents, spec/code.md › Events) and the open screen turned into sounds and
// music. The only place that plays them; the sounds themselves are in core/effects.js, the music in core/music.js. It starts by itself
// when it loads and only listens: a game without it runs the same.
//   Sounds.play(id, opts)      an effect that has no event of its own
//   Sounds.scene() → mood      the music for what is on the screen now: castle, battle, win, loss, or the phase of the day on the map,
//                              `below` while the view is under the ice, `siege` while a city is besieged, `sea` while the chosen hero is afloat
//   Sounds.listen(GameEvents)  (done on load) · UNIT_SOUND[unit] = { hit, shot } · tools/checks/sounds-events.js tests the table below

// what a creature is made of: how its blow sounds; the shot is the moment it leaves
const UNIT_SOUND = {
  briarHedgehog: { hit: 'moss' }, antlerRunner: { hit: 'moss' }, antlerHerald: { hit: 'moss' }, oakback: { hit: 'moss' }, councilOakback: { hit: 'moss' },
  lamplighter: { hit: 'wax', shot: 'lamp' }, lanternWarden: { hit: 'wax', shot: 'lamp' },
  paperKite: { hit: 'paper' }, stormKite: { hit: 'paper' },
  clockworkRam: { hit: 'brass' }, brassRam: { hit: 'brass' },
  stargazer: { hit: 'glass', shot: 'star' }, astronomer: { hit: 'glass', shot: 'star' },
  glassHeron: { hit: 'glass' }, prismHeron: { hit: 'glass' },
  pendulumGuard: { hit: 'bell' }, greatPendulum: { hit: 'bell' },
  skyWhale: { hit: 'deep' }, auroraWhale: { hit: 'deep' },
  duskPage: { hit: 'blade' }, inkCrow: { hit: 'paper' }, sealbearer: { hit: 'wax' }, shadowFencer: { hit: 'blade' },
  greyAuditor: { hit: 'paper', shot: 'ink' }, eclipseKnight: { hit: 'brass' }, haltedColossus: { hit: 'bell' },
  hedgehog: { hit: 'moss' }, newt: { hit: 'ember' }, moth: { hit: 'paper' },
  choirMoth: { hit: 'paper' }, iceAngler: { hit: 'glass' }, deepAngler: { hit: 'glass' }, mirrorStag: { hit: 'glass' }, secondStag: { hit: 'glass' }
};

const Sounds = (() => {
  const VISIT = { shrine: 'learn', citygate: 'visit', work: 'visit', siegecamp: 'take-gold', snowmen: 'quest', well: 'well', sign: 'paper', tower: 'lookout', keeper: 'joined', workshop: 'quest', dwelling: 'visit', camp: 'take-gold', mill: 'take-gold', chest: 'chest', artifact: 'relic', post: 'lookout', village: 'take-gold', toll: 'take-gold', council: 'visit', rootway: 'visit', page: 'paper', twin: 'visit',
    bottle: 'bottle', mast: 'lookout', attic: 'take-gold', wreck: 'chest', sleeper: 'purr' };
  const EFFECT = { kindle: null, burn: 'hit-ember', alight: 'hit-ember', thorns: 'hit-moss', defend: 'ward', ward: 'ward', mend: 'mend', swing: 'round', forecast: 'round', windUp: null, rime: null, whisper: null, static: 'bad', blot: 'bad', seal: 'bad', tithe: 'bad',
    glacierShield: 'glacier', blackIce: 'slide', loosenBolts: 'bolts', overwind: 'overwind', grapple: 'chain', mirrorWound: 'mirror', mirrored: 'mirror', hush: 'hush', sleep: 'lull', asleep: 'snooze' };
  const GROVE = { notice: 'nailed', felled: 'treeFalls', young: 'planted', stands: 'grown' };
  const GROUND = { ice: 'stepIce', gravel: 'stepHard' };
  const hasDom = typeof document !== 'undefined';
  // the walk of a tick: the rules move a hero at once, the picture walks him tile by tile, and what he finds is heard when he is there
  let feet = [], later = 0, fight = null, last = { id: null, t: 0 }, over = null, wood = 0;
  const deck = {};                 // who of his heroes was afloat after the last step

  function play(id, o) { last = { id, t: Date.now() }; return AudioEngine.play(id, o); }
  const mine = (e) => e.side === 'you';
  const heroSide = (id) => { const h = World.hero(id); return h ? h.side : null; };
  const pitchOf = (u) => 1.16 - 0.055 * UNITS[u].tier;            // larger creatures sound lower
  const after = (id, o) => { if (later) setTimeout(() => play(id, o), later); else play(id, o); };

  // ── the map ──
  function walk() {
    const list = feet; feet = []; later = 0;
    if (Sea.on()) setTimeout(scene, list.length * HERO_STEP_MS);
    list.forEach((id, i) => setTimeout(() => { if (typeof MapView === 'undefined' || MapView.walking || i === 0) play(id); }, i * HERO_STEP_MS));
  }
  const MAP = {
    moved(e) {
      if (heroSide(e.hero) !== 'you') return;
      if (!feet.length) setTimeout(walk, 0);
      const L = World.layer(e.l), i = e.y * World.w + e.x;
      const wet = Sea.at(e.x, e.y, e.l), turned = Sea.on() && deck[e.hero] !== undefined && deck[e.hero] !== wet; deck[e.hero] = wet;
      feet.push(turned ? (wet ? 'shipOpens' : 'shipFolds') : wet ? 'stepSea' : L.road && L.road[i] ? 'stepHard' : GROUND[TERRAIN_IDS[L.t[i]]] || 'step');
      later = feet.length * HERO_STEP_MS;
    },
    picked(e) { MAP.picks[e.id] = e.res; },
    visited(e) {
      const res = MAP.picks[e.id]; delete MAP.picks[e.id];
      if (!mine(e)) return;
      if (e.t === 'pile' || e.t === 'crate') after('take-' + (res || 'gold')); else if (VISIT[e.t]) after(VISIT[e.t]);
    },
    captured(e) {
      if (e.t === 'sealamp') { if (mine(e)) after('seaLamp'); else if (e.from === 'you') after('seaLampOut'); return; }
      if (mine(e)) after(e.t === 'castle' ? 'castleLit' : 'working');
      else if (e.from === 'you') after(e.t === 'castle' ? 'castleLost' : 'workingLost');
    },
    built(e) { if (mine(e)) play('build'); },
    hired(e) { if (mine(e)) play(e.hero ? 'hero' : 'hire', { n: 2 + Math.floor((e.n || 1) / 6) }); },
    levelUp(e) { if (heroSide(e.hero) === 'you') after('level', { at: fight ? 0.9 : 0.25 }); },
    quest() { after('quest'); },
    // a deed on one side changes the other; the river of mission 2 only thaws. Through a ring one hears which way it goes
    linkDone(e) { after(!e.id ? 'iceBreak' : Sea.on() ? 'seaFalls' : 'opens'); },
    // the harbour hands over a ship; the day the sea will fall is known
    ship(e) { if (heroSide(e.hero) === 'you') after('shipOpens'); },
    tide() { after('tide'); },
    linkSeen() { after('linkSeen'); },
    crossed(e) { if (mine(e)) after(e.l ? 'goDown' : 'goUp'); },
    // a grove changes: its own sound, and the lines of news about it are silent then
    treaty(e) { wood = Date.now(); after(GROVE[e.state]); },
    mapSpell(e) { if (heroSide(e.hero) === 'you') play(e.spell === 'beacon' ? 'homeward' : 'lampOut'); },
    dayEnd(e) { if ((e.day - 1) % WEEK) play('day'); scene(); },
    weekStart() { play('week'); },
    planNews(e) {
      if (e.kind === 'treaty') { setTimeout(() => { if (Date.now() - wood > 60) play('paper', { at: 0.9 }); }, 0); return; }
      play(e.kind === 'regent' ? 'paper' : 'visit', { at: 0.9 });
    },
    fight(e) {
      const c = e.kind === 'castle' ? World.castle(e.target) : null, foe = e.kind === 'hero' ? World.hero(e.target) : null;
      const att = heroSide(e.hero) === 'you', def = !att && ((c && c.side === 'you') || (foe && foe.side === 'you'));
      fight = att || def ? { side: att ? 'att' : 'def', told: false } : null;
      if (def) play('threat');
    },
    fightDone(e) {
      if (fight && !fight.told) play(e.won === (fight.side === 'att') ? 'fightWon' : 'fightLost');
      fight = null;
    },
    won() { over = 'win'; scene(); },
    lost() { over = 'loss'; scene(); },
    hisTurn() { play('hisTurn'); },
    toast(e) { if (e.kind === 'no') play('refuse'); },
    window() { scene(); },
    picks: {}
  };

  // ── a battle: BattleView sends each thing as it begins to show it; the sound waits for the moment of the blow ──
  function battle(e) {
    const V = typeof BattleView !== 'undefined' ? BattleView.state : null;
    if (V && V.skip && e.e !== 'done') return;
    const k = 1 / ((V && V.speed) || 1000), u = (id) => { const s = V && V.B && Battle.byId(V.B, id); return s ? s.u : null; };
    const blow = (id, at) => { const w = u(id); if (w) play('hit-' + (UNIT_SOUND[w] || UNIT_SOUND.lamplighter).hit, { at, pitch: pitchOf(w) }); };
    if (e.e === 'moved') {
      if (e.put || e.back || e.pushed) return;
      if (e.fly) play('fly', { pitch: u(e.id) ? pitchOf(u(e.id)) : 1 });
      else for (let i = 0; i < Math.min(5, e.path.length - 1); i++) setTimeout(() => play('walk', { pitch: u(e.id) ? pitchOf(u(e.id)) : 1 }), i * 150 * k);
    }
    else if (e.e === 'struck' || e.e === 'answered') { if (!e.through) blow(e.id, 0.23 * k); }
    else if (e.e === 'shot') { const w = u(e.id), s = w && UNIT_SOUND[w] && UNIT_SOUND[w].shot; play('shot-' + (s || 'lamp'), { at: 0.19 * k, pitch: w ? pitchOf(w) : 1 }); play('hit-' + (s === 'ink' ? 'paper' : s === 'star' ? 'glass' : 'ember'), { at: 0.68 * k, vol: 0.6 }); }
    else if (e.e === 'turret') { play('shot-stone'); play('hit-stone', { at: 0.26 * k }); }
    else if (e.e === 'siege') play(e.left ? 'wallHit' : 'wallFalls', { at: 0.38 * k });
    else if (e.e === 'cast') play('spell-' + SPELLS[e.spell].school);
    else if (e.e === 'marked') play('good');
    else if (e.e === 'effect') { if (EFFECT[e.what]) play(EFFECT[e.what]); }
    else if (e.e === 'spirit') play(e.what === 'again' ? 'good' : 'bad');
    else if (e.e === 'fell') { const w = u(e.id); play('fall', { pitch: w ? pitchOf(w) : 1 }); }
    else if (e.e === 'roundStart') play('round');
    else if (e.e === 'done' && fight) { fight.told = true; play(e.winner === fight.side ? 'fightWon' : 'fightLost', { at: 0.3 }); }
  }

  // ── the music follows what is on the screen ──
  function sceneNow() {
    if (typeof G === 'undefined' || !G || (hasDom && !document.body.classList.contains('playing'))) { over = null; return null; }
    if (hasDom && !document.getElementById('battle').hidden) return 'battle';
    if (over && G.over) return over;
    over = null;
    if (hasDom && document.querySelector('#screens .win[data-name="castle"]')) return 'castle';
    if (Siege.on()) return 'siege';
    return typeof MapView !== 'undefined' && MapView.l ? 'below' : (typeof UiSea !== 'undefined' && UiSea.mood()) || Sky.phase();
  }
  const GAP = { battle: 0.5, castle: 1.2, win: 0.6, loss: 0.9 };
  let asked = null, wait = 0;
  function scene() {
    const s = sceneNow();
    if (s === asked) return s;
    if (s === 'battle') play('battle');
    asked = s;
    clearTimeout(wait);
    // a glance into the castle does not stop the piece of the map, nor does a short hop over water
    const go = () => AudioEngine.music(s, s ? { seed: G.seed, figure: G.seed, gap: GAP[s] || 2.5 } : {});
    if ((s === 'castle' || s === 'sea' || asked === 'sea') && hasDom) wait = setTimeout(go, 1500); else go();
    return s;
  }

  function listen(bus) {
    for (const t in MAP) if (typeof MAP[t] === 'function') bus.on(t, MAP[t]);
    bus.on('battle', battle);
  }
  listen(GameEvents);
  if (hasDom) {
    // screens come and go in these places; the start screen has no music
    const eye = new MutationObserver(() => scene());
    eye.observe(document.getElementById('screens'), { childList: true, subtree: true });
    eye.observe(document.getElementById('battle'), { attributes: true, attributeFilter: ['hidden'] });
    eye.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    // the view goes under the ice or comes up again (render/layers.js)
    addEventListener('layer', scene);
    // a button that caused no sound of its own gives a soft knock
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b) { const t = Date.now(); setTimeout(() => { if (last.t < t) play(b.getAttribute('aria-disabled') === 'true' ? 'refuse' : 'tap'); }, 30); } }, true);
  }
  return { play, scene: sceneNow, listen, battle };
})();
