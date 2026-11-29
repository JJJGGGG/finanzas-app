import Constants from 'expo-constants';
import { getBuildLabel } from './build-label';

/** The app's version and Android build number (`versionCode`), as set in app.json; null when unset. */
export function getAppVersion(): { version: string | null; buildNumber: string | null } {
  const config = Constants.expoConfig;
  return {
    version: config?.version ?? null,
    buildNumber: config?.android?.versionCode?.toString() ?? null,
  };
}

/** Everything the drawer's version line shows: the app version, build number and build label. */
export function getVersionInfo() {
  return { ...getAppVersion(), buildLabel: getBuildLabel() };
}
