'use strict';

// Kingdoms of Life — shared bits of text and HTML for the screens (docs/game-ui.md rule 6: one thing, one name, one
// helper): a formula with subscripts, an atom ball, the icons of conditions, the names from the data tables through
// tr(), a number of move points, a count of days. Used by ui/hud.js, ui/cards.js, ui/start.js and game.js.

const Txt = {
  // 'C6H12O6' → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub>
  formula(f) { return esc(f).replace(/(\d+)/g, '<sub>$1</sub>'); },
  // an atom as a small ball with its letter (the school colours, data/atoms.js)
  atom(a) {
    const A = ATOMS[a];
    return '<span class="atomBall" style="background:' + A.color + ';color:' + A.text + '">' + a + '</span>';
  },
  // a list of atoms { C: 6, N: 1 } → "6 C, 1 N" with balls
  atoms(obj) {
    const parts = Object.keys(obj).filter((k) => obj[k]).map((k) => '<span class="nowrap">' + fmtNum(obj[k]) + '&nbsp;' + (ATOMS[k] ? Txt.atom(k) : esc(tr(STOCK_MOLECULES[k] ? STOCK_MOLECULES[k].name : k))) + '</span>');
    return parts.length ? parts.join(' ') : tr('free');
  },
  // the icons of a list of conditions ('—' when there are none)
  cond(list) { return list && list.length ? list.map((c) => CONDITIONS[c].icon).join(' ') : '—'; },
  condWords(list) { return list && list.length ? list.map((c) => CONDITIONS[c].icon + ' ' + tr(CONDITIONS[c].name)).join(', ') : tr('no special conditions'); },
  unit(id) { return tr(UNITS[id].name); },
  biome(id) { return tr(BIOMES[id].name); },
  mol(id) { return tr(MOLECULES[id].name); },
  building(id) { return tr(BUILDINGS[id].name); },
  // move points: one decimal when not whole
  mp(n) { return fmtDec(Math.round(n * 10) / 10); },
  days(n) { return tr('{n} day|{n} days', { n }); },
  // the icon of a molecule of life in the HUD and the cards
  molIcon(k) { return { sugar: '🍬', protein: '💪', dna: '🧬' }[k] || ''; }
};
