'use strict';

// Starglass — the campaign: what is remembered of the missions won (Campaign) and its screen, the stopped sky as a dial: ten lamps on the
// rim, one for each mission, a hand that stands at the first one not won yet. Beside it the chosen mission, the best result, and what Ilva
// takes along (sim/carry.js; the window `pack` changes it). Used by ui/start.js, ui/play.js, ui/dialogs.js.
//   Campaign.running() → the save to go on with, or null · brief(id) opens the card of a mission
//   Campaign.open(id) → is a mission open to the player · next(id) → the released mission after it, or null · carry(id) → for Turn.newGame

const Campaign = {
  data() { const d = Store.getJSON(STORE_KEYS.campaign, null); return { ...d, missions: (d && d.missions) || {}, take: (d && d.take) || {} }; },
  // a win: lamps and days of the best game; Ilva as she was in the game that brought her furthest
  record(r) {
    if (r.over !== 'won' || r.cheated) return;
    const d = this.data(), old = d.missions[G.mission] || {}, h = G.heroes.find((k) => k.who === 'ilva' && k.side === 'you') || G.tavern.out.find((k) => k.who === 'ilva');
    const now = h ? Carry.of(h) : null, ilva = !old.ilva || (now && now.xp >= old.ilva.xp) ? now : old.ilva;
    d.missions[G.mission] = { ...old, lamps: Math.max(old.lamps || 0, r.lamps), day: Math.min(old.day || Infinity, r.day), difficulty: G.difficulty, ilva };
    if (ilva === now) delete d.take[this.next(G.mission)];
    Store.setJSON(STORE_KEYS.campaign, d);
  },
  won(id) { return this.data().missions[id] || null; },
  before(id) { return CAMPAIGN[CAMPAIGN.indexOf(id) - 1] || null; },
  next(id) { const n = CAMPAIGN[CAMPAIGN.indexOf(id) + 1]; return RELEASED.includes(n) ? n : null; },
  open(id) { return RELEASED.includes(id) && (id === CAMPAIGN[0] || !!this.won(this.before(id)) || !!this.won(id)); },
  // the first mission that is open and not won, else the last one
  current() { return RELEASED.find((id) => this.open(id) && !this.won(id)) || RELEASED[RELEASED.length - 1]; },
  // the game to go on with: the newest save, unless its mission is won. A save older than the mark `won` has no seed: the record tells
  running() { const m = Save.list()[0]; return m && !m.won && (m.seed !== undefined || !this.won(m.mission)) ? m : null; },
  // the card of a mission, over the campaign: Back leads there
  brief(id) { UI.open('campaign', { pick: id }); UI.open('briefing', { mission: id }); },
  started() { return Object.keys(this.data().missions).length > 0; },
  // Ilva at the end of the mission before; null = nothing to take along
  kept(id) { const b = this.before(id), w = b && this.won(b); return (w && w.ilva) || null; },
  take(id) { const k = this.kept(id); return k ? this.data().take[id] || Carry.first(k) : null; },
  setTake(id, t) { const d = this.data(); d.take[id] = t; Store.setJSON(STORE_KEYS.campaign, d); },
  carry(id) { const k = this.kept(id); return k ? Carry.pack(k, id, this.take(id)) : null; }
};

