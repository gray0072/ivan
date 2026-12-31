'use strict';

// Starglass — the treaty with the Rootfolk and the tasks on the screen: a small panel over the map that is always there in a mission with
// groves (it folds to a chip: the count and the nearest date), the window with every step and grove, the list of tasks with "Show".
// The rules are sim/treaty.js, sim/quests.js and, for the river warden's task, sim/wayside.js. Used by ui/hud.js, ui/dialogs.js.
//   TreatyPanel.html() → what stands in .treaty, '' without a treaty · fold() · UiTasks.list() → [{ title, who, todo, text, state, x, y }]
// x, y of a task = where its next act is done (null: nobody has seen the place yet, `todo` says where to look)

const UiTasks = {
  list() {
    const out = Quests.list().map((q) => {
      const Q = Quests.all()[q.id], open = q.state === 'taken', at = q.state === 'ready' ? q : open ? this.known(G.objects[Q.aim.obj]) : null;
      return { ...q, title: tr(q.title), who: tr(q.who), x: at ? at.x : null, y: at ? at.y : null, todo: open ? tr(Q.text.todo, UiParts.trParams(Quests.figures(q.id))) : '',
        text: q.state === 'done' ? tr('Done.') : q.state === 'late' ? tr('Too late.') : q.state === 'ready' ? tr('Ready: go and tell.') : [q.of > 1 ? tr('{n} of {all}', { n: q.n, all: q.of }) : '', q.left === null ? '' : tr('{n} day left|{n} days left', { n: q.left })].filter(Boolean).join(' · ') };
    });
    // the river warden asks for ice posts (mission 2)
    for (const o of Object.values(G.objects)) {
      const q = o.t === 'lodge' && G.quests[o.id];
      if (!q || !q.told && !q.done && !q.n) continue;
      const ready = !q.done && q.n >= q.need, at = ready ? o : q.done ? null : this.known(this.post());
      out.push({ id: o.id, who: tr(OBJECT_RULES.lodge.name), title: tr('Read the ice posts'), state: q.done ? 'done' : ready ? 'ready' : 'taken', x: at ? at.x : null, y: at ? at.y : null, todo: q.done || ready ? '' : tr('They are striped and stand by the water. When they are read, the river warden comes with you.'), text: q.done ? tr('Done.') : ready ? tr('Ready: go and tell.') : tr('{n} of {all}', { n: q.n, all: q.need }) });
    }
    const order = { ready: 0, taken: 1, done: 2, late: 3 };
    return out.sort((a, b) => order[a.state] - order[b.state]);
  },
  // where the act of a task is done, when the player has seen the place; the nearest ice post nobody has read for him
  known: (o) => (o && Fog.knows('you', o) ? o : null),
  post() { const h = Play.hero() || Play.home()[0]; return h && Object.values(G.objects).filter((o) => o.t === 'post' && !(o.by || []).includes('you') && this.known(o)).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; },
  open() { return this.list().filter((q) => q.state === 'taken' || q.state === 'ready'); }
};

const TreatyPanel = {
  get folded() { const f = Settings.get('treatyFolded'); return f === undefined ? innerHeight < 480 : f; },
  fold() { Settings.set('treatyFolded', !this.folded); },
  // a little tree for each grove: it stands, only a stump is left, saplings, and a paper of the Regent
  pip(g) {
    const top = { stands: '<path d="M8 1 13 8h-2l3 5H2l3-5H3z" fill="#7fc08a"/><path d="M7 13h2v3H7z" fill="#a9724c"/>', felled: '<path d="M4 12h8l1 4H3z" fill="#8a5a3c"/><ellipse cx="8" cy="12" rx="4" ry="1.400" fill="#e2b483"/>', young: '<path d="M8 16V8M8 11C5 11 4 9 4 7c2 0 4 1 4 4zM8 10c3 0 4-2 4-4-2 0-4 1-4 4z" stroke="#a6e3b0" fill="#a6e3b0"/>' }[g.state];
    return '<svg class="pip ' + g.state + '" viewBox="0 0 16 17" aria-hidden="true">' + top + (g.fallsIn === null || g.fallsIn === undefined ? '' : '<path d="M10 0h6v7h-6z" fill="#e8e4ee"/><circle cx="13" cy="5" r="1.500" fill="#c04650"/>') + '</svg>';
  },
  name: (g) => (g.known ? tr(g.name) : tr('A grove nobody has seen yet')),
  days: (n) => tr('axes in {n} day|axes in {n} days', { n }),
  // the notices, the nearest first
  threats: (S) => S.groves.filter((g) => g.state === 'stands' && g.fallsIn !== null && g.fallsIn !== undefined).sort((a, b) => a.fallsIn - b.fallsIn),
  html() {
    if (!Treaty.on()) return '';
    const S = Treaty.state(), T = this.threats(S), tasks = UiTasks.open().length, count = '<b>' + esc(tr('{n} of {all}', { n: S.standing, all: S.all })) + '</b>';
    if (this.folded) return '<button type="button" class="chip' + (T.length ? ' alarm' : '') + '" data-hud="treatyFold" aria-label="' + esc(tr('The treaty: {n} of {all} groves stand', { n: S.standing, all: S.all })) + '">' + this.pip({ state: 'stands' }) + count + (T.length ? '<span>' + esc(this.days(T[0].fallsIn)) + '</span>' : '') + '</button>';
    const now = S.steps.filter((s) => s.open).pop();
    return '<div class="head"><button type="button" class="row" data-hud="treaty"><span>' + esc(tr('The treaty')) + '</span>' + count + '</button><button type="button" class="round" data-hud="treatyFold" aria-label="' + esc(tr('Fold')) + '">' + UiParts.icon('fold') + '</button></div>' +
      '<div class="pips">' + S.groves.map((g) => this.pip(g)).join('') + '</div>' +
      T.map((g) => '<div class="threat"><p><b>' + esc(this.name(g)) + '</b> ' + esc(this.days(g.fallsIn)) + '</p>' + (g.known ? '<button type="button" class="btn" data-hud="place" data-id="' + g.id + '">' + esc(tr('Show')) + '</button>' : '') + '</div>').join('') +
      '<p class="more"><small>' + esc(tr('Now')) + '</small> ' + esc(now ? tr(now.gives) : tr('The Rootfolk keep their doors shut.')) + '</p>' +
      (S.next ? '<p' + (T.length > 1 ? ' class="more"' : '') + '><small>' + esc(tr('With {n}', { n: S.next.at })) + '</small> ' + esc(tr(S.next.gives)) + '</p>' : '') +
      (now ? '<p class="more less"><small>' + esc(tr('With {n}', { n: now.at - 1 })) + '</small> ' + esc(tr(now.loses)) + '</p>' : '') +
      (tasks ? '<button type="button" class="link" data-hud="tasks">' + esc(tr('Tasks: {n}', { n: tasks })) + '</button>' : '');
  }
};

