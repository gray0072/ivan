'use strict';

// Starglass — before and after a battle: the forecast with its choice (leave, quick, by hand, talk), the battle screen, the result
// of a quick one. A quick battle is fought on a copy: until the player accepts the result nothing has happened, so he may still
// fight it by hand where the difficulty allows it. Used by ui/play.js.
//   FightFlow.attack(hero, F) → done · FightFlow.defend(F) → the result for the Regent's day (it.next(result))

const FightFlow = (() => {
  const byHand = () => typeof BattleView !== 'undefined' && typeof Battle.active === 'function';
  const again = () => byHand() && DIFFICULTY[G.difficulty].undo > 0;

  function battle(B) {
    return new Promise((done) => {
      MapView.stop();
      document.getElementById('hud').hidden = true;
      const root = document.getElementById('battle');
      root.hidden = false;
      BattleView.open(B, (R) => { root.hidden = true; document.getElementById('hud').hidden = false; MapView.start(); done(R); }, { undo: DIFFICULTY[G.difficulty].undo });
    });
  }
  // plays the fight one way or the other → the result of Battle.done
  async function play(F, how) {
    const none = Army.isEmpty(F.att.army) ? 'def' : Army.isEmpty(F.def.army) ? 'att' : null;
    if (none) { F.style = { att: 'front', def: 'front' }; return { winner: none, left: { att: F.att.army, def: F.def.army }, lost: { att: [], def: [] } }; }
    const B = Fights.begin(F);
    if (how === 'hand') return battle(B);
    const R = Battle.auto(deepCopy(B)), side = F.att.side === 'you' ? 'att' : 'def';
    GameEvents.emit('battle', { e: 'done', winner: R.winner });      // the result is on the screen now: its sound too
    const a = await UI.open('fought', { F, R, side, redo: again() });
    F.told = a !== 'hand';           // the window has said what the hero has learned
    return a === 'hand' ? battle(B) : R;
  }

  async function attack(h, F) {
    const guard = F.kind === 'guards' ? G.objects[F.target] : null;
    for (;;) {
      const a = await UI.open('fight', { F, hero: h.id, hand: byHand() });
      if (a === 'talk') {
        const r = Fights.accept(h, guard);
        if (!r.ok) { UI.toast(UiParts.say(r), 'no'); continue; }
        UI.toast(tr(r.talk.t === 'join' ? 'They march with you now.' : 'They pack up and go home.'), 'good');
        return;
      }
      if (a !== 'quick' && a !== 'hand') return;
      const had = UiGear.all(h), done = Fights.finish(F, await play(F, a));
      Play.sync();
      if (done.won) {
        { const list = UiGear.all(h).filter((id) => !had.includes(id) && !(done.visit && done.visit.got && done.visit.got.artifact === id)); if (list.length) await UI.open('spoils', { list, hero: h.id }); }      // his gear is the winner's now
        if (!F.told) UI.toast(tr('+{n} experience', { n: fmtNum(done.xp) }), 'good');
        if (done.captured) UI.toast(tr('{name} is yours. Its windows light up.', { name: tr(World.castle(done.captured).name) }), 'good');
        if (done.visit && World.hero(h.id)) await Play.visited(h, F.target, done.visit, guard && guard.t);
      } else UI.toast(tr('{name} is beaten and waits in a tavern.', { name: UiParts.name(h) }), 'no');
      return;
    }
  }
  async function defend(F) {
    const a = await UI.open('fight', { F, defend: true, hand: byHand() });
    return play(F, a === 'hand' ? 'hand' : 'quick');
  }
  return { attack, defend };
})();

