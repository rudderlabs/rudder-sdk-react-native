'use strict';

const { execFileSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');

if (os.platform() !== 'darwin') {
  console.log('Skipping pod install: CocoaPods is only supported on macOS.');
  process.exit(0);
}

const iosDir = path.resolve(__dirname, '../../apps/example/ios');
execFileSync('pod', ['install'], { cwd: iosDir, stdio: 'inherit' });
