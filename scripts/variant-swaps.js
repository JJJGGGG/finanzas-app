// Build variants (docs/build-variants.md): per variant, real file → replacement, relative to the
// project root. Read by metro.config.js; variant-swaps.test.ts checks every path exists and
// passes the resolver's startup checks.
const SWAPS = {
  bench: {
    'src/utils/build-label.ts': 'variants/bench/build-label.ts',
    'src/utils/whisper/transcription-tap.ts': 'variants/bench/transcription-tap.ts',
    'src/utils/llama/llama-language-model.ts': 'variants/bench/llama-language-model.ts',
  },
  'agent-log': {
    'src/utils/build-label.ts': 'variants/agent-log/build-label.ts',
    'src/utils/llama/request-log.ts': 'variants/agent-log/request-log.ts',
  },
};

module.exports = { SWAPS };
