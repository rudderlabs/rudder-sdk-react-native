const { createReactNativeJestConfig } = require('../../jest.config.base');

module.exports = createReactNativeJestConfig('example', {
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
});
