# Whisper recognition improvement plan

Last updated: 2026-10-23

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
  `EXPO_PUBLIC_WHISPER_MODEL_NAME` in `.env`. Agent model: Qwen2.5 1.5B instruct q4_k_m.
- Read the Expo v57 docs (https://docs.expo.dev/versions/v57.0.0/) before writing code
  (see `AGENTS.md`).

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

## Next steps

### Phase 1: remaining items (current model)

1. **Device check of the prompt.** Record the example phrases a few times and compare
   with the old transcripts. Keep the prompt short; long prompts can make Whisper
   hallucinate or repeat prompt text on silence.
2. **Decoding settings.** Switch from greedy to beam search (`beamSize: 5`), set
   `temperature: 0` and `translate: false` in `transcribeData`. Options are listed in
   `node_modules/whisper.rn/src/NativeRNWhisper.ts`.
3. **First word cut off.** This happens even when the user waits before speaking, so
   startup delay alone doesn't explain it. Investigate `extractAudioData` in
   `src/hooks/use-microphone-recording.tsx` (start/end range, `durationMs`) and
   whether Whisper drops speech starting at 0 ms. Likely fix: pad about 300 ms of
   silence before and after the audio, plus a short pre-roll before the UI shows
   "recording".
4. **Language toggle UI.** Nothing calls `setLanguage` yet. Add a minimal control.
5. **Agent language.** `INITIAL_PROMPT` in `src/hooks/agent/useMovementsAgent.tsx`
   says "Answer always in spanish". Make it follow the setting once English is selectable.

Stop after Phase 1 so the user can test on the phone before changing models.

### Phase 2: stronger model, measured on the device

- Benchmark `ggml-small.bin` against `ggml-medium-q5_0.bin` and
  `ggml-large-v3-turbo-q5_0.bin` (expected best: much better on accented Spanish,
  fast decoder, about 0.6 GB).
- Build a dev-only screen/log that shows transcription time and transcript per model
  for the same recording.
- Check actual RAM with Whisper + Qwen loaded together (expected to fit in 8 GB).
  Add unload/reload only if needed.
- Upgrade `whisper.rn` first if newer versions help (VAD, prompt handling).
- The user will later provide 15–20 real test phrases with reference text. Use them
  to compute WER per model/prompt configuration.

### Phase 3: visual feedback

Clear states after the button is released: **Recording → Transcribing… → transcript
shown immediately → Agent working…** Today `RecordAudioButton` only shows "Cargando...".

## Out of scope for now (later)

- Noisy environments (goal is "record anywhere", but assume quiet for now).
- Chilean slang for amounts ("lucas", "palos").
- A confirmation step before saving ("add spendings to the db" prompt).
- Manual (non-voice) input path.
- Multiple spendings per recording, duplicates, relative-date display.

## Known bugs noticed (not part of this plan, don't fix unless asked)

- `src/hooks/agent/useMovementsAgent.tsx`: `registerMovement({amount: -params.amount, ...params})`
  spreads `params` last, so the negation is overwritten and expenses are saved as positive.
- `src/db/schema.ts`: the amount preprocess strips every `.`, so `"12.5"` becomes `125`.
- The agent has no update/delete tool, so wrong entries can't be corrected by voice.
- `getLastMovement` loads all rows to find the last one.
- `.env` has a stray `small.en` URL line with no key.
