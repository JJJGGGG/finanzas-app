---
name: accessibility
description: WCAG AA rules for contrast, touch targets, labels, text scaling and screen reader announcements.
paths:
  - "src/app/**/*.tsx"
  - "src/components/**/*.tsx"
  - "src/features/*/components/**/*.tsx"
  - "src/theme/**"
---

# Accessibility

- **Decision:** The app meets WCAG 2.2 AA.
  - **Why:** The app must be usable by people with visual, motor or hearing impairments, and AA is the widely accepted standard.
  - **Implications:**
    - Text has a contrast of at least 4.5:1 and UI boundaries at least 3:1, so every new color pair is checked before it is used.
    - Every pressable element has an `accessibilityLabel` and a role.
    - Text scales with the system font size.
    - State changes (such as "listening", "saved" or errors) are announced to screen readers.
    - Meaning is never shown by color alone.
- **Decision:** Every pressable element is at least 44pt (iOS) or 48dp (Android), using `minTouchTarget` or `hitSlop`.
  - **Why:** These are Apple's and Google's design guideline sizes, stricter than the 24px WCAG AA minimum.
- **Decision:** Only badges and chips cap text scaling, using the `compact` option.
  - **Why:** Badges and chips break their layout at very large text sizes, while all other text must scale freely.
