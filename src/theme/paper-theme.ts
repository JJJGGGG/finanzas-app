import { MD3LightTheme, MD3Theme } from 'react-native-paper';
import { colorSchemes } from './colors';
import { radius } from './tokens';

const color = colorSchemes.light;

// Paper uses `primary` for text and outlines too, so it maps to the dark accent green.
// Electric green is only applied by our own components on filled surfaces.
export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: radius.sm / 2,
  colors: {
    ...MD3LightTheme.colors,
    primary: color.text.accent,
    onPrimary: '#FFFFFF',
    primaryContainer: color.status.success.surface,
    onPrimaryContainer: color.text.primary,
    secondary: color.text.secondary,
    onSecondary: '#FFFFFF',
    secondaryContainer: color.surface.muted,
    onSecondaryContainer: color.text.primary,
    background: color.background.canvas,
    onBackground: color.text.primary,
    surface: color.surface.default,
    onSurface: color.text.primary,
    surfaceVariant: color.surface.muted,
    onSurfaceVariant: color.text.secondary,
    outline: color.border.strong,
    outlineVariant: color.border.subtle,
    error: color.status.danger.text,
    onError: '#FFFFFF',
    errorContainer: color.status.danger.surface,
    onErrorContainer: color.status.danger.text,
    inverseSurface: color.surface.inverse,
    inverseOnSurface: color.text.onInverse,
    backdrop: color.scrim,
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: 'transparent',
      level1: color.surface.default,
      level2: color.surface.default,
      level3: color.surface.default,
    },
  },
};
