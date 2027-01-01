#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks the data tables (spec/tech.md › Checks, spec/molecules.md › Checks):
//   - every molecule model (or all its blocks) has exactly the atoms of its formula, each block's model its own
//     formula, every bond joins two atoms of the model; the assembly cost is the formula's C, N, P (session 11c: a
//     molecule with a ready block — the gift of its blueprint — may cost less, never more, and costs something when its
//     formula has C, N or P); an atom with a charge (ozone) has its valence + the charge in bonds; a chapter 2
//     blueprint has at most ASM_MAX_SLOTS_CH2 places;
//   - the assembly layouts (sim/blueprints.js bpLayout): every atom's bonds (in its model, the links between blocks,
//     the free bonds of a chain link) add up to its valence — the numbers the Advanced mode shows; the places add up
//     to the formula; at most ASM_MAX_SLOTS atom and block places; the atoms placed one by one in a molecule have
//     different valences (so the Advanced mode has one answer for each place); a whole block has a name and a colour;
//   - every process recipe has the atom proportions of its molecule's formula (recipeOf); every equation written in
//     formulas is balanced;
//   - every creature has its fields; its era overlaps its chapter's era, or it is flagged (`later`, `kinEra`);
//     a developed form names its base and the base names it back; variants name adaptations of the right kind;
//   - evolution: EVO_COST has a first and a second price for levels 1–5 (second = round(first × 1.5)); a developed
//     form costs about its base × DEV_COST_MULT, keeps the base's tolerances, and its environment variant adds a new
//     one (an adaptation of its chapter);
//   - in every kingdom of chapter 1, tiers 1–2 give both cold and depth, and one form can get depth + stagnant
//     (so after the glaciation all five biomes where life remains are reachable, spec/world.md);
//   - every kingdom's instincts exist; buildings open with molecules that exist; sources name real atoms;
//   - session 11a, chapters by number: each kingdom's line of each chapter (KINGDOMS[k].lines) has five [base, developed]
//     pairs of its own creatures (the developed form names its base); a creature's era overlaps every chapter whose line
//     or map holds it (chapter 2: 443–359 Ma); the O₂ of levels 4–5 is the chapter's (`o2Need`); every creature has a
//     realm (`water` or `land` in `tol`); a developed form that changes realm may drop its base's conditions;
//     chapter 2's reach table (spec/chapter2.md › 5.2): every kingdom settles the Tidal Coast with a level 1–3 creature
//     and reaches at least K + 1 of the biomes that stay;
//   - session 13a: the reach table of every chapter with realms counts every kingdom with a line in it (chapter 4: the
//     Reptiles too, before they are playable); a kingdom's trait tolerance (the Reptiles' Scales: ☀ drought) is in
//     the `tol` of every creature of the kingdom; a creature's shape is drawn in art/units.js or borrowed from a
//     drawn one (SHAPE_LIKE, until its own drawing comes); session 13d: every shape is drawn again (a borrowed one fails);
//   - session 14a: 🌑 Dark — every creature with dark in its tol names its reason (darkWhy), none without; in a chapter
//     with 🌑 (chapter 5) every link D creature of its lines and map has it, a level 3–5 animal of a line only as
//     deadEater, nest or waits, every kingdom has a 🌑 form at level 1 or 2; a developed form may drop 🌑 in a chapter
//     without it; chapter 5's reach table also asks three biomes of the home side (`homeSide`) per kingdom; chapter
//     5's shapes may borrow again (SHAPE_LIKE) until 14b / 14d; session 14d: all drawn, a borrowed shape fails again;
//   - session 16a: 🧊 Hard frost (spec/chapter6.md › 6.1) — every creature with severeCold in its tol names its reason
//     (iceWhy), none without; fur, feathers and blubber are warm (`warm: true`); the warmCoat variant only on a warm
//     creature without 🧊; an environment variant never gives ❄ to a creature with 🧊 (🧊 includes ❄: tolsOf counts
//     `includes`); in a chapter with 🧊 (chapter 6) every kingdom with a line has a 🧊 form at level 1 or 2; chapter 6's
//     shapes may borrow (SHAPE_LIKE) until 16h, every other chapter's borrowed shape still fails; session 16h: all
//     drawn, a borrowed shape of any chapter fails again;
//   - session 16b: every playable kingdom (one of a chapter's `kingdoms`, the six of chapter 6) has its instincts (its
//     own), or none and a `soon` line that says they come (the Mammals until 16d); at least two Leader names, all
//     different; a style, a trait name and text; a flag colour and an emblem no other playable kingdom has; a kingdom
//     whose trait is 🧊 (Warm blood) has only warm creatures (`warm: true`: they eat at night);
//   - notes 2 · evolution: in every kingdom's line a developed form has at least its base form's Attack, Defence and
//     Health; one that shows a loss (Speed, a condition the chapter shows, an ability with a line, its shots) has its
//     trade in EVO_TRADE (the evolution window's "The trade:"), and EVO_TRADE holds no line for a form without a loss;
//     a combat variant never gives what the form has already (Spines on a spiny form, Venom on a venomous one);
//   - every text of the data tables shown through tr(), and every refusal and way out written in sim/ (refuse('…'),
//     why: '…', the directions), has an entry in data/lang-ru.js (--list prints the missing ones as lines to paste).
// Usage: node kingdoms-of-life/tools/data-check.js [--list]   — exits 1 on any failure.

const load = require('./sim-load');
const ctx = load();
const D = ctx.run('({ DWELLING_KINDS, ATOMS, STOCK_MOLECULES, BIOMES, CONDITIONS, KINGDOMS, INSTINCTS, UNITS, ADAPTATIONS, SKILLS, PROCESSES, BUILDINGS, MOLECULES, OBJECT_TYPES, SOURCE_KINDS, STAT_NAMES, CHAPTERS, STRENGTH_WORDS, TEXT_RU, DIFFICULTIES, ATLAS, ATLAS_CARDS, ATLAS_SECTIONS, MENTORS, HINTS, TUTORIAL, TUTORIAL_CH2, TUTORIAL_CH3, TUTORIAL_CH4, TUTORIAL_CH5, TUTORIAL_CH6, ERAS })');
const errors = [];
const err = (s) => errors.push(s);

