#!/usr/bin/env node
'use strict';

// Starglass — the only way to run a test, a bot or a browser (the owner's limits): ties itself and all its children to
// 4 logical CPUs (mask F0: the same four for every agent, so all tests together never take more) at below-normal
// priority, and starts Chrome muted. The exit code is the script's.
//   node starglass/tools/t.js <script.js> [args…]

const { spawnSync, execFileSync } = require('child_process');
const os = require('os'), path = require('path');
if (process.argv.length < 3) { console.error('usage: node starglass/tools/t.js <script.js> [args]'); process.exit(2); }
if (process.platform === 'win32') {
  try {
    execFileSync('powershell', ['-NoProfile', '-Command', '(Get-Process -Id ' + process.pid + ').ProcessorAffinity = 0xF0'], { stdio: 'pipe' });
  } catch (e) { console.error('could not limit the CPUs: ' + e.message); process.exit(3); }
}
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const r = spawnSync(process.execPath, ['--require', path.join(__dirname, 'mute-chrome.js'), ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);
