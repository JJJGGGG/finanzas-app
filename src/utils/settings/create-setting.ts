import Storage from 'expo-sqlite/kv-store';

/** A setting in the key-value store: read synchronously (for first render), saved asynchronously. */
export type Setting<T> = {
  get: () => T;
  save: (value: T) => Promise<void>;
};

/**
 * `parse` turns the stored string, or null when nothing is stored, into a value and falls back to
 * the default on anything unexpected; `serialize` turns a value into the string to store.
 */
export function createSetting<T>(
  key: string,
  parse: (stored: string | null) => T,
  serialize: (value: T) => string,
): Setting<T> {
  return {
    get: () => parse(Storage.getItemSync(key)),
    save: async (value) => {
      await Storage.setItem(key, serialize(value));
    },
  };
}
