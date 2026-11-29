import Constants from 'expo-constants';
import { getAppVersion, getVersionInfo } from './app-version';

jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: null } }));

const constants = Constants as { expoConfig: unknown };

it('reads the version and the Android versionCode from the app config', () => {
  constants.expoConfig = { version: '1.2.0', android: { versionCode: 7 } };

  expect(getAppVersion()).toEqual({ version: '1.2.0', buildNumber: '7' });
});

it('returns null for what the config leaves unset', () => {
  constants.expoConfig = null;

  expect(getAppVersion()).toEqual({ version: null, buildNumber: null });
});

it('adds the build label, null in the normal app', () => {
  constants.expoConfig = { version: '1.2.0', android: { versionCode: 7 } };

  expect(getVersionInfo()).toEqual({ version: '1.2.0', buildNumber: '7', buildLabel: null });
});
