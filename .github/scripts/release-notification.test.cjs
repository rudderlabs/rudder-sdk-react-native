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
const range = testSteps.find((step) => step.id === 'range');
const steps = workflow.jobs['deploy-npm'].steps;
const publish = steps.find((step) => step.name === 'Build and publish changed packages');
const verify = steps.find((step) => step.id === 'verify');
const prepare = steps.find((step) => step.name === 'Prepare release notification');
const send = steps.find((step) => step.with?.method === 'chat.postMessage');
const failureJob = workflow.jobs['notify-failure'];
const failureSteps = failureJob.steps;
const prepareFailure = failureSteps.find((step) => step.name === 'Prepare failure notification');
const sendFailure = failureSteps.find((step) => step.with?.method === 'chat.postMessage');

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
    `#!/bin/bash
[[ "$1" == view && "$3" == version ]] || exit 2
if [[ "$2" == "$MISSING_PACKAGE" ]]; then
  echo "npm error code E404" >&2
  exit 1
fi
printf '%s\\n' "\${2##*@}"
`,
    { mode: 0o755 },
  );
  const output = path.join(cwd, 'output');
  const env = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    RUNNER_TEMP: cwd,
    GITHUB_OUTPUT: output,
    PREVIOUS_TAG: 'v2.45.0',
    VERIFY_TIMEOUT_SECONDS: '0',
    VERIFY_POLL_INTERVAL_SECONDS: '1',
    MISSING_PACKAGE: missing,
    SLACK_CHANNEL_ID: 'test-channel',
    RELEASE_URL: 'https://github.com/rudderlabs/rudder-sdk-react-native/releases/tag/v2.46.0',
  };
  const run = (step, extraEnv = {}) =>
    spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', step.run], {
      cwd,
      env: { ...env, ...extraEnv },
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
  assert.equal(verify['timeout-minutes'], 15);
  assert.equal(verify.env.VERIFY_TIMEOUT_SECONDS, '600');
  assert.equal(verify.env.VERIFY_POLL_INTERVAL_SECONDS, '30');
  assert.equal(prepare.if, "steps.verify.outputs.has_packages == 'true'");
  assert.equal(send.if, prepare.if);
  assert.equal(send.with['payload-file-path'], '${{ runner.temp }}/release-notification.json');
  assert.equal(send.with['payload-templated'], undefined);
  const deployNotifications = steps.filter((step) => step.with?.method === 'chat.postMessage');
  assert.equal(deployNotifications.length, 1);
  assert.deepEqual(failureJob.needs, ['test', 'deploy-npm']);
  assert.match(failureJob.if, /failure\(\)/);
  assert.equal(
    sendFailure.with['payload-file-path'],
    '${{ runner.temp }}/failure-notification.json',
  );
});

test('failure notification reports unit test and deploy failures without link previews', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-failure-notification-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));

  for (const [testResult, expectedText] of [
    ['failure', 'Pre-publish checks failed (failure); nothing was published to npm.'],
    ['success', 'npm deployment or verification failed.'],
  ]) {
    const res = spawnSync(
      'bash',
      ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', prepareFailure.run],
      {
        cwd,
        env: {
          ...process.env,
          RUNNER_TEMP: cwd,
          SLACK_CHANNEL_ID: 'test-channel',
          RELEASE_TAG: 'v2.46.0',
          RELEASE_URL: 'https://github.com/rudderlabs/rudder-sdk-react-native/releases/tag/v2.46.0',
          RUN_URL: 'https://github.com/rudderlabs/rudder-sdk-react-native/actions/runs/12345',
          TEST_RESULT: testResult,
        },
        encoding: 'utf8',
      },
    );
    assert.equal(res.status, 0, res.stderr);
    const payload = JSON.parse(
      fs.readFileSync(path.join(cwd, 'failure-notification.json'), 'utf8'),
    );
    assert.equal(payload.channel, 'test-channel');
    assert.equal(payload.unfurl_links, false);
    assert.equal(payload.unfurl_media, false);
    assert.ok(payload.text.includes('v2.46.0'));
    assert.ok(payload.text.includes(expectedText));
    assert.ok(payload.text.includes('/actions/runs/12345|Workflow run>'));
  }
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

