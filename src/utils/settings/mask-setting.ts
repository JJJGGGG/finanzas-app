import { createSetting } from './create-setting';

const maskAmountsSetting = createSetting<boolean>(
  'mask-amounts',
  (stored) => stored === 'true',
  (masked) => String(masked),
);

export const getMaskAmountsSetting = maskAmountsSetting.get;
export const saveMaskAmountsSetting = maskAmountsSetting.save;
