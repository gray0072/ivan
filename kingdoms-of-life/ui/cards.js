'use strict';

// Kingdoms of Life — the cards of the map (docs/game-ui.md: the decision first, every refusal with its way out):
// an object, a neutral, a biome (long press), a Leader, the capital, and the HUD's cards — the catastrophe and what it
// will do to each biome, the stock of atoms and molecules with the day's income, the planet's oxygen — and the menu.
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
  const grey = (html) => line(html, 'grey');

  // the decision for a tile: "Go · 6 move points" or why not
  function goBlock(x, y, label) {
    const l = selLeader();
    if (l.x === x && l.y === y) return line(tr('Your Leader is here.'), 'ok');
    const p = findPath(l, x, y);
    if (!p) return grey(tr('No way there yet: explore the map to find a way.'));
    const when = p.days > 1 ? tr('arrives in {n} days', { n: p.days }) : tr('today');
    return '<div class="decide"><button class="btn primary" data-act="go" data-x="' + x + '" data-y="' + y + '">' + (label || tr('Go')) + '</button>' +
      '<span class="cost">' + tr('{n} move points', { n: Txt.mp(p.total) }) + ' · ' + when + '</span></div>';
  }
  const goActions = { go: (b) => { UI.close(); Play.goTo(+b.dataset.x, +b.dataset.y); } };

  // ── an object ──
  UI.views.object = ({ obj }) => {
    const T = OBJECT_TYPES[obj.t], biome = biomeAt(obj.x, obj.y);
    const p = pic((c, s) => Art.object(obj, c, s / 2, s / 2, s));
    let title = tr(T.name), sub = Txt.biome(biome), body = '';
    const guard = guardOf(obj);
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
      sub = Txt.formula(m.formula) + ' · ' + sub;
      body += line(m.kind === 'building' ? tr('Assemble it to open the {b}.', { b: Txt.building(m.opens) }) : tr('An artifact for the Leader: {bonus}.', { bonus: tr(m.bonusText) }));
      body += line(tr('Assembly costs {atoms}.', { atoms: Txt.atoms(m.cost) }));
      body += line(tr(m.does), 'fact');
    } else if (obj.t === 'snow') {
      body += line(tr('Gather it: {atoms}.', { atoms: Txt.atoms({ C: obj.C, N: obj.N }) }));
      body += line(tr(T.what), 'fact');
    } else if (obj.t === 'fossil') {
      const used = obj.used.includes(selLeader().id);
      body += line(used ? tr('Your Leader has already studied it.') : tr('Study it: +{n} experience.', { n: obj.exp }), used ? 'grey' : '');
      body += line(tr(T.what), 'fact');
      if (used) decision = '';
    } else if (obj.t === 'spring') {
      const used = obj.used.includes(selLeader().id);
      body += line(used ? tr('Your Leader has already drunk from it.') : tr(T.what, { n: SPRING_BONUS, stat: tr(STAT_NAMES[obj.stat]) }), used ? 'grey' : '');
      if (used) decision = '';
    } else if (obj.t === 'current') {
      body += line(tr('Carries a Leader to the {b}.', { b: Txt.biome(biomeAt(obj.to.x, obj.to.y)) }));
      body += line(tr(T.what), 'fact');
    } else if (obj.t === 'whirlpool') {
      const pr = objectById(obj.pair);
      body += line(tr('Throws a Leader out in the {b}.', { b: Txt.biome(biomeAt(pr.x, pr.y)) }));
    } else if (obj.t === 'site') {
      body += line(tr(T.what));
      const cond = condAt(obj.x, obj.y), who = whoCanLive(selLeader().army, cond);
      body += line(tr('Conditions here: {c}.', { c: Txt.condWords(cond) }));
      body += line(who.length ? tr('Can live here: {list}.', { list: who.map((s) => Txt.unit(s.u)).join(', ') }) : tr('Nobody in the army can live here yet.'), who.length ? 'ok' : 'warn');
      body += grey(tr('Founding settlements comes in a later version.'));
    } else if (obj.t === 'lair') {
      body += line(tr(T.what));
    }
    if (guard) {
      const st = strengthOf(guard, selLeader());
      decision = line(tr('Guarded by {name}: about {n}, {word}.', { name: Txt.unit(guard.army[0].u), n: aboutCount(armyCount(guard.army)), word: tr(st.full) }), 'warn') +
        (guard.boss ? '' : goBlock(guard.x, guard.y, tr('Go next to the guard'))) + grey(tr('Battles come in a later version.'));
    }
    return { html: head(p, title, sub) + decision + body, actions: goActions, onOpen: drawPics };
  };

  // ── a neutral ──
  UI.views.neutral = ({ n }) => {
    const u = UNITS[n.army[0].u], st = strengthOf(n, selLeader());
    const p = pic((c, s) => Art.unit(n.army[0].u, c, s / 2, s / 2, s * 0.9, { flip: true }));
    const guarded = n.guards ? objectById(n.guards) : null;
    let body = line('<b class="tone-' + st.tone + '">' + tr('About {n}', { n: aboutCount(armyCount(n.army)) }) + ' · ' + tr(st.full) + '</b>');
    if (n.boss) body += line(tr('The Master of the Era. Beat it for the ATP blueprint and a star.'), 'warn');
    else if (n.hunter) body += line(n.active ? tr('A hunter: it roams towards your sources and settlements.') : tr('A hunter: it starts to roam in week {n}.', { n: HUNTER_START_WEEK }), 'warn');
    if (guarded) body += line(tr('Guards: {what}.', { what: guarded.t === 'source' ? tr(SOURCE_KINDS[guarded.kind].name) : guarded.t === 'blueprint' ? tr('Blueprint: {name}', { name: Txt.mol(guarded.mol) }) : tr(OBJECT_TYPES[guarded.t].name) }));
    body += line(tr(u.fact), 'fact');
    body += grey(tr('Battles come in a later version.'));
    const go = n.boss ? '' : goBlock(n.x, n.y, tr('Go next to it'));
    return { html: head(p, Txt.unit(n.army[0].u), Txt.biome(biomeAt(n.x, n.y))) + go + body, actions: goActions, onOpen: drawPics };
  };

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
      body += line(who.length === army.length ? tr('Your whole army can live here.') : who.length ? tr('Can live here: {list}.', { list: who.map((s) => Txt.unit(s.u)).join(', ') }) : tr('Nobody in your army can live here: crossing costs × {k}.', { k: fmtDec(NOTOL_MOVE_MULT) }), who.length === army.length ? 'ok' : 'warn');
      body += line(tr('Move cost: {n}.', { n: fmtDec(B.move) }) + ' ' + tr(B.gives));
      const cat = chapterData().cat;
      body += line(after === null ? tr('After the {cat}: vanishes.', { cat: tr(cat.name).toLowerCase() }) :
        JSON.stringify(after) === JSON.stringify(B.cond) ? tr('After the {cat}: does not change.', { cat: tr(cat.name).toLowerCase() }) :
          tr('After the {cat}: becomes {c}.', { cat: tr(cat.name).toLowerCase(), c: Txt.condWords(after) }), after === null ? 'warn' : '');
    }
    return { html: head(p, Txt.biome(id), '') + body, onOpen: drawPics };
  };

  // ── a Leader ──
  function armyHtml(army) {
    return '<div class="army">' + army.map((s, i) => {
      const u = UNITS[s.u];
      return '<div class="stack">' + pic((c, sz) => Art.unit(s.u, c, sz / 2, sz / 2, sz * 0.9), 48) +
        '<b>' + s.n + '</b><span>' + Txt.unit(s.u) + '</span><small>' + tr('Level {n}', { n: u.tier }) + (u.tol.length ? ' · ' + Txt.cond(tolOf(s)) : '') + '</small></div>';
    }).join('') + '</div>';
  }
  UI.views.leader = ({ l }) => {
    const p = pic((c, s) => Art.leader(G.kingdom, c, s / 2, s / 2 + 2, s * 0.95));
    const col = colonyAt(l.x, l.y);
    let html = head(p, esc(tr(l.name)), tr('{kingdom} · level {n}', { kingdom: tr(KINGDOMS[G.kingdom].name), n: l.level }));
    html += '<div class="stats">' +
      '<span>' + tr('Attack') + ' <b>' + l.att + '</b></span><span>' + tr('Defence') + ' <b>' + l.def + '</b></span>' +
      '<span>' + tr('Instinct') + ' <b>' + l.ins + '</b></span><span>' + tr('Move') + ' <b>' + Txt.mp(l.mp) + ' / ' + leaderMaxMp(l) + '</b></span>' +
      '<span>' + tr('Experience') + ' <b>' + l.exp + ' / ' + (LEADER_EXP[l.level] || '—') + '</b></span></div>';
    html += '<h3>' + tr('Army') + '</h3>' + armyHtml(l.army);
    if (col) html += '<div class="decide"><button class="btn" data-act="capital">' + tr('Capital') + '</button></div>';
    return { html, actions: { capital: () => UI.open('capital', { col }) }, onOpen: drawPics };
  };

  // ── the capital ──
  UI.views.capital = ({ col }) => {
    const p = pic((c, s) => Art.colony(col, c, s / 2, s / 2 + 4, s * 0.95, KINGDOMS[G.kingdom].color));
    let html = head(p, tr('Capital'), Txt.biome(biomeAt(col.x, col.y)));
    html += line(tr('+{n} C a day from the water.', { n: CENTRE_C[col.b.centre - 1] }), 'ok');
    html += '<h3>' + tr('Buildings') + '</h3><ul class="list">';
    for (const k in col.b) {
      const t = BUILDINGS[k].tier;
      html += '<li><b>' + Txt.building(k) + '</b>' + (k === 'centre' ? ' · ' + tr('level {n}', { n: col.b[k] }) : '') +
        (t ? ' · ' + tr('{n} {unit} to hire', { n: col.avail[t] || 0, unit: Txt.unit(baseUnitOf(G.kingdom, t)) }) : '') + '</li>';
    }
    html += '</ul>' + line(tr('The capital stands in the Warm Shallows: they will vanish in the {cat}. Spread out!', { cat: tr(chapterData().cat.name).toLowerCase() }), 'warn');
    html += grey(tr('Building and hiring come in a later version.'));
    html += goBlock(col.x, col.y);
    return { html, actions: goActions, onOpen: drawPics };
  };

  // ── the catastrophe: what will happen to each biome ──
  UI.views.threat = () => {
    const cat = chapterData().cat, left = daysLeft(), K = chapterData().K[G.difficulty];
    let html = '<h2>' + cat.icon + ' ' + tr('{cat} in {n} days', { cat: tr(cat.name), n: left }) + '</h2>';
    html += line(tr('To pass the chapter, life must survive in {k} biomes: found settlements there with creatures that can live in them.', { k: K }), 'lead');
    html += '<ul class="threat">';
    for (const id in cat.changes) {
      const after = cat.changes[id], B = BIOMES[id];
      const kind = after === null ? 'red' : JSON.stringify(after) === JSON.stringify(B.cond) ? 'green' : 'yellow';
      const what = after === null ? tr('vanishes: the sea retreats') : kind === 'green' ? tr('does not change') : tr('becomes {c}', { c: Txt.condWords(after) });
      html += '<li class="' + kind + '"><span class="sw" style="background:' + B.color + '"></span><b>' + Txt.biome(id) + '</b><span class="what">' + what + '</span></li>';
    }
    html += '</ul>' + line(tr(cat.why), 'fact');
    return { html, cls: 'wide' };
  };

  // ── the stock and the day's income ──
  UI.views.stock = () => {
    const { inc } = dailyIncome();
    let html = '<h2>' + tr('Atoms and molecules') + '</h2><table class="tbl"><tbody>';
    for (const a of STOCK_ATOMS) {
      html += '<tr><td>' + Txt.atom(a) + ' ' + tr(ATOMS[a].name) + '</td><td class="num">' + fmtNum(G.stock[a]) + '</td><td class="num ok">' +
        (inc[a] ? '+' + fmtNum(inc[a]) + ' ' + tr('a day') : '') + '</td></tr>';
    }
    html += '<tr><td>' + Txt.atom('H') + ' ' + Txt.atom('O') + ' ' + tr('Hydrogen and oxygen') + '</td><td class="num">∞</td><td class="grey">' + tr('from water') + '</td></tr>';
    for (const k in STOCK_MOLECULES) {
      if (k === 'dna' && !G.stock.dna && !G.bp.known.includes('nucleotide')) continue;
      html += '<tr><td>' + Txt.molIcon(k) + ' ' + tr(STOCK_MOLECULES[k].name) + ' <small class="grey">' + tr(STOCK_MOLECULES[k].role) + '</small></td><td class="num">' + fmtNum(G.stock[k]) + '</td><td></td></tr>';
    }
    html += '</tbody></table>';
    if (!G.objects.some((o) => o.t === 'source' && o.owner === 'player')) html += line(tr('Capture atom sources on the map: stand on a rock with an atom ball.'), 'lead');
    html += line(tr('Life is built from atoms: carbon makes the skeleton of every molecule, nitrogen is in proteins and DNA, phosphorus in DNA.'), 'fact');
    return { html };
  };

  // ── planet O₂ ──
  UI.views.air = () => {
    let html = '<h2>' + tr('Planet oxygen: {n} %', { n: fmtDec(G.o2) }) + '</h2>';
    html += line(tr('Today the air is 78 % nitrogen, 21 % oxygen and 1 % other gases. In the Ordovician there was only about {n} % oxygen.', { n: fmtDec(chapterData().o2Start) }));
    html += line(tr('Photosynthesis adds oxygen, breathing uses it. Big creatures need more oxygen.'), 'fact');
    return { html };
  };

  // ── the menu ──
  UI.views.menu = () => {
    let html = '<h2>' + tr('Menu') + '</h2><div class="menuBtns">' +
      '<button class="btn primary" data-act="close" data-default>' + tr('Continue') + '</button>' +
      '<button class="btn" data-act="toStart">' + tr('Save and go to the start screen') + '</button></div>';
    html += line(tr('The game saves itself after every day.'), 'grey');
    return { html, actions: { toStart: () => { UI.close(); Play.toStart(); } } };
  };

  return { drawPics };
})();
