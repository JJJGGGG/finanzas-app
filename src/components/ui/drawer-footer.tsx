import { LanguageToggle } from '@/components/ui/language-toggle';
import { useRecordBarInset } from '@/components/ui/screen';
import { Language } from '@/domain/language';
import { color, space } from '@/theme';
import { StyleSheet, View } from 'react-native';

type DrawerFooterProps = {
  language: Language;
  onLanguageChange: (language: Language) => Promise<void>;
};

/** The drawer's footer with the language toggle, kept above the floating record bar. */
export function DrawerFooter({ language, onLanguageChange }: DrawerFooterProps) {
  const recordBarInset = useRecordBarInset();
  return (
    <View testID="drawer-footer" style={[styles.footer, { paddingBottom: recordBarInset + space[4] }]}>
      <LanguageToggle language={language} onChange={onLanguageChange} />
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
});
