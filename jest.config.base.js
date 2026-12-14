const path = require('node:path');

const assetMockPath = path.resolve(__dirname, 'tools/test/asset-mock.js');

function createReactNativeJestConfig(
  libName,
  {
    setupFilesAfterEnv = ['<rootDir>/test-setup.ts'],
    coverageThreshold = {
      global: {
        branches: 0,
        functions: 0,
        lines: 0,
        statements: 0,
      },
    },
  } = {},
) {
  return {
    displayName: libName,
    preset: '@react-native/jest-preset',
    resolver: '@nx/jest/plugins/resolver',
    moduleFileExtensions: ['ts', 'js', 'html', 'tsx', 'jsx'],
    setupFilesAfterEnv,
    moduleNameMapper: {
      '.svg': assetMockPath,
      '.png': assetMockPath,
    },
    collectCoverageFrom: ['src/**/*.{ts,tsx}', '!**/*.test.{ts,tsx}', '!**/test/*.{ts,tsx}'],
    coverageReporters: ['json', 'text', ['lcov', { projectRoot: process.cwd() }], 'clover'],
    coverageThreshold,
    reporters: [
      'default',
      [
        'jest-sonar',
        {
          outputDirectory: 'reports/sonar',
          outputName: `results-report-${libName}.xml`,
          reportedFilePath: 'relative',
          relativeRootDir: './',
        },
      ],
    ],
    cacheDirectory: '<rootDir>/node_modules/.cache/unit-tests',
  };
}

module.exports = { createReactNativeJestConfig };