test('test and deploy jobs check out the exact release commit SHA and run unit tests', () => {
  const testCheckout = testSteps.find((step) => step.uses?.startsWith('actions/checkout@'));
  const deployCheckout = steps.find((step) => step.uses?.startsWith('actions/checkout@'));
  const unitTestStep = testSteps.find(
    (step) => typeof step.run === 'string' && /\bnpm run test:ci\b/.test(step.run),
  );
  assert.ok(unitTestStep, 'test job must run `npm run test:ci`');
  assert.equal(unitTestStep['continue-on-error'], undefined);
  assert.ok(testSteps.indexOf(unitTestStep) < testSteps.indexOf(range));
  assert.equal(workflow.jobs['deploy-npm'].needs, 'test');
  assert.equal(workflow.jobs.test.outputs.previous_tag, '${{ steps.range.outputs.previous }}');
  assert.equal(testCheckout.with.ref, '${{ github.sha }}');
  assert.equal(deployCheckout.with.ref, '${{ github.sha }}');
  assert.equal(publish.env.PREVIOUS_TAG, '${{ needs.test.outputs.previous_tag }}');
  assert.equal(verify.env.PREVIOUS_TAG, '${{ needs.test.outputs.previous_tag }}');
});

test('recovery release resolves last published tag and preserves announcement across fresh-runner retry', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-recovery-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const bin = path.join(cwd, 'bin');
  const registryFile = path.join(cwd, 'registry.txt');
  const deployedFile = path.join(cwd, 'deployed.txt');
  fs.mkdirSync(bin);
  // v2.45.0 packages are live on npm; v2.46.0 (failed tests) never reached npm.
  fs.writeFileSync(
    registryFile,
    [
      '@rudderstack/package-0@3.1.0',
      '@rudderstack/package-1@1.2.0',
      '@rudderstack/package-2@1.0.0',
    ].join('\n') + '\n',
  );
  fs.writeFileSync(deployedFile, '');

  const packages = [
    { name: '@rudderstack/package-0', projectName: 'sdk-project', current: '3.2.1' },
    { name: '@rudderstack/package-1', projectName: 'package-1', current: '1.3.0' },
    { name: '@rudderstack/package-2', projectName: 'package-2', current: '1.0.0' },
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

  fs.writeFileSync(
    path.join(bin, 'git'),
    `#!/bin/bash
if [[ "$1" == tag ]]; then
  [[ "$*" == *"--merged HEAD"* && "$*" == *"--sort=-version:refname"* ]] || exit 2
  printf 'v2.46.1\\nv2.46.0\\nv2.45.0\\n'
  exit 0
fi
if [[ "$1" == show ]]; then
  case "$2" in
    v2.46.0:libs/package-0/package.json) printf '{"name":"@rudderstack/package-0","version":"3.2.0"}\\n' ;;
    v2.46.0:libs/package-1/package.json) printf '{"name":"@rudderstack/package-1","version":"1.3.0"}\\n' ;;
    v2.46.0:libs/package-2/package.json) printf '{"name":"@rudderstack/package-2","version":"1.0.0"}\\n' ;;
    v2.45.0:libs/package-0/package.json) printf '{"name":"@rudderstack/package-0","version":"3.1.0"}\\n' ;;
    v2.45.0:libs/package-1/package.json) printf '{"name":"@rudderstack/package-1","version":"1.2.0"}\\n' ;;
    v2.45.0:libs/package-2/package.json) printf '{"name":"@rudderstack/package-2","version":"1.0.0"}\\n' ;;
    *) exit 1 ;;
  esac
  exit 0
fi
exit 2
`,
    { mode: 0o755 },
  );
  fs.writeFileSync(
    path.join(bin, 'npm'),
    `#!/bin/bash
[[ "$1" == view && "$3" == version ]] || exit 2
if [[ -n "$SIMULATE_NPM_ERROR" && ( -z "$SIMULATE_NPM_ERROR_SPEC" || "$2" == "$SIMULATE_NPM_ERROR_SPEC" ) ]]; then
  echo "npm error code $SIMULATE_NPM_ERROR" >&2
  exit 1
fi
if grep -Fxq "$2" "${registryFile}"; then
  printf '%s\\n' "\${2##*@}"
  exit 0
fi
echo "npm error code E404" >&2
exit 1
`,
    { mode: 0o755 },
  );
  fs.writeFileSync(
    path.join(bin, 'npx'),
    `#!/bin/bash
[[ "$1" == nx && "$2" == run && "$3" == *:deploy ]] || exit 2
project="\${3%:deploy}"
pkg_dir=$(node -e '
  const fs = require("node:fs");
  const path = require("node:path");
  for (const entry of fs.readdirSync("libs")) {
    const dir = path.join("libs", entry);
    const pj = path.join(dir, "project.json");
    if (fs.existsSync(pj) && JSON.parse(fs.readFileSync(pj, "utf8")).name === process.argv[1]) {
      console.log(dir);
      process.exit(0);
    }
  }
  process.exit(1);
' "$project")
echo "$project" >> "${deployedFile}"
pkg_json="$pkg_dir/package.json"
name=$(node -p "require('./$pkg_json').name")
version=$(node -p "require('./$pkg_json').version")
echo "$name@$version" >> "${registryFile}"
`,
    { mode: 0o755 },
  );

  const run = (step, extraEnv = {}) =>
    spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', step.run], {
      cwd,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        CURRENT_TAG: 'v2.46.1',
        SLACK_CHANNEL_ID: 'test-channel',
        RELEASE_URL: 'https://github.com/rudderlabs/rudder-sdk-react-native/releases/tag/v2.46.1',
        ...extraEnv,
      },
      encoding: 'utf8',
    });

  // 1. Resolve release range in test job skips unpublished v2.46.0 and selects v2.45.0.
  const rangeOutput = path.join(cwd, 'range-output');
  const rangeResult = run(range, { RUNNER_TEMP: cwd, GITHUB_OUTPUT: rangeOutput });
  assert.equal(rangeResult.status, 0, rangeResult.stderr);
  assert.equal(fs.readFileSync(rangeOutput, 'utf8').trim(), 'previous=v2.45.0');

  // 2. First attempt publishes sdk-project (package-0), then hits ECONNRESET on package-1 lookup.
  const attempt1Temp = fs.mkdtempSync(path.join(cwd, 'attempt1-'));
  const partialPub = run(publish, {
    RUNNER_TEMP: attempt1Temp,
    PREVIOUS_TAG: 'v2.45.0',
    SIMULATE_NPM_ERROR: 'ECONNRESET',
    SIMULATE_NPM_ERROR_SPEC: '@rudderstack/package-1@1.3.0',
  });
  assert.notEqual(partialPub.status, 0);
  assert.match(partialPub.stderr, /ECONNRESET/);
  assert.deepEqual(fs.readFileSync(deployedFile, 'utf8').trim().split('\n'), ['sdk-project']);

  // 3. Retry on a fresh runner skips already-published sdk-project and deploys only package-1.
  const attempt2Temp = fs.mkdtempSync(path.join(cwd, 'attempt2-'));
  const retryPub = run(publish, { RUNNER_TEMP: attempt2Temp, PREVIOUS_TAG: 'v2.45.0' });
  assert.equal(retryPub.status, 0, retryPub.stderr);
  assert.deepEqual(fs.readFileSync(deployedFile, 'utf8').trim().split('\n'), [
    'sdk-project',
    'package-1',
  ]);

  // 4. Simulate a verification failure, then retry on a fresh runner reusing the saved previous_tag.
  const failVerify = run(verify, {
    RUNNER_TEMP: attempt2Temp,
    GITHUB_OUTPUT: path.join(attempt2Temp, 'output'),
    PREVIOUS_TAG: 'v2.45.0',
    VERIFY_TIMEOUT_SECONDS: '0',
    SIMULATE_NPM_ERROR: 'E503',
  });
  assert.equal(failVerify.status, 1);
  assert.match(failVerify.stderr, /npm query failed:.*E503/);

  const attempt3Temp = fs.mkdtempSync(path.join(cwd, 'attempt3-'));
  const attempt3Output = path.join(attempt3Temp, 'output');
  const retryPub2 = run(publish, { RUNNER_TEMP: attempt3Temp, PREVIOUS_TAG: 'v2.45.0' });
  assert.equal(retryPub2.status, 0, retryPub2.stderr);
  // No duplicate publish calls on retry.
  assert.deepEqual(fs.readFileSync(deployedFile, 'utf8').trim().split('\n'), [
    'sdk-project',
    'package-1',
  ]);

  assert.equal(
    run(verify, {
      RUNNER_TEMP: attempt3Temp,
      GITHUB_OUTPUT: attempt3Output,
      PREVIOUS_TAG: 'v2.45.0',
      VERIFY_TIMEOUT_SECONDS: '0',
    }).status,
    0,
  );
  assert.equal(fs.readFileSync(attempt3Output, 'utf8'), 'has_packages=true\n');
  assert.equal(run(prepare, { RUNNER_TEMP: attempt3Temp }).status, 0);
  const payload = JSON.parse(
    fs.readFileSync(path.join(attempt3Temp, 'release-notification.json'), 'utf8'),
  );
  assert.ok(payload.text.includes('@rudderstack/package-0 3.2.1'));
  assert.ok(payload.text.includes('@rudderstack/package-1 1.3.0'));
  assert.ok(!payload.text.includes('@rudderstack/package-2'));
});