// ── formulas and models ──
function parseFormula(f) {
  const out = {};
  for (const m of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) if (m[1]) out[m[1]] = (out[m[1]] || 0) + (m[2] ? +m[2] : 1);
  return out;
}
function countModel(model) {
  const out = {};
  for (const a of model.atoms) out[a[0]] = (out[a[0]] || 0) + 1;
  model.bonds.forEach(([i, j, o], k) => {
    if (!model.atoms[i] || !model.atoms[j] || i === j) err('bond ' + k + ' joins ' + i + '–' + j + ': not two atoms of the model');
    // (session 13c: order 0 is an edge of a crystal between two ions, salt's cube: no bond)
    if (![1, 2, 3].includes(o) && !(o === 0 && D.ATOMS[model.atoms[i][0]].ion && D.ATOMS[model.atoms[j][0]].ion)) err('bond ' + k + ' has order ' + o);
  });
  return out;
}
const same = (a, b) => { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) if ((a[k] || 0) !== (b[k] || 0)) return false; return true; };
const show = (o) => Object.keys(o).map((k) => k + o[k]).join('');

for (const [id, m] of Object.entries(D.MOLECULES)) {
  const f = parseFormula(m.formula);
  for (const k in f) if (!D.ATOMS[k]) err(id + ': unknown atom ' + k);
  let got = {};
  if (m.model) got = countModel(m.model);
  else if (m.blocks) {
    for (const b of m.blocks) {
      const bf = parseFormula(b.formula), bc = countModel(b.model);
      if (!same(bf, bc)) err(id + ' block ' + b.id + ': model ' + show(bc) + ' ≠ formula ' + b.formula);
      for (const k in bc) got[k] = (got[k] || 0) + bc[k];
    }
  } else err(id + ': no model and no blocks');
  if (!same(got, f)) err(id + ': model has ' + show(got) + ', formula ' + m.formula);
  const cost = {};
  for (const k of ['C', 'N', 'P']) if (f[k]) cost[k] = f[k];
  if (id === 'h2s') { if (Object.keys(m.cost).length) err('h2s: should be free (the smoker gives the sulfur)'); }
  else if ((m.blocks || []).some((b) => b.ready)) {
    for (const k in m.cost) if (!(m.cost[k] <= (cost[k] || 0))) err(id + ': costs ' + m.cost[k] + ' ' + k + ', more than its formula has');
    if (Object.keys(cost).length && !Object.keys(m.cost).length) err(id + ': a molecule with C N P costs nothing');
  } else if (!same(cost, m.cost)) err(id + ': cost ' + JSON.stringify(m.cost) + ', the formula\'s C N P are ' + JSON.stringify(cost));
  if (m.kind === 'building' && !D.BUILDINGS[m.opens]) err(id + ': opens unknown building ' + m.opens);
  if (m.kind === 'artifact' && !m.bonus) err(id + ': artifact without a bonus');
}

// ── the assembly layouts: valences, places, the Advanced mode's one answer ──
const MAX_SLOTS = ctx.run('ASM_MAX_SLOTS');
ctx.run("newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 })");
let layouts = 0;
for (const [id, m] of Object.entries(D.MOLECULES)) {
  const parts = m.blocks || [{ id: 'model', open: true, at: [0, 0], model: m.model }];
  const deg = parts.map((b) => b.model.atoms.map(() => 0));
  parts.forEach((b, bi) => b.model.bonds.forEach(([i, j, o]) => { deg[bi][i] += o; deg[bi][j] += o; }));
  for (const [a, i, b, j, o] of m.links || []) {
    if (!parts[a] || !parts[a].model.atoms[i] || !parts[b] || !parts[b].model.atoms[j]) { err(id + ': link ' + [a, i, b, j] + ' names no atom'); continue; }
    deg[a][i] += o; deg[b][j] += o;
  }
  for (const [a, i] of m.ext || []) { if (!parts[a] || !parts[a].model.atoms[i]) err(id + ': free bond ' + [a, i] + ' names no atom'); else deg[a][i] += 1; }
  parts.forEach((b, bi) => b.model.atoms.forEach(([el, , , ch, val], i) => {
    // (session 16d: a fifth number is the bonds of an atom that makes more than its valence — taurine's S makes six —
    // allowed only in a whole block, which the child never places atom by atom)
    if (val && b.open) err(id + ' block ' + b.id + ': atom ' + i + ' ' + el + ' has its own bonds in an open block');
    // (session 13c: an ion of the salt crystal has no bonds: its lines are the cube's edges, order 0)
    if (D.ATOMS[el].ion) { if (deg[bi][i]) err(id + ': ion ' + i + ' ' + el + ' has bonds'); return; }
    if (deg[bi][i] - (ch || 0) !== (val || D.ATOMS[el].valence)) err(id + (m.blocks ? ' block ' + b.id : '') + ': atom ' + i + ' ' + el + ' has ' + deg[bi][i] + ' bonds, its valence is ' + D.ATOMS[el].valence);
  }));
  // more than one block needs links that join them all
  if (parts.length > 1) {
    const seen = new Set([0]), links = m.links || [];
    let grew = true;
    while (grew) { grew = false; for (const [a, , b] of links) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } }
    if (seen.size !== parts.length) err(id + ': its blocks are not all joined by links');
  }
  for (const b of parts) if (!b.open && (!b.name || !b.color)) err(id + ' block ' + b.id + ': a whole block needs a name and a colour');
  ctx.ID = id;
  const L = ctx.run('bpLayout(ID)'), n = ctx.run('asmSlotCount(ID)');
  const most = m.chapter >= 2 ? ctx.run('ASM_MAX_SLOTS_CH2') : MAX_SLOTS;
  if (n > most) err(id + ': ' + n + ' places on the assembly screen, at most ' + most + ' (use whole blocks)');
  const sum = {};
  for (const s of L.slots) for (const a in s.atoms) sum[a] = (sum[a] || 0) + s.atoms[a];
  if (!same(sum, parseFormula(m.formula))) err(id + ': the places hold ' + show(sum) + ', formula ' + m.formula);
  const val = {};
  for (const s of L.slots) {
    if (s.kind !== 'atom') continue;
    const v = D.ATOMS[s.piece].valence;
    if (s.bonds !== v) err(id + ': place of ' + s.piece + ' shows ' + s.bonds + ' bonds, valence ' + v);
    // (session 12c: a big place — S and Ca in chapter 3 — is told apart from a small one by its size)
    const vk = v + (s.big ? 'big' : '');
    if (val[vk] && val[vk] !== s.piece) err(id + ': ' + val[vk] + ' and ' + s.piece + ' both make ' + v + ' bonds: the Advanced mode cannot tell them apart');
    val[vk] = s.piece;
  }
  layouts++;
}

