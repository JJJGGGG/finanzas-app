---
name: expo
description: Expo SDK version, and when to read its versioned docs.
paths:
  - "src/**"
  - "app.json"
---

# Expo

- **Decision:** The project uses Expo SDK v58.
  - **Why:** It is the current SDK, which the app targets for its native modules (expo-sqlite, expo-router, audio).
  - **Implications:** v58 may be newer than an agent's training data, so when an Expo API fails with a type or runtime error, the agent reads the matching page in https://docs.expo.dev/versions/v58.0.0/.
