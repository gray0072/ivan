'use strict';

// Starglass — the entry: loads the settings and the language, shows the title, listens to the keys of the map and the cheats of
// SPEC.md, keeps the small map and the zoom right. The running mission is ui/play.js.

const Game = {
  // the cheats: a cheated game keeps no record
  cheat(code) {
    const digit = /^Digit(\d)$/.exec(code);
    if (digit) { const id = CAMPAIGN[(+digit[1] + 9) % 10]; if (MISSIONS[id]) { Play.start({ mission: id, difficulty: Settings.difficulty() }); G.cheated = true; } else UI.toast(tr('This mission is not written yet.'), 'no'); return true; }
    if (!Play.on || Play.busy || G.over) return false;
    if (code === 'KeyG') Economy.give('you', CHEAT_STOCK);
    else if (code === 'KeyF') Fog.lift('you');
    else if (code === 'KeyM') for (const h of Play.mine()) h.oil = h.oilMax;
    else if (code === 'KeyW') { G.cheated = true; for (const c of G.castles) if (c.side === 'regent') Castles.capture(c, 'you'); }
    else return false;
    G.cheated = true;
    UI.toast(tr('Cheat: this game keeps no record.'), 'no');
    Play.sync();
    if (UI.busy) UI.refresh();
    Play.ending();
    return true;
  },
  key(e) {
    if (!document.getElementById('battle').hidden) return;
    if (e.altKey && !e.ctrlKey && !e.metaKey) { if (Game.cheat(e.code)) e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.repeat || UI.busy || !Play.on) return;
    if (Play.busy) { if (Play.busy === 'regent' && ['Escape', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); Play.skipDay(); } return; }
    if (e.code === 'KeyH') { const ids = Play.mine().map((h) => h.id); if (ids.length) Play.select(ids[(ids.indexOf(Play.sel) + 1) % ids.length], true); }
    else if (e.code === 'KeyC') { const c = Play.home()[0]; if (c) Play.openCastle(c.id); }
    else if (e.code === 'KeyE') Play.endDay();
    else if (e.code === 'KeyL') HUD.flip();
    else if (e.key === 'Escape') { if (Play.way || Play.aim) Play.drop(); else UI.open('pause'); }
    else return;
    e.preventDefault();
  },
  // the page is seen again: a phone may have emptied the canvases of a hidden page (docs/mobile.md). The map and the battle look
  // after their own; the windows, the small map and the picture behind the title are painted again here
  back() {
    if (document.hidden) return;
    const old = document.getElementById('backdrop');
    if (old && !Play.on) { const n = old.cloneNode(false); old.replaceWith(n); StartScreen.paint(n); }
    if (Play.on) HUD.refresh();
    if (UI.busy) UI.refresh();
  },
  frame(now) { HUD.frame(now); requestAnimationFrame(Game.frame); }
};

I18N.load();
Settings.load();
UI.listen();
Guide.listen();
I18N.onChange(() => { if (UI.busy) UI.refresh(); if (Play.on) { HUD.refresh(); Guide.show(); } });
addEventListener('keydown', Game.key);
// after the map has moved its own camera: the zoom stops where the map would no longer cover the screen
for (const type of ['wheel', 'pointermove', 'resize']) addEventListener(type, (e) => Play.fit(e), { passive: true });
addEventListener('resize', () => { if (UI.busy) UI.refresh(); });
document.addEventListener('visibilitychange', Game.back);
addEventListener('pageshow', (e) => { if (e.persisted) Game.back(); });
// a new version reloads the page only on the title itself: between two missions the campaign and the briefing stay
AppUpdate.watch(() => !Play.on && UI.name === 'title');
StartScreen.open();
requestAnimationFrame(Game.frame);
