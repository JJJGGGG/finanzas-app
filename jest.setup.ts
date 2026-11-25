// Global mocks for native modules that have no JS implementation under Jest.

process.env.EXPO_PUBLIC_DB_NAME = 'test.db';

jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => (store.has(key) ? store.get(key)! : null),
      setItem: async (key: string, value: string) => {
        store.set(key, value);
      },
      clear: async () => store.clear(),
    },
  };
});

jest.mock('llama.rn', () => ({ initLlama: jest.fn() }));