// ---- the picture: a dial of the sky that somebody has stopped ----
const SkyDial = (() => {
  const N = CAMPAIGN.length, FROM = -0.62 * Math.PI, STEP = 2 * Math.PI / N;
  const angle = (i) => FROM + i * STEP;
  const place = (i, s) => { const a = angle(i), r = s * 0.385; return [s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r]; };
  function lamp(g, x, y, r, state) {
    if (state === 'dark') { g.fillStyle = '#4a4f78'; g.beginPath(); g.arc(x, y, r * 0.26, 0, 7); g.fill(); return; }
    if (state === 'lit') { const w = g.createRadialGradient(x, y, 0, x, y, r * 2.3); w.addColorStop(0, 'rgba(255,205,120,.8)'); w.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = w; g.beginPath(); g.arc(x, y, r * 2.3, 0, 7); g.fill(); }
    // a lantern: a cap, a belly of glass, a foot
    g.strokeStyle = '#c99a58'; g.lineWidth = Math.max(1.4, r * 0.12); g.fillStyle = state === 'lit' ? '#ffd890' : '#262d57';
    g.beginPath(); g.moveTo(x - r * 0.42, y - r * 0.6); g.bezierCurveTo(x - r * 0.95, y - r * 0.2, x - r * 0.85, y + r * 0.55, x - r * 0.4, y + r * 0.72); g.lineTo(x + r * 0.4, y + r * 0.72); g.bezierCurveTo(x + r * 0.85, y + r * 0.55, x + r * 0.95, y - r * 0.2, x + r * 0.42, y - r * 0.6); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - r * 0.52, y - r * 0.6); g.lineTo(x + r * 0.52, y - r * 0.6); g.lineTo(x, y - r * 1.02); g.closePath(); g.fillStyle = '#c99a58'; g.fill();
    if (state === 'lit') { g.fillStyle = '#fff6dc'; g.beginPath(); g.moveTo(x, y - r * 0.36); g.quadraticCurveTo(x + r * 0.4, y + r * 0.2, x, y + r * 0.46); g.quadraticCurveTo(x - r * 0.4, y + r * 0.2, x, y - r * 0.36); g.fill(); }
  }
  // states: per mission 'lit' | 'open' | 'shut' | 'dark'; pick = the chosen one, hand = where the hand stands
  function draw(g, s, states, pick, hand) {
    const c = s / 2, R = s * 0.485, sky = g.createRadialGradient(c * 0.8, c * 0.7, s * 0.05, c, c, R);
    sky.addColorStop(0, '#4c4a86'); sky.addColorStop(0.6, '#2b2f60'); sky.addColorStop(1, '#1a2046');
    g.fillStyle = sky; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
    // stars that stand still: short trails that break off
    for (let i = 0; i < 46; i++) { const a = hash2(i, 3) * 6.283, r = R * (0.12 + 0.56 * Math.sqrt(hash2(i, 8))), l = 0.05 + 0.16 * hash2(i, 5); g.strokeStyle = 'rgba(214,220,255,' + (0.16 + 0.4 * hash2(i, 9)).toFixed(2) + ')'; g.lineWidth = 0.7 + hash2(i, 11); g.lineCap = 'round'; g.beginPath(); g.arc(c, c, r, a, a + l); g.stroke(); }
    // the part of the rim that is lit already
    g.lineWidth = Math.max(2, s * 0.008); g.strokeStyle = 'rgba(185,141,79,.55)'; g.beginPath(); g.arc(c, c, s * 0.385, 0, 7); g.stroke();
    const lit = states.lastIndexOf('lit'); if (lit > 0) { g.strokeStyle = '#ffc76b'; g.beginPath(); g.arc(c, c, s * 0.385, angle(0), angle(lit)); g.stroke(); }
    g.strokeStyle = '#b98d4f'; g.lineWidth = Math.max(2, s * 0.011); g.beginPath(); g.arc(c, c, R, 0, 7); g.stroke();
    // the hand with a counterweight, and the plateau with its tower in the middle
    const a = angle(hand), ex = Math.cos(a), ey = Math.sin(a); g.strokeStyle = '#d9b27a'; g.lineWidth = s * 0.016; g.beginPath(); g.moveTo(c - ex * s * 0.09, c - ey * s * 0.09); g.lineTo(c + ex * s * 0.27, c + ey * s * 0.27); g.stroke(); g.fillStyle = '#d9b27a'; g.beginPath(); g.arc(c - ex * s * 0.1, c - ey * s * 0.1, s * 0.023, 0, 7); g.fill();
    g.fillStyle = '#ffd890'; g.beginPath(); g.moveTo(c + ex * s * 0.31, c + ey * s * 0.31); g.lineTo(c + ex * s * 0.262 - ey * s * 0.02, c + ey * s * 0.262 + ex * s * 0.02); g.lineTo(c + ex * s * 0.262 + ey * s * 0.02, c + ey * s * 0.262 - ex * s * 0.02); g.fill();
    g.fillStyle = '#20264a'; g.strokeStyle = '#b98d4f'; g.lineWidth = s * 0.007; g.beginPath(); g.arc(c, c, s * 0.052, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffc76b'; g.beginPath(); g.arc(c, c, s * 0.017, 0, 7); g.fill();
    states.forEach((st, i) => { const [x, y] = place(i, s), r = s * 0.05; if (i === pick) { g.strokeStyle = '#f3e9d6'; g.lineWidth = Math.max(2, s * 0.008); g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.stroke(); } lamp(g, x, y, r, st); });
  }
  return { draw, place };
})();

