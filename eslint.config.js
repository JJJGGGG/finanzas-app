// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const boundaries = require('eslint-plugin-boundaries');

// Import patterns for no-restricted-imports, each in relative and `@/` alias form.
// '**/db/*' also matches src/utils/db/*, on purpose: it's the legacy movement repository.
const dbAccess = ['drizzle-orm', 'drizzle-orm/*', '**/db/*', '@/db/*'];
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
const testHelpers = ['**/test/*', '@/test/*', '**/test-utils/*', '@/test-utils/*'];
// Platform adapters; utils/money is pure formatting and parsing, so models may use it.
const utilsExceptMoney = '^(\\.\\.?/|@/)(.*/)?utils/(?!money/)';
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
const noDb = ban(dbAccess, DB_ONLY_IN_REPOSITORY);
const noTestHelpers = ban(testHelpers, TEST_HELPERS_ONLY_IN_TESTS);
const tests = ['**/*.test.ts', '**/*.test.tsx'];

// Folders by type. First match wins, so specific paths come first.
// 'legacy' = not migrated yet: may import anything. Empty by Phase 5.
const elements = [
  { type: 'legacy', pattern: 'src/hooks/agent' },
  // Agent code, moves into features/agent in Phase 4
  { type: 'legacy', pattern: 'src/hooks/use-whisper.tsx', mode: 'file' },
  { type: 'legacy', pattern: 'src/hooks/use-microphone-recording.tsx', mode: 'file' },
  { type: 'app', pattern: 'src/app' },
  { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
  { type: 'domain', pattern: 'src/domain' },
  { type: 'ui', pattern: 'src/components/ui' },
  { type: 'legacy', pattern: 'src/components' },
  { type: 'providers', pattern: 'src/hooks' },
  { type: 'container', pattern: 'src/container.ts', mode: 'file' },
  { type: 'db', pattern: 'src/db' },
  { type: 'utils', pattern: 'src/utils' },
  { type: 'test', pattern: 'src/test' },
  { type: 'test', pattern: 'src/test-utils' }, // Phase 5 merges it into src/test
  { type: 'support', pattern: 'src/theme' },
  { type: 'i18n', pattern: 'src/i18n' }, // useT() reads the language setting
  { type: 'support', pattern: 'src/config' },
];

const ofType = (...types) => types.map((t) => ({ element: { type: t } }));
// i18n is allowed wherever support is
const supportTypes = ['support', 'i18n'];
const feature = (...names) => names.map((name) => ({ element: { type: 'feature', captured: { feature: name } } }));
// MoneyText is still in legacy src/components/money/; Phase 5 gives it a home and removes this
const legacyMoneyText = { element: { type: 'legacy', fileInternalPath: 'money/*' } };
const sharedForFeatures = [
  ...ofType('domain', 'db', 'ui', 'providers', 'utils', ...supportTypes, 'test'),
  legacyMoneyText,
];
const policy = (from, allow) => ({ from, allow: { to: allow } });

// Who may import whom. Anything not listed is an error.
const policies = [
  // Phase 5 removes 'legacy' and 'db' from app
  policy(ofType('app'), [
    ...ofType('feature', 'ui', 'providers', 'domain', 'utils', ...supportTypes),
    ...ofType('legacy', 'db'),
  ]),
  policy(ofType('legacy'), [
    ...ofType('feature', 'ui', 'providers', 'domain', 'utils', ...supportTypes),
    ...ofType('legacy', 'db', 'container', 'test'),
  ]),
  policy(feature('movements'), sharedForFeatures),
  policy(feature('savings', 'recurring-expenses', 'planned-purchases', 'agent'), [
    ...sharedForFeatures,
    ...feature('movements'),
  ]),
  policy(feature('summary'), [
    ...sharedForFeatures,
    ...feature('movements', 'savings', 'recurring-expenses', 'planned-purchases'),
  ]),
  policy(ofType('ui'), ofType(...supportTypes, 'domain')),
  policy(ofType('providers'), ofType('container', 'db', ...supportTypes, 'utils')),
  policy(ofType('container'), ofType('feature', 'db', 'domain', 'utils')),
  policy(ofType('db'), ofType(...supportTypes)),
  policy(ofType('utils'), ofType(...supportTypes, 'domain', 'db')), // Phase 5 removes 'db'
  policy(ofType('test'), ofType('db', 'domain', 'providers', 'feature', 'legacy')), // Phase 5 removes 'legacy'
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

  // Between folders
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': elements,
    },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', policies }],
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
      banRegex(utilsExceptMoney, 'model.ts and domain/ are pure: no platform adapters.'),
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
