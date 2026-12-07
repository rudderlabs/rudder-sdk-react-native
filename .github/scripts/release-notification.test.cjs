const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const YAML = require('yaml');

const workflows = path.resolve(__dirname, '../workflows');
const workflow = YAML.parse(fs.readFileSync(path.join(workflows, 'deploy-npm.yml'), 'utf8'));
const testSteps = workflow.jobs.test.steps;
const steps = workflow.jobs['deploy-npm'].steps;
const publish = steps.find((step) => step.name === 'Build and publish changed packages');
const verify = steps.find((step) => step.id === 'verify');
const prepare = steps.find((step) => step.name === 'Prepare release notification');
const send = steps.find((step) => step.with?.method === 'chat.postMessage');

function fixture(t, versions, missing = '') {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-notification-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const bin = path.join(cwd, 'bin');
  fs.mkdirSync(bin);
  versions.forEach((version, index) => {
    const dir = path.join(cwd, 'libs', `package-${index}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify({ targets: { deploy: {} } }));
    fs.writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: `@rudderstack/package-${index}`, version }),
    );
  });
  // No registry calls, publishing, or Slack messages occur in these tests.
  fs.writeFileSync(path.join(bin, 'git'), '#!/bin/bash\nprintf \'{"version":"1.0.0"}\\n\'\n', {
    mode: 0o755,
  });
  fs.writeFileSync(
    path.join(bin, 'npm'),
    '#!/bin/bash\n[[ "$1" == view && "$3" == version ]] || exit 2\n[[ "$2" != "$MISSING_PACKAGE" ]]\n',
    { mode: 0o755 },
  );
  const output = path.join(cwd, 'output');
  const env = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    RUNNER_TEMP: cwd,
    GITHUB_OUTPUT: output,
    PREVIOUS_TAG: 'v2.45.0',
    MISSING_PACKAGE: missing,
    SLACK_CHANNEL_ID: 'test-channel',
    RELEASE_URL: 'https://github.com/rudderlabs/rudder-sdk-react-native/releases/tag/v2.46.0',
  };
  const run = (step) =>
    spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', step.run], {
      cwd,
      env,
      encoding: 'utf8',
    });
  return {
    run,
    output: () => (fs.existsSync(output) ? fs.readFileSync(output, 'utf8') : ''),
    payload: () => JSON.parse(fs.readFileSync(path.join(cwd, 'release-notification.json'), 'utf8')),
  };
}

test('one notification follows verification and requires changed packages', () => {
  assert.ok(steps.indexOf(verify) < steps.indexOf(prepare));
  assert.ok(steps.indexOf(prepare) < steps.indexOf(send));
  assert.equal(verify['continue-on-error'], undefined);
  assert.equal(prepare.if, "steps.verify.outputs.has_packages == 'true'");
  assert.equal(send.if, prepare.if);
  assert.equal(send.with['payload-file-path'], '${{ runner.temp }}/release-notification.json');
  assert.equal(send.with['payload-templated'], undefined);
  const notifications = Object.values(workflow.jobs)
    .flatMap((job) => job.steps || [])
    .filter((step) => step.with?.method === 'chat.postMessage');
  assert.equal(notifications.length, 1);
});

for (const versions of [['3.2.1'], ['3.2.1', '1.2.0', '1.0.0']]) {
  test(`lists actual versions and direct links for ${versions.length} candidate packages`, (t) => {
    const f = fixture(t, versions);
    assert.equal(f.run(verify).status, 0);
    assert.equal(f.output(), 'has_packages=true\n');
    assert.equal(f.run(prepare).status, 0);
    const payload = f.payload();
    assert.equal(payload.channel, 'test-channel');
    assert.equal(payload.unfurl_links, false);
    versions.forEach((version, index) => {
      if (version === '1.0.0') {
        assert.ok(!payload.text.includes(`package-${index}`));
      } else {
        assert.ok(
          payload.text.includes(
            `<https://www.npmjs.com/package/@rudderstack/package-${index}/v/${version}|@rudderstack/package-${index} ${version}>`,
          ),
        );
      }
    });
    assert.ok(payload.text.includes('/releases/tag/v2.46.0|Release notes>'));
    assert.ok(!payload.text.includes('monorepo'));
  });
}

test('no changed packages produces no notification output', (t) => {
  const f = fixture(t, ['1.0.0']);
  assert.equal(f.run(verify).status, 0);
  assert.equal(f.output(), '');
});

test('one unavailable package fails verification and suppresses success output', (t) => {
  const f = fixture(t, ['3.2.1', '1.2.0'], '@rudderstack/package-1@1.2.0');
  assert.equal(f.run(verify).status, 1);
  assert.equal(f.output(), '');
});

test('verification includes already-published packages and resets its message on rerun', (t) => {
  const f = fixture(t, ['3.2.1']);
  assert.equal(f.run(verify).status, 0);
  assert.equal(f.run(verify).status, 0);
  assert.equal(f.run(prepare).status, 0);
  assert.equal(f.payload().text.match(/• /g).length, 1);
});

