---
name: recording-decisions
description: The format for writing decisions in .claude/rules/ (Decision, Why, Implications, From decision).
---

# Recording decisions

Write each new decision in `.claude/rules/` as bullet points, in this format:

- **Decision:** One clear, unambiguous sentence stating what was decided.
  - **Why:** 1-2 short sentences with the reason.
  - **Implications:** (optional) Side effects of the decision, one sentence per bullet. Side effects go here, never as separate decisions.

When a rule file lists side effects of a decision recorded in another rule file, it points to that decision instead of repeating it:

- **From decision:** <the decision's short name> (`<file>.md`).
  - **Implications:** ...
