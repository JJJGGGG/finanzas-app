// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'drizzle/*', '.baseline/*'],
  },

  // Size and complexity: strict for logic
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      complexity: ['warn', 10],
      'max-depth': ['warn', 3],
      'max-params': ['warn', 4],
      'max-lines-per-function': ['warn', { max: 50, skipBlankLines: true, skipComments: true }],
    },
  },

  // Screens and components: JSX inflates both numbers
  {
    files: ['src/app/**/*.tsx', 'src/components/**/*.tsx', 'src/features/*/components/**/*.tsx'],
    rules: {
      complexity: ['warn', 15],
      'max-lines-per-function': ['warn', { max: 120, skipBlankLines: true, skipComments: true }],
    },
  },

  // Tests
  {
    // jest.mock factories and per-test module isolation need require().
    files: ['**/*.test.ts', '**/*.test.tsx', 'jest.setup.ts'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      'import/first': 'off',
      'max-lines-per-function': 'off', // long describe blocks are fine
    },
  },
]);