import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'facebook',
  nativeModuleName: 'RudderIntegrationFacebookReactNative',
  missingModuleError: 'Unable to import Rudder-Facebook native module',
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  loadEntry: () => require('../src/index').default,
});
