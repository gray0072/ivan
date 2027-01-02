'use strict';

// Starglass — the title (difficulty, new game, go on), the briefing of a mission, the pause, the saved games, the instructions,
// The campaign's own screen is ui/campaign.js. Used by game.js, ui/play.js, ui/hud.js.

const StartScreen = {
  open() { this.scene(); UI.open('title'); },
  // it stays behind the briefing and the other windows until a mission is on
  scene() {
    let cv = document.getElementById('backdrop');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'backdrop'; document.body.prepend(cv); addEventListener('resize', () => { if (!Play.on) this.paint(document.getElementById('backdrop')); }); }
    this.paint(cv);
  },
  // the plateau with its lamps lit
  paint(cv) {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, window.devicePixelRatio || 1);
    if (!w) return;
    cv.width = w * k; cv.height = h * k;
    const g = cv.getContext('2d');
    g.scale(k, k);
    CastleScene.draw(g, w, h, { hall1: true, home1: true, home2: true, tavern: true, tower1: true, tower2: true, forge: true, home4: true, home6: true }, { phase: 'dusk' });
  },
  touch: () => matchMedia('(pointer: coarse)').matches,
  // a phone fills the screen; an iPhone cannot, the game runs in the window
  fullscreen() {
    if (!this.touch() || document.fullscreenElement) return;
    const n = document.documentElement, f = n.requestFullscreen || n.webkitRequestFullscreen;
    try { const p = f && f.call(n, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed: play on */ }
  },
  sound: () => '<button type="button" class="btn" data-do="sound" aria-pressed="' + Settings.sound() + '">' + UiParts.icon(Settings.sound() ? 'sound' : 'mute') + '<span>' + esc(tr(Settings.sound() ? 'Sound: On' : 'Sound: Off')) + '</span></button>' +
    '<button type="button" class="btn" data-do="music" aria-pressed="' + !!Settings.get('music') + '">' + UiParts.icon('music') + '<span>' + esc(tr(Settings.get('music') ? 'Music: On' : 'Music: Off')) + '</span></button>',
  levels() { const d = Settings.difficulty(); return '<div class="levels" role="group" aria-label="' + esc(tr('Difficulty')) + '">' + Object.keys(DIFFICULTY).map((k) => '<button type="button" data-do="level" data-id="' + k + '" aria-pressed="' + (k === d) + '">' + esc(trIn('difficulty', DIFFICULTY[k].name)) + '</button>').join('') + '</div>'; },
  when(t) { const d = new Date(t); return d.toLocaleDateString(I18N.lang) + ' ' + d.toLocaleTimeString(I18N.lang, { hour: '2-digit', minute: '2-digit', hour12: false }); },
  about: (m) => tr('{mission}, day {day}, {level}', { mission: tr(MISSIONS[m.mission] ? MISSIONS[m.mission].name : m.mission), day: m.day, level: trIn('difficulty', DIFFICULTY[m.difficulty].name) }),
  on: { sound() { Settings.setSound(!Settings.sound()); }, music() { const on = !Settings.get('music'); Settings.set('music', on); AudioEngine.setMusic(on); } }
};

