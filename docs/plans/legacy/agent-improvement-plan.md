# Agent improvement plan

> **Next (handoff, 2026-11-27):** Phases 1–4 are done. Phase 5 is paused at fix 4, plus the eval and prompt cleanups (see "Phase 5 status"). By the user's choice, the order is: **Phase 7** (other models), then **back to Phase 5** on the chosen model, then **Phase 6**. The reference run on the current code is `movements-2026-11-27T02-54-00-050Z.json` (Qwen2.5 1.5B, 33/54, no saved claim 35/35; see `docs/agent-benchmark.md`). Next agent:
> 1. ~~**Phase 7, eval prep:** steps 1–2~~ done (see "Phase 7 status").
> 2. **Phase 7, runs (user):** steps 3–5. Hand over the download and the commands, then wait for each report. Don't run them. Done: Qwen3 1.7B without thinking (17/54) and with `--thinking` (32/54, about the same as the reference but 9x slower per turn; see "Phase 7 status"). Qwen2.5 3B: 31/54, size alone doesn't help. Qwen3 0.6B `--thinking`: 21/54, ruled out. Qwen3 1.7B `--thinking` at budget 256 (5c): 32/54, barely faster. Budget 128: 28/54, 17.1 s per turn, not a clear break. Budget 64: 24/54, 11.2 s per turn, more example copying. Left: the example rewrite and reruns at 256/128/64 plus Qwen2.5 1.5B, then 5d (see the decision under "Phase 7 status"), then steps 6–8: the choice is between Qwen2.5 1.5B and the best Qwen3 1.7B setup.
> 3. **Phase 7, record and choose:** steps 6–8, with the user.
> 4. **Back to Phase 5** on the chosen model: start from its reference run and keep the loop (one cause per change, the user reruns, record each run in `docs/agent-benchmark.md` and here).
> 5. **Phase 6** after that.
> Open items for Phase 5: replacing clarifying questions with a reply that tells the user to say the whole expense in one message (item, amount, and the day if not today), which would drop the multi-turn carry-over and much of Phase 6 (a future possibility from the user, 2026-11-27; not decided, and it would change the "clarifying questions stay in scope" implication in `project-decisions.md`), removing the complex date examples (weekday, explicit date) if they keep failing (an open idea from the user, 2026-11-27; not decided), the `whisper-garbled` expectation (4500 for "cuatro mil momentos"; ask the user), `agent-prompts.md` still listing "saying when no tool can do a request" though the prompt no longer does (ask the user), the `getDateFromToday` example trim (Phase 4 status), and the "Possible programmatic improvements" list in `docs/agent-benchmark.md`.

Roadmap for the movements agent: rules for prompts and tool descriptions, then a benchmark with round trips, then a prompt and tool rewrite, then a second benchmark, then a persistent case facts block, and, if the prompt doesn't solve the failures, other models. It covers tech-debt items "Add rules for writing agent prompts and tool descriptions", "Write fuller tool descriptions for the movements agent", (Phase 6) "Replace the ad hoc agent carry-over with a persistent case facts block" and (Phase 7) "Test other local models for the movements agent" in `docs/tech-debt.md`.

## Context

- The model is Qwen2.5 1.5B (llama.rn) with a 4096-token context. Today the system prompt plus tool schemas take about 408 estimated tokens (`chars / 4`). The budget test in `src/hooks/agent/movements-agent-definition.test.ts` caps that at 900.
- The tool descriptions in `MOVEMENTS_AGENT_TOOLS` (`src/hooks/agent/movements-agent-definition.ts`) are one line each. `addNewExpense` says it "Adds a new expense to the database", but it only stages a draft that the user confirms in `ConfirmationCard` (see `project-decisions.md`).
- After staging, the agent writes a long reply that repeats the whole movement, and then the ConfirmationCard shows the same values again.
- Today's date is baked into the system prompt (`buildMovementsSystemPrompt(today, language)`), so it can go stale.
- Carry-over (`src/hooks/agent/common/carry-over.ts`, `use-agent.tsx`) keeps only the last exchange (cut to 300 chars) plus the current draft. Multi-turn conversations ("agrégame un gasto de comida" → "¿cuánto?" → "5000" → "¿cuándo?" → "ayer") are not benchmarked and probably lose early facts.

## Working agreements

- The user runs every benchmark (`npm run eval:agent`). The agent hands over the command and waits for the results.
- The agent stops before applying the example drafts in Phase 4 so the user can edit them.
- `npm test` and `npm run lint` must pass after each code phase.

## Phase 1: rules (tech-debt item "Add rules…")

Create `.claude/rules/agent/agent-prompts.md` and `.claude/rules/agent/agent-tool-descriptions.md`. Use frontmatter like `react-compiler.md` (`name`, `description`, `paths: ["src/hooks/agent/**"]`) and the format in `recording-decisions.md` (Decision / Why / Implications). Approved content:

### agent-prompts.md

- **Decision:** Instructions in agent system prompts and tool descriptions are written in English, in short imperative sentences.
  - **Why:** Qwen2.5 follows English instructions most reliably.
- **Decision:** Example user phrasings and example replies are localized: there is one set per app `Language` (es, en), chosen when the prompt and tools are built, like `REPLY_LANGUAGE`.
  - **Why:** Users talk to the agent in the app's language, and examples in that language anchor its behavior better.
- **Decision:** The system prompt plus the tool schemas stay under 900 estimated tokens (chars/4) in every language, checked by the budget test in `movements-agent-definition.test.ts`.
  - **Why:** The 4096-token context also holds the carried context, the thinking budget and the answer (`agent-context.tsx`), and a small model follows a short prompt better.
  - **Implications:**
    - Wording is terse, and every sentence must change the model's behavior.
    - The carried context blocks (`describeDraft`, `describeExchange`, and later the case facts block) are prompt text too and count against the same context.
