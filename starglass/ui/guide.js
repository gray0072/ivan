'use strict';

// Starglass — the first days, gently: one short hint at a time, tied to what the player can do next. A hint goes when its act is
// done or it is closed; all can be switched off (Settings hints). Mission 1 teaches the game, missions 2 to 4 only what is new in
// them (`in`: the river and its warden; the groves; the land under the ice). They come in every new game. Never over a window.
//   Guide.start(newGame) · show() · close() · off() · stop()

const Guide = (() => {
  let did = new Set(), read = new Set(), cur = null, since = 0, running = false;
  // when: may it be shown now · done: is it no longer needed · mark: what it speaks of (a part of the HUD)
  const HINTS = [
    { id: 'walk', text: () => tr(StartScreen.touch() ? 'Tap a place near your hero: lamps show the way. Tap it again to go.' : 'Click a place near your hero: lamps show the way. Click it again to go.'), when: () => true, done: () => did.has('moved') },
    { id: 'build', text: () => tr('Your castle can build one thing a day. Its button is below, with its name on it.'), when: () => did.has('moved') && Play.home().some((c) => !c.builtToday && CastleAdvice.build(c)), done: () => did.has('built'), mark: '.keep' },
    { id: 'evening', text: () => tr('The oil is nearly used up. End the day: your heroes get new oil, the castle new gold.'), when: () => Play.mine().every((h) => h.oil < IDLE_OIL * 2), done: () => G.day > 1, mark: '.dusk' },
    { id: 'oil', text: () => tr('The ring round the portrait is the oil of today. Every step burns some; roads burn the least.'), when: () => did.has('moved'), done: () => G.day > 1, mark: '.face' },
    { id: 'mine', text: () => tr('Here goods are made: {name}. Light the lamp there, and they come to you every day.', { name: UiThing.name(HINTS.find((h) => h.id === 'mine').find()) }), when: () => did.has('moved') && !!HINTS.find((h) => h.id === 'mine').find(), find: () => near((o) => o.t === 'mine' && o.owner !== 'you' && !Fights.guarded(Play.hero(), o)), done: () => did.has('mine') },
    { id: 'hire', text: () => tr('Creatures wait in the castle. Bring your hero home to take them along.'), when: () => G.day > 1 && Play.home().some((c) => CastleAdvice.hireAll(c).list.length), done: () => did.has('hired'), mark: '.keep' },
    { id: 'guard', text: () => tr('Guards bar the ways out of the valley. The forecast tells how a fight would go; you may always turn back.'), find: () => near((o) => o.t === 'guards'), when: () => G.day > 1 && Object.values(G.objects).some((o) => o.t === 'guards' && Fog.knows('you', o)), done: () => did.has('fight') },
    { id: 'week', text: () => tr('Every seventh day new creatures come to the castle. Plan to be home then.'), when: () => G.day >= 5, done: () => G.day > 8, mark: '.sky' },
    { id: 'tower', text: () => tr('Somebody lives in the watchtower behind the river. A visit may be worth it.'), find: () => near((o) => o.t === 'tower'), when: () => G.day >= 6 && did.has('fight'), done: () => did.has('tower') },
    // mission 2: the river and its warden
    { in: 'm2', id: 'river', text: () => tr('The river bars the way. On a day with the violet moon it is ice, and you can walk over it.'), when: () => !Thaw.on(G.day), done: () => G.day > 6 + ((MISSIONS[G.mission].skyFirst || {})[G.difficulty] || []).length, mark: '.sky' },
    { in: 'm2', id: 'post', text: () => tr('This striped post measures the ice. Read two posts, and the river warden comes with you: a second hero.'), find: () => near((o) => o.t === 'post' && !(o.by || []).includes('you')), when: () => did.has('moved') && !!HINTS.find((h) => h.id === 'post').find(), done: () => did.has('post') },
    { in: 'm2', id: 'two', text: () => tr('You have two heroes now. Tap a portrait to choose who walks.'), when: () => Play.mine().length > 1, done: () => did.has('second'), mark: '.face:not(.on)' },
    // mission 3: the groves
    { in: 'm3', id: 'paper', now: true, text: () => tr('The Regent wants to cut a grove. Go there and take his paper down before the axes come.'), find: () => near((o) => o.t === 'grove' && o.falls), when: () => !!HINTS.find((h) => h.id === 'paper').find(), done: () => did.has('torn'), mark: '.treaty' },
    { in: 'm3', id: 'wood', text: () => tr('The Rootfolk help you as long as their groves stand. The little tree shows how many stand now.'), when: () => true, done: () => did.has('greeted'), mark: '.treaty' },
    { in: 'm3', id: 'greet', text: () => tr('Here is a grove. Greet it: you get experience, and from then on you always see what happens there.'), find: () => near((o) => o.t === 'grove' && o.state === 'stands' && o.owner !== 'you'), when: () => did.has('moved') && !!HINTS.find((h) => h.id === 'greet').find(), done: () => did.has('greeted') },
    { in: 'm3', id: 'stumps', text: () => tr('Only stumps are left here. Plant new trees: one more grove, and the Rootfolk give you more.'), find: () => near((o) => o.t === 'grove' && o.state === 'felled'), when: () => !!HINTS.find((h) => h.id === 'stumps').find(), done: () => did.has('planted') },
    // mission 4: down, the other side of the map, what hangs together, up again
    { in: 'm4', id: 'steps', now: true, text: () => tr('Somebody heard you under the ice, and a captain comes down after you. Here you see how many days you have.'), when: () => ((G.orders || {}).steps || {}).out === 'told', done: () => !HINTS.find((h) => h.id === 'steps').when(), mark: '.plans' },
    { in: 'm4', id: 'down', text: () => { const o = HINTS.find((h) => h.id === 'down').find(); return tr(o && o.guard ? 'The ring in the ice is a way down. Moths sit round it: drive them off, then step into the ring.' : 'The ring in the ice is a way down. Step into it: there is a second land under this one.'); }, find: () => near((o) => o.t === 'portal' && !o.l && !o.phase), when: () => !!HINTS.find((h) => h.id === 'down').find(), done: () => !!G.below },
    { in: 'm4', id: 'flip', text: () => tr('The two lands lie one on the other. This button turns the map over: you look, your hero stays where he is.'), when: () => !!G.below && UiLinks.known(), done: () => did.has('flipped'), mark: '.flip' },
    { in: 'm4', id: 'link', text: () => tr('What is shut above often hangs on something below. Here is what you have heard of: what it opens, what it costs, and where it is.'), when: () => UiLinks.open().length > 0, done: () => did.has('links') || did.has('linked'), mark: '.links' },
    { in: 'm4', id: 'back', text: () => tr(StartScreen.touch() ? 'To come up again, turn the map over and tap a place above. The way goes through the ring by itself.' : 'To come up again, turn the map over and click a place above. The way goes through the ring by itself.'), when: () => did.has('flipped') && !!Play.hero() && Play.hero().l === 1, done: () => did.has('up') }
  ];
  const mine = (h) => (h.in || CAMPAIGN[0]) === G.mission;

  // the nearest thing of the map that fits, as far as the player knows the land
  function near(fits) {
    const h = Play.hero(), far = (o) => Math.hypot(o.x - h.x, o.y - h.y);
    return h ? Object.values(G.objects).filter((o) => Fog.knows('you', o) && fits(o)).sort((a, b) => far(a) - far(b))[0] || null : null;
  }
  function point() { const o = cur && cur.find && cur.find(); if (o && !Play.busy) Play.show(o); }
  const yours = (id) => { const h = World.hero(id); return h && h.side === 'you'; };
  function listen() {
    const hear = (type, f) => GameEvents.on(type, (e) => { const k = running && f(e); if (k) { did.add(k); setTimeout(show, 0); } });
    hear('moved', (e) => yours(e.hero) && 'moved');
    hear('built', (e) => e.side === 'you' && 'built');
    hear('hired', (e) => e.side === 'you' && 'hired');
    hear('captured', (e) => e.side === 'you' && e.t === 'mine' && 'mine');
    hear('fight', (e) => yours(e.hero) && 'fight');
    hear('visited', (e) => e.side === 'you' && e.t === 'tower' && 'tower');
    hear('moved', (e) => yours(e.hero) && Play.mine().length > 1 && e.hero !== Play.mine()[0].id && 'second');
    hear('visited', (e) => e.side === 'you' && e.t === 'post' && 'post');
    hear('visited', (e) => { const o = e.side === 'you' && e.t === 'grove' && G.objects[e.id]; if (o && o.owner === 'you') did.add('greeted'); if (o && o.state === 'young') did.add('planted'); if (o && (o.calm || 0) > G.day) did.add('torn'); return o && 'grove'; });
    hear('crossed', (e) => e.side === 'you' && !e.l && 'up');
    hear('flipped', () => 'flipped');
    hear('linkDone', (e) => e.id && 'linked');
    hear('window', (e) => e.name === 'links' && 'links');
    hear('dayEnd', () => 'day' + G.day);
  }
  function start(fresh) { did = new Set(!fresh && G.day > 1 ? ['moved', 'built'] : []); read = new Set(); cur = null; running = HINTS.some(mine); show(); }
  function stop() { running = false; cur = null; }
  function hide() { if (!HUD.box) return; const n = HUD.box.querySelector('.hint'); if (n) { n.hidden = true; n.innerHTML = ''; } HUD.box.querySelectorAll('.marked').forEach((m) => m.classList.remove('marked')); }

  function show() {
    if (!running || !HUD.box || HUD.box.hidden) return;
    // its act is done: it goes, and counts as read when it was on the screen long enough
    if (cur && cur.done()) { if (performance.now() - since > HINT_READ_MS) read.add(cur.id); cur = null; }
    if (!Settings.get('hints') || UI.busy || UI.speaking || Play.busy === 'regent' || G.over) { hide(); return; }
    const can = (h) => mine(h) && !read.has(h.id) && !h.done() && h.when();
    // `now`: it does not wait for the hint on the screen
    const next = HINTS.find((h) => h.now && can(h)) || (cur && !read.has(cur.id) && cur.when() ? cur : HINTS.find(can));
    hide();
    if (!next) { cur = null; return; }
    if (next !== cur) since = performance.now();
    cur = next;
    const n = HUD.box.querySelector('.hint');
    n.innerHTML = '<p>' + esc(next.text()) + '</p>' + (next.find && next.find() ? '<button type="button" class="btn" data-hud="hintShow">' + esc(tr('Show')) + '</button>' : '') + '<button type="button" class="link" data-hud="hintsOff">' + esc(tr('No more hints')) + '</button><button type="button" class="round" data-hud="hintOff" aria-label="' + esc(tr('Close')) + '">' + UiParts.icon('close') + '</button>';
    n.hidden = false;
    const m = next.mark && HUD.box.querySelector(next.mark);
    if (m) m.classList.add('marked');
  }
  function close() { if (cur) read.add(cur.id); cur = null; show(); }
  function off() { Settings.set('hints', false); hide(); UI.toast(tr('Hints are off. The menu brings them back.')); }
  return { start, stop, show, point, close, off, listen, get cur() { return cur ? cur.id : null; } };
})();
