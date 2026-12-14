import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'amplitude',
  nativeModuleName: 'RudderIntegrationAmplitudeReactNative',
  missingModuleError: 'Unable to import Rudder-Amplitude native module',
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  loadEntry: () => require('../src/index').default,
});
