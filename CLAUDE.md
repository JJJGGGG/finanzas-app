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
- `src/features/`: one folder per domain (today movements and agent; planned: savings, recurring-expenses, planned-purchases, summary). Each holds model.ts, repository.ts, service.ts, hooks.ts, components/ and index.ts, its public API.
- `src/domain/`: shared kernel: money, periods, errors. Pure, small, used by every feature.
- `src/components/`: UI. `ui/` holds the shared design system components; the other folders are grouped by domain.
- `src/theme/`: design tokens and the Paper and navigation themes.
- `src/i18n/`: UI copy (`es.ts` is the source, `en.ts` mirrors it).
- `src/db/`: Drizzle client and schema; migrations are in `drizzle/`.
- `src/hooks/`: providers and hooks; `hooks/agent/` holds the movements agent.
- `src/utils/`: helpers grouped by area (audio, dates, db, files, money, settings, whisper).
- `src/config/`: app configuration (model names, database name).
- `src/container.ts`: builds every repository and service (composition root).
- `src/test/`: test fixtures and helpers.
- `__tests__/`: screen-level flow tests (outside src/app/ so expo-router doesn't load them).
- `evals/`: agent evaluation cases and runner.
- Legacy, emptied during the refactor: domain folders in `src/components/` and `src/hooks/agent/` move into `src/features/`.

## Architecture

Feature-first: `src/features/<domain>/` holds everything for one domain. Inside a feature, imports go one way: components/ → hooks.ts → service.ts → repository.ts → db/, and every file may import model.ts.
Features use each other only through `index.ts` (or `model.ts` from pure code), in one direction:
summary → savings, recurring-expenses, planned-purchases → movements; agent → movements.
Routes in `src/app/` only compose feature components.
Details: `.claude/rules/architecture.md`. Code rules: `.claude/rules/code-style.md`.

## Before finishing any change

- `npm run lint` and `npm test` pass, with no new warnings in files you touched.
- Run the `clean-code-reviewer` agent on the diff and fix what it reports.

## Docs and decisions

- `docs/` holds longer documentation (design rationale, plans, technical debt).
- Project decisions live in `.claude/rules/` and follow the format in `.claude/rules/recording-decisions.md`. Rules load automatically, always or by path.