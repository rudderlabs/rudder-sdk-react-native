describe('db encryption plugin package', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('stores constructor properties and forwards key and enable to the native bridge', async () => {
    const setupMock = jest.fn().mockResolvedValue(undefined);
    jest.doMock('react-native', () => ({
      NativeModules: {
        RudderPluginDBEncryptionReactNative: {
          setup: setupMock,
        },
      },
    }));

    let DBEncryption: new (key: string, enable: boolean) => {
      key: string;
      enable: boolean;
      addDBEncryptionPlugin: (key: string, enable: boolean) => Promise<void>;
    };
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      DBEncryption = require('../src/index').default;
    });

    const plugin = new DBEncryption!('first-key', true);
    expect(plugin.key).toBe('first-key');
    expect(plugin.enable).toBe(true);

    await plugin.addDBEncryptionPlugin('second-key', false);
    expect(setupMock).toHaveBeenCalledWith('second-key', false);

    setupMock.mockRejectedValueOnce(new Error('db encryption setup failed'));
    await expect(plugin.addDBEncryptionPlugin('third-key', true)).rejects.toThrow(
      'db encryption setup failed',
    );
  });

  it('throws when the native plugin module is missing', () => {
    jest.doMock('react-native', () => ({
      NativeModules: {},
    }));

    expect(() => {
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        require('../src/index');
      });
    }).toThrow('Unable to import Rudder DBEncryption plugin');
  });
});
