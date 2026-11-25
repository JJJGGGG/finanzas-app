import { color, elevation, radius, space } from '@/theme';
import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

type CardProps = {
  children: ReactNode;
  variant?: 'default' | 'raised';
  radiusSize?: 'md' | 'lg';
  style?: ViewStyle;
};

export function Card({ children, variant = 'default', radiusSize = 'md', style }: CardProps) {
  return (
    <View
      style={[
        styles.base,
        { borderRadius: radius[radiusSize] },
        variant === 'raised' ? elevation[2] : elevation[1],
        style,
      ]}>
      {children}
    </View>
  );
}

export function Divider({ inset }: { inset?: boolean }) {
  return <View style={[styles.divider, inset && { marginLeft: space[4] }]} />;
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: color.surface.default,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.border.subtle,
    padding: space[4],
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: color.border.subtle },
});
