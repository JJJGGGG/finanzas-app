// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const boundaries = require('eslint-plugin-boundaries');

// Import patterns for no-restricted-imports, each in relative and `@/` alias form.
const dbAccess = ['drizzle-orm', 'drizzle-orm/*', '**/db/*', '@/db/*'];
const componentFiles = ['@/components/**', '@/features/*/components/**', '**/src/components/**', '**/src/features/*/components/**'];
const reactAndNative = [
  'react',
  'react-native',
  'react-native-*',
  '@react-native-*/*',
  'expo',
  'expo-*',
  '@expo/*',
  '*.rn',
  '@tanstack/*',
];
const appHooks = ['**/hooks/*', '@/hooks/*'];
const i18n = ['**/i18n', '**/i18n/*', '@/i18n', '@/i18n/*'];
const testHelpers = ['**/test/*', '@/test/*'];
const platformAdapters = '^(\\.\\.?/|@/)(.*/)?utils/';
// A file of the same feature, seen from the feature root
const sibling = (...files) => files.flatMap((file) => [`./${file}`, `@/features/*/${file}`]);
// A file of the same feature, seen from components/ at any depth
const fromComponents = (...files) => `^((\\.\\./)+|@/features/[^/]+/)(${files.join('|')})$`;

const ban = (group, message) => ({ group, message });
const banRegex = (regex, message) => ({ regex, message });
// Flat config replaces a rule's options per file instead of merging them, so each block lists all its patterns.
const restrict = (...patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

const DB_ONLY_IN_REPOSITORY = 'Only repository.ts imports db/ or drizzle-orm.';
const TEST_HELPERS_ONLY_IN_TESTS = 'Test helpers are only for tests and repository.fake.ts.';
const COMPONENT_TESTS_NEXT_TO_COMPONENT =
  'Component tests live next to the component; __tests__/ is for screen-level flows that render routes.';
const noDb = ban(dbAccess, DB_ONLY_IN_REPOSITORY);
const noTestHelpers = ban(testHelpers, TEST_HELPERS_ONLY_IN_TESTS);
const tests = ['**/*.test.ts', '**/*.test.tsx'];
// The src/ modules a build variant may import values from: pure, no React or native modules.
const VARIANT_VALUE_IMPORTS = ['utils/whisper/benchmark-clip-format', 'utils/audio/pad-pcm'];

// Folders by type. First match wins, so specific paths come first.
const elements = [
  { type: 'app', pattern: 'src/app' },
  { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
  { type: 'domain', pattern: 'src/domain' },
  { type: 'ui', pattern: 'src/components/ui' },
  { type: 'providers', pattern: 'src/hooks' },
  { type: 'db', pattern: 'src/db' },
  { type: 'utils', pattern: 'src/utils' },
  { type: 'test', pattern: 'src/test' },
  { type: 'support', pattern: 'src/theme' },
  { type: 'i18n', pattern: 'src/i18n' }, // useT() reads the language setting
  { type: 'support', pattern: 'src/config' },
];

// Single files belong to no folder element, so boundaries 7 classifies them with file descriptors.
const files = [{ pattern: 'src/container.ts', category: 'container' }];

const ofType = (...types) => types.map((t) => ({ element: { type: t } }));
const container = { file: { categories: 'container' } };
// i18n is allowed wherever support is
const supportTypes = ['support', 'i18n'];
const feature = (...names) => names.map((name) => ({ element: { type: 'feature', captured: { feature: name } } }));
const sharedForFeatures = ofType('db', 'ui', 'providers', 'utils', ...supportTypes, 'test');
const policy = (from, allow) => ({ from, allow: { to: allow } });

// Who may import whom. Anything not listed is an error.
const policies = [
  // domain/ is the shared kernel: every element may import it
  policy([...ofType(...new Set(elements.map((e) => e.type))), container], ofType('domain')),
  policy(ofType('app'), ofType('feature', 'ui', 'providers', 'utils', ...supportTypes)),
  policy(feature('movements'), sharedForFeatures),
  policy(feature('savings', 'recurring-expenses', 'planned-purchases', 'agent'), [
    ...sharedForFeatures,
    ...feature('movements'),
  ]),
  policy(feature('summary'), [
    ...sharedForFeatures,
    ...feature('movements', 'savings', 'recurring-expenses', 'planned-purchases'),
  ]),
  policy(ofType('ui'), ofType(...supportTypes)),
  policy(ofType('providers'), [container, ...ofType('db', ...supportTypes, 'utils')]),
  policy([container], ofType('feature', 'db', 'utils')),
  policy(ofType('db'), ofType(...supportTypes)),
  policy(ofType('utils'), ofType(...supportTypes)),
  policy(ofType('test'), ofType('db', 'providers', 'feature')),
  policy(ofType('support'), ofType('support')), // theme and config stay strict: no i18n
  policy(ofType('i18n'), ofType(...supportTypes, 'providers', 'utils')),
  // Last, so it overrides the allows above: other folders reach a feature only through index.ts,
  // or model.ts for pure code that can't load React Native (the agent definition, evals)
  {
    disallow: { to: { element: { type: 'feature', fileInternalPath: '!{index,model}.ts' } } },
    message: 'Import {{ to.element.captured.feature }} through its index.ts (or model.ts for pure code).',
  },
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'drizzle/*', '.baseline/*'],
  },

  // Size and complexity: strict for logic. Targets are complexity 8 and 40 lines; parseToolArgs (10)
  // and useVoiceAgent (44 lines, 48 before) set today's limits until they're split (docs/tech-debt.md).
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 48, skipBlankLines: true, skipComments: true }],
    },
  },

  // Screens and components: JSX inflates both numbers
  {
    files: ['src/app/**/*.tsx', 'src/components/**/*.tsx', 'src/features/*/components/**/*.tsx'],
    rules: {
      complexity: ['error', 12],
      'max-lines-per-function': ['error', { max: 100, skipBlankLines: true, skipComments: true }],
    },
  },

  // Route files declare one component: the default-exported screen or layout (.claude/rules/architecture.md)
  {
    files: ['src/app/**/*.tsx'],
    rules: { 'react/no-multi-comp': 'error' },
  },

  // Between folders
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: tests, // tests wire real providers and fakes from any layer
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': elements,
      'boundaries/files': files,
    },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', policies }],
      // A file outside every element and file descriptor is outside the architecture.
      'boundaries/no-unknown-files': 'error',
    },
  },

  // Inside a feature: one block per file kind, with disjoint files
  {
    files: ['src/features/*/model.ts', 'src/domain/**/*.ts'],
    ignores: tests,
    rules: restrict(
      noDb,
      noTestHelpers,
      ban(
        [...reactAndNative, ...appHooks, ...i18n, ...sibling('repository', 'service', 'hooks', 'components/*')],
        'model.ts and domain/ are pure: types and functions only.',
      ),
      banRegex(platformAdapters, 'model.ts and domain/ are pure: no platform adapters.'),
    ),
  },
  {
    files: ['src/features/*/repository.ts'],
    rules: restrict(
      noTestHelpers,
      ban(
        [...reactAndNative, ...appHooks, ...sibling('service', 'hooks', 'components/*')],
        'repository.ts only maps between the db and models.',
      ),
    ),
  },
  {
    files: ['src/features/*/repository.fake.ts'],
    rules: restrict(noDb),
  },
  {
    files: ['src/features/*/service.ts'],
    rules: {
      ...restrict(
        noDb,
        noTestHelpers,
        ban(
          [...reactAndNative, ...appHooks, ...sibling('hooks', 'components/*')],
          'service.ts gets data through repositories passed in as parameters.',
        ),
      ),
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: sibling('repository'),
              allowTypeImports: true,
              message: 'Import the repository interface with import type.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/*/hooks.ts'],
    rules: restrict(
      noDb,
      noTestHelpers,
      ban(sibling('repository', 'components/*'), 'hooks.ts calls services from useServices().'),
    ),
  },
  {
    files: ['src/features/*/components/**'],
    ignores: tests,
    rules: restrict(
      noDb,
      noTestHelpers,
      banRegex(fromComponents('repository', 'service'), 'Components get data through the feature hooks.'),
      ban(
        ['@tanstack/*', '**/hooks/services', '@/hooks/services', '**/hooks/queryKeys', '@/hooks/queryKeys'],
        'Components get data through the feature hooks.',
      ),
    ),
  },
  {
    // Any other feature file, such as index.ts or a helper
    files: ['src/features/**/*.{ts,tsx}'],
    ignores: [
      ...tests,
      'src/features/*/model.ts',
      'src/features/*/repository.ts',
      'src/features/*/repository.fake.ts',
      'src/features/*/service.ts',
      'src/features/*/hooks.ts',
      'src/features/*/components/**',
    ],
    rules: restrict(noDb, noTestHelpers),
  },

  // Screen-level flow tests render routes; component tests live next to the component.
  // jest.mock() and jest.requireActual() are calls, not imports, so they stay allowed (so does a plain
  // require(), since no-require-imports is off for tests).
  {
    files: ['__tests__/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: componentFiles,
              allowTypeImports: true,
              message: COMPONENT_TESTS_NEXT_TO_COMPONENT,
            },
          ],
        },
      ],
    },
  },

  // Build variants (docs/build-variants.md): src/ never knows variants exist
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': [
        'error',
        { zones: [{ target: './src', from: './variants', message: 'src/ never imports a build variant.' }] },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "Identifier[name='BUILD_VARIANT'], Literal[value='BUILD_VARIANT']",
          message: 'src/ never reads BUILD_VARIANT; dev behavior lives in variants/.',
        },
      ],
    },
  },
  // Variant files import types from anywhere in src/, but values only from pure, non-native modules
  {
    files: ['variants/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: `^(@/|(\\.\\./)+src/)(?!(${VARIANT_VALUE_IMPORTS.join('|')})$)`,
              allowTypeImports: true,
              message: 'Variants import values from src/ only through VARIANT_VALUE_IMPORTS (eslint.config.js).',
            },
          ],
        },
      ],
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
