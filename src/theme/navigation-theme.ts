import { DefaultTheme } from 'expo-router';
import { colorSchemes } from './colors';

const color = colorSchemes.light;

export const navigationTheme: typeof DefaultTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: color.text.accent,
    background: color.background.canvas,
    card: color.surface.default,
    text: color.text.primary,
    border: color.border.subtle,
    notification: color.status.danger.text,
  },
};
