export interface SimpleIntegrationSpecOptions {
  packageLabel: string;
  nativeModuleName: string;
  missingModuleError: string;
  loadEntry: () => () => Promise<void>;
}

export function describeSimpleIntegration({
  packageLabel,
  nativeModuleName,
  missingModuleError,
  loadEntry,
}: SimpleIntegrationSpecOptions): void {
  describe(`${packageLabel} integration package`, () => {
    afterEach(() => {
      jest.resetModules();
      jest.clearAllMocks();
    });

    it('invokes and awaits native bridge setup through default export', async () => {
      const setupMock = jest.fn().mockResolvedValue(undefined);
      jest.doMock('react-native', () => ({
        NativeModules: {
          [nativeModuleName]: {
            setup: setupMock,
          },
        },
      }));

      let factory!: () => Promise<void>;
      jest.isolateModules(() => {
        factory = loadEntry();
      });

      await factory();
      expect(setupMock).toHaveBeenCalledTimes(1);

      const bridgeError = new Error(`${packageLabel} native setup failed`);
      setupMock.mockRejectedValueOnce(bridgeError);
      await expect(factory()).rejects.toThrow(bridgeError);
    });

    it('throws when the native module is missing', () => {
      jest.doMock('react-native', () => ({
        NativeModules: {},
      }));

      expect(() => {
        jest.isolateModules(() => {
          loadEntry();
        });
      }).toThrow(missingModuleError);
    });
  });
}