// ── process recipes: the proportions of the formula (C:N:P) ──
for (const [id, p] of Object.entries(D.PROCESSES)) {
  const m = D.MOLECULES[p.recipeOf];
  if (!m) { err('process ' + id + ': recipeOf ' + p.recipeOf + ' unknown'); continue; }
  const f = parseFormula(m.formula), want = {};
  for (const k of ['C', 'N', 'P']) if (f[k]) want[k] = f[k];
  // glycine is one amino acid: 2 C + 1 N is exactly its formula; the DNA link: 10 C 5 N 1 P; glucose: 6 C
  if (!same(want, p.from)) err('process ' + id + ': recipe ' + JSON.stringify(p.from) + ' ≠ ' + m.formula + ' (' + JSON.stringify(want) + ')');
  if (!D.BUILDINGS[p.building]) err('process ' + id + ': building ' + p.building + ' unknown');
}

// ── process equations written as formulas are balanced (the same atoms on each side); words are skipped ──
function sideAtoms(side) {
  const out = {};
  for (const term of side.split('+')) {
    const m = term.trim().match(/^(\d*)([A-Z][A-Za-z0-9]*)$/);
    if (!m) return null;
    const f = parseFormula(m[2]), k = m[1] ? +m[1] : 1;
    for (const a in f) out[a] = (out[a] || 0) + k * f[a];
  }
  return out;
}
let equations = 0;
for (const [id, p] of Object.entries(D.PROCESSES)) {
  const plain = p.equation.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)), sides = plain.split('→');
  const l = sides.length === 2 && sideAtoms(sides[0]), r = sides.length === 2 && sideAtoms(sides[1]);
  if (!l || !r) continue;
  equations++;
  if (!same(l, r)) err('process ' + id + ': equation not balanced: ' + show(l) + ' → ' + show(r));
}

