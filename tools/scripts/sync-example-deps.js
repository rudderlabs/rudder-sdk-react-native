'use strict';

const fs = require('node:fs');
const path = require('node:path');

const workspaceRoot = path.resolve(__dirname, '../..');
const rootPkgPath = path.join(workspaceRoot, 'package.json');
const examplePkgPath = path.join(workspaceRoot, 'apps', 'example', 'package.json');

const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'));
const examplePkg = JSON.parse(fs.readFileSync(examplePkgPath, 'utf8'));

const exampleDeps = examplePkg.dependencies || {};
const exampleDevDeps = examplePkg.devDependencies || {};
const added = [];

for (const [dep, version] of Object.entries(rootPkg.dependencies || {})) {
  if (typeof version === 'string' && /^file:(\.\/)?libs\//.test(version)) {
    if (!exampleDeps[dep] && !exampleDevDeps[dep]) {
      exampleDeps[dep] = '*';
      added.push(dep);
    }
  }
}

if (added.length > 0) {
  examplePkg.dependencies = exampleDeps;
  fs.writeFileSync(examplePkgPath, `${JSON.stringify(examplePkg, null, 2)}\n`);
  console.log(`Added dependencies to apps/example/package.json: ${added.join(', ')}`);
} else {
  console.log("Dependencies for 'example' are up to date! No changes made.");
}
