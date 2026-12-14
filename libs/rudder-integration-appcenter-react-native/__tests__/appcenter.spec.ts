describe('appcenter integration package', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  function loadAppcenter() {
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

    let mod!: {
      default: () => Promise<void>;
      enableAnalytics: () => Promise<void>;
      disableAnalytics: () => Promise<void>;
    };
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      mod = require('../src/index');
    });

    return { mod, nativeModule };
  }

  it('invokes and awaits native setup through default export', async () => {
    const { mod, nativeModule } = loadAppcenter();

    await mod.default();
    expect(nativeModule.setup).toHaveBeenCalledTimes(1);
    expect(nativeModule.enableAnalytics).not.toHaveBeenCalled();
    expect(nativeModule.disableAnalytics).not.toHaveBeenCalled();

    nativeModule.setup.mockRejectedValueOnce(new Error('setup failed'));
    await expect(mod.default()).rejects.toThrow('setup failed');
  });

  it('delegates enableAnalytics exclusively to native enableAnalytics', async () => {
    const { mod, nativeModule } = loadAppcenter();

    await mod.enableAnalytics();
    expect(nativeModule.enableAnalytics).toHaveBeenCalledTimes(1);
    expect(nativeModule.disableAnalytics).not.toHaveBeenCalled();
    expect(nativeModule.setup).not.toHaveBeenCalled();

    nativeModule.enableAnalytics.mockRejectedValueOnce(new Error('enable failed'));
    await expect(mod.enableAnalytics()).rejects.toThrow('enable failed');
  });

  it('delegates disableAnalytics exclusively to native disableAnalytics', async () => {
    const { mod, nativeModule } = loadAppcenter();

    await mod.disableAnalytics();
    expect(nativeModule.disableAnalytics).toHaveBeenCalledTimes(1);
    expect(nativeModule.enableAnalytics).not.toHaveBeenCalled();
    expect(nativeModule.setup).not.toHaveBeenCalled();

    nativeModule.disableAnalytics.mockRejectedValueOnce(new Error('disable failed'));
    await expect(mod.disableAnalytics()).rejects.toThrow('disable failed');
  });

  it('throws when the native module is missing', () => {
    jest.doMock('react-native', () => ({
      NativeModules: {},
    }));

    expect(() => {
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        require('../src/index');
      });
    }).toThrow('Unable to import Rudder-Appcenter native module');
  });
});