// ── creatures ──
const FIELDS = ['kingdom', 'tier', 'form', 'name', 'era', 'link', 'body', 'tol', 'o2', 'att', 'def', 'dmg', 'hp', 'speed', 'growth', 'cost', 'shots', 'traits', 'shape', 'fact'];
const ch1 = D.CHAPTERS[1];
// session 11a: the chapters a creature belongs to — those whose kingdom line holds it, else its `chapter` (wild ones)
const lineChapters = {};
for (const [k, K] of Object.entries(D.KINGDOMS)) for (const c in K.lines || {}) for (const pair of K.lines[c]) for (const id of pair) (lineChapters[id] = lineChapters[id] || new Set()).add(+c);
const chaptersOf = (id) => lineChapters[id] ? [...lineChapters[id]] : [D.UNITS[id].chapter || 1];
const isRealm = (c) => D.CONDITIONS[c] && D.CONDITIONS[c].realm;
const realmKey = (u) => u.tol.filter(isRealm).sort().join(',');
// session 12d: every creature's shape has its own drawing in art/units.js (a method of SHAPES, CH2_SHAPES, CH3_PLANTS or
// CH3_ANIMALS). Session 13a: or it borrows a drawn shape through SHAPE_LIKE (chapter 4's new creatures until 13b / 13d)
const ART_SRC = require('fs').readFileSync(require('path').join(__dirname, '..', 'art', 'units.js'), 'utf8');
const ART_SHAPES = new Set([...ART_SRC.matchAll(/^ {4}(\w+)\(ctx, s\) \{/gm)].map((m) => m[1]));
const LIKE_SRC = (ART_SRC.match(/const SHAPE_LIKE = \{([^}]*)\}/) || [])[1] || '';
const SHAPE_LIKE = Object.fromEntries([...LIKE_SRC.matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
for (const [k, v] of Object.entries(SHAPE_LIKE)) if (!ART_SHAPES.has(v)) err('art/units.js SHAPE_LIKE: ' + k + ' borrows "' + v + '", which has no drawing');
const borrowed = new Set();
for (const [id, u] of Object.entries(D.UNITS)) {
  if (u.shape && !ART_SHAPES.has(u.shape) && !ART_SHAPES.has(SHAPE_LIKE[u.shape])) err(id + ': its shape "' + u.shape + '" has no drawing in art/units.js');
  if (u.shape && !ART_SHAPES.has(u.shape) && SHAPE_LIKE[u.shape]) borrowed.add(u.shape);
  // session 13d: chapter 4's shapes are all drawn, so a borrowed shape is a failure again (as after 12d). Session 14a:
  // chapter 5's creatures borrowed until 14b / 14d drew them; session 14d: every shape is drawn again (SHAPE_LIKE is
  // empty), so a borrowed shape of any chapter fails (a later chapter that borrows again lets its own chapter through here)
  // (session 16a: chapter 6's creatures borrow again until 16h draws them)
  // (session 16h: chapter 6's are drawn too, so a borrowed shape of any chapter fails again)
  if (u.shape && !ART_SHAPES.has(u.shape) && SHAPE_LIKE[u.shape]) err(id + ': its shape "' + u.shape + '" borrows "' + SHAPE_LIKE[u.shape] + '" (art/units.js SHAPE_LIKE): draw it');
  for (const f of FIELDS) if (u[f] === undefined) err(id + ': no ' + f);
  if (u.kingdom !== 'wild' && !D.KINGDOMS[u.kingdom]) err(id + ': unknown kingdom ' + u.kingdom);
  for (const c of u.tol || []) if (!D.CONDITIONS[c]) err(id + ': tolerates unknown ' + c);
  if (!['neutral', 'limestone', 'acidic'].includes(u.body)) err(id + ': body ' + u.body);
  for (const c of chaptersOf(id)) {
    const ch = D.CHAPTERS[c];
    if (!ch) continue;
    const overlap = u.era[0] > ch.era[1] && u.era[1] < ch.era[0], later = u.later && u.later > c;
    if (!overlap && !later && !u.kinEra) err(id + ': era ' + u.era.join('–') + ' Ma is outside its chapter ' + c + ' (' + ch.era.join('–') + ') and not flagged later/kinEra');
    if (later && overlap) err(id + ': flagged later but its era overlaps chapter ' + c);
    // (session 12a: a giant may ask more than its chapter's need — chapter 3's Arthropleura, Meganeura — never less;
    // plants make their own oxygen: Flora has no need, like the Microworld)
    if (u.tier >= 4 && u.kingdom !== 'micro' && u.kingdom !== 'flora' && u.kingdom !== 'wild' && !later) {
      const need = (ch.o2Need || ctx.run('O2_NEED'))[u.tier];
      if (ch.o2Need && +c >= 3 ? !(u.o2 >= need) : u.o2 !== need) err(id + ': a large creature of tier ' + u.tier + ' needs o2 ' + need + ' in chapter ' + c);
    }
  }
  if (!realmKey(u)) err(id + ': no realm (water or land) in its tol');
  // session 13a: a kingdom trait that tolerates a condition (the Reptiles' "Scales": ☀) is in every creature's `tol`
  const KT = D.KINGDOMS[u.kingdom] && D.KINGDOMS[u.kingdom].trait.tol;
  for (const c of KT || []) if (!u.tol.includes(c)) err(id + ': a creature of ' + u.kingdom + ' must tolerate ' + c + ' (the kingdom trait ' + D.KINGDOMS[u.kingdom].trait.name + ')');
  if ((u.form === 'base' || u.form === 'dev') && !lineChapters[id]) err(id + ': a ' + u.form + ' form in no kingdom line');
  if (u.form === 'dev') {
    if (!u.variants) err(id + ': developed form without variants');
    else {
      const e = D.ADAPTATIONS[u.variants.env], c = D.ADAPTATIONS[u.variants.combat];
      if (!e || e.kind !== 'env') err(id + ': env variant ' + u.variants.env + ' is not an environment adaptation');
      if (!c || c.kind !== 'combat') err(id + ': combat variant ' + u.variants.combat + ' is not a combat adaptation');
    }
    if (!['descendant', 'relative', 'group', 'partner'].includes(u.rel)) err(id + ': rel ' + u.rel);
  }
}
// ── session 14a: 🌑 Dark (spec/chapter5.md › 6.1, decision 10) — a creature that lives in the dark names its reason
// (`darkWhy`); in a chapter with 🌑 (chapter 5) every link D creature of its lines and map has it, a level 3–5 animal
// of a line only as an eater of dead things, a nest or a waiter (a big animal starves; a microbe's cyst or a plant's
// seed does not: the dinoflagellate, level 4, sleeps as a cyst — decision 10), and every kingdom has a 🌑 form at
// level 1 or 2 ──
const DARK_WHY = ['deadEater', 'seed', 'spore', 'egg', 'cyst', 'burrow', 'nest', 'waits'];
const darkChapter = (n) => !!D.CHAPTERS[n] && Object.values(D.CHAPTERS[n].cat.changes).some((c) => c && c.includes('dark'));
for (const [id, u] of Object.entries(D.UNITS)) {
  const dk = (u.tol || []).includes('dark');
  if (dk && !DARK_WHY.includes(u.darkWhy)) err(id + ': tolerates 🌑 without a reason (darkWhy: ' + DARK_WHY.join(', ') + ')');
  if (!dk && u.darkWhy) err(id + ': has a darkWhy but no dark in its tol');
}
for (const n of Object.keys(D.CHAPTERS).filter(darkChapter)) {
  const ch = D.CHAPTERS[n], map = ctx.run('MAPS')[ch.map], ids = new Set([ch.boss, ...ch.hunters.map((h) => h.u)]);
  for (const g of map.neutrals || []) { ids.add(g.u); if (g.alt) ids.add(g.alt.u); }
  for (const k of ch.kingdoms) {
    const line = D.KINGDOMS[k].lines[n] || [];
    line.forEach((pair, i) => pair.forEach((id) => {
      ids.add(id);
      const u = D.UNITS[id];
      if (u && i >= 2 && !['micro', 'flora'].includes(k) && u.tol.includes('dark') && !['deadEater', 'nest', 'waits'].includes(u.darkWhy)) err('chapter ' + n + ': ' + id + ' (level ' + (i + 1) + ') lives in the dark as "' + u.darkWhy + '"; levels 3–5 only as deadEater, nest or waits');
    }));
    if (!line.slice(0, 2).flat().some((id) => D.UNITS[id] && D.UNITS[id].tol.includes('dark'))) err('chapter ' + n + ': ' + k + ' has no 🌑 form at level 1 or 2');
  }
  for (const id of ids) if (D.UNITS[id] && D.UNITS[id].link === 'D' && !D.UNITS[id].tol.includes('dark')) err('chapter ' + n + ': ' + id + ' eats dead things (link D) but has no 🌑');
}

// ── session 16a: 🧊 Hard frost (spec/chapter6.md › 6.1, decision 9) — a creature that lives in the hard frost names its
// reason (`iceWhy`); fur, feathers and blubber keep the body warm, so such a creature is `warm` (it eats at night: 16d);
// the warmCoat variant is for a warm creature without 🧊; in a chapter with 🧊 every kingdom has a 🧊 form at level 1–2 ──
const ICE_WHY = ['fur', 'feathers', 'blubber', 'antifreeze', 'salty', 'dormant', 'nest', 'underSnow'];
const iceChapter = (n) => !!D.CHAPTERS[n] && Object.values(D.CHAPTERS[n].cat.changes).some((c) => c && c.includes('severeCold'));
if (!D.CONDITIONS.severeCold || !(D.CONDITIONS.severeCold.includes || []).includes('cold')) err('CONDITIONS.severeCold: 🧊 must include ❄ (includes: [\'cold\'])');
for (const [id, u] of Object.entries(D.UNITS)) {
  const ice = (u.tol || []).includes('severeCold');
  if (ice && !ICE_WHY.includes(u.iceWhy)) err(id + ': tolerates 🧊 without a reason (iceWhy: ' + ICE_WHY.join(', ') + ')');
  if (!ice && u.iceWhy) err(id + ': has an iceWhy but no severeCold in its tol');
  if (['fur', 'feathers', 'blubber'].includes(u.iceWhy) && !u.warm) err(id + ': keeps warm with ' + u.iceWhy + ' but is not warm (warm: true)');
  const env = u.variants && D.ADAPTATIONS[u.variants.env];
  if (u.variants && u.variants.env === 'warmCoat' && (!u.warm || ice)) err(id + ': the warmCoat variant is only for a warm creature without 🧊');
  if (ice && env && env.tol === 'cold') err(id + ': its environment variant gives ❄, which 🧊 includes already');
}
for (const n of Object.keys(D.CHAPTERS).filter(iceChapter)) {
  for (const [k, K] of Object.entries(D.KINGDOMS)) {
    const line = K.lines && K.lines[n];
    if (!line) continue;
    if (!line.slice(0, 2).flat().some((id) => D.UNITS[id] && D.UNITS[id].tol.includes('severeCold'))) err('chapter ' + n + ': ' + k + ' has no 🧊 form at level 1 or 2');
  }
}

// ── session 11a: the lines of every kingdom in every chapter ──
for (const [k, K] of Object.entries(D.KINGDOMS)) {
  for (const c in K.lines || {}) {
    const line = K.lines[c];
    if (line.length !== 5) err(k + ': the line of chapter ' + c + ' has ' + line.length + ' levels, not 5');
    line.forEach(([b, d], i) => {
      const B = D.UNITS[b], Dv = D.UNITS[d];
      if (!B || !Dv) { err(k + ' chapter ' + c + ' level ' + (i + 1) + ': unknown creature ' + (B ? d : b)); return; }
      // (session 12a: a developed form of an earlier chapter may be a later chapter's base — chapter 2's root fungus is
      // chapter 3's base of the white-rot fungus)
      const oldDev = B.form === 'dev' && (B.chapter || 1) < +c && Dv.base === b;
      if ((B.form !== 'base' && !oldDev) || Dv.form !== 'dev') err(k + ' chapter ' + c + ' level ' + (i + 1) + ': ' + b + ' → ' + d + ' is not base → developed');
      for (const u of [B, Dv]) if (u.kingdom !== k || u.tier !== i + 1) err(k + ' chapter ' + c + ': ' + u.name + ' is not a level ' + (i + 1) + ' creature of ' + k);
      // a developed form used again in a later chapter (Jaekelopterus, the Stentor) names its own chapter's base
      if (Dv.base !== b && (Dv.chapter || 1) === +c) err(d + ': its base is ' + Dv.base + ', the line of chapter ' + c + ' says ' + b);
    });
  }
  for (const c in D.CHAPTERS) if (D.CHAPTERS[c].kingdoms.includes(k) && (!K.lines || !K.lines[c])) err(k + ': no line for chapter ' + c);
}

// ── every kingdom of chapter 1: tiers 1–2 give cold and depth; a form can get depth + stagnant ──
// (session 16a: a condition that includes another counts it too — 🧊 includes ❄, as habitat.js tolOf does)
const withIncludes = (t) => { const out = t.slice(); for (const c of t) for (const x of (D.CONDITIONS[c] && D.CONDITIONS[c].includes) || []) if (!out.includes(x)) out.push(x); return out; };
function tolsOf(id) {
  const u = D.UNITS[id], out = [u.tol.slice()];
  if (u.variants) out.push([...u.tol, D.ADAPTATIONS[u.variants.env].tol]);
  return out.map(withIncludes);
}
for (const k of ch1.kingdoms) {
  const ids = D.KINGDOMS[k].lines[1].flat();
  const low = ids.filter((id) => D.UNITS[id].tier <= 2).flatMap(tolsOf);
  for (const c of ['cold', 'depth']) if (!low.some((t) => t.includes(c))) err(k + ': tiers 1–2 never tolerate ' + c);
  if (!ids.flatMap(tolsOf).some((t) => t.includes('depth') && t.includes('stagnant'))) err(k + ': no form can get depth + stagnant');
  for (let t = 1; t <= 5; t++) if (ids.filter((id) => D.UNITS[id].tier === t).length !== 2) err(k + ': tier ' + t + ' should have a base and a developed form');
  for (const i of D.KINGDOMS[k].instincts) if (!D.INSTINCTS[i] || D.INSTINCTS[i].kingdom !== k) err(k + ': instinct ' + i + ' missing');
  if (!D.KINGDOMS[k].leaderNames.length) err(k + ': no Leader names');
}

// ── session 16b: every playable kingdom (the six of chapter 6): instincts or `soon`, two Leaders' names, a style and a
// trait, its own colour and emblem; Warm blood's creatures are all warm ──
{
  const playable = [...new Set(Object.values(D.CHAPTERS).flatMap((c) => c.kingdoms))];
  const seen = { color: {}, emblem: {} };
  for (const k of playable) {
    const K = D.KINGDOMS[k];
    if (!K) { err('a chapter lists the unknown kingdom ' + k); continue; }
    for (const i of K.instincts) if (!D.INSTINCTS[i] || D.INSTINCTS[i].kingdom !== k) err(k + ': instinct ' + i + ' missing');
    if (!K.instincts.length && !K.soon) err(k + ': no instincts and no `soon` line that says when they come');
    if (K.leaderNames.length < 2 || new Set(K.leaderNames).size !== K.leaderNames.length) err(k + ': needs at least two different Leader names');
    if (!K.style || !K.trait || !K.trait.name || !K.trait.text) err(k + ': no style or trait text');
    for (const f of ['color', 'emblem']) {
      const v = String(K[f] || '').toLowerCase();
      if (!v) err(k + ': no ' + f);
      else if (seen[f][v]) err(k + ': the ' + f + ' ' + v + ' is ' + seen[f][v] + '\'s too');
      else seen[f][v] = k;
    }
    if ((K.trait.tol || []).includes('severeCold')) for (const [id, u] of Object.entries(D.UNITS)) if (u.kingdom === k && !u.warm) err(id + ': a creature of ' + k + ' (Warm blood) must be warm');
  }
}

// ── evolution (spec/evolution.md): the DNA prices, the developed form's price and tolerances ──
{
  const EVO = ctx.run('EVO_COST'), MULT = ctx.run('DEV_COST_MULT');
  for (let t = 1; t <= 5; t++) {
    const c = EVO[t];
    if (!c || c.length !== 2 || !(c[0] > 0)) { err('EVO_COST[' + t + '] should be [first, second]'); continue; }
    if (c[1] !== Math.round(c[0] * 1.5)) err('EVO_COST[' + t + ']: the second variant costs ' + c[1] + ', not round(' + c[0] + ' × 1.5)');
    if (t > 1 && !(c[0] > EVO[t - 1][0])) err('EVO_COST[' + t + ']: a higher level should cost more DNA');
  }
  // every [base, developed] pair of every chapter's line (session 11a: a base form may have another developed form in
  // another chapter); a developed form that moves to another realm (lungs, legs: spec/chapter2.md › 6.1) may drop the
  // base's conditions
  const pairs = [];
  for (const K of Object.values(D.KINGDOMS)) for (const c in K.lines || {}) for (const [b, d] of K.lines[c]) if (D.UNITS[b] && D.UNITS[d]) pairs.push([+c, b, d]);
  for (const [chN, id, dev] of pairs) {
    const u = D.UNITS[id], d = D.UNITS[dev];
    for (const m of Object.keys(u.cost)) {
      const want = u.cost[m] * MULT;
      if (Math.abs((d.cost[m] || 0) - want) > Math.max(0.06, want * 0.05)) err(dev + ': costs ' + d.cost[m] + ' ' + m + ', not about ' + id + ' × ' + MULT + ' = ' + want);
    }
    // (session 11j: a chapter's own price, `unitCosts`, keeps the same rule in that chapter: base and developed both priced)
    const cc = D.CHAPTERS[chN] && D.CHAPTERS[chN].unitCosts;
    if (cc && (cc[id] || cc[dev])) {
      if (!cc[id] || !cc[dev]) err('chapter ' + chN + ' unitCosts: ' + (cc[id] ? dev : id) + ' needs its price too (' + id + ' and ' + dev + ' are a pair)');
      else for (const m of Object.keys(cc[id])) {
        const want = cc[id][m] * MULT;
        if (Math.abs((cc[dev][m] || 0) - want) > Math.max(0.06, want * 0.05)) err('chapter ' + chN + ' unitCosts: ' + dev + ' costs ' + cc[dev][m] + ' ' + m + ', not about ' + id + ' × ' + MULT + ' = ' + want);
      }
    }
    // (session 14a: 🌑 counts only in a chapter that has it — chapter 1's sulphur bacterium may drop the bacterium's 🌑)
    if (realmKey(u) === realmKey(d)) for (const c of u.tol) if (!d.tol.includes(c) && !(c === 'dark' && !darkChapter(chN))) err(dev + ': loses the tolerance ' + c + ' of ' + id);
    const e = d.variants && D.ADAPTATIONS[d.variants.env];
    if (e && d.tol.includes(e.tol)) err(dev + ': its environment variant adds ' + e.tol + ', which it tolerates already');
    if (e && !(d.later && d.later > chN) && e.chapter > chN) err(dev + ': its environment variant ' + d.variants.env + ' belongs to a later chapter than ' + chN);
  }
}

// ── notes 2 · evolution (docs/evolution-audit.md): a developed form that shows a loss against its base form in a
// kingdom's line — a number of the evolution table lower (Attack, Defence, Health, Speed), a condition the chapter shows
// that it no longer tolerates, an ability with a line (TRAIT_TEXT, ABILITY_TEXT) it no longer has, its shots — names its
// trade (EVO_TRADE, the evolution window's line "The trade:"); its Attack, Defence and Health are never lower than the
// base form's; a combat variant adds what the form has not got already (a Venom variant on a venomous scorpion gave
// nothing) ──
{
  const TRADE = ctx.run('EVO_TRADE'), TT = ctx.run('Object.assign({}, TRAIT_TEXT, ABILITY_TEXT)'), tolOf = ctx.run('tolOf');
  const shown = (t, chN) => t.filter((c) => (!D.CONDITIONS[c] || !D.CONDITIONS[c].realm || chN >= 2) && (c !== 'dark' || darkChapter(chN)));
  const needs = new Set();
  for (const K of Object.values(D.KINGDOMS)) for (const c in K.lines || {}) for (const [id, dev] of K.lines[c]) {
    const u = D.UNITS[id], d = D.UNITS[dev], chN = +c;
    if (!u || !d) continue;
    const loss = ['att', 'def', 'hp', 'speed'].some((f) => d[f] < u[f]) || (u.shots && !d.shots) ||
      shown(tolOf(id), chN).some((x) => !shown(tolOf(dev), chN).includes(x)) ||
      u.traits.some((t) => !d.traits.includes(t) && t !== 'immobile' && TT[t] && !(TT[t].chapter && TT[t].chapter !== chN));
    // (the owner: "Attack and Defence do not grow" — a developed form is never weaker in Attack, Defence or Health)
    for (const f of ['att', 'def', 'hp']) if (d[f] < u[f]) err('chapter ' + chN + ': ' + dev + ' has less ' + f + ' (' + d[f] + ') than ' + id + ' (' + u[f] + ')');
    if (loss) { needs.add(dev); if (!TRADE[dev]) err('chapter ' + chN + ': ' + dev + ' loses something against ' + id + ' but has no EVO_TRADE line (its trade)'); }
    const cv = d.variants && D.ADAPTATIONS[d.variants.combat];
    if (cv && ((cv.reflect && d.traits.includes('spines')) || (cv.attDown && d.traits.includes('venom')) || (cv.hidden && d.traits.includes('camouflage'))))
      err(dev + ': its combat variant ' + d.variants.combat + ' gives what it has already');
  }
  for (const id of Object.keys(TRADE)) if (!needs.has(id)) err('EVO_TRADE.' + id + ': no line shows a loss for it (a trade line left over)');
  Object.values(TRADE).forEach((t) => { if (typeof t !== 'string' || !t) err('EVO_TRADE: an empty line'); });
}

// ── buildings, sources, chapters ──
for (const [id, b] of Object.entries(D.BUILDINGS)) if (b.opens.mol && !D.MOLECULES[b.opens.mol]) err('building ' + id + ': opens with unknown molecule ' + b.opens.mol);
for (const [id, s] of Object.entries(D.SOURCE_KINDS)) { if (!D.ATOMS[s.atom]) err('source ' + id + ': atom ' + s.atom); for (const k in s.extra) if (!D.ATOMS[k]) err('source ' + id + ': extra ' + k); }
for (const [n, ch] of Object.entries(D.CHAPTERS)) {
  for (const b in ch.cat.changes) if (!D.BIOMES[b]) err('chapter ' + n + ' changes unknown biome ' + b);
  for (const p of ch.cat.pulses || []) for (const b in p.changes) if (!D.BIOMES[b]) err('chapter ' + n + ' pulse "' + p.name + '" changes unknown biome ' + b);
  if (!D.UNITS[ch.boss] || !D.UNITS[ch.boss].boss) err('chapter ' + n + ' boss ' + ch.boss + ' is not a boss unit');
  for (const h of ch.hunters) if (!D.UNITS[h.u]) err('chapter ' + n + ' hunter ' + h.u + ' unknown');
}

// ── session 11a: chapter 2's reach table (spec/chapter2.md › 5.2) — the biomes that stay after the end, who of each
// kingdom's line can live there (a base form, a developed form, the developed form with its environment variant).
// Session 12a: every chapter with realms (chapter 3's table: spec/chapter3.md › 5.2). A biome counts when one form lives
// in its final conditions and in its conditions at some stage before the end (now, or after a pulse: chapter 3's swamp
// is settled with egg-layers once it is dry). Session 13a: every kingdom with a line in the chapter is checked, also one
// not playable there yet (chapter 4's Reptiles, session 13b); the biomes that stay are those of `cat.changes` that live ──
const reach = {};
for (const [cn, chX] of Object.entries(D.CHAPTERS)) {
  if (!chX.realms) continue;
  const Kmax = Math.max(...Object.values(chX.K));
  const stay = Object.keys(chX.cat.changes).filter((b) => chX.cat.changes[b] !== null);
  const can = (tols, cond) => cond.every((c) => tols.includes(c));
  // the conditions of a biome at each stage before the end: now, then after each pulse but the last
  const stages = (b) => {
    const out = [D.BIOMES[b].cond];
    let cur = D.BIOMES[b].cond;
    for (const p of (chX.cat.pulses || []).slice(0, -1)) { if (b in p.changes) cur = p.changes[b]; if (cur) out.push(cur); }
    return out;
  };
  const kings = Object.keys(D.KINGDOMS).filter((k) => D.KINGDOMS[k].lines && D.KINGDOMS[k].lines[cn]);
  const tab = reach[cn] = {};
  for (const k of kings) {
    const forms = D.KINGDOMS[k].lines[cn].flatMap(([b, d], i) => [{ id: b, tier: i + 1 }, { id: d, tier: i + 1 }]);
    const row = {};
    for (const b of stay) {
      const cond = chX.cat.changes[b], st = stages(b);
      const hit = forms.find((f) => tolsOf(f.id).some((t) => can(t, cond) && st.some((s) => can(t, s))));
      row[b] = hit ? hit.id : null;
    }
    tab[k] = row;
    const n = Object.values(row).filter(Boolean).length;
    if (n < Kmax + 1) err('chapter ' + cn + ': ' + k + ' reaches ' + n + ' of the biomes that stay, K + 1 = ' + (Kmax + 1) + ' needed');
    // (session 14a: a chapter whose land splits names the biomes of the capital's side, `homeSide`: three of them each)
    const home = (chX.homeSide || []).filter((b) => row[b]).length;
    if (chX.homeSide && home < 3) err('chapter ' + cn + ': ' + k + ' reaches ' + home + ' biomes of the home side (' + chX.homeSide.join(', ') + '), 3 needed');
    if (+cn === 2) {
      const coast = forms.filter((f) => f.tier <= 3).some((f) => tolsOf(f.id).some((t) => can(t, chX.cat.changes.coast)));
      if (!coast) err('chapter 2: ' + k + ' has no level 1–3 creature that can live on the Tidal Coast after the end');
    }
    if (chX.needLand && !stay.some((b) => row[b] && chX.cat.changes[b].includes('land'))) err('chapter ' + cn + ': ' + k + ' reaches no land biome');
  }
}

// ── the texts of the data tables shown through tr(): each needs a Russian entry ──
const texts = new Set();
const add = (s) => { if (typeof s === 'string' && s) texts.add(s); };
for (const t of [D.ATOMS, D.STOCK_MOLECULES]) for (const a of Object.values(t)) { add(a.name); add(a.fact); add(a.role); }
for (const b of Object.values(D.BIOMES)) { add(b.name); add(b.gives); }
for (const c of Object.values(D.CONDITIONS)) { add(c.name); add(c.what); }
for (const k of Object.values(D.KINGDOMS)) { add(k.name); add(k.style); add(k.trait.name); add(k.trait.text); add(k.soon); k.leaderNames.forEach(add); }
for (const t of [D.INSTINCTS, D.ADAPTATIONS, D.SKILLS, D.BUILDINGS, D.OBJECT_TYPES, D.SOURCE_KINDS]) for (const x of Object.values(t)) { add(x.name); add(x.text); add(x.what); add(x.fact); Object.values(x.whatBy || {}).forEach(add); }
for (const p of Object.values(D.PROCESSES)) { add(p.name); add(p.words); }
for (const m of Object.values(D.MOLECULES)) { add(m.name); add(m.does); add(m.bonusText); (m.blocks || []).forEach((b) => add(b.name)); }
for (const u of Object.values(D.UNITS)) { add(u.name); add(u.fact); }
Object.values(ctx.run('EVO_TRADE')).forEach(add);
Object.values(D.STAT_NAMES).forEach(add);
for (const c of Object.values(D.CHAPTERS)) { add(c.name); add(c.eraName); add(c.cat.name); add(c.cat.why); add(c.cat.fact); (c.cat.pulses || []).forEach((p) => { add(p.name); add(p.banner); }); (c.cat.chain || []).forEach((x) => add(x.text)); add(c.cat.chainNote); }
for (const d of Object.values(D.DWELLING_KINDS)) { add(d.name); add(d.fact); }
for (const w of D.STRENGTH_WORDS) { add(w.word); add(w.full); }
D.DIFFICULTIES.forEach((d) => add(d[0].toUpperCase() + d.slice(1)));
// session 5b: the atlas, the mentors and their hints, the tutorial, the eras of the Earth screen
for (const c of Object.values(D.ATLAS_CARDS)) { add(c.title); add(c.fact); add(c.more); add(c.game); add(c.home); }
D.ATLAS_SECTIONS.forEach((x) => add(x.name));
for (const m of Object.values(D.MENTORS)) { add(m.name); add(m.science); add(m.greeting); add(m.catLine); }
for (const h of Object.values(D.HINTS)) { add(h.text); add(h.btn); }
D.TUTORIAL.forEach((x) => add(x.text));
D.TUTORIAL_CH2.forEach((x) => add(x.text));   // session 11b
D.TUTORIAL_CH3.forEach((x) => add(x.text));   // session 12f
D.TUTORIAL_CH4.forEach((x) => add(x.text));   // session 13f
D.TUTORIAL_CH5.forEach((x) => add(x.text));   // session 14f
D.TUTORIAL_CH6.forEach((x) => add(x.text));   // session 16f
for (const m of Object.values(D.MENTORS)) for (const ch in m.lines || {}) { add(m.lines[ch].greeting); add(m.lines[ch].catLine); }   // session 11f, 12f
for (const e of D.ERAS) { add(e.name); add(e.era); add(e.cat); }
// the refusals and ways out of sim/ (`refuse('…'`, the battle's `bRefuse('…'`, `why: '…'`, `text: '…'` (the cheats' banners, the stars of sim/chapter.js), the directions of sim/processes.js dirWord): ui/text.js
// Txt.why passes them through tr(), which tools/i18n-check.js cannot see
const fs = require('fs'), path = require('path');
for (const f of fs.readdirSync(path.join(load.root, 'sim'))) {
  const src = fs.readFileSync(path.join(load.root, 'sim', f), 'utf8');
  for (const m of src.matchAll(/(?:[rR]efuse\(|why: |text: )'((?:\\'|[^'])+)'/g)) add(m[1].replace(/\\'/g, "'"));
  for (const m of src.matchAll(/'(to the (?:north|south|east|west)(?:-(?:east|west))?)'/g)) add(m[1]);
  for (const m of src.matchAll(/\? '((?:\\'|[^'])+\.)' : '((?:\\'|[^'])+\.)'/g)) { add(m[1]); add(m[2]); }
}
const missing = [...texts].filter((s) => !Object.prototype.hasOwnProperty.call(D.TEXT_RU, s));
if (missing.length) {
  err(missing.length + ' data texts have no Russian entry' + (process.argv.includes('--list') ? '' : ' (--list prints them)'));
  if (process.argv.includes('--list')) for (const s of missing) console.log('  ' + JSON.stringify(s) + ': "",');
}

const units = Object.keys(D.UNITS).length, mols = Object.keys(D.MOLECULES).length;
if (errors.length) { for (const e of errors) console.log('FAIL ' + e); console.log(errors.length + ' failure(s)'); process.exit(1); }
if (!process.argv.includes('--quiet')) {
  for (const cn in reach) {
    const tab = reach[cn], stay = Object.keys(tab[Object.keys(tab)[0]] || {});
    console.log('chapter ' + cn + ' reach (spec/chapter' + cn + '.md › 5.2): ' + stay.join(' · '));
    for (const k in tab) console.log('  ' + k.padEnd(11) + stay.map((b) => (tab[k][b] || '—')).join(' · ') + '  → ' + Object.values(tab[k]).filter(Boolean).length +
      (D.CHAPTERS[cn].homeSide ? ' (home side ' + D.CHAPTERS[cn].homeSide.filter((b) => tab[k][b]).length + ')' : '') +
      (D.CHAPTERS[cn].kingdoms.includes(k) ? '' : '  (not playable in the chapter yet)'));
  }
  if (borrowed.size) console.log('shapes borrowed until they are drawn (art/units.js SHAPE_LIKE): ' + [...borrowed].join(', '));
}
console.log('data-check: ok — ' + units + ' creatures, ' + mols + ' molecules (' + layouts + ' assembly layouts), ' + equations + ' balanced equations, ' + texts.size + ' texts translated');