// what Ilva takes along: whole on the campaign, one line on the card of the mission
const CampaignPack = {
  line(id) {
    const c = Campaign.carry(id), k = Campaign.kept(id);
    if (!c) return '';
    return '<div class="aim"><b>' + esc(tr('Ilva takes along')) + '</b><p>' + esc([tr('level {n}', { n: c.level })].concat(c.spells.length ? tr('{n} spell|{n} spells', { n: c.spells.length }) : [], c.piece ? tr(ARTIFACTS[c.piece].name) : []).join(' · ')) + '</p>' +
      (this.more(k) ? UiParts.btn(esc(tr('Choose')), 'pack') : '') + '</div>';
  },
  // is there more than she can carry
  more: (k) => k.spells.length > CARRY.spells || k.gear.length > 1,
  choose(id) { UI.open('pack', { mission: id, take: deepCopy(Campaign.take(id)) }); return false; },
  html(id) {
    const k = Campaign.kept(id);
    if (!k) return '';
    const c = Campaign.carry(id), cap = Carry.cap(id);
    return '<div class="along">' + UiParts.hero('ilva', 56, 56) + '<div><p><b>' + esc(tr('Ilva takes along')) + '</b></p><p>' + esc(tr('level {n}', { n: c.level })) + (k.level > cap ? ' <small>' + esc(tr('she had {n}, this mission begins with {cap} at most', { n: k.level, cap })) + '</small>' : '') + '</p>' +
      (c.spells.length || c.piece ? '<p>' + c.spells.map((s) => '<span class="tag">' + esc(tr(SPELLS[s].name)) + '</span>').join('') + (c.piece ? '<span class="tag gear">' + UiGear.pic(c.piece, 34) + esc(tr(ARTIFACTS[c.piece].name)) + '</span>' : '') + '</p>' : '') + '</div>' +
      (this.more(k) ? UiParts.btn(esc(tr('Choose')), 'pack') : '') + '</div>';
  }
};

