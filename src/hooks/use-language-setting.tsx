import { Language } from '@/domain/language';
import { getLanguageSetting, saveLanguageSetting } from '@/utils/settings/language-setting';
import { createContext, ReactNode, useContext, useState } from 'react';

interface LanguageSettingContextProps {
  language: Language;
  setLanguage: (language: Language) => Promise<void>;
}

const LanguageSettingContext = createContext<LanguageSettingContextProps | undefined>(undefined);

export function LanguageSettingProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getLanguageSetting);

  const setLanguage = async (newLanguage: Language) => {
    await saveLanguageSetting(newLanguage);
    setLanguageState(newLanguage);
  };

  return (
    <LanguageSettingContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageSettingContext.Provider>
  );
}

export function useLanguageSetting() {
  const context = useContext(LanguageSettingContext);
  if (!context) throw new Error('useLanguageSetting must be executed inside a LanguageSettingProvider.');
  return context;
}
