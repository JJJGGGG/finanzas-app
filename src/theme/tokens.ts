import { Platform, TextStyle, ViewStyle } from 'react-native';

export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

/** Minimum touch target: 44pt on iOS, 48dp on Android. */
export const minTouchTarget = Platform.OS === 'ios' ? 44 : 48;

// Roboto has no 600 weight, so semibold roles map to 700 or 500 on Android.
const semibold: TextStyle['fontWeight'] = Platform.OS === 'ios' ? '600' : '700';
const emphasis: TextStyle['fontWeight'] = Platform.OS === 'ios' ? '600' : '500';

export const type = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: semibold, fontVariant: ['tabular-nums'] },
  title: { fontSize: 22, lineHeight: 28, fontWeight: semibold },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: semibold },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: emphasis },
  amount: { fontSize: 16, lineHeight: 22, fontWeight: emphasis, fontVariant: ['tabular-nums'] },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} satisfies Record<string, TextStyle>;

export type TypeRole = keyof typeof type;

/** Max font scale for compact UI (badges, chips, tab labels). */
export const compactMaxFontScale = 1.4;

const shadowColor = '#111827';

export const elevation: Record<0 | 1 | 2, ViewStyle> = {
  0: {},
  1: Platform.select<ViewStyle>({
    ios: { shadowColor, shadowOffset: { width: 0, height: 1 }, shadowRadius: 3, shadowOpacity: 0.08 },
    default: { elevation: 1 },
  }),
  2: Platform.select<ViewStyle>({
    ios: { shadowColor, shadowOffset: { width: 0, height: 4 }, shadowRadius: 12, shadowOpacity: 0.12 },
    default: { elevation: 4 },
  }),
};
