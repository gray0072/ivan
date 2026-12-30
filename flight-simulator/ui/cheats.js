'use strict';

// ============================================================
// Aeropilot — the cheats for testing (SPEC.md): Alt+1…9, 0, −, = a
// mission, Alt+N the step is done, Alt+H full health, Alt+M coins.
// Each says on a banner what it did; the run saves nothing.
// ============================================================

(() => {
  const box = document.getElementById('banner'), KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
  let timer = 0;
  function banner(text) {
    box.textContent = text;
    box.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { box.hidden = true; }, 2500);
  }
  addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    const i = KEYS.indexOf(e.code), play = G.mode === 'play';
    if (i >= 0) {
      e.preventDefault();
      if (!MISSIONS[i]) return;
      Flow.mission(MISSIONS[i].id, { read: true, cheat: true });
      banner(tr('Cheat: mission {n}', { n: i + 1 }));
    } else if (e.code === 'KeyN' && play && G.kind === 'story') {
      e.preventDefault();
      G.cheated = true;
      Mission.endStep();
      banner(tr('Cheat: the step is done'));
    } else if (e.code === 'KeyH' && play) {
      e.preventDefault();
      G.cheated = true;
      P.hp = P.hpMax;
      banner(tr('Cheat: full health'));
    } else if (e.code === 'KeyM') {
      e.preventDefault();
      Progress.frozen = true;
      Progress.data.coins += CHEAT_COINS;
      UI.redraw();
      banner(tr('Cheat: {n} coins, nothing is saved until the page is opened again', { n: CHEAT_COINS }));
    }
  });
})();