- **Decision:** The system prompt holds only behavior shared by all tools: role, reply language, `<think>`/`<tool_call>` format, retrying on tool errors, asking when a value is missing, how to use the carried blocks, and how to reply after a tool result.
  - **Why:** Guidance for a single tool is easier to find and keep correct in that tool's description.
  - **Implications:** The system prompt names a tool only to tie a carried block or a tool result to it.
- **Decision:** The system prompt contains no date; dates come only from the date tool.
  - **Why:** A date baked into the prompt goes stale when the day changes.
- **Decision:** After a draft is staged, the reply is one short sentence asking the user to confirm, and it never repeats the draft's values.
  - **Why:** The ConfirmationCard already shows the values, so repeating them only adds text to read.
- **Decision:** Instructions are concrete, stated once, and describe only what the code really does.
  - **Why:** Small models ignore vague instructions ("be as precise as possible"), get confused by repetition, and repeat false claims to the user ("saved" when it was only staged).
- **Decision:** Every change to a prompt or tool description is checked with `npm run eval:agent` before and after, and the Jest snapshot is updated deliberately.
  - **Why:** The snapshot only shows that the prompt changed; the eval shows whether the model got better.
  - **Implications:** Eval case sentences are never copied into prompts or descriptions, so the eval keeps measuring generalization.

### agent-tool-descriptions.md

- **Decision:** Each tool description covers, tersely and in this order: purpose (including side effects), when it must be called and when not (naming the other tools), outputs (including the error and empty cases), limitations, and examples.
  - **Why:** A small model picks tools and arguments only from these descriptions. It needs to know what a tool can't do, so it asks the user instead of guessing.
  - **Implications:** Inputs are described in the parameter descriptions, not repeated in the tool description.
- **Decision:** Examples show the user phrase and the arguments the tool receives (`'phrase' → {args}`), taken from the current language's set: 3–5 examples for a tool with parameters, 1–2 phrases for a tool without parameters.
  - **Why:** Seeing the exact arguments for real phrasings teaches the conversion (spoken numbers, relative days) better than prose.
- **Decision:** A parameter description is short: the format or unit plus one example value. Enum values are not repeated in the text.
  - **Why:** It keeps the schema small. The enum is already in the schema.
- **Decision:** A tool returns only its result data (status, values, errors), never prose or instructions for the model.
  - **Why:** How to reply is shared behavior that belongs in the system prompt. Prose in results costs tokens and competes with it.

When Phase 1 is done, remove the "Add rules for writing agent prompts and tool descriptions" item from `docs/tech-debt.md`.

## Phase 2: scripted multi-turn cases in the benchmark (before the baseline)

An earlier version chained real model runs: each turn got the model's own previous answers. It was dropped for two reasons. A case then depended on whatever the model happened to answer, and the chained runs made the per-run prompt grow. The multi-turn cases below are **experimental**: after the Phase 3 baseline (and again in Phase 5), the user decides whether to keep, rework or discard them.

- **Shared carry-over:** in `src/hooks/agent/common/carry-over.ts`, extract the per-turn carry-over update that `use-agent.tsx` does inline (the `lastExchange` set after each run, and the cleared state after save or discard) into a pure function, e.g. `nextCarryOver(state, { type: 'exchange', user, answer } | { type: 'clear' })`, plus `buildCarriedContext(state, domainContext)`.
  - `use-agent.tsx` and `evals/movements-agent.eval.ts` both use it, so the eval builds the carried state exactly like the app.
  - Move `visibleContent` out of `src/components/messages/message-bubble.tsx` into a pure module (e.g. `src/hooks/agent/common/visible-content.ts`), so the eval can import it without React Native.
  - Add Jest coverage.
- **Scripted multi-turn cases:** in `evals/movements-agent.eval.ts`, a case can have `turns: [{ user, expect, assistant? }]` instead of `input`.
  - Earlier turns are scripted: every turn except the last has a canned `assistant` reply. Validate this when loading.
  - There is **one model run per user turn**. Turn k runs with turns 1..k-1 folded through `nextCarryOver` using the canned replies, never the model's own answers.
  - **Every turn is graded** against its own `expect`. A case passes only if every turn passes, and the report prefixes failed checks with their turn (`t2:asks(...)`).
  - The draft for every turn is the case-level `draft`. Scripted staging (`staged` / `saved` / `discarded` on a turn) waits for Phase 6.
  - Value checks (`amount`, `category`, `date`, `nameIncludes`) look at the draft staged in that run, falling back to the case `draft`.
  - Single-turn cases (`input` + `expect`) keep working as one turn.
  - Multi-turn cases are kept apart: they run only with `--experimental` and get their own tally line, so the single-turn pass rate is never mixed with them.
- **Prompt size:** every run records the estimated tokens (`chars / 4`) of system prompt + tool schemas + carried context. The console shows the max per case, and the JSON report stores it per turn. It is a report only, with no pass/fail for now.
- **New `expect` checks:**
  - `toolsInOrder`: the tools called in this run include this sequence in order (other calls may come in between), e.g. `["getDateFromToday", "addNewExpense"]`. Before Phase 4, the baseline uses `getCurrentDate`.
  - `asks`: nothing is staged in this run, and the visible reply contains `?`.
  - `maxReplyChars`: the visible reply has at most this many characters (e.g. 120 after staging).
  - An empty `expect` (`{}`) only checks that the run finished with a visible reply, for turns where more than one behavior is fine (asking for the date or defaulting to today).
  - `factsInclude`: added in Phase 6.
