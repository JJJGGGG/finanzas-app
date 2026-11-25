# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

# Design system (mandatory for all UI work)

All UI must use the design system in `src/theme/` and the components in `src/components/ui/`. Styling stays `StyleSheet.create` plus react-native-paper (MD3). Don't add another styling library.

- **Tokens only:** never write literal colors, font sizes, spacing or radii in components. Import them from `@/theme` (`color`, `type`, `space`, `radius`, `elevation`, `minTouchTarget`). Need a new value? Add a role to `src/theme/` first, and keep the scales small.
  - Colors are named by role (`color.text.secondary`), never by appearance. Add new roles to `colorSchemes.light` in `src/theme/colors.ts`, keyed by scheme so a dark theme can be added later.
  - Spacing is a 4pt scale accessed with brackets: `space[4]`, not `space.4` (that is a syntax error).
  - Fonts are system only (SF Pro / Roboto): don't set `fontFamily`.
- **Reuse components:**
  - Text: `AppText` (prop `variant`, not `role`, which clashes with RN's accessibility `role`).
  - Controls: `Button`, `IconButton`.
  - Layout: `Screen`, `Card`, `Divider`.
  - Feedback: `InlineBanner`, `EmptyState`.
  - Domain: `MoneyText`, `PrivacyBadge`, `MaskToggle`, `MovementList`, `VoiceButton`, `ConfirmationCard`.
  - Extend one of these before creating a parallel component.
- **Electric green (`color.action.primary`):**
  - **Fill only:** always with `color.text.onAccent` (near-black) on top, at most one green element per screen.
  - **Never as text or thin lines:** green on white is 1.6:1. Use `color.text.accent` (#127A3E) for green text.
  - **Icon-only green controls** need the 2pt `color.surface.inverse` ring.
- **Money:**
  - Every amount renders through `MoneyText` (sign + arrow + spoken label, tabular figures, respects the mask setting). Never show raw numbers or signal income/expense by color alone.
  - Formatting lives in `src/utils/money/format-money.ts`.
- **Privacy:** don't remove the on-device cue (`PrivacyBadge`) from the headers. Copy must stay truthful: the only network use is the one-time model download.
- **Agent writes need confirmation:** the agent stages drafts. Nothing is saved without the user confirming in `ConfirmationCard`. Don't reintroduce direct writes from agent tools.
- **Accessibility (WCAG AA):**
  - **Contrast:** text needs at least 4.5:1, UI boundaries at least 3:1. Check new color pairs before using them.
  - **Touch targets:** every pressable is at least 44pt (iOS) / 48dp (Android), using `minTouchTarget` or `hitSlop`.
  - **Pressables:** each needs an `accessibilityLabel` and a role.
  - **Text size:** text must scale with the system font size. Only use `compact` on badges and chips.
  - **State changes:** announce them to screen readers.
- **React Compiler lint:** create `Animated.Value`s with `useState(() => new Animated.Value(x))`, not `useRef(...).current`. Don't call `setState` synchronously inside effects: remount with a `key` or split out a component instead.
- **UI copy** is Spanish. Use icons, never emoji.
- **Check:** `npx tsc --noEmit` and `npx expo lint` must pass with 0 errors.

The full design rationale (token tables, contrast ratios, component inventory) is in `docs/design-system.md`.

# Ongoing work

Whisper recognition improvements: read `docs/whisper-recognition-plan.md` for status, constraints and next steps before continuing.
