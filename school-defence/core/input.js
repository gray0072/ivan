'use strict';

// School Defence — fullscreen on phones and the keys. Keys go by their place (e.code), so a Russian layout works.
// game.js fills Input.key(e): it gets every key press outside a text field. The taps on the yard are in ui/field.js.

const isCoarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

// asked for by every button that starts a day; an iPhone has no fullscreen for a page and plays windowed
function enterFullscreen() {
  if (!isCoarsePointer) return;
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  const landscape = () => {
    try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed */ }
  };
  try {
    const p = req.call(el, { navigationUI: 'hide' });
    if (p && p.then) p.then(landscape, () => {});
  } catch (e) { /* unsupported: the game still works windowed */ }
}

const Input = {
  key: null,
  inText(e) { return !!e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'); }
};
window.addEventListener('keydown', (e) => {
  if (e.isComposing || (Input.inText(e) && e.code !== 'Enter' && e.code !== 'NumpadEnter' && e.code !== 'Escape')) return;
  if (Input.key) Input.key(e);
});
// a button that was just clicked keeps the focus, and the browser presses it again when Space is let go: never here
window.addEventListener('keyup', (e) => { if (e.code === 'Space' && !Input.inText(e)) e.preventDefault(); });
// no zoom and no page scroll with two fingers
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
