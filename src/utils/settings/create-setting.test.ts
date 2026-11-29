import Storage from 'expo-sqlite/kv-store';
import { createSetting } from './create-setting';

const parse = jest.fn((stored: string | null) => (stored === null ? 0 : Number(stored)));
const serialize = jest.fn((value: number) => `${value}`);
const setting = createSetting('count', parse, serialize);

beforeEach(async () => {
  await (Storage as any).clear();
  parse.mockClear();
  serialize.mockClear();
});

describe('createSetting', () => {
  it('parses null when nothing is stored', () => {
    expect(setting.get()).toBe(0);
    expect(parse).toHaveBeenCalledWith(null);
  });

  it('stores the serialized value under its key and parses it back', async () => {
    await setting.save(42);

    expect(serialize).toHaveBeenCalledWith(42);
    expect(Storage.getItemSync('count')).toBe('42');
    expect(setting.get()).toBe(42);
  });
});
