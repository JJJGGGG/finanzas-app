---
name: react-compiler
description: Patterns the React Compiler lint requires (Animated.Value creation, no setState in effects).
paths:
  - "src/**/*.tsx"
---

# React Compiler

- **From decision:** React Compiler (`project-decisions.md`).
  - **Implications:**
    - `Animated.Value`s are created with `useState(() => new Animated.Value(x))`, not with `useRef(...).current`, because the lint rejects reading refs during render.
    - `setState` is never called synchronously inside an effect; the component is remounted with a `key` or split into a separate component instead.
