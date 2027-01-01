'use strict';

// Kingdoms of Life — the battle screens (spec/battle.md, docs/game-ui.md), phone first (873 × 393 in landscape):
//   - the confirm card `fight` ({ n }): the neutral, the estimate of a few quick battles ("Expected: victory, you lose
//     about 4 of 28"; "Victory, but costly" in orange when the loss is over COSTLY_LOSS of the army), then Fight / Quick battle / Back (Back is the keyboard default: rule 10; notes 2 · battle: an expected defeat makes Back the green one); without an army or
//     too far away, the refusal and its way out; `forced: true` — a hunter attacks (sim/hunters.js): no Back, and
//     closing the card starts the battle;
// Toasts wait while a battle is on screen (UI.hold: a new level reached in it, the week's window) and show after its result.
//   - the battle itself: the field on the canvas (render/battle.js) and the side panel #battle: the order bar, who acts,
//     the one line of what to do or the forecast of a tapped enemy ("Damage 12–18, killed: 2–3 · Strikes back 4–6"
//     with the reasons: acid dissolves limestone × 1.5, a predator and its prey × 1.25 — the learning moment), the
//     instinct buttons with their Sugar (a refusal names the figure and the way out), Wait, Defend, Auto, Retreat;
//     a tap on a green hex marks it and a second tap swims there (a flyer's lines say "fly", session 12d), a tap on an
//     enemy shows the forecast and a second tap (or Attack / Shoot) strikes; a melee attack draws an arrow on every hex
//     it can strike from (notes 2 · battle: where it stands when next to the target, else the one reached in the
//     fewest steps, sim/battle.js meleeFrom; a dotted path shows the way), a tap on another arrow switches the side (HMM3's attack
//     direction, made for touch); who shoots and who fights in melee is said by the badges on the field
//     (render/battle.js), the order bar, the line under who acts and the marks on the enemies (an aim with the shot's
//     penalty, or a sword); neutrals and the auto battle act by themselves after a short pause (sim/battleai.js);
//   - the result window `battleResult` ({ res }): Continue first, who died on both sides, experience, Marine Snow,
//     the revived, one fact line when pH, the food chain or an instinct mattered; and the skill choice `skill`.
// Keys: W wait, D defend, I the first instinct, Q auto battle, Esc cancels a choice; Space / Enter never act in battle.
// Used by game.js (tap, key, onFrame, resume) and ui/cards.js (the neutral and the guarded object open `fight`).

