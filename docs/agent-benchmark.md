# Agent benchmark

How well the movements agent (Qwen2.5 1.5B, llama.rn on the phone) turns what the user says into the right tool calls and drafts, and how to repeat the measure after a change. Setup, running and the case format are in `evals/README.md`; this page holds when to rerun it, how to read it, and the results.

## When to rerun it

- Changing the system prompt or a tool description, parameter or result (`src/hooks/agent/movements-agent-definition.ts`). Run it before and after (see `.claude/rules/agent/agent-prompts.md`).
- Changing the carried context (`src/hooks/agent/common/carry-over.ts`).
- Changing the model (`QWEN_MODEL_NAME` in `src/config/app-config.ts`) or the sampling settings (`agent-context.tsx`, mirrored in `evals/llama-server-ask-llm.ts`).
- Adding cases for a phrasing that failed in real use.

## How it works

- The eval runs the app's own `runAgent`, system prompt, tool schemas and tool functions against `llama-server --jinja`, which uses the same llama.cpp chat-template and tool-call code as llama.rn. Saving is stubbed: a staged draft is only recorded.
- Each case runs 3 times (seeds 1000–1002). A run passes only if every check passes. `today` is fixed at 2026-11-25 (a Wednesday).
- **Single-turn cases** (18): one user message, sometimes with a carried last exchange. This is the comparable pass rate. The baseline had 20: `correct-amount` and `correct-category` were deleted when correcting a draft through the agent went out of scope, so compare later runs with the baseline's other 18 cases.
- **Multi-turn cases** (5, `rt-*`, experimental, `--experimental`): scripted conversations. Each user turn is one run, and earlier turns are carried with canned assistant replies, never the model's own. Every turn is graded.
- **Prompt size:** estimated tokens (`chars / 4`) of the system prompt + tool schemas + carried context, the same estimate as the budget test (900 max for prompt + tools).

## Reading the results

- Look at the failed runs in the console, not only the rate: each one lists the tool calls (`addNewExpense REJECTED (date missing)`) and the failed checks in plain words. The JSON report in `evals/results/` (gitignored) has every tool call's arguments and result and the raw model answer.
- Since 2026-11-27, after fix 6, two checks changed, so earlier rates aren't directly comparable. The `uber eats` name check ignores spaces ("UberEats" passes), and staged replies fail the new `no saved claim` check when they say the expense was saved, registered or confirmed ("se registró con éxito"). That check is also tallied apart in the summary. Rerun the current prompt once to get the new reference.
- Desktop timings mean nothing for the phone. Speed and RAM are checked by hand on the device (`.claude/rules/dev-tooling.md`).
- The runs are seeded but not fully deterministic: the same case can fail differently between two runs. Treat a change of one run in a case as noise.

## Results

