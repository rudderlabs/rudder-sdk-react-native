import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'facebook',
  nativeModuleName: 'RudderIntegrationFacebookReactNative',
  missingModuleError: 'Unable to import Rudder-Facebook native module',
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  loadEntry: () => require('../src/index').default,
});