UI.def('title', {
  cls: 'title', must: true,
  html() {
    const last = Campaign.running(), saved = Save.list().length, d = Settings.difficulty(), won = Campaign.data().missions, lit = Object.keys(won).length, next = !last && lit && !Campaign.won(Campaign.current()) ? Campaign.current() : null, first = last || next;
    return '<div class="front"><h1>' + esc(tr('Starglass')) + '</h1><p class="motto">' + esc(tr('Somebody stopped the sky. Light the first lamp.')) + '</p>' +
      StartScreen.levels() +
      '<p class="muted">' + esc(tr({ easy: 'More to begin with, weaker guards, a slow Regent.', medium: 'An even match.', hard: 'Little to begin with, and he comes early.' }[d])) + '</p>' +
      '<div class="go">' + (last ? UiParts.btn('<b>' + esc(tr('Continue')) + '</b><small>' + esc(StartScreen.about(last)) + '</small>', 'last', { cls: 'main', safe: true }) : '') + (next ? UiParts.btn('<b>' + esc(tr('Next mission')) + '</b><small>' + esc(tr(MISSIONS[next].name)) + '</small>', 'next', { id: next, cls: 'main', safe: true }) : '') + (lit ? UiParts.btn('<b>' + esc(tr('Missions')) + '</b><small>' + esc(tr('{n} lamp lit|{n} lamps lit', { n: lit })) + '</small>', 'missions', { cls: first ? '' : 'main', safe: !first }) : UiParts.btn('<b>' + esc(tr('New game')) + '</b>', 'fresh', { cls: last ? '' : 'main', safe: !last })) + '</div>' +
      '<div class="go">' + (saved ? UiParts.btn(esc(tr('Saved games')), 'saves') : '') + UiParts.btn(esc(tr('How to play')), 'help') + StartScreen.sound() + '<span class="langPick"></span></div></div>';
  },
  drawn() { I18N.buildPickers(); },
  on: { ...StartScreen.on,
    level(d) { Settings.setDifficulty(d.id); },
    last() { StartScreen.fullscreen(); const r = Play.load(Campaign.running().slot); if (!r.ok) UI.toast(UiParts.say(r), 'no'); return false; },
    fresh() { StartScreen.fullscreen(); UI.open('briefing', { mission: CAMPAIGN[0] }); return false; },
    next(d) { StartScreen.fullscreen(); Campaign.brief(d.id); return false; },
    missions() { StartScreen.fullscreen(); UI.open('campaign', { pick: Campaign.current() }); return false; },
    saves() { UI.open('saves', { load: true }); return false; },
    help() { UI.open('help'); return false; }
  }
});

UI.def('briefing', {
  title: (a) => tr(MISSIONS[a.mission].name), cls: 'brief',
  html(a) {
    const M = MISSIONS[a.mission], his = M.things.filter((t) => t.t === 'castle' && (t.owner || t.side) === 'regent').map((t) => tr(t.name)), par = M.par || [28, 40];
    return '<p class="tale">' + esc(tr(M.brief || '')) + '</p><div class="aim"><b>' + esc(tr('Your aim')) + '</b><p>' + esc(his.length > 1 ? tr('Take every castle of the Regent: {name}. Do not lose your own.', { name: his.join(', ') }) : tr('Take {name}, the castle of the Regent. Do not lose your own.', { name: his[0] })) + '</p></div>' +
      '<div class="aim"><b>' + esc((M.skyFirst || {})[Settings.difficulty()] ? tr('The sky of each week after the first') : tr('The sky of each week')) + '</b><p class="string">' + M.sky.map((p) => '<i class="' + p + '" title="' + esc(tr(PHASES[p].name)) + '">' + UiParts.icon(p) + '</i>').join('') + '</p></div>' +
      '<div class="aim"><b>' + UiParts.lamps(3) + '</b><p>' + esc(tr('Win by day {n}.', { n: par[0] })) + '</p></div>' + CampaignPack.line(a.mission) +
      '<div class="foot">' + StartScreen.levels() + UiParts.btn(esc(tr('Back')), 'close') + UiParts.btn(esc(tr('Begin')), 'begin', { cls: 'main', safe: true }) + '</div>';
  },
  on: { level(d) { Settings.setDifficulty(d.id); }, pack(d, a) { return CampaignPack.choose(a.mission); }, begin(d, a) { Play.start({ mission: a.mission, difficulty: Settings.difficulty(), carry: Campaign.carry(a.mission) }); return false; } }
});