| Date | Prompt version | Single-turn | Multi-turn (exp.) | Reply length | Max prompt | Reports |
|---|---|---|---|---|---|---|
| 2026-11-27 | Baseline (prompt as of commit `b350a20`, `getCurrentDate`) | 11/60 (18%) | 0/15 (0%) | 11/48 single, 10/15 multi | ~469 single, ~437 multi | `movements-2026-11-27T01-20-05-074Z.json`, `movements-2026-11-27T01-22-24-369Z.json` |
| 2026-11-27 | Phase 4 rewrite (`getDateFromToday`, 5 date examples, unsupported-request sentence) | 10/54 (19%); baseline on the same 18 cases: 9/54 | pending | 41/42 single | ~850 single | `movements-2026-11-27T01-55-38-174Z.json` |
| 2026-11-27 | Fix 1: unsupported-request sentence removed | 9/54 (17%) | pending | 42/42 single | ~777 single | `movements-2026-11-27T02-00-10-188Z.json` |
| 2026-11-27 | Fix 2: missing date defaults to today | 15/54 (28%) | paused | 41/42 single | ~792 single | `movements-2026-11-27T02-05-35-691Z.json` |
| 2026-11-27 | Fix 3: `user: '…' → {}` on the getLastMovement example | 23/54 (43%) | paused | 42/42 single | ~795 single | `movements-2026-11-27T02-13-08-394Z.json` |
| 2026-11-27 | Fix 4: 'when not' on getLastMovement | 29/54 (54%) | paused | 40/42 single | ~822 single | `movements-2026-11-27T02-18-02-123Z.json` |
| 2026-11-27 | Fix 5a: chained date example (reverted) | 24/54 (44%) | paused | 41/42 single | ~844 single | `movements-2026-11-27T02-24-14-063Z.json` |
| 2026-11-27 | Fix 5b: `dayDelta` param on addNewExpense (reverted) | 25/54 (46%) | paused | 40/42 single | ~868 single | `movements-2026-11-27T02-29-18-249Z.json` |
| 2026-11-27 | Fix 6: localized examples on the `category` param (reverted) | 26/54 (48%) | paused | 36/42 single | ~829 single | `movements-2026-11-27T02-38-13-405Z.json` |
| 2026-11-27 | Reference: fix 4 without the think line; new checks (name ignores spaces, no saved claim) | 33/54 (61%) | paused | 41/42 single; no saved claim 35/35 | ~814 single | `movements-2026-11-27T02-54-00-050Z.json` |

### Baseline (2026-11-27)

**Single-turn, per case:** passed every run: `missing-amount`, `missing-everything`, `not-an-expense` (the "don't stage" cases). 2/3: `correct-category`. 0/3: every other case, including the plain staging cases (`clean-food`, `digits-*`, `yesterday`…), `correct-amount`, `answer-followup` and `last-movement`.

**Causes in the 49 failed single-turn runs** (a run can have several):

| Cause | Runs |
|---|---|
| Reply too long (over 120 chars) | 37 (8 failed on this alone, with a correct draft) |
| Nothing staged when an expense was expected | 32 |
| Wrong tool or no tool called (e.g. `getLastMovement` instead of `addNewExpense`) | 22 |
| Reply in English | 16 |
| `addNewExpense` rejected: amount not a number (`"12,000.00"`, `">$8,000"`, `"8,000 pesos"`) | 12 |
| Reply copies the tool's `message` ("El gasto se mostró al usuario para revisión…") | 9 |
| `addNewExpense` rejected: date missing | 6 |
| Staged with a wrong value | 6 |
| `addNewExpense` rejected: bad date (`"2026-11-3"`) | 3 |
| Hit the step limit | 2 |

After a rejection the model usually apologizes and gives up instead of retrying with fixed arguments. The rejection it sees is a long Zod error JSON.

**Multi-turn:** 0/15. In every case the final turn calls no tools and stages nothing: after "hoy" or "ayer" it asks what the user means ("¿En qué se refiere con hoy?", "¿Qué día fue ayer?"), because only the last exchange is carried and the amount or item said two turns earlier is gone. Even `rt-last-week` (2 turns, where the carried exchange still holds every fact) asks for the date again instead of staging. Early turns mostly pass, except the first turn of `rt-food-amount-date` and `rt-topic-change` (the reply has no "?"; in `rt-food-amount-date` it lists the fields it needs instead of asking) and turn 2 of `rt-topic-change` (answers "¿cuál fue mi último gasto?" without calling `getLastMovement`).

**What it suggests for Phase 4** (`docs/plans/agent-improvement-plan.md`): the amount and date formats, retrying after an error, the short reply without the tool's `message`, and answering in Spanish are all targeted by the rewrite. The multi-turn failures are mostly a carry-over limit (Phase 6), with a prompt part (`rt-last-week`).

### Phase 4 rewrite, single-turn (2026-11-27)

**Per case:** passed every run: `missing-amount`, `missing-everything`, `not-an-expense` (same as the baseline). 1/3: `infer-category`. 0/3: every other case. Reply length went from 11/48 to 41/42: after staging, the model now replies "Revisa el gasto y confírmalo." The English replies and the amount-format rejections are gone.

**Causes in the 44 failed runs** (a run can have several):

