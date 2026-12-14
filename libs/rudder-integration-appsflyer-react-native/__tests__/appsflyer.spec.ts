describe('appsflyer integration package', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  function loadAppsflyer(platformOS: 'ios' | 'android' = 'ios') {
    const listeners: Record<string, (data: string) => void> = {};
    const removeMock = jest.fn();
    const addListenerMock = jest.fn((event: string, cb: (data: string) => void) => {
      listeners[event] = cb;
      return { remove: removeMock };
    });
    const nativeModule = {
      setup: jest.fn().mockResolvedValue(undefined),
      updateServerUninstallToken: jest.fn(),
      setCustomerUserId: jest.fn(),
      setOneLinkCustomDomains: jest.fn(),
      getAppsFlyerId: jest.fn().mockResolvedValue('af-uid-123'),
    };

    const NativeEventEmitterMock = jest.fn().mockImplementation(() => ({
      addListener: addListenerMock,
    }));

    jest.doMock('react-native', () => ({
      Platform: { OS: platformOS },
      NativeModules: {
        RudderIntegrationAppsflyerReactNative: nativeModule,
      },
      NativeEventEmitter: NativeEventEmitterMock,
    }));

    let mod: typeof import('../src/index');
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      mod = require('../src/index');
    });

    return {
      mod: mod!,
      nativeModule,
      listeners,
      addListenerMock,
      removeMock,
      NativeEventEmitterMock,
    };
  }

  it('throws when the native module is missing', () => {
    jest.doMock('react-native', () => ({
      Platform: { OS: 'ios' },
      NativeModules: {},
      NativeEventEmitter: jest.fn(),
    }));

    expect(() => {
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        require('../src/index');
      });
    }).toThrow('Unable to import Rudder-Appsflyer native module');
  });

  it('passes configured iOS options to bridge.setup and initializes NativeEventEmitter with the native module', async () => {
    const { mod, nativeModule, NativeEventEmitterMock } = loadAppsflyer('ios');
    expect(NativeEventEmitterMock).toHaveBeenCalledWith(nativeModule);
    mod.setOptions({
      devKey: 'dev-key',
      appleAppId: '123456',
      isDebug: true,
      onInstallConversionDataListener: true,
      onDeepLinkListener: true,
      timeToWaitForATTUserAuthorization: 30,
    });

    await mod.default();
    expect(nativeModule.setup).toHaveBeenCalledWith('dev-key', true, true, true, '123456', 30);
  });

  it('passes Android arguments to bridge.setup without iOS-only fields', async () => {
    const { mod, nativeModule } = loadAppsflyer('android');
    mod.setOptions({
      devKey: 'android-key',
      isDebug: true,
    });

    await mod.default();
    expect(nativeModule.setup).toHaveBeenCalledWith('android-key', true, true, false);
  });

  it('validates setOptions inputs', () => {
    const { mod } = loadAppsflyer('ios');
    expect(() => mod.setOptions(null)).toThrow('Options is Invalid');
    expect(() => mod.setOptions({ devKey: 123 })).toThrow('devKey should be a string!');
    expect(() => mod.setOptions({ appleAppId: 456 })).toThrow('appleAppId should be a string!');
  });

  it('parses valid and invalid JSON payloads in event listeners and removes subscriptions', () => {
    const { mod, listeners, removeMock } = loadAppsflyer('ios');

    const convCb = jest.fn();
    const removeConv = mod.onInstallConversionData(convCb);
    listeners.onInstallConversionDataLoaded('{"status":"success"}');
    listeners.onInstallConversionDataLoaded('not-json');
    expect(convCb).toHaveBeenNthCalledWith(1, { status: 'success' });
    expect(convCb).toHaveBeenNthCalledWith(2, 'Invalid data structure');
    removeConv();

    const failCb = jest.fn();
    const removeFail = mod.onInstallConversionFailure(failCb);
    listeners.onInstallConversionFailure('{"reason":"err"}');
    expect(failCb).toHaveBeenCalledWith({ reason: 'err' });
    removeFail();

    const openCb = jest.fn();
    const removeOpen = mod.onAppOpenAttribution(openCb);
    listeners.onAppOpenAttribution('{"link":"https://example.com"}');
    expect(openCb).toHaveBeenCalledWith({ link: 'https://example.com' });
    removeOpen();

    const attrFailCb = jest.fn();
    const removeAttrFail = mod.onAttributionFailure(attrFailCb);
    listeners.onAttributionFailure('bad-json');
    expect(attrFailCb.mock.calls[0][0]).toBeInstanceOf(Error);
    removeAttrFail();

    const deepCb = jest.fn();
    const removeDeep = mod.onDeepLink(deepCb);
    listeners.onDeepLinking('{"deep_link_value":"promo"}');
    listeners.onDeepLinking('bad');
    expect(deepCb).toHaveBeenNthCalledWith(1, { deep_link_value: 'promo' });
    expect(deepCb.mock.calls[1][0]).toBeInstanceOf(Error);
    removeDeep();

    expect(removeMock).toHaveBeenCalledTimes(5);
  });

  it('forwards token, customer user id, one-link domains, and getAppsFlyerId calls', async () => {
    const { mod, nativeModule } = loadAppsflyer('ios');
    const cb = jest.fn();
    const errCb = jest.fn();

    mod.updateServerUninstallToken(12345, cb);
    expect(nativeModule.updateServerUninstallToken).toHaveBeenCalledWith('12345', cb);
    mod.updateServerUninstallToken(null, cb);
    expect(nativeModule.updateServerUninstallToken).toHaveBeenCalledWith('', cb);

    mod.setCustomerUserId(987, cb);
    expect(nativeModule.setCustomerUserId).toHaveBeenCalledWith('987', cb);
    mod.setCustomerUserId(null, cb);
    expect(nativeModule.setCustomerUserId).toHaveBeenCalledWith('', cb);

    mod.setOneLinkCustomDomains('links.example.com', cb, errCb);
    expect(nativeModule.setOneLinkCustomDomains).toHaveBeenCalledWith(
      ['links.example.com'],
      cb,
      errCb,
    );
    mod.setOneLinkCustomDomains(['a.example.com', 'b.example.com'], cb, errCb);
    expect(nativeModule.setOneLinkCustomDomains).toHaveBeenCalledWith(
      ['a.example.com', 'b.example.com'],
      cb,
      errCb,
    );
    expect(() => mod.setOneLinkCustomDomains(42, cb, errCb)).toThrow(
      'domains should be a string or an array of strings!',
    );

    await expect(mod.getAppsFlyerId()).resolves.toBe('af-uid-123');
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    nativeModule.getAppsFlyerId.mockRejectedValueOnce(new Error('boom'));
    await expect(mod.getAppsFlyerId()).resolves.toBeNull();
    logSpy.mockRestore();
  });
});
