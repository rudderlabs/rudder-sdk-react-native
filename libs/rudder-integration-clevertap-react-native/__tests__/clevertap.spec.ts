import { describeSimpleIntegration } from '../../../tools/test/simpleIntegrationSpec';

describeSimpleIntegration({
  packageLabel: 'clevertap',
  nativeModuleName: 'RudderIntegrationCleverTapReactNative',
  missingModuleError: 'Unable to import Rudder-CleverTap native module',
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  loadEntry: () => require('../src/index').default,
});
