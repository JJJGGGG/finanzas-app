# Whisper recognition improvement plan

Last updated: 2026-11-25

## Goal

Improve on-device speech recognition for the voice spending agent
(Whisper → Qwen agent with tools → SQLite). The problem is Whisper mishearing
words in general (not specific word types), e.g. "registra un gasto por cuatro mil
quinientos pesos" → "regis tra un pato por cuatro mil momentos peros".

## Requirements and constraints

- **Fully local**, open-source models only. Runs on the phone.
- **Languages:** Spanish (Chilean accent) and English, chosen by an app setting
  (not auto-detected). English inside Spanish sentences is only for entity names
  (Uber Eats, Papa Johns, …), never mixed grammar.
- **Currency:** CLP, whole numbers only.
- **Accuracy matters more than speed.** RAM is the main constraint.
- **Test device:** Motorola, 8 GB RAM (+4 GB RAM boost). Android first, iOS later.
- **Latency target:** transcript visible ≤ 5 s after the record button is
  released. The agent may take longer, as long as the UI shows clear progress.
- Download size is not a concern.
- Unloading/reloading models between Whisper and Qwen is acceptable if it doesn't
  take too long.
- Upgrading `whisper.rn` (currently `^0.7.4`) is allowed.
- Current Whisper model: `ggml-small.bin` (multilingual), set via
  `WHISPER_MODEL_NAME` in `src/config/app-config.ts`. Agent model: Qwen2.5 1.5B instruct q4_k_m.
