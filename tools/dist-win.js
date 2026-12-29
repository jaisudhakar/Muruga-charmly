'use strict';
// The NSIS installer has to run a Windows program while it builds. On Linux that needs a complete
// Wine (32-bit included), so there we build the portable .exe and a zip, which need no Wine.
const { spawnSync } = require('node:child_process');

const targets = process.platform === 'win32' ? ['nsis', 'portable'] : ['portable', 'zip'];
const cli = require.resolve('electron-builder/cli.js');
const run = spawnSync(process.execPath, [cli, '--win', ...targets, '--publish', 'never'], { stdio: 'inherit' });
process.exit(run.status ?? 1);
