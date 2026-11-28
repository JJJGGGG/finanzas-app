---
name: design-tokens
description: Styling approach, design tokens (color, type, spacing, radius) and electric green usage for UI code and the theme.
paths:
  - "src/app/**/*.tsx"
  - "src/components/**/*.tsx"
  - "src/features/*/components/**/*.tsx"
  - "src/theme/**"
---

# Design tokens

Full rationale and token tables: `docs/design-system.md`.

- **Decision:** All UI is styled with `StyleSheet.create` plus react-native-paper (MD3), and no other styling library is added.
  - **Why:** One styling approach keeps the screens consistent and the design system in one place.
- **Decision:** Components never contain literal colors, font sizes, spacing or radii; they import them from `@/theme` (`color`, `type`, `space`, `radius`, `elevation`, `minTouchTarget`).
  - **Why:** The UI used to have hard-coded values scattered across screens, and tokens make every change happen in one place.
  - **Implications:** A missing value is added as a new role in `src/theme/` first, keeping the scales small.
- **Decision:** Colors are named by their role (for example `color.text.secondary`), never by their appearance.
  - **Why:** Role names stay correct when the palette changes.
  - **Implications:** New roles are added to `colorSchemes.light` in `src/theme/colors.ts`, keyed by scheme so a dark theme can be added later.
- **Decision:** Spacing uses a 4pt scale.
  - **Why:** A single base unit keeps gaps and alignments consistent across screens.
  - **Implications:** The scale is accessed with brackets, `space[4]`, because `space.4` is a syntax error.
- **Decision:** Text uses the system fonts (SF Pro on iOS, Roboto on Android).
  - **Why:** System fonts look native, need no download, and support Dynamic Type and font scaling.
  - **Implications:** `fontFamily` is never set.
- **Decision:** The primary color is electric green (`color.action.primary`).
  - **Why:** It is part of the chosen "Secure Console" direction (see `docs/design-system.md`).
  - **Implications:**
    - Green is used only as a fill, never for text or thin lines, because green on white has a contrast of 1.6:1; green text uses `color.text.accent` (#127A3E).
    - Content on a green fill uses `color.text.onAccent` (near-black).
    - Icon-only controls with a green fill have a 2pt `color.surface.inverse` ring, so their boundary reaches 3:1 contrast.
- **Decision:** Each screen has at most one green element.
  - **Why:** Green marks the main action, and it only stands out if it is rare.
