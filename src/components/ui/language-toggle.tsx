import { AppText } from '@/components/ui/app-text';
import { Language } from '@/domain/language';
import { messages, useT } from '@/i18n';
import { color, minTouchTarget, space } from '@/theme';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

// Language names are written in their own language so they can be found from either one.
const OPTIONS: { value: Language; label: string }[] = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
];

/** App-wide language: UI copy, Whisper language and prompt, agent replies, money and date formatting. */
type LanguageToggleProps = {
  language: Language;
  onChange: (language: Language) => Promise<void>;
};

export function LanguageToggle({ language, onChange }: LanguageToggleProps) {
  const t = useT();

  async function change(value: string) {
    const next = value as Language;
    if (next === language) return;
    await onChange(next);
    AccessibilityInfo.announceForAccessibility(messages[next].settings.languageChanged);
  }

  return (
    <View style={styles.root}>
      <AppText variant="label" tone="secondary" accessibilityRole="header">
        {t.settings.language}
      </AppText>
      <SegmentedButtons
        value={language}
        onValueChange={change}
        // Selected segment uses the accent surface, not electric green (one green element per screen).
        theme={{ colors: { secondaryContainer: color.status.success.surface, onSecondaryContainer: color.text.primary } }}
        buttons={OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
          accessibilityLabel: option.label,
          showSelectedCheck: true,
          style: styles.segment,
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space[2] },
  segment: { minHeight: minTouchTarget, justifyContent: 'center' },
});
