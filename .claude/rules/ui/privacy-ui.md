---
name: privacy-ui
description: The on-device privacy badge and keeping privacy copy truthful.
paths:
  - "src/app/**/*.tsx"
  - "src/components/**/*.tsx"
  - "src/features/*/components/**/*.tsx"
  - "src/i18n/**"
---

# Privacy in the UI

- **Decision:** The on-device cue (`PrivacyBadge`) stays in the screen headers.
  - **Why:** It tells the user that their voice and data are processed on the phone.
- **From decision:** On-device processing (`project-decisions.md`).
  - **Implications:** Privacy copy states that the only network use is the one-time model download.
