import { useLanguageSetting } from '@/hooks/use-language-setting';
import { Language } from '@/utils/settings/language-setting';
import { en } from './en';
import { es } from './es';

export type Messages = typeof es;

/** Typed as a full Record, so adding a language without a dictionary fails to compile. */
export const messages: Record<Language, Messages> = { es, en };

/** UI copy for the language chosen in the app setting. */
export function useT(): Messages {
  const { language } = useLanguageSetting();
  return messages[language];
}

/** Display label for a stored category value (DB values stay in Spanish). */
export function categoryLabel(t: Messages, category: string): string {
  return t.categories[category] ?? category;
}
