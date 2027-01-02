'use strict';

// Hill Courier — scouting: before a delivery the player sees the whole road from the side with its surfaces, the place of the last
// failure, how steep the steepest hill is, the cargo, the weather, the time for the star, and what somebody has to say about it. Never the answer. The main
// button starts with the machine as it is; the one before it leads to the garage, with a dot while something new waits there. Used by game.js (Flow.scout).

UI.define('scout', {
  html(id) {
    const d = Progress.get(id), t = Flow.track(id), r = REGIONS.find((x) => x.id === d.region) || REGIONS[0], b = STORY.before[d.n], last = Flow.lastFail(id);
    const done = Save.isDone(id), star = Flow.starTime(d);
    const mats = surfaces(t, d);
    return '<header class="bar">' + UI.btn('back', '', { glyph: 'map', title: tr('To the map') }) + '<h1><small>' + d.n + '</small> ' + esc(tr(d.name)) + '</h1><span class="grow"></span>' +
      UI.stars(Save.stars(id), 24) + '</header>' +
      '<div class="scoutBody"><div class="view"><canvas id="sCanvas"></canvas>' + (last ? '<p class="lastFail">' + Glyph.svg('none', 16) + esc(tr('Last time')) + ': ' + esc(tr(failText(last.cause, Flow.about(d), last.own).text, last.own)) + '</p>' : '') + '</div>' +
      '<div class="facts">' +
      '<div class="fact"><small>' + esc(tr('Cargo')) + '</small><div>' + UI.cargoIcons([...new Set(d.cargo)], 32) + '</div><b>' + esc(cargoText(d.cargo)) + '</b></div>' +
      '<div class="fact wayFact"><small>' + esc(tr('Road')) + '</small><div>' + mats.map((m) => '<span class="cg" title="' + esc(tr(SURFACE_TEXT[m] || m)) + '">' + Glyph.svg(m, 32) + '</span>').join('') + '</div><b>' + esc(tr('{n} m', { n: Math.round((t.finishX - t.startX) / 10) * 10 })) + '</b></div>' +
      '<div class="fact"><small>' + esc(tr('Weather')) + '</small><div>' + Glyph.svg(d.weather && Glyph.has(d.weather) ? d.weather : r.weather, 32) + '</div><b>' + esc(tr(r.weatherText)) + '</b></div>' +
      '<div class="fact"><small>' + esc(tr('Time for the star')) + '</small><div>' + Glyph.svg('clock', 32) + '</div><b>' + UI.time(star) + '</b></div>' +
      '</div>' + (b ? UI.say(b.who, tr(b.text)) : '') + '</div>' +
      '<footer class="acts">' + (done && STORY.letters[d.n] ? UI.btn('letter', tr('The letter'), { glyph: 'mail' }) : '') + '<span class="grow"></span>' +
      UI.btn('garage', tr('To the garage'), { cls: garageNews() ? 'has' : '', glyph: 'wrench' }) + UI.btn('go', tr('Start'), { cls: 'go', def: true, glyph: 'go' }) + '</footer>';
  },
  after(root, id) { this.paint(id); },
  paint(id) {
    const cv = document.getElementById('sCanvas'), t = Flow.track(id), last = Flow.lastFail(id);
    if (!cv) return;
    const { ctx, w, h } = fitCanvas(cv);
    ctx.clearRect(0, 0, w, h);
    const g = Build.geometry(Build.fix(Save.data.build, Save.data.parts)), kg = Math.round(g.mass + Progress.get(id).cargo.reduce((m, k) => m + CARGO[k].mass, 0));      // what the signs of the road say about the machine as it is
    const at = Draw.profile(ctx, t, { x: 0, y: 0, w, h }, { fail: last ? last.x : null, load: { ...g, kg } }), steep = Gauges.steepest(t);
    lowRoof(ctx, t, at, g);
    if (at && steep.deg >= Gauges.SIGN) Strip.steepSign(ctx, at.X(steep.x), at.Y(steep.x) - 4, steep.deg, 1.25, -34);
  },
  acts: {
    back() { Flow.map(); },
    garage() { Flow.garage(UI.arg); },
    go() { Flow.start(UI.arg); },
    letter() { const n = Progress.get(UI.arg).n; if (n === LAMP) showLetter(STORY.letters[n], tr('To the lighthouse'), () => UI.show('ending', 'again')); else if (n === SIGNED) showLetter(STORY.letters[n], tr('To the telescope'), () => UI.show('telescope')); else showLetter(STORY.letters[n]); }
  },
  key(e) { if (e.code === 'Escape') { Flow.map(); return true; } return false; },
  resize() { this.paint(UI.arg); }
});

// the last picture of the Moon once more (render/telescope.js), from the letter of No. 33; it starts from the beginning and stays as long as one likes
const SIGNED = 33;
UI.define('telescope', (() => {
  let t = 0;
  return {
    html() { t = 0; const l = STORY.letters[SIGNED]; return '<canvas id="endCv"></canvas><div class="endWords" id="endWords">' + Faces.svg(l.who, 68) + '<p>' + esc(tr(l.lines[1])) + '</p>' + UI.btn('map', tr('To the map'), { cls: 'go big', def: true, glyph: 'map' }) + '</div>'; },
    after() { Sound.play('win'); },
    frame(dt) {
      const cv = document.getElementById('endCv'); if (!cv) return;
      t += dt; Sprites.stamp++;
      const { ctx, w } = fitCanvas(cv);
      Telescope.scene(ctx, w, cv.offsetHeight - document.getElementById('endWords').offsetHeight, cv.width / w, t, t, Save.data.build || Build.default());
    },
    acts: { map() { Flow.map(); } },
    key(e) { if (e.code === 'Escape') { Flow.map(); return true; } return false; }
  };
})());

// the sign of a low way without a beam before it: how high it is, red when this machine is higher. at: { X, Y } of the picture; also on the garage's road (ui/garage.js)
function lowRoof(ctx, t, at, g, s = 1) {
  const l = Barriers.limits(t); if (!at || !l.roof) return;
  BarrierArt.tag(ctx, at.X(l.roofX), at.Y(l.roofX), { type: 'beam', h: l.roof }, s, 0, g.height > l.roof + Barriers.ROOF_GIVES, at.Y(l.roofX));
}

// something in the garage that the player has not seen yet: the garage itself (nothing was ever shaped), or a new part
const garageNews = () => !Save.data.seen.pull || Save.data.parts.some((p) => Save.data.seen['new.' + p]);

// the surfaces and special places of a road, the most common first
function surfaces(t, d) {
  const len = {}, p = t.profile;
  for (let i = 0; i < p.length - 1; i++) len[p[i][2]] = (len[p[i][2]] || 0) + p[i + 1][0] - p[i][0];
  const list = Object.keys(len).filter((m) => len[m] > 4 && Glyph.has(m)).sort((a, b) => len[b] - len[a]);
  if ((t.bridges || []).length) list.push('bridge');
  if ((t.zones || []).some((z) => z.type === 'water')) list.push('water');
  return [...new Set(list)].slice(0, 5);
}
// "2 × crate, anvil"
function cargoText(kinds) {
  const n = {};
  for (const k of kinds) n[k] = (n[k] || 0) + 1;
  return Object.keys(n).map((k) => tr(CARGO_TEXT[k] || k) + (n[k] > 1 ? ' × ' + n[k] : '')).join(', ');
}