test('verification retries delayed packages, ignores stderr notices, and preserves sorted order', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-verify-retry-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const bin = path.join(cwd, 'bin');
  const callsFile = path.join(cwd, 'calls.txt');
  fs.mkdirSync(bin);
  fs.writeFileSync(callsFile, '');

  [
    { name: '@rudderstack/package-0', version: '3.2.1' },
    { name: '@rudderstack/package-1', version: '1.2.0' },
  ].forEach((pkg, index) => {
    const dir = path.join(cwd, 'libs', `package-${index}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify({ targets: { deploy: {} } }));
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg));
  });

  fs.writeFileSync(path.join(bin, 'git'), '#!/bin/bash\nprintf \'{"version":"1.0.0"}\\n\'\n', {
    mode: 0o755,
  });
  fs.writeFileSync(
    path.join(bin, 'npm'),
    `#!/bin/bash
[[ "$1" == view && "$3" == version ]] || exit 2
echo "$2" >> "${callsFile}"
count=$(grep -Fxc "$2" "${callsFile}")
if [[ "$2" == "@rudderstack/package-0@3.2.1" && "$count" -lt 3 ]]; then
  echo "npm error code E404" >&2
  exit 1
fi
echo "npm notice New major version of npm available!" >&2
printf '%s\\n' "\${2##*@}"
`,
    { mode: 0o755 },
  );

  const output = path.join(cwd, 'output');
  const res = spawnSync(
    'bash',
    ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', verify.run],
    {
      cwd,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        RUNNER_TEMP: cwd,
        GITHUB_OUTPUT: output,
        PREVIOUS_TAG: 'v2.45.0',
        VERIFY_TIMEOUT_SECONDS: '5',
        VERIFY_POLL_INTERVAL_SECONDS: '1',
      },
      encoding: 'utf8',
    },
  );
  assert.equal(res.status, 0, res.stderr);
  assert.equal(fs.readFileSync(output, 'utf8'), 'has_packages=true\n');

  const calls = fs.readFileSync(callsFile, 'utf8').trim().split('\n');
  assert.equal(calls.filter((line) => line === '@rudderstack/package-1@1.2.0').length, 1);
  assert.equal(calls.filter((line) => line === '@rudderstack/package-0@3.2.1').length, 3);

  const releasedLines = fs
    .readFileSync(path.join(cwd, 'released-packages.txt'), 'utf8')
    .trim()
    .split('\n');
  assert.equal(releasedLines.length, 2);
  assert.match(releasedLines[0], /@rudderstack\/package-0 3\.2\.1/);
  assert.match(releasedLines[1], /@rudderstack\/package-1 1\.2\.0/);
});

test('verification times out cleanly when a package stays 404 past the deadline', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-verify-timeout-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const bin = path.join(cwd, 'bin');
  const callsFile = path.join(cwd, 'calls.txt');
  fs.mkdirSync(bin);
  fs.writeFileSync(callsFile, '');

  [
    { name: '@rudderstack/package-0', version: '3.2.1' },
    { name: '@rudderstack/package-1', version: '1.2.0' },
  ].forEach((pkg, index) => {
    const dir = path.join(cwd, 'libs', `package-${index}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify({ targets: { deploy: {} } }));
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg));
  });

  fs.writeFileSync(path.join(bin, 'git'), '#!/bin/bash\nprintf \'{"version":"1.0.0"}\\n\'\n', {
    mode: 0o755,
  });
  fs.writeFileSync(
    path.join(bin, 'npm'),
    `#!/bin/bash
[[ "$1" == view && "$3" == version ]] || exit 2
echo "$2" >> "${callsFile}"
if [[ "$2" == "@rudderstack/package-1@1.2.0" ]]; then
  echo "npm error code E404" >&2
  exit 1
fi
printf '%s\\n' "\${2##*@}"
`,
    { mode: 0o755 },
  );

  const output = path.join(cwd, 'output');
  const res = spawnSync(
    'bash',
    ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', verify.run],
    {
      cwd,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        RUNNER_TEMP: cwd,
        GITHUB_OUTPUT: output,
        PREVIOUS_TAG: 'v2.45.0',
        VERIFY_TIMEOUT_SECONDS: '1',
        VERIFY_POLL_INTERVAL_SECONDS: '1',
      },
      encoding: 'utf8',
    },
  );
  assert.equal(res.status, 1);
  assert.equal(fs.existsSync(output), false);
  assert.match(res.stderr, /Timed out after .*waiting for 1 package\(s\)/);
  assert.match(res.stderr, /@rudderstack\/package-1@1\.2\.0: not live on npm yet \(404\)/);

  const calls = fs.readFileSync(callsFile, 'utf8').trim().split('\n');
  assert.ok(calls.filter((line) => line === '@rudderstack/package-1@1.2.0').length >= 2);
});