const BattleUI = (() => {
  let on = false, B = null;
  let preview = null;      // { kind: 'move', hex, action } | { kind: 'attack', target, from, sides, action, f } (sides: the
                           // hexes a melee strike can come from, from: the chosen one; none for a shot)
  let insMode = null;      // { id, stack } while an instinct waits for its target
  let insInfo = null;      // an instinct with no target whose effect is shown: the next tap on it uses it (session 9a)
  let msg = null;          // { html, tone } — a refusal or a note in the info box
  let askRetreat = false;
  let aiAt = 0, wasBusy = false, pendingResult = null;
  const $ = (id) => document.getElementById(id);

  const activeStack = () => (B && B.active ? stackById(B, B.active) : null);
  const myTurn = () => { const s = activeStack(); return !!(on && G.battle === B && s && s.side === 'p' && !B.auto && !B.over); };

  // ── in and out ──
  function begin(neutral, quick) {
    const r = startBattle(selLeader(), neutral);
    if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return r; }
    UI.hold(true);
    Save.save();
    if (quick) {
      const res = quickResolve();
      Save.save();
      HUD.update(); Render.reset();
      UI.open('battleResult', { res, quick: true });
      return r;
    }
    enter(G.battle);
    return r;
  }
  function enter(b) {
    B = b; on = true;
    preview = null; insMode = null; insInfo = null; msg = null; askRetreat = false; aiAt = 0; pendingResult = null;
    UI.closeAll(true);
    HUD.show(false);
    $('battle').hidden = false;
    BattleRender.show(B, viewState);
    refresh();
  }
  function resume() { if (G && G.battle) { UI.hold(true); enter(G.battle); } }
  function leave() {
    on = false; B = null;
    $('battle').hidden = true;
    BattleRender.hide();
    HUD.show(true);
    UI.hold(false);
  }

  // what the field shows now (render/battle.js)
  function viewState() {
    const out = { preview };
    if (!myTurn() || BattleRender.busy()) return out;
    const s = activeStack();
    if (insMode) {
      const I = INSTINCTS[insMode.id];
      if (insMode.stack) out.pick = BattleUI.freeHexes();
      else if (I.target === 'hex') out.pick = instinctTargets(B, insMode.id);
      else out.pickStacks = instinctTargets(B, insMode.id);
      return out;
    }
    out.reach = reachOf(B, s);
    out.marks = targetMarks(s, out.reach);
    if (preview && preview.kind === 'attack' && preview.sides) out.sides = preview.sides;
    return out;
  }

  // the enemies the active stack can strike now → { id: { kind: 'shoot', pen } | { kind: 'hit' } }; pen: the product
  // of the shot's penalties below × 1 (an enemy next to the shooter, chitin armour), 0 when none
  function targetMarks(s, reach) {
    const out = {};
    for (const e of B.stacks) {
      if (e.n <= 0 || e.side === s.side) continue;
      if (canShoot(B, s, e)) out[e.id] = { kind: 'shoot', pen: shotPenalty(s, e) };
      else if (attackHexes(B, s, e, reach).length) out[e.id] = { kind: 'hit' };
    }
    return out;
  }
  const PENALTY = ['near', 'chitin', 'silt'];
  function shotPenalty(s, e) {
    const m = hitMults(B, s, e, { shot: true }).filter((x) => PENALTY.includes(x.k)).reduce((p, x) => p * x.x, 1);
    return m < 1 ? m : 0;
  }

  // ── acting ──
  function doAct(a) {
    const r = act(a);
    if (!r.ok) { msg = { html: Txt.why(r), tone: 'warn' }; refresh(); return r; }
    preview = null; msg = null; askRetreat = false;
    if (a.t !== 'instinct') { insMode = null; insInfo = null; }
    Save.save();
    if (r.result) pendingResult = r.result;
    refresh();
    Render.dirty();
    return r;
  }

  // called every frame of the scene: the neutrals and the auto battle act after a pause, the result waits for the
  // animations
  function onFrame(now) {
    if (!on) return false;
    const busy = BattleRender.busy();
    if (busy) { wasBusy = true; return true; }
    if (wasBusy) { wasBusy = false; refresh(); }
    if (pendingResult) { const res = pendingResult; pendingResult = null; UI.open('battleResult', { res }); return false; }
    if (!G.battle || G.battle !== B || B.over) return false;
    const s = activeStack();
    if (s && (s.side === 'n' || B.auto)) {
      if (!aiAt) { aiAt = now + BATTLE_AI_PAUSE_MS; refresh(); }
      if (now >= aiAt) {
        aiAt = 0;
        const r = autoTurn();
        Save.save();
        if (r.result) pendingResult = r.result;
        refresh();
      }
      return true;
    }
    return false;
  }

  // ── taps on the field ──
  function tap(x, y) {
    if (!on) return;
    if (UI.isOpen()) return;
    if (!myTurn() || BattleRender.busy()) return;
    const i = BattleRender.hexAtPoint(x, y);
    askRetreat = false;
    if (i < 0) { preview = null; refresh(); return; }
    const h = hexOf(i), st = stackAt(B, h.c, h.r), s = activeStack();
    if (insMode) { instinctTap(i, st); return; }
    // an arrow of the attack being chosen: strike from that side
    if (preview && preview.kind === 'attack' && preview.sides && preview.sides.includes(i)) { pickSide(i); return; }
    if (st && st.side !== s.side) { attackTap(st, x, y); return; }
    if (st) {
      preview = null;
      msg = { html: stackLine(st), tone: '', info: true, stack: st.id };
      refresh();
      return;
    }
    const reach = reachOf(B, s);
    if (reach.dist[i] > 0) {
      if (preview && preview.kind === 'move' && preview.hex === i) { doAct({ t: 'move', to: i }); return; }
      preview = { kind: 'move', hex: i, action: { t: 'move', to: i } };
      msg = null;
    } else {
      preview = null;
      // session 12b: a rooted tree says why it does not go there (not "too far")
      msg = rooted(s) ? { html: rootedLine(s), tone: 'warn' } : isObstacle(B, h.c, h.r) ? { html: flies(s) ? tr('A flyer passes over this, but cannot land on it.') : walks(s) ? tr('Nobody can walk through this.') : tr('Nobody can swim through this.'), tone: 'warn' } :
        { html: flies(s) ? tr('Too far: {unit} flies {n} hexes a turn.', { unit: Txt.unit(s.u), n: speedOf(B, s) }) : walks(s) ? tr('Too far: {unit} walks {n} hexes a turn.', { unit: Txt.unit(s.u), n: speedOf(B, s) }) : tr('Too far: {unit} swims {n} hexes a turn.', { unit: Txt.unit(s.u), n: speedOf(B, s) }), tone: 'warn' };
    }
    refresh();
  }

  function attackTap(t, x, y) {
    const s = activeStack();
    if (preview && preview.kind === 'attack' && preview.target === t.id) { doAct(preview.action); return; }
    let action, f, from = -1, sides = null;
    if (canShoot(B, s, t)) {
      action = { t: 'shoot', target: t.id };
      f = strikeForecast(B, s, t, { shot: true });
    } else {
      const reach = reachOf(B, s), hexes = attackHexes(B, s, t, reach);
      if (!hexes.length) {
        preview = null;
        msg = { info: true, html: stackLine(t) + '<br><span class="warn">' + (speedOf(B, s) > 0 ? (flies(s) ? tr('Too far to attack: {unit} flies {n} hexes a turn.', { unit: Txt.unit(s.u), n: speedOf(B, s) }) : walks(s) ? tr('Too far to attack: {unit} walks {n} hexes a turn.', { unit: Txt.unit(s.u), n: speedOf(B, s) }) : tr('Too far to attack: {unit} swims {n} hexes a turn.', { unit: Txt.unit(s.u), n: speedOf(B, s) })) :
          rootedLine(s)) + '</span>', tone: '' };
        refresh();
        return;
      }
      // notes 2 · battle: the shortest way (sim/battle.js meleeFrom) — a stack next to the target strikes from where it
      // stands, else from the hex it reaches in the fewest steps; the tap's point only breaks a last tie (it used to pick
      // the side, so a tap on the far half of the target sent the stack around it). The other sides are arrows to tap.
      const best = meleeFrom(B, s, t, reach, (i) => { const h = hexOf(i), p = BattleRender.centre(h.c, h.r); return (p.x - x) ** 2 + (p.y - y) ** 2; });
      action = { t: 'attack', target: t.id, from: best };
      f = strikeForecast(B, s, t);
      from = best; sides = hexes;
    }
    preview = { kind: 'attack', target: t.id, from, sides, action, f };
    msg = null;
    refresh();
  }

  // strike from another side: one of the arrows of the attack being chosen
  function pickSide(i) {
    if (!preview || preview.kind !== 'attack' || !preview.sides || !preview.sides.includes(i)) return false;
    preview.from = i;
    preview.action = { t: 'attack', target: preview.target, from: i };
    msg = null;
    refresh();
    return true;
  }

  // the free hexes of the field (Jet Dash)
  function freeHexes() {
    const out = [];
    for (let i = 0; i < BATTLE_W * BATTLE_H; i++) { const h = hexOf(i); if (hexFree(B, h.c, h.r)) out.push(i); }
    return out;
  }

  // ── instincts ──
  function instinctPress(id) {
    preview = null; askRetreat = false;
    if (B.auto) { msg = { html: tr('Stop the auto battle to use an instinct.'), tone: 'warn' }; refresh(); return; }
    const can = canInstinct(B, id);
    if (!can.ok) { msg = { html: Txt.why(can), tone: 'warn', go: can.go }; insMode = null; refresh(); return; }
    const I = INSTINCTS[id];
    // session 9a: what it does and its Sugar, before it is used — said when it waits for a target, or on the first tap
    // of an instinct with no target (the second tap uses it)
    const what = '<b>' + esc(tr(I.name)) + '</b> (' + instinctCost(B, id) + '&nbsp;' + Txt.molIcon('sugar') + '): ' + esc(tr(I.text)) + ' ';
    if (I.target === 'own' || I.target === 'hex' || I.target === 'enemy') {
      insMode = { id, stack: null };
      // (session 16d: Pack Hunt picks an enemy stack)
      msg = { html: what + (I.target === 'hex' ? tr('Tap a hex.') : I.target === 'enemy' ? tr('Tap an enemy stack.') : tr('Tap one of your stacks.')), tone: '' };
      refresh();
      return;
    }
    if (insInfo !== id) { insInfo = id; msg = { html: what + tr('Tap it again to use it.'), tone: '' }; refresh(); return; }
    insInfo = null;
    doAct({ t: 'instinct', id });
    msg = { html: tr('{name}: done.', { name: tr(I.name) }), tone: 'ok' };
    refresh();
  }
  function instinctTap(i, st) {
    const I = INSTINCTS[insMode.id];
    if (I.teleport && insMode.stack) { const id = insMode.id, sid = insMode.stack; insMode = null; doAct({ t: 'instinct', id, target: sid, to: i }); return; }
    if (I.target === 'hex') { const id = insMode.id; insMode = null; doAct({ t: 'instinct', id, target: i }); return; }
    if (!st || !instinctTargets(B, insMode.id).includes(st.id)) {
      msg = { html: I.target === 'enemy' ? tr('{name}: tap an enemy stack.', { name: tr(I.name) }) : tr('{name}: tap one of your stacks.', { name: tr(I.name) }), tone: 'warn' };
      refresh(); return;
    }
    if (I.teleport) { insMode.stack = st.id; msg = { html: tr('{name}: now tap a free hex.', { name: tr(I.name) }), tone: '' }; refresh(); return; }
    const id = insMode.id;
    insMode = null;
    const r = doAct({ t: 'instinct', id, target: st.id });
    if (r.ok) { msg = { html: tr('{name}: done.', { name: tr(I.name) }), tone: 'ok' }; refresh(); }
  }

  // ── the side panel ──
  function stackLine(s) {
    const u = UNITS[s.u];
    const link = Txt.link(s.link);
    return '<b>' + Txt.unit(s.u) + ' ×' + fmtNum(s.n) + '</b> · ' + tr('Level {n}', { n: u.tier }) + ' · ' + Txt.role(s.u, s.shots) + '<br><small>' +
      tr('Attack {a} · Defence {d} · Speed {s}', { a: attackOf(s, B), d: defenceOf(s, B), s: speedOf(B, s) }) + ' · ' + bodyWord(s.body) + (link ? ' · ' + link : '') +
      // session 16d: the Mammals' Together now, and the marks of their instincts and of chapter 6's traits
      togetherLine(s) +
      (s.huddle ? '<br><span class="ok">' + tr('Huddled: +{n} Defence until its next turn.', { n: s.huddle }) + '</span>' : '') +
      (s.packTo ? '<br><span class="warn">' + tr('Surrounded by the pack: −{n} Defence until the end of the round.', { n: INSTINCTS.packHunt.defDown }) + '</span>' : '') +
      (s.alarmTo ? '<br><span class="ok">' + tr('Warned by the alarm call: +{a} Attack and +{s} Speed this round.', { a: INSTINCTS.alarmCall.att, s: INSTINCTS.alarmCall.speed }) + '</span>' : '') +
      (s.held ? '<br><span class="warn">' + tr('Held in a coil: it passes its next turn.') + '</span>' : '') +
      (hasTrait(s, 'swift') && SWIFT_BIOMES.includes(B.biome) ? '<br><span class="ok">' + tr('Open land: +{n} Speed.', { n: SWIFT_SPEED }) + '</span>' : '') +
      (s.comfort ? '<br>' + comfortWord(tr('All of one kingdom: sometimes it acts twice.')) : '') +
      // session 11d: caught in a root fungus's threads; the new traits of chapter 2 (Txt.traits)
      (B.web && s.speed > 0 && webbed(B, s) ? '<br><span class="warn">' + tr('Caught in fungus threads: −{n} Speed.', { n: WEB_SLOW }) + '</span>' : '') +
      // session 13b: the Reptiles' instincts on a stack
      (s.bask ? '<br><span class="ok">' + tr('Warmed by the sun: +{a} Attack and +{s} Speed until the end of its turn.', { a: INSTINCTS.bask.att, s: INSTINCTS.bask.speed }) + '</span>' : '') +
      (s.tail && s.tail === B.round ? '<br><span class="ok">' + tr('It will drop its tail: the next strike on it misses.') + '</span>' : '') +
      (s.boomTo ? '<br><span class="warn">' + tr('Scared by a boom: −{n} Attack until the end of round {r}.', { n: INSTINCTS.boom.attDown, r: s.boomTo }) + '</span>' : '') +
      // session 16c: a hungry warm stack (ui/climate.js)
      (s.hungry && typeof ClimateUI !== 'undefined' ? ClimateUI.battleLine(s) : '') +
      // session 14b: why it lives in 🌑 Dark (only in a chapter that has the dark)
      (Txt.darkWhy(s.u) ? '<br>' + Txt.darkChip(s.u) : '') +
      Txt.traits(s.u, true).map((t) => '<br>' + t).join('') + '</small>';
  }
  // session 16d: "Together: +2 (2 friends beside it)" for a Mammal stack; the rule itself when no friend stands beside it
  function togetherLine(s) {
    if (!hasTogether(s)) return '';
    const t = togetherOf(B, s);
    if (!t.n) return '<br>' + tr('Together: no friend beside it. Each own stack next to it gives +{a} Attack and +{a} Defence (at most +{m}).', { a: TOGETHER_STEP, m: t.max });
    return '<br><span class="ok">' + tr('Together: +{b} ({n} friend beside it)|Together: +{b} ({n} friends beside it)', { b: t.bonus, n: t.n }) + '</span>';
  }
  // comfort (session 9b): the green heart with its word (or a line)
  function comfortWord(text) { return '<span class="role"><span class="nowrap">' + Cards.pic((c, z) => Art.comfortMark(c, z / 2, z / 2, z * 0.46), 16).replace('class="pic"', 'class="pic ico"') + '</span>' + (text || tr('comfort')) + '</span>'; }
  // what to do now, by how the stack fights: shoot an aimed enemy, or strike one with a sword mark, or swim
  function leadLine(s) {
    const marks = targetMarks(s, reachOf(B, s)), ids = Object.keys(marks);
    const shoot = ids.some((id) => marks[id].kind === 'shoot'), hit = ids.some((id) => marks[id].kind === 'hit');
    if (shoot) return tr('Tap an enemy with an aim to shoot it.') + (enemyNear(B, s) ? ' ' + tr('An enemy is next to it: its shots do less damage (× {x}).', { x: fmtDec(SHOOT_NEAR_MULT) }) : '');
    if (speedOf(B, s) <= 0) return rootedLine(s);
    if (flies(s)) return hit ? tr('Tap an enemy with a sword mark to attack it, or a green hex to fly there over anything in the way.') : tr('Tap a green hex to fly closer to the enemy, over anything in the way.');
    if (walks(s)) return hit ? tr('Tap an enemy with a sword mark to attack it, or a green hex to walk.') : tr('Tap a green hex to walk closer to the enemy.');
    return hit ? tr('Tap an enemy with a sword mark to attack it, or a green hex to swim.') : tr('Tap a green hex to swim closer to the enemy.');
  }
  // session 12d: a flyer's lines say "fly" (it passes over stacks and obstacles), the others' "swim" as before
  function flies(s) { return hasTrait(s, 'fly'); }
  // session 12h (the playtest): a creature of land only walks ("Walk", "walks 3 hexes"), in a chapter with two realms
  function walks(s) { return !!realmsHard() && unitRealmKey(s.u) === 'land'; }
  // session 12b: a plant that never moves says why — it is rooted (Flora's scale trees, Glossopteris); others as before
  function rooted(s) { const u = UNITS[s.u]; return s.speed === 0 && (u.kingdom === 'flora' || u.kin === 'flora'); }
  function rootedLine(s) {
    return rooted(s) ? tr('{unit} is rooted: a tree cannot move. Attack an enemy next to it, or defend.', { unit: Txt.unit(s.u) }) :
      tr('It cannot swim: attack an enemy next to it, or defend.');
  }
  function bodyWord(body) {
    return '<span class="phDot" style="background:' + BattleRender.PH_COLOR[body || 'neutral'] + '"></span>' + Txt.body(body);
  }
  function range(a, b) { return a === b ? fmtNum(a) : fmtNum(a) + '–' + fmtNum(b); }

  function forecastHtml(p) {
    const t = stackById(B, p.target), f = p.f;
    let html = '<p class="bFc"><b>' + (p.action.t === 'shoot' ? tr('Shoot {unit}', { unit: Txt.unit(t.u) }) : tr('Attack {unit}', { unit: Txt.unit(t.u) })) + '</b><br>' +
      tr('Damage {d}, killed: {k}', { d: range(f.dmg.min, f.dmg.max), k: range(f.dmg.kills[0], f.dmg.kills[1]) }) + '<br>';
    const s = activeStack();
    if (f.ret) html += tr('Strikes back: {d}, killed: {k}', { d: range(f.ret.min, f.ret.max), k: range(f.ret.kills[0], f.ret.kills[1]) });
    else if (p.action.t === 'shoot') html += '<span class="ok">' + tr('A shot gets no strike back.') + '</span>';
    else if (hasTrait(s, 'noRetaliation')) html += '<span class="ok">' + tr('Grasping claws: it cannot strike back.') + '</span>';
    else if (f.dmg.kills[0] >= t.n) html += '<span class="ok">' + tr('None of them will be left to strike back.') + '</span>';
    else if (t.retal <= 0) html += '<span class="ok">' + tr('It has struck back this round already.') + '</span>';
    html += '</p>';
    // a shot's penalty (an enemy next to the shooter, chitin) is always among the two reasons shown
    const why = f.dmg.mult.slice().sort((a, b) => (p.action.t === 'shoot' ? (PENALTY.includes(b.k) ? 1 : 0) - (PENALTY.includes(a.k) ? 1 : 0) : 0)).slice(0, 2);
    if (why.length) html += '<p class="bWhy">' + why.map((m) => '<span class="' + (m.x >= 1 ? 'up' : 'down') + '">' + esc(tr(m.why, m.params || {})) + ' × ' + fmtDec(m.x, 2) + '</span>').join('') + '</p>';
    // the side of a melee strike: one short line when there is a choice (the field draws the arrows); a shot or a single
    // side needs no words beyond the button, so the panel fits a small phone
    if (p.sides && p.sides.length > 1) html += '<p class="bTip">' + tr('Tap an arrow to change the side.') + '</p>';
    html += '<div class="bRow"><button class="btn primary" data-act="strike">' + (p.action.t === 'shoot' ? tr('Shoot') : tr('Attack')) + '</button>' +
      '<button class="btn" data-act="cancel">' + tr('Cancel') + '</button></div>';
    return html;
  }

  function refresh() {
    if (!on) return;
    const box = $('battle'), s = activeStack(), mine = myTurn();
    const pw = BattleRender.layout(window.innerWidth, window.innerHeight).panel - 8;
    box.style.width = pw + 'px';
    // a forecast on a phone in landscape: the instincts, Wait and Defend step aside (CSS), so Attack and Cancel and the
    // Auto battle / Retreat row fit without scrolling (session 7c; Cancel brings them back); a tapped stack's info drops
    // the Sugar and the next instinct's lines below the buttons
    box.classList.toggle('pv', !!(mine && preview && preview.kind === 'attack') || askRetreat);
    // the order bar: who acts now and next, as many as fit beside the round (session 7c: the round was cut at 740 px)
    const list = B.over ? [] : upcoming(B, clamp(1 + Math.floor((pw - 16 - 44 - 62) / 34), 2, 7));
    let html = '<div class="bOrder">' + list.map((o, k) => '<span class="bOrd ' + o.side + (k === 0 ? ' now' : '') + '">' +
      Cards.pic((c, sz) => { Art.unit(o.u, c, sz / 2, sz / 2, sz * 0.92, { flip: o.side === 'n' }); if (UNITS[o.u].shots) Art.shooterMark(c, sz * 0.8, sz * 0.2, sz * 0.19, { off: o.shots <= 0 }); }, k === 0 ? 40 : 30) +
      '<b>' + o.n + '</b></span>').join('') +
      '<span class="bRound">' + tr('Round {n}', { n: B.round }) + '</span></div>';
    // who acts, and what to do now (or the forecast, a refusal, a question)
    html += '<div class="bInfo">';
    if (s && !B.over) {
      const who = Txt.unit(s.u) + ' ×' + fmtStack(s.n);
      html += '<p class="bWho ' + s.side + '">' + (s.side === 'n' ? tr('{who} is acting…', { who }) : B.auto ? tr('Auto battle: {who}', { who }) : tr('Your turn: {who}', { who })) + '</p>';
      if (!(mine && preview)) html += '<p class="bRole">' + Txt.role(s.u, s.shots) + (rooted(s) ? ' · <b class="rootedWord">' + tr('rooted') + '</b>' : '') + (s.comfort ? ' · ' + comfortWord() : '') + '</p>';
    }
    if (askRetreat) {
      html += '<p class="warn">' + tr('Retreat? Your Leader swims back to the capital without its army.') + '</p>' +
        '<div class="bRow"><button class="btn danger" data-act="retreatYes">' + tr('Retreat') + '</button><button class="btn" data-act="cancel">' + tr('Cancel') + '</button></div>';
    } else if (mine && preview && preview.kind === 'attack') html += forecastHtml(preview);
    else if (mine && preview && preview.kind === 'move') {
      html += '<p>' + (flies(s) ? tr('Tap the marked hex again to fly there.') : walks(s) ? tr('Tap the marked hex again to walk there.') : tr('Tap the marked hex again to swim there.')) + '</p><div class="bRow"><button class="btn primary" data-act="swim">' + (flies(s) ? tr('Fly') : walks(s) ? tr('Walk') : tr('Swim')) + '</button><button class="btn" data-act="cancel">' + tr('Cancel') + '</button></div>';
    } else if (msg) {
      // a tapped stack's info is made again: its pictures belong to this drawing (Cards.pic), and its numbers may change
      const it = msg.stack && stackById(B, msg.stack);
      html += '<p class="' + (msg.tone || '') + '">' + (it ? stackLine(it) : msg.html) + '</p>';
      if (insMode) html += '<div class="bRow"><button class="btn" data-act="cancel">' + tr('Cancel') + '</button></div>';
    } else if (mine) {
      html += '<p class="lead">' + leadLine(s) + '</p>';
    }
    html += '</div>';
    // the buttons: instincts, Wait, Defend, Auto, Retreat
    html += '<div class="bBtns">';
    const ins = B.lead ? instinctsOf(B) : [];
    // two open instincts stand side by side; an odd last one takes the whole row
    const open = ins.filter((x) => x.open);
    for (const [k, it] of open.entries()) {
      const can = canInstinct(B, it.id), cost = instinctCost(B, it.id);
      html += '<button class="btn ins' + (k === open.length - 1 && k % 2 === 0 ? ' wide' : '') + (can.ok && mine ? '' : ' off') + '" data-act="ins" data-id="' + it.id + '"' + (insMode && insMode.id === it.id ? ' aria-pressed="true"' : '') + '>' +
        esc(tr(it.ins.name)) + ' <span class="cost">' + cost + '&nbsp;🍬</span></button>';
    }
    const dis = mine ? '' : ' disabled';
    html += '<button class="btn" data-act="wait"' + (mine && !s.waited ? '' : ' disabled') + '>' + tr('Wait') + '</button>' +
      '<button class="btn" data-act="defend"' + dis + '>' + tr('Defend') + '</button>' +
      '<button class="btn' + (B.auto ? ' on' : '') + '" data-act="auto"' + (B.over ? ' disabled' : '') + '>' + (B.auto ? tr('Stop auto') : tr('Auto battle')) + '</button>' +
      '<button class="btn" data-act="retreat"' + (B.over || B.auto ? ' disabled' : '') + '>' + tr('Retreat') + '</button>';
    html += '</div>';
    // the Sugar in the store and the next instinct: left out while the info box asks something (the forecast, a swim,
    // the retreat), so the panel fits the phone's height without scrolling
    // (session 9a: also while an instinct's effect is said — it names its Sugar)
    const locked = ins.find((x) => !x.open), insSaid = insMode || insInfo;
    if (!askRetreat && !insSaid && !(mine && (preview || (msg && msg.info)))) html += '<p class="bSugar">' + tr('Sugar in the store: {n}', { n: fmtNum(G.stock.sugar) }) + '&nbsp;🍬</p>';
    if (locked && !askRetreat && !insSaid && !(mine && (preview || (msg && msg.info)))) html += '<p class="grey bLocked">' + tr('{name} — from Leader level {n}', { name: tr(locked.ins.name), n: locked.ins.level }) + '</p>';
    box.innerHTML = html;
    Cards.drawPics(box);
    Render.dirty();
  }

  const actions = {
    strike: () => { if (preview && preview.action) doAct(preview.action); },
    swim: () => { if (preview && preview.action) doAct(preview.action); },
    cancel: () => { preview = null; insMode = null; insInfo = null; msg = null; askRetreat = false; refresh(); },
    wait: () => { if (myTurn()) doAct({ t: 'wait' }); },
    defend: () => { if (myTurn()) doAct({ t: 'defend' }); },
    auto: () => { if (!B || B.over) return; B.auto = !B.auto; preview = null; insMode = null; msg = null; aiAt = 0; Save.save(); refresh(); },
    retreat: () => { if (myTurn() || (B && !B.over && !B.auto)) { askRetreat = true; preview = null; insMode = null; refresh(); } },
    retreatYes: () => { askRetreat = false; doAct({ t: 'retreat' }); },
    ins: (b) => { if (myTurn()) instinctPress(b.dataset.id); else { msg = { html: tr('Wait for the turn of your side.'), tone: 'warn' }; refresh(); } }
  };

  function key(e) {
    if (!on) return false;
    if (UI.isOpen()) return false;
    const k = e.code;
    if (k === 'Escape') { actions.cancel(); return true; }
    if (k === 'Space' || k === 'Enter' || k === 'NumpadEnter') return true;   // never acts in battle (rule 10)
    if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return false;
    if (k === 'KeyW') actions.wait();
    else if (k === 'KeyD') actions.defend();
    else if (k === 'KeyQ') actions.auto();
    else if (k === 'KeyI') { const it = B.lead && instinctsOf(B).find((x) => x.open); if (it && myTurn()) instinctPress(it.id); }
    else return false;
    return true;
  }

  // the boot: the panel's buttons
  function init() {
    $('battle').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      const f = actions[b.dataset.act];
      if (f) f(b);
    });
    window.addEventListener('resize', () => { if (on) refresh(); });
    // Shift+V: the battle was won by the cheat
    GameEvents.on('battleCheat', ({ result }) => { if (on) { BattleRender.skip(); pendingResult = result; Render.dirty(); } });
  }

  return { init, begin, resume, leave, tap, key, onFrame, refresh, freeHexes, get on() { return on; }, get battle() { return B; },
    // for tools/shots.js: the attack preview of an enemy stack, tapped in its middle
    previewAttack(id) { const t = stackById(B, id); if (!t) return false; const p = BattleRender.centre(t.c, t.r); attackTap(t, p.x - BattleRender.L.R * 0.6, p.y); return true; },
    get preview() { return preview; }, pickSide,
    instinct: instinctPress };
})();