UI.def('pause', {
  title: () => tr(MISSIONS[G.mission].name) + ' · ' + tr('Day {n}', { n: G.day }), cls: 'small',
  html() {
    const his = G.castles.filter((c) => c.side === 'regent').map((c) => tr(c.name));
    return '<p>' + esc(tr('Your aim: take {name}.', { name: his.join(', ') })) + '</p><div class="menu">' + UiParts.btn(esc(tr('Go on')), 'close', { cls: 'main', safe: true }) + UiParts.btn(esc(tr('How to play')), 'help') + UiParts.btn(esc(tr('Save the game')), 'save') + UiParts.btn(esc(tr('Load a game')), 'load') +
      StartScreen.sound() + '<button type="button" class="btn" data-do="hints" aria-pressed="' + Settings.get('hints') + '">' + UiParts.icon('hint') + '<span>' + esc(tr(Settings.get('hints') ? 'Hints: On' : 'Hints: Off')) + '</span></button>' +
      UiParts.btn(esc(tr('Start again')), 'again') + UiParts.btn(esc(tr('To the title')), 'title') + '</div><span class="langPick"></span>';
  },
  drawn() { I18N.buildPickers(); },
  on: { ...StartScreen.on,
    save() { UI.open('saves', { load: false }); return false; }, load() { UI.open('saves', { load: true }); return false; }, help() { UI.open('help'); return false; },
    hints() { Settings.set('hints', !Settings.get('hints')); },
    again() { UI.open('sure', { text: 'The mission begins again on day 1. The automatic saves of this game are written over.', yes: 'Begin again' }).then((y) => { if (y === 'yes') Play.start({ mission: G.mission, difficulty: G.difficulty, carry: Campaign.carry(G.mission) }); }); return false; },
    title() { if (Play.busy) return false; Save.write('day'); Play.leave(); return false; }
  }
});
UI.def('sure', {
  title: () => tr('Are you sure?'), cls: 'small',
  html: (a) => '<p>' + esc(tr(a.text, a.params)) + '</p><div class="foot">' + UiParts.btn(esc(tr(a.yes)), 'close', { data: { result: 'yes' }, spend: true }) + UiParts.btn(esc(tr('No, keep it')), 'close', { safe: true, cls: 'main' }) + '</div>'
});

UI.def('saves', {
  title: (a) => tr(a.load ? 'Load a game' : 'Save the game'), cls: 'small',
  html(a) {
    const all = Object.fromEntries(Save.list().map((m) => [m.slot, m])), own = Array.from({ length: SAVE_SLOTS }, (_, i) => 'own' + (i + 1)), slots = a.load ? ['day', 'week', ...own].filter((s) => all[s]) : own;
    const name = (s) => s === 'day' ? tr('The last day') : s === 'week' ? tr('Start of the week') : tr('Place {n}', { n: s.slice(3) }), close = '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
    if (!slots.length) return '<p>' + esc(tr('No game is saved yet.')) + '</p>' + close;
    return '<ul class="list">' + slots.map((s) => '<li><p><b>' + esc(name(s)) + '</b><small>' + esc(all[s] ? StartScreen.about(all[s]) + ' · ' + StartScreen.when(all[s].at) : tr('empty')) + '</small></p>' + (a.load ? UiParts.btn(esc(tr('Load')), 'load', { id: s, cls: 'main' }) : UiParts.btn(esc(tr(all[s] ? 'Write over' : 'Save here')), 'save', { id: s, spend: true })) + '</li>').join('') + '</ul>' + close;
  },
  on: {
    save(d) { const r = Save.write(d.id); UI.toast(r.ok ? tr('Saved.') : UiParts.say(r), r.ok ? 'good' : 'no'); },
    load(d) { const r = Play.load(d.id); if (!r.ok) { UI.toast(UiParts.say(r), 'no'); return true; } return false; }
  }
});

UI.def('help', {
  title: () => tr('How to play'), cls: 'help',
  html() {
    const t = StartScreen.touch(), row = (a, b) => '<tr><td>' + esc(tr(a)) + '</td><td>' + esc(tr(b)) + '</td></tr>';
    return '<div class="scroll" data-scroll="help"><p>' + esc(tr('Walk with your heroes, light workings, build one thing a day in the castle, hire creatures and take the castles of the Regent. When the oil of the day is used up, end the day.')) + '</p><table class="sheet">' +
      (t ? row('Walk', 'Tap a place, tap it again to go') + row('Look around', 'Drag; two fingers zoom') + row('What is it?', 'Hold a finger on it')
        : row('Walk', 'Click a place, click it again to go') + row('Look around', 'Drag, the arrow keys or the round lens; the wheel zooms') + row('What is it?', 'Right click') + row('Next hero, castle', 'H, C') + row('End the day', 'E') + (World.depth > 1 && Play.on ? row('Above, under the ice', 'L') : '') + row('Menu, close', 'Esc')) + '</table></div>' +
      '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
});
