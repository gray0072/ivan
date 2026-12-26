'use strict';

// Kingdoms of Life — the cloud save on the screen (core/cloud.js, spec/cloud-save.md): on the start screen's top bar a small
// button — Google's sign-in, or the state of the sync — that opens the window `account` (the state, the e-mail, Sign out),
// and under the title, in place of the tagline, a row that shows only when there is something to decide or to know: the
// cloud's copy could not be loaded (Try again / Play with the progress on this device), the session is gone, a sign-in did
// not finish. Used by ui/start.js (build) and game.js (Cloud.onChange).

// Google's "G", on the sign-in button
const GOOGLE_G_SVG = '<svg class="gLogo" viewBox="0 0 48 48" aria-hidden="true">' +
  '<path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/>' +
  '<path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4 6.8-10 6.8-17.3z"/>' +
  '<path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6.1z"/>' +
  '<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

const AccountUI = (() => {
  const TEXT = { syncing: 'Syncing…', synced: 'Synced', error: 'Sync failed — it tries again later',
    local: 'Playing with the progress on this device — it syncs once the network is back', signedOut: 'Signed out — sign in again to sync',
    loadFailed: "Couldn't load your cloud progress" };
  const btn = (act, text, cls) => '<button class="btn small' + (cls || '') + '" data-act="' + act + '">' + text + '</button>';
  const signIn = () => btn('cloudIn', GOOGLE_G_SVG + tr('Sign in with Google'), ' cloudIn');
  const choice = () => btn('cloudRetry', tr('Try again')) + btn('cloudLocal', tr('Play with the progress on this device'));
  const stateHtml = (st) => '<span class="cloudState ' + st + '">' + tr(TEXT[st]) + '</span>';
  const notice = () => Cloud.notice ? '<span class="warn">' + (Cloud.notice === 'offline' ? tr('No network — sign in once you are online.') : tr('The sign-in did not finish — try again.')) + '</span>' : '';
  const ACTS = {
    cloudIn: () => Cloud.signIn(), cloudRetry: () => Cloud.retry(), cloudLocal: () => Cloud.playLocal(),
    cloudOut: () => Cloud.signOut()
  };

  UI.views.account = () => {
    const st = Cloud.status;
    let html = '<h2>' + tr('Play on any device') + '</h2><p>' + tr('Sign in with Google and your saved games, stars and atlas are kept in the cloud: start on the phone, go on at the computer.') + '</p>';
    if (st === 'off') html += '<div class="decide">' + signIn() + '</div>';
    else {
      html += '<div class="decide">' + stateHtml(st) + (Cloud.email && st !== 'signedOut' ? '<span class="grey">' + esc(Cloud.email) + '</span>' : '') + '</div><div class="decide">' +
        (st === 'signedOut' ? signIn() : (st === 'loadFailed' ? choice() : '') + btn('cloudOut', tr('Sign out'))) + '</div>';
      if (st !== 'signedOut') html += '<p class="grey">' + tr('After you sign out the games stay on this device.') + '</p>';
    }
    if (notice()) html += '<p>' + notice() + '</p>';
    return { html, actions: ACTS };
  };

  // the start screen's button and row, drawn again on every change
  function render() {
    const b = document.getElementById('cloudBtn'), row = document.getElementById('cloudRow'), tag = document.getElementById('tagline');
    if (!b) return;
    const st = Cloud.status, off = st === 'unavailable';
    b.hidden = off;
    if (!off) b.innerHTML = GOOGLE_G_SVG + (st === 'off' || st === 'signedOut' ? '<span>' + tr('Sign in') + '</span>' : '<span class="cloudState ' + st + '">' + (st === 'synced' ? tr('Synced') : st === 'syncing' ? tr('Syncing…') : tr('Not synced')) + '</span>');
    const say = !off && (st === 'loadFailed' ? stateHtml(st) + choice() : st === 'signedOut' ? stateHtml(st) : '') + (off ? '' : notice());
    row.hidden = !say; tag.hidden = !!say;
    row.innerHTML = say || '';
    if (UI.name === 'account') UI.refresh();
  }
  function wire() {
    document.getElementById('cloudBtn').addEventListener('click', () => { if (Cloud.status === 'off') Cloud.signIn(); else UI.open('account'); });
    document.getElementById('cloudRow').addEventListener('click', (e) => { const x = e.target.closest('[data-act]'); if (x && ACTS[x.dataset.act]) ACTS[x.dataset.act](); });
  }
  return { render, wire };
})();
