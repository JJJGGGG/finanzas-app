import Storage from 'expo-sqlite/kv-store';

export const LANGUAGES = ["es", "en"] as const;

export type Language = typeof LANGUAGES[number];

export const DEFAULT_LANGUAGE: Language = "es";

const LANGUAGE_KEY = "language";

function isLanguage(value: string | null): value is Language {
  return LANGUAGES.includes(value as Language);
}

export function getLanguageSetting(): Language {
  const storedLanguage = Storage.getItemSync(LANGUAGE_KEY);

  return isLanguage(storedLanguage) ? storedLanguage : DEFAULT_LANGUAGE;
}

export async function saveLanguageSetting(language: Language) {
  await Storage.setItem(LANGUAGE_KEY, language);
}
