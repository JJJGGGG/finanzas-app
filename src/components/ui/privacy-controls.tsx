import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { useT } from '@/i18n';
import { color, minTouchTarget, radius, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button as PaperButton, Dialog, Portal, Text } from 'react-native-paper';

export function PrivacyBadge() {
  const [open, setOpen] = useState(false);
  const t = useT();

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.privacy.badgeLabel}
        accessibilityHint={t.privacy.badgeHint}
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={styles.touch}>
        <View style={styles.badge}>
          <MaterialCommunityIcons name="shield-lock-outline" size={14} color={color.text.accent} />
          <AppText variant="caption" tone="accent" compact>
            {t.privacy.badge}
          </AppText>
        </View>
      </Pressable>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Icon icon="shield-lock-outline" />
          <Dialog.Title style={styles.center}>{t.privacy.dialogTitle}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {t.privacy.dialogBody}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setOpen(false)}>{t.privacy.dialogOk}</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

type MaskToggleProps = {
  masked: boolean;
  onChange: (masked: boolean) => void;
};

export function MaskToggle({ masked, onChange }: MaskToggleProps) {
  const t = useT();
  return (
    <IconButton
      icon={masked ? 'eye-off-outline' : 'eye-outline'}
      accessibilityLabel={masked ? t.money.show : t.money.hide}
      selected={masked}
      onPress={() => onChange(!masked)}
    />
  );
}

export function PrivacyHeaderActions(maskProps: MaskToggleProps) {
  return (
    <View style={styles.actions}>
      <PrivacyBadge />
      <MaskToggle {...maskProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  touch: { minHeight: minTouchTarget, justifyContent: 'center' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[2],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: color.surface.muted,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginRight: space[2] },
  center: { textAlign: 'center' },
});
