'use strict';

// Kingdoms of Life — the Blueprint Book and the artifact molecules of a Leader (spec/molecules.md, docs/game-ui.md).
// The view `book` ({ back }) opens from the Blueprints tool button (key B), the menu, the Leader card and the pop-up
// of a blueprint found. Top down (rule 1): the blueprints to assemble — the ones the stock pays for first, with their
// Assemble button; then the ones short of atoms, with the figure and the way to the atoms (rule 4); then the
// assembled ones (a building open, an artifact carried or waiting in the store with its Put on); at the bottom grey
// one-liners for the blueprints not found yet with a hint where (the biome only for an unseen place: the tile is
// never told before it is seen). BlueprintUI.leaderTop(l) / leaderMolecules(l) are the Leader card's parts: a
// molecule waiting in the store that this Leader can put on (a decision, at the top), and its MOLECULE_SLOTS slots
// with Take off. Used by ui/cards.js and game.js; the assembly screen is ui/assembly.js.

const BlueprintUI = (() => {
  const pic = (id, size) => Cards.pic((c, s) => Art.molecule(id, c, s / 2, s / 2, s - 4), size);
  // what a molecule is for: "Opens the Algae Garden" / "+2 Defence"
  const purpose = (id) => (MOLECULES[id].kind === 'building' ? tr('Opens the {b}', { b: Txt.building(MOLECULES[id].opens) }) : Txt.bonus(id));
  const title = (id) => '<b>' + Txt.mol(id) + ' <span class="formula">' + Txt.formula(MOLECULES[id].show || MOLECULES[id].formula) + '</span></b>';
  function goBtn(go, back) {
    return go ? '<button class="btn small go" data-act="go" data-go="' + esc(JSON.stringify(go)) + '">' + ColonyUI.goLabel(go) + '</button>' : '';
  }

  // where the assembled artifact molecule is: on whom, in the store
  function artifactWhere(id) {
    const who = G.leaders.filter((l) => l.mol.includes(id)).map((l) => esc(tr(l.name)));
    const parts = [];
    if (who.length) parts.push(tr('carried by {list}', { list: who.join(', ') }));
    if (G.bp.store[id]) parts.push(tr('{n} in the store', { n: G.bp.store[id] }));
    return parts.join(' · ');
  }

  UI.views.book = (data) => {
    const back = { name: 'book', data };
    const ready = [], short = [], done = [], later = [];
    // (session 11c: the chapter's own blueprints and those known — bookMolecules)
    const list = bookMolecules();
    for (const id of list) {
      if (!G.bp.known.includes(id)) { later.push(id); continue; }
      const r = canAssemble(id);
      if (G.bp.assembled.includes(id)) done.push({ id, r });
      else if (r.ok) ready.push({ id, r });
      else short.push({ id, r });
    }
    const found = G.bp.known.length, all = list.length;
    let html = '<div class="cardHead"><div><h2>' + tr('Blueprint Book') + '</h2><p class="sub">' + tr('{n} of {m} blueprints found', { n: found, m: all }) + '</p></div></div>';
    // an assembled one: its state and, for an artifact, the act it allows now (put it on, one more for a Leader)
    const l = selLeader();
    const doneRow = ({ id, r }) => {
      const m = MOLECULES[id];
      let state, btn = '';
      if (m.kind === 'building') state = tr('the {b} is open', { b: Txt.building(m.opens) });
      else {
        state = artifactWhere(id) || '';
        if (G.bp.store[id] && canEquip(l, id).ok) btn = '<button class="btn primary" data-act="equip" data-mol="' + id + '">' + tr('Put on {name}', { name: esc(tr(l.name)) }) + '</button>';
        else if (r.ok) btn = '<button class="btn" data-act="open" data-mol="' + id + '">' + tr('Assemble one more') + '</button>';
      }
      return { btn, html: '<div class="row" data-row="bp-' + id + '">' + pic(id, 44) + '<div class="rowMain">' + title(id) + '<small>' + purpose(id) + (state ? ' · <span class="ok">' + state + '</span>' : '') + '</small></div>' +
        (btn || '<button class="btn small" data-act="open" data-mol="' + id + '">' + tr('Look') + '</button>') + '</div>' };
    };
    const doneRows = done.map(doneRow), act = doneRows.filter((x) => x.btn), rest = doneRows.filter((x) => !x.btn);
    // what can be done now first, what is short of atoms below it (docs/game-ui.md rule 2)
    if (ready.length || act.length) {
      html += '<h3>' + tr('Now') + '</h3>';
      for (const { id } of ready) {
        html += '<div class="row" data-row="bp-' + id + '">' + pic(id, 44) + '<div class="rowMain">' + title(id) + '<small>' + purpose(id) + ' · ' + tr('costs {atoms}', { atoms: Txt.atoms(MOLECULES[id].cost) }) + '</small></div>' +
          '<button class="btn primary" data-act="open" data-mol="' + id + '">' + tr('Assemble') + '</button></div>';
      }
      html += act.map((x) => x.html).join('');
    }
    if (short.length) {
      html += '<h3>' + tr('Short of atoms') + '</h3>';
      for (const { id, r } of short) {
        html += '<div class="row" data-row="bp-' + id + '">' + pic(id, 44) + '<div class="rowMain">' + title(id) + '<small>' + purpose(id) + '</small>' +
          '<small class="warn">' + Txt.why(r) + (r.way ? ' ' + Txt.why(r.way) : '') + '</small></div>' +
          '<button class="btn small" data-act="open" data-mol="' + id + '">' + tr('Look') + '</button>' + goBtn(r.go, back) + '</div>';
      }
    }
    if (rest.length) html += '<h3>' + tr('Assembled') + '</h3>' + rest.map((x) => x.html).join('');
    if (later.length) {
      html += '<h3>' + tr('Not found yet') + '</h3>';
      for (const id of later) {
        const w = bpWhere(id);
        html += '<div class="row grey line"><span class="rowMain">' + Txt.mol(id) + ' — ' + purpose(id) + ' · ' + Txt.why(w) + '</span>' + goBtn(w.go, back) + '</div>';
      }
    }
    const actions = {
      open: (b) => UI.open('blueprint', { mol: b.dataset.mol, back }),
      equip: (b) => { const r = equip(selLeader(), b.dataset.mol); UI.toast(r.ok ? tr('{name} put on {mol}: {bonus}', { name: esc(tr(selLeader().name)), mol: Txt.mol(b.dataset.mol), bonus: Txt.bonus(b.dataset.mol) }) : Txt.why(r), r.ok ? 'good' : 'warn'); Save.save(); Render.dirty(); UI.refresh(); },
      go: (b) => ColonyUI.go(JSON.parse(b.dataset.go), back)
    };
    return { html, cls: 'wide bookWin', actions, onOpen: Cards.drawPics };
  };

  // ── the Leader card ──

  // the decision at the top: a molecule in the store this Leader can put on
  function leaderTop(l) {
    let html = '';
    for (const id in G.bp.store) {
      if (!G.bp.store[id] || !canEquip(l, id).ok) continue;
      html += '<div class="decide best"><span class="lead">' + tr('{mol} waits in the store: {bonus}.', { mol: Txt.mol(id), bonus: Txt.bonus(id) }) + '</span>' +
        '<button class="btn primary" data-act="equip" data-mol="' + id + '">' + tr('Put on') + '</button></div>';
    }
    return html;
  }

  // the molecule slots: what the Leader carries, with Take off
  function leaderMolecules(l) {
    let html = '<h3>' + tr('Molecules') + ' <span class="hint">' + tr('{n} of {m} slots', { n: l.mol.length, m: MOLECULE_SLOTS }) + '</span></h3>';
    if (l.mol.length) {
      html += '<div class="molSlots">' + l.mol.map((id) => '<div class="molSlot">' + pic(id, 40) + '<div class="rowMain"><b>' + Txt.mol(id) + '</b><small class="ok">' + Txt.bonus(id) + '</small></div>' +
        '<button class="btn small" data-act="unequip" data-mol="' + id + '">' + tr('Take off') + '</button></div>').join('') + '</div>';
    } else {
      html += '<p class="grey">' + tr('Artifact molecules give a Leader bonuses. Assemble them from blueprints.') + '</p>';
    }
    // a slot full and something waiting: say why it is not on
    const waiting = Object.keys(G.bp.store).filter((id) => G.bp.store[id] && !l.mol.includes(id));
    if (waiting.length && l.mol.length >= MOLECULE_SLOTS) html += '<p class="warn">' + tr('All {n} molecule slots are taken: take one off first.', { n: MOLECULE_SLOTS }) + ' (' + waiting.map((id) => Txt.mol(id)).join(', ') + ')</p>';
    html += '<div class="decide"><button class="btn" data-act="book">📜 ' + tr('Blueprint Book') + '</button></div>';
    return html;
  }

  function leaderActions(l, data) {
    const done = () => { Save.save(); HUD.update(); Render.dirty(); UI.refresh(); };
    return {
      equip: (b) => { const r = equip(l, b.dataset.mol); if (!r.ok) UI.toast(Txt.why(r), 'warn'); done(); },
      unequip: (b) => { const r = unequip(l, b.dataset.mol); if (!r.ok) UI.toast(Txt.why(r), 'warn'); done(); },
      book: () => UI.open('book', { back: { name: 'leader', data } })
    };
  }

  return { leaderTop, leaderMolecules, leaderActions, pic };
})();