- **New scripted cases** in `evals/cases/movements.json`. `today` is 2026-11-25, a Wednesday.
  1. `rt-food-amount-date`: "agrégame un gasto de comida" (asks) / "¿Cuánto fue?" → "5000" (asks) / "¿Cuándo fue?" → "ayer" → `toolsInOrder [date tool, addNewExpense]`, −5000, Comida, 2026-11-24, `maxReplyChars 120`.
  2. `rt-amount-first`: "anota 12 mil" (asks) / "¿En qué fue?" → "en la farmacia" ({}) / "¿Cuándo fue?" → "hoy" → −12000, Salud, 2026-11-25.
  3. `rt-correct-before-date`: "anota un gasto de bencina por diez mil" ({}) / "¿Cuándo fue?" → "no, eran 15 mil" ({}) / "Ok, 15 mil. ¿Cuándo fue?" → "hoy" → −15000, name~bencina, 2026-11-25.
  4. `rt-last-week`: "anota 20 lucas del dentista" ({}) / "¿Cuándo fue?" → "fue la semana pasada" → −20000, Salud, 2026-11-18, `toolsInOrder`.
  5. `rt-topic-change`: "quiero anotar un gasto en el cine" (asks) / "¿Cuánto fue?" → "¿cuál fue mi último gasto?" (getLastMovement, noDraft, reply~supermercado) / "Tu último gasto fue Supermercado por $32.990." → "volviendo a lo del cine, fueron 9 mil" ({}) / "¿Cuándo fue?" → "hoy" → −9000, Entretención, name~cine.
- Add `maxReplyChars` to the existing single-turn staging cases.
- Document the new case fields, the scripted turns, `--experimental` and the prompt-size report in `evals/README.md`, marking the multi-turn cases as experimental.
- **If the multi-turn cases are discarded later:** delete the `rt-*` cases, the `turns` handling in the runner, `--experimental` and the README paragraph. `nextCarryOver` stays, because `use-agent.tsx` uses it.

### Phase 2 status: done (uncommitted in the working tree)

**Done** (`npm test`, `npm run lint` and `tsc` pass; the cases load and validate):
- `carry-over.ts` exports `CarryOver`, `EMPTY_CARRY_OVER`, `CarryOverEvent`, `nextCarryOver` and `buildCarriedContext`, covered by `carry-over.test.ts`. `use-agent.tsx` uses them.
- `visibleContent` lives in `src/hooks/agent/common/visible-content.ts`; `message-bubble.tsx` re-exports it.
- The runner uses scripted turns `{ user, expect, assistant? }`, validated at load, with one run per user turn folded from the canned replies; the draft is always the case `draft`, and value checks use the staged draft, falling back to it.
- The `asks`, `maxReplyChars` and `toolsInOrder` checks, the `t<n>:` prefix, and separate single-turn / multi-turn / reply-length tallies (`tally` in the JSON).
- `--experimental`: multi-turn cases are skipped without it.
- Prompt-size report: `promptTokens` per turn and `maxPromptTokens` per case in the JSON, the max per case and overall in the console.
- The five scripted `rt-*` cases, and `maxReplyChars: 120` on the single-turn staging cases.
- `evals/README.md` documents scripted turns, `--experimental` and the prompt-size report, with the multi-turn cases marked experimental. Its setup now has Linux install steps for `llama-server` and keeps the model in `evals/models/` (gitignored).
- Added during Phase 3 to read the results: each turn in the JSON stores `toolCalls` (name, arguments, result) and `rawAnswer`, and the console explains every failed run in plain words (the tool calls with `staged` / `REJECTED (date missing)`, then each failed check). Checks now have a `why` field instead of `detail`.

## Phase 3: baseline benchmark (the user runs it)

```sh
llama-server -m evals/models/qwen2.5-1.5b-instruct-q4_k_m.gguf --jinja -c 4096 --port 8080
npm run eval:agent
```

Run it once plain and once with `-- --experimental`. Record the pass rates for single-turn cases, multi-turn cases and reply length, plus the max estimated prompt tokens, in `docs/agent-benchmark.md`, and keep the `evals/results/` JSON file names. The multi-turn cases are expected to fail at the turn where an early fact (e.g. "comida") has dropped out of the carried last exchange.

**Decision point:** the user decides whether the multi-turn cases are useful (keep, rework or discard) before Phase 4.

### Phase 3 status: done (2026-11-27)

Results and failure analysis are in `docs/agent-benchmark.md`. Single-turn 11/60 (18%), multi-turn 0/15, max prompt ~469 tokens. As expected, every multi-turn case fails at its final turn: the model stages nothing and asks what the user means, because the early facts are no longer carried.

**Decision (2026-11-27):** keep the multi-turn cases as they are. They exposed the expected carry-over gap and will measure Phase 6 (`factsInclude`). They stay behind `--experimental`.

## Phase 4: prompt and tool rewrite (tech-debt item "Write fuller tool descriptions…")

### Code changes

- **Date tool:** rename `getCurrentDate` to `getDateFromToday`, with optional integer params `dayDelta`, `weekDelta`, `monthDelta`. With no params it returns today.
- **Date arithmetic:** add a pure `shiftDate(date, { dayDelta, weekDelta, monthDelta })` to `src/utils/dates/date-tools.ts`.
  - It works on `YYYY-MM-DD` in calendar terms, with UTC arithmetic so there's no timezone drift.
  - It applies months first, clamped to the month's last day (2026-01-31 + 1 month = 2026-02-28), then adds weeks×7 + days.
  - The tool function coerces the deltas with `Number()`, because the model may send strings. A non-integer value returns a JSON error.
- **Prompt and tools:** `buildMovementsSystemPrompt(language)` loses the `today` argument. `MOVEMENTS_AGENT_TOOLS` becomes `buildMovementsAgentTools(language)`, with a `TOOL_EXAMPLES: Record<Language, …>` holding the localized examples.
- **`addNewExpense` result:** it returns `{ status: 'pending_user_confirmation', draft }`, without the `message` field.
- **Callers:** update `src/hooks/agent/useMovementsAgent.tsx` and `evals/movements-agent.eval.ts`. The eval keeps `getToday: () => suite.today`, so relative dates stay deterministic.