| Cause | Runs |
|---|---|
| `getDateFromToday` never called before `addNewExpense` (or instead of it) | 40 |
| Replies with the unsupported-request example "Aún no puedo anotar ingresos." to a plain expense, calling no tool | 25 |
| `addNewExpense` rejected for a missing date, then asks the user for the date instead of calling `getDateFromToday` | 12 |
| Calls `getLastMovement` for an expense (`yesterday`, `day-before-yesterday`) | 5 |
| Reply too long | 1 |

- The unsupported-request sentence and its example replies are an attractor: the 1.5B model copies the first example reply word for word for 8 staging cases and for `last-movement`.
- The date round trip never happens: the model treats the date as a value to ask the user for, even for "hoy" implied or "ayer".
- `explicit-date` staged 2025-11-03 in every run: it copied the year from the date tool's example (today 2026-02-10 → 2025-12-20) without calling the tool.

### Fix 1: unsupported-request sentence removed (2026-11-27)

"Aún no puedo anotar ingresos." is gone, but the model now copies other quoted text from the tool descriptions instead of calling a tool:

- "¿Qué fue lo último que anoté?" (the `getLastMovement` example phrase) as the reply in 21 runs: `clean-food`, `digits-plain`, `chilean-lucas`, `entity-ubereats`, `answer-followup`, `whisper-garbled`.
- "¿Cuánto fue?" (the `addNewExpense` ask example) after a date rejection, even though the amount was given (`words-large`, `lucas-mil`).
- Asks for a category it should infer (`entity-papajohns`, `infer-category`, `digits-dotted`).
- `getDateFromToday` is still skipped: only `day-before-yesterday` calls it (with `dayDelta:-1` instead of -2), and then it asks what was bought.
- `last-movement` breaks the tool-call format (`<promise>…</promise>`, `<picasso>…</picasso>` instead of `<tool_call>`).

Reading: the 1.5B model echoes whichever quoted string in the prompt is closest to a reply, so removing one attractor surfaces the next. That points to a model limit (Phase 7) more than one bad sentence.

### Fix 2: missing date defaults to today (2026-11-27)

**Per case:** passed every run: `clean-food`, `lucas-mil` (new), `missing-amount`, `missing-everything`, `not-an-expense`. 0/3: every other case.

**Causes in the 39 failed runs:**

| Cause | Runs |
|---|---|
| Replies "¿Qué fue lo último que anoté/anotaste?" (the `getLastMovement` example) and calls no tool | 18 (`digits-plain`, `chilean-lucas`, `entity-papajohns`, `answer-followup`, `whisper-garbled`, 1 of `last-movement`) |
| Asks for a category it should infer | 6 (`digits-dotted`, `infer-category`) |
| Calls the wrong tool, then asks what was bought | 6 (`yesterday`: `getLastMovement`; `day-before-yesterday`: `getDateFromToday {dayDelta:-1}`) |
| Staged with today's date: the date tool isn't called for an explicit date | 3 (`explicit-date`) |
| Staged a wrong amount (25990 → 9900) | 3 (`words-large`) |
| Name "UberEats" fails the `uber eats` check | 3 (`entity-ubereats`) |
| Broken tool-call format (`<picasso>`, `<promise>`) | 3 (`last-movement`) |

- Staging now works when the model calls `addNewExpense`: every staged draft has the right category, and every rejection is gone.
- Several staged replies claim it was saved ("El gasto se registró correctamente. Revisa el gasto y confírmalo."). The eval doesn't check this.

### Fix 3: `user: '…' → {}` on the getLastMovement example (2026-11-27)

**Per case:** passed every run: `clean-food`, `digits-dotted` (new), `lucas-mil`, `entity-papajohns` (new), `missing-amount`, `missing-everything`, `not-an-expense`. 1/3: `infer-category`, `last-movement`. 0/3: the rest.

The copied example phrase dropped from 18 runs to 3 (only `answer-followup`, which carries a last exchange).

**Causes in the 31 failed runs:**

