// Metro config for the pnpm monorepo: watch the workspace root and resolve
// hoisted modules. Symlink + package-exports support are Metro defaults on
// SDK 54, and hierarchical lookup must stay enabled for pnpm's isolated
// node_modules layout (deps live in node_modules/.pnpm/<pkg>/node_modules).
// Docs: https://docs.expo.dev/guides/monorepos/
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), workspaceRoot];

config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Exclude Next.js build output — its route-group paths contain characters
// (e.g. `?`) that are invalid on Windows and crash Metro's FallbackWatcher.
config.resolver.blockList = /apps[/\\]web[/\\]\.next[/\\].*/;

module.exports = config;