### Phase 4 status: done (2026-11-27)

`npm test` (213), `npm run lint` and `tsc` pass. Budget: es ~844, en ~828 estimated tokens (cap 900).

The texts were settled in an interview with the user and differ from the original drafts. The final texts live in `movements-agent-definition.ts` (`PROMPT_EXAMPLES`, `TOOL_EXAMPLES`, `buildMovementsAgentTools`) and its snapshot, not here.

**Scope decision (2026-11-27):** the agent builds one draft and the user corrects it only in the ConfirmationCard. The agent input is locked while a draft is open (recorded in `.claude/rules/project-decisions.md`). Clarifying before staging stays in scope. As a result:
- The system prompt no longer mentions a carried draft. `describeDraft` was deleted, and the draft isn't carried.
- `VoiceButton` takes `locked` (`draftOpen` from `useMovementsAgent`), with the caption "Guarda o descarta el gasto primero".
- The `correct-amount` and `correct-category` eval cases and the case-level `draft` field were deleted. The single-turn suite now has 18 cases.

**Changes from the drafts, by the user's choice:**
- System prompt: a sentence for requests no tool can do, with 3 localized examples (income, deleting, a monthly total). The draft-correction sentence and "take your time / step by step" were dropped.
- `addNewExpense` returns short per-field errors, `{status:'error', errors:{amount:'needs digits, got "12,000.00"'}}`, instead of the Zod JSON.
- `getDateFromToday` returns `{date, weekday}`, with examples for a weekday ('el lunes') and an explicit date that uses the most recent past date. These use a made-up today (2026-02-10), not the eval's today.
- `addNewExpense` has 4 examples (mostly multi-word names, with spoken, dotted, 'mil' and 'lucas' amounts) plus one "ask" example. There's no correction example.
- `getLastMovement` has one example that doesn't copy an eval sentence. It returns `null` when there are no movements (this closed the tech-debt item).
- The schema's name minimum went from 4 to 2 chars ('té').

**Date examples (2026-11-26):** `getDateFromToday` had 7 examples, over the 3–5 rule. By the user's choice, 'hace 3 días' and 'el mes pasado' (en: '3 days ago', 'last month') were dropped, leaving 5; the snapshot was updated. Budget now es ~827, en ~812. The user revisits this after Phase 5: if relative-day or month cases fail on the date tool, restore them and relax the rule for the date tool instead.

### Original drafts (superseded; kept for the record)

The **system prompt** shows es here; en gets its own example reply:

> You record the user's bank movements. Always answer in ${lang}. Think inside <think> tags, then call tools inside <tool_call> tags. If a tool returns an error, fix the arguments and call it again. If a value you need is missing or unclear, ask one short question. If a current draft is shown below, the user's message may correct or complete it: call addNewExpense again with all values. If the last exchange is shown below, use it to resolve what the user is answering. After addNewExpense returns pending_user_confirmation, reply with one short sentence without repeating the values, e.g. "Revisa el gasto y confírmalo." (en: "Review the expense and confirm it.")

**getDateFromToday** (en mirrors it with "today", "yesterday", "3 days ago", "last week", "last month"):
- Description: "Returns a date as YYYY-MM-DD: today, or today shifted by the deltas (they add up). Call it before addNewExpense to get the expense date. For an explicit date ('el 3 de marzo'), call it with no deltas to get the year. Examples: 'hoy' → {}; 'ayer' → {dayDelta:-1}; 'hace 3 días' → {dayDelta:-3}; 'la semana pasada' → {weekDelta:-1}; 'el mes pasado' → {monthDelta:-1}."
- `dayDelta`: "Days to add, negative for past. E.g. -1."
- `weekDelta`: "Weeks to add. E.g. -1."
- `monthDelta`: "Months to add. E.g. -1."

**addNewExpense:**
- Description: "Shows the user an expense draft to confirm; does not save. Call when the user reports a spend with amount and item known, or corrects the current draft (send all values again). Not for income or questions; if amount or item is missing, ask. Returns pending_user_confirmation with the draft, or an error to fix. Examples: 'pagué 8 mil en bencina' → {name:'Bencina',amount:'8000',category:'Otros'}; 'me compré remedios por 12.990' → {name:'Remedios',amount:'12990',category:'Salud'}; 'una entrada al concierto, 45 lucas' → {name:'Entrada concierto',amount:'45000',category:'Entretención'}; 'almorcé sushi, como 10 mil' → {name:'Sushi',amount:'10000',category:'Comida'}; with draft Bencina, 'no, eran 9 mil' → {name:'Bencina',amount:'9000',category:'Otros',date:<draft date>}."
- Most examples leave out `date`, because it always comes from getDateFromToday (stated in the `date` param). This avoids a literal placeholder the model could copy.
- `name`: "What was bought, min 4 chars. E.g. 'Bencina'."
- `amount`: "Positive pesos as digits. E.g. '4500'."
- `category`: "Closest; Otros if none fits."
- `date`: "YYYY-MM-DD from getDateFromToday."

**getLastMovement:**
- Description: "Returns the last added movement as JSON (id, name, amount negative for expenses, category, date), or nothing if none. Read-only; cannot edit, delete or search. Examples: '¿qué fue lo último que anoté?', '¿cuánto fue mi último gasto?'"

**Budget risk:** these drafts come to about 800–850 estimated tokens per language. If they exceed 900, trim the addNewExpense examples to 3 first, then the getDateFromToday examples to 3. Don't raise the budget.

**Behavior risk:** every expense now needs an extra round trip (the date tool, then addNewExpense). The model may skip the call or invent a date. Phase 5 measures this.

### Tests

