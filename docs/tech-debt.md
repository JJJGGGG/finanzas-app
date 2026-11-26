# Technical debt

- **Add git hooks for type checking and lint.** Run `npx tsc --noEmit` and `npx expo lint` in a pre-commit (or pre-push) hook, so checks don't depend on an agent running them and spending tokens.
- **Expose loading and error state from `useGastos`.** `useGastos()` in `src/utils/db/movement-repository.ts` returns only the list, so `src/app/(tabs)/(drawer)/gastos.tsx` can't tell "still loading" from "no movements", and a failed query looks like an empty list. Return `isLoading` and `error` too (or the whole `useQuery` result) and show a loading state and an error banner on the screen.
- **Merge the settings helpers.** `src/utils/settings/language-setting.ts` and `mask-setting.ts` repeat the same get/parse/save code. Replace it with a typed `createSetting(key, parse, serialize)` helper. Low priority until a third setting is added.
