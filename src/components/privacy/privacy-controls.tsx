import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { useMaskSetting } from '@/hooks/use-mask-setting';
import { color, minTouchTarget, radius, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button as PaperButton, Dialog, Portal, Text } from 'react-native-paper';

export function PrivacyBadge() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tus datos se quedan en tu dispositivo"
        accessibilityHint="Muestra cómo se protegen tus datos"
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={styles.touch}>
        <View style={styles.badge}>
          <MaterialCommunityIcons name="shield-lock-outline" size={14} color={color.text.accent} />
          <AppText variant="caption" tone="accent" compact>
            En tu dispositivo
          </AppText>
        </View>
      </Pressable>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Icon icon="shield-lock-outline" />
          <Dialog.Title style={styles.center}>Privado por diseño</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Tu voz y tus datos se procesan en este teléfono. Sin cuenta, sin nube. Solo se usa internet para descargar
              los modelos una vez.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setOpen(false)}>Entendido</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

export function MaskToggle() {
  const { masked, setMasked } = useMaskSetting();
  return (
    <IconButton
      icon={masked ? 'eye-off-outline' : 'eye-outline'}
      accessibilityLabel={masked ? 'Mostrar montos' : 'Ocultar montos'}
      selected={masked}
      onPress={() => setMasked(!masked)}
    />
  );
}

export function PrivacyHeaderActions() {
  return (
    <View style={styles.actions}>
      <PrivacyBadge />
      <MaskToggle />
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
