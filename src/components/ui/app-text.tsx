import { color, compactMaxFontScale, type, TypeRole } from '@/theme';
import { StyleSheet, Text, TextProps } from 'react-native';

export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'onAccent' | 'onInverse';

const toneColor: Record<TextTone, string> = {
  primary: color.text.primary,
  secondary: color.text.secondary,
  tertiary: color.text.tertiary,
  accent: color.text.accent,
  danger: color.status.danger.text,
  onAccent: color.text.onAccent,
  onInverse: color.text.onInverse,
};

type AppTextProps = TextProps & {
  variant?: TypeRole;
  tone?: TextTone;
  /** Caps font scaling for compact UI such as badges and chips. */
  compact?: boolean;
};

export function AppText({ variant = "body", tone = 'primary', compact, style, ...rest }: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={compact ? compactMaxFontScale : undefined}
      style={[type[variant], { color: toneColor[tone] }, style]}
      {...rest}
    />
  );
}

export const textStyles = StyleSheet.create(type);
