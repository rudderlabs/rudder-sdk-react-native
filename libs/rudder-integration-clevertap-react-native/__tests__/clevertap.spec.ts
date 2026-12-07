describe('clevertap integration package', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('invokes native bridge setup through default export', async () => {
    const setupMock = jest.fn().mockResolvedValue(undefined);
    jest.doMock('react-native', () => ({
      NativeModules: {
        RudderIntegrationCleverTapReactNative: {
          setup: setupMock,
        },
      },
    }));

    let setup: () => Promise<void>;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      setup = require('../src/index').default;
    });

    await setup!();
    expect(setupMock).toHaveBeenCalledTimes(1);
  });

  it('throws when the native module is missing', () => {
    jest.doMock('react-native', () => ({
      NativeModules: {},
    }));

    expect(() => {
      jest.isolateModules(() => {
        require('../src/index');
      });
    }).toThrow('Unable to import Rudder-CleverTap native module');
  });
});