UI.def('treaty', {
  title: () => { const S = Treaty.state(); return tr('The treaty: {n} of {all} groves stand', { n: S.standing, all: S.all }); },
  html() {
    const S = Treaty.state(), state = (g) => (g.fallsIn !== null && g.fallsIn !== undefined && g.state === 'stands' ? '<span class="why">' + esc(TreatyPanel.days(g.fallsIn)) + '</span>' : esc(g.state === 'felled' ? tr('only stumps') : g.state === 'young' ? tr('grows back in {n} day|grows back in {n} days', { n: g.ripeIn }) : g.watch ? tr('your watch stands here') : g.yours ? tr('your friend') : tr('stands, not greeted yet')));
    // the notices, then the groves he knows; those nobody has seen are one line and not a row each
    const T = TreatyPanel.threats(S), sorted = [...T, ...S.groves.filter((g) => !T.includes(g) && g.known)], hidden = S.groves.filter((g) => !T.includes(g) && !g.known);
    return '<div class="scroll" data-scroll="treaty">' + (sorted.length ? '<ul class="list">' : '') + sorted.map((g) => '<li>' + TreatyPanel.pip(g) + '<p><b>' + esc(TreatyPanel.name(g)) + '</b><small>' + state(g) + '</small>' + (g.holds && g.state === 'stands' ? '<small>' + esc(tr(g.holds)) + '</small>' : '') + '</p>' + (g.known ? UiParts.btn(esc(tr('Show')), 'show', { id: g.id }) : '') + '</li>').join('') + (sorted.length ? '</ul>' : '') +
      (hidden.length ? '<p class="unseen">' + hidden.map((g) => TreatyPanel.pip(g)).join('') + ' <span>' + esc(tr('Not found yet: {n}. Look for them in the wood.', { n: hidden.length })) + '</span></p>' : '') +
      '<h3>' + esc(tr('What the groves give')) + '</h3><table class="sheet steps">' + S.steps.map((s) => '<tr class="' + (s.open ? 'now' : '') + '"><td class="num">' + s.at + '</td><td>' + esc(tr(s.name)) + '<small>' + esc(tr(s.gives)) + '</small></td></tr>').join('') + '</table>' +
      '<p class="muted">' + esc(tr('Greet a grove, and you always see what happens round it. Leave a watch, and the Regent cannot hang a paper there. Stumps can be planted again.')) + '</p></div>' +
      '<div class="foot">' + (UiTasks.list().length ? UiParts.btn(esc(tr('Tasks')), 'tasks') : '') + UiParts.btn(esc(tr('Close')), 'close', { safe: true, cls: 'main' }) + '</div>';
  },
  on: { show(d) { const o = G.objects[d.id]; UI.clear(); if (o) Play.show(o); return false; }, tasks() { UI.open('tasks'); return false; } }
});

UI.def('tasks', {
  title: () => tr('Tasks'), cls: 'small',
  html() {
    const L = UiTasks.list();
    return (L.length ? '<ul class="list">' + L.map((q) => '<li class="' + q.state + '"><p><b>' + esc(q.title) + '</b><small>' + esc(q.who) + '</small>' + (q.todo ? '<span>' + esc(q.todo) + '</span> ' : '') + (q.text ? '<span class="' + (q.state === 'ready' ? 'odds easy' : 'left') + '">' + esc(q.text) + '</span>' : '') + '</p>' + (q.x !== null ? UiParts.btn(esc(tr('Show')), 'show', { data: { x: q.x, y: q.y }, cls: q.state === 'ready' ? 'main' : '' }) : '') + '</li>').join('') + '</ul>' : '<p>' + esc(tr('Nobody has asked you for anything yet.')) + '</p>') +
      '<p class="muted">' + esc(tr('A task can wait or be left alone: nobody is cross about it.')) + '</p><div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true, cls: 'main' }) + '</div>';
  },
  on: { show(d) { UI.clear(); Play.show({ x: +d.x, y: +d.y }); return false; } }
});
