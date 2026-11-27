---
name: agent-prompts
description: How agent system prompts are written (language, localized examples, token budget, scope, no date, reply after staging, evals).
paths:
  - "src/hooks/agent/**"
---

# Agent prompts

- **Decision:** Instructions in agent system prompts and tool descriptions are written in English, in short imperative sentences.
  - **Why:** Qwen2.5 follows English instructions most reliably.
- **Decision:** Example user phrasings and example replies are localized: there is one set per app `Language` (es, en), chosen when the prompt and tools are built, like `REPLY_LANGUAGE`.
  - **Why:** Users talk to the agent in the app's language, and examples in that language anchor its behavior better.
- **Decision:** The system prompt plus the tool schemas stay under 900 estimated tokens (chars/4) in every language, checked by the budget test in `movements-agent-definition.test.ts`.
  - **Why:** The 4096-token context also holds the carried context, the thinking budget and the answer (`agent-context.tsx`), and a small model follows a short prompt better.
  - **Implications:**
    - Wording is terse, and every sentence must change the model's behavior.
    - The carried context blocks (`describeExchange`, and later the case facts block) are prompt text too and count against the same context.
- **Decision:** The system prompt holds only behavior shared by all tools: role, reply language, `<think>`/`<tool_call>` format, retrying on tool errors, asking when a value is missing, saying when no tool can do a request, how to use the carried blocks, and how to reply after a tool result.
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