// ── the confirm card: fight, quick battle or back ──
UI.views.fight = ({ n, forced }) => {
  const fa = forced && pendingHunterAttack();
  const l = fa ? fa.l : selLeader();
  if (fa) G.sel = G.leaders.indexOf(l);
  const can = canFight(l, n);
  const st0 = { started: false };
  const p = Cards.pic((c, s) => Art.unit(n.army[0].u, c, s / 2, s / 2, s * 0.9, { flip: true }));
  const u = UNITS[n.army[0].u];
  let html = '<div class="cardHead">' + p + '<div><h2>' + (forced ? tr('A hunter attacks!') + ' ' : '') + Txt.unit(n.army[0].u) + ' · ' + tr('about {n}', { n: aboutCount(armyCount(n.army)) }) + '</h2><p class="sub">' +
    tr('Level {n}', { n: u.tier }) + ' · ' + Txt.biome(biomeAt(n.x, n.y)) + '</p></div></div>';
  const actions = {
    fight: () => { st0.started = true; UI.close(); BattleUI.begin(n, false); },
    quick: () => { st0.started = true; UI.close(); BattleUI.begin(n, true); },
    capital: () => UI.open('colony', { col: capital() }),
    go: () => { UI.close(); Play.goTo(n.x, n.y); },
    // session 8a: a weak neutral offers to join (HMM3) — join for Sugar, or let them swim away
    join: () => {
      const r = joinArmy(n, l);
      if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return; }
      Save.save(); HUD.update(); Render.invalidatePath(); UI.close();
      Play.claim(n.id);
    },
    letGo: () => { letFlee(n); UI.toast(tr('{unit} swam away: your army is much stronger.', { unit: Txt.unit(n.army[0].u) }), 'good'); Save.save(); Render.invalidatePath(); UI.close(); Play.claim(n.id); },
    way: (b) => ColonyUI.go(JSON.parse(b.dataset.go), { name: 'fight', data: { n } })
  };
  const offer = !forced && can.ok ? joinOffer(n, l) : null;
  if (!can.ok) {
    html += '<p class="warn">' + Txt.why(can) + '</p><div class="decide">' +
      (can.go && can.go.kind === 'colony' ? '<button class="btn primary" data-act="capital">' + tr('Open the capital') + '</button>' : '') +
      (can.go && can.go.kind === 'tile' ? '<button class="btn primary" data-act="go">' + tr('Go next to it') + '</button>' : '') +
      '<button class="btn" data-act="close" data-default>' + tr('Back') + '</button></div>';
  } else if (forced) {
    const st = strengthOf(n, l), x = expectLine(st);
    html += '<p class="warn">' + tr('{name} stood on its way, and it attacked in the night. In the battle you can still retreat.', { name: esc(tr(l.name)) }) + '</p>';
    if (wallOf(l, n)) html += '<p class="ok">' + tr('The Shell Wall gives your creatures +{n} Defence.', { n: wallOf(l, n) }) + '</p>';
    html += '<p class="tone-' + x.tone + '"><b>' + x.text + '</b></p>';
    html += '<div class="decide"><button class="btn primary" data-act="fight" data-default>' + tr('Fight') + '</button>' +
      '<button class="btn" data-act="quick">' + tr('Quick battle') + '</button></div>';
  } else if (offer) {
    // they follow the stronger: join (the price in Sugar), let them go, or fight them for the experience
    const j = canJoin(n, l);
    html += '<p class="ok"><b>' + tr('Your army is much stronger: they offer to join it.') + '</b></p>';
    // session 14c: sucrose's Nectar halves the price (sim/battle.js joinOffer)
    if (offer.nectar) html += '<p class="ok">' + tr('Nectar: your Leader carries sucrose, so they join for half the Sugar. Flowers pay insects with sweet nectar the same way.') + '</p>';
    html += '<div class="decide">' + (j.ok ? '<button class="btn primary" data-act="join">' + tr('Join your army for {cost}', { cost: Txt.atoms(j.cost) }) + '</button>'
      : '<span class="warn">' + Txt.why(j) + '</span>' + ColonyUI.goBtns(j).replace(/data-act="go"/g, 'data-act="way"')) +
      '<button class="btn" data-act="letGo">' + tr('Let them go') + '</button></div>';
    html += '<div class="decide"><button class="btn" data-act="fight">' + tr('Fight') + '</button>' +
      '<button class="btn" data-act="quick">' + tr('Quick battle') + '</button>' +
      '<button class="btn" data-act="close" data-default>' + tr('Back') + '</button></div>';
    html += '<p class="grey">' + tr('Small animals often follow a strong group: in a group a predator finds it harder to catch one.') + '</p>';
  } else {
    const st = strengthOf(n, l), x = expectLine(st);
    html += '<p class="tone-' + x.tone + '"><b>' + x.text + '</b></p>';
    // notes 2 · battle (the owner: "Fight is green even when it says Expected: defeat, and a child pressed it"): an
    // expected defeat makes Back the green one; a win, a costly win or a "hard to say" keeps Fight green. Back stays the
    // Space / Enter default either way, and the scripted players find Fight by its data-act
    const lose = x.defeat;
    html += '<div class="decide"><button class="btn' + (lose ? '' : ' primary') + '" data-act="fight">' + tr('Fight') + '</button>' +
      '<button class="btn" data-act="quick">' + tr('Quick battle') + '</button>' +
      '<button class="btn' + (lose ? ' primary' : '') + '" data-act="close" data-default>' + tr('Back') + '</button></div>';
    // (session 12f: Flora's first battle says how plants fight instead: slow and rooted stacks)
    // (session 13f: the Reptiles' first fight card in chapter 4 says what Bask does)
    html += (G.kingdom === 'flora' ? Mentor.inline('floraBattle') : G.kingdom === 'reptiles' ? Mentor.inline('bask1', { att: INSTINCTS.bask.att, speed: INSTINCTS.bask.speed }) :
      // (session 16f: the Mammals' first battle — Together, spec/chapter6.md › 12.3)
      G.kingdom === 'warm' ? Mentor.inline('together6', { max: TOGETHER_MAX }) : '') || Mentor.inline('firstBattle');
  }
  // session 14h (the owner's note 16): both sides' stacks with their strength bars against the strongest of the two
  // rows, as on the Leader card; the wild ones' counts as the map says them ("about")
  if (l.army.length) {
    const max = Troops.maxStrength(l.army, n.army);
    const row = (army, wild) => '<div class="slots">' + army.map((s) => '<span class="slot ro" title="' + esc(String(Txt.stack(s)).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')) + '">' + Troops.unitPic(s.u, 26) +
      '<b>' + (wild && s.n >= 10 ? '≈' + fmtStack(aboutCount(s.n)) : fmtStack(s.n)) + '</b>' + Troops.marks(s, max) + '</span>').join('') + '</div>';
    html += '<div class="fightRows"><span class="frT">' + esc(tr(l.name)) + '</span>' + row(l.army, false) +
      '<span class="frT">' + tr('Wild group') + '</span>' + row(n.army, true) + '</div>';
  }
  html += '<p>' + '<span class="phDot" style="background:' + BattleRender.PH_COLOR[u.body] + '"></span>' + Txt.body(u.body) +
    (typeof u.link === 'number' ? ' · ' + Txt.link(u.link) : '') + ' · ' + Txt.role(n.army[0].u) + '</p>';
  // session 11d: the new traits of chapter 2; a battle between realms is fought in the shallows
  for (const t of Txt.traits(n.army[0].u)) html += '<p>' + t + '</p>';
  if (can.ok && shoreOf(l, n)) html += '<p class="grey">' + tr('Water and land meet here: you fight in the shallows, and nobody is weaker for being out of its realm.') + '</p>';
  // session 9b: the other kinds of a mixed group (the sea cucumbers that shoot)
  for (const o of n.army.slice(1)) html += '<p>' + tr('Also in the group: {unit}', { unit: Txt.unit(o.u) }) + ' · ' + Txt.role(o.u) + '</p>';
  const guarded = n.guards ? objectById(n.guards) : null;
  if (guarded) html += '<p>' + tr('Guards: {what}.', { what: guarded.t === 'source' ? tr(SOURCE_KINDS[guarded.kind].name) : guarded.t === 'blueprint' ? tr('Blueprint: {name}', { name: Txt.mol(guarded.mol) }) : tr(guarded.t === 'dwelling' && guarded.name ? guarded.name : OBJECT_TYPES[guarded.t].name) }) + '</p>';
  if (n.boss) html += '<p class="warn">' + Txt.boss(n) + '</p>';
  html += '<p class="fact">' + tr(u.fact) + '</p>';
  // a forced battle cannot be put off: closing its card starts it
  const onClose = forced && can.ok ? () => { if (!st0.started && G.neutrals.includes(n)) { st0.started = true; setTimeout(() => BattleUI.begin(n, false), 0); } } : null;
  return { html, actions, onOpen: (w) => { Cards.drawPics(w); Troops.draw(w); }, onClose };
};