test('verification retries transient npm query errors and fails closed on unexpected version output', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-verify-error-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const bin = path.join(cwd, 'bin');
  const callsFile = path.join(cwd, 'calls.txt');
  fs.mkdirSync(bin);
  fs.writeFileSync(callsFile, '');

  const dir = path.join(cwd, 'libs', 'package-0');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify({ targets: { deploy: {} } }));
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: '@rudderstack/package-0', version: '3.2.1' }),
  );

  fs.writeFileSync(path.join(bin, 'git'), '#!/bin/bash\nprintf \'{"version":"1.0.0"}\\n\'\n', {
    mode: 0o755,
  });
  fs.writeFileSync(
    path.join(bin, 'npm'),
    `#!/bin/bash
[[ "$1" == view && "$3" == version ]] || exit 2
echo "$2" >> "${callsFile}"
if [[ "$MODE" == "empty" ]]; then
  exit 0
fi
count=$(grep -Fxc "$2" "${callsFile}")
if [[ "$count" -eq 1 ]]; then
  echo "npm error code E503" >&2
  exit 1
fi
printf '%s\\n' "\${2##*@}"
`,
    { mode: 0o755 },
  );

  const output = path.join(cwd, 'output');
  const recovered = spawnSync(
    'bash',
    ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', verify.run],
    {
      cwd,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        RUNNER_TEMP: cwd,
        GITHUB_OUTPUT: output,
        PREVIOUS_TAG: 'v2.45.0',
        VERIFY_TIMEOUT_SECONDS: '3',
        VERIFY_POLL_INTERVAL_SECONDS: '1',
      },
      encoding: 'utf8',
    },
  );
  assert.equal(recovered.status, 0, recovered.stderr);
  assert.equal(fs.readFileSync(output, 'utf8'), 'has_packages=true\n');

  const emptyOutput = path.join(cwd, 'empty-output');
  const emptyRes = spawnSync(
    'bash',
    ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', verify.run],
    {
      cwd,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        RUNNER_TEMP: cwd,
        GITHUB_OUTPUT: emptyOutput,
        PREVIOUS_TAG: 'v2.45.0',
        VERIFY_TIMEOUT_SECONDS: '0',
        VERIFY_POLL_INTERVAL_SECONDS: '1',
        MODE: 'empty',
      },
      encoding: 'utf8',
    },
  );
  assert.equal(emptyRes.status, 1);
  assert.equal(fs.existsSync(emptyOutput), false);
  assert.match(emptyRes.stderr, /unexpected version output 'empty' \(expected '3\.2\.1'\)/);
});

test('verification parses leading-zero timeouts as decimal and rejects invalid wait settings', (t) => {
  const f = fixture(t, ['3.2.1']);
  const leadingZero = f.run(verify, {
    VERIFY_TIMEOUT_SECONDS: '0009',
    VERIFY_POLL_INTERVAL_SECONDS: '0001',
  });
  assert.equal(leadingZero.status, 0, leadingZero.stderr);

  const badTimeout = f.run(verify, { VERIFY_TIMEOUT_SECONDS: 'abc' });
  assert.equal(badTimeout.status, 1);
  assert.match(badTimeout.stderr, /Invalid VERIFY_TIMEOUT_SECONDS: abc/);

  const zeroInterval = f.run(verify, {
    VERIFY_TIMEOUT_SECONDS: '5',
    VERIFY_POLL_INTERVAL_SECONDS: '0',
  });
  assert.equal(zeroInterval.status, 1);
  assert.match(zeroInterval.stderr, /VERIFY_POLL_INTERVAL_SECONDS must be at least 1/);
});
