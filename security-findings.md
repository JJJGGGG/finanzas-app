# Review findings

## Direct execution

### D1 — src/hooks/agent/useMovementsAgent.tsx
- **Description:** In `addNewExpense` the negated amount is placed before `...params`, so the spread overwrites it with the model's positive value and every expense is saved as a positive amount, which the table then shows in green like income.
- **Severity:** critical
- **Suggested change:** Spread the parameters first and set the amount afterwards to the negative of the normalized number (thousands separators removed, parsed to a number), so the sign survives and a value like "4.500" doesn't turn into NaN.

### D2 — src/utils/files/file-tools.ts
- **Description:** On Android, `File.downloadFileAsync` writes straight into the destination and leaves a partial file if the download is interrupted. `downloadFileIfNotExists` treats any existing file as complete, so a cut-off model download makes Whisper or Llama initialization fail on every later launch.
- **Severity:** high
- **Suggested change:** Download to a temporary file name, move it to the final name only after success, and delete the temporary file when the download fails.

### D3 — src/components/initial-setup/initial-setup-whisper-model-wrapper.tsx — ✅ Resolved
- **Status:** Resolved in the design-system rework. The wrapper was replaced by `src/components/initial-setup/setup-progress.tsx` (driven by `initial-setup-wrapper.tsx`), which shows the Whisper error instead of the loading bar.
- **Description:** The wrapper reads `error` from `useWhisper` but never uses it. If the download or `initWhisper` fails, the app stays on the "Downloading Speech to Text model..." bar forever with no feedback.
- **Severity:** high
- **Suggested change:** When `error` is set, render an error state with the message instead of the loading bar.

### D4 — src/components/initial-setup/initial-setup-agent-model-wrapper.tsx — ✅ Resolved
- **Status:** Resolved in the design-system rework. The wrapper was replaced by `src/components/initial-setup/setup-progress.tsx` (driven by `initial-setup-wrapper.tsx`), which shows the agent model error instead of the loading bar.
- **Description:** The wrapper ignores the `error` from `useAgentContext`, so a failed Qwen download or `initLlama` leaves the whole app stuck on the "Downloading Agent model..." screen.
- **Severity:** high
- **Suggested change:** When `error` is set, render an error state with the message instead of the loading bar.

### D5 — src/hooks/agent/common/use-agent.tsx
- **Description:** Tool arguments go through `JSON.parse` without a guard, so malformed JSON from the 1.5B model, or arguments already delivered as an object (the `Message` type allows that), throws out of the agent loop. The assistant message with the unanswered tool call is already saved in `messages`, so every later turn starts from a broken history.
- **Severity:** high
- **Suggested change:** Accept arguments that are already objects, parse strings inside a try/catch, and return any parsing or `executeTool` error as the tool result. That way the model can retry and every tool call gets a response.

## Plan mode

### P1 — src/hooks/agent/common/agent-context.tsx
- **Description:** Unverified: the context is created with `n_ctx` 2048, and the thinking budget alone is also 2048 tokens, while the system prompt, tool schemas and an unbounded chat history share the same window. After a few turns the prompt is likely to overflow and be truncated or fail, depending on how llama.rn handles overflow.
- **Severity:** high
- **Suggested change:** Choose between raising `n_ctx` within the RAM limit, lowering the thinking budget or turning thinking off (Qwen2.5 instruct is not a reasoning model), and trimming the history that `use-agent` sends to the system prompt plus recent turns. A combination is likely needed.

## Files reviewed with no high or critical findings
- src/app/_layout.tsx
- src/app/agent-chat-modal.tsx
- src/app/(tabs)/_layout.tsx
- src/app/(tabs)/agent-trigger.tsx
- src/app/(tabs)/(drawer)/_layout.tsx
- src/app/(tabs)/(drawer)/ahorros.tsx
- src/app/(tabs)/(drawer)/balance.tsx
- src/app/(tabs)/(drawer)/compras-planeadas.tsx
- src/app/(tabs)/(drawer)/gastos-recurrentes.tsx
- src/app/(tabs)/(drawer)/gastos.tsx
- src/app/(tabs)/(drawer)/index.tsx
- src/app/(tabs)/(drawer)/ingresos.tsx
- src/components/gastos-table.tsx
- src/components/initial-setup/initial-loading-bar.tsx
- src/components/initial-setup/initial-setup-migrations-wrapper.tsx
- src/components/initial-setup/initial-setup-wrapper.tsx
- src/components/messages/message-container.tsx
- src/components/record-audio-button.tsx
- src/db/client.ts
- src/db/schema.ts
- src/global.css
- src/hooks/tanstack-query-client-provider.tsx
- src/hooks/use-language-setting.tsx
- src/hooks/use-microphone-recording.tsx
- src/hooks/use-whisper.tsx
- src/utils/dates/date-tools.ts
- src/utils/db/movement-repository.ts
- src/utils/settings/language-setting.ts
- src/utils/whisper/whisper-entities.ts
- src/utils/whisper/whisper-prompt.ts
- package.json
- tsconfig.json
- app.json
- babel.config.js
- metro.config.js
- drizzle.config.ts
- env.d.ts
- expo-env.d.ts
- .env
- .gitignore

## Suggested order
1. D1 — **Depends on:** none — It's the only critical issue, it corrupts every saved expense, and the fix is a one-line change.
2. D2 — **Depends on:** none — A partial download leaves the app permanently broken on Android, and the fix is small and self-contained.
3. ~~D3~~ (resolved) — **Depends on:** none — It makes Whisper setup failures visible instead of showing an endless loading bar, and the fix is trivial.
4. ~~D4~~ (resolved) — **Depends on:** none — It's the same trivial fix for the agent model setup screen.
5. D5 — **Depends on:** none — It stops one bad tool call from corrupting the conversation history, and P1 builds on the same code.
6. P1 — **Depends on:** D5 — It needs a design choice, and history trimming would change the same `use-agent` loop that D5 changes.
