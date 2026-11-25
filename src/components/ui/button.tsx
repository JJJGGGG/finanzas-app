import { color, minTouchTarget, radius, space, type } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: ComponentProps<typeof MaterialCommunityIcons>['name'];
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
};

const fg: Record<Variant, string> = {
  primary: color.text.onAccent,
  secondary: color.text.primary,
  tertiary: color.text.accent,
  destructive: color.status.danger.text,
};

export function Button({ label, onPress, variant = 'primary', icon, disabled, loading, accessibilityHint }: ButtonProps) {
  const inactive = disabled || loading;
  const textColor = inactive ? color.text.tertiary : fg[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && { backgroundColor: pressed ? color.action.primaryPressed : color.action.primary },
        variant === 'secondary' && styles.outlined,
        variant === 'destructive' && styles.outlined,
        (variant === 'tertiary' || variant === 'secondary' || variant === 'destructive') &&
          pressed && { backgroundColor: color.surface.muted },
        inactive && variant !== 'tertiary' && styles.disabled,
      ]}>
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          icon && <MaterialCommunityIcons name={icon} size={18} color={textColor} />
        )}
        <Text style={[type.label, { color: textColor }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTouchTarget,
    minWidth: minTouchTarget,
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outlined: { borderWidth: 1, borderColor: color.border.strong },
  disabled: { backgroundColor: color.surface.muted, borderColor: color.surface.muted },
  content: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
});
