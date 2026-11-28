'use strict';

// Dev Life — core/update.js: picks up a new deploy in a page left open and registers the offline worker
// (docs/pwa.md). Owner: the integrator; the real file is copied from assets/update.js in session 7 (the release),
// together with sw.js. Until then a no-op with the same API, so game.js already calls it.
//
//   AppUpdate.watch(() => <idle>)   idle: true only on the start screen, never during a life

const AppUpdate = {
  watch() { /* session 7 */ }
};
