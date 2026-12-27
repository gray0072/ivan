'use strict';

// Kingdoms of Life — the creature card and what the signs of the conditions mean (session 15b, owner's notes 11 and 15).
// UI.views.creature({ u, v, n, back, s, owner, at, ask }) — opened by Info beside Split in a row of army slots
// (ui/troops.js): the creature's picture, its level and how it fights, its numbers (ColonyUI.statsLine, with the
// conditions it tolerates in words), its variant, its traits, its life in the dark (ui/light.js) and its fact; "← Back"
// (and the close button, data.back) returns to the window it was opened from. With the stack `s` and its owner (a
// Leader or a colony) the card ends with Dismiss (owner's note 15): a confirm in place (Cancel is the Space / Enter
// default), then the stack goes back to the wild (sim/army.js dismiss) and the window it came from opens again; where
// the stack must stay (a Leader's last creature, a settlement's SETTLE_MIN), the reason in grey instead. CreatureUI.tolHelp(u, v) — the fold under a creature's numbers
// (the Nest card, the creature card): "Tolerates: ◌ Stagnant water" with "What do the signs mean?", which opens the
// signs of this chapter's map (every condition a biome of the map has now or after a pulse), each with what it is and
// whether this creature lives there. A <details> fold: it needs no action, so it works in every window. No sim state
// is changed here. Used by ui/colony.js (statsLine) and ui/troops.js.

const CreatureUI = (() => {
  // the conditions of this chapter's map: those of its biomes now and at every step of the catastrophe (the realms 💧 🐾
  // are left out: a creature's realm is said on its own; 🌑 only in a chapter that has the dark)
  function mapConds() {
    const on = new Set(), add = (list) => (list || []).forEach((c) => on.add(c));
    for (const b of mapBiomes()) {
      add(BIOMES[b].cond);
      for (let k = 1; k <= catPulses().length; k++) add(condStage(b, k));
    }
    return Object.keys(CONDITIONS).filter((c) => on.has(c) && !CONDITIONS[c].realm && shownConds([c]).length);
  }
  // the fold: what the creature tolerates in words, and the signs of this map on a tap
  function tolHelp(u, v) {
    const tol = shownConds(tolOf(u, v)).filter((c) => !CONDITIONS[c].realm), signs = mapConds();
    const sum = tol.length ? tr('Tolerates: {list}', { list: Txt.condWords(tol) }) : tr('Tolerates no special conditions');
    if (!signs.length) return '<p class="tolLine">' + sum + '</p>';
    let html = '<details class="tolHelp"><summary><span>' + sum + '</span><span class="more">' + tr('What do the signs mean?') + '</span></summary><ul>';
    for (const c of signs) {
      const ok = tol.includes(c), C = CONDITIONS[c];
      html += '<li class="' + (ok ? 'ok' : 'no') + '">' + C.icon + ' <b>' + esc(tr(C.name)) + '</b>: ' + esc(tr(C.what)) + '. <span class="' + (ok ? 'ok' : 'warn') + '">' +
        (ok ? tr('It can live there.') : tr('It cannot live there.')) + '</span></li>';
    }
    return html + '</ul><p class="grey">' + tr('A creature lives only where it tolerates every sign of the place. A place with no sign suits everyone.') + '</p></details>';
  }

  // ── the creature card ──
  UI.views.creature = (data) => {
    const u = data.u, v = data.v || null, U = UNITS[u];
    const A = v && U.variants ? ADAPTATIONS[U.variants[v]] : null;
    const title = Txt.stack({ u, v }) + (data.n ? ' × ' + fmtNum(data.n) : '');
    const sub = tr('Level {n}', { n: U.tier }) + ' · ' + Txt.role(u) + (U.kingdom === 'wild' ? ' · ' + tr('wild') : '');
    let html = (data.back ? '<div class="decide"><button class="btn small back" data-act="close">← ' + tr('Back') + '</button></div>' : '') +
      '<div class="cardHead">' + Cards.pic((c, s) => Art.unit(u, c, s / 2, s / 2, s * 0.9), 64) + '<div><h2>' + title + '</h2><p class="sub">' + sub + '</p></div></div>';
    html += ColonyUI.statsLine(u, v);
    // (the environment variant's condition is one of the list above: no line of its own, owner's notes 2)
    if (A && v !== 'env') html += '<p><b>⚔ ' + esc(tr(A.name)) + ':</b> ' + esc(tr(A.text)) + '</p>';
    html += '<p><span class="phDot" style="background:' + BattleRender.PH_COLOR[U.body] + '"></span>' + Txt.body(U.body) + (typeof U.link === 'number' ? ' · ' + Txt.link(U.link) : '') + '</p>';
    for (const t of Txt.traits(u)) html += '<p>' + t + '</p>';
    if (typeof LightUI !== 'undefined') html += LightUI.darkLine(u, v);
    // session 16c: warm blood — what it eats a night, and its hunger (ui/climate.js)
    if (typeof ClimateUI !== 'undefined') html += ClimateUI.creatureLines(u, data.s);
    html += '<p class="fact">' + tr(U.fact) + '</p>';
    // Dismiss, last: a stack of a Leader or a colony that is still where it was
    const own = data.owner && data.s, arr = own ? (data.owner.garrison || data.owner.army) : null, i = arr ? arr.indexOf(data.s) : -1;
    if (i >= 0) {
      const r = canDismiss(data.owner, i);
      if (!r.ok) html += '<p class="grey">' + tr('Dismiss') + ': ' + Txt.why(r) + '</p>';
      else if (data.ask) {
        html += '<div class="decide best warn"><span class="lead warn">' + tr('Dismiss {unit} × {n}? They go back to the wild, and nothing is paid back.', { unit: Txt.stack(data.s), n: data.s.n }) + '</span>' +
          '<button class="btn" data-act="disNo" data-default>' + tr('Cancel') + '</button><button class="btn danger" data-act="disYes">' + tr('Dismiss') + '</button></div>';
      } else html += '<div class="decide"><button class="btn" data-act="dismiss">' + tr('Dismiss') + '</button><span class="grey">' + tr('They go back to the wild.') + '</span></div>';
    }
    const reopen = (ask) => UI.open('creature', Object.assign({}, data, { ask }));
    const actions = {
      dismiss: () => reopen(true),
      disNo: () => reopen(false),
      disYes: () => {
        const k = arr ? arr.indexOf(data.s) : -1;
        const r = k >= 0 ? dismiss(data.owner, k) : { ok: false, why: 'Nothing to dismiss.' };
        if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return reopen(false); }
        Troops.reset(data.at);
        if (typeof Save !== 'undefined') Save.save();
        if (typeof HUD !== 'undefined') HUD.update();
        if (data.back) UI.open(data.back.name, data.back.data); else UI.close();
        UI.toast(tr('{unit} × {n} went back to the wild.', { unit: Txt.stack(r.stack), n: r.stack.n }), 'good');
      }
    };
    return { html, cls: 'creatureWin', actions, onOpen: Cards.drawPics };
  };

  return { tolHelp, mapConds };
})();
