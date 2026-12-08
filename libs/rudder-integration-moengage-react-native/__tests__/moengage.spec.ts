import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'moengage',
  nativeModuleName: 'RudderIntegrationMoengageReactNative',
  missingModuleError: 'Unable to import Rudder-Moengage native module',
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  loadEntry: () => require('../src/index').default,
});
