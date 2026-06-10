// Metro config for pnpm monorepo. Watches workspace root + resolves hoisted modules.
// Docs: https://docs.expo.dev/guides/monorepos/

const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];

config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Hierarchical lookup must stay ON for pnpm's isolated linker: Metro follows
// symlinks into node_modules/.pnpm/<pkg>/node_modules/<dep> and needs to walk
// up from the real path to find sibling dependencies (e.g. expo-modules-core).
config.resolver.disableHierarchicalLookup = false;
config.resolver.unstable_enableSymlinks = true;
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