- When an Expo API fails, read the Expo v57 docs (https://docs.expo.dev/versions/v57.0.0/)
  (see `.claude/rules/expo.md`).

## Status

### Done: language setting + language-aware prompt + entity list

| Piece | File | Notes |
|---|---|---|
| Language setting (`es` \| `en`, default `es`) | `src/utils/settings/language-setting.ts` | Stored with `expo-sqlite/kv-store`; invalid or missing values fall back to `es`. `LANGUAGES`, `Language`, `DEFAULT_LANGUAGE` exported. |
| Setting provider/hook | `src/hooks/use-language-setting.tsx` | `LanguageSettingProvider` + `useLanguageSetting()` → `{ language, setLanguage }`. Mounted in `src/app/_layout.tsx` around `WhisperProvider`. |
| Entity list | `src/utils/whisper/whisper-entities.ts` | `ENTITIES` array, one name per line, shared by all languages (names not translated). |
| Prompt builder | `src/utils/whisper/whisper-prompt.ts` | `buildWhisperPrompt(language)` = per-language example sentence + `ENTITIES.join(", ")`. `EXAMPLE_SENTENCES` is typed `Record<Language, string>`, so adding a language without an example fails to compile. |
| Transcribe call | `src/hooks/use-whisper.tsx` | Passes `language` and `prompt: buildWhisperPrompt(language)` from the same value, so Whisper's language always matches the prompt's. The hardcoded `LANGUAGE = "es"` was removed. |

Verified: `npx tsc --noEmit` passes. **Not yet tested on the device.**

### Done (2026-11-25): Phase 1 items 2–5

| Piece | File | Notes |
|---|---|---|
| Decoding settings | `src/hooks/use-whisper.tsx` | `beamSize: 5`, `temperature: 0`, `translate: false`. Dev builds log `[whisper] <model> <lang> <ms>: <transcript>`. |
| First word cut off | `src/utils/audio/pad-pcm.ts`, `src/hooks/use-microphone-recording.tsx` | 300 ms of silence padded before and after the audio (`padPcm16`). PCM goes to Whisper as an `ArrayBuffer` (no base64). `prepareRecording` runs on mount as a pre-roll. Dev builds log `[mic] recorded X ms, extracted Y ms`; if these differ, extraction is trimming. |
| Language toggle | `src/components/settings/language-toggle.tsx`, drawer `_layout.tsx` | Drawer footer, system-wide. It also switches all UI copy through the new `src/i18n` (see `docs/i18n.md`). |
| Agent language | `src/hooks/agent/movements-agent-definition.ts` | `buildMovementsSystemPrompt(today, language)`. Evals pin `'es'`. |

Finding: whisper.rn's JS comment says `transcribeData` takes float32 PCM, but the native code
(`cpp/jsi/RNWhisperJSI.cpp` `decodePcm16`) decodes **int16**, which matches our `pcm_16bit`
recording. There is no format bug.

Verified: `npx tsc --noEmit`, `npx expo lint` (0 errors) and `npx jest` (all pass).
**Tested on the device (2026-11-25): works well.**

### Done (2026-11-25): config out of `.env`

Model names, URLs and the DB name moved to `src/config/app-config.ts`. `.env` is for
secrets only and is now gitignored and untracked. To change the production Whisper
model, edit `WHISPER_MODEL_NAME` there.

### Done (2026-11-25): Phase 2 tooling (benchmark)

| Piece | File | Notes |
|---|---|---|
| Shared decoding options | `src/utils/whisper/transcribe-options.ts` | `buildTranscribeOptions(language)`, used by the app and the bench so results match the app. |
| Candidate list | `src/config/app-config.ts` | `WHISPER_BENCH_MODELS`, `whisperModelUrl()`, `TRANSCRIPT_TARGET_MS` (5000). |
| WER | `src/utils/whisper/wer.ts` | Word-level Levenshtein after lowercasing and stripping punctuation. Accents count as errors unless `foldAccents`. Tested. |
| Saved clips | `src/utils/whisper/bench-clips.ts` | `Paths.document/whisper-bench/<id>.pcm` (padded int16) + `<id>.json` (reference, language, duration). Survive restarts. |
| Runner | `src/utils/whisper/run-bench.ts` | One model in memory at a time: download → init (timed) → all clips (timed) → release. Logs `[bench] …` rows and a per-model summary. |
| Dev screen | `src/app/whisper-bench.tsx` | Drawer footer link "Whisper benchmark (dev)", only in `__DEV__` (redirects otherwise). Record + reference text → save; run; results per model. |

`whisper.rn` stays on 0.7.4: npm only has `0.8.0-rc.*`, and 0.7.4 already has VAD.

## Next steps

### ~~Phase 1: current model~~ (done)

1. ~~**Device check of the prompt.**~~ Done, works well on the device.
2. ~~**Decoding settings.**~~ Done. Switch from greedy to beam search (`beamSize: 5`), set
   `temperature: 0` and `translate: false` in `transcribeData`. Options are listed in
   `node_modules/whisper.rn/src/NativeRNWhisper.ts`.
3. ~~**First word cut off.**~~ Done (padding + pre-roll); confirm on the device with the `[mic]` log. This happens even when the user waits before speaking, so
   startup delay alone doesn't explain it. Investigate `extractAudioData` in
   `src/hooks/use-microphone-recording.tsx` (start/end range, `durationMs`) and
   whether Whisper drops speech starting at 0 ms. Likely fix: pad about 300 ms of
   silence before and after the audio, plus a short pre-roll before the UI shows
   "recording".
4. ~~**Language toggle UI.**~~ Done (drawer footer). Nothing calls `setLanguage` yet. Add a minimal control.
5. ~~**Agent language.**~~ Done. `INITIAL_PROMPT` in `src/hooks/agent/useMovementsAgent.tsx`
   says "Answer always in spanish". Make it follow the setting once English is selectable.

### Phase 2: stronger model, measured on the device

- [ ] Benchmark `ggml-small.bin` against `ggml-medium-q5_0.bin` and
  `ggml-large-v3-turbo-q5_0.bin` on the phone (expected best: large-v3-turbo, much better
  on accented Spanish, fast decoder, about 0.6 GB). Tooling is ready; run pending.
- [x] Build a dev-only screen/log that shows transcription time and transcript per model
  for the same recording.
- [x] Decide on a `whisper.rn` upgrade: stay on 0.7.4 (only 0.8.0 RCs exist).
- [x] WER metric and saved clips with reference text.
- [ ] Record the user's 15–20 real test phrases in the bench and compute WER per model.
- [ ] Check actual RAM with Whisper + Qwen loaded together (expected to fit in 8 GB).
  Add unload/reload only if needed.
- [ ] Set `WHISPER_MODEL_NAME` in `src/config/app-config.ts` to the chosen model.

**How to run (user, on the phone, dev build):**
1. Drawer → "Whisper benchmark (dev)". Record each phrase, type exactly what was said, save.
2. Run benchmark. The first run downloads medium (~0.5 GB) and large-v3-turbo (~0.55 GB).
3. Copy the `[bench]` lines from the Metro console (or read the on-screen table) into the results below.
4. RAM: with the chosen model set as `WHISPER_MODEL_NAME` and the agent loaded, run
   `adb shell dumpsys meminfo <package>` and note TOTAL PSS. Add Whisper/Qwen unload/reload only if it doesn't fit.

The app's main `small` context stays loaded during the bench, so timings run with one extra model in RAM.

**Results** (fill in after running):

| Model | Init ms | Mean ms | Mean WER | Under 5 s | Notes |
|---|---|---|---|---|---|
| ggml-small.bin | | | | | |
| ggml-medium-q5_0.bin | | | | | |
| ggml-large-v3-turbo-q5_0.bin | | | | | |

Stop here so the user can run the bench on the phone and pick a model.

### Phase 3: visual feedback

Clear states after the button is released: **Recording → Transcribing… → transcript
shown immediately → Agent working…** Today `RecordAudioButton` only shows "Cargando...".

## Out of scope for now (later)

- Noisy environments (goal is "record anywhere", but assume quiet for now).
- Chilean slang for amounts ("lucas", "palos").
- ~~A confirmation step before saving ("add spendings to the db" prompt).~~ Done: the agent stages drafts and `ConfirmationCard` saves them.
- Manual (non-voice) input path.
- Multiple spendings per recording, duplicates, relative-date display.

## Known bugs noticed (not part of this plan, don't fix unless asked)

- ~~`src/hooks/agent/useMovementsAgent.tsx`: `registerMovement({amount: -params.amount, ...params})`~~
  That code is gone: saving now goes through `confirmDraft(values)`. Expense sign handling there is not re-verified.
  spreads `params` last, so the negation is overwritten and expenses are saved as positive.
- `src/db/schema.ts`: the amount preprocess strips every `.`, so `"12.5"` becomes `125`.
- The agent has no update/delete tool, so wrong entries can't be corrected by voice.
- `getLastMovement` loads all rows to find the last one.