// the estimate's line on the confirm card: a sure victory that costs more than COSTLY_LOSS of the army says so in orange,
// so a child reads the risk, not only "victory"
function expectLine(st) {
  const e = st.est;
  if (e.wins === e.runs) {
    const costly = e.count > 0 && e.lossN / e.count > COSTLY_LOSS;
    return { text: tr(costly ? 'Victory, but costly: you lose about {n} of {m}.' : 'Expected: victory. You lose about {n} of {m}.', { n: e.lossN, m: e.count }),
      tone: costly ? 'costly' : st.tone };
  }
  return { text: e.wins === 0 ? tr('Expected: defeat. They are stronger than your army.') : tr('Hard to say: you win {w} of {r} tries.', { w: e.wins, r: e.runs }), tone: st.tone, defeat: e.wins === 0 };
}

// ── the result: decision first (Continue), then who died, experience, Marine Snow, one fact ──
const BATTLE_FACTS = {
  'acid dissolves limestone': 'Acid dissolves limestone: a drop of vinegar on chalk fizzes. Try it at home with an adult.',
  'a base neutralises the acid': 'A base neutralises an acid: together they make water and a salt.',
  'a base neutralises the acid': 'A base neutralises an acid: together they make water and a salt.',
  food: 'A food chain: algae → grazers → predators. A predator is stronger against the link below it.',
  respiration: 'Muscles get their energy from cellular respiration: sugar + oxygen → carbon dioxide + water.',
  virus: 'A virus is not alive on its own: it gets into a cell and makes it build new viruses.',
  decomposers: 'Bacteria are decomposers: they break down the dead, and more of their atoms come back.'
};
UI.views.battleResult = ({ res, quick }) => {
  const lost = (list) => list.length ? list.map((e) => Txt.unit(e.u) + ' ×' + fmtStack(e.n)).join(', ') : tr('nobody');
  // session 12b: a standoff — nobody could reach anybody (rooted on both sides): both keep what is left
  const title = res.won ? tr('Victory!') : res.standoff ? tr('Nobody could reach anybody') : res.retreat ? tr('You retreated') : tr('Defeat');
  let html = '<h2 class="' + (res.won ? 'ok' : 'warn') + '">' + title + (quick ? ' <small class="grey">' + tr('quick battle') + '</small>' : '') + '</h2>';
  html += '<div class="decide"><button class="btn primary" data-act="cont" data-default>' + tr('Continue') + '</button>' +
    (res.won ? '' : '<button class="btn" data-act="capital">' + tr('Open the capital') + '</button>') + '</div>';
  if (res.standoff) html += '<p class="warn">' + tr('Trees do not walk: what was left on both sides stayed rooted. Your Leader keeps its army. Bring creatures that move or shoot.') + '</p>';
  else if (!res.won) html += '<p class="warn">' + tr('Your Leader swam back to the capital without an army. Hire creatures there.') + '</p>';
  html += '<table class="tbl"><tbody>' +
    '<tr><td>' + tr('You lost') + '</td><td>' + lost(res.losses.p) + '</td></tr>' +
    '<tr><td>' + (res.won ? tr('Beaten') : tr('They lost')) + '</td><td>' + lost(res.losses.n) + '</td></tr>';
  if (res.revived) html += '<tr><td>' + tr('Came back') + '</td><td class="ok">' + tr('{n} revived by Hydrogen peroxide', { n: res.revived }) + '</td></tr>';
  if (res.exp) html += '<tr><td>' + tr('Experience') + '</td><td class="ok">+' + res.exp + (res.level ? ' · ' + tr('a new level!') : '') + '</td></tr>';
  if (res.snow) html += '<tr><td>' + (res.humus ? tr('Humus') : tr('Marine Snow')) + '</td><td>' + Txt.atoms(res.snow) + ' · ' + tr('sank here: gather it') +
    (res.decomposers ? ' · <span class="ok">' + tr('your bacteria broke it down: × {x}', { x: fmtDec(DECOMPOSER_SNOW_MULT) }) + '</span>' : '') + '</td></tr>';
  html += '</tbody></table>';
  const fact = res.learned.ph ? BATTLE_FACTS[res.learned.ph] : res.learned.virus ? BATTLE_FACTS.virus : res.learned.food ? BATTLE_FACTS.food :
    res.decomposers && res.snow ? BATTLE_FACTS.decomposers : res.instincts.length ? BATTLE_FACTS.respiration : null;
  if (fact) html += '<p class="fact learn">' + tr(fact) + '</p>';
  // closing the window (Continue, the corner button, Esc) goes back to the map; a new level asks for its skill
  let toCapital = false;
  const after = () => {
    if (BattleUI.on) BattleUI.leave();
    const l = G.leaders.find((x) => x.id === res.leader);
    if (!res.won && !res.standoff && l) { G.sel = G.leaders.indexOf(l); Camera.centerOn(l.x, l.y, true); }
    HUD.update(); Render.reset();
    const next = toCapital ? { name: 'colony', data: { col: capital() } } : null;
    if (l && l.picks && l.picks.length) setTimeout(() => UI.open('skill', { l, back: next }), 0);
    else if (next) setTimeout(() => UI.open(next.name, next.data), 0);
    UI.hold(false);
    if (res.won && !next) Play.claim(res.neutral);   // the Leader steps onto the beaten group's tile
  };
  return {
    html, cls: 'resultWin', onClose: after,
    actions: { cont: () => UI.close(), capital: () => { toCapital = true; UI.close(); } }
  };
};