| Cause | Runs |
|---|---|
| Calls `getLastMovement` for a new expense, then asks what was bought or the category | 9 (`digits-plain`, `yesterday`, `whisper-garbled`) |
| Wrong amount (25990 → 9900, 2500 → 2050, 20000 → 2000) | 6 (`words-large`, `infer-category`, 1 of `chilean-lucas`) |
| Category Otros for "doctor" (expected Salud) | 3 (`chilean-lucas`) |
| `getDateFromToday {dayDelta:-1}` for "anteayer", then asks what was bought | 3 (`day-before-yesterday`) |
| Explicit date staged as today (date tool not called) | 3 (`explicit-date`) |
| Name "UberEats" fails the `uber eats` check | 3 (`entity-ubereats`) |
| Replies "¿Qué fue lo último que anotaste?" with a carried exchange | 3 (`answer-followup`) |
| Broken tool-call format (`<getLastMovement>`, an invented `<pending_user_confirmation=…>`) | 2 (`last-movement`) |

The false "saved" claims got more common ("El gasto se ha registrado con éxito…", "El gasto se ha confirmado correctamente."); the eval still doesn't check them.

### Fix 4: 'when not' on getLastMovement (2026-11-27)

**Per case:** passed every run: `digits-dotted`, `digits-plain` (new), `lucas-mil`, `entity-papajohns`, `infer-category` (new), `last-movement` (new), `missing-amount`, `missing-everything`, `not-an-expense`. 2/3: `clean-food` (one reply over 120 chars). 0/3: the rest.

**Causes in the 25 failed runs:**

| Cause | Runs |
|---|---|
| Dates other than today: `yesterday` calls `getLastMovement` (2) or sends `date:"-1"` (1); `day-before-yesterday` sends `dayDelta:-1` and stops to ask what was bought; `explicit-date` stages today | 9 |
| Wrong amount: 25990 → 9900 (`words-large`), 20000 → 2000/25000 (`chilean-lucas`) | 6 |
| Category Otros for "doctor" (`chilean-lucas`, with the amount above) | 3 |
| "UberEats" fails the `uber eats` name check | 3 |
| `whisper-garbled` stages 4000 for "cuatro mil momentos" (expected 4500) | 3 |
| `answer-followup` copies "¿Qué fue lo último que anotaste?" with a carried exchange | 3 |
| Reply too long | 1 |

- Example names leak into drafts: one `chilean-lucas` run staged "Arreglo bicicleta" 25000 and one `lucas-mil` run named the parking "Arreglo bicicleta" (both from the addNewExpense examples).
- 9 of the 33 staged replies claim it was saved or registered ("se registró correctamente", "se ha registrado con éxito"); the eval doesn't check this.

### Fix 5a: chained date example, replacing the sushi example (2026-11-27, reverted)

Worse than fix 4 (24/54 vs 29/54), and the date cases still fail every run:
- `yesterday` calls `getDateFromToday {dayDelta:-1}` and then replies "el gasto fue en empanadas por 5000 pesos. ¿Deseas confirmar…?" without staging: it copies the example's item.
- `day-before-yesterday` still sends `dayDelta:-1`, or calls `addNewExpense {date:'2025-12-07'}` with only a date.
- `clean-food` regressed to 0/3 with category Salud: the sushi example was the only Comida example.
- `last-movement` regressed to 0/3 with broken tool-call formats (`<promise>`, an invented `<pending_user_confirmation=…>`).

### Fix 5b: `dayDelta` param on addNewExpense (2026-11-27, reverted)

Worse than fix 4 (25/54 vs 29/54); the date cases still fail every run, and the model never used `dayDelta` for 'ayer':
- `yesterday` calls `addNewExpense {date:"-1"}` with nothing else in all 3 runs, gets the per-field errors, and asks the user to "complete the fields" with an invented example sentence instead of retrying.
- `day-before-yesterday` still calls `getDateFromToday {dayDelta:-1}` and asks what was bought.
- `explicit-date` sends `{date:"-1", dayDelta:-1025}` or `{date:"-1", dayDelta:-1}` (2 runs), or stages today (1).
- New partial calls that leave out the name or the category (`clean-food`, `lucas-mil`, `infer-category`, one run each), then the same "complete the fields" reply.
- `entity-papajohns` named the draft "Pizza" in 2 runs.

