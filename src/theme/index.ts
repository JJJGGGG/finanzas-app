import { ColorRoles, colorSchemes } from './colors';
import { elevation, radius, space, type } from './tokens';

export * from './colors';
export * from './tokens';

export const color: ColorRoles = colorSchemes.light;

/** Light only for now; switch on useColorScheme() once a dark scheme exists. */
export function useTokens() {
  return { color: colorSchemes.light, space, radius, type, elevation };
}
