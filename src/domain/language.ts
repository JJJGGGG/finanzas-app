export const LANGUAGES = ['es', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

/** The Intl locale each language formats money and dates with. */
export const LOCALES: Record<Language, string> = { es: 'es-CL', en: 'en-US' };