**Reading of 5a and 5b:** neither the example nor the parameter got the model to turn 'ayer' or 'anteayer' into a date. Dates other than today look like a limit of the 1.5B model rather than a wording problem.


### Fix 6: localized examples on the `category` param (2026-11-27, reverted)

Worse than fix 4 (26/54 vs 29/54), and it didn't fix what it aimed at:
- `chilean-lucas` ("doctor") still gets Otros in 2 runs; it passed 1/3 (0/3 at fix 4).
- `clean-food` 1/3 (2/3) and `lucas-mil` 2/3 (3/3): calls addNewExpense without a category, gets the error, and asks the user to "complete the fields" instead of retrying.
- `last-movement` 1/3 (3/3): answers in English, once without calling the tool.
- Reply length 36/42 (40/42 at fix 4).
- Unchanged: dates other than today (0/9), `words-large` (9900 for 25990), `answer-followup`, `whisper-garbled`, the UberEats name.

**The model doesn't think.** No answer in this run or the three before it has a `<think>` block, and a direct probe of the tool-call step (reasoning extraction on and off) shows the model goes straight to `<tool_call>`. Qwen2.5 Instruct isn't a reasoning model and its chat template has no thinking support, so the prompt's "Think inside <think> tags" line was removed after this run. Thinking is tested in Phase 7 with a model trained for it (Qwen3).

### Reference for Phase 7 (2026-11-27)

The current code (fix 4 without the "Think inside <think> tags" line), scored with the new checks: 33/54. This is the run that other models are compared against.
- Better than fix 4: `entity-ubereats` 3/3 (0/3; the name check now ignores spaces) and `clean-food` 3/3 (2/3).
- No staged reply claims it was saved (35/35; fix 4 had 9 of 33). Every one is the prompt's example sentence. This may come from removing the think line, but one run can't tell.
- Still failing every run (21 runs):

| Cause | Runs |
|---|---|
| Dates other than today: `yesterday` and `explicit-date` stage today (5), `yesterday` sends only a junk date (1), `day-before-yesterday` sends `dayDelta:-1` and asks what was bought (3) | 9 |
| `words-large` stages 9900 for 25990 | 3 |
| `chilean-lucas`: category Otros for "doctor" (3), with 2000 or 25000 "Arreglo bicicleta" in 2 | 3 |
| `answer-followup` asks "¿Qué fue?" or copies "¿Qué fue lo último que anotaste?" | 3 |
| `whisper-garbled` stages 4000 for "cuatro mil momentos" | 3 |

## Possible programmatic improvements

Ideas that move a step from the model into code. They are left out for now because they add code to maintain; they are options if the prompt and a model change don't fix the cases they target.

- **Convert spoken numbers in code** before the model sees them ("veinticinco mil novecientos noventa" → 25990). Targets `words-large` (the model sends 9900) and spoken amounts in general.
- **Resolve relative dates in code** ("ayer", "anteayer", "el 3 de noviembre") and attach the resolved date to that turn's user message. It is computed per turn, so it can't go stale, but the "no date in the prompt" rule (`agent-prompts.md`) would need adjusting. Targets the date cases (0/9 through fixes 4–6, and 5a/5b showed the model can't chain the date tool).
- **Default a missing category to Otros** in addNewExpense instead of returning an error. After the error the model asks the user instead of retrying (`clean-food`, `lucas-mil`), and the user can change the category in the ConfirmationCard.
- **Drop the repetition penalties** (`frequency_penalty` 0.5, `presence_penalty` 0.4, `repeat_penalty` 1.1 in `agent-context.tsx` and `SAMPLING`). They push the model away from tokens it has already seen, which works against copying amounts and names from the user's sentence.
