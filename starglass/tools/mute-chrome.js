'use strict';

// Starglass — preloaded by tools/t.js: every Chrome a test starts is muted (the owner's rule: tests make no sound),
// without a change of the repo's shared tools/cdp.js.
const cp = require('child_process'), spawn = cp.spawn;
cp.spawn = function (cmd, args, opts) {
  if (Array.isArray(args) && args.some((a) => /^--headless/.test(a)) && !args.includes('--mute-audio')) args = ['--mute-audio', ...args];
  return spawn.call(this, cmd, args, opts);
};
