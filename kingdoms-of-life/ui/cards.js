'use strict';

// Kingdoms of Life — the cards of the map (docs/game-ui.md: the decision first, every refusal with its way out):
// an object (a settlement site: who can live there and, with the Leader standing on it, the stacks to leave and the
// Found button), a neutral (a hunter: where it swims tomorrow), a biome (long press), a Leader (its stats with the bonus of its molecules, its army, its
// artifact molecules: ui/blueprints.js), and the HUD's cards — the catastrophe and what it will do to each biome, the
// stock of atoms and molecules with the day's income, the planet's oxygen and the week's balance — and the menu (with
// Sound On / Off, the hints, the mentor, the science mode and the Blueprint Book). The capital is ui/colony.js; the Blueprint Book ui/blueprints.js; the
// assembly screen ui/assembly.js.
// Each is a view of UI (ui/windows.js): its picture is drawn by art/ into a small canvas after it opens. Go buttons
// plan the Leader's path and start the move through Play (game.js). Used by game.js and ui/hud.js.

const Cards = (() => {
  // a picture: a canvas drawn after the window opens
  let pics = [];
  function pic(draw, size = 72) { pics.push(draw); return '<canvas class="pic" data-pic="' + (pics.length - 1) + '" width="' + size + '" height="' + size + '"></canvas>'; }
  function drawPics(root) {
    root.querySelectorAll('canvas[data-pic]').forEach((cv) => {
      const f = pics[+cv.dataset.pic], css = +cv.getAttribute('width'), d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      cv.style.width = css + 'px'; cv.style.height = css + 'px';
      cv.width = css * d; cv.height = css * d;
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      if (f) f(c, css);
    });
    pics = [];
  }
  function head(picHtml, title, sub) {
    return '<div class="cardHead">' + picHtml + '<div><h2>' + title + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div></div>';
  }
  const line = (html, cls) => '<p class="' + (cls || '') + '">' + html + '</p>';
  // session 11g2: a warning with its way out (a Go button, ui/colony.js), or a plain ok line when there is no way to give
  const warnGo = (html, go) => (go ? '<div class="decide best warn"><span class="lead warn">' + html + '</span>' + ColonyUI.goBtn(go) + '</div>' : line(html, 'ok'));
  const grey = (html) => line(html, 'grey');

  // the decision for a tile: "Go · 6 move points" or why not; a place behind the fog: a way towards it, as far as the
  // map is explored (sim/path.js pathToward)
  function goBlock(x, y, label) {
    const l = selLeader();
    if (l.x === x && l.y === y) return line(tr('Your Leader is here.'), 'ok');
    const p = findPath(l, x, y);
    // session 11b: the realm refuses the way (a fish army and a forest tile): one line why and the one way out
    const rb = !p && realmBlock(l, x, y);
    if (rb) return '<p class="warn">' + Txt.why(rb) + '</p>' + (rb.go ? '<div class="decide">' + ColonyUI.goBtn(rb.go).replace('data-act="go"', 'data-act="way"').replace('btn small go', 'btn primary go') + '</div>' : '');
    if (!p) {
      const t = pathToward(l, x, y);
      if (!t) return grey(tr('No way there yet: explore the map to find a way.'));
      const w = t.path.days > 1 ? tr('arrives in {n} days', { n: t.path.days }) : tr('today');
      return '<div class="decide"><button class="btn primary" data-act="go" data-x="' + t.x + '" data-y="' + t.y + '">' + (armyRealmKey(l.army) && armyRealmKey(l.army) !== 'water' ? tr('Go that way') : tr('Swim that way')) + '</button>' +
        '<span class="cost">' + tr('{n} move points', { n: Txt.mp(t.path.total) }) + ' · ' + w + '</span></div>' + grey(tr('The way beyond is not explored yet.'));
    }
    const when = p.days > 1 ? tr('arrives in {n} days', { n: p.days }) : tr('today');
    return '<div class="decide"><button class="btn primary" data-act="go" data-x="' + x + '" data-y="' + y + '">' + (label || tr('Go')) + '</button>' +
      '<span class="cost">' + tr('{n} move points', { n: Txt.mp(p.total) }) + ' · ' + when + '</span></div>';
  }
  const goActions = { go: (b) => { UI.close(); Play.goTo(+b.dataset.x, +b.dataset.y); }, way: (b) => ColonyUI.go(JSON.parse(b.dataset.go)) };
  // the creatures picked to found a settlement, by stack (by Leader and site; the default: every stack that can live
  // there but one, whole) — part of a stack may stay too (session 7a)
  let settlePick = { key: '', n: {} };
  const settleList = () => Object.keys(settlePick.n).map((i) => ({ i: +i, n: settlePick.n[i] })).filter((e) => e.n > 0);
  // is the selected Leader next to this neutral (a battle can start)
  function near(n) { const l = selLeader(); return Math.max(Math.abs(l.x - n.x), Math.abs(l.y - n.y)) <= 1; }

  // ── an object ──
  UI.views.object = ({ obj }) => {
    // (session 14e: the impact's crater has words of its own until its type, session 14d, is in data/objects.js)
    const T = OBJECT_TYPES[obj.t] || (obj.t === 'crater' ? { name: 'Crater', what: 'Here the asteroid hit the sea. The crater it left is about 180 km wide, and rock, dust and soot flew from it high into the air.' } : { name: obj.t, what: '' }), biome = biomeAt(obj.x, obj.y);
    const p = pic((c, s) => Art.object(obj, c, s / 2, s / 2, s));
    let title = tr(T.name), sub = Txt.biome(biome), body = '';
    // (session 13h: a site in the zone of another wild group — the playtest's Upland site beside the Cycad Grove's guard —
    // is guarded by it too: stepping on it starts that battle)
    // (session 14h: any object, not only a site — the playtest's chlorophyll blueprint lay in the Lowland guard's zone:
    // its own guard beaten, the walk onto it started a costly battle the card had not named)
    const guard = guardOf(obj) || (obj.t !== 'raft' && !colonyAt(obj.x, obj.y) ? siteZone(obj) : null);
    let decision = guard ? '' : goBlock(obj.x, obj.y);
    if (obj.t === 'source') {
      const k = SOURCE_KINDS[obj.kind];
      title = tr(k.name);
      const gain = Object.assign({ [obj.atom]: obj.amount }, obj.extra);
      body += line(obj.owner === 'player' ? tr('Yours: gives {atoms} a day.', { atoms: Txt.atoms(gain) }) : tr('Gives {atoms} a day once a Leader stands on it.', { atoms: Txt.atoms(gain) }), obj.owner === 'player' ? 'ok' : '');
      body += line(tr(k.fact), 'fact');
      if (obj.owner === 'player') decision = '';
    } else if (obj.t === 'blueprint') {
      const m = MOLECULES[obj.mol];
      title = tr('Blueprint: {name}', { name: Txt.mol(obj.mol) });
      sub = Txt.formula(m.show || m.formula) + ' · ' + sub;
      body += line(m.kind === 'building' ? tr('Assemble it to open the {b}.', { b: Txt.building(m.opens) }) : tr('An artifact for the Leader: {bonus}.', { bonus: tr(m.bonusText) }));
      body += line(tr('Assembly costs {atoms}.', { atoms: Txt.atoms(m.cost) }));
      body += line(tr(m.does), 'fact');
    } else if (obj.t === 'snow' || obj.t === 'humus' || obj.t === 'charcoal') {
      body += line(tr('Gather it: {atoms}.', { atoms: Txt.atoms(obj.t === 'charcoal' ? { C: obj.C } : { C: obj.C, N: obj.N }) }));
      body += line(tr(T.what), 'fact');
    } else if (obj.t === 'fossil') {
      const used = obj.used.includes(selLeader().id);
      body += line(used ? tr('Your Leader has already studied it.') : tr('Study it: +{n} experience.', { n: obj.exp || 0 }), used ? 'grey' : '');
      body += line(tr(T.what), 'fact');
      if (used) decision = '';
    } else if (obj.t === 'spring') {
      const used = obj.used.includes(selLeader().id);
      body += line(used ? tr('Your Leader has already drunk from it.') : tr(T.what, { n: SPRING_BONUS, stat: tr(STAT_NAMES[obj.stat]) }), used ? 'grey' : '');
      if (used) decision = '';
    } else if (obj.t === 'waterhole') {
      // session 13c: HMM3's Oasis (ui/water.js)
      body += WaterUI.waterholeLines(obj, line);
    } else if (obj.t === 'lookout') {
      // session 11b: the Lookout tree, HMM3's Redwood Observatory (session 13d: the tree of the chapter, `whatBy`)
      body += line(tr((T.whatBy && T.whatBy[G.chapter]) || T.what, { n: LOOKOUT_SIGHT }));
    } else if (obj.t === 'fissure') {
      // session 13d: the volcanic fissure of the rift (chapter 4), only a picture until the end; its card warns of the lava
      const end = Txt.deathPulse(biome);
      body += line(tr(T.what), 'fact');
      if (!G.after && threatOf(biome) === 'red') body += line(tr('At the end, on day {d}, lava pours out of cracks like this one and covers the whole {biome}. Build homes far from it in time.', { d: end.day, biome: Txt.biome(biome) }), 'warn');
    } else if (obj.t === 'current') {
      body += line(tr('Carries a Leader to the {b}.', { b: Txt.biome(biomeAt(obj.to.x, obj.to.y)) }));
      body += line(tr(T.what), 'fact');
    } else if (obj.t === 'whirlpool') {
      const pr = objectById(obj.pair);
      body += line(tr('Throws a Leader out in the {b}.', { b: Txt.biome(biomeAt(pr.x, pr.y)) }));
    } else if (obj.t === 'raft') {
      // session 14d: a drift raft (chapter 5, sim/leader.js raftDrift): where it goes, the day it takes, once a week; a
      // Leader on it that drifted this week already is told when the next drift is, with its one way out
      const pr = objectById(obj.pair), l = selLeader(), r = l.x === obj.x && l.y === obj.y ? canRaft(l) : null;
      body += line(tr('Carries a land army to the {b}, to the other raft. The drift takes the rest of the day, once a week for each Leader.', { b: Txt.biome(biomeAt(pr.x, pr.y)) }));
      if (l.raftWeek === weekOf(G.day) && !(r && !r.ok)) body += line(   // (a refusal below says it already)
        tr('{name} drifted on a raft this week already: the next drift in week {n}.', { name: esc(tr(l.name)), n: weekOf(G.day) + 1 }), 'grey');
      body += line(tr(T.what), 'fact');
      if (r) decision = r.ok ? '<div class="decide"><button class="btn primary" data-act="raft">' + tr('Drift to the far coast') + '</button></div>' : '<p class="warn">' + Txt.why(r) + '</p>' + (r.go ? '<div class="decide">' + ColonyUI.goBtn(r.go).replace('data-act="go"', 'data-act="way"').replace('btn small go', 'btn primary go') + '</div>' : '');
    } else if (obj.t === 'crater') {
      // session 14d: the asteroid's crater (chapter 5), only a picture; the impact places it (session 14e)
      body += line(tr(T.what), 'fact');
    } else if (obj.t === 'site') {
      const l = selLeader(), cond = condAt(obj.x, obj.y), who = whoCanLive(l.army, cond), col = colonyAt(obj.x, obj.y);
      if (col) {
        title = tr('Settlement');
        decision = '<div class="decide"><button class="btn primary" data-act="colony">' + tr('Open') + '</button></div>';
      } else if (atPlace(l, obj) && !guard) {   // (on it, or at its door: sim/leader.js doorStep)
        title = tr('Start a settlement');
        decision = settleBlock(l, obj, cond);
      }
      // what the catastrophe does here, before the creatures are left (a settlement in a vanishing biome is lost)
      if (!col && !G.after) {
        const cat = catLow(tr(chapterData().cat.name)), kind = threatOf(biome);
        let fate = '';
        // session 11e: a dead biome that stays passable (chapter 2) dies on the day of its pulse
        if (kind === 'red' && chapterData().cat.deadPassable) fate = line(tr('The {biome} dies on day {d} ({cat}): nothing can live there after it. Settle a biome that stays too.', { biome: Txt.biome(biome), d: Txt.deathPulse(biome).day, cat: tr(Txt.deathPulse(biome).name) }), 'warn');
        else if (kind === 'red') fate = line(tr('The {biome} vanishes in the {cat}: nobody survives here. Settle a biome that stays too.', { biome: Txt.biome(biome), cat }), 'warn');
        else if (kind === 'yellow') fate = line(tr('In the {cat} the {biome} becomes {c}: only creatures that tolerate it will live on here.', { cat, biome: Txt.biome(biome), c: Txt.condWords(condAfter(biome)) }), 'warn');
        // session 13h: a pulse before the end that changes the biome, with its day (chapter 4's salt flat: the Long Rain
        // floods it on day 30, then the end turns the lake sour)
        const P = catPulses();
        for (let k = pulsesDone() + 1; k < P.length; k++) {
          if (threatStep(biome, k) !== 'yellow') continue;
          fate = line(tr('On day {d} ({cat}) the {biome} becomes {c}: only creatures that live in it stay here.', { d: pulseDay(k - 1), cat: catLow(tr(P[k - 1].name)), biome: Txt.biome(biome), c: Txt.condWords(condStage(biome, k)) }), 'warn') + fate;
        }
        if (atPlace(l, obj) && !guard) decision = fate + decision; else body += fate;
      }
      if (!col) body += line(tr('Conditions here: {c}.', { c: Txt.condWords(cond) }));
      if (!col && (guard || !atPlace(l, obj))) {
        body += line(who.length ? tr('Can live here: {list}.', { list: who.map((s) => Txt.stack(s)).join(', ') }) : tr('Nobody in the army can live here yet.'), who.length ? 'ok' : 'warn');
        if (!who.length) { const r = noSettlers(biome, cond); body += line(Txt.why(r), 'grey') + (r.go ? '<div class="decide">' + wayBtn(r.go) + '</div>' : ''); }
      }
      if (!col) body = Mentor.inline('firstSettle') + body;
      body += line(tr('A settlement: leave at least {n} creatures that can live here and pay {cost}. It gives {c} a day and counts as a biome with life.', { n: SETTLE_MIN, cost: Txt.atoms({ sugar: SETTLE_SUGAR }), c: Txt.atoms({ C: SETTLE_C }) }), 'grey');
    } else if (obj.t === 'lair') {
      // session 11d: chapter 2's Master of the Era has its own reward and dies with its sea (Txt.boss)
      const boss = G.chapter > 1 ? G.neutrals.find((n) => n.boss) : null;
      // session 15d (the owner's note 17): once beaten, the lair says so and where its reward went; once it died with its
      // biome or starved, that the lair is empty
      const st = bossState(), mol = bossMolecule();
      if (st === 'beaten') {
        title = tr('Lair of the Master of the Era: beaten');
        body += line('✓ ' + tr('You beat the Master of the Era here.'), 'ok');
        if (mol) body += line(tr('Its reward, the {mol} blueprint, is in your Blueprint Book.', { mol: Txt.mol(mol) })) + '<div class="decide"><button class="btn" data-act="book">📜 ' + tr('Blueprint Book') + '</button></div>';
        decision = '';
      } else if (st === 'gone') {
        body += line(tr('The lair is empty: the Master of the Era died before anyone beat it.'), 'grey');
        decision = '';
      } else body += line(boss ? Txt.boss(boss) : tr(T.what));
    } else if (obj.t === 'bed') {
      // session 10d, the Grail of HMM3: the fossil map marked it; the Leader standing on it digs (ui/fossils.js)
      const l = selLeader();
      // (session 13e: chapter 4's Ghost Ranch has no atlas card until session 13f: no button then)
      if (obj.dug) { body += line(tr('You dug here and found the fossil bed.'), 'ok'); if (ATLAS[obj.card]) decision = '<div class="decide"><button class="btn primary" data-act="bedCard">📖 ' + tr(ATLAS[obj.card].title) + '</button></div>'; }
      else if (l.x === obj.x && l.y === obj.y) decision = FossilUI.digBlock(obj);
      else body += line(tr('Stand a Leader on it and dig: it takes the rest of that day. The fossil bed gives the chapter its third star.'));
      body += line(tr(T.what), 'fact') + '<div class="decide"><button class="btn" data-act="fosMap">🧩 ' + tr('Fossil map') + '</button></div>';
    } else if (obj.t === 'carcass') {
      // session 8a, the treasure chest of HMM3: the atoms or the experience, the Leader standing on it chooses
      const l = selLeader(), atoms = Txt.atoms(carcassAtoms(obj));
      if (l.x === obj.x && l.y === obj.y) {
        decision = '<p>' + tr('Choose one: then the carcass is gone.') + '</p><div class="decide choice">' +
          '<button class="btn primary" data-act="carcass" data-pick="atoms">' + tr('Atoms for the colony: {atoms}', { atoms }) + '</button>' +
          '<button class="btn primary" data-act="carcass" data-pick="exp">' + tr('Study it: +{n} experience', { n: obj.exp || 0 }) + '</button></div>';
      } else body += line(tr('Stand your Leader on it and choose: {atoms} for the colony or +{n} experience for the Leader.', { atoms, n: obj.exp || 0 }));
      body += line(tr(T.what), 'fact');
    } else if (obj.t === 'tidepool') {
      // session 8a, the Arena of HMM3: +Attack or +Defence, once per Leader
      const l = selLeader(), used = obj.used.includes(l.id);
      if (used) { body += line(tr('Your Leader has already trained here.'), 'grey'); decision = ''; }
      else if (l.x === obj.x && l.y === obj.y) {
        decision = '<p>' + tr('Choose how {name} trains here (once):', { name: esc(tr(l.name)) }) + '</p><div class="decide choice">' +
          '<button class="btn primary" data-act="train" data-stat="att">' + tr('Hunt the trapped prey: +{n} Attack', { n: TIDE_BONUS }) + '</button>' +
          '<button class="btn primary" data-act="train" data-stat="def">' + tr('Endure the heat and the salt: +{n} Defence', { n: TIDE_BONUS }) + '</button></div>';
      } else body += line(tr('Once for each Leader: +{n} Attack or +{n} Defence, your choice.', { n: TIDE_BONUS }));
      body += line(tr(T.what), 'fact');
    } else if (obj.t === 'dwelling') {
      // session 8a, a creature dwelling of HMM3: capture it, then hire its creatures there every week
      const K = DWELLING_KINDS[obj.unit], l = selLeader(), g = dwellingGrowth(obj), u = obj.unit;
      title = tr(K.name);
      if (obj.owner === 'player') {
        body += line(K.divide ? tr('Yours: {n} wait here, the cells divide into {g} more every week.', { n: obj.avail || 0, g }) : tr('Yours: {n} wait here, {g} more bud off every week.', { n: obj.avail || 0, g }), 'ok');
        if (atPlace(l, obj)) decision = dwellingBlock(l, obj);
        else body += line(tr('A Leader standing on it hires them into its army.'), 'grey');
      } else body += line(K.divide ? tr('Stand a Leader on it to make it yours: then the cells divide into {g} new {unit} every week, to hire for Protein and Sugar.', { g, unit: Txt.unit(u) })
        : tr('Stand a Leader on it to make it yours: then {g} {unit} bud off every week, to hire for Protein and Sugar.', { g, unit: Txt.unit(u) }));
      // session 10f: a kin of the player's kingdom fights as its own (the radiolarians of the Microworld)
      if (UNITS[u].kin && UNITS[u].kin === G.kingdom) body += line(tr('Kin of your kingdom: in your army they fight as your own cells (Division).'), 'ok');
      body += ColonyUI.statsLine(u, null) + line(tr(K.fact), 'fact');
    }
    // session 14e: the impact's crater (its own words until session 14d's card)
    if (obj.t === 'crater' && !body) body += line(tr(T.what), 'fact');
    if (guard) {
      const st = strengthOf(guard, selLeader());
      decision = line(tr('Guarded by {name}: about {n}, {word}.', { name: guard.army.map((x) => x.u).filter((u, i, a) => a.indexOf(u) === i).map((u) => Txt.unit(u)).join(', '), n: aboutCount(armyCount(guard.army)), word: tr(st.full) }), 'warn') +
        (near(guard) ? '<div class="decide"><button class="btn primary" data-act="fight">' + tr('Fight the guard') + '</button></div>' : goBlock(guard.x, guard.y, tr('Go next to the guard')));
    }
    // notes 2 · map: a pick-up object in another wild group's zone is taken in peace (sim/map.js pickupObject); the card
    // says so, so the group beside it does not read as its guard (a hunter's zone still fights: not named here)
    const calm = !guard && pickupObject(obj) && !objectZone(obj) && G.neutrals.find((n) => !n.hunter && Math.abs(n.x - obj.x) <= 1 && Math.abs(n.y - obj.y) <= 1);
    if (calm && !(selLeader().x === obj.x && selLeader().y === obj.y)) body += line(tr('Beside it: {name}, not its guard. Your Leader steps onto it without a battle.', { name: Txt.unit(calm.army[0].u) }), 'ok');
    const data = { obj };
    const acts = Object.assign({}, goActions, {
      fight: () => UI.open('fight', { n: guard }),
      colony: () => UI.open('colony', { col: colonyAt(obj.x, obj.y) }),
      setDec: (b) => { const i = +b.dataset.i; settlePick.n[i] = Math.max(0, (settlePick.n[i] || 0) - 1); UI.refresh(); },
      setInc: (b) => { const i = +b.dataset.i, st = selLeader().army[i]; settlePick.n[i] = Math.min(st.n, (settlePick.n[i] || 0) + 1); UI.refresh(); },
      setKeep: () => { keepOne(selLeader()); UI.refresh(); },
      setAll: (b) => { const i = +b.dataset.i, st = selLeader().army[i]; settlePick.n[i] = (settlePick.n[i] || 0) < st.n ? st.n : 0; UI.refresh(); },
      settle: () => {
        const r = settle(selLeader(), settleList(), obj);
        if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return; }
        settlePick = { key: '', n: {} };
        Save.save(); HUD.update(); Render.reset();
        UI.open('colony', { col: r.colony });
      },
      way: (b) => ColonyUI.go(JSON.parse(b.dataset.go), { name: 'object', data }),
      // session 10d: the fossil bed
      dig: () => FossilUI.digNow(),
      bedCard: () => UI.open('atlasCard', { id: obj.card, back: { name: 'object', data } }),
      book: () => UI.open('book'),
      fosMap: () => UI.open('fossilMap', { back: { name: 'object', data } }),
      // session 14d: drift from the raft's card (a Leader that stands on it from an earlier week)
      raft: () => {
        const r = raftDrift(selLeader());
        UI.close();
        if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return; }
        GameEvents.emit('visited', { leader: selLeader(), obj, res: { stop: true, kind: 'raft', from: r.from, to: r.to } });
        Camera.centerOn(r.to.x, r.to.y, true);
        Save.save(); HUD.update(); Render.dirty();
      },
      // session 8a: the choices of a carcass and a tide pool, hiring at a dwelling
      carcass: (b) => {
        const r = takeCarcass(selLeader(), obj, b.dataset.pick);
        if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return; }
        Save.save(); HUD.update(); Render.dirty(); UI.close();
      },
      train: (b) => {
        const r = train(selLeader(), obj, b.dataset.stat);
        if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return; }
        Save.save(); HUD.update(); Render.dirty(); UI.close();
      },
      dwDec: () => { dwPick.n = Math.max(1, dwPick.n - 1); UI.refresh(); },
      dwInc: () => { dwPick.n = Math.min(maxHireAt(obj), dwPick.n + 1); UI.refresh(); },
      dwMax: () => { dwPick.n = maxHireAt(obj); UI.refresh(); },
      dwHire: () => {
        const r = hireAt(selLeader(), obj, dwPick.n, true);
        if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return; }
        dwPick = { key: '', n: 0 };
        Save.save(); HUD.update(); Render.invalidatePath(); UI.refresh();
      }
    });
    return { html: head(p, title, sub) + decision + body, cls: obj.t === 'site' || obj.t === 'dwelling' ? 'wide' : '', actions: acts, onOpen: (win) => { drawPics(win); Troops.draw(win); wireSettle(win); wireDwelling(win, obj); } };
  };

  // ── hiring at a creature dwelling (session 8a): a slider like the Nest's, into the Leader's army ──
  let dwPick = { key: '', n: 0 };
  function dwellingBlock(l, obj) {
    const u = obj.unit, max = maxHireAt(obj), key = l.id + ':' + obj.id + ':' + (obj.avail || 0);
    if (dwPick.key !== key) dwPick = { key, n: max };
    dwPick.n = Math.max(max ? 1 : 0, Math.min(max, dwPick.n));
    const n = dwPick.n, r = canHireAt(l, obj, Math.max(1, n), true);
    let html = '<div class="hireBox">' + Troops.unitPic(u, 56) + '<div class="hMain">';
    html += '<div class="hTop"><span>' + tr('Here: {n}', { n: obj.avail || 0 }) + '</span><span>' + tr('each {cost}', { cost: Txt.atoms(unitPrice(u)) }) + '</span></div>';
    if (max > 0) {
      html += '<div class="hRow"><button class="btn small" data-act="dwDec" aria-label="−1">−</button><input type="range" class="dwRange" min="1" max="' + max + '" value="' + n + '" aria-label="' + tr('How many') + '">' +
        '<button class="btn small" data-act="dwInc" aria-label="+1">+</button><button class="btn small" data-act="dwMax">' + tr('Max') + '</button></div>';
      html += '<div class="hTop"><span>' + tr('Hire') + ' <b data-dw-n>' + n + '</b></span><span data-dw-cost>' + Txt.atoms(unitCost(u, n)) + '</span></div>';
    }
    html += '</div></div>';
    if (r.ok && n > 0) html += '<div class="decide"><button class="btn primary" data-act="dwHire">' + tr('Hire {n}', { n: '<span data-dw-n>' + n + '</span>' }) + '</button><span class="grey">' + tr('to {name}\'s army', { name: esc(tr(l.name)) }) + '</span></div>';
    else html += '<p class="warn">' + Txt.why(r) + '</p>' + (r.go ? '<div class="decide">' + wayBtns(r) + '</div>' : '');
    return html;
  }
  // the dwelling's slider: the number and the cost move with it, the card is redrawn when it is let go
  function wireDwelling(win, obj) {
    const r = win.querySelector('.dwRange');
    if (!r) return;
    r.addEventListener('input', () => {
      win.querySelectorAll('[data-dw-n]').forEach((e) => { e.textContent = r.value; });
      const c = win.querySelector('[data-dw-cost]');
      if (c) c.innerHTML = Txt.atoms(unitCost(obj.unit, +r.value));
    });
    r.addEventListener('change', () => { dwPick.n = +r.value; UI.refresh(); });
  }
  // a settler's slider: the number moves with it, the card is redrawn when it is let go (the Found button's figure)
  function wireSettle(win) {
    win.querySelectorAll('.setRange').forEach((r) => {
      r.addEventListener('input', () => { const e = win.querySelector('[data-set-n="' + r.dataset.i + '"]'); if (e) e.textContent = r.value; });
      r.addEventListener('change', () => { settlePick.n[+r.dataset.i] = +r.value; UI.refresh(); });
    });
  }

  // a refusal's way out on a map card (its `go` would be taken for the card's own Go to a tile)
  const wayBtn = (g) => ColonyUI.goBtn(g).replace('data-act="go"', 'data-act="way"');
  // all the ways out of a shortage: what makes it, then the Exchange (ui/colony.js goBtns)
  const wayBtns = (r) => ColonyUI.goBtns(r).replace(/data-act="go"/g, 'data-act="way"');

  // the founding of a settlement: the stacks to leave (toggles: those that can live here; the others say what they
  // need), then Found with its price, or the refusal and its way out
  function settleBlock(l, obj, cond) {
    // (session 16h: the conditions are in the key — a pick made before a pulse kept creatures that can no longer live here,
    // and the card refused with no way out)
    const key = l.id + ':' + obj.id + ':' + cond.join('+') + ':' + l.army.map((s) => s.u + s.v + s.n).join(',');
    // (session 15b, owner's note 2: the first offer is SETTLE_MIN of the weakest creatures that can live here)
    if (settlePick.key !== key) { settlePick = { key, n: {} }; for (const e of minSettlers(l, obj)) settlePick.n[e.i] = e.n; keepOne(l); }
    if (!settlerStacks(l, obj).length) {
      const r = noSettlers(biomeAt(obj.x, obj.y), cond);
      return '<p class="warn">' + Txt.why(r) + '</p>' + (r.go ? '<div class="decide">' + wayBtn(r.go) + '</div>' : '');
    }
    let html = '<p>' + tr('Leave the creatures that can live here (at least {n}):', { n: SETTLE_MIN }) + '</p><div class="settlePick">';
    l.army.forEach((s, i) => {
      const ok = canLive(s, cond), k = settlePick.n[i] || 0;
      html += '<div class="setRow' + (ok ? '' : ' bad') + (k ? ' on' : '') + '">' + pic((c, sz) => Art.unit(s.u, c, sz / 2, sz / 2, sz * 0.9), 30) +
        '<span class="sName">' + Txt.stack(s) + ' <small class="grey">× ' + fmtStack(s.n) + '</small>' +
        (ok ? '' : ' <small class="warn">' + tr('needs {c}', { c: Txt.cond(cond.filter((c) => !tolOf(s).includes(c))) }) + '</small>') + '</span>' +
        (ok ? '<button class="btn small" data-act="setDec" data-i="' + i + '" aria-label="−1">−</button><input type="range" class="setRange" data-i="' + i + '" min="0" max="' + s.n + '" value="' + k + '" aria-label="' + tr('How many stay') + '">' +
          '<button class="btn small" data-act="setInc" data-i="' + i + '" aria-label="+1">+</button><b class="setN" data-set-n="' + i + '">' + k + '</b>' +
          '<button class="btn small" data-act="setAll" data-i="' + i + '">' + (k < s.n ? tr('All') : tr('None')) + '</button>' : '') + '</div>';
    });
    html += '</div>';
    const r = canSettle(l, settleList(), obj);
    if (r.ok) html += '<div class="decide"><button class="btn primary" data-act="settle">' + tr('Start the settlement') + '</button><span class="cost">' + Txt.atoms(r.cost) + ' · ' + tr('{n} creatures stay', { n: r.n }) + '</span></div>';
    // (session 11i: the whole army picked — the Leader keeps one: one button leaves one creature with it)
    else if (r.keep) html += '<div class="decide"><span class="warn">' + Txt.why(r) + '</span><button class="btn primary" data-act="setKeep">' + tr('Keep one with the Leader') + '</button></div>';
    else html += '<div class="decide"><span class="warn">' + Txt.why(r) + '</span>' + wayBtns(r) + '</div>';
    return html;
  }
  // session 11i (the 11h–11i playtest: a Leader with one stack of 9 lichens on a land site saw "A Leader keeps at least
  // one creature." and no button — the default picked the whole stack): the biggest picked stack leaves one creature
  function keepOne(l) {
    const picked = Object.keys(settlePick.n).map(Number).filter((i) => settlePick.n[i] > 0);
    if (picked.reduce((a, i) => a + settlePick.n[i], 0) < armyCount(l.army)) return;
    const big = picked.sort((a, b) => settlePick.n[b] - settlePick.n[a])[0];
    if (big !== undefined) settlePick.n[big] -= 1;
  }

  // ── a neutral ──
  UI.views.neutral = ({ n }) => {
    const u = UNITS[n.army[0].u], st = strengthOf(n, selLeader());
    const p = pic((c, s) => Art.unit(n.army[0].u, c, s / 2, s / 2, s * 0.9, { flip: true }));
    const guarded = n.guards ? objectById(n.guards) : null;
    let body = line('<b class="tone-' + st.tone + '">' + tr('About {n}', { n: aboutCount(armyCount(n.army)) }) + ' · ' + tr(st.full) + '</b>');
    if (n.boss) body += line(Txt.boss(n), 'warn');
    else if (n.hunter) body += line(hunterLine(n), 'warn');
    if (guarded) body += line(tr('Guards: {what}.', { what: guarded.t === 'source' ? tr(SOURCE_KINDS[guarded.kind].name) : guarded.t === 'blueprint' ? tr('Blueprint: {name}', { name: Txt.mol(guarded.mol) }) : tr(guarded.t === 'dwelling' && guarded.name ? guarded.name : OBJECT_TYPES[guarded.t].name) }));
    // session 9b: the other kinds of a mixed group (the sea cucumbers that shoot)
    for (const o of n.army.slice(1)) body += line(tr('Also in the group: {unit}', { unit: Txt.unit(o.u) }) + ' · ' + Txt.role(o.u));
    for (const t of Txt.traits(n.army[0].u)) body += line(t);   // session 11d
    body += line(tr(u.fact), 'fact');
    const go = near(n) ? '<div class="decide"><button class="btn primary" data-act="fight">' + tr('Fight') + '</button></div>' : goBlock(n.x, n.y, tr('Go next to it'));
    return { html: head(p, Txt.unit(n.army[0].u), Txt.biome(biomeAt(n.x, n.y))) + go + body, actions: Object.assign({ fight: () => UI.open('fight', { n }) }, goActions), onOpen: drawPics };
  };

  // where a hunter swims: tomorrow's target, or that it waits
  function hunterLine(n) {
    if (!n.active) return tr('A hunter: it starts to roam in week {n}.', { n: HUNTER_START_WEEK });
    if (n.guards) return tr('A hunter: it took your source and guards it now. Beat it to get the source back.');
    const p = hunterPlan(n);
    if (!p) return tr('A hunter: none of your sources or settlements is near, so it waits.');
    const what = p.target.kind === 'colony' ? tr('your settlement in the {biome}', { biome: Txt.biome(biomeAt(p.target.x, p.target.y)) }) : tr('your {src}', { src: tr(SOURCE_KINDS[objectById(p.target.id).kind].name) });
    return p.dist <= p.steps.length ? tr('A hunter: tonight it reaches {what}.', { what }) : tr('A hunter: it swims towards {what}, {n} steps away.', { what, n: p.dist });
  }

  // ── a biome (long press on a tile) ──
  UI.views.biome = ({ x, y }) => {
    const id = biomeAt(x, y), B = BIOMES[id];
    const p = pic((c, s) => { c.fillStyle = B.color; c.fillRect(6, 6, s - 12, s - 12); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.strokeRect(6, 6, s - 12, s - 12); });
    let body = '';
    if (B.impassable) body += line(tr(B.gives));
    else {
      const cond = condAt(x, y), after = condAfter(id), army = selLeader().army;
      body += line(tr('Conditions: {c}.', { c: Txt.condWords(cond) }));
      const who = whoCanLive(army, cond);
      body += line(who.length === army.length ? tr('Your whole army can live here.') : who.length ? tr('Can live here: {list}.', { list: who.map((s) => Txt.stack(s)).join(', ') }) : tr('Nobody in your army can live here: crossing costs × {k}.', { k: fmtDec(NOTOL_MOVE_MULT) }), who.length === army.length ? 'ok' : 'warn');
      body += line(tr('Move cost: {n}.', { n: fmtDec(B.move) }) + ' ' + tr(B.gives));
      const cat = chapterData().cat;
      body += line(after === null ? tr('After the {cat}: vanishes.', { cat: catLow(tr(cat.name)) }) :
        JSON.stringify(after) === JSON.stringify(B.cond) ? tr('After the {cat}: does not change.', { cat: catLow(tr(cat.name)) }) :
          tr('After the {cat}: becomes {c}.', { cat: catLow(tr(cat.name)), c: Txt.condWords(after) }), after === null ? 'warn' : '');
    }
    return { html: head(p, Txt.biome(id), '') + body, onOpen: drawPics };
  };

  // ── a Leader ──
  // a stat with the bonus of the Leader's molecules: "Defence 1 +2"
  function stat(name, l, k) {
    const b = leaderBonus(l, k);
    return '<span>' + tr(name) + ' <b>' + l[k] + '</b>' + (b ? '<small class="ok"> +' + b + '</small>' : '') + '</span>';
  }
  UI.views.leader = (data) => {
    const l = data.l;
    const p = pic((c, s) => Art.leader(G.kingdom, c, s / 2, s / 2 + 2, s * 0.95, { who: Art.leaderWho(l) }));   // (session 15d: this Leader's own creature)
    const col = colonyAt(l.x, l.y);
    let html = head(p, esc(tr(l.name)), tr('{kingdom} · level {n}', { kingdom: tr(KINGDOMS[G.kingdom].name), n: l.level }));
    if (l.picks && l.picks.length) html += '<div class="decide best"><span class="lead">' + tr('A new level: choose a skill.') + '</span><button class="btn primary" data-act="skill">' + tr('Choose a skill') + '</button></div>';
    else html += BlueprintUI.leaderTop(l);
    const sight = leaderBonus(l, 'sight');
    html += '<div class="stats">' + stat('Attack', l, 'att') + stat('Defence', l, 'def') + stat('Instinct', l, 'ins') +
      '<span>' + tr('Move') + ' <b>' + Txt.mp(l.mp) + ' / ' + leaderMaxMp(l) + '</b></span>' +
      (sight ? '<span>' + tr('Sight') + ' <b>' + LEADER_SIGHT + '</b><small class="ok"> +' + sight + '</small></span>' : '') +
      '<span>' + tr('Experience') + ' <b>' + l.exp + ' / ' + (LEADER_EXP[l.level] || '—') + '</b></span></div>';
    html += '<p class="grey insLine">' + Txt.insLine(G.kingdom) + '</p>';   // session 15b: what Instinct gives (owner's note 3)
    html += WaterUI.leaderLine(l);   // session 13c: a drink at a waterhole, its days left
    const sk = Object.keys(l.skills).filter((k) => l.skills[k]);
    if (sk.length) html += line(tr('Skills: {list}.', { list: sk.map((k) => tr(SKILLS[k].name) + ' ' + ['I', 'II', 'III'][l.skills[k] - 1]).join(', ') }));
    // the army as HMM3's slots: split a stack into a free slot, merge two of the same kind, swap (ui/troops.js)
    // session 11b, two realms: the army's realm as one icon (a mixed army moves only where the realms meet). Session 15a
    // (the owner's note 1): another Leader standing beside it — Meet opens the meeting window (ui/meet.js: both armies and
    // their molecules), in every chapter; the card keeps this Leader's own row (11b showed a second row here)
    const mb = leaderBeside(l);
    if (mb) html += '<div class="decide"><button class="btn primary" data-act="meet">' + tr('Meet {name}', { name: esc(tr(mb.name)) }) + '</button>' +
      '<span class="grey">' + tr('Stacks and molecules change hands. A meeting costs no move points.') + '</span></div>';
    const at = 'leader:' + l.id, armyOf = () => l.army;
    const rk = armyRealmKey(l.army);
    html += '<h3>' + tr('Army') + (rk && l.army.length ? ' <span class="realmTag">' + Txt.realm(rk) + '</span>' : '') + '</h3>';
    if (rk === 'mixed') html += line(tr('A mixed army moves only where water and land meet: the coast and the fords.'), 'warn');
    // session 12d: an army of flyers only (spec/chapter3.md › 9.2) crosses the river anywhere
    else if (twoRealms() && armyFlies(l.army) && rk !== 'both') html += line(tr('Flying army: crosses rivers. It never stops over the water.'), 'ok');
    // (session 15b: a strength bar on each slot against the strongest stack of the rows; Info in the hint)
    const max = Troops.maxStrength(l.army);
    html += (l.army.length ? '<div class="armySlots">' + Troops.row(at, 'army', l.army, { names: true, max }) +
      (Troops.dialog(at) ? Troops.dialogHtml(at, armyOf, { army: tr('Stays') }) : '<div class="tActs">' + Troops.hint(at, armyOf) + '</div>') + '</div>'
      : line(tr('No army: hire creatures in the capital.'), 'warn'));
    html += BlueprintUI.leaderMolecules(l);
    if (col && !data.back) html += '<div class="decide"><button class="btn" data-act="capital">' + tr('Open the colony') + '</button></div>';
    const move = (from, to, n) => rearrange(l.army, from.i, to.j, n);
    const troops = Troops.actions(at, armyOf, move, () => { Save.save(); UI.refresh(); Render.invalidatePath(); }, () => false,
      { back: { name: 'leader', data }, ownerOf: () => l });
    return { html, cls: 'wide', actions: Object.assign(troops, { meet: () => UI.open('meet', { l, m: mb }), capital: () => UI.open('colony', { col }), skill: () => UI.open('skill', { l, back: { name: 'leader', data } }) }, BlueprintUI.leaderActions(l, data)),
      onOpen: (win) => { drawPics(win); Troops.draw(win); Troops.wire(win); } };
  };

  // session 12e: "At pulse 1 you lose: 12 Proterogyrinus in the capital; the settlement in the Coal Swamp." (sim/habitat.js
  // pulseLoss; the threat card's step of a pulse and the survival list) → the line or ''
  function pulseLossText(k) {
    const lose = pulseLoss(k).map((e) => e.lost ? (e.capital ? tr('the capital') : tr('the settlement in the {biome}', { biome: Txt.biome(e.biome) }))
      : e.die.map(Txt.count).join(', ') + ' ' + (e.capital ? tr('in the capital') : tr('in the {biome}', { biome: Txt.biome(e.biome) })));
    return lose.length ? tr('At pulse {n} you lose: {list}.', { n: k, list: lose.join('; ') }) : '';
  }

  // ── the catastrophe: what will happen to each biome ──
  // Session 11e: a catastrophe in pulses (chapter 2) has two steps, "after pulse 1" and "at the end", with a switch (the
  // default: the next pulse): each biome red (dies), yellow (changes), green (stays) or grey (dead already) at that
  // step; the step of a pulse before the end lists what it takes from the colonies ("At the first pulse you lose: …"),
  // the step that kills the Master of the Era says so; the land rule is said under the goal.
  UI.views.threat = (data) => {
    const cat = chapterData().cat, K = chapterData().K[G.difficulty], P = catPulses(), multi = P.length > 1, done = pulsesDone();
    if (G.result) return { html: '<h2>' + cat.icon + ' ' + tr('The {cat} has come.', { cat: catLow(tr(cat.name)) }) + '</h2><div class="decide"><button class="btn primary" data-act="result" data-default>' + tr('Result') + '</button></div>', actions: { result: () => UI.open('result') } };
    const sel = (data && data.step) || 0;   // the pulse shown (1-based), 0: the next one
    const k = clamp(sel > done ? sel : done + 1, done + 1, P.length), p = P[k - 1], day = pulseDay(k - 1), left = Math.max(0, day - G.day);
    const sc = survivalCount(), cap = capital(), capB = biomeAt(cap.x, cap.y), np = nextPulse();
    let html = '<h2>' + (multi ? pulseIcon(k - 1) : cat.icon) + ' ' + (left === 1 ? tr('{cat} tomorrow', { cat: tr(multi ? p.name : cat.name) }) : tr('{cat} in {n} days', { cat: tr(multi ? p.name : cat.name), n: left })) + '</h2>';
    if (multi && done < P.length - 1) {
      html += '<div class="diffPick stepPick" role="group">' + P.map((q, i) => i < done ? '' : '<button data-act="step" data-k="' + (i + 1) + '" aria-pressed="' + (i + 1 === k) + '">' +
        (i === P.length - 1 ? tr('At the end: day {d}', { d: pulseDay(i) }) : tr('After pulse {n}: day {d}', { n: i + 1, d: pulseDay(i) })) + '</button>').join('') + '</div>';
    }
    html += line(tr('To pass the chapter, life must survive in {k} biomes: start settlements there with creatures that can live in them.', { k: K }) +
      (sc.needLand ? ' ' + tr('At least {l} of them on land: {list}.', { l: sc.needLand, list: biomesAfter().filter(landBiome).map(Txt.biome).join(', ') }) : ''), 'lead');
    const survTxt = sc.needLand ? tr('Will survive: {n} of {k} biomes · on land: {l}', { n: sc.will, k: sc.needed, l: sc.land }) : tr('Will survive: {n} of {k} biomes', { n: sc.will, k: sc.needed });
    html += '<div class="decide"><button class="btn primary" data-act="surv">' + survTxt + ' →</button>' +
      '<button class="btn" data-act="await">⏩ ' + (multi && np ? tr('Skip to day {d}', { d: np.day }) : tr('Await the {cat}', { cat: catLow(tr(cat.name)) })) + '</button></div>';
    if (typeof QuestUI !== 'undefined') html += QuestUI.threatLine();
    if (threatOf(capB) === 'red') html += line(tr('Your capital stands in the {biome}: it will die with it. Life goes on only in settlements in biomes that stay.', { biome: Txt.biome(capB) }), 'warn');
    // session 12e: a capital that stands until the end (chapter 3): at a pulse before it only its wet creatures die
    else if (capitalCounts() && capitalSafe(k) && threatStep(capB, k, true) === 'yellow') html += warnGo(tr('At pulse {k} your capital in the {biome} stands, but only its creatures that live in {c} stay: now {m}. At the end it needs {n} of them.', { k, biome: Txt.biome(capB), n: SETTLE_MIN, c: Txt.cond(condStage(capB, k)), m: colonyFate(cap, k).n }), colonyFate(cap, k).survives ? null : Mentor.airGo(condStage(capB, k)));
    else if (capitalCounts() && threatStep(capB, k, true) === 'yellow') html += warnGo(tr('After it your capital in the {biome} lives on only with {n} creatures that live in {c} in its garrison: now {m}.', { biome: Txt.biome(capB), n: SETTLE_MIN, c: Txt.cond(condStage(capB, k)), m: colonyFate(cap, k).n }), colonyFate(cap, k).survives ? null : Mentor.airGo());
    // session 11g2: on a pulse's step too, the capital that would die at the end, and no colony on land two weeks before
    // the end while too few biomes keep life — each with its way out (ui/mentor.js airGo, landGo)
    else if (capitalCounts() && multi && k < P.length && threatStep(capB, P.length, true) === 'yellow' && !colonyFate(cap, P.length).survives) {
      html += warnGo(tr('At the end your capital in the {biome} lives on only with {n} creatures that live in {c} in its garrison: now {m}.', { biome: Txt.biome(capB), n: SETTLE_MIN, c: Txt.cond(condStage(capB, P.length)), m: colonyFate(cap, P.length).n }), Mentor.airGo());
    }
    if (Mentor.landLate()) html += warnGo(tr('No colony on land yet: life stays in too few biomes. The land biomes that stay: {list}.', { list: biomesAfter().filter(landBiome).map(Txt.biome).join(', ') }), Mentor.landGo());
    // what this pulse takes from the colonies (a pulse before the end)
    if (k < P.length) {
      const lose = pulseLossText(k);
      if (lose) html += line(lose, 'warn');
    }
    // the Master of the Era dies with its biome at this step
    const boss = G.neutrals.find((n) => n.boss);
    if (multi && boss && deathPulse(biomeAt(boss.x, boss.y)) === k - 1) html += line(tr('The Master of the Era dies with the {biome} on day {d}: beat it before then.', { biome: Txt.biome(biomeAt(boss.x, boss.y)), d: day }));
    // session 14e: chapter 5's Master starves in the dark week (the step of the asteroid says it)
    const bsd = multi && boss && typeof starveDayOf === 'function' ? starveDayOf(boss) : null;
    if (bsd && p.starve) html += line(tr('The Master of the Era starves on day {d}, {n} days after the asteroid: beat it before the dark.', { d: bsd, n: bsd - day }), 'warn');
    else if (bsd && G.starve && bsd > G.day) html += line(tr('The Master of the Era starves in the dark on day {d}: beat it before then.', { d: bsd }), 'warn');
    // session 14c: a step that brings 🌑 or the fall of the Light says so (ui/light.js)
    if (typeof LightUI !== 'undefined') html += LightUI.threatLines(k);
    // session 16e: chapter 6's sea falls — the Shelf becomes land, the land joins (the map's `landAreas`): America on foot
    if (multi && p.dries && p.dries.length) {
      const LA = (MAPS[chapterData().map] || {}).landAreas;
      html += line(tr('The sea falls 120 m: the {biome} becomes land. Sea creatures there lose their home.', { biome: p.dries.map(Txt.biome).join(', ') }) +
        (LA && LA[k] === 1 && LA[k - 1] > 1 ? ' ' + tr('Then a land army can walk to America.') : ''), 'warn');
    }
    html += '<ul class="threat">';
    for (const id in cat.changes) {
      const B = BIOMES[id], after = condStage(id, k);
      const kind = multi ? threatStep(id, k, true) : threatOf(id);
      // (session 13e: a biome with its own words: chapter 4's rift under lava, the sour Tethys)
      const what = kind === 'dead' ? tr('dead already') : after === null && deadWords(id) ? tr(deadWords(id).will) : after === null ? (cat.deadPassable ? tr('dies: the water loses its oxygen') : tr('vanishes: the sea retreats'))
        : kind === 'green' ? tr('does not change') : tr('becomes {c}', { c: Txt.condWords(after) });
      html += '<li class="' + kind + '"><span class="sw" style="background:' + B.color + '"></span><b>' + Txt.biome(id) + '</b><span class="what">' + what + '</span></li>';
    }
    html += '</ul>' + line(tr(cat.why), 'fact');
    return { html, cls: 'wide', actions: { surv: () => UI.open('survival'), await: () => UI.open('awaitCat'), result: () => UI.open('result'),
      step: (b) => UI.open('threat', { step: +b.dataset.k }), go: (b) => ColonyUI.go(JSON.parse(b.dataset.go), { name: 'threat' }) } };
  };

  // ── the stock and the day's income ──
  // session 15c (the owner's note 10): each line's number is the net of the day — what comes in minus what the
  // buildings use at night (sim/economy.js dayFlows) — and its "i" opens the line: who makes how much and who uses how
  // much where, each from the biggest
  // (a line opened stays open only while the card is on screen: a new opening shows the plain list)
  let flowOpen = null;
  GameEvents.on('uiClose', () => { flowOpen = null; });
  GameEvents.on('uiOpen', ({ name, refresh }) => { if (name !== 'stock' || !refresh) flowOpen = null; });
  function flowWho(e) {
    // (session 16c: warm blood's night food, "Warm blood: <colony or Leader>", ui/climate.js)
    if (e.warm && typeof ClimateUI !== 'undefined') return ClimateUI.flowWho(e);
    if (e.col) { const c = colonyById(e.col); return '<b>' + (c ? esc(tr(colonyName(c))) : '') + '</b> · ' + (e.who === 'Colony Centre' && c && !c.capital ? tr('Settlement') : esc(tr(e.who))); }
    if (e.leader) return '<b>' + esc(tr(e.who)) + '</b> · ' + tr('army');
    return '<b>' + esc(tr(e.who)) + '</b>';
  }
  function flowRow(k, f, mol) {
    const li = (list, sign) => list.map((e) => '<li><span>' + flowWho(e) + '</span><span class="num ' + (sign === '+' ? 'ok' : 'warn') + '">' + sign + fmtNum(e.n) + '</span></li>').join('');
    return '<tr class="flowRow"><td colspan="3"><div class="flows" data-row="flow-' + k + '"><div><h4>' + tr('Makes') + '</h4><ul class="flowList">' + (f.make.length ? li(f.make, '+') : '<li class="grey">' + tr('nothing yet') + '</li>') + '</ul></div>' +
      '<div><h4>' + tr('Uses') + '</h4><ul class="flowList">' + (f.use.length ? li(f.use, '−') : '<li class="grey">' + (mol ? tr('Spent when you hire, build or evolve: not every night.') : tr('Nothing uses it tonight.')) + '</li>') + '</ul></div></div></td></tr>';
  }
  function flowCell(k, f, text) {
    if (!f || (!f.make.length && !f.use.length)) return '<td class="num"></td>';
    return '<td class="num"><button class="flowBtn ' + (f.net < 0 ? 'warn' : 'ok') + '" data-act="flow" data-k="' + k + '" aria-expanded="' + (flowOpen === k) + '">' + text + '<span class="iDot" aria-hidden="true">i</span></button></td>';
  }
  UI.views.stock = () => {
    const flows = dayFlows();
    let html = '<h2>' + tr('Atoms and molecules') + '</h2><table class="tbl"><tbody>';
    for (const a of STOCK_ATOMS) {
      const f = flows[a], n = f ? Math.round(f.net * 10) / 10 : 0;
      html += '<tr><td>' + Txt.atom(a) + ' ' + tr(ATOMS[a].name) + '</td><td class="num">' + fmtNum(G.stock[a]) + '</td>' +
        flowCell(a, f, (n < 0 ? '−' : '+') + fmtNum(Math.abs(n)) + ' ' + tr('a day')) + '</tr>';
      if (flowOpen === a && f) html += flowRow(a, f, false);
    }
    html += '<tr><td>' + Txt.atom('H') + ' ' + Txt.atom('O') + ' ' + tr('Hydrogen and oxygen') + '</td><td class="num">∞</td><td class="grey">' + tr('from water') + '</td></tr>';
    for (const k in STOCK_MOLECULES) {
      if (!HUD.molMatters(k)) continue;
      const f = flows[k];
      html += '<tr><td><button class="link" data-act="mol" data-k="' + k + '">' + Txt.molName(k) + '</button> <small class="grey">' + tr(STOCK_MOLECULES[k].role) + '</small></td><td class="num">' + fmtNum(G.stock[k]) + '</td>' +
        flowCell(k, f, tr('+{n} tonight', { n: fmtNum(f ? f.net : 0) })) + '</tr>';
      if (flowOpen === k && f) html += flowRow(k, f, true);
    }
    html += '</tbody></table>';
    // session 16c: the warm creatures that tonight's Sugar will not feed, with the way to Sugar (ui/climate.js)
    if (typeof ClimateUI !== 'undefined') html += ClimateUI.stockLine(flows);
    // session 11d, `fixNitrogen`: the colonies whose soil bacteria take nitrogen from the air (sim/traits.js)
    for (const c of G.colonies) { const n = typeof colonyFixN === 'function' ? colonyFixN(c) : 0; if (n) html += line(tr('Soil bacteria in a garrison ({name}) take nitrogen from the air: +{n} N a day.', { name: c.capital ? tr('Capital') : Txt.biome(biomeAt(c.x, c.y)), n }), 'ok'); }
    if (!G.objects.some((o) => o.t === 'source' && o.owner === 'player')) html += line(tr('Capture atom sources on the map: stand on a rock with an atom ball.'), 'lead');
    html += line(tr('Life is built from atoms: carbon makes the skeleton of every molecule, nitrogen is in proteins and DNA, phosphorus in DNA.'), 'fact');
    return { html, cls: 'stockWin', actions: { go: (b) => ColonyUI.go(JSON.parse(b.dataset.go), { name: 'stock' }), mol: (b) => UI.open('molecule', { k: b.dataset.k }), flow: (b) => { flowOpen = flowOpen === b.dataset.k ? null : b.dataset.k; UI.refresh(); } } };
  };

  // ── planet O₂: the air, the week's balance, what big creatures need ──
  UI.views.air = () => {
    const w = G.o2Week || { photo: 0, breath: 0 }, breath = breathingOfWeek();
    let html = '<h2>' + tr('Planet oxygen: {n} %', { n: fmtDec(G.o2, 2) }) + '</h2>';
    html += '<table class="tbl"><tbody>' +
      '<tr><td>' + tr('Photosynthesis this week') + '</td><td class="num ok">+' + fmtDec(w.photo, 2) + '&nbsp;%</td></tr>' +
      '<tr><td>' + tr('Breathing at the end of the week') + ' <small class="grey">' + tr('{n} big creature|{n} big creatures', { n: breathers() }) + '</small></td><td class="num warn">' + (breath ? '−' : '') + fmtDec(breath, 2) + '&nbsp;%</td></tr>';
    // session 12c, chapter 3: the Peat Bogs, the rotting of dead plants, a fire (sim/air.js)
    const ch3 = !!chapterData().fire;
    if (ch3) {
      html += '<tr><td>' + tr('Peat Bogs this week') + '</td><td class="num ok">+' + fmtDec(w.bog || 0, 2) + '&nbsp;%</td></tr>';
      const rot = typeof rotOfWeek === 'function' ? rotOfWeek() : 0;
      if (rot > 0) html += '<tr><td>' + tr('Dead plants rot at the end of the week') + '</td><td class="num warn">−' + fmtDec(rot, 2) + '&nbsp;%</td></tr>';
      if (w.fire) html += '<tr><td>🔥 ' + tr('Fire') + '</td><td class="num warn">' + o2Delta(w.fire) + '&nbsp;%</td></tr>';
    }
    // session 14e: chapter 5 (Light) — the rotting of the week's end too, as the HUD chip counts it
    if (!ch3 && typeof lightOn === 'function' && lightOn()) {
      const rot = typeof rotOfWeek === 'function' ? rotOfWeek() : 0;
      if (rot > 0) html += '<tr><td>' + tr('Dead plants rot at the end of the week') + '</td><td class="num warn">−' + fmtDec(rot, 2) + '&nbsp;%</td></tr>';
    }
    if (G.o2Last) html += '<tr><td class="grey">' + tr('Last week') + '</td><td class="num grey">' + o2Delta(Object.values(G.o2Last).reduce((a, x) => a + (+x || 0), 0)) + '&nbsp;%</td></tr>';
    html += '</tbody></table>';
    if (ch3) html += o2Meter();
    if (typeof lightLow === 'function' && lightLow()) html += line(tr('In the dark plants make almost no oxygen, and breathing and rotting go on: the oxygen falls.'), 'warn');
    // (session 11c: the chapter's own needs — chapter 2: 16 % and 17 %)
    const NEED = chapterData().o2Need || O2_NEED;
    const need = Object.keys(NEED).map((t) => tr('level {t} — {n} %', { t, n: NEED[t] })).join(', ');
    html += line(tr('Big creatures need oxygen: {list}.', { list: need }), G.o2 < NEED[4] ? 'warn' : '');
    if (ch3) {
      // the giants of the line ask more (their own `o2`)
      const giants = KINGDOMS[G.kingdom].lines && KINGDOMS[G.kingdom].lines[G.chapter] ? KINGDOMS[G.kingdom].lines[G.chapter].flat().filter((u) => UNITS[u] && UNITS[u].o2 > NEED[UNITS[u].tier]) : [];
      if (giants.length) html += line(tr('The giant insects need more: {list}. They breathe through thin tubes, and oxygen moves in them slowly.', { list: giants.map((u) => Txt.unit(u) + ' ' + UNITS[u].o2 + ' %').join(', ') }), G.o2 < Math.min(...giants.map((u) => UNITS[u].o2)) ? 'warn' : '');
      if (G.fire) html += line('🔥 ' + tr('A fire week: a patch of forest will burn in {n} days. It is marked on the map.', { n: Math.max(0, G.fire.day - G.day) }), 'warn');
      else if (G.o2 >= FIRE_WARN_O2) html += line('🔥 ' + tr('Fire risk: from {n} % oxygen even wet plants burn. Pause your Peat Bogs to stay below it.', { n: FIRE_RISK_O2 }), 'warn');
      else html += line(tr('From {n} % oxygen fires come: a week before, the map shows where.', { n: FIRE_RISK_O2 }), 'grey');
    }
    html += '<h3>' + tr('What air is made of') + '</h3><div class="air">' +
      '<span class="airN" style="flex:78">' + tr('nitrogen 78 %') + '</span><span class="airO" style="flex:21">' + tr('oxygen 21 %') + '</span><span class="airR" style="flex:2"></span></div>';
    // session 11c: chapter 2 has the CO₂ bar (only shown: plants take carbon dioxide out of the air; its mark is today's level), its own era's fact
    // and, from FIRE_O2, the fire fact
    if (ch3 && typeof G.co2 === 'number') {
      const start = chapterData().co2Start, pct = Math.round(100 * G.co2 / start);
      html += '<h3>' + tr('Carbon dioxide: {n} times more than today', { n: fmtDec(G.co2, 1) }) + '</h3>' +
        '<div class="co2Bar"><span class="co2Fill" style="width:' + pct + '%"></span><span class="co2Now" style="left:' + Math.round(100 / start) + '%">' + tr('today') + '</span></div>' +
        line(tr('Plants take carbon dioxide out of the air, and buried plants keep it. Little CO₂ means a cold climate: the South Pole is under ice.'), 'fact');
      html += line(tr('In the Carboniferous, scientists think, the air had about 30 % oxygen at its peak. The game starts at {n} %, as today.', { n: fmtDec(chapterData().o2Start) }), 'fact');
    } else if (typeof G.co2 === 'number' && chapterData().co2Start) {
      const start = chapterData().co2Start, pct = Math.round(100 * G.co2 / start);
      // (session 16c: chapter 6's last step has less CO₂ than today: × 0.65)
      html += '<h3>' + (G.co2 < 1 ? tr('Carbon dioxide: less than today (× {n})', { n: fmtDec(G.co2, 2) }) : tr('Carbon dioxide: {n} times more than today', { n: fmtDec(G.co2, 1) })) + '</h3>' +
        '<div class="co2Bar"><span class="co2Fill" style="width:' + pct + '%"></span><span class="co2Now" style="left:' + Math.round(100 / start) + '%">' + tr('today') + '</span></div>' +
        line(tr('Plants take carbon dioxide out of the air. Less of it means a cooler climate.'), 'fact');
      // (session 16c: chapter 6 — the CO₂ bar falls at each step of the ice age, the Temperature chip shows the cold it brings)
      if (typeof tempOn === 'function' && tempOn()) html += line(tr('In the age of mammals the CO₂ fell step by step, and the Earth cooled from {a} °C to {b} °C: the Temperature chip shows it.', { a: chapterData().temp, b: tempSteps().slice(-1)[0].temp }), 'fact');
      else html += line(tr('In the Devonian, scientists think, the air had about 15 to 25 % oxygen. The game starts at {n} %.', { n: fmtDec(chapterData().o2Start) }), 'fact');
      if (G.o2 >= FIRE_O2) html += line(tr('Fire needs oxygen: the oldest charcoal is 420 million years old. From then on the air had enough oxygen for wildfires.'), 'fact');
    } else html += line(tr('Today the air is 78 % nitrogen, 21 % oxygen and 1 % other gases. In the Ordovician there was only about {n} % oxygen.', { n: fmtDec(chapterData().o2Start) }), 'fact');
    html += line(tr('Photosynthesis adds oxygen, breathing uses it. Big creatures need more oxygen.'), 'fact');
    return { html };
  };
  // session 12c: the O₂ meter of chapter 3 — 15 to 35 %, the marks of levels 4 and 5, the giant insects and the fire
  function o2Meter() {
    const lo = 15, hi = 35, at = (v) => Math.round(100 * (v - lo) / (hi - lo)), NEED = chapterData().o2Need || O2_NEED;
    const marks = [[NEED[4], NEED[4] + ' %'], [NEED[5], NEED[5] + ' %'], [28, '28 %'], [FIRE_RISK_O2, '🔥 ' + FIRE_RISK_O2 + ' %']];
    return '<div class="o2Meter"><span class="o2Fill' + (G.o2 >= FIRE_RISK_O2 ? ' hot' : '') + '" style="width:' + at(clamp(G.o2, lo, hi)) + '%"></span>' +
      '<span class="o2Fire" style="left:' + at(FIRE_RISK_O2) + '%"></span>' +
      marks.map(([v, t]) => '<span class="o2Mark" style="left:' + at(v) + '%"><i></i>' + t + '</span>').join('') + '</div>';
  }
  // a change of O₂ with its sign: "+0.53", "−0.10"
  function o2Delta(d) { return (d > 0 ? '+' : '') + fmtDec(d, 2); }

  // ── the menu ──
  UI.views.menu = () => {
    const sci = Settings.get('science'), hints = Settings.get('hints') !== false, mentor = Settings.get('mentor');
    let html = '<h2>' + tr('Menu') + '</h2><div class="menuBtns">' +
      '<button class="btn primary" data-act="close" data-default>' + tr('Continue') + '</button>' +
      '<div class="twoBtns"><button class="btn" data-act="book">📜 ' + tr('Blueprint Book') + '</button>' +
      '<button class="btn" data-act="atlas">📖 ' + tr('Atlas of Life') + '</button></div>' +
      (G && G.bed ? '<div class="twoBtns"><button class="btn" data-act="fosMap">🧩 ' + tr('Fossil map') + '</button><button class="btn" data-act="earth">🌍 ' + tr('Earth screen') + '</button></div>' +
        '<div class="twoBtns"><button class="btn" data-act="games">' + tr('Saved games') + '</button><button class="btn" data-act="toStart">' + tr('Save and go to the start screen') + '</button></div></div>'
        : '<div class="twoBtns"><button class="btn" data-act="earth">🌍 ' + tr('Earth screen') + '</button><button class="btn" data-act="games">' + tr('Saved games') + '</button></div>' +
      '<button class="btn" data-act="toStart">' + tr('Save and go to the start screen') + '</button></div>');
    const snd = Settings.sound();
    html += '<h3>' + tr('Sound') + '</h3><div class="diffPick sci" role="group">' +
      '<button data-act="sound" data-v="on" aria-pressed="' + snd + '">' + tr('On') + '</button>' +
      '<button data-act="sound" data-v="off" aria-pressed="' + !snd + '">' + tr('Off') + '</button></div>';
    html += '<h3>' + tr('Mentor\'s hints') + '</h3><div class="diffPick sci" role="group">' +
      '<button data-act="hints" data-v="on" aria-pressed="' + hints + '">' + tr('On') + '</button>' +
      '<button data-act="hints" data-v="off" aria-pressed="' + !hints + '">' + tr('Off') + '</button></div>';
    html += '<h3>' + tr('Mentor') + '</h3><div class="mentorPick" role="group">' +
      MENTOR_IDS.map((m) => '<button class="pickBtn" data-act="mentor" data-v="' + m + '" aria-pressed="' + (mentor === m) + '">' + Mentor.face(30, m) + '<span>' + esc(tr(MENTORS[m].name)) + '<small>' + tr(MENTORS[m].science) + '</small></span></button>').join('') +
      '<button class="pickBtn" data-act="mentor" data-v="" aria-pressed="' + !mentor + '"><span>🎲 ' + tr('A new one each game') + '</span></button></div>';
    html += '<h3>' + tr('Science mode') + '</h3><div class="diffPick sci" role="group">' +
      '<button data-act="sci" data-v="basic" aria-pressed="' + (sci !== 'advanced') + '">' + tr('Basic') + '</button>' +
      '<button data-act="sci" data-v="advanced" aria-pressed="' + (sci === 'advanced') + '">' + tr('Advanced') + '</button></div>';
    html += line(sci === 'advanced' ? tr('Reactions as equations with the atoms counted on each side (grades 6–7).') : tr('Reactions in words and pictures (grades 4–5).'), 'grey');
    html += line(tr('The game saves itself after every day.'), 'grey');
    return { html, cls: 'menuWin', actions: { book: () => UI.open('book', { back: { name: 'menu' } }), atlas: () => UI.open('atlas', { back: { name: 'menu' } }),
      earth: () => UI.open('earth', { back: { name: 'menu' } }), fosMap: () => UI.open('fossilMap', { back: { name: 'menu' } }), games: () => { Save.save(); UI.open('games', { back: { name: 'menu' } }); }, toStart: () => { UI.close(); Play.toStart(); }, sci: (b) => { Settings.set('science', b.dataset.v); UI.refresh(); },
      hints: (b) => { Settings.set('hints', b.dataset.v === 'on'); HUD.update(); UI.refresh(); },
      sound: (b) => { Settings.setSound(b.dataset.v === 'on'); UI.refresh(); },
      mentor: (b) => { Settings.set('mentor', b.dataset.v || null); if (G && b.dataset.v) G.mentor = b.dataset.v; HUD.update(); UI.refresh(); } } };
  };

  return { drawPics, pic, pulseLossText };
})();
