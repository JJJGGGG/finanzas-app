# Architecture

Feature-first: each domain lives in src/features/<domain>/. Routes in src/app/ only compose features.

## Decisions
- **Decision:** Code is organized feature-first ("screaming" architecture): each domain lives in `src/features/<domain>/` with model, repository, service, hooks, components and an `index.ts` public API.
  - **Why:** Business logic mixed into components and hooks was hard to test and got more cluttered with each change; grouping by domain keeps each change, and each Claude Code session, inside one folder. Top-level layer folders (models/, services/, repositories/) were rejected because they scatter one domain across the tree.
- **Decision:** TanStack Query is the only way React reads and writes data.
  - **Why:** useEffect-based data hooks need manual loading/error state and manual refetch, with no caching; Drizzle `useLiveQuery` builds queries inside hooks, bypassing the repositories.
  - **Implications:**
    - UI gets data only through hooks.
    - Mutations invalidate the query keys they affect.
- **Decision:** Features depend on each other in one direction, through `index.ts` only (or `model.ts` from pure code, see below), and each table has one owner feature.
  - **Why:** Event buses between features were rejected because they hide dependencies instead of removing cycles.
  - **Implications:** Boundaries are enforced by `eslint-plugin-boundaries` and file-level lint rules.
- **Decision:** Pure code outside a feature (such as the agent definition and the evals) imports the feature's `model.ts` instead of its `index.ts`.
  - **Why:** `index.ts` also exports components, which load React Native, and the desktop evals run under tsx, which can't load it.
  - **Implications:** Lint allows both files as entry points, so `model.ts` must stay free of React and platform imports.
- **Decision:** A service that needs native engines loaded asynchronously is built by its feature's provider once the engines exist, not by `container.ts`.
  - **Why:** `container.ts` builds services synchronously at startup, before the models have downloaded and loaded.
  - **Implications:**
    - Today this applies only to the agent: `features/agent/provider.tsx` builds the agent service after Whisper and the LLM load, and the screen shows "not ready" until then.
    - Its other dependencies (movements, clock, settings) are still passed in as parameters, like any service.

## Inside a feature
- model.ts: domain types and pure functions. No React, no Drizzle, no expo-*, no I/O.
- repository.ts: the only file that imports db/ or drizzle-orm. Exports an interface (MovementRepository) and a factory (createMovementRepository(db)). Returns models, never rows. No business rules.
- repository.fake.ts: in-memory implementation of the interface, for tests.
- service.ts: business rules, one method per use case, named as a user would say it (record, contribute, markBought). Receives repositories, other features' services, the clock and id generation as parameters. Imports the repository interface with `import type` only.
- hooks.ts: TanStack Query. A query hook calls one service method; a mutation hook calls one and invalidates every key it affects. Keys come from src/hooks/queryKeys.ts, services from useServices(). No business logic.
- components/: render and handle events. Data from the feature's hooks only.
- index.ts: the public API: types, hooks, components, and the factories container.ts needs. Outside the feature, import only from index.ts (or model.ts from pure code). The factories are for container.ts only.
- Never import the feature's own index.ts from inside the feature (creates cycles); import the file directly.

## Between features
- Each table has exactly one owner feature. Only that feature's repository reads or writes it.
- Dependency direction (an arrow means "may import from its index.ts"):
  summary → savings, recurring-expenses, planned-purchases → movements
  agent → movements
- A feature that needs another's data or actions receives that feature's service as a dependency (createSavingService({ savings, movements })). Never its repository.
- summary may have a read-only repository that joins tables for dashboards. Writes always go through the owner.
- If two features need each other, stop and ask: the shared part belongs in domain/, or they are one feature.
- A screen that shows several features composes their components in src/app/. Features never import each other's components.

## Shared code
- src/domain/: shared kernel (money, periods, errors). Pure and small. Logic used by one feature belongs in that feature. Every folder may import it.
- src/components/ui/: design system, domain-free.
- src/hooks/: app-wide providers and queryKeys.ts. services.ts holds the context and useServices(); ServicesProvider.tsx is the one file that imports db/client and container.ts.
- src/container.ts: composition root. createServices(db) builds every repository and service. Never imports db/client.
- src/utils/: platform adapters only (audio, files, whisper, llama, settings storage).
- src/db/, src/theme/, src/i18n/, src/config/: unchanged.
- Screen-level flow tests live in __tests__/ at the repo root, because expo-router treats test files in src/app/ as routes. They go through the screen's route entry so they survive refactors underneath.
