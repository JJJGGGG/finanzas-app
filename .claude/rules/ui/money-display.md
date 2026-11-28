---
name: money-display
description: How amounts are rendered (MoneyText) and where money formatting lives.
paths:
  - "src/app/**/*.tsx"
  - "src/components/**/*.tsx"
  - "src/features/*/components/**/*.tsx"
  - "src/utils/money/**"
---

# Money display

- **Decision:** Every amount is rendered through `MoneyText`, which shows a sign, a direction arrow and a spoken label, uses tabular figures and respects the mask setting.
  - **Why:** Amounts look and read the same everywhere.
  - **Implications:**
    - Raw numbers are never shown in the UI.
    - Income and expense are told apart by sign and arrow, not only by color (see the WCAG decision in `accessibility.md`).
- **Decision:** Money formatting lives only in `src/utils/money/format-money.ts`.
  - **Why:** One formatter keeps the locale and currency rules consistent.
