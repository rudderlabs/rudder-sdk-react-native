const path = require('node:path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const tsconfigBase = require('../../tsconfig.base.json');

const workspaceRoot = path.resolve(__dirname, '../..');
const defaultConfig = getDefaultConfig(__dirname);
const { assetExts, sourceExts } = defaultConfig.resolver;

const workspaceAliases = Object.fromEntries(
  Object.entries(tsconfigBase.compilerOptions?.paths || {})
    .filter(([, targets]) => Array.isArray(targets) && targets.length > 0)
    .map(([pkg, targets]) => [pkg, path.resolve(workspaceRoot, targets[0])]),
);

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const customConfig = {
  watchFolders: [path.join(workspaceRoot, 'libs'), path.join(workspaceRoot, 'node_modules')],
  resolver: {
    assetExts: assetExts.filter((ext) => ext !== 'svg'),
    sourceExts: [...sourceExts, 'cjs', 'mjs', 'svg'],
    nodeModulesPaths: [path.join(workspaceRoot, 'node_modules')],
    unstable_enableSymlinks: true,
    resolveRequest(context, moduleName, platform) {
      if (Object.prototype.hasOwnProperty.call(workspaceAliases, moduleName)) {
        return {
          filePath: workspaceAliases[moduleName],
          type: 'sourceFile',
        };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(defaultConfig, customConfig);
