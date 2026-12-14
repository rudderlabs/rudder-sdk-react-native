import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'singular',
  nativeModuleName: 'RudderIntegrationSingularReactNative',
  missingModuleError: 'Unable to import Rudder-Singular native module',
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  loadEntry: () => require('../src/index').default,
});