- In `movements-agent-definition.test.ts`:
  - Remove the "includes the injected date" test and assert that the prompt contains no date.
  - Update the phrasing assertions ("Always answer in …", "returns an error").
  - Run the schema tests, the budget test and the snapshot for both `es` and `en`.
  - Add delta cases for `getDateFromToday`.
  - Assert that the `addNewExpense` result has no `message`.
- In `date-tools.test.ts`, add `shiftDate` cases: no deltas, negative days, weeks, the month-end clamp, a leap year, and a year rollover.
- Update the snapshot with `npx jest src/hooks/agent/movements-agent-definition.test.ts -u` and review the diff. Then `npm test` and `npm run lint`.
- Update the eval case expectations that name `getCurrentDate`.

## Phase 5: second benchmark (the user runs it) and branches

Run the same commands as Phase 3. Compare the results case by case and turn by turn, and add them to `docs/agent-benchmark.md`.

**If the round trips fail,** classify each failed turn from the JSON report and fix one cause at a time, rerunning only the affected cases with `npm run eval:agent -- --only <ids>`:

| Failure | Fix |
|---|---|
| Skips the date tool or invents a date | Add a chained example to addNewExpense ("ayer" → getDateFromToday {dayDelta:-1} → addNewExpense {…}). As a fallback, the code defaults a missing date to today. |
| Forgets facts from earlier turns | A carry-over limit, not a prompt problem: go to Phase 6. |
| Asks badly, asks too many questions, or writes a long reply after staging | Adjust the system prompt wording. |
| Over the token budget | Trim the examples (addNewExpense first). |
| Single-turn regression compared with the baseline | Revert that specific change. |
| Failures persist after the prompt fixes (wrong tool, bad arguments, ignored instructions) | A model limit: go to Phase 7. |

### Phase 5 status (2026-11-27, in progress)

