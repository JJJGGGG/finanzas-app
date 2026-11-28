// Learn more https://docs.expo.io/guides/customizing-metro
const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { createVariantSwap } = require('./scripts/variant-resolver');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  buffer: require.resolve('buffer/'),
};

config.resolver.assetExts.push('sql');
config.resolver.assetExts.push('bin');

// Build variants (docs/build-variants.md): real file → replacement, relative to the project root.
const SWAPS = {
  bench: {
    'src/utils/whisper/transcription-tap.ts': 'variants/bench/transcription-tap.ts',
    'src/utils/llama/llama-language-model.ts': 'variants/bench/llama-language-model.ts',
  },
  'agent-log': {
    'src/utils/llama/request-log.ts': 'variants/agent-log/request-log.ts',
  },
};

const swap = createVariantSwap({
  variant: process.env.BUILD_VARIANT,
  swaps: SWAPS,
  projectRoot: __dirname,
  fileExists: (relativePath) => fs.existsSync(path.join(__dirname, relativePath)),
});
// Without a variant the resolver is left untouched, so the normal build is exactly as before.
if (swap) {
  config.resolver.resolveRequest = (context, moduleName, platform) =>
    swap(context.resolveRequest(context, moduleName, platform), context.originModulePath);
}

module.exports = config;
