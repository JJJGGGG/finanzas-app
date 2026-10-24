import { Language } from '@/utils/settings/language-setting';
import { ENTITIES } from './whisper-entities';

// Record<Language, ...> forces an example sentence for every supported language.
const EXAMPLE_SENTENCES: Record<Language, string> = {
  es: "Registra un gasto de cuatro mil quinientos pesos en comida.",
  en: "Register an expense of four thousand five hundred pesos for food.",
};

export function buildWhisperPrompt(language: Language): string {
  const exampleSentence = EXAMPLE_SENTENCES[language];

  if (ENTITIES.length === 0) {
    return exampleSentence;
  }

  return `${exampleSentence} ${ENTITIES.join(", ")}.`;
}
