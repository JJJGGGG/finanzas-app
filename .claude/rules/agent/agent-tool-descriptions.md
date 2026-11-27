---
name: agent-tool-descriptions
description: How agent tool descriptions, parameter descriptions, examples (phrase → args → reason) and tool results are written.
paths:
  - "src/hooks/agent/**"
---

# Agent tool descriptions

- **Decision:** Each tool description covers, tersely and in this order: purpose (including side effects), when it must be called and when not (naming the other tools), outputs (including the error and empty cases), limitations, and examples.
  - **Why:** A small model picks tools and arguments only from these descriptions. It needs to know what a tool can't do, so it asks the user instead of guessing.
  - **Implications:** Inputs are described in the parameter descriptions, not repeated in the tool description.
- **Decision:** Each example shows the user phrase, the arguments the tool receives, and a short reason stating the general rule behind them (`'phrase' → {args} (reason)`), taken from the current language's set: 3–5 examples for a tool with parameters, 1–2 for a tool without parameters, written `user: 'phrase' → {} (reason)`.
  - **Why:** Seeing the exact arguments for real phrasings teaches the conversion (spoken numbers, relative days) better than prose, and the reason makes the model apply the rule instead of copying the values: in the 2026-11-27 benchmarks the models named "Gasté 4.500 en un almuerzo" "Sushi", copying the `'almorcé sushi…' → {name:'Sushi'}` example.
  - **Implications:**
    - A phrase with no `→ {args}` and no speaker reads as text to say: in the 2026-11-27 benchmark the model replied with the bare `getLastMovement` example phrase instead of calling the tool.
    - The reason is an instruction, so it's written in English (`agent-prompts.md`), in a few words, and states the rule ("name is the item bought", "lucas means thousands"), not the values again.
    - A no-call example keeps the same shape: `'phrase' → no call, ask "…" (reason)`.
    - Reasons count against the 900-token budget (`agent-prompts.md`), so they can mean fewer examples.
- **Decision:** A parameter description is short: the format or unit plus one example value. Enum values are not repeated in the text.
  - **Why:** It keeps the schema small. The enum is already in the schema.
- **Decision:** A tool returns only its result data (status, values, errors), never prose or instructions for the model.
  - **Why:** How to reply is shared behavior that belongs in the system prompt. Prose in results costs tokens and competes with it.
