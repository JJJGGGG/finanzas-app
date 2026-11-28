import { Language, LANGUAGES } from '@/domain/language';
import { createSetting } from './create-setting';

export const DEFAULT_LANGUAGE: Language = 'es';

function isLanguage(value: string | null): value is Language {
  return LANGUAGES.includes(value as Language);
}

const languageSetting = createSetting<Language>(
  'language',
  (stored) => (isLanguage(stored) ? stored : DEFAULT_LANGUAGE),
  (language) => language,
);

export const getLanguageSetting = languageSetting.get;
export const saveLanguageSetting = languageSetting.save;
