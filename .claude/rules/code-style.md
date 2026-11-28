---
paths:
  - "src/features/**"
  - "src/domain/**"
  - "src/components/**"
  - "__tests__/**"
---
# Code style

## One function, one job
- A function's name describes everything it does without "and". If it needs "and", split it.
- Pure functions compute. Thin functions at the edges do I/O and call them.
- No boolean flag parameters that switch behavior (save(m, true)). Write two functions.
- At most 4 parameters. Group the rest in an object.
- Early returns over nested ifs.

## Testable by design
- Dependencies are parameters: repositories, other services, the clock (now: () => Date), ids (newId: () => string). Never call new Date() or generate ids inside model.ts or service.ts.
- Every new or changed function in model.ts and service.ts gets a test in the same change, next to it: model.test.ts, service.test.ts.
- Services are tested with the feature's repository.fake.ts, never with mocks of Drizzle.
- Component tests live next to the component. __tests__/ is for screen-level flows that render routes (lint rejects component imports there; jest.mock() still works).
- Screen tests mock at the edges (native modules, adapters, injected services), not our own components, except heavy native ones.

## Changing code
- Change the existing function. No parallel V2 versions, flags or copies.
- Delete what your change made obsolete in the same edit.
- If a change would give a function a second job, split it first, then change it.
- Comments explain why, never what changed.