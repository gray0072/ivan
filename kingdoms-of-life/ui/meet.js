'use strict';

// Kingdoms of Life — the meeting of two Leaders (session 15a, the owner's note 1; HMM3's meeting of heroes). Two Leaders
// side by side (sim/realms.js leaderBeside): a walk that ends next to the other Leader opens it (game.js), so do the
// second tap on a Leader beside, and Meet on the Leader card. Both armies as the town's rows of slots (ui/troops.js:
// a tap picks a stack, a tap on a slot of either Leader moves, merges or swaps it; Split and Info; the level, the signs
// and the strength bar of session 15b against the strongest stack of both rows), the moves through sim/realms.js
// moveBetween (both keep a creature; in a chapter with two realms a stack goes only where it can breathe). Below, the
// artifact molecules each carries: Give hands one to the other (sim/blueprints.js giveMolecule: it moves, never
// copies); Assemble one for the other opens the blueprint's assembly for that Leader at the usual cost (ui/assembly.js
// `for`), and comes back here. A meeting costs no move points. Used by game.js and ui/cards.js.

const MeetUI = (() => {
  const pic = (id, size) => Cards.pic((c, s) => Art.molecule(id, c, s / 2, s / 2, s - 4), size);
  const name = (l) => esc(tr(l.name));

  // one Leader's molecules: each with Give and, when the other lacks it, Assemble one for the other
  function mols(l, m) {
    if (!l.mol.length) return '<p class="grey">' + tr('{name} carries no molecules.', { name: name(l) }) + '</p>';
    return '<div class="molSlots">' + l.mol.map((id) => {
      const give = canGiveMolecule(l, m, id), has = m.mol.includes(id);
      return '<div class="molSlot meetMol">' + pic(id, 36) + '<div class="rowMain"><b>' + Txt.mol(id) + '</b><small class="ok">' + Txt.bonus(id) + '</small>' +
        (has ? '<small class="grey">' + tr('{name} carries one too.', { name: name(m) }) + '</small>' : !give.ok ? '<small class="warn">' + Txt.why(give) + '</small>' : '') + '</div>' +
        '<span class="mBtns">' + (give.ok ? '<button class="btn small" data-act="give" data-from="' + l.id + '" data-mol="' + id + '">' + tr('Give to {name}', { name: name(m) }) + '</button>' : '') +
        (has ? '' : '<button class="btn small" data-act="copy" data-for="' + m.id + '" data-mol="' + id + '">' + tr('Assemble one for {name}', { name: name(m) }) + '</button>') + '</span></div>';
    }).join('') + '</div>';
  }

  UI.views.meet = (data) => {
    const l = data.l, m = data.m;
    // the other Leader went away (or a new game): the selected Leader's card instead
    if (!l || !m || !G.leaders.includes(l) || !G.leaders.includes(m) || Math.max(Math.abs(l.x - m.x), Math.abs(l.y - m.y)) > 1) return UI.views.leader({ l: selLeader() });
    const at = 'meet:' + l.id + '+' + m.id, armyOf = (side) => (side === 'other' ? m.army : l.army);
    const realm = (a) => (twoRealms() && armyRealmKey(a) && a.length ? ' <span class="realmTag">' + Txt.realm(armyRealmKey(a)) + '</span>' : '');
    let html = '<div class="cardHead">' + Cards.pic((c, s) => Art.leader(G.kingdom, c, s / 2, s / 2 + 2, s * 0.95), 56) +
      '<div><h2>' + tr('{a} meets {b}', { a: name(l), b: name(m) }) + '</h2><p class="sub">' + tr('Stacks and molecules change hands. A meeting costs no move points.') + '</p></div></div>';
    const max = Troops.maxStrength(l.army, m.army);
    html += '<div class="armySlots meetArmies"><h3>' + name(l) + realm(l.army) + '</h3>' + Troops.row(at, 'army', l.army, { names: true, max }) +
      '<h3>' + name(m) + realm(m.army) + '</h3>' + Troops.row(at, 'other', m.army, { names: true, max }) +
      (Troops.dialog(at) ? Troops.dialogHtml(at, armyOf, { army: name(l), other: name(m) }) : '<div class="tActs">' + Troops.hint(at, armyOf) + '</div>') + '</div>';
    html += '<h3>' + tr('Molecules') + '</h3><div class="meetMols"><div><h4>' + name(l) + '</h4>' + mols(l, m) + '</div><div><h4>' + name(m) + '</h4>' + mols(m, l) + '</div></div>';
    html += '<div class="decide"><button class="btn" data-act="close" data-default>' + tr('Close') + '</button>' +
      '<button class="btn" data-act="pick">' + tr('Select {name}', { name: name(m) }) + '</button></div>';
    const data2 = { l, m }, back = { name: 'meet', data: data2 };
    const move = (from, to, n) => (from.side !== to.side ? moveBetween(l, m, from, to, n) : rearrange(armyOf(from.side), from.i, to.j, n));
    const after = () => { Save.save(); HUD.update(); UI.refresh(); Render.invalidatePath(); };
    const troops = Troops.actions(at, armyOf, move, after, (side) => side === 'army' || armyCount(m.army) > 0, { back, ownerOf: (side) => (side === 'other' ? m : l) });
    const byId = (id) => G.leaders.find((x) => x.id === id);
    return {
      html, cls: 'wide meetWin',
      actions: Object.assign(troops, {
        give: (b) => {
          const from = byId(b.dataset.from), to = from === l ? m : l, r = giveMolecule(from, to, b.dataset.mol);
          if (!r.ok) UI.toast(Txt.why(r), 'warn');
          else UI.toast(tr('{name} carries {mol} now: {bonus}', { name: name(to), mol: Txt.mol(b.dataset.mol), bonus: Txt.bonus(b.dataset.mol) }), 'good');
          after();
        },
        // the second copy: the blueprint's assembly for that Leader, at the usual cost (it comes back here)
        copy: (b) => UI.open('blueprint', { mol: b.dataset.mol, for: b.dataset.for, back }),
        // the other Leader becomes the selected one (the map's tools act for it)
        pick: () => { G.sel = G.leaders.indexOf(m); UI.close(); HUD.update(); Render.invalidatePath(); }
      }),
      onOpen: (win) => { Cards.drawPics(win); Troops.draw(win); Troops.wire(win); }
    };
  };

  return {};
})();