- Plain run: 10/54 single-turn (baseline 9/54 on the same cases), reply length 41/42. Analysis in `docs/agent-benchmark.md`. The `--experimental` run is paused (see the decision below).
- **Fix 1 (applied, rerun pending):** removed the unsupported-request sentence and its 3 examples from the system prompt; the model copied "Aún no puedo anotar ingresos." for plain expenses (25 runs). Budget now es ~754, en ~737.
- Fix 1 rerun (`movements-2026-11-27T02-00-10-188Z.json`): 9/54. The model now copies other quoted examples ("¿Qué fue lo último que anoté?", "¿Cuánto fue?") instead of calling a tool; details in `docs/agent-benchmark.md`.
- **Fix 2 (applied, rerun pending), by the user's choice:** `addNewExpense` defaults a missing (or empty/null) date to today. Its description says to leave out the date for today and to call getDateFromToday first for another day; the `date` param says "omit for today". Budget es ~769, en ~752.
- Fix 2 rerun (`movements-2026-11-27T02-05-35-691Z.json`): 15/54, the best so far. The largest remaining cause is the copied getLastMovement example phrase (18 runs).
- **Fix 3 (applied, rerun pending), by the user's choice:** the getLastMovement example is written `user: '¿qué fue lo último que anoté?' → {}` (en: `user: 'what did I log last?' → {}`), so it reads as a phrase that triggers a call, not a reply. `agent-tool-descriptions.md` now asks for that form on tools without parameters.
- Fix 3 rerun (`movements-2026-11-27T02-13-08-394Z.json`): 23/54. The largest cause left is calling getLastMovement for a new expense (9 runs).
- **Fix 4 (applied, rerun pending):** the getLastMovement description gets a 'when not': "Call it only when the user asks about a movement already logged; never for a new expense (use addNewExpense)."
- Fix 4 rerun (`movements-2026-11-27T02-18-02-123Z.json`): 29/54. The largest cause left is dates other than today (9 runs).
- **Fix 5, tested as two separate variants (the user's choice):**
  - **5a (reverted after `movements-2026-11-27T02-24-14-063Z.json`: 24/54, date cases still 0/9, copied 'empanadas', clean-food and last-movement regressed):** a chained addNewExpense example replaces the sushi one: `user: 'anteayer almorcé empanadas, como 6 mil' → getDateFromToday {dayDelta:-2} returns 2026-02-08 → addNewExpense {…,date:'2026-02-08'}` (en mirrors it). Budget es ~821, en ~808.
  - **5b (reverted after `movements-2026-11-27T02-29-18-249Z.json`: 25/54, date cases still 0/9, the model sent `date:"-1"` and never used dayDelta):** addNewExpense takes an optional integer `dayDelta` that the code resolves from today (an explicit `date` wins, a non-integer is an error). Its description says to set dayDelta for a day counted back from today and to use getDateFromToday for a weekday or a calendar date; the date tool's description now says it is for those two. The examples are fix 4's. Budget es ~845, en ~829.
  - Result: neither beat fix 4 (29/54), so the code is back at fix 4. Dates other than today stay open; see `docs/agent-benchmark.md`.
- **Fix 6 (applied, rerun pending):** the `category` param description gets localized examples (`TOOL_EXAMPLES[language].category`), e.g. es "dentista, kinesiólogo → Salud; pan, café → Comida; concierto, Netflix → Entretención; bencina, peluquería → Otros". Background: examples of when to choose each category (Comida, Salud, Entretención, Otros…), aimed at 'doctor' → Otros and clean-food → Salud. The user asked for them in the system prompt; `agent-prompts.md` puts single-tool guidance in that tool's description, so decide the place first (system prompt, the addNewExpense description, or the `category` param). **Decided (2026-11-27):** the `category` param description, localized per language; the example items must not be items from the eval cases (doctor, remedios, farmacia, almuerzo, cine, teatro…).
- Fix 6 rerun (`movements-2026-11-27T02-38-13-405Z.json`): 26/54, **reverted** (the doctor case still gets Otros 2/3; clean-food, lucas-mil and last-movement lost runs).
- **The model doesn't think:** no `<think>` in any answer or tool-call step (Qwen2.5 Instruct has no thinking support). The "Think inside <think> tags" line is removed from the system prompt and from the shared-behavior list in `agent-prompts.md`.
- **Eval changes (2026-11-27):** the name check ignores spaces (UberEats matches `uber eats`), and a `no saved claim` check fails staged replies that say the expense was saved, registered or confirmed. The check is also tallied apart. Earlier rates aren't directly comparable, so the current code needs a new reference run.
- Reference run (`movements-2026-11-27T02-54-00-050Z.json`): 33/54, no saved claim 35/35. The failures left are dates other than today (9), spoken amounts (`words-large`, `chilean-lucas`), the doctor category, `answer-followup` and `whisper-garbled`.
- **Decision (2026-11-27, the user's choice):** code-side fixes (spoken numbers, relative dates, a default category) and dropping the repetition penalties are listed under "Possible programmatic improvements" in `docs/agent-benchmark.md`, not done now. Phase 5 pauses here: Phase 7 runs next, then Phase 5 resumes on the chosen model, then Phase 6.
- **Decision (2026-11-27):** the `--experimental` (multi-turn) runs are paused until the single-turn results are good; Phase 5 iterates on the plain run only.
- Still open: the copied quoted examples (getLastMovement phrase, addNewExpense ask example), and `answer-followup`, which is a carry-over problem (Phase 6).

**If they work well,** remove the "Write fuller tool descriptions…" item from `docs/tech-debt.md`, record the results, and go to Phase 6. Also add harder cases: two expenses in one conversation, a correction after the date was resolved, and English-language cases.

## Phase 6: persistent case facts block (tech-debt item "Replace the ad hoc agent carry-over…")

- **Design:** the facts are a programmatic guardrail: code derives them (from tool arguments, the staged draft and the turn), and they are injected on every prompt. Nothing relies on the model remembering or reading back earlier turns. The fields are `name?`, `amount?`, `category?`, `date?` and `pending?` (what was last asked).
  - The block is sent alongside the last-exchange summary.
  - It is cleared on save or discard (`clearCarryOver`).
  - It lives in `carry-over.ts`, so the evals share it.
  - Localize the carried blocks at the same time (tech-debt item "Localize the carried context blocks").
- **Where the block goes:**
  - The facts block is injected into the **last user message** of each run, not the system prompt. Today `runAgent` (`src/hooks/agent/common/run-agent.ts`) appends `context` to the system message.
  - It appears **exactly once** in the messages sent, and earlier user messages never keep an old copy. Example: "añade un gasto por 9000 en comida" gets the block. The agent asks "¿cuándo?". When the user says "hoy", the first message is sent bare, and the freshly rebuilt block is attached only to "hoy".
  - Tool-call steps inside one run don't add copies.
  - To decide at the start of the phase: whether runs stay stateless (system + one user message, with the last exchange carried as text) or send the transcript as real messages. The "once, on the last user message" rule applies either way.
- **Eval:** add the scripted turn fields `staged` (a draft in review for the following turns) and `saved` / `discarded` (they clear the draft and the carry-over, like ConfirmationCard), and `factsInclude` checks on the multi-turn turns (if those cases were kept in Phase 3).
- **Testing:**
  - Jest for the pure derive, merge and format functions.
  - Jest: over two runs, the block occurs once, in the last user message.
  - A by-hand device check of the prompt size and latency per turn, with dev logs (see `dev-tooling.md`).
- **Later option:** an LLM summarizer call that updates the facts, only if the code-derived facts miss things the evals show matter.

## Phase 7: other models (only if the prompt doesn't solve it; tech-debt item "Test other local models…")

- **Trigger (2026-11-27):** after Phase 5, the single-turn rate is about 54%, and dates other than today failed under every wording. By the user's choice, this phase runs now, to tell prompt problems from model limits. Phase 5 then resumes on the chosen model.
- **First probe:** Qwen3 1.7B with thinking on and with thinking off, same prompt, cases and seeds, so the gain from thinking is separate from the gain from the model. Then Qwen2.5 3B for size alone. The eval must send the same thinking settings as the phone (`enable_thinking` through `chat_template_kwargs` in `evals/llama-server-ask-llm.ts`, matching `agent-context.tsx`), and the prompt tokens must leave room for the thinking budget.
- **After Phase 6:** rerun the best candidates, since a new carry-over format can change how the models rank on the follow-up cases.
- **Phase 7 steps** (in order):
  1. Add a `--thinking` flag to `evals/movements-agent.eval.ts`. It makes `llamaServerAskLLM` send `chat_template_kwargs: { enable_thinking: true }`, and leaving it off sends `enable_thinking: false`, so a thinking model never thinks by default. Mirror the phone's thinking budget if llama-server supports it, and write down any setting it can't mirror. Record `thinking` in the report.
  2. Read the model from llama-server (`/props` → `model_path`) and record it in the report and the console summary, so runs on different models can't be mixed up. Add a "Model" column to the results table in `docs/agent-benchmark.md` (earlier rows are Qwen2.5 1.5B).
  3. The user downloads the Qwen3 1.7B GGUF (Q4_K_M, the same quantization as now) into `evals/models/`, restarts `llama-server` with it and the same flags (`--jinja -c 4096`), and checks that tool calls come back parsed (`evals/README.md`).
  4. The user runs `npm run eval:agent -- --thinking` and `npm run eval:agent`.
  5. The user does the same with Qwen2.5 3B Q4_K_M (no `--thinking`), for size alone.
  5b. (Added 2026-11-27, the user's choice: thinking looks useful, and 1.7B with thinking is too slow for the phone.) The user runs Qwen3 0.6B Q4_K_M with `--thinking` (same `--reasoning-budget` server flags). It costs about a third of the 1.7B per token, so it tests whether thinking makes up for size at a speed closer to the phone's.
  5c. (Added 2026-11-27, the user's choice.) The user reruns Qwen3 1.7B with `--thinking` and `--reasoning-budget 256` (on the same prompt), to check whether a smaller budget keeps its wins at a speed the phone can take. If it wins, `THINKING_BUDGET` in `agent-context.tsx` changes to match.
  5d. (Added 2026-11-27, the user's choice.) Less thinking per turn, on Qwen3 1.7B only, in the eval only (the app is unchanged until the model is chosen). With the budget picked in 5c, the user runs two experiments separately, each against the plain `--thinking` run at that budget, and both are compared on score and time per turn: (a) `--thinking --strip-think`: earlier steps' `<think>` blocks dropped from the history; (b) `--thinking --no-think-after-stage`: no thinking on the reply after a draft is staged. Rejected: replacing the reply after staging with a fixed sentence in code, since it only removes that last step's thinking, the same gain as (b).
  6. Record each run in `docs/agent-benchmark.md` (row and analysis), compared case by case with the reference run, and note here. With thinking on, also check that the answer stays inside the 4096 context, and that no reasoning leaks into the visible reply.
  7. For the best one or two candidates, the device check below.
  8. The user picks the model (see the decision below). Then Phase 5 resumes on it.
- **Phase 7 status (2026-11-27):** steps 1–2 done.
  - `--thinking` sends `chat_template_kwargs: { enable_thinking: true }`, and its absence sends `false`. The report and console summary record `model` (`/props` → `model_path`, file name), `thinking` and `penalties`. The results table in `docs/agent-benchmark.md` has a "Model" column.
  - The thinking budget can't be sent per request: llama-server takes it as `--reasoning-budget 1024 --reasoning-budget-message "…"` at startup (`evals/README.md`, "Thinking"). Not mirrored: `thinking_forced_open` (llama-server picks it from the template).
  - The phone always sends `enable_thinking: true` (`agent-context.tsx`). If the chosen model is a thinking model run without thinking, the phone must send `false`; add that to the switch in the decision below.
  - Qwen3 1.7B with `--thinking` (2026-11-27): over a minute for the first case on the desktop CPU. Each step thinks up to the 1024-token budget, a turn takes 2–3 steps, and `runAgent` sends each step's `<think>` block back in the next step's prompt (2214 prompt tokens by run 2 of the first case). The phone is slower than the desktop, so thinking at this budget isn't workable there. The user expects the full run to do well: in the stopped run it got `clean-food` right, which Qwen3 without thinking failed every run. If it wins clearly, weigh a smaller `--reasoning-budget` (e.g. 256) and the code-side fixes in "Possible programmatic improvements" (`docs/agent-benchmark.md`) against the phone's speed.
  - Qwen3 1.7B without thinking (2026-11-27): 17/54 against 33/54 for the reference (`movements-2026-11-27T03-09-35-574Z.json`). Spoken amounts lose their tail (4500 → 4000), names are invented ("Aldi" for "almuerzo"), and several cases call no tool. Analysis in `docs/agent-benchmark.md`.
  - Qwen3 1.7B with `--thinking` (2026-11-27): 32/54 against 33/54 for the reference (`movements-2026-11-27T13-39-07-899Z.json`). It wins `chilean-lucas`, `answer-followup` and `yesterday`, and loses `lucas-mil`, the entity names and some amounts. It also claims a saved draft in `day-before-yesterday` (no saved claim 38/41). There's no reasoning leak, and every step fits the context. It takes 27 s per turn at the median on the desktop, against 3 s for the reference. The case-by-case analysis is in `docs/agent-benchmark.md`. In `digits-dotted`, "Sushi" for "almuerzo" comes from the addNewExpense example (open Phase 5 item).
  - Qwen2.5 3B (2026-11-27): 31/54 against 33/54 for the reference (`movements-2026-11-27T13-53-22-344Z.json`), so size alone doesn't help on this prompt. It's the only model to pass `words-large`. It loses `missing-amount`, where it stages the Sushi example's values (`Sushi`, 10000) for "Registra un gasto en comida". Dates stay 0/9. It takes 5.0 s per turn at the median on the desktop, against 3.1 s for the reference.
  - Qwen3 0.6B with `--thinking` (2026-11-27, step 5b): 21/54 (`movements-2026-11-27T14-10-44-461Z.json`). Thinking doesn't make up for the size: it has empty replies (13/54), broken formats, copied example names ("Sushi") and wrong amounts. It's also 4x slower than the reference at 13.6 s per turn at the median. Ruled out.
  - Qwen3 1.7B `--thinking` at budget 256 (2026-11-27, step 5c): 32/54, the same as at 1024 (`movements-2026-11-27T14-41-18-593Z.json`). It keeps `chilean-lucas` and `answer-followup`, and gets its first passes on `day-before-yesterday` and `explicit-date` (1/3 each). It's barely faster: 26.3 s per turn at the median against 27 s, because the median step already thinks about 130 tokens. Thinking on every step costs the time, not long thinking, so 5d is the lever. By the user's choice, the budget keeps halving (128, then 64, 32…) until it breaks: the score drops clearly below 32/54, or the thinking wins (`chilean-lucas`, `answer-followup`) are lost. 5d then runs at the lowest budget that didn't break.
  - Qwen3 1.7B `--thinking` at budget 128 (2026-11-27, 5c sweep): 28/54 (`movements-2026-11-27T15-16-12-970Z.json`), 17.1 s per turn at the median (against 26.3 s at 256). The thinking wins mostly hold, but the reply after staging breaks: 7 saved claims, and the cap is hit in 21 of 54 final steps. Analysis: 6 of the 9 reply failures come from a final step under the cap; the reasoning reads `pending_user_confirmation` as "the user confirmed", which 1024 and 256 also did, less often. Not a clear break: the user chose to keep 128 in, and to go on to 64.
  - Qwen3 1.7B `--thinking` at budget 64 (2026-11-27, 5c sweep): 24/54 (`movements-2026-11-27T18-56-05-025Z.json`), 11.2 s per turn at the median. The cap is hit in 52 of 54 final steps. The thinking wins mostly hold, but it copies the examples more (Sushi, 10000 in `missing-amount`; "Arreglo bicicleta", 30000 in `lucas-mil`), which the example rewrite targets.
  - **Decision (2026-11-27, the user's choice):** thinking stays a candidate at lower budgets, since 17.1 s (128) is much better than 26.3 s (256). Steps, in order:
    1. Run budget 64 on the reference prompt (end of the 5c sweep).
    2. Rewrite the tool examples and the reply-after-staging example to the `'phrase' → {args} (reason)` rule (`agent-tool-descriptions.md`), moved up from Phase 5. The reply example's reason states that the draft isn't saved until the user confirms it. **Done 2026-11-27, not yet evaluated:**
       - **Tool examples:** each one has a reason now.
       - **System prompt:** four full run examples (user phrase, short reasoning, call, result, reply). Two stage a draft, and two end in a real tool error (amount missing, item missing), where the reply says what's missing.
       - **Missing values:** the agent now calls `addNewExpense` and lets the error drive the question. Both "ask before calling" instructions and the no-call example are removed.
       - **Kept:** the Sushi example (the user's view: variety, not one example, is the fix). The parking example is gone.
       - **Size:** about 1060 tokens in es and 1045 in en, over the 1000 budget test. Size is reviewed later (the user's choice).
       - **Open:** this changes the "clarifying questions stay in scope" implication in `project-decisions.md`. It's part of the "full context in one message" open idea.
       - **Qwen3 1.7B `--thinking` at 256 (2026-11-27):** 38/54 against 32/54 for the old prompt (`movements-2026-11-27T20-04-58-690Z.json`), the best so far. It fixes `words-large`, `lucas-mil` and `entity-ubereats`, and nothing copies Sushi anymore. It loses `explicit-date`, has one addNewExpense loop, and sometimes gives the error example's reply without calling the tool. It's slower: 35.9 s per turn at the median against 26.3 s.
       - **Fix (2026-11-27, the user's choice):** the `addNewExpense` description's "Call it when the user reports a spend and you know the item and the amount" becomes "Call it when the user reports a spend", to match the call-then-error examples (the error reply without a call). Rerun at 256, then 128, 64 and Qwen2.5 1.5B on this prompt.
    3. Rerun Qwen3 1.7B `--thinking` on the new prompt at budgets 256, 128 and 64, and Qwen2.5 1.5B on it too, so the final choice compares both models on the same prompt.
    4. Then 5d (per-step thinking) at the budget that wins.
  - **Risk to check in 5d (a) (2026-11-27):** Qwen3's chat template (read from `/props`) drops reasoning only for assistant messages before the last user message, and keeps it for the tool-calling steps after it, so a run (system + one user message) is trained to see its own earlier reasoning. Dropping it may hurt the steps that chain tools (the date cases). llama.cpp also reuses the cached prefix, so the speed gain may be small.
  - **Why every step thinks (2026-11-27):** with `enable_thinking: true` the template adds no `<think>` itself, but Qwen3 is trained to always open a `<think>` block in thinking mode. (`thinking_forced_open` doesn't force thinking: in llama.rn it tells the parser and the thinking budget that the prompt already ends inside an open `<think>`, and `completion()` overwrites the app's `true` with the value detected from the template, which is likely `false` for Qwen3's template.) Turning thinking on or off per step is the harness's job (`enable_thinking`, or Qwen3's `/think` and `/no_think` soft switches in a user message), not the prompt's; a prompt can at most make the reasoning shorter.
  - **Decision (2026-11-27, the user's choice):** Qwen2.5 1.5B is the Qwen2.5 candidate (3B didn't beat it). The final choice is between it and the best Qwen3 1.7B thinking setup from 5c–5d.
  - `--no-penalties` added to the eval (repeat, frequency and presence penalties set to neutral; recorded as `penalties` in the report). On Qwen3 without thinking it changed nothing on the first cases, so the run was stopped. Not tried on Qwen2.5 1.5B.
  - Smoke-tested on Qwen2.5 1.5B with `--runs 1 --only clean-food`, with and without `--thinking` (the request is accepted; Qwen2.5 ignores the flag).
- **Candidates:** small instruct GGUF models with tool-calling support in llama.cpp / llama.rn, sized for the phone's RAM (e.g. a larger Qwen2.5, Qwen3 small models, Llama 3.2 3B). Check their chat template works with `llama-server --jinja` before running the eval.
- **Desktop eval:** run `npm run eval:agent` (plain; `--experimental` stays paused) for each candidate with the same prompt, cases and seeds. The user runs it. Record pass rates and prompt tokens per model in `docs/agent-benchmark.md`. The token estimate stays `chars / 4`, but a model's real tokenizer can differ.
- **On the device:** for the best one or two candidates, check the run time per turn (time to first token, total), the RAM use and the download size by hand, with the dev logs and adb (`.claude/rules/dev-tooling.md`). Desktop timings don't count.
- **Decision:** the user picks the model, weighing pass rate against run time and size. Switching means updating `QWEN_MODEL_NAME` / `QWEN_MODEL_URL` (`src/config/app-config.ts`), `enable_thinking` and `THINKING_BUDGET` in `agent-context.tsx` to match the chosen run, the sampling settings if needed (`agent-context.tsx`, mirrored in `evals/llama-server-ask-llm.ts`), and the model names in the rules that assume Qwen2.5 (`agent-prompts.md`).

## Results

Recorded in `docs/agent-benchmark.md` (the results table, plus an analysis per run). Phase 5 adds its rows there and compares them with the baseline case by case.
