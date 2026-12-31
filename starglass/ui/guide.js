'use strict';

// Starglass — the first days, gently: one short hint at a time, tied to what the player can do next. A hint goes when its act is
// done or it is closed; all can be switched off (Settings hints). Mission 1 teaches the game, missions 2 to 6 only what is new in
// them (`in`: the river and its warden; the groves; the land under the ice; the city under siege; ships and the sea). They come in every new game. Never over a window.
// `daily`: at most one of these is new on a day, so that a day brings one new idea.
//   Guide.start(newGame) · show() · close() · off() · stop()

const Guide = (() => {
  let did = new Set(), read = new Set(), cur = null, since = 0, running = false, idea = { day: 0, id: null };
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
    { in: 'm4', id: 'back', text: () => tr(StartScreen.touch() ? 'To come up again, turn the map over and tap a place above. The way goes through the ring by itself.' : 'To come up again, turn the map over and click a place above. The way goes through the ring by itself.'), when: () => did.has('flipped') && !!Play.hero() && Play.hero().l === 1, done: () => did.has('up') },
    // mission 5: the city under siege, one new idea a day (`day`: not before it); then the friends by the lamps
    { in: 'm5', id: 'streets', now: true, text: () => tr('He is in the streets! Tomorrow evening he goes for the castle. Attack him with your strongest hero, or stand in the castle.'), find: () => { const p = UiSiege.now() && Siege.storms().find((k) => k.kind === 'inside'); return p ? World.hero(p.hero) : null; }, when: () => !!HINTS.find((h) => h.id === 'streets').find(), done: () => !HINTS.find((h) => h.id === 'streets').find() },
    { in: 'm5', id: 'storm', now: true, text: () => { const p = tonight(); return tr('{name} storms the {place} this evening. Send your strongest hero there: whoever ends the day in the gate leads its watch.', { name: UiParts.name(World.hero(p.hero)), place: UiSiege.gateName(p.target.gate) }); }, find: () => { const p = tonight(); return p ? G.objects[p.target.gate] : null; }, when: () => !!tonight() && !Siege.stand(tonight().target.gate), done: () => !tonight() || !!Siege.stand(tonight().target.gate), mark: '.treaty' },
    { in: 'm5', id: 'city', text: () => tr('You cannot leave: hold the city for thirteen evenings. This paper shows who comes next, to which gate, and when. Open it.'), when: () => UiSiege.now(), done: () => did.has('city') || G.day > 2, mark: '.treaty' },
    { in: 'm5', id: 'masons', text: () => tr('The masons do one job a day, wherever you want. The window of the city says what is best today.'), when: () => UiSiege.now() && did.has('city') && G.siege.job !== G.day, done: () => did.has('mason'), mark: '.treaty' },
    { in: 'm5', id: 'troops', text: () => tr('Hire troops in the castle and take them along: open the castle, then walk your hero through its door.'), when: () => UiSiege.now() && Play.home().some((c) => CastleAdvice.hireAll(c).list.length), done: () => did.has('hired'), mark: '.keep' },
    { in: 'm5', id: 'sally', text: () => { const p = Siege.storms().find((k) => k.kind === 'storm'); return tr('{name} waits in the camp until the storm. When the forecast is good, go out and beat him there: then nobody storms the gate.', { name: UiParts.name(World.hero(p.hero)) }); }, find: () => { const p = Siege.storms().find((k) => k.kind === 'storm'); return p ? World.hero(p.hero) : null; }, when: () => UiSiege.now() && G.day >= 2 && !!HINTS.find((h) => h.id === 'sally').find(), done: () => did.has('fight') },
    { in: 'm5', id: 'lamp', text: () => tr('A captain has put out a lamp outside the walls. When his road is free, send a hero to light it again.'), find: () => near((o) => o.t === 'work' && o.owner !== 'you' && o.state !== 'down'), when: () => UiSiege.now() && G.day >= 4 && !!HINTS.find((h) => h.id === 'lamp').find(), done: () => did.has('relit') },
    { in: 'm5', id: 'lamps', text: () => tr('On the morning of day {n} help comes to every lamp that burns outside the walls. Look after them in the last days.', { n: Siege.data().until }), find: () => near((o) => o.t === 'work' && o.owner !== 'you' && o.state !== 'down'), when: () => UiSiege.now() && G.day >= 10, done: () => !UiSiege.now(), mark: '.treaty' },
    { in: 'm5', id: 'friends', text: () => tr('Friends wait by your lamps. Go to them, and they come along.'), find: () => near((o) => UiSiege.waiting().includes(o)), when: () => !UiSiege.now() && UiSiege.waiting().length > 0, done: () => !UiSiege.now() && !UiSiege.waiting().length },
    // mission 6: a ship, the way over the water, the lamps, what a ship costs, the dam, the day the sea falls
    { in: 'm6', id: 'tide', now: true, text: () => tr('The Regent will let the sea out. Here you see how many days are left. Tap it: what will change, and what you can do.'), when: () => !!Sea.tide() && !!UiSea.dam() && UiSea.dam().held, done: () => did.has('tide') || !HINTS.find((h) => h.id === 'tide').when(), mark: '.treaty' },
    { in: 'm6', id: 'ship', daily: true, text: () => tr('There is water on every side. The folding harbour makes a ship for your hero: {gold} gold and {n} timber.', { gold: SEA.price.gold, n: SEA.price.timber }), find: () => near((o) => o.t === 'harbour') || G.objects.quay1, when: () => true, done: () => Play.mine().some((h) => h.ship) },
    { in: 'm6', id: 'sail', daily: true, text: () => tr(StartScreen.touch() ? 'Your hero has a ship now. Tap the water or another island: the ship opens by itself.' : 'Your hero has a ship now. Click the water or another island: the ship opens by itself.'), when: () => Play.mine().some((h) => h.ship), done: () => did.has('sailed') },
    { in: 'm6', id: 'lamp', daily: true, text: () => tr('A sea lamp. Light it for {n} oil: round it your ships need only half the oil.', { n: SEA.light }), find: () => near((o) => o.t === 'sealamp' && o.owner !== 'you'), when: () => did.has('sailed') && !!HINTS.find((h) => h.id === 'lamp').find(), done: () => did.has('sealamp') },
    { in: 'm6', id: 'fold', daily: true, text: () => tr('To open the ship on a bare shore and to fold it again takes {n} oil each time. At a harbour it takes none.', { n: SEA.fold }), when: () => did.has('sailed') && G.day > 2, done: () => G.day > 12, mark: '.face.on' },
    { in: 'm6', id: 'home', daily: true, text: () => tr('New creatures wait at home every week, and the islands are guarded. Sail home for them before you go far.'), when: () => did.has('sailed') && G.day >= 8 && Play.home().some((c) => CastleAdvice.hireAll(c).list.length), done: () => did.has('fetched'), mark: '.keep' },
    { in: 'm6', id: 'dam', daily: true, text: () => tr('A dam holds the sea in: the Stopgap. Tap here to see what happens if it opens.'), when: () => !!UiSea.dam(), done: () => did.has('tide'), mark: '.treaty' }
  ];
  // the storm of this evening with the worst forecast for the city
  function tonight() { const L = UiSiege.now() ? Siege.storms().filter((p) => p.kind === 'storm' && p.due <= G.day) : [], bad = { hopeless: 0, hard: 1, fair: 2, easy: 3 }; return L.sort((a, b) => bad[SiegePanel.odds(a)] - bad[SiegePanel.odds(b)])[0] || null; }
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
    hear('built', (e) => e.side === 'you' && (e.castle === null ? 'mason' : 'built'));
    hear('window', (e) => (e.name === 'city' || e.name === 'gate') && 'city');
    hear('captured', (e) => e.side === 'you' && e.t === 'work' && 'relit');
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
    hear('window', (e) => (e.name === 'links' || e.name === 'tide') && e.name);
    hear('moved', (e) => Sea.on() && yours(e.hero) && Sea.at(e.x, e.y, e.l) && 'sailed');
    hear('captured', (e) => e.side === 'you' && e.t === 'sealamp' && e.t);
    hear('hired', (e) => Sea.on() && e.side === 'you' && G.day >= 8 && 'fetched');
    hear('dayEnd', () => 'day' + G.day);
  }
  function start(fresh) { did = new Set(!fresh && G.day > 1 ? ['moved', 'built'] : []); idea = { day: 0, id: null }; read = new Set(); cur = null; running = HINTS.some(mine); show(); }
  function stop() { running = false; cur = null; }
  function hide() { if (!HUD.box) return; const n = HUD.box.querySelector('.hint'); if (n) { n.hidden = true; n.innerHTML = ''; } HUD.box.querySelectorAll('.marked').forEach((m) => m.classList.remove('marked')); }

  function show() {
    if (!running || !HUD.box || HUD.box.hidden) return;
    // its act is done: it goes, and counts as read when it was on the screen long enough
    if (cur && cur.done()) { if (performance.now() - since > HINT_READ_MS) read.add(cur.id); cur = null; }
    if (!Settings.get('hints') || UI.busy || UI.speaking || Play.busy === 'regent' || G.over) { hide(); return; }
    const can = (h) => mine(h) && !read.has(h.id) && !h.done() && (!h.daily || idea.day !== G.day || idea.id === h.id) && h.when();
    // `now`: it does not wait for the hint on the screen
    const next = HINTS.find((h) => h.now && can(h)) || (cur && !read.has(cur.id) && cur.when() ? cur : HINTS.find(can));
    hide();
    if (!next) { cur = null; return; }
    if (next !== cur) since = performance.now();
    if (next.daily) idea = { day: G.day, id: next.id };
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
