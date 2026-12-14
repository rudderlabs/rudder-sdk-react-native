'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const workspaceRoot = path.resolve(__dirname, '../..');
const workspaceNodeModules = path.join(workspaceRoot, 'node_modules');
const appNodeModules = path.join(workspaceRoot, 'apps', 'example', 'node_modules');

if (!fs.existsSync(workspaceNodeModules)) {
  throw new Error(`Cannot find ${workspaceNodeModules}`);
}

try {
  fs.lstatSync(appNodeModules);
  fs.rmSync(appNodeModules, { recursive: true, force: true });
} catch (error) {
  if (error.code !== 'ENOENT') {
    throw error;
  }
}

const symlinkType = os.platform() === 'win32' ? 'junction' : 'dir';
fs.symlinkSync(workspaceNodeModules, appNodeModules, symlinkType);