UI.def('fight', {
  title(a) {
    if (a.F.kind === 'gate') return UiSiege.title(a.F, a.defend);
    const F = a.F, o = F.kind === 'guards' ? G.objects[F.target] : F.kind === 'castle' ? World.castle(F.target) : World.hero(F.target);
    return a.defend ? tr('{name} attacks', { name: UiParts.name(World.hero(F.hero)) }) : UiThing.name(o);
  },
  // no way out by a tap beside the window when the Regent attacks
  cls: 'fight', get must() { return !!(UI.args && UI.args.defend); },
  html(a) {
    const F = a.F, say = F.say || { word: 'fair', lossShare: 0.5 }, foeSide = a.defend ? F.att : F.def, own = a.defend ? F.def : F.att, o = F.kind === 'guards' ? G.objects[F.target] : null;
    const v = o ? Fights.look(World.hero(F.hero), o) : null;
    const camp = (S, exact) => '<div class="camp">' + (S.hero ? '<span>' + UiParts.hero(S.hero.who, 52, 52) + '<small>' + esc(tr('level {n}', { n: S.hero.level })) + '</small></span>' : '') + S.army.filter(Boolean).map((s) => '<span>' + UiParts.unit(s.u, 52, 52) + '<small>' + (exact ? fmtStack(s.n) : esc(tr(UNITS[s.u].name))) + '</small></span>').join('') + '</div>';
    const T = F.talk && !a.defend ? F.talk : null, short = T && T.t === 'join' ? Economy.short('you', { gold: T.price }) : null;
    const word = a.defend ? { easy: 'hopeless', fair: 'hard', hard: 'fair', hopeless: 'easy' }[say.word] : say.word;
    return '<div class="forecast"><span class="odds ' + word + '">' + esc(tr(UiThing.ODDS[word])) + '</span>' + (!a.defend && word !== 'hopeless' ? '<p>' + esc(Math.round(say.lossShare * 100) ? tr('You would lose about {n} % of the army.', { n: Math.round(say.lossShare * 100) }) : tr('You would lose hardly anybody.')) + '</p>' : a.defend ? '' : '<p>' + esc(tr('Come back stronger: this army would be lost.')) + '</p>') + '</div>' +
      '<div class="sides"><div><h3>' + esc(tr('Yours')) + '</h3>' + camp(own, true) + '</div><div><h3>' + esc(v ? tr('Theirs: {word}', { word: tr(v.word) }) : tr('Theirs')) + '</h3>' + camp(foeSide, !v || v.exact) + '</div></div>' +
      (F.kind === 'gate' ? UiSiege.at(F) : '') +
      '<p class="muted">' + esc(tr(PHASES[F.phase].name) + '. ' + tr(PHASES[F.phase].text)) + (F.def.castle && F.def.castle.walls ? ' · ' + esc(tr('Walls of level {n}', { n: F.def.castle.walls })) : '') + '</p>' +
      (T ? '<div class="talk"><p>' + esc(T.t === 'join' ? tr('They have seen your army and would rather join it.') : tr('They have seen your army and would rather go home.')) + '</p>' + UiParts.btn(esc(tr(T.t === 'join' ? 'Take them along' : 'Let them go')) + (T.t === 'join' ? ' ' + UiParts.cost({ gold: T.price }) : ''), 'close', { data: { result: 'talk' }, spend: true, why: short ? UiParts.say(Economy.refuse('you', short)) : T.t === 'join' && !T.room ? tr('The army is full: {n} stacks.', { n: ARMY_SLOTS }) : '' }) + '</div>' : '') +
      '<div class="foot">' + (a.defend ? '' : UiParts.btn(esc(tr('Turn back')), 'close', { data: { result: 'leave' }, safe: true })) + UiParts.btn(esc(tr('Quick result')), 'close', { data: { result: 'quick' }, spend: true, cls: a.hand ? '' : 'main' }) + (a.hand ? UiParts.btn(esc(tr('Lead the fight')), 'close', { data: { result: 'hand' }, spend: true, cls: 'main' }) : '') + '</div>';
  }
});

UI.def('fought', {
  title: (a) => (a.F.kind === 'gate' ? UiSiege.after(a.F, a.R, a.side).title : tr(a.R.winner === a.side ? 'The field is yours' : 'The field is lost')), must: true, cls: 'fight',
  html(a) {
    const foe = a.side === 'att' ? 'def' : 'att', h = a.R.winner === a.side && World.hero(a.side === 'att' ? a.F.hero : a.F.kind === 'castle' ? World.castle(a.F.target).guest : a.F.target);
    const list = (l) => '<div class="camp">' + (l.length ? l.map((s) => '<span>' + UiParts.unit(s.u, 52, 52) + '<small>−' + fmtStack(s.n) + '</small></span>').join('') : '<p class="muted">' + esc(tr('Nobody')) + '</p>') + '</div>';
    return (h ? UiParts.gain(h, Heroes.worthXp(h, Army.hp(a.R.lost[foe]) * XP_PER_HP)) : '') + '<div class="sides"><div><h3>' + esc(tr('Your losses')) + '</h3>' + list(a.R.lost[a.side]) + '</div><div><h3>' + esc(tr('Their losses')) + '</h3>' + list(a.R.lost[foe]) + '</div></div>' +
      (a.F.kind === 'gate' ? '<p>' + esc(UiSiege.after(a.F, a.R, a.side).text) + '</p>' : '') +
      (a.redo ? '<p class="muted">' + esc(tr('Nothing is settled yet: you may still lead this fight yourself.')) + '</p>' : '') +
      '<div class="foot">' + (a.redo ? UiParts.btn(esc(tr('Lead it myself')), 'close', { data: { result: 'hand' } }) : '') + UiParts.btn(esc(tr('Continue')), 'close', { data: { result: 'ok' }, safe: true, cls: 'main' }) + '</div>';
  }
});
