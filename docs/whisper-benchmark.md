# Whisper benchmark

How to measure speech recognition accuracy, and how to repeat it after a change. Accuracy is
measured on the computer; speed and RAM are checked by hand on the phone (see
`.claude/rules/dev-tooling.md`).

## When to rerun it

- Changing the Whisper model (`WHISPER_MODEL_NAME` in `src/config/app-config.ts`).
- Changing the prompt or the entity list (`src/utils/whisper/whisper-prompt.ts`,
  `whisper-entities.ts`).
- Changing the decoding options (`src/utils/whisper/transcribe-options.ts`) or the padding
  (`PAD_MS` in `src/utils/audio/pad-pcm.ts`).
- Upgrading `whisper.rn`: rebuild whisper-cli at the whisper.cpp version it bundles (below).
- Adding clips for a new kind of phrase, or one that failed in real use.

Run it before and after the change, and compare.

## How it works

```
phone (dev build, EXPO_PUBLIC_WHISPER_BENCHMARK_RECORDING=true)
  record button → same mic pipeline as the app → Whisper → clip saved, agent skipped
        │  adb
        ▼
npm run eval:whisper:add  → evals/whisper/clips/<id>.wav + clips.json (committed)
        ▼
npm run eval:whisper      → whisper-cli with the app's padding and options → WER per model × language
```

- **Clips come from the app itself**, never from another recorder app, so they have the same
  mic source, sample rate and pre-roll as what the app sends to Whisper.
- **The evaluator uses the app's code:** `padPcm16` + `buildTranscribeOptions(language)` (prompt,
  entities, beam size, temperature). Changing those files changes both the app and the benchmark.
- **Same engine version:** whisper-cli is built from whisper.cpp **v1.9.3**, the version inside
  `whisper.rn` 0.7.4 (`node_modules/whisper.rn/cpp/whisper.cpp` → `whisper_version()`). Options
  the app doesn't set come from the same whisper.cpp defaults and are passed explicitly
  (`evals/whisper/cli-args.ts`).
- **Parity check:** each clip stores what the phone transcribed. When the evaluator runs the same
  model with unchanged settings, it reports how many clips give the same words as the phone. If
  many differ, the desktop setup no longer matches the app; fix that before trusting results.
- **WER** (`evals/whisper/wer.ts`): word-level edit distance divided by the reference length,
  after lowercasing and removing punctuation. Accents count as errors.

## Setup (once)

1. Build whisper-cli at the version whisper.rn bundles:
   ```sh
   git clone --depth 1 --branch v1.9.3 https://github.com/ggml-org/whisper.cpp.git
   cd whisper.cpp
   cmake -B build -DCMAKE_BUILD_TYPE=Release
   cmake --build build -j --config Release --target whisper-cli
   ```
   Then put `build/bin/whisper-cli` on the `PATH`, or pass `--bin`, or set `WHISPER_CLI`.
2. `adb` (Android platform tools) and, to listen to clips while importing, `ffplay` (ffmpeg).
3. A debug build on the phone (`npm run android`). `adb run-as` only works on debug builds.

## Add clips

1. Set `EXPO_PUBLIC_WHISPER_BENCHMARK_RECORDING=true` in `.env` (copy `.env.example` if you
   have none) and run the app
   (`npm run android`; restart the dev server after editing `.env`). The agent screen shows a "Benchmark mode" banner: the agent is off, and
   each recording is transcribed, shown and saved in `files/whisper-clips/` on the phone.
2. Choose the language in the drawer, then record each phrase with the normal button.
   Conditions as in real use: phone held normally, quiet room, normal speed.
3. `npm run eval:whisper:add` (phone connected). For each clip it plays the audio, shows what
   Whisper heard, and asks for the reference:
   - Enter: the transcript is exactly right. `p`: play again. `s`: skip (stays on the phone).
     `d`: discard (deleted from the phone).
   - Type **exactly** what was said: accents (`gasté`, `miércoles`) and **numbers in words**
     ("cuatro mil quinientos", not "4.500").
   - Imported clips get ids `es-001`, `en-001`, … and are deleted from the phone.
4. Set the flag back to `false`, and commit `evals/whisper/clips/` and `clips.json`.

## Run

```sh
npm run eval:whisper                                   # all clips, default models
npm run eval:whisper -- --models ggml-small.bin        # one model
npm run eval:whisper -- --language es --only es-001,es-004
npm run eval:whisper -- --beam 1                       # try a decoding change without editing the app
npm run eval:whisper -- --no-prompt                    # measure what the prompt is worth
```

Models download once into `evals/models/` (gitignored). The default list is `DEFAULT_MODELS` in
`evals/whisper/whisper.eval.ts`. To try a keyword or prompt change, edit the app files and rerun:
whatever wins is already what the app ships.

