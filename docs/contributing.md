# Contributing

## Branches

- **`main`:** the integration branch. Every change reaches it through a pull request; nobody pushes to it directly.
- **`release`:** stable code only. It moves forward when a version ships.
- **Feature branches:** branch from `main` and name the branch by the kind of change:
  - `feature/…`: new functionality.
  - `fix/…`: bug fixes.
  - `docs/…`: documentation only.
  - `chore/…`: tooling, dependencies, CI, cleanup.

## Flow

1. **Change:** create a branch from `main`, commit, and open a pull request to `main`.
2. **Ship:** open a pull request from `main` to `release`. After it merges, tag the release on `release` (for example `git tag v1.2.0 && git push origin v1.2.0`).
3. **Hotfix:** branch `fix/…` from `release`, open a pull request to `release`, then open a second pull request merging the fix into `main`, so the two branches don't drift apart.

## Checks

- **CI:** `.github/workflows/ci.yml` runs on every pull request to `main` and `release`: `npm ci`, `npm run lint`, `npx tsc --noEmit` and `npm test -- --silent`. A pull request merges only when CI passes (enforced by branch protection on `main` and `release` requiring the `checks` job).
- **Pre-push hook:** husky (`.husky/pre-push`) runs lint, the type check and the tests before every `git push`. `npm install` sets it up.
- **Bypassing the hook:** in an emergency, `git push --no-verify` skips it. CI still runs the same checks on the pull request, so a broken push still can't merge.

## Native builds

- `npm run android:arm64`: build and run on an arm64 phone (64-bit only, much faster since llama.rn's C++ compiles for one architecture). Use it for day-to-day work on a modern phone.
- `npm run android`: build and run for every architecture. Use it for 32-bit phones and the x86/x86_64 emulators.
- Without the script's override, Gradle builds every architecture listed in `reactNativeArchitectures` (generated `android/gradle.properties`), so other builds, such as release builds, are unaffected.

## Build variants

- Dev- or test-only behavior is a build variant, not a flag in `src/`: see `docs/build-variants.md` (planned, not implemented yet).
