const { createReactNativeJestConfig } = require('../../jest.config.base');

module.exports = createReactNativeJestConfig('sdk', {
  coverageThreshold: { global: { branches: 53, functions: 55, lines: 55, statements: 55 } },
});
