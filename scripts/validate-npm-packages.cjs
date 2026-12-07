#!/usr/bin/env node
'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ENTRY_POINT_FIELDS = ['main', 'module', 'react-native', 'types', 'typings'];

function resolveNpmCli() {
  if (process.env.npm_execpath && fs.existsSync(process.env.npm_execpath)) {
    return process.env.npm_execpath;
  }
  return fs.realpathSync(path.join(path.dirname(process.execPath), 'npm'));
}

function resolveNxCli(repoRoot) {
  return fs.realpathSync(path.join(repoRoot, 'node_modules', '.bin', 'nx'));
}

function findDeployableProjects(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findDeployableProjects(fullPath));
    } else if (entry.name === 'project.json') {
      const config = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const distFolderPath = config?.targets?.deploy?.options?.distFolderPath;
      if (distFolderPath) {
        results.push({ projectFile: fullPath, distFolderPath });
      }
    }
  }
  return results.sort((a, b) => a.projectFile.localeCompare(b.projectFile));
}

function validatePackageTarball(repoRoot, distFolderPath, npmCliPath) {
  const distDir = path.join(repoRoot, distFolderPath);
  console.log(`Validating npm package tarball in ${distFolderPath}`);

  const packageJsonPath = path.join(distDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

  const packOutput = execFileSync(process.execPath, [npmCliPath, 'pack', '--dry-run', '--json'], {
    cwd: distDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const packs = JSON.parse(packOutput);
  if (!Array.isArray(packs) || packs.length !== 1 || !Array.isArray(packs[0]?.files)) {
    throw new Error(`Expected 1 pack result for ${distDir}, got ${packs?.length}`);
  }

  const files = new Set(packs[0].files.map((entry) => entry.path));
  const missing = [];

  if (!files.has('package.json')) {
    missing.push('package.json');
  }

  for (const field of ENTRY_POINT_FIELDS) {
    if (typeof pkg[field] === 'string' && pkg[field].length > 0) {
      const normalized = pkg[field].replace(/^\.\//, '');
      if (!files.has(normalized)) {
        missing.push(`${field}:${normalized}`);
      }
    }
  }

  if (![...files].some((file) => file.endsWith('.podspec'))) {
    missing.push('*.podspec');
  }

  if (!files.has('android/build.gradle')) {
    missing.push('android/build.gradle');
  }

  if (missing.length > 0) {
    throw new Error(
      `Tarball for ${pkg.name} (${distFolderPath}) is missing required files: ${missing.join(
        ', ',
      )}`,
    );
  }

  console.log(`Validated ${pkg.name}@${pkg.version}: ${files.size} files`);
}

function main() {
  const repoRoot = path.resolve(__dirname, '..');
  const distLibsDir = path.join(repoRoot, 'dist', 'libs');
  const libsDir = path.join(repoRoot, 'libs');
  const npmCliPath = resolveNpmCli();
  const nxCliPath = resolveNxCli(repoRoot);

  fs.rmSync(distLibsDir, { recursive: true, force: true });

  execFileSync(
    process.execPath,
    [nxCliPath, 'run-many', '--target=build', '--parallel=1', '--exclude=example'],
    {
      cwd: repoRoot,
      stdio: 'inherit',
    },
  );

  const projects = findDeployableProjects(libsDir);
  if (projects.length === 0) {
    throw new Error('No deployable library projects found under libs/.');
  }

  for (const { distFolderPath } of projects) {
    validatePackageTarball(repoRoot, distFolderPath, npmCliPath);
  }
}

main();
