'use strict';

// School Defence — the Upgrades board in the staff room: stars buy upgrades of the hero, the teachers and the school. What
// can be bought now comes first, then what is short of stars, then one grey line for what waits for something else.

const UpgradesScreen = makeScreen('upgrades', {
  html(a) {
    if (!Prefs.progress.hints.board) { Prefs.progress.hints.board = true; Prefs.save(); }      // the badge on the way here need not jump any more
    const p = Prefs.progress, free = Progress.starsFree(p), day = Math.min(30, Progress.nextDay(p));
    const tabs = [['hero', tr('Hero')], ['teachers', tr('Teachers')], ['school', tr('School')], ['bought', tr('Bought')]];
    const all = Object.values(UPGRADES);
    const teacherOf = (u) => (u.tab === 'teachers' ? u.id.replace(/\d$/, '') : null);
    // teachers whose day has not come are not shown (docs/game-ui.md rule 3)
    const visible = (u) => { const t = teacherOf(u); return !t || !TEACHERS[t] || TEACHERS[t].opens <= day; };
    const can = (u) => !Progress.has(p, u.id) && Progress.canBuy(p, u.id).ok;
    const ready = (tab) => all.some((u) => u.tab === tab && visible(u) && can(u));
    if (!a.tab) a.tab = (tabs.find(([t]) => ready(t)) || tabs[0])[0];
    const list = all.filter((u) => visible(u) && (a.tab === 'bought' ? Progress.has(p, u.id) : u.tab === a.tab && !Progress.has(p, u.id)));
    const pic = (u) => teacherOf(u) || u.id;
    const noteOf = (u, i) => {
      const r = Progress.canBuy(p, u.id), own = Progress.has(p, u.id), t = teacherOf(u);
      return '<div class="note pin ' + ['yellow', 'mint', 'pink', 'sky'][i % 4] + (r.ok || own ? '' : ' dim') + '">' + Dom.art(pic(u), 2.7) + '<div class="nt"><b>' + (t && TEACHERS[t] ? '<small>' + Dom.text(TEACHERS[t].name) + '</small>' : '') + Dom.text(u.name) + '</b><p>' + Dom.text(u.desc) + '</p></div>' +
        (own ? '<span class="owned">✔</span>' : r.ok ? Dom.btn('buy', '★ ' + u.stars, { cls: 'go', arg: u.id, spend: true, title: tr('Buy: {name}', { name: tr(u.name) }) })
          : '<span class="price short">★ ' + u.stars + '<small>' + Dom.esc(tr(r.why, r.params)) + '</small></span>') + '</div>';
    };
    const waits = (u) => a.tab !== 'bought' && u.needs && !Progress.has(p, u.needs);
    const open = list.filter((u) => !waits(u)).sort((x, y) => can(y) - can(x)), later = list.filter(waits);
    const coming = a.tab === 'teachers' ? Object.values(TEACHERS).filter((t) => t.opens > day).sort((x, y) => x.opens - y.opens)[0] : null;
    return '<div class="topBar">' + Dom.btn('back', '←', { cls: 'soft icon', title: tr('Back'), def: true }) + '<h2>' + tr('Upgrades') + '</h2><span class="freeStars"><b>★ ' + free + '</b> ' + tr('to spend') + '</span>' +
        (Object.keys(p.upgrades).some((k) => p.upgrades[k]) ? Dom.btn('reset', '↺ ' + tr('Take all stars back'), { cls: 'soft' }) : '') + '</div>' +
      '<div class="tabs">' + tabs.map(([t, n]) => Dom.btn('tab', n + (ready(t) ? '<i class="dot"></i>' : ''), { arg: t, pressed: t === a.tab, cls: 'tab' })).join('') + '</div>' +
      '<div class="cork scroll"><div class="notes">' + open.map(noteOf).join('') + '</div>' +
        (list.length ? '' : '<p class="empty">' + (a.tab === 'bought' ? tr('Nothing yet. Win days with more stars!') : a.tab === 'teachers' && !Object.values(TEACHERS).some((t) => t.opens <= day) ? tr('The teachers are still marking tests. They will come.') : tr('Everything here is yours!')) + '</p>') +
        '<div class="laters">' + later.map((u) => '<p class="later">' + tr('{name}: after {what}', { name: '<b>' + Dom.text(u.name) + '</b>', what: Dom.text((UPGRADES[u.needs] || {}).name) }) + '</p>').join('') +
        (coming ? '<p class="later">' + tr('{name}: from day {day}', { name: '<b>' + Dom.text(coming.name) + '</b>', day: coming.opens }) + '</p>' : '') + '</div></div>';
  },
  acts: {
    back() { const a = UpgradesScreen.args; if (a.from === 'briefing') Flow.toBriefing(a.day); else Flow.toCalendar(); },
    tab(b) { UpgradesScreen.args.tab = b.dataset.arg; UpgradesScreen.refresh(true); },
    buy(b) {
      const p = Prefs.progress;
      if (Notify.why(Progress.canBuy(p, b.dataset.arg))) return;
      Progress.buy(p, b.dataset.arg); Prefs.save();
      UiSounds.play('buy');
      UpgradesScreen.refresh();
    },
    reset() { Progress.reset(Prefs.progress); Prefs.save(); UpgradesScreen.args.tab = null; UpgradesScreen.refresh(true); }
  },
  back: 'back'
});
