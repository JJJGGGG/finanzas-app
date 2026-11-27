---
name: project-decisions
description: Decisions that apply to the whole app (on-device processing, React Compiler, agent confirmation).
---

# Project decisions

- **Decision:** Speech recognition, the agent and data storage all run on the device, and the only network use is the one-time model download.
  - **Why:** The user's voice and financial data never leave the phone.
  - **Implications:**
    - No backend or network calls are added.
    - UI privacy copy states this truthfully (see `ui/privacy-ui.md`).
- **Decision:** The project uses React Compiler (`app.json` → `experiments.reactCompiler: true`) and its lint rules.
  - **Why:** It memoizes components automatically, so there's no manual `useMemo`/`useCallback` to maintain.
  - **Implications:** Code follows the compiler's patterns (see `react-compiler.md`).
- **Decision:** The agent never saves data; it stages a draft, and only the user's confirmation in `ConfirmationCard` saves it.
  - **Why:** Voice transcription and parsing can be wrong, so the user reviews every entry before it is saved.
  - **Implications:** Agent tools never call database writes directly.
- **Decision:** The agent builds one draft per expense, and the user corrects it only in `ConfirmationCard`; agent input is locked while a draft is open.
  - **Why:** It keeps the small model's job to one step (clarify, then stage), and editing fields in the card is more reliable than a spoken correction.
  - **Implications:**
    - The draft is never carried to the model, and the system prompt doesn't mention it.
    - Clarifying questions before the draft is staged stay in scope, including corrections at that stage.
