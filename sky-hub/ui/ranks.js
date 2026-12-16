'use strict';

// Sky Hub — the new rank's card (SPEC.md › Airport growth: "a festive card, the local paper with a headline about
// the airport, what opened, a save checkpoint, the record time to this rank"): a festive
// panel over the map (it stops the game) with confetti, the rank's number and name, the local paper's front page —
// its masthead, the date and the town, the headline (Ranks.news) and a line on the year's passengers —, what the rank
// opens (Ranks.opens; the services' levels are buttons to the Services screen, round 7 · group B; the grand programmes to theirs, group В), the time it took (months and real time played, Ranks.recordText) with "a new record" when it
// beat this difficulty's best, and the checkpoint the next dawn keeps; rank 6 is the final: "Airport of the year", and
// the game goes on. Buttons: Continue, Development. Opened on the `rank` event (the night's or Shift+1…6) a moment
// later (RANK_CARD_DELAY_MS: the record and the night report first) through openScreen('rank').

const RankCard = (() => {
  const panel = document.getElementById('rankPanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const ICON = { tool: '🏗️', terminal: '🏢', level: '⚙️', runways: '🛬', meter: '🌿', final: '🏆', programmes: '🏆' };
  // a tool's own icon (the cards'), an upgrade's by what it is, else the kind's
  const UPGRADE_ICON = { lights: '💡', ils: '📡', bridge: '🌉' };
  function iconOf(o) {
    if (o.id === 'service') return '🛠️';     // (round 7 · group B) the technical service; 🔧 is the runways' maintenance
    if (o.kind !== 'tool') return ICON[o.kind] || '';
    const t = BUILD_TOOLS.find((x) => x.id === o.id);
    return UPGRADE_ICON[o.id] || (t && Cards.ICON[t.type]) || ICON.tool;
  }
  // a build tool by the bar's own words ("Runway 2 500 m"), the rest as the sim names it
  function nameOf(o) {
    const t = o.kind === 'tool' && BUILD_TOOLS.find((x) => x.id === o.id);
    return t ? BuildBar.toolName(t) : tr(o.name);
  }
  let data = null;          // the rank event shown: { rank, from, cheat, opens, name, news, final, record }
  let pending = null, timer = 0;

  const confetti = () => {
    let h = '<div class="confetti" aria-hidden="true">';
    for (let i = 0; i < 28; i++) h += '<i class="c' + (i % 5) + '" style="left:' + ((i * 37) % 100) + '%;animation-delay:' + ((i * 0.13) % 1.6).toFixed(2) + 's"></i>';
    return h + '</div>';
  };
  function render() {
    if (!data || !game) return;
    const r = RANKS[data.rank - 1], st = game.stats && game.stats.ranks && game.stats.ranks[data.rank];
    const town = tr(COUNTRIES[game.country].name);
    let h = confetti();
    h += '<div class="rankTop"><span class="rankN huge' + (data.final ? ' cup' : '') + '">' + (data.final ? '🏆' : data.rank) + '</span>';
    h += '<p class="label">' + esc(data.final ? tr('The final') : tr('A new rank')) + '</p>';
    h += '<h1>' + esc(data.final ? tr('Airport of the year') : tr('Rank {n} · {name}', { n: data.rank, name: tr(r.name) })) + '</h1>';
    if (data.final) h += '<p class="fine">' + esc(tr('Rank {n} · {name}', { n: data.rank, name: tr(r.name) })) + '</p>';
    h += '</div>';
    // the local paper
    h += '<div class="paper"><div class="mast"><span>' + esc(tr('Local News')) + '</span></div>' +
      '<div class="dateline"><span>' + esc(Calendar.label(st ? st.month : game.month)) + '</span><span>' + esc(town) + '</span></div>' +
      '<h2>' + esc(data.news || Ranks.news(data.rank)) + '</h2>' +
      '<p>' + esc(tr('{name} ({code}) counted {pax} passengers in the last twelve months.', { name: game.name, code: game.code, pax: fmtNum(game.paxYear || 0) })) + '</p></div>';
    // what opened
    // (final pass: the teams were the 7th chip of 7, nothing said they are the new thing to do) the first teams are a line with its button under the chips
    const teams = (data.opens || []).find((o) => o.kind === 'level' && o.id === 'level1');
    const opens = (data.opens || []).filter((o) => o.kind !== 'final' && o !== teams);
    if (opens.length) {
      h += '<p class="label">' + esc(tr('Now open')) + '</p><div class="opens">' +
        // (round 7 · group B) the services' levels are a way to the Services screen: the teams to the busiest service's Hire button; (group В) the programmes to their screen
        opens.map((o) => o.kind === 'level' ? '<button class="badge go" data-act="ops" data-lv="' + esc(o.id) + '">' + iconOf(o) + ' ' + esc(nameOf(o)) + ' ▸</button>'
          : o.kind === 'programmes' ? '<button class="badge go" data-act="prog">' + iconOf(o) + ' ' + esc(nameOf(o)) + ' ▸</button>'
          : '<span class="badge">' + iconOf(o) + ' ' + esc(nameOf(o)) + '</span>').join('') + '</div>';
    }
    if (teams) h += '<div class="rankTip"><span>👷 ' + esc(tr('Now you can hire teams: their tasks leave your tray.')) + '</span><button class="btn small primary" data-act="ops" data-lv="level1">' + esc(tr('Hire a team')) + ' ▸</button></div>';
    // (playtest round 4 · D7: this site's threshold, not the capital's 30 million: 27 in Spain, 15 in the north, about 7 in the valley)
    if (data.final) h += '<p class="tagline">' + esc(tr('{pax} passengers a year: the country\'s gateway to the world. The game goes on as long as you like.', { pax: Ranks.paxText(Ranks.need(6)) })) + '</p>';
    // the time it took, the record, the checkpoint
    const facts = [];
    if (st) facts.push('⏱️ ' + esc(Ranks.recordText({ months: st.month + 1, played: st.played })));
    if (data.record) facts.push('<b class="rec">🏅 ' + esc(tr('A new record for {diff}', { diff: tr(DIFFICULTY_NAMES[game.difficulty] || game.difficulty) })) + '</b>');
    else if (data.cheat || game.cheated) facts.push('<span class="muted">' + esc(tr('No record: cheats were used')) + '</span>');
    facts.push('💾 ' + esc(tr('A checkpoint is kept at dawn: you can always come back to this rank')));
    h += '<div class="rankFacts">' + facts.map((f) => '<span>' + f + '</span>').join('') + '</div>';
    // session 4 playtest · A2: rank 2 is where the money runs short (the second terminal): a loan before it, with the way to Finance
    if (data.rank === 2 && !data.cheat) {
      const price = Math.min(...TERMINAL_KIND_ORDER.map((k) => TERMINALS[k][0].price)) * priceMul(), L = Loans.info();
      const need = price * (1 + LOAN_TIP_RESERVE), want = Math.min(L.room, Math.max(LOAN_STEP, Math.ceil(Math.max(0, need - game.money) / LOAN_STEP) * LOAN_STEP));
      // round 3 · U6: only when the money does not cover the terminal (and a reserve for its road and stands)
      if (L.room > 0 && game.money < need) h += '<div class="rankTip"><span>🏦 ' + esc(tr('A small terminal costs {price}. Take a loan of about {money} before you build it: the bank lends up to {limit}.', { price: fmtMoney(price), money: fmtMoney(want), limit: fmtMoney(L.limit) })) + '</span>' +
        '<button class="btn small" data-act="loan">🪙 ' + esc(tr('Money')) + ' ▸</button></div>';
    }
    h += '<div class="btnRow"><button class="btn default" data-act="close">' + esc(tr('Continue')) + '</button>' +
      '<button class="btn secondary" data-act="dev">📈 ' + esc(tr('Development')) + '</button></div>';
    setHtml(panel, h);
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') closeScreen();
    if (b.dataset.act === 'dev') openScreen('development');
    if (b.dataset.act === 'loan') openScreen('finance', { focus: 'loan' });
    if (b.dataset.act === 'ops') { if (b.dataset.lv === 'level1') OpsCenter.openHire(); else openScreen('services'); }
    if (b.dataset.act === 'prog') openScreen('programmes');
  });

  // a new rank: the card a moment later (the record comes right after the rank, the night report with it)
  GameEvents.on('rank', (e) => {
    if (!(e.rank > e.from) || preview) return;
    pending = Object.assign({ record: false }, e);
    clearTimeout(timer);
    timer = setTimeout(show, RANK_CARD_DELAY_MS);
  });
  GameEvents.on('record', (e) => { if (pending && pending.rank === e.rank) pending.record = true; else if (data && data.rank === e.rank) { data.record = true; if (Screens.current === 'rank') render(); } });
  GameEvents.on('newGame', () => { pending = null; clearTimeout(timer); });
  GameEvents.on('loaded', () => { pending = null; clearTimeout(timer); });
  function show() {
    if (!pending || !game || game.over) return;
    if (state !== 'playing' && state !== 'screen') { timer = setTimeout(show, 1000); return; }
    // (final pass, rule 12: one window at a time) the rank's night report is read first: the card waits until it closes (by itself or by the player)
    if (NightReport.visible) { timer = setTimeout(show, 500); return; }
    data = pending; pending = null;
    openScreen('rank');
  }
  function open() { render(); }

  return { open, render, get data() { return data; } };
})();
