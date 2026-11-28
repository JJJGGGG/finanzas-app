# Build variants

> **Status: planned design, NOT implemented yet.** Nothing below exists in the code today. The current dev flags (`EXPO_PUBLIC_WHISPER_BENCHMARK_RECORDING`, `EXPO_PUBLIC_LOG_AGENT_TOOLS`, `EXPO_PUBLIC_LOG_AGENT_PROMPT`) are known debt, tracked in `docs/tech-debt.md`.

## Rule

No dev flags in `src/`. Dev- or test-only behavior is a build variant.

## Why

- **Dev code never ships:** a release build is built without a variant, so variant files are never in its bundle.
- **`src/` never knows fakes exist:** the app code imports the real adapter; the swap happens in the bundler.
- **No dev branches in `src/`:** the app code has no `if (flag)` paths for dev behavior; it lives in the replacement files.
- **Release-like dev builds:** a variant can be built in release mode (`__DEV__` false, production performance), which `__DEV__`-gated flags can't, since they turn off in exactly those builds.

## How

- `BUILD_VARIANT` unset means the normal app.
- `metro.config.js` holds a `SWAPS` map per variant: real file path → replacement file path.
- `resolver.resolveRequest` resolves the request normally first, then swaps by the **resolved file path**. Matching on the resolved path catches `@/` aliases and relative imports alike.
- An unknown `BUILD_VARIANT` fails the build.

Sketch:

```js
const SWAPS = {
  bench: { 'src/utils/whisper/benchmark-clips.ts': 'variants/bench/benchmark-clips.ts' },
  e2e: { /* ... */ },
};

const variant = process.env.BUILD_VARIANT;
if (variant && !SWAPS[variant]) throw new Error(`Unknown BUILD_VARIANT: ${variant}`);

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolved = context.resolveRequest(context, moduleName, platform);
  const swap = variant && resolved.type === 'sourceFile' && SWAPS[variant][relative(resolved.filePath)];
  return swap ? { type: 'sourceFile', filePath: absolute(swap) } : resolved;
};
```

## Replacement files

- They live in `variants/<name>/`, outside `src/`.
- An adapter replacement has the same exports as the real `src/utils/` adapter it replaces, each typed as `typeof Real.x`, so the type check fails if the real adapter's API changes.
- Each contains a marker string (for example `__BUILD_VARIANT_BENCH__`) for the release check.

## Guardrails

- **Swap targets:** swaps only target `src/utils/` adapters, plus the app entry for the future `storybook` variant.
- **Lint:** `src/` may not read `BUILD_VARIANT` or import from `variants/`.
- **Release check:** a release-bundle check fails if any marker string is in the bundle.
- **Metro cache:** variant build scripts clear the Metro cache, so a cached resolution from another variant can't leak in.

## Planned variants

- **`bench`:** replaces `EXPO_PUBLIC_WHISPER_BENCHMARK_RECORDING` and `EXPO_PUBLIC_LOG_AGENT_*`. Prerequisite: those flags are read today in `src/features/agent/` and `src/config/app-config.ts`, so the benchmark recording and the agent logging first move behind `src/utils/` adapters that `bench` can swap.
- **`e2e`:** Maestro fakes.
- **`storybook`:** a lookbook of the design system, swapping the app entry. Approved as a dev-only view (see `.claude/rules/dev-tooling.md`).
