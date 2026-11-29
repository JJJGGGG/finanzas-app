import { AppText } from '@/components/ui/app-text';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { useRecordBarInset } from '@/components/ui/screen';
import { Language } from '@/domain/language';
import { useT } from '@/i18n';
import { color, space } from '@/theme';
import { StyleSheet, View } from 'react-native';

/** What the version line shows; null parts are left out. `buildLabel` names a dev build variant. */
export type VersionInfo = {
  version: string | null;
  buildNumber: string | null;
  buildLabel: string | null;
};

type DrawerFooterProps = {
  language: Language;
  onLanguageChange: (language: Language) => Promise<void>;
  versionInfo: VersionInfo;
};

/** "Versión 1.0.0 (7) · BENCH", or null without a version. */
function formatVersionLine(prefix: string, { version, buildNumber, buildLabel }: VersionInfo): string | null {
  if (!version) return null;
  const build = buildNumber ? ` (${buildNumber})` : '';
  const label = buildLabel ? ` · ${buildLabel}` : '';
  return `${prefix} ${version}${build}${label}`;
}

/** The drawer's footer with the language toggle and the version line, kept above the floating record bar. */
export function DrawerFooter({ language, onLanguageChange, versionInfo }: DrawerFooterProps) {
  const recordBarInset = useRecordBarInset();
  const t = useT();
  const versionLine = formatVersionLine(t.settings.version, versionInfo);
  return (
    <View testID="drawer-footer" style={[styles.footer, { paddingBottom: recordBarInset + space[4] }]}>
      <LanguageToggle language={language} onChange={onLanguageChange} />
      {versionLine && (
        <AppText variant="caption" tone="tertiary" style={styles.version}>
          {versionLine}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: space[4],
    paddingTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border.subtle,
  },
  version: {
    marginTop: space[2],
  },
});
