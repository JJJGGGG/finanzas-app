# Finance project

A privacy-focused personal finance app. It records the user's movements (income and expenses, including by voice), tracks savings, recurring expenses and planned purchases, and shows the user's finances through balances, dashboards and projections. Everything runs locally: no account, no cloud, and the data never leaves the phone.

Stack: Expo SDK v57, expo-router, react-native-paper, Drizzle (SQLite), `whisper.rn` (speech to text) and `llama.rn` (local LLM).

## Commands

- `npm start`: start the Expo dev server (`npm run android` / `npm run ios` to build and run natively).
- `npm test`: run the Jest tests.
- `npm run eval:agent`: run the agent evals (see `evals/README.md`).
- `npm run lint`: run the Expo lint.

## Repository map

- `src/app/`: screens and routes (expo-router).
- `src/components/`: UI. `ui/` holds the shared design system components; the other folders are grouped by domain.
- `src/theme/`: design tokens and the Paper and navigation themes.
- `src/i18n/`: UI copy (`es.ts` is the source, `en.ts` mirrors it).
- `src/db/`: Drizzle client and schema; migrations are in `drizzle/`.
- `src/hooks/`: providers and hooks; `hooks/agent/` holds the movements agent.
- `src/utils/`: helpers grouped by area (audio, dates, db, files, money, settings, whisper).
- `src/config/`: app configuration (model names, database name).
- `evals/`: agent evaluation cases and runner.

## Docs and decisions

- `docs/` holds longer documentation (design rationale, plans, technical debt).
- Project decisions live in `.claude/rules/` and follow the format in `.claude/rules/recording-decisions.md`. Rules load automatically, always or by path.