// ── a new level: choose one of two skills ──
UI.views.skill = ({ l, back }) => {
  const pick = (l.picks || [])[0];
  let html = '<h2>' + tr('{name} reached level {n}: choose a skill', { name: esc(tr(l.name)), n: l.level - l.picks.length + 1 }) + '</h2>';
  if (!pick) return { html: html + '<p class="grey">' + tr('No skill to choose now.') + '</p>' };
  html += '<div class="skillPick">' + pick.map((k) => {
    const S = SKILLS[k], lvl = (l.skills[k] || 0) + 1;
    // (session 15b, owner's note 3: the Instinct skill says what its points add to the kingdom's instincts)
    const gain = S.unit === 'ins' ? Txt.insGain(G.kingdom, S.levels[lvl - 1]) : '';
    return '<button class="btn skillBtn" data-act="pick" data-k="' + k + '"><b>' + tr(S.name) + ' ' + ['I', 'II', 'III'][lvl - 1] + '</b><small>' + tr(S.text, { n: S.levels[lvl - 1] }) + (gain ? ': ' + gain : '') + '</small></button>';
  }).join('') + '</div>';
  html += '<p class="grey">' + tr('You can also choose later on the Leader card.') + '</p>';
  return {
    html,
    actions: { pick: (b) => { pickSkill(l, b.dataset.k); HUD.update(); if (l.picks.length) UI.open('skill', { l, back }); else if (back) UI.open(back.name, back.data); else UI.close(); Save.save(); } }
  };
};
