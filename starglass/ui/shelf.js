'use strict';

// Starglass — the shelf of the campaign: a board for each mission with its great lamp, everything that can be found there and everybody who can be
// freed or helped. What was found stands there with one line; what was not is a dark shape. Kept in the store `campaign` as
// shelf: { things: { artifact: 1 }, people: { id: 1 } }, written the moment something is found (never in a game with a cheat); the rules know nothing
// of it. The lamps and the people: data/shelf.js. Used by ui/campaign.js, ui/gear.js, ui/dialogs.js (the button and the window `shelf`).
//   Shelf.finds(mission) → artifacts that lie there · people(mission) · has(kind, id) · count(mission?) → { n, all } · button(mission?) · started()

const Shelf = (() => {
  const lands = {};
  // every artifact a mission names, wherever it stands in its data; a piece that lies in two missions stands on the board of the first
  function finds(m) {
    if (lands[m]) return lands[m];
    const out = [], before = new Set(CAMPAIGN.slice(0, Math.max(0, CAMPAIGN.indexOf(m))).flatMap((k) => finds(k)));
    (function walk(v) { if (!v || typeof v !== 'object') return; if (typeof v.artifact === 'string' && ARTIFACTS[v.artifact] && !before.has(v.artifact) && !out.includes(v.artifact)) out.push(v.artifact); for (const k in v) walk(v[k]); })(MISSIONS[m]);
    const worth = (id) => RANKS[ARTIFACTS[id].rank].worth;
    return (lands[m] = out.sort((a, b) => worth(a) - worth(b)));
  }
  const people = (m) => SHELF_PEOPLE.filter((p) => p.in === m);
  // the boards: every mission open to the player, and the one that is played
  const boards = () => CAMPAIGN.filter((m) => MISSIONS[m] && (Campaign.open(m) || (Play.on && G && G.mission === m)));

  // ── what is remembered; the gear of older records counts too ──
  function kept(d) {
    const s = d.shelf || {}, out = { things: { ...s.things }, people: { ...s.people } };
    for (const m in d.missions) for (const id of (d.missions[m].ilva && d.missions[m].ilva.gear) || []) out.things[id] = 1;
    return out;
  }
  function put(kind, ids) {
    const d = Campaign.data(), s = kept(d), fresh = ids.filter((id) => !s[kind][id]);
    if (!fresh.length) return;
    for (const id of fresh) s[kind][id] = 1;
    d.shelf = s; Store.setJSON(STORE_KEYS.campaign, d);
  }
  const live = () => Play.on && G && !G.cheated;
  // whatever his heroes hold has been found, whoever gave it
  const look = () => { if (live()) put('things', G.heroes.filter((h) => h.side === 'you').flatMap(UiGear.all).filter((id) => ARTIFACTS[id])); };
  const met = (id) => { if (live()) put('people', SHELF_PEOPLE.filter((p) => p.in === G.mission && p.by === id).map((p) => p.id)); };
  GameEvents.on('visited', (e) => { if (e.side === 'you') { look(); met(e.id); } });
  GameEvents.on('quest', (e) => { if (e.done) { met(e.id); look(); } });
  GameEvents.on('fightDone', look);

  const state = () => { const d = Campaign.data(); return { ...kept(d), lamps: d.missions }; };
  function count(m) {
    const s = state(); let n = 0, all = 0;
    for (const k of m ? [m] : boards()) { const a = finds(k), p = people(k); all += a.length + p.length; n += a.filter((id) => s.things[id]).length + p.filter((q) => s.people[q.id]).length; }
    return { n, all };
  }
  const SIGN = '<svg class="sign" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18M3 20h18M6 10V6h4v4M14 10a2.500 3 0 0 1 5 0M7 20l2-5 2 5M15 20v-4.500h3.500V20"/></svg>';
  function button(m = Play.on && G ? G.mission : null) { const c = count(m); return UiParts.btn(SIGN + '<span>' + esc(tr('The shelf')) + '</span><small>' + c.n + '/' + c.all + '</small>', 'shelf', { title: tr('{n} of {all} found', c) }); }
  return { finds, people, boards, state, count, button, look, started: () => count(null).n > 0 || Campaign.started() };
})();

