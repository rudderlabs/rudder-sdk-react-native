import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'braze',
  nativeModuleName: 'RudderIntegrationBrazeReactNative',
  missingModuleError: 'Unable to import Rudder-Braze native module',
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  loadEntry: () => require('../src/index').default,
});
