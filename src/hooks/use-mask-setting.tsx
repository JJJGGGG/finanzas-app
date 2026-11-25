import { getMaskAmountsSetting, saveMaskAmountsSetting } from '@/utils/settings/mask-setting';
import { createContext, ReactNode, useContext, useState } from 'react';

interface MaskSettingContextProps {
  masked: boolean;
  setMasked: (masked: boolean) => Promise<void>;
}

const MaskSettingContext = createContext<MaskSettingContextProps | undefined>(undefined);

export function MaskSettingProvider({ children }: { children: ReactNode }) {
  const [masked, setMaskedState] = useState<boolean>(getMaskAmountsSetting);

  const setMasked = async (value: boolean) => {
    setMaskedState(value);
    await saveMaskAmountsSetting(value);
  };

  return (
    <MaskSettingContext.Provider value={{ masked, setMasked }}>
      {children}
    </MaskSettingContext.Provider>
  );
}

export function useMaskSetting() {
  const context = useContext(MaskSettingContext);
  if (!context) throw new Error('useMaskSetting must be executed inside a MaskSettingProvider.');
  return context;
}
