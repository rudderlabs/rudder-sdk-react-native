const libName = 'rudder-integration-clevertap-react-native';

module.exports = {
  displayName: libName,
  preset: '@react-native/jest-preset',
  resolver: '@nx/jest/plugins/resolver',
  moduleFileExtensions: ['ts', 'js', 'html', 'tsx', 'jsx'],
  setupFilesAfterEnv: ['<rootDir>/test-setup.ts'],
  moduleNameMapper: {
    '.svg': '@nx/react-native/plugins/jest/svg-mock',
    '.png': '@nx/react-native/plugins/jest/svg-mock',
  },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!**/*.test.{ts,tsx}', '!**/test/*.{ts,tsx}'],
  coverageReporters: ['json', 'text', ['lcov', { projectRoot: process.cwd() }], 'clover'],
  coverageThreshold: {
    global: {
      branches: 0,
      functions: 0,
      lines: 0,
      statements: 0,
    },
  },
  reporters: [
    'default',
    [
      'jest-sonar',
      {
        outputDirectory: 'reports/sonar',
        outputName: 'results-report-' + libName + '.xml',
        reportedFilePath: 'relative',
        relativeRootDir: './',
      },
    ],
  ],
  cacheDirectory: '<rootDir>/node_modules/.cache/unit-tests',
};