test('test and deploy jobs check out the exact release commit SHA', () => {
  const testCheckout = testSteps.find((step) => step.uses?.startsWith('actions/checkout@'));
  const deployCheckout = steps.find((step) => step.uses?.startsWith('actions/checkout@'));
  assert.equal(workflow.jobs['deploy-npm'].needs, 'test');
  assert.equal(testCheckout.with.ref, '${{ github.sha }}');
  assert.equal(deployCheckout.with.ref, '${{ github.sha }}');
});

test('recovery release publishes and notifies unpublished package unchanged since failed tag', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-recovery-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const bin = path.join(cwd, 'bin');
  const registryFile = path.join(cwd, 'registry.txt');
  const deployedFile = path.join(cwd, 'deployed.txt');
  fs.mkdirSync(bin);
  // package-2 is already live on npm at 1.0.0; package-0 (3.2.1) and package-1 (1.3.0) are not yet published.
  fs.writeFileSync(registryFile, '@rudderstack/package-2@1.0.0\n');
  fs.writeFileSync(deployedFile, '');

  const packages = [
    {
      name: '@rudderstack/package-0',
      projectName: 'package-0',
      previous: '3.2.0',
      current: '3.2.1',
    },
    {
      name: '@rudderstack/package-1',
      projectName: 'package-1',
      previous: '1.3.0',
      current: '1.3.0',
    },
    {
      name: '@rudderstack/package-2',
      projectName: 'package-2',
      previous: '1.0.0',
      current: '1.0.0',
    },
  ];
  packages.forEach((pkg, index) => {
    const dir = path.join(cwd, 'libs', `package-${index}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'project.json'),
      JSON.stringify({ name: pkg.projectName, targets: { deploy: {} } }),
    );
    fs.writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: pkg.name, version: pkg.current }),
    );
  });

  // Simulate git show PREVIOUS_TAG:<package.json> returning the failed release tag's versions.
  fs.writeFileSync(
    path.join(bin, 'git'),
    `#!/bin/bash
case "$2" in
  *package-0/package.json) printf '{"version":"3.2.0"}\\n' ;;
  *package-1/package.json) printf '{"version":"1.3.0"}\\n' ;;
  *package-2/package.json) printf '{"version":"1.0.0"}\\n' ;;
  *) exit 1 ;;
esac
`,
    { mode: 0o755 },
  );
  fs.writeFileSync(
    path.join(bin, 'npm'),
    `#!/bin/bash
[[ "$1" == view && "$3" == version ]] || exit 2
grep -Fxq "$2" "${registryFile}"
`,
    { mode: 0o755 },
  );
  fs.writeFileSync(
    path.join(bin, 'npx'),
    `#!/bin/bash
[[ "$1" == nx && "$2" == run ]] || exit 2
project="\${3%:deploy}"
echo "$project" >> "${deployedFile}"
pkg_json="libs/$project/package.json"
name=$(node -p "require('./$pkg_json').name")
version=$(node -p "require('./$pkg_json').version")
echo "$name@$version" >> "${registryFile}"
`,
    { mode: 0o755 },
  );

  const output = path.join(cwd, 'output');
  const env = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    RUNNER_TEMP: cwd,
    GITHUB_OUTPUT: output,
    CURRENT_TAG: 'v2.46.1',
    PREVIOUS_TAG: 'v2.46.0',
    SLACK_CHANNEL_ID: 'test-channel',
    RELEASE_URL: 'https://github.com/rudderlabs/rudder-sdk-react-native/releases/tag/v2.46.1',
  };
  const run = (step) =>
    spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', step.run], {
      cwd,
      env,
      encoding: 'utf8',
    });

  // Verification fails if an unchanged package from the failed tag is still missing from npm.
  assert.equal(run(verify).status, 1);

  // Publishing deploys both package-0 (bumped) and package-1 (unchanged since failed tag, missing from npm),
  // while skipping package-2 (already live on npm).
  const pubResult = run(publish);
  assert.equal(pubResult.status, 0, pubResult.stderr);
  assert.deepEqual(fs.readFileSync(deployedFile, 'utf8').trim().split('\n'), [
    'package-0',
    'package-1',
  ]);

  // Verification and notification now succeed and include both newly published packages.
  assert.equal(run(verify).status, 0);
  assert.equal(fs.readFileSync(output, 'utf8'), 'has_packages=true\n');
  assert.equal(run(prepare).status, 0);
  const payload = JSON.parse(fs.readFileSync(path.join(cwd, 'release-notification.json'), 'utf8'));
  assert.ok(payload.text.includes('@rudderstack/package-0 3.2.1'));
  assert.ok(payload.text.includes('@rudderstack/package-1 1.3.0'));
  assert.ok(!payload.text.includes('@rudderstack/package-2'));
});
