'use strict';

// School Defence — small helpers of the page: math, a frame limiter, the scale of a canvas on this device. All inside
// one object, so that no name meets one of sim/ or art/. Used by ui/, render/ and game.js.

const Util = {
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
  lerp(a, b, t) { return a + (b - a) * t; },
  // the pixel ratio of a canvas: the device's, at most 2, and never more than about 2560 × 1440 pixels in all
  canvasScale(w, h, maxPixels = 2560 * 1440) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return Math.min(dpr, Math.sqrt(maxPixels / Math.max(1, w * h)));
  },
  // for requestAnimationFrame: on a 120 / 144 Hz screen it skips frames to hold about `fps`
  frameLimiter(fps = 60) {
    const step = 1000 / fps;
    let next = 0;
    return (now) => {
      if (now < next - 2) return false;
      next = Math.max(next + step, now);
      return true;
    };
  }
};
