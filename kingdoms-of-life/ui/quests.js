'use strict';

// Kingdoms of Life — the mentor's quest of the week and the question of the week on screen (session 9d, spec/learning.md
// › Quest and question of the week; sim/quests.js). QuestUI.chip(): the HUD chip (the quest's icon and its count, ✓ once
// done; session 15d: a dot only while something is new to read — sim/quests.js questDot); UI.views.quest: the mentor's card — the quest, its count and reward, a Go
// button to the place when it has one, and the question's button; UI.views.quiz: the question with its three answers
// (each a 40 px button; a right one gives the reward and the card's fact, a wrong one the right answer and the card's
// link — nothing is lost; Later closes it, the default button, so Space / Enter never answers);
// QuestUI.weekHtml(out, acts): the quest's lines in the week's pop-up (ui/evolution.js) with its button;
// QuestUI.threatLine(): its line in the catastrophe's card (ui/cards.js). A done quest shows a toast.
// Used by ui/hud.js, ui/evolution.js, ui/cards.js and game.js.

const QuestUI = (() => {
  // the quest's text: "Gather 2 Marine Snow"
  function text(q) { return tr(QUEST_KINDS[q.kind].text, { n: q.n, name: q.name ? tr(q.name) : '' }); }
  // a reward as plain words and icons (a toast lays out its spans in a row): "6 🍬", "60 experience"
  function rewardText(r) {
    return Object.keys(r).map((k) => k === 'exp' ? tr('{n} experience', { n: r[k] }) : r[k] + '\u00A0' + Txt.molIcon(k)).join(', ');
  }
  const thisWeek = (x) => x && x.week === weekOf(G.day);
  const quest = () => (G && thisWeek(G.quest) ? G.quest : null);
  const quiz = () => (G && thisWeek(G.quiz) ? G.quiz : null);
  const quizWaits = () => { const z = quiz(); return !!(z && z.ans === null); };

  // the HUD chip: the quest's icon and count; a dot while something is new to read (questDot)
  function chip() {
    const q = quest();
    if (!q && !quizWaits()) return '';
    const inner = q ? '<span class="ico">' + QUEST_KINDS[q.kind].icon + '</span><b>' + (q.done ? '✓' : q.have + '/' + q.n) + '</b>' : '<span class="ico">📖</span>';
    // (session 15d, the owner's note 12: the dot only while something is new to read, sim/quests.js questDot)
    return '<button class="chip quest' + (q && q.done ? ' done' : '') + '" id="cQuest" title="' + esc(tr('Quest of the week')) + '">' + inner +
      (questDot() ? '<span class="qDot"></span>' : '') + '</button>';
  }

  // where the quest's place is: its source or guard, or the nearest Marine Snow → { x, y }
  function placeOf(q) {
    if (q.target) return G.objects.find((o) => o.id === q.target) || G.neutrals.find((n) => n.id === q.target) || null;
    if (q.kind === 'snow') return G.objects.filter((o) => o.t === 'snow').sort((a, b) => questDays(a.x, a.y) - questDays(b.x, b.y))[0] || null;
    // (session 13f: the nearest waterhole a Leader may drink at)
    // (session 13h: none within reach of a path — all in fog, or behind a guard — the nearest waterhole of the selected
    // Leader that may drink still: the Go draws the path towards it as far as the map is explored)
    if (q.kind === 'drink') {
      const l = G.leaders.find((x) => waterholesFor(x).length);
      if (l) return waterholesFor(l)[0].o;
      const s = [selLeader(), ...G.leaders].find((x) => x && armyCount(x.army) && canDrink(x));
      const d = (o) => Math.max(Math.abs(o.x - s.x), Math.abs(o.y - s.y));
      return s ? G.objects.filter((o) => o.t === 'waterhole' && !G.leaders.some((m) => m.x === o.x && m.y === o.y)).sort((a, b) => d(a) - d(b))[0] || null : null;
    }
    // (session 14f: the nearest tile of the Gondwana Plain a Leader reaches)
    if (q.kind === 'cross') { const c = crossTarget(); return c ? { x: c.x, y: c.y } : null; }
    // (session 16f: the nearest tile of the Prairie a Leader reaches; the Messel fossil bed)
    if (q.kind === 'bridge') { const c = bridgeTarget(); return c ? { x: c.x, y: c.y } : null; }
    if (q.kind === 'messel') { const o = bedObject(); return o ? { x: o.x, y: o.y } : null; }
    return null;
  }
  // the way to do it (ui/colony.js ColonyUI.go): the path to the tile, or the screen it is done on
  function goOf(q) {
    const p = placeOf(q);
    if (p) return { kind: 'tile', x: p.x, y: p.y };
    // (session 13f: the town's Town Hall, the colony's Meadow)
    if ((q.kind === 'town' || q.kind === 'cycad') && colonyById(q.col)) return { kind: 'colony', id: q.col, card: q.kind === 'town' ? 'townHall' : 'meadow' };
    return { hire: { kind: 'colony' }, build: { kind: 'colony' }, evolve: { kind: 'colony' }, assemble: { kind: 'book' }, settle: { kind: 'survival' }, darkHome: { kind: 'survival' },
      iceReady: { kind: 'survival' }, warmFed: { kind: 'colony' } }[q.kind] || null;
  }

  function questBlock(q) {
    let html = '<p class="lead"><b>' + QUEST_KINDS[q.kind].icon + ' ' + esc(text(q)) + '</b></p>';
    html += '<p>' + (q.done ? '<span class="ok">✓ ' + tr('Done! You got {reward}.', { reward: rewardText(q.reward) }) + '</span>'
      : tr('Done: {have} of {n}.', { have: q.have, n: q.n }) + ' ' + tr('Reward: {reward}.', { reward: rewardText(q.reward) })) + '</p>';
    if (!q.done) html += '<p class="fact">' + tr('Until the end of the week. If you do not make it, nothing is lost.') + '</p>';
    return html;
  }

  UI.views.quest = () => {
    const q = quest(), z = quiz(), go = q && !q.done ? goOf(q) : null;
    // (session 15d: the card read — the chip's dot goes out; the question's button is in it)
    if (q) { questSeen('quest'); if (q.done) questSeen('done'); }
    if (z) questSeen('quiz');
    setTimeout(() => { if (G && typeof HUD !== 'undefined') HUD.update(); }, 0);
    let html = '<h2>' + tr('Quest of the week') + '</h2>';
    html += '<div class="mentorLine">' + Mentor.bubble(q ? questBlock(q) : '<p>' + tr('No quest this week.') + '</p>', 40) + '</div>';
    let btns = '';
    if (go) btns += '<button class="btn primary" data-act="go">' + tr('Go') + ' →</button>';
    if (z && z.ans === null) btns += '<button class="btn" data-act="quiz">📖 ' + tr('Question of the week') + '</button>';
    else if (z) html += '<p class="fact">' + (z.right ? tr('You answered the question of the week right.') : tr('A new question comes next week.')) + '</p>';
    btns += '<button class="btn" data-act="close" data-default>' + tr('OK') + '</button>';
    html += '<div class="decide">' + btns + '</div>';
    return { html, actions: { go: () => ColonyUI.go(go), quiz: () => UI.open('quiz', { back: { name: 'quest', data: {} } }) } };
  };

  UI.views.quiz = (data) => {
    const z = quiz();
    if (!z) return { html: '<p>' + tr('No question this week.') + '</p>' };
    const Q = QUIZ[z.id], ch = quizChoices(z.id), card = Q.card;
    let html = '<h2>📖 ' + tr('Question of the week') + '</h2><p class="lead"><b>' + esc(tr(Q.q)) + '</b></p><div class="quizList">';
    ch.forEach((c, i) => {
      const cls = z.ans === null ? '' : c.right ? ' right' : i === z.ans ? ' wrong' : ' dim';
      html += '<button class="btn quizAns' + cls + '" data-act="ans" data-i="' + i + '"' + (z.ans === null ? '' : ' disabled') + '>' + esc(tr(c.text)) + '</button>';
    });
    html += '</div>';
    let btns = '';
    if (z.ans === null) {
      html += '<p class="fact">' + tr('The answer is in the Atlas of Life. A wrong answer costs nothing.') + '</p>';
      btns = '<button class="btn" data-act="close" data-default>' + tr('Later') + '</button>';
    } else {
      const fact = '<p class="fact learn">' + esc(tr(ATLAS[card].fact)) + '</p>';
      if (z.right) html += '<p class="ok"><b>✓ ' + tr('Right! You got {reward}.', { reward: rewardText(data.reward || (dnaMatters() ? QUIZ_REWARD : QUIZ_ALT)) }) + '</b></p>' + fact;
      else html += '<p><b>' + tr('Not quite. The right answer: {a}.', { a: esc(tr(Q.right)) }) + '</b></p>' + fact;
      if (!z.right) btns += '<button class="btn" data-act="card">📖 ' + tr('Open the card') + '</button>';
      btns += '<button class="btn primary" data-act="close" data-default>' + tr('OK') + '</button>';
    }
    html += '<div class="decide">' + btns + '</div>';
    return { html, actions: {
      ans: (b) => { const r = answerQuiz(+b.dataset.i); if (r.ok) { Save.save(); HUD.update(); UI.open('quiz', Object.assign({}, data, { reward: r.reward })); } },
      card: () => UI.open('atlasCard', { id: card })
    } };
  };

  // the week's pop-up: the quest and the question
  function weekHtml(out, acts) {
    const q = quest();
    if (!q && !quizWaits()) return { html: '', btns: '' };
    let html = '';
    if (q) html += '<p><b>' + QUEST_KINDS[q.kind].icon + ' ' + tr('Quest of the week: {q}.', { q: esc(text(q)) }) + '</b> ' + tr('Reward: {reward}.', { reward: rewardText(q.reward) }) + '</p>';
    if (quizWaits()) html += '<p>📖 ' + tr('And a question of the week from your Atlas of Life.') + '</p>';
    // (session 15d: the week's window shows them: read, no dot on the chip for them)
    if (q) questSeen('quest');
    if (quizWaits()) questSeen('quiz');
    acts.quest = () => UI.open('quest');
    return { html, btns: '<button class="btn" data-act="quest">' + (q ? QUEST_KINDS[q.kind].icon : '📖') + ' ' + tr('Quest of the week') + '</button>' };
  }

  // the catastrophe's card: one line
  function threatLine() {
    const q = quest();
    if (!q) return '';
    return '<p class="questLine">' + QUEST_KINDS[q.kind].icon + ' ' + tr('Quest of the week: {q}.', { q: esc(text(q)) }) + ' ' +
      (q.done ? '<span class="ok">✓</span>' : tr('Done: {have} of {n}.', { have: q.have, n: q.n })) + '</p>';
  }

  GameEvents.on('questDone', ({ quest: q }) => {
    if (typeof document === 'undefined') return;
    UI.toast('✓ ' + tr('Quest done: {q}. You got {reward}.', { q: esc(text(q)), reward: rewardText(q.reward) }), 'good', () => UI.open('quest'), 'quest');
  });

  return { chip, weekHtml, threatLine, text };
})();
