# Dev tooling

- **Decision:** The app has no separate dev-only views (screens or routes); one is added only when the user explicitly allows it and there is no other way to get the result.
  - **Why:** A dev-tools side of the app is costly to maintain, and dev behavior can usually live inside the normal screens behind a flag.
  - **Implications:**
    - Approved so far: the design-system lookbook, built as the `storybook` build variant (see `docs/build-variants.md`).
- **Decision:** Dev-only behavior in the app runs inside the normal screens, gated by `__DEV__` and an off-by-default `EXPO_PUBLIC_*` flag in `.env`, exposed through `src/config/app-config.ts`.
  - **Why:** Production builds strip `__DEV__` code, and the flag keeps dev builds behaving normally unless asked.
  - **Implications:**
    - Current flags: `WHISPER_BENCHMARK_RECORDING` (see `docs/benchmarks/whisper-benchmark.md`), `LOG_AGENT_TOOLS` and `LOG_AGENT_PROMPT` (agent logs).
    - A flag is read through one helper that combines it with `__DEV__` (such as `isWhisperBenchmarkRecording()`), never checked on its own.
    - No new flags are added: new dev- or test-only behavior is a build variant (see the build-variants decision in `architecture.md`).
- **Decision:** Benchmarks and evaluators run on the computer under `evals/`.
  - **Why:** Desktop tools can be rerun and tweaked without rebuilding the app.
  - **Implications:**
    - Device-only measures (speed, RAM) are checked by hand on the phone with dev logs and adb.
