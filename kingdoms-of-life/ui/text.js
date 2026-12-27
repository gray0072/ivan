'use strict';

// Kingdoms of Life — shared bits of text and HTML for the screens (docs/game-ui.md rule 6: one thing, one name, one
// helper): a formula with subscripts, an atom ball, the icons of conditions, the names from the data tables through
// tr(), a number of move points, a count of days, a refusal or a way out from sim/ (Txt.why: its params are ids),
// the reaction of a process in the science mode (Basic: words; Advanced: the equation and its atom count).
// Used by ui/hud.js, ui/cards.js, ui/colony.js, ui/start.js and game.js.

const Txt = {
  // session 11i (the 11h playtest: "Пневмоде|смус" in a narrow town tile at 740 × 360): soft hyphens between the
  // syllables of a long word (9 letters or more) of a short label, so a word that does not fit breaks as a school book
  // does it ("Пневмо-десмус") and never in the middle of a syllable; the simple rule of syllables V-CV, VC-CV, VC-CCV,
  // and in Russian й ь ъ stay with the letter before; at least 3 letters on each side. Tags in the HTML are left alone.
  // Session 12h ("Тараканооб-разное", "Kackerlac-ksfader" in the narrow Nest tiles): in Latin letters only the last
  // consonant goes to the next line (the Swedish school rule: "Kackerlacks-fader"), or the last onset that is said as
  // one (ch ph th sh, a consonant + j, a stop + l / r, s + k c t p v and str spr skr stj …: "Havs-skorpion",
  // "Ichthyo-stega", "Eoar-thro-pleura"); in Cyrillic two vowels before two consonants or more break between the
  // vowels and the syllable after stays whole (a compound such as "Таракано-образное").
  syll(html) {
    const V = /[aeiouyåäöаеёиоуыэюя]/i, KEEP = /[йьъ]/i, CYR = /[а-яё]/i, word = /[A-Za-zÅÄÖåäöА-Яа-яЁё]{9,}/g;
    const onset = (s) => /^(ch|ph|th|sh|sk|sc|st|sp|sv|sch)$/.test(s) || /^[bcdfgklmnprstv]j$/.test(s) ||
      /^(b|c|d|f|g|k|p|t|ch|ph|th)[lr]$/.test(s) || /^s[kctp][rlj]$/.test(s);
    const latinAt = (w, i, j) => {
      const cl = w.slice(i, j).toLowerCase();
      for (let n = Math.min(3, cl.length); n >= 2; n--) if (onset(cl.slice(-n))) return j - n;
      return j - 1;
    };
    const one = (w) => {
      const cut = [], cyr = CYR.test(w);
      for (let i = 1; i < w.length - 1; i++) {
        if (!V.test(w[i - 1])) continue;
        if (V.test(w[i])) {
          if (!cyr) continue;
          let j = i + 1; while (j < w.length && !V.test(w[j])) j++;
          if (j < w.length && j - i - 1 >= 2 && i >= 3 && w.length - i >= 3) { cut.push(i); i = j - 1; }
          continue;
        }
        let j = i; while (j < w.length && !V.test(w[j])) j++;
        if (j >= w.length) break;
        const n = j - i;
        let at = n === 1 ? i : cyr ? i + 1 : latinAt(w, i, j);
        while (at < j && KEEP.test(w[at])) at++;
        if (at >= 3 && w.length - at >= 3) cut.push(at);
        i = j - 1;
      }
      let out = '', from = 0;
      for (const c of cut) { out += w.slice(from, c) + '\u00AD'; from = c; }
      return out + w.slice(from);
    };
    return String(html).split(/(<[^>]*>|&[a-z#0-9]+;)/i).map((p, k) => (k % 2 ? p : p.replace(word, one))).join('');
  },
  // 'C6H12O6' → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub>
  formula(f) { return esc(f).replace(/(\d+)/g, '<sub>$1</sub>'); },
  // a formula filling up on the assembly screen: each element bright once all its atoms are in place
  formulaFill(f, have) {
    const need = formulaAtoms(f);
    return Object.keys(need).map((a) => '<span class="' + ((have[a] || 0) >= need[a] ? 'full' : 'part') + '">' + a + (need[a] > 1 ? '<sub>' + need[a] + '</sub>' : '') + '</span>').join('');
  },
  // a bonus of an artifact molecule: "+2 Defence"
  bonus(id) { return esc(tr(MOLECULES[id].bonusText)); },
  // an atom as a small ball with its letter (the school colours, data/atoms.js)
  atom(a) {
    const A = ATOMS[a];
    return '<span class="atomBall" style="background:' + A.color + ';color:' + A.text + '">' + a + '</span>';
  },
  // a list of atoms and molecules { C: 6, N: 1, sugar: 5 } → "6 C 1 N 5 🍬" with balls and icons; a price per creature
  // may have one decimal (a developed form: 1.3 🍬)
  atoms(obj) {
    const parts = Object.keys(obj).filter((k) => obj[k]).map((k) => '<span class="nowrap">' + fmtDec(obj[k]) + '&nbsp;' + (ATOMS[k] ? Txt.atom(k) : STOCK_MOLECULES[k] ? Txt.molIcon(k) : esc(tr(k))) + '</span>');
    return parts.length ? parts.join(' ') : tr('free');
  },
  // the icons of a list of conditions ('—' when there are none)
  // a realm (💧 🐾) only in a chapter with both realms (sim/habitat.js shownConds)
  cond(list) { list = shownConds(list); return list.length ? list.map((c) => CONDITIONS[c].icon).join(' ') : '—'; },
  condWords(list) { list = shownConds(list); return list.length ? list.map((c) => CONDITIONS[c].icon + ' ' + tr(CONDITIONS[c].name)).join(', ') : tr('no special conditions'); },
  // session 14b: why a creature lives in 🌑 Dark (`darkWhy`, data/units.js; spec/chapter5.md › 6.1), in a few words;
  // '' for one that does not, or in a chapter without the dark (shownConds). A plant's seeds wait, an animal eats them
  darkWhy(u) {
    const U = UNITS[u];
    if (!U || !U.darkWhy || !U.tol.includes('dark') || !shownConds(['dark']).length) return '';
    const plant = U.kingdom === 'flora' || U.kin === 'flora';
    switch (U.darkWhy) {
      case 'deadEater': return tr('eats dead things');
      case 'seed': return plant ? tr('its seeds wait in the soil') : tr('eats seeds and nests on the ground');
      case 'spore': return tr('its spores wait for the light');
      case 'egg': return tr('its eggs wait in dry mud');
      case 'cyst': return tr('sleeps as a cyst until the light comes back');
      case 'burrow': return tr('hides in a burrow underground');
      case 'nest': return tr('its nest is underground');
      case 'waits': return tr('eats little and waits');
      default: return '';
    }
  },
  // the 🌑 chip of a creature card (the Nest, a dwelling, the battle panel, the atlas): "🌑 eats dead things"
  darkChip(u) { const w = Txt.darkWhy(u); return w ? '<span class="darkChip">' + CONDITIONS.dark.icon + ' ' + esc(w) + '</span>' : ''; },
  unit(id) { return tr(UNITS[id].name); },
  // the signs of the conditions a creature tolerates (no realm: it has its own mark), ⚔ after them for a combat variant:
  // [ '☀', '❄' ]. One rule for a name's mark, a slot and a Nest (owner's notes 2)
  signs(u, v) {
    const t = shownConds(tolOf(u, v)).filter((c) => CONDITIONS[c] && !CONDITIONS[c].realm).map((c) => CONDITIONS[c].icon);
    if (v && v !== 'env' && UNITS[u].variants) t.push('⚔');
    return t;
  },
  // the mark of a variant after a name: all its signs, never only the one its variant added (owner's notes 2: "Lichen ❄
  // survived: it tolerates ☀" — the name said cold, the reason said dry)
  vmark(u, v) { return v && UNITS[u].variants ? Txt.signs(u, v).join('') : ''; },
  // what a variant is for, under its name in the Evolution (its name is the creature's own)
  variantFor(v) { return v === 'env' ? tr('for new places') : tr('for battle'); },
  // a stack's creature with its variant's mark: "Lichen ☀❄", "Lichen ☀⚔" (stacks of two variants are two populations)
  stack(s) { const m = Txt.vmark(s.u, s.v); return Txt.unit(s.u) + (m ? '&nbsp;' + m : ''); },
  // session 12h: a stack with its count, "9 Hylonomus" — in Russian "Гилономус × 9", as the game's other counts, since
  // a name stays in the nominative (no plural of a Latin name)
  count(s) { return '<span class="nowrap">' + tr('{n} {unit}', { n: fmtStack(s.n), unit: Txt.stack(s) }) + '</span>'; },
  biome(id) { return tr(BIOMES[id].name); },
  // session 11b: the realm of a creature or an army in a chapter with both realms ('' in chapter 1): "💧 water",
  // "🐾 land", "💧🐾 water and land"; an army of both realms that cannot leave the meeting tiles: "mixed army"
  realmIcon(k) { return k === 'water' ? '💧' : k === 'land' ? '🐾' : k === 'both' ? '💧🐾' : k === 'mixed' ? '💧+🐾' : ''; },
  realm(k) { return k ? Txt.realmIcon(k) + ' ' + (k === 'water' ? tr('water') : k === 'land' ? tr('land') : k === 'both' ? tr('water and land') : tr('mixed army')) : ''; },
  mol(id) { return tr(MOLECULES[id].name); },
  // a Nest is named by the creature it raises now (session 9a: "Trilobite Nest", not "Level 1 Nest"; its level is the
  // badge on the town tile and the line under the card's name)
  building(id) {
    const B = BUILDINGS[id];
    if (B.tier && typeof G !== 'undefined' && G && G.kingdom && typeof nestUnit === 'function') { const n = nestUnit(B.tier); if (n) return tr('{unit} Nest', { unit: Txt.unit(n.u) }); }
    return tr(B.name);
  },
  // session 9a: a creature's food-chain link and its body's pH in a child's words (not "neutral body · food chain
  // link 3": "neutral" clashed with the wild guards)
  link(n) {
    return n === 'D' ? tr('decomposer') : { 1: tr('makes its own food'), 2: tr('eats algae and mud'), 3: tr('hunts the algae eaters'), 4: tr('top hunter: eats hunters') }[n] || '';
  },
  body(b) { return tr({ acidic: 'acidic body', neutral: 'neither acid nor alkaline', limestone: 'limestone body', alkaline: 'alkaline body' }[b] || 'neither acid nor alkaline'); },
  // move points: one decimal when not whole
  mp(n) { return fmtDec(Math.round(n * 10) / 10); },
  days(n) { return tr('{n} day|{n} days', { n }); },
  // the icon of a molecule of life in the HUD and the cards
  molIcon(k) { return { sugar: '🍬', protein: '💪', dna: '🧬' }[k] || ''; },
  // a molecule of life with its icon and name: "🍬 Sugar"
  molName(k) { return Txt.molIcon(k) + '&nbsp;' + esc(tr(STOCK_MOLECULES[k].name)); },
  // how a creature fights, with its drawn badge (art/units.js; the window or panel draws it with Cards.drawPics):
  // "(bow) shooter, 6 shots" or "(sword) melee" (session 15b). u: the unit id; shots: those left (a battle stack), else the unit's own
  role(u, shots) {
    const all = UNITS[u].shots || 0, n = shots === undefined ? all : shots;
    // the badge stays on the line of the first word
    const out = (draw, text) => { const k = text.indexOf(' '), a = k < 0 ? text : text.slice(0, k), b = k < 0 ? '' : text.slice(k);
      return '<span class="role"><span class="nowrap">' + Cards.pic(draw, 16).replace('class="pic"', 'class="pic ico"') + a + '</span>' + b + '</span>'; };
    if (!all) return out((c, s) => Art.meleeMark(c, s / 2, s / 2, s * 0.46), tr('melee'));
    // session 12b: Flora's shooters shoot spores (the tree fern) or seeds (Medullosa): UNITS[u].shotWord
    const sw = UNITS[u].shotWord;
    return out((c, s) => Art.shooterMark(c, s / 2, s / 2, s * 0.46, { off: !n }),
      !n ? tr('shooter, no shots left: fights up close') : sw === 'spores' ? tr('shoots spores, {n} shot|shoots spores, {n} shots', { n }) :
        sw === 'seeds' ? tr('shoots seeds, {n} shot|shoots seeds, {n} shots', { n }) :
        // session 14d: chapter 5's dinoflagellate (mareld) shoots flashes of light
        sw === 'flashes' ? tr('shoots flashes of light, {n} shot|shoots flashes of light, {n} shots', { n }) :
        // session 16d: chapter 6's bats dive at their prey from the air
        sw === 'dives' ? tr('dives from the air, {n} dive|dives from the air, {n} dives', { n }) : tr('shooter, {n} shot|shooter, {n} shots', { n }));
  },

  // session 11d: the new traits of a chapter 2 creature, one line each (data/units.js TRAIT_TEXT); '' for others, so
  // chapter 1's cards stay as they were
  traits(u, noRule) {
    const U = UNITS[u];
    if (!U || !(U.chapter >= 2)) return [];   // session 12b: chapter 3's creatures too
    // session 16d: a Mammal's first line is its kingdom's battle rule, Together
    const k = KINGDOMS[U.kingdom], head = !noRule && k && k.battleRule === 'together' ? [Txt.togetherRule()] : [];
    return head.concat(U.traits.filter((t) => TRAIT_TEXT[t]).map((t) => tr(TRAIT_TEXT[t].text, TRAIT_TEXT[t].params())));
  },
  // session 16d: the Mammals' battle rule in one line (the creature card, the battle panel's "i")
  togetherRule() {
    return tr('Together: +{a} Attack and +{a} Defence for each own stack next to it, at most +{m}.', { a: TOGETHER_STEP, m: TOGETHER_MAX });
  },
  // session 12b: a kingdom's trait in one line: "<b>Chitin:</b> −20 % damage from shots" (the start screen's cards,
  // chapter 3's start card)
  kingdomTrait(k) {
    const t = KINGDOMS[k].trait, params = { shot: Math.round((1 - (t.shotDamage || 1)) * 100), move: t.leaderMove || 0, n: t.leaderMove || 0,
      regrow: Math.round((t.regrow || 0) * 100), tiers: (t.regrowTiers || []).join('–'), sugar: t.nestSugar || 0 };
    return '<b>' + esc(tr(t.name)) + ':</b> ' + tr(t.text, params);
  },
  // session 15b (owner's note 3, "what does + Instinct give?"): what n points of Instinct add to the kingdom's
  // instincts (data/kingdoms.js `healPerIns`, `dmgPerIns`, `nPerIns`): "Moult +6 Health, Acid Burst +6 damage"; ''
  // when none of its instincts grows with it
  insGain(k, n) {
    const K = KINGDOMS[k];
    return (K ? K.instincts : []).map((id) => {
      const I = INSTINCTS[id], name = tr(I.name);
      if (I.healPerIns) return tr('{name} +{n} Health', { name, n: I.healPerIns * n });
      if (I.dmgPerIns) return tr('{name} +{n} damage', { name, n: I.dmgPerIns * n });
      if (I.nPerIns) return tr('{name} +{n} creatures', { name, n: I.nPerIns * n });
      return '';
    }).filter(Boolean).join(', ');
  },
  // the line under the Leader's stats: what one point of Instinct gives this kingdom
  insLine(k) {
    // (session 16b: a kingdom whose instincts come later, the Mammals until 16d, says so)
    if (KINGDOMS[k] && !KINGDOMS[k].instincts.length && KINGDOMS[k].soon) return tr(KINGDOMS[k].soon);
    const g = Txt.insGain(k, 1);
    return g ? tr('Instinct makes your instincts stronger: each point gives {list}.', { list: g }) : tr('Instinct makes some instincts stronger (healing, acid, seeds); those of your kingdom work the same at any Instinct.');
  },
  // session 11d: the Master of the Era's line on its card and the fight card. Chapter 1 as before; chapter 2 names its
  // biome and that it dies with it (no boss outlives its biome), and its reward when the chapter has one
  boss(n) {
    if (G.chapter === 1 || !G.chapter) return tr('The Master of the Era. Beat it for the ATP blueprint and a star.');
    const mol = Object.keys(MOLECULES).find((id) => MOLECULES[id].where === 'boss' && (MOLECULES[id].chapter || 1) === G.chapter);
    // session 13d: a Master whose biome stays to the end (chapter 4's Great Postosuchus in the Red Desert) can be fought
    // until the last day
    const head = mol ? tr('The Master of the Era. Beat it for the {mol} blueprint and a star.', { mol: Txt.mol(mol) }) : tr('The Master of the Era. Beat it for a star.');
    // session 14e: chapter 5's Great Tyrannosaurus starves in the dark week, three days after the asteroid
    const sd = typeof starveDayOf === 'function' ? starveDayOf(n) : null;
    if (sd) return head + ' ' + tr('In the dark after the asteroid it starves, on day {d}: beat it before the dark.', { d: sd });
    // (session 16e: chapter 6's Great Smilodon lives through the ice age in the Prairie, on the far side: a land army walks
    // there once the sea falls — the map's `landAreas` say when the land joins)
    const LA = (MAPS[chapterData().map] || {}).landAreas, joinK = LA ? LA.findIndex((a) => a === 1) : -1;
    if (deathPulse(biomeAt(n.x, n.y)) < 0 && condAfter(biomeAt(n.x, n.y)) && joinK > 0 && pulsesDone() < joinK)
      return head + ' ' + tr('Its home, the {biome}, stays to the end. A land army can walk there after the sea falls on day {d}.', { biome: Txt.biome(biomeAt(n.x, n.y)), d: pulseDay(joinK - 1) });
    if (deathPulse(biomeAt(n.x, n.y)) < 0 && condAfter(biomeAt(n.x, n.y))) return head + ' ' + tr('Its home, the {biome}, stays to the end: you can fight it until the last day.', { biome: Txt.biome(biomeAt(n.x, n.y)) });
    return head + ' ' +
      tr('It lives only in the {biome}: in the {cat} it dies with it, on day {d}. Beat it before then.', { biome: Txt.biome(biomeAt(n.x, n.y)), cat: tr(Txt.deathPulse(biomeAt(n.x, n.y)).name), d: Txt.deathPulse(biomeAt(n.x, n.y)).day });
  },
  // session 11e: the pulse of the catastrophe that kills a biome → { name, day } (the end when none does)
  deathPulse(biome) {
    const i = deathPulse(biome), P = catPulses();
    return i < 0 ? { name: chapterData().cat.name, day: G.catDay } : { name: P[i].name, day: pulseDay(i) };
  },

  // a refusal or a way out from sim/ — { why, params } with ids in params — as HTML in the current language
  why(r) {
    if (!r || !r.why) return '';
    const p = {};
    for (const k in r.params || {}) {
      const v = r.params[k];
      if (k === 'b') p[k] = Txt.building(v);
      else if (k === 'mol') p[k] = Txt.mol(v);
      else if (k === 'src') p[k] = tr(SOURCE_KINDS[v].name);
      else if (k === 'biome') p[k] = Txt.biome(v);
      else if (k === 'unit') p[k] = Txt.unit(v);
      else if (k === 'units') p[k] = v.map((u) => Txt.unit(u)).join(', ');   // session 11b: a list of unit ids
      else if (k === 'dir' || k === 'era') p[k] = tr(v);
      else if (k === 'cond') p[k] = Txt.cond(v);
      else if (k === 'atom' || k === 'got') p[k] = ATOMS[v] ? Txt.atom(v) : esc(tr(v));
      else if (k === 'block' || k === 'name') p[k] = esc(tr(v));
      else if (k === 'cost' || k === 'missing') p[k] = Txt.atoms(v);
      else if (typeof v === 'number') p[k] = k === 'n' ? v : fmtDec(v);
      else p[k] = esc(v);
    }
    return tr(r.why, p);
  },

  // a formula or an equation written with subscript digits → the atoms of each side, or null when it is words
  sideAtoms(side) {
    const out = {};
    for (const term of side.split('+')) {
      const m = term.trim().match(/^(\d*)([A-Z][A-Za-z0-9]*)$/);
      if (!m) return null;
      const k = m[1] ? +m[1] : 1;
      for (const a of m[2].matchAll(/([A-Z][a-z]?)(\d*)/g)) out[a[1]] = (out[a[1]] || 0) + k * (a[2] ? +a[2] : 1);
    }
    return out;
  },
  equationAtoms(eq) {
    const plain = eq.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
    const sides = plain.split('→');
    if (sides.length !== 2) return null;
    const l = Txt.sideAtoms(sides[0]), r = Txt.sideAtoms(sides[1]);
    return l && r ? { l, r } : null;
  },
  // the reaction of a process: Basic — the picture in words; Advanced — the equation, the atom count on each side and
  // the game's recipe ("6 C → 1 C₆H₁₂O₆")
  reaction(proc) {
    const P = PROCESSES[proc];
    if (Settings.get('science') !== 'advanced') return esc(tr(P.words));
    const m = MOLECULES[P.recipeOf];
    const recipe = Object.keys(P.from).map((a) => P.from[a] + '&nbsp;' + a).join(' + ') + ' → 1&nbsp;' + Txt.formula(m.formula);
    const n = Txt.equationAtoms(P.equation);
    let html = '<span class="eq">' + esc(P.equation) + '</span>';
    if (n) {
      const same = Object.keys(n.l).every((a) => n.l[a] === n.r[a]);
      const list = Object.keys(n.l).map((a) => n.l[a] + '&nbsp;' + a).join(', ');
      html += ' <span class="cnt">— ' + (same ? tr('{list} on each side', { list }) : tr('left {l}, right {r}', { l: list, r: Object.keys(n.r).map((a) => n.r[a] + '&nbsp;' + a).join(', ') })) + '</span>';
    } else html = '<span class="eq">' + esc(tr(P.equation)) + '</span>';
    return html + ' <span class="cnt">· ' + tr('recipe: {r}', { r: recipe }) + '</span>';
  }
};
