# Agent improvement plan

## Now

- **Model:** Qwen2.5 1.5B (main). Candidate: Qwen3 1.7B with thinking at budget 256 or 128 (A1).
- **Feature in progress:** B1, add an expense from one message. Its code is done (2026-11-27): one tool, `end_in_tool_use`, the card's category chips and date picker, and the eval cases. Not committed yet, and no model run on it yet.
- **Next step:** A3. The user runs the reference evals (commands in `evals/README.md`; Qwen3 needs the `--reasoning-budget` server flags). Record each run in `docs/benchmarks/agent-benchmark.md`, then start A4. A2 (device check) can run in parallel, after a fresh dev build (`npm run android`), since B1 added a native module (`@react-native-community/datetimepicker`).
- **Runs:** `docs/benchmarks/agent-benchmark.md`. History before this plan: `docs/plans/legacy/agent-improvement-plan.md` and `docs/benchmarks/legacy/agent-benchmark.md`.
- **Open questions for the user:**
  - The A4 target pass rate (≥ 90% is only a proposal).
  - The `whisper-garbled` expectation (4500 for "cuatro mil momentos").
- **Thinking budget:** the app still sends `THINKING_BUDGET = 1024` (`src/utils/llama/llama-language-model.ts`). For Qwen3 runs, the eval's budget is set on llama-server (`--reasoning-budget`), not in the code. The app's value only changes in A5, if Qwen3 is picked.

How it works: features are added one at a time. Each one is tuned (section A) until it's good, then the next one starts (section B).

Importance: **Must** is the core path, **Should** is worth doing but can wait, **Optional** is only if it pays off.

## A. Model tweaking

| # | Step | Importance | Depends on |
|---|---|---|---|
| A1 | **Decision:** Qwen2.5 1.5B is the main model; Qwen3 1.7B `--thinking` at 256 or 128 is the candidate. Others (Qwen2.5 3B, Qwen3 0.6B, Qwen3 without thinking) are ruled out (`docs/benchmarks/legacy/agent-benchmark.md`). | Must (recorded) | — |
| A2 | **Device check, once:** on the phone, measure time per turn (time to first token, total), RAM and download size for Qwen2.5 1.5B and Qwen3 1.7B at 256 and 128, with dev logs and adb. Rules out any setup too slow for the phone. Desktop Qwen3 runs took 17–36 s per turn. | Must | — |
| A3 | **Reference runs on the slimmed agent (B1):** Qwen2.5 1.5B plain, and Qwen3 at the budgets A2 didn't rule out. | Must | B1 |
| A4 | **Tweak until the feature is good:** one change per rerun on the prompt, examples and eval, until the target pass rate (proposal: ≥ 90%). Known B1 issues: spoken amounts losing the tail (4500 → 4000), example copying, the `whisper-garbled` expectation (ask the user). Repeated for each new feature. | Must | A3 |
| A5 | **Pick the model:** the result of A2–A4. If Qwen3 wins, switch the app: `QWEN_MODEL_NAME`/`URL` (`src/config/app-config.ts`), `enable_thinking` and `THINKING_BUDGET` (`src/utils/llama/llama-language-model.ts`). | Must (outcome) | A2–A4 |
| A6 | **Multi-turn** (clarifying questions with carried context, a case facts block, `--experimental` cases): a way to get features to work, not a feature. | Optional, last priority | — |

## B. Features (one at a time; each is tuned in A4 before the next)

| # | Feature | Importance | Status |
|---|---|---|---|
| B1 | **Add an expense from one message.** The agent stages only `name` and `amount` ("pagué 7000 en el McDonald's" → McDonald's, 7000). The date is today, changeable with a date picker in the ConfirmationCard. The user picks the category in the card. No clarifying questions: if the item or amount is missing, the tool returns an error and the agent asks the user to say the whole expense again. When `addNewExpense` succeeds, the run ends (`end_in_tool_use`) and a fixed message goes into the chat. | Must | In progress |
| B2 | **Dates by voice** ("ayer", "el lunes"…). How it's done is decided when it starts. The date picker stays for corrections. | Should | — |
| B3 | **Automatic category:** a suggestion pre-selected in the card, which the user can still change. | Optional (later) | — |
| B4 | **Last movement / analytics questions.** | Optional (later) | — |

## Working agreements

- The user runs the evals and the long model runs; the agent hands over the commands and waits for the report.
- One change per rerun, so each result has one cause.
- Every run is recorded in `docs/benchmarks/agent-benchmark.md`, compared case by case with the previous run on the same model.
- Prompt and tool-description changes follow `.claude/rules/agent/`.

## Open ideas (one line each, undecided)

(none yet)

## Removed from the plan (2026-11-27, the user's choice)

- Per-step thinking experiments (`--no-think-after-stage`, `--strip-think`). The eval flags stay, unused.
- The `--no-penalties` experiment on Qwen2.5.
