import Storage from 'expo-sqlite/kv-store';

const MASK_AMOUNTS_KEY = "mask-amounts";

export function getMaskAmountsSetting(): boolean {
  return Storage.getItemSync(MASK_AMOUNTS_KEY) === "true";
}

export async function saveMaskAmountsSetting(masked: boolean) {
  await Storage.setItem(MASK_AMOUNTS_KEY, String(masked));
}
