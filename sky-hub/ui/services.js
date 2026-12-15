'use strict';

// Sky Hub — the Services screen (round 7 · group В, the menus regrouped: SPEC.md › Screens: "Services"; docs/game-ui.md rules 1, 5, 6). The 👷 button
// of the HUD (from rank LEVEL_RANK[1]; it glows until the first visit, `game.ui.servicesSeen`), the key S, and every call to hire, to buy a system, to
// drill or to answer a department open it; it stops the game while open. It is the Ops centre and the Departments of the old Finance screen in one
// list: a row per service, "needs you" first, folded to its level, efficiency, one action and its department; a tap unfolds the ladder with its prices
// and the department's card. The rows are ui/opscenter.js (`OpsCenter.html`, `click`, `focus`), the department's card, its line in the row and the
// cards of the candidates and the union's talks ui/people.js; this file is the screen around them: the header, the clicks, the row a call lands on
// (openScreen('services', { dom, step }): unfolded, its step picked, scrolled into view) and "More about the team" kept open as the player left it.
// game.js opens it through openScreen('services', opts); ui/hud.js shows the button (`shown`, `glows`).

const ServicesScreen = (() => {
  const panel = document.getElementById('servicesPanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function render() {
    const h = '<div class="scrHead"><h1>👷 ' + esc(tr('Services')) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>' + OpsCenter.html();
    setHtml(panel, h);
    PeopleUI.paint(panel);
  }
  // the row a call asked for (OpsCenter.focus): scrolled to the top of the panel with its detail under it
  function scrollRow() {
    const dom = OpsCenter.takeScroll(), row = dom && panel.querySelector('.svc[data-dom="' + dom + '"]');
    if (row) requestAnimationFrame(() => row.scrollIntoView({ block: 'start' }));
  }
  const here = () => state === 'screen' && Screens.current === 'services';
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    if (OpsCenter.click(b)) { if (here()) { render(); scrollRow(); } return; }
    if (PeopleUI.click(b) && here()) render();
  });
  // "More about the team" opened or closed by the player stays so when the screen is drawn again (the event does not bubble: caught on the way down)
  panel.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d && d.matches && d.matches('details[data-team]')) OpsCenter.teamToggled(d.dataset.team, d.open);
  }, true);

  // the HUD's button: from the rank that opens the teams; it glows until the screen is first opened in this game
  const shown = () => !!game && game.rank >= LEVEL_RANK[1];
  const glows = () => shown() && !(game.ui && game.ui.servicesSeen);
  function markSeen() {
    if (!game.ui) game.ui = { hintsSeen: null, tucked: [] };
    game.ui.servicesSeen = true;
  }
  // opts: { dom: a service (or 'it', 'service') to unfold and scroll to, step: the step of its ladder to pick (by default step 1 of a service by hand) }
  function open(opts) {
    OpsCenter.arrange();
    if (opts && opts.dom) OpsCenter.focus(opts.dom, opts.step); else OpsCenter.reset();
    if (shown()) markSeen();
    render();
    if (opts && opts.dom) scrollRow();
  }

  return { open, render, shown, glows };
})();