UI.def('campaign', {
  title: () => tr('The stopped sky'), cls: 'campaign',
  html(a) {
    if (!Campaign.open(a.pick)) a.pick = Campaign.current();
    const id = a.pick, i = CAMPAIGN.indexOf(id), M = MISSIONS[id], best = Campaign.won(id), left = CAMPAIGN.length - RELEASED.length, shut = RELEASED.find((m) => !Campaign.open(m));
    // a lamp of the dial is a button; the picture lies under them
    const lamps = RELEASED.filter((m) => Campaign.open(m)).map((m) => { const [x, y] = SkyDial.place(CAMPAIGN.indexOf(m), 100); return '<button type="button" class="star" data-do="pick" data-id="' + m + '" data-x="' + x.toFixed(2) + '" data-y="' + y.toFixed(2) + '" aria-pressed="' + (m === id) + '" aria-label="' + esc(tr(MISSIONS[m].name)) + '"></button>'; }).join('');
    return '<div class="dial"><canvas></canvas>' + lamps + '</div><div class="scroll" data-scroll="campaign"><small>' + esc(tr('Mission {n} of {all}', { n: i + 1, all: CAMPAIGN.length })) + '</small><h3 class="big">' + esc(tr(M.name)) + '</h3>' +
      '<div class="go">' + UiParts.btn(esc(tr(best ? 'Play again' : 'To the mission')), 'play', { cls: 'main', safe: true }) + (Campaign.started() ? Shelf.button(null) : '') + '</div>' +
      (best ? '<p>' + UiParts.lamps(best.lamps) + ' ' + esc(tr('Best: day {n}', { n: best.day })) + '</p>' : '') + CampaignPack.html(id) +
      '<ul class="later">' + (shut ? '<li>' + esc(tr('{name}: after {need}', { name: tr(MISSIONS[shut].name), need: tr(MISSIONS[Campaign.before(shut)].name) })) + '</li>' : '') + (left ? '<li>' + esc(tr('{n} more mission is being built.|{n} more missions are being built.', { n: left })) + '</li>' : '') + '</ul></div>';
  },
  drawn(win, a) {
    const box = win.querySelector('.dial'), cv = box.querySelector('canvas'), s = box.clientWidth, k = Math.min(2, window.devicePixelRatio || 1);
    for (const b of box.querySelectorAll('.star')) { b.style.left = b.dataset.x + '%'; b.style.top = b.dataset.y + '%'; }
    if (!s) return;
    cv.width = cv.height = Math.round(s * k);
    const g = cv.getContext('2d'); g.scale(k, k);
    SkyDial.draw(g, s, CAMPAIGN.map((m) => (Campaign.won(m) ? 'lit' : Campaign.open(m) ? 'open' : RELEASED.includes(m) ? 'shut' : 'dark')), CAMPAIGN.indexOf(a.pick), CAMPAIGN.indexOf(Campaign.current()));
  },
  on: {
    pick(d, a) { a.pick = d.id; }, shelf(d, a) { UI.open('shelf', { now: a.pick }); return false; },
    pack(d, a) { return CampaignPack.choose(a.pick); },
    play(d, a) { StartScreen.fullscreen(); UI.open('briefing', { mission: a.pick }); return false; }
  }
});

// ---- the satchel: up to six spells and one piece of gear ----
UI.def('pack', {
  title: () => tr('What goes into the satchel?'), cls: 'wide',
  html(a) {
    const k = Campaign.kept(a.mission), n = a.take.spells.length;
    const card = (what, id, on, name, text) => '<button type="button" class="pick' + (what === 'piece' ? ' with' : '') + '" data-do="' + what + '" data-id="' + id + '" aria-pressed="' + on + '">' + (what === 'piece' ? UiGear.pic(id, 56) : '') + '<b>' + esc(name) + '</b><small>' + esc(text) + '</small></button>';
    return '<div class="scroll" data-scroll="pack">' + (k.spells.length ? '<h3>' + esc(tr('Spells: {n} of {all}', { n, all: Math.min(CARRY.spells, k.spells.length) })) + '</h3><div class="picks three">' + k.spells.map((s) => card('spell', s, a.take.spells.includes(s), tr(SPELLS[s].name), HeroText.spell(s, null))).join('') + '</div>' : '') +
      (k.gear.length ? '<h3>' + esc(tr('One piece of gear')) + '</h3><div class="picks three">' + k.gear.map((g) => card('piece', g, a.take.piece === g, tr(ARTIFACTS[g].name), HeroText.bonus(g))).join('') + '</div>' : '') + '</div>' +
      '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true, cls: 'main' }) + '</div>';
  },
  on: {
    spell(d, a) {
      const t = a.take.spells, i = t.indexOf(d.id);
      if (i >= 0) t.splice(i, 1); else if (t.length < CARRY.spells) t.push(d.id); else { UI.toast(tr('{n} spells fit in. Take one out first.', { n: CARRY.spells }), 'no'); return false; }
      Campaign.setTake(a.mission, a.take);
    },
    piece(d, a) { a.take.piece = a.take.piece === d.id ? null : d.id; Campaign.setTake(a.mission, a.take); }
  }
});