UI.def('shelf', {
  title: () => tr('The shelf'), cls: 'shelf',
  head: () => { const c = Shelf.count(); return '<span class="tally">' + esc(tr('{n} of {all} found', c)) + '</span>'; },
  html(a) {
    const s = Shelf.state(), boards = Shelf.boards(), M = (m) => tr(MISSIONS[m].name);
    if (!a.pick) { const m = boards.includes(a.now) ? a.now : boards[boards.length - 1], id = Shelf.finds(m).filter((k) => s.things[k]).pop(); a.now = m; a.pick = id ? 'a:' + id : 'l:' + m; a.land = m; }
    const item = (key, m, on, name) => '<button type="button" class="item' + (on ? '' : ' dark') + '" data-do="pick" data-id="' + key + '" data-land="' + m + '" aria-pressed="' + (a.pick === key) + '" aria-label="' + esc(name) + '">' + UiGear.canvas(key, 0, 0, !on) + '</button>';
    const rows = boards.map((m) => {
      const c = Shelf.count(m), lit = !!s.lamps[m], L = SHELF_LAMPS[m];
      return '<section' + (m === a.now ? ' class="now"' : '') + '><h3><b>' + esc(M(m)) + '</b><span>' + c.n + '/' + c.all + '</span></h3><div class="board">' + (L ? item('l:' + m, m, lit, lit ? tr(L.name) : tr('A great lamp, still dark')) : '') +
        Shelf.finds(m).map((id) => item('a:' + id, m, s.things[id], s.things[id] ? tr(ARTIFACTS[id].name) : tr('Not found yet'))).join('') + Shelf.people(m).map((p) => item('p:' + p.id, m, s.people[p.id], s.people[p.id] ? tr(p.name) : tr('Somebody you have not met yet'))).join('') + '</div></section>';
    }).join('');
    return '<div class="scroll' + (boards.length < 3 ? ' few' : '') + '" data-scroll="shelf">' + rows + '</div><aside>' + this.card(a, s) + '</aside>';
  },
  card(a, s) {
    const kind = a.pick[0], id = a.pick.slice(2), land = { name: tr(MISSIONS[a.land].name) };
    const tell = (on, pic, name, text, more = '') => (on ? pic : UiGear.canvas(a.pick, 0, 0, true).replace('class="pic"', 'class="pic big"')) + '<p><b>' + esc(name) + '</b></p><p class="' + (on ? 'tale' : 'muted') + '">' + esc(text) + '</p>' + more, big = () => UiGear.canvas(a.pick, 0, 0).replace('class="pic"', 'class="pic big"');
    if (kind === 'l') { const on = !!s.lamps[id], L = SHELF_LAMPS[id]; return tell(on, big(), on ? tr(L.name) : tr('A great lamp, still dark'), on ? tr(L.text) : tr('It is lit when you win this mission: {name}.', land)); }
    if (kind === 'p') { const on = !!s.people[id], p = SHELF_PEOPLE.find((q) => q.id === id); return tell(on, big(), on ? tr(p.name) : tr('Somebody you have not met yet'), on ? tr(p.text) : tr('Somebody waits for you in this land: {name}.', land)); }
    const on = !!s.things[id], A = ARTIFACTS[id];
    return tell(on, '<canvas class="pic big shine" data-shine="' + id + '"></canvas>', on ? tr(A.name) : tr('Not found yet'), on ? tr(A.text) : tr('It still lies somewhere in this land: {name}.', land), on ? '<p><small class="rank ' + A.rank + '">' + esc(tr(RANKS[A.rank].name)) + '</small></p>' : '');
  },
  drawn(win, a, first) { if (first) { const now = win.querySelector('section.now'); if (now) now.scrollIntoView({ block: 'nearest' }); } UiGear.shine(win); },
  on: { pick(d, a) { a.pick = d.id; a.land = d.land; } }
});
