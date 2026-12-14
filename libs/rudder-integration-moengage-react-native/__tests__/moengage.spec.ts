import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'moengage',
  nativeModuleName: 'RudderIntegrationMoengageReactNative',
  missingModuleError: 'Unable to import Rudder-Moengage native module',
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  loadEntry: () => require('../src/index').default,
});