Output: one line per clip (`WER  id  reference → transcript`, `≠phone` on a parity mismatch),
then mean WER and exact matches per model × language, then the parity summary. A full JSON
report goes to `evals/results/` (gitignored).

Reading the results:
- Judge Spanish first; it's the default language.
- Look at the transcripts, not only the WER: a model that writes "4.500" for "cuatro mil
  quinientos" counts as wrong even though the agent would understand it. Note those in the results.
- Desktop timings mean nothing for the phone.

## Check speed and RAM on the phone (by hand)

For each shortlisted model:

1. Set `WHISPER_MODEL_NAME` and run the app (`npm run android`).
2. Say 3–5 phrases and read the Metro log: `[whisper] <model> <lang> <ms>: <transcript>`. With
   the benchmark flag on, each imported clip also stores this time (`phone.transcribeMs`).
   Target: transcript visible at most **5 s** after releasing the button.
3. RAM with Whisper and Qwen loaded (record once, let the agent answer once):
   `adb shell dumpsys meminfo com.anonymous.financeproject`, read TOTAL PSS. Test device:
   8 GB RAM.

## Phrase set

The first recording session uses 17 phrases per language. An expense has a name, an amount and
a date; about half the phrases say a date (the app defaults to today). The English set mirrors
the Spanish one, so both languages have the same difficulty.

### Spanish

| # | Phrase | Tests |
|---|---|---|
| 1 | Registra un gasto por cuatro mil quinientos pesos en comida | The original failure |
| 2 | Hoy gasté doce mil pesos en Uber Eats | Entity in prompt, "hoy" |
| 3 | Pedí una pizza en Papa Johns por diecinueve mil novecientos noventa pesos | Entity + long amount |
| 4 | Mañana me cobran Netflix, siete mil cuatrocientos pesos | Name not in prompt, future date |
| 5 | Anota un gasto de ochenta y cinco mil pesos en el Jumbo | Chilean store |
| 6 | Ayer gasté tres mil doscientos pesos en un completo | "ayer", Chilean food word |
| 7 | Anteayer pagué quince mil pesos en remedios en la farmacia | "anteayer" |
| 8 | El miércoles pasado gasté ocho mil pesos en una entrada al teatro, categoría entretención | Weekday + "pasado" |
| 9 | El viernes pagué cuarenta y dos mil pesos en bencina en la Copec | Weekday + brand |
| 10 | El tres de noviembre compré paracetamol por dos mil quinientos pesos | Explicit date, medical word |
| 11 | Registra un gasto de un millón doscientos mil pesos en otros | Large amount |
| 12 | Gasté novecientos pesos en un pan | Small amount |
| 13 | El lunes pasado pagué la consulta del doctor, treinta y cinco mil pesos | Pause after "doctor" |
| 14 | No, eran cinco mil | Amount correction |
| 15 | No, fue el martes | Date correction |
| 16 | ¿Cuál fue mi último gasto? | Question |
| 17 | Oye, hoy en la mañana gasté seis mil setecientos cincuenta en un café en Starbucks | Fast, casual, no "pesos"; "mañana" = morning |

Say 1 and 17 a bit faster than the rest.

### English

| # | Phrase |
|---|---|
| 1 | Register an expense of four thousand five hundred pesos for food |
| 2 | Today I spent twelve thousand pesos on Uber Eats |
| 3 | I ordered a pizza from Papa Johns for nineteen thousand nine hundred ninety pesos |
| 4 | Netflix charges me seven thousand four hundred pesos tomorrow |
| 5 | Add an expense of eighty-five thousand pesos at Jumbo |
| 6 | Yesterday I spent three thousand two hundred pesos on a completo |
| 7 | The day before yesterday I paid fifteen thousand pesos for medicine at the pharmacy |
| 8 | Last Wednesday I spent eight thousand pesos on a theater ticket, category entertainment |
| 9 | On Friday I paid forty-two thousand pesos for gas at Copec |
| 10 | On November third I bought paracetamol for two thousand five hundred pesos |
| 11 | Register an expense of one million two hundred thousand pesos in other |
| 12 | I spent nine hundred pesos on bread |
| 13 | Last Monday I paid for the doctor's appointment, thirty-five thousand pesos |
| 14 | No, it was five thousand |
| 15 | No, it was on Tuesday |
| 16 | What was my last expense? |
| 17 | Hey, this morning I spent six thousand seven hundred fifty on a coffee at Starbucks |

Out of scope for now: slang ("lucas", "palos") and noisy rooms.

## Results

Add a row per model × language for each run that informs a decision. Mean WER and exact matches
come from `npm run eval:whisper`; phone ms and RAM are measured by hand.

| Date | Model | Lang | Clips | Mean WER | Exact | Phone ms | RAM (PSS) | Notes |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |
