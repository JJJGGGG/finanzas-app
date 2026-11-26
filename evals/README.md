# Evals

- Agent evals (this page): `npm run eval:agent`.
- Whisper benchmark: `npm run eval:whisper` and `npm run eval:whisper:add`, documented in `docs/whisper-benchmark.md`.

# Agent evals (real model)

These evals run the movements agent prompt against the real Qwen model on your desktop and score the tool calls it makes. They are opt-in and slow, and they are **not** part of `npm test`.

## Why llama-server

llama.rn (the phone) wraps llama.cpp's chat-template and tool-call parsing. `llama-server --jinja` uses the same code with the GGUF's own template, so the model gets the same prompt it gets on the phone. The eval calls the app's own `runAgent`, `buildMovementsSystemPrompt` and `createMovementsToolFunctions`, with stubbed persistence.

## Setup (once)

1. Install llama.cpp, using a release binary from https://github.com/ggml-org/llama.cpp/releases or `brew install llama.cpp`.
2. Download the same GGUF the app uses (`QWEN_MODEL_NAME` / `QWEN_MODEL_URL` in `src/config/app-config.ts`):
   `qwen2.5-1.5b-instruct-q4_k_m.gguf`.

## Run

```sh
llama-server -m qwen2.5-1.5b-instruct-q4_k_m.gguf --jinja -c 4096 --port 8080
npm run eval:agent                          # all cases, 3 runs each
npm run eval:agent -- --runs 5 --only yesterday,correct-amount
npm run eval:agent -- --url http://127.0.0.1:9000   # or LLAMA_SERVER_URL=...
```

Output is one line per case (`PASS` / `FLAKY` / `FAIL`, the runs passed, and the failed checks), plus an overall pass rate. A full JSON report is written to `evals/results/` (gitignored), with every draft and reply.

## Cases

The cases are in `cases/movements.json`. `today` is fixed (2026-11-25, a Wednesday), so relative dates are checked deterministically. Each case can set:

- `draft` / `lastExchange`: the carried state, formatted exactly like the app does (`describeDraft`, `describeExchange`).
- `expect.tool`: a tool the model must call.
- `expect.amount` / `category` / `date`: checked against the **staged draft**. The amount is negative for expenses.
- `expect.nameIncludes` / `replyIncludes`: case- and accent-insensitive substrings.
- `expect.noDraft`: the model must not stage anything (it should ask instead).

## Keep in sync

- Sampling settings in `llama-server-ask-llm.ts` (`SAMPLING`) must match `completion()` in `src/hooks/agent/common/agent-context.tsx`.
- When you change the prompt, run the eval before and after. The Jest snapshot in `movements-agent-definition.test.ts` only says *that* the prompt changed; this eval says whether the change made the model better.
