# Technical debt

- **Add git hooks for type checking and lint.** Run `npx tsc --noEmit` and `npx expo lint` in a pre-commit (or pre-push) hook, so checks don't depend on an agent running them and spending tokens.
- **Merge the settings helpers.** `src/utils/settings/language-setting.ts` and `mask-setting.ts` repeat the same get/parse/save code. Replace it with a typed `createSetting(key, parse, serialize)` helper. Low priority until a third setting is added.
