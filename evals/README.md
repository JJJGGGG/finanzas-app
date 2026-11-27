# Evals

- Agent evals (this page): `npm run eval:agent`. When to rerun them and the results so far are in `docs/agent-benchmark.md`.
- Whisper benchmark: `npm run eval:whisper` and `npm run eval:whisper:add`, documented in `docs/whisper-benchmark.md`.

# Agent evals (real model)

These evals run the movements agent prompt against the real Qwen model on your desktop and score the tool calls it makes. They are opt-in and slow, and they are **not** part of `npm test`.

## Why llama-server

You don't install llama.rn on the desktop: it's the React Native library the app uses on the phone. llama.rn wraps llama.cpp, and llama.cpp ships `llama-server`, a local HTTP server. `llama-server --jinja` uses the same chat-template and tool-call parsing code with the GGUF's own template, so the model gets the same prompt it gets on the phone. The eval calls the app's own `runAgent`, `buildMovementsSystemPrompt` and `createMovementsToolFunctions` against that server, with stubbed persistence.

## Setup (once)

1. **Install llama.cpp** (it provides the `llama-server` command).

   **Linux (x64):** download a prebuilt release from https://github.com/ggml-org/llama.cpp/releases. Each build (`bNNNNN`) has a `llama-bNNNNN-bin-ubuntu-x64.tar.gz` (CPU; there are also `-vulkan-`, `-cuda-` and `-rocm-` variants for GPUs). It unpacks to one flat `llama-bNNNNN/` folder with `llama-server` next to its `.so` libraries, so keep the folder together and link the binary into `~/.local/bin`:

   ```sh
   B=b12800   # or a newer build from the releases page
   mkdir -p ~/.local/opt ~/.local/bin
   curl -L "https://github.com/ggml-org/llama.cpp/releases/download/$B/llama-$B-bin-ubuntu-x64.tar.gz" | tar xz -C ~/.local/opt
   ln -sf ~/.local/opt/llama-$B/llama-server ~/.local/bin/llama-server
   ```

   `~/.local/bin` must be on your `PATH` (in fish: `fish_add_path ~/.local/bin`).

   **macOS:** `brew install llama.cpp`.

   Check it with `llama-server --version`.
2. **Download the model** the app uses (`QWEN_MODEL_NAME` / `QWEN_MODEL_URL` in `src/config/app-config.ts`) into `evals/models/` (gitignored):

   ```sh
   mkdir -p evals/models
   curl -L -o evals/models/qwen2.5-1.5b-instruct-q4_k_m.gguf \
     "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf?download=true"
   ```

## Run

In one terminal, start the server and leave it running:

```sh
llama-server -m evals/models/qwen2.5-1.5b-instruct-q4_k_m.gguf --jinja -c 4096 --port 8080
```

In another terminal, run the eval:

```sh
npm run eval:agent                          # single-turn cases, 3 runs each
npm run eval:agent -- --experimental        # also the experimental multi-turn cases
npm run eval:agent -- --runs 5 --only yesterday,correct-amount
npm run eval:agent -- --url http://127.0.0.1:9000   # or LLAMA_SERVER_URL=...
```

Each case runs several times (`--runs`, 3 by default), and a run passes only if every check passes. The console prints one line per case (`✓ PASS`, `~ FLAKY` or `✗ FAIL`, how many runs passed, and the largest prompt). Under a case that didn't pass every run, each failed run shows:

- `tools`: what the model called, in order, and what happened (`addNewExpense staged a draft`, `addNewExpense REJECTED (date missing)`).
- `✗ …`: each failed check in plain words (`nothing was staged (expected amount -4500, …)`, `reply too long: 356 chars (max 120)`).
- `reply`: the start of the model's visible reply.

The summary at the end gives separate pass rates for single-turn cases, multi-turn cases (only with `--experimental`) and the reply-length checks (every turn with `maxReplyChars`, whether or not it staged), so the single-turn rate is never mixed with the experimental one. A full JSON report is written to `evals/results/` (gitignored), with every check, tool call (arguments and result), staged draft, visible reply and raw model answer.

## Cases

The cases are in `cases/movements.json`. `today` is fixed (2026-11-25, a Wednesday), so relative dates are checked deterministically.

A case is either one turn (`input` + `expect`) or a scripted conversation (`turns: [{ user, expect, assistant? }]`).

### Multi-turn cases (experimental)

The `rt-*` cases are experimental: they run only with `--experimental`, and are kept after the baseline to measure the carry-over (see `docs/plans/agent-improvement-plan.md`).

- Every turn except the last has a canned `assistant` reply; this is validated when the cases load.
- There is one model run per user turn. Turn k runs with turns 1..k-1 folded through `nextCarryOver` (`src/hooks/agent/common/carry-over.ts`) using the canned replies, never the model's own answers, so a case doesn't depend on what the model happened to say earlier.
- Every turn is graded against its own `expect`. A case passes only if every turn passes; failed checks are prefixed with their turn (`t2:asks(...)`).
- No draft is ever carried: the app locks the agent input while a draft is open, and the user corrects it in the ConfirmationCard (`.claude/rules/project-decisions.md`).

Each case can set:

- `lastExchange`: the carried state before the first turn, formatted exactly like the app does (`describeExchange`).
- `turns`: the scripted conversation (see above), instead of `input` + `expect`.

Each `expect` can set:

- `tool`: a tool the model must call in this turn.
- `toolsInOrder`: tools the model must call in this turn, in this order (other calls may come in between).
- `amount` / `category` / `date`: checked against the draft staged in this run. The amount is negative for expenses.
- `nameIncludes` / `replyIncludes`: case- and accent-insensitive substrings of the draft name and the visible reply.
- `noDraft`: the model must not stage anything in this turn.
- `asks`: nothing is staged in this turn and the visible reply contains `?`.
- `maxReplyChars`: the visible reply has at most this many characters (120 after staging).

An empty `expect` (`{}`) only checks that the turn finished with a visible reply; use it for turns where more than one behavior is fine (asking for the date or defaulting to today).

## Prompt size

Every run records the estimated prompt tokens (`chars / 4`, like the budget test) of the system prompt + tool schemas + carried context. The console shows the max per case and overall, and the JSON report stores `promptTokens` per turn and `maxPromptTokens` per case. It's a report only, with no pass/fail.

## Keep in sync

- Sampling settings in `llama-server-ask-llm.ts` (`SAMPLING`) must match `completion()` in `src/hooks/agent/common/agent-context.tsx`.
- When you change the prompt, run the eval before and after. The Jest snapshot in `movements-agent-definition.test.ts` only says *that* the prompt changed; this eval says whether the change made the model better.
