import { AppText } from '@/components/ui/app-text';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { MoneyText } from '@/components/ui/money-text';
import { TAB_BAR_HEIGHT } from '@/components/ui/screen';
import { formatDate } from '@/domain/dates';
import type { Language } from '@/domain/language';
import { useLanguageSetting } from '@/hooks/use-language-setting';
import { useMaskSetting } from '@/hooks/use-mask-setting';
import { categoryLabel, useT } from '@/i18n';
import { color, space } from '@/theme';
import { useState } from 'react';
import { SectionList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Menu } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { groupByDate, type Movement } from '../model';

type MovementListProps = {
  movements: Movement[];
};

/** Above this font scale the amount stacks below the name. */
const STACK_FONT_SCALE = 1.5;

type MovementRowProps = { item: Movement; stacked: boolean; language: Language; masked: boolean };

function MovementRow({ item, stacked, language, masked }: MovementRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useT();

  return (
    <View style={styles.row}>
      <View style={[styles.rowBody, stacked && styles.rowBodyStacked]}>
        <View style={styles.rowText}>
          <AppText variant="bodyStrong">{item.name}</AppText>
          <AppText variant="caption" tone="tertiary">
            {categoryLabel(t, item.category)}
          </AppText>
        </View>
        <MoneyText amount={item.amount} language={language} masked={masked} />
      </View>
      {/* Editar / Eliminar are not wired yet, same as before the redesign. */}
      <Menu
        visible={menuOpen}
        onDismiss={() => setMenuOpen(false)}
        anchor={
          <IconButton icon="dots-vertical" accessibilityLabel={t.movements.options(item.name)} onPress={() => setMenuOpen(true)} />
        }>
        <Menu.Item leadingIcon="pencil-outline" title={t.movements.edit} />
        <Menu.Item leadingIcon="delete-outline" title={t.movements.delete} />
      </Menu>
    </View>
  );
}

export function MovementList({ movements }: MovementListProps) {
  const { language } = useLanguageSetting();
  const { masked } = useMaskSetting();
  const t = useT();
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const stacked = fontScale >= STACK_FONT_SCALE;

  // Movements arrive ordered by date desc, so grouping keeps that order.
  const sections = groupByDate(movements).map((day) => ({ title: day.date, data: day.movements }));

  if (movements.length === 0) {
    return (
      <EmptyState
        icon="receipt-text-outline"
        title={t.movements.emptyTitle}
        description={t.movements.emptyBody}
      />
    );
  }

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => String(item.id)}
      stickySectionHeadersEnabled
      contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + space[4] }}
      renderSectionHeader={({ section }) => (
        <View style={styles.sectionHeader}>
          <AppText variant="label" tone="secondary" accessibilityRole="header">
            {formatDate(section.title, language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </AppText>
        </View>
      )}
      renderItem={({ item }) => <MovementRow item={item} stacked={stacked} language={language} masked={masked} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    backgroundColor: color.background.canvas,
    paddingHorizontal: space[4],
    paddingTop: space[4],
    paddingBottom: space[2],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface.default,
    paddingLeft: space[4],
    paddingRight: space[1],
    paddingVertical: space[1],
  },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[2] },
  rowBodyStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: space[1] },
  rowText: { flex: 1, gap: 2 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: color.border.subtle, marginLeft: space[4] },
});
