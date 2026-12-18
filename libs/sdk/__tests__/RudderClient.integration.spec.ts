import rudderClient, { RUDDER_LOG_LEVEL, type IRudderContext } from '../src';
import { configure } from '../src/RudderConfiguration';
import bridge from '../src/NativeRudderBridge';
import { DATA_PLANE_URL } from '../src/Constants';

jest.mock('../src/NativeRudderBridge', () => ({
  __esModule: true,
  default: {
    setup: jest.fn().mockResolvedValue(undefined),
    track: jest.fn(),
    screen: jest.fn(),
    group: jest.fn(),
    identify: jest.fn(),
    alias: jest.fn(),
    reset: jest.fn(),
    flush: jest.fn(),
    optOut: jest.fn(),
    putDeviceToken: jest.fn(),
    putAdvertisingId: jest.fn(),
    clearAdvertisingId: jest.fn(),
    putAnonymousId: jest.fn(),
    getRudderContext: jest.fn(),
    startSession: jest.fn(),
    endSession: jest.fn(),
    getSessionId: jest.fn(),
    registerCallback: jest.fn(),
  },
}));

const mockedBridge = jest.mocked(bridge);

describe('public SDK calls at the native bridge boundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('requires a data plane URL before initializing any integrations', async () => {
    const factory = jest.fn();
    await rudderClient.setup('key', { withFactories: [factory] });

    expect(factory).not.toHaveBeenCalled();
    expect(mockedBridge.setup).not.toHaveBeenCalled();
  });

  it('fills in the native defaults and passes null for omitted options', async () => {
    await rudderClient.setup('key', { dataPlaneUrl: DATA_PLANE_URL });

    expect(mockedBridge.setup.mock.calls).toStrictEqual([
      [
        {
          writeKey: 'key',
          dataPlaneUrl: DATA_PLANE_URL,
          controlPlaneUrl: 'https://api.rudderlabs.com',
          flushQueueSize: 30,
          dbCountThreshold: 10000,
          sleepTimeOut: 10,
          logLevel: RUDDER_LOG_LEVEL.ERROR,
          autoSessionTracking: true,
          sessionTimeout: 300000,
          configRefreshInterval: 2,
          autoCollectAdvertId: false,
          trackAppLifecycleEvents: true,
          enableBackgroundMode: false,
          recordScreenViews: false,
          collectDeviceId: true,
          trackDeepLinks: true,
          enableGzip: true,
        },
        null,
      ],
    ]);
  });

  it('applies defaults only to invalid settings and preserves custom options', async () => {
    const settings = {
      dataPlaneUrl: 'https://data.example.test',
      controlPlaneUrl: 'https://control.example.test',
      flushQueueSize: 5,
      dbCountThreshold: 5000,
      sleepTimeOut: 15,
      logLevel: RUDDER_LOG_LEVEL.INFO,
      autoSessionTracking: false,
      sessionTimeout: 60000,
      configRefreshInterval: 4,
      autoCollectAdvertId: true,
      trackAppLifecycleEvents: false,
      enableBackgroundMode: true,
      recordScreenViews: true,
      collectDeviceId: false,
      trackDeepLinks: false,
      enableGzip: false,
    };
    const options = {
      integrations: { All: false, Braze: true },
      context: { residency: 'EU', consent: { analytics: false } },
    };

    await rudderClient.setup('custom', { ...settings }, structuredClone(options));
    await rudderClient.setup('invalid', {
      ...settings,
      flushQueueSize: 1.5,
      sessionTimeout: 0.5,
      enableGzip: 'false' as unknown as boolean,
    });

    expect(mockedBridge.setup.mock.calls).toStrictEqual([
      [{ writeKey: 'custom', ...settings }, options],
      [
        {
          writeKey: 'invalid',
          ...settings,
          flushQueueSize: 30,
          sessionTimeout: 300000,
          enableGzip: true,
        },
        null,
      ],
    ]);
  });

  it('waits for all factories before encryption and for encryption before native setup', async () => {
    const calls: string[] = [];
    const slowFactory = async () => {
      await new Promise<void>((resolve) => setImmediate(resolve));
      calls.push('slow');
    };
    const fastFactory = () => {
      calls.push('fast');
    };
    const addDBEncryptionPlugin = jest.fn(async () => {
      calls.push('encryption-start');
      await new Promise<void>((resolve) => setImmediate(resolve));
      calls.push('encryption');
    });
    mockedBridge.setup.mockImplementationOnce(async () => {
      calls.push('setup');
    });

    await rudderClient.setup('key', {
      dataPlaneUrl: DATA_PLANE_URL,
      withFactories: [slowFactory, fastFactory],
      dbEncryption: { key: 'test-key', enable: true, addDBEncryptionPlugin },
    });

    expect(calls).toEqual(['fast', 'slow', 'encryption-start', 'encryption', 'setup']);
    expect(addDBEncryptionPlugin.mock.calls).toEqual([['test-key', true]]);
    const [config] = mockedBridge.setup.mock.calls[0];
    expect(config).not.toHaveProperty('withFactories');
    expect(config).not.toHaveProperty('dbEncryption');
  });

  // setup uses async-lock in callback mode, which ignores the callback's rejected promise.
  // Check plugin failures at the configuration step to avoid leaving the setup lock held.
  it('stops before encryption when a factory rejects', async () => {
    const failure = new Error('integration failed');
    const addDBEncryptionPlugin = jest.fn();

    await expect(
      configure('key', {
        dataPlaneUrl: DATA_PLANE_URL,
        withFactories: [jest.fn().mockRejectedValue(failure)],
        dbEncryption: { key: 'test-key', enable: true, addDBEncryptionPlugin },
      }),
    ).rejects.toBe(failure);
    expect(addDBEncryptionPlugin).not.toHaveBeenCalled();
  });

  it('rejects configuration with the original encryption error', async () => {
    const failure = new Error('encryption failed');
    const addDBEncryptionPlugin = jest.fn().mockRejectedValue(failure);

    await expect(
      configure('key', {
        dataPlaneUrl: DATA_PLANE_URL,
        dbEncryption: { key: 'test-key', enable: true, addDBEncryptionPlugin },
      }),
    ).rejects.toBe(failure);
  });

  it('waits for the first native setup to finish before starting another', async () => {
    let finishFirst!: () => void;
    const firstPending = new Promise<void>((resolve) => {
      finishFirst = resolve;
    });
    mockedBridge.setup.mockReturnValueOnce(firstPending);
    const config = { dataPlaneUrl: DATA_PLANE_URL };
    const first = rudderClient.setup('first', config);
    const second = rudderClient.setup('second', config);
    try {
      await new Promise<void>((resolve) => setImmediate(resolve));
      expect(mockedBridge.setup.mock.calls).toEqual([
        [expect.objectContaining({ writeKey: 'first' }), null],
      ]);
    } finally {
      finishFirst();
      await Promise.all([first, second]);
    }
    expect(mockedBridge.setup).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ writeKey: 'second' }),
      null,
    );
  });

  it('removes nested NaN values without losing valid properties or changing the input', async () => {
    const properties = { items: [0, NaN, { price: NaN, active: false }], note: null };
    await rudderClient.track('Order', properties, { context: { invalid: NaN, count: 0 } });

    expect(mockedBridge.track).toHaveBeenCalledWith(
      'Order',
      { items: [0, { active: false }], note: null },
      { context: { count: 0 } },
    );
    expect(properties.items).toEqual([0, NaN, { price: NaN, active: false }]);
  });

  it('passes null for omitted properties, traits and options', async () => {
    await rudderClient.track('Order');
    await rudderClient.screen('Cart');
    await rudderClient.group('team');
    await rudderClient.alias('new');

    expect(mockedBridge.track.mock.calls).toStrictEqual([['Order', null, null]]);
    expect(mockedBridge.screen.mock.calls).toStrictEqual([['Cart', null, null]]);
    expect(mockedBridge.group.mock.calls).toStrictEqual([['team', null, null]]);
    expect(mockedBridge.alias.mock.calls).toStrictEqual([['new', null, null]]);
  });

  it('filters screen properties and group traits independently of options', async () => {
    const options = { context: { scores: [NaN, 0] }, integrations: { All: false } };
    await rudderClient.screen('Cart', { total: NaN, items: 0 }, options);
    await rudderClient.group('team', { seats: NaN, active: false }, options);

    const filtered = { context: { scores: [0] }, integrations: { All: false } };
    expect(mockedBridge.screen.mock.calls).toStrictEqual([['Cart', { items: 0 }, filtered]]);
    expect(mockedBridge.group.mock.calls).toStrictEqual([['team', { active: false }, filtered]]);
    expect(options.context.scores).toEqual([NaN, 0]);
  });

  it('keeps filtered traits and options in their respective positions for both identify forms', async () => {
    const traits = { plan: 'pro', age: NaN };
    const options = { integrations: { All: false }, invalid: NaN };
    await rudderClient.identify(traits, options);
    await rudderClient.identify('user', traits, options);

    expect(mockedBridge.identify.mock.calls).toStrictEqual([
      ['', { plan: 'pro' }, { integrations: { All: false } }],
      ['user', { plan: 'pro' }, { integrations: { All: false } }],
    ]);
  });

  it('distinguishes alias options from a previous user ID', async () => {
    const options = { integrations: { All: true }, invalid: NaN };
    await rudderClient.alias('new', options);
    await rudderClient.alias('new', 'old', options);
    expect(mockedBridge.alias.mock.calls).toStrictEqual([
      ['new', null, { integrations: { All: true } }],
      ['new', 'old', { integrations: { All: true } }],
    ]);
  });

  it('propagates a rejected native alias call', async () => {
    const failure = new Error('alias failed');
    mockedBridge.alias.mockRejectedValueOnce(failure);

    await expect(rudderClient.alias('new', 'old')).rejects.toBe(failure);
  });

  it('flushes without arguments and only clears the anonymous ID on explicit reset', async () => {
    await rudderClient.flush();
    await rudderClient.reset();
    await rudderClient.reset(true);
    await rudderClient.reset('true' as unknown as boolean);

    expect(mockedBridge.flush.mock.calls).toStrictEqual([[]]);
    expect(mockedBridge.reset.mock.calls).toStrictEqual([[false], [true], [false]]);
  });

  it('opts out only for a boolean true', async () => {
    await rudderClient.optOut(true);
    await rudderClient.optOut(false);
    await rudderClient.optOut('true' as unknown as boolean);

    expect(mockedBridge.optOut.mock.calls).toStrictEqual([[true], [false], [false]]);
  });

  it('forwards nonempty device and user identifiers and clears the advertising ID', async () => {
    await rudderClient.putDeviceToken('');
    await rudderClient.putAdvertisingId('');
    await rudderClient.putAnonymousId('');
    await rudderClient.putDeviceToken('token');
    await rudderClient.putAdvertisingId('ad-id');
    await rudderClient.putAnonymousId('anonymous-id');
    await rudderClient.clearAdvertisingId();

    expect(mockedBridge.putDeviceToken.mock.calls).toStrictEqual([['token']]);
    expect(mockedBridge.putAdvertisingId.mock.calls).toStrictEqual([['ad-id']]);
    expect(mockedBridge.putAnonymousId.mock.calls).toStrictEqual([['anonymous-id']]);
    expect(mockedBridge.clearAdvertisingId.mock.calls).toStrictEqual([[]]);
  });

  it('starts automatic and manual sessions, ignoring short and fractional IDs', async () => {
    await rudderClient.startSession();
    await rudderClient.startSession(42);
    await rudderClient.startSession(1730000000.5);
    await rudderClient.startSession(1730000000);
    await rudderClient.endSession();

    expect(mockedBridge.startSession.mock.calls).toStrictEqual([[''], ['1730000000']]);
    expect(mockedBridge.endSession.mock.calls).toStrictEqual([[]]);
  });

  it('normalizes Android string and iOS numeric session IDs and returns null for no session', async () => {
    // Android resolves a string even though the TurboModule spec declares a number.
    mockedBridge.getSessionId
      .mockResolvedValueOnce('1730000000' as unknown as number)
      .mockResolvedValueOnce(1730000001)
      .mockResolvedValueOnce(null);

    await expect(rudderClient.getSessionId()).resolves.toBe(1730000000);
    await expect(rudderClient.getSessionId()).resolves.toBe(1730000001);
    await expect(rudderClient.getSessionId()).resolves.toBeNull();
    expect(mockedBridge.getSessionId.mock.calls).toStrictEqual([[], [], []]);
  });

  it('returns null when the native session lookup rejects', async () => {
    mockedBridge.getSessionId.mockRejectedValueOnce(new Error('session unavailable'));
    await expect(rudderClient.getSessionId()).resolves.toBeNull();
  });

  it('returns native context unchanged and normalizes missing context to null', async () => {
    const context: IRudderContext = {
      userAgent: 'test',
      screen: { width: 390, height: 844, density: 3 },
      timezone: 'UTC',
      os: { name: 'iOS', version: '17' },
      traits: { userId: 'user' },
      network: { wifi: true, cellular: false, carrier: '', bluetooth: false },
      locale: 'en-US',
      device: {
        id: 'device',
        type: 'ios',
        name: 'Test phone',
        manufacturer: 'Apple',
        model: 'iPhone',
        advertisingId: '',
        adTrackingEnabled: false,
        token: 'token',
      },
      library: { name: 'react-native', version: '1' },
      app: { namespace: 'test.app', version: '1', name: 'Test', build: '1' },
      externalId: [],
      customContextMap: {},
    };
    mockedBridge.getRudderContext.mockResolvedValueOnce(context).mockResolvedValueOnce(null);

    await expect(rudderClient.getRudderContext()).resolves.toBe(context);
    await expect(rudderClient.getRudderContext()).resolves.toBeNull();
    // The unconfigured bridge mock returns undefined.
    await expect(rudderClient.getRudderContext()).resolves.toBeNull();
    expect(mockedBridge.getRudderContext.mock.calls).toStrictEqual([[], [], []]);
  });

  it('propagates a rejected native context lookup', async () => {
    const failure = new Error('context unavailable');
    mockedBridge.getRudderContext.mockRejectedValueOnce(failure);

    await expect(rudderClient.getRudderContext()).rejects.toBe(failure);
  });

  it('delivers native data to the named integration callback and skips empty names', async () => {
    const callback = jest.fn();
    await rudderClient.registerCallback('', callback);
    await rudderClient.registerCallback('Braze', callback);

    expect(mockedBridge.registerCallback.mock.calls).toStrictEqual([['Braze', callback]]);
    expect(callback).not.toHaveBeenCalled();
    const [, onReady] = mockedBridge.registerCallback.mock.calls[0];
    const data = { ready: true };
    onReady(data);
    expect(callback.mock.calls).toStrictEqual([[data]]);
  });
});
