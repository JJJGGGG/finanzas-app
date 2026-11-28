import { AppText } from '@/components/ui/app-text';
import { useT } from '@/i18n';
import { color, radius, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';
import type { Draft } from '../model';

/** The card collapsed after the user saved or discarded the draft. */
export function DraftOutcome({ draft }: { draft: Draft }) {
  const t = useT();
  const saved = draft.status === 'saved';
  const tone = saved ? color.status.success.text : color.text.secondary;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.collapsed, { backgroundColor: saved ? color.status.success.surface : color.surface.muted }]}>
      <MaterialCommunityIcons name={saved ? 'check-circle' : 'close-circle-outline'} size={20} color={tone} />
      <AppText variant="bodyStrong" style={{ color: tone }}>
        {saved ? t.confirmation.saved(draft.values.name) : t.confirmation.discarded}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  collapsed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    padding: space[3],
    borderRadius: radius.md,
    alignSelf: 'stretch',
  },
});
