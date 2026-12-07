describe('appcenter integration package', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('delegates setup, enableAnalytics, and disableAnalytics to the native module', async () => {
    const nativeModule = {
      setup: jest.fn().mockResolvedValue(undefined),
      enableAnalytics: jest.fn().mockResolvedValue(undefined),
      disableAnalytics: jest.fn().mockResolvedValue(undefined),
    };
    jest.doMock('react-native', () => ({
      NativeModules: {
        RudderIntegrationAppcenterReactNative: nativeModule,
      },
    }));

    let mod: {
      default: () => Promise<void>;
      enableAnalytics: () => Promise<void>;
      disableAnalytics: () => Promise<void>;
    };
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      mod = require('../src/index');
    });

    await mod!.default();
    await mod!.enableAnalytics();
    await mod!.disableAnalytics();

    expect(nativeModule.setup).toHaveBeenCalledTimes(1);
    expect(nativeModule.enableAnalytics).toHaveBeenCalledTimes(1);
    expect(nativeModule.disableAnalytics).toHaveBeenCalledTimes(1);
  });

  it('throws when the native module is missing', () => {
    jest.doMock('react-native', () => ({
      NativeModules: {},
    }));

    expect(() => {
      jest.isolateModules(() => {
        require('../src/index');
      });
    }).toThrow('Unable to import Rudder-Appcenter native module');
  });
});
