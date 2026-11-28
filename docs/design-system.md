# Design system + screen migration plan

## Context
The app records spendings through an on-device voice agent (Whisper for speech-to-text, Qwen for parsing). It has no backend. Its UI grew ad hoc: hard-coded hex values, react-native-paper's default MD2 theme, emoji icons, and English and Spanish copy mixed together. The agent also saves spendings without letting the user review them. This plan defines a small token-based design system for the current styling approach and the order to migrate every screen to it.

**Choices from the interview:**
- **Direction:** Secure Console (cool slate neutrals, softly raised cards, strong hierarchy).
- **Primary color:** electric green #2EE86F, with black (#111827) text and icons on it.
- **Spacing:** 4pt base grid.
- **Radius:** Soft (8/12/16).

When an Expo API fails, read the Expo v57 docs (see `.claude/rules/expo.md`).

---

## 1. Current state

> The audit and plan sections (1, 6 and 7) predate the Phase 3 refactor (`src/features/movements/`), so their file paths and names may be outdated.

**Styling approach:** each file uses `StyleSheet.create` with literal values. react-native-paper 5 supplies DataTable, Menu and IconButton through `PaperProvider theme={MD2LightTheme}` (`src/app/_layout.tsx:18`). There are no shared tokens, theme hook or dark mode. The system will keep StyleSheet plus Paper and add no new library.

**Main inconsistencies:**
- **Two brand blues:** `#007AFF` (`src/app/(tabs)/_layout.tsx:13,77`, `src/components/record-audio-button.tsx:57`, `initial-loading-bar.tsx:58`) and `#208AEF` (splash in `app.json`). The adaptive icon background is `#E6F4FE`.
- **Ad-hoc grays:** `#666` (`agent-chat-modal.tsx:52`), `#555555` (`initial-loading-bar.tsx:63`) and `#e0e0e0` (tab bar border, progress track).
- **Amounts:**
  - They are signalled by color only (`#d32f2f`/`#2e7d32`) and shown as a raw float with no formatting (`src/components/gastos-table.tsx:60-61`).
  - Dates are shown as raw ISO strings.
- **Emoji used as icons:** 🎙️ and 🛑 in the tab button and record button. Elsewhere the app uses MaterialCommunityIcons.
- **Mixed copy languages:** English strings ("Agent Conversation", "Hold to Speak", "Downloading…") sit next to Spanish screens. The app's default language is `es`.
- **Theme setting:** `app.json` sets `userInterfaceStyle: "automatic"`, but every screen is light-only, so the native chrome can go dark while the content stays white.
- **Leftover file:** `src/global.css` is a web template leftover that declares non-system fonts and is never imported.
- **Layout:**
  - The tab bar is absolutely positioned (`(tabs)/_layout.tsx:60`) and its only visible element is the center button.
  - Screen content does not reserve space for the tab bar, so it can hide the end of a list.
  - The inset maths (`-5`, `top: -15`, `bottom: insets.bottom/2`) are magic numbers.
- **Agent UI:**
  - `MessageContainer` prints raw role names and shows every message, including the system prompt, tool JSON and `<think>` text (`src/components/messages/message-container.tsx`).
  - A single `isBusy` flag hides the difference between transcribing and parsing.
  - Errors are only logged (`record-audio-button.tsx:22`, `agent-chat-modal.tsx:23`).
- **Setup flow:**
  - Whisper and agent download errors are ignored, so the loader spins forever (`initial-setup-*-model-wrapper.tsx`).
  - A migration error renders raw JSON (`initial-setup-migrations-wrapper.tsx:16`).
- **Stub screens:** six drawer screens are 6-line "En construcción" stubs with no padding or background.

---

## 2. Tokens

**Where they live:**
- `src/theme/tokens.ts` holds the scales.
- `src/theme/colors.ts` holds color roles keyed by scheme (`light` now, and `dark` can be added later with the same role names).
- `src/theme/paper-theme.ts` and `src/theme/navigation-theme.ts` map the tokens onto Paper (MD3) and the React Navigation headers and drawer.
- A `useTokens()` hook returns the active scheme's roles. It always returns light for now.

### 2.1 Color: light values (primary = electric green)

| Role | Value | Use |
|---|---|---|
| color.background.canvas | #F4F6F8 | Screen background |
| color.surface.default | #FFFFFF | Cards, sheets, rows, headers |
| color.surface.muted | #EEF1F4 | Chips, input fills, disabled fills |
| color.surface.inverse | #111827 | Snackbar, ring around icon-only accent controls |
| color.text.primary | #111827 | Body text and titles |
| color.text.secondary | #4B5563 | Supporting text, labels |
| color.text.tertiary | #5F6673 | Captions, timestamps, placeholders |
| color.text.onAccent | #111827 | Text and icons on the green fill |
| color.text.onInverse | #FFFFFF | Text on the inverse surface |
| color.text.accent | #127A3E | Links and selected text (never use the bright green as text) |
| color.action.primary | #2EE86F | Primary button, voice button, listening ring |
| color.action.primaryPressed | #1FC060 | Pressed state |
| color.border.subtle | #D5DAE0 | Dividers, card hairlines (decorative only) |
| color.border.strong | #7D8794 | Input outlines, unselected control borders (≥3:1) |
| color.money.income | #127A3E | Income amounts |
| color.money.expense | #B42318 | Expense amounts |
| color.money.neutral | #111827 | Transfers, zero amounts, masked amounts |
| color.status.danger | #B42318 / surface #FDECEA | Errors |
| color.status.success | #127A3E / surface #E7F9EE | Saved state |
| color.status.warning | #8A5A00 / surface #FFF4E0 | Missing or ambiguous parsed field |
| color.scrim | #111827 at 40% | Modal and drawer backdrop |

**Rules for electric green:**
- **Use it sparingly:** at most one green element per screen, to keep the screen calm.
- **No green text or thin lines:** the green on white is only 1.63:1, so it is never used for text or thin lines.
- **Icon-only green controls:** these are the voice button and the agent launcher. They get a 2pt `surface.inverse` ring so their boundary reaches 3:1 (WCAG 1.4.11).


### 2.2 Typography: system fonts (SF Pro / Roboto), no fontFamily set

| Role | Size / line height | Weight (iOS / Android) | Notes |
|---|---|---|---|
| type.display | 32 / 40 | 600 / 700 | Hero amount in the confirmation card; tabular numbers |
| type.title | 22 / 28 | 600 / 700 | Screen titles (headers) |
| type.heading | 17 / 22 | 600 / 700 | Card titles, section headers |
| type.body | 16 / 22 | 400 / 400 | Default text, chat bubbles |
| type.bodyStrong | 16 / 22 | 600 / 500 | Row names, emphasized values |
| type.amount | 16 / 22 | 600 / 500 | Inline amounts; `fontVariant: tabular-nums` |
| type.label | 14 / 20 | 500 / 500 | Buttons, chips, field labels |
| type.caption | 12 / 16 | 400 / 400 | Dates, hints, badges |

On Android, Roboto lacks 600, so those roles fall back to 700 or 500 as listed. Every role scales with the system font size. Only badges, tab and chip labels get `maxFontSizeMultiplier` 1.4.

### 2.3 Spacing (4pt base)

| Token | Value |
|---|---|
| space.1 | 4 |
| space.2 | 8 |
| space.3 | 12 |
| space.4 | 16 |
| space.6 | 24 |
| space.8 | 32 |

How the steps are used:
- **Screen gutter:** space.4.
- **Card padding:** space.4.
- **Row vertical padding:** space.3.
- **Gap between cards:** space.3.
- **Gap between screen sections:** space.6.

### 2.4 Radius (Soft)

| Token | Value | Use |
|---|---|---|
| radius.sm | 8 | Inputs, chips, small buttons |
| radius.md | 12 | Cards, bubbles, menus, buttons |
| radius.lg | 16 | Sheets, modal tops, confirmation card |
| radius.full | 999 | Voice button, launcher, badges |

### 2.5 Elevation (Secure Console uses soft raise)

| Token | iOS shadow (color #111827) | Android elevation | Use |
|---|---|---|---|
| elevation.0 | none | 0 | Rows, flat surfaces (keep the hairline border) |
| elevation.1 | y 1, radius 3, opacity 0.08 | 1 | Cards |
| elevation.2 | y 4, radius 12, opacity 0.12 | 4 | Confirmation card, menus, launcher |

Shadow rendering differs between the platforms:
- **Android tint:** Android draws its own shadow tint, so cards also keep a `border.subtle` hairline. This keeps their edges consistent on both platforms.
- **Shadowed views:** on iOS, a view with a shadow needs a solid background.

---

## 3. Domain elements

### Money semantics
- **MoneyText:** every amount renders through a `MoneyText` that uses `formatMoney` (Intl.NumberFormat).
  - The locale comes from the language setting.
  - Currency is CLP with 0 decimals. This is an assumption based on the dot-thousands parsing (`stripThousandsDots` in `src/features/movements/model.ts`); confirm it before implementing.
- **Direction is never shown by color alone:**

  | Direction | Sign | Icon | Color | Spoken label |
  |---|---|---|---|---|
  | Expense | "−" (true minus) | arrow-down-right | `money.expense` | "Gasto de 12.500 pesos" |
  | Income | "+" | arrow-up-left | `money.income` | "Ingreso de …" |
  | Neutral | none | none | `money.neutral` | — |

- **Number layout:** numbers always use tabular figures and are right-aligned in lists.

### Agent states (in `agent-chat-modal` and `VoiceButton`)

| State | Visual treatment |
|---|---|
| Idle | Green voice button with a mic icon and the caption "Mantén para hablar". The status line is hidden. |
| Listening (recording, then Whisper transcription) | The button keeps the green fill and adds an animated ring and a stop icon. The status line reads "Escuchando… suelta para enviar" with an elapsed timer, then "Transcribiendo en el dispositivo". With reduced motion, the ring is static. |
| Processing (Qwen) | The button is disabled (muted fill, spinner). The status line reads "Interpretando…". The streamed partial answer shows as a dimmed assistant bubble. |
| Error | An inline banner sits above the button with `status.danger` colors, an alert icon, a plain message and a "Reintentar" action that resets to idle. Errors are no longer only logged. |

Each state change is announced to screen readers (live region or announce).

### Privacy cues
- **PrivacyBadge:** a compact badge with a shield-lock icon and "En tu dispositivo". It appears in the right side of the drawer header and in the agent modal header.
  - Tapping it opens a short Paper Dialog: "Tu voz y tus datos se procesan en este teléfono. Sin cuenta, sin nube. Solo se usa internet para descargar los modelos una vez."
  - The badge stays truthful about the one-time model download.
- **MaskToggle:** an eye/eye-off icon button next to the badge.
  - When on, MoneyText shows "••••" in `money.neutral` with the direction icon and sign removed, and the spoken label "Monto oculto".
  - The setting persists in kv-store, following the `src/utils/settings/language-setting.ts` + `src/hooks/use-language-setting.tsx` pattern. The default is off.

### Confirmation flow
1. **Draft instead of insert:** when the agent calls `addNewExpense`, the app stages a **draft** instead of inserting it. The chat shows a `ConfirmationCard` (elevation.2, radius.lg) titled "Revisa antes de guardar".
2. **Card contents:**
   - The amount in type.display.
   - Name, category chip and a formatted date as rows that can each be edited.
3. **Correcting fields:**
   - Tapping a row edits it inline (TextField, CategoryChip group with ALLOWED_CATEGORIES, date field).
   - Errors from `NewMovementSchema` show under the field they belong to, in `status.danger`.
4. **Actions:**
   - "Guardar" (primary): calls `useRecordMovement` (`movements.record`).
   - "Descartar" (tertiary).
   - The user can also correct the draft by speaking again.
5. **After saving:** the card collapses to a `status.success` "Guardado" state with a check icon, and the spendings list refreshes.

---

## 4. Components

| Component | Variants | States | Tokens | Exists today |
|---|---|---|---|---|
| Screen | default, scroll | — | background.canvas, space.4, safe-area + tab inset | partial (ad-hoc Views) |
| AppText | one per type role; tones primary/secondary/tertiary/accent/danger | — | type.*, text.* | no |
| Button | primary, secondary (outlined), tertiary (text), destructive | default, pressed, disabled, loading | action.*, border.strong, radius.md, type.label, min 44/48 | partial (Pressable in record button) |
| IconButton | standard, onAccent | default, pressed, disabled | text.secondary, 44pt/48dp hit area | partial (Paper IconButton, 16px) |
| Card | default, raised | — | surface.default, border.subtle, radius.md, elevation.1/2 | no |
| Divider | inset, full | — | border.subtle | partial (tab border) |
| MoneyText | income, expense, neutral; sizes amount/display | masked | money.*, type.amount/display | partial (color only, gastos-table) |
| MovementRow | default | pressed, masked | surface.default, type.bodyStrong/caption, space.3/4 | partial (DataTable row) |
| MovementList (+ SectionHeader by date) | — | loading, empty | background.canvas, type.heading | partial (gastos-table) |
| OverflowMenu | — | open/closed | Paper Menu themed, radius.md, elevation.2 | yes (Paper Menu) |
| VoiceButton | — | idle, listening, processing, error, disabled | action.primary, surface.inverse ring, radius.full | partial (RecordAudioButton) |
| AgentLauncher | — | default, pressed | action.primary, ring, elevation.2, radius.full | partial (emoji tab button) |
| AgentStatus | listening, transcribing, processing | — | text.secondary, type.caption | no |
| MessageBubble | user, assistant, streaming | — | surface.muted / surface.default, radius.md, type.body | partial (MessageContainer) |
| ConfirmationCard | — | review, editing, invalid, saving, saved, discarded | elevation.2, radius.lg, status.* | no |
| TextField | text, numeric | default, focused, error, disabled | Paper TextInput (outlined) themed, border.strong, radius.sm | no |
| CategoryChip | — | selected, unselected | surface.muted, text.primary, border.strong, radius.sm | no |
| InlineBanner | danger, warning, success | with/without action | status.* | no |
| Snackbar | default | — | surface.inverse, text.onInverse | no (Paper Snackbar) |
| SetupProgress | — | pending, active, done, error per step | action.primary (bar on ink track), status.danger | partial (InitialLoadingBar) |
| EmptyState | — | — | type.heading/body, text.secondary | no |
| PrivacyBadge | header, inline | — | text.accent, surface.muted, type.caption, radius.full | no |
| MaskToggle | — | on, off | IconButton | no |
| LanguageToggle (drawer footer) | — | es, en | Paper SegmentedButtons, status.success.surface (selected, with check), border.strong, min 44/48 | yes |

The progress bar fill is green on an ink-tinted track (`surface.inverse` at 15%) so the bar still reads against white.

---

## 5. Accessibility (WCAG AA)

**Contrast for every text/background pair** (all computed):

| Text / background | Ratio |
|---|---|
| text.primary on canvas / surface / muted | 16.4 / 17.7 / 15.7 |
| text.secondary on canvas / surface / muted | 7.0 / 7.6 / 6.7 |
| text.tertiary on canvas / surface / muted | 5.3 / 5.8 / 5.1 |
| text.onAccent on action.primary / primaryPressed | 10.9 / 7.4 |
| text.onInverse on surface.inverse | 17.7 |
| text.accent / money.income on canvas / surface / muted | 5.0 / 5.4 / 4.8 |
| money.expense / status.danger on canvas / surface / muted | 6.1 / 6.6 / 5.8 |
| status.danger on danger surface | 5.8 |
| status.success on success surface | 5.0 |
| status.warning on warning surface | 5.4 |

**Non-text contrast:**

| Element | Ratio | Result |
|---|---|---|
| border.strong on canvas / surface | 3.4 / 3.6 | passes |
| action.primary on white | 1.6 | fails, so the ring rule in §2.1 applies |

**Touch targets:** every pressable is at least 44×44pt on iOS and 48×48dp on Android, using `hitSlop` where the visual element is smaller.

**Font scaling:** all text scales with the system setting.
- At the largest sizes, MovementRow stacks the amount below the name.
- No fixed-height text containers.

**Current gaps:**
- The row action `IconButton size={16}` is about 32dp, below the minimum (`gastos-table.tsx:71`).
- No pressable has an `accessibilityLabel` or role. The emoji-only tab button reads as "microphone emoji".
- Amount meaning relies on red/green alone.
- The 4-column DataTable truncates at large font sizes.
- Agent states and errors are never announced.
- `#666` hint text on white is 5.7:1 and passes, but the setup text color `#555555` is not themed.

---

## 6. Rework (beyond restyling)

| # | Files | Change and why | Behaviour change? |
|---|---|---|---|
| R1 | `src/app/_layout.tsx`, `app.json` | Replace MD2LightTheme with the token-built MD3 Paper theme and a navigation theme, so Paper and native headers share tokens. Set `userInterfaceStyle` to `light` until dark mode exists, and update the splash and adaptive icon colors. | Structure only (Paper MD2 to MD3 visuals) |
| R2 | `src/global.css` | Delete the unused web leftover that declares non-system fonts. | None |
| R3 | `src/app/(tabs)/_layout.tsx` | Replace the emoji Pressable and the magic inset maths with `AgentLauncher`. Screens get a bottom inset so the absolute tab bar stops covering content. | Structure only (same route push) |
| R4 | `src/components/record-audio-button.tsx` | Split it into a presentational `VoiceButton` (4 states) and keep the hook wiring where it is. Remove emoji and English copy. | Structure only |
| R5 | `src/app/agent-chat-modal.tsx` | Replace `isBusy` with a UI state (idle/listening/transcribing/processing/error) set around the existing `transcribe` and `askAgent` calls. Catch errors into the error state. | UI behaviour: errors become visible. Recording and parsing logic unchanged |
| R6 | `src/components/messages/message-container.tsx` | Rebuild it as `MessageBubble`. Show only user and assistant messages, strip `<think>` blocks from display, and render tool results as cards. | Display only (stored messages unchanged) |
| R7 ⚠ **logic change** | `src/hooks/agent/useMovementsAgent.tsx`, `src/hooks/agent/common/use-agent.tsx`, `agent-chat-modal.tsx` | `addNewExpense` validates and returns a **draft** instead of calling `registerMovement`. The UI holds the pending draft, and saving calls `registerMovement`, then invalidates the `['gastos']` query. Required by the confirmation flow. | **Yes: agent no longer writes to storage directly; the tool result text changes** |
| R8 | `src/components/gastos-table.tsx`, `src/app/(tabs)/(drawer)/gastos.tsx` | Replace the 4-column DataTable and pagination with `MovementList` (virtualized rows grouped by date). This fixes truncation at large font sizes, the raw date and amount, and the 32dp action button. Editar and Eliminar stay in an overflow menu, still unwired as today. | UI behaviour: scrolling replaces pagination. Query unchanged |
| R9 | `src/components/initial-setup/*` | Merge the three loaders into one `SetupProgress` that shows all steps (database, speech model, agent model). Surface the `error` values the wrappers already receive instead of spinning forever or printing JSON. Retrying would require re-init logic and is out of scope. | UI behaviour: errors visible. Init logic unchanged |
| R10 | Six stub screens in `src/app/(tabs)/(drawer)/` | Wrap them in `Screen` + `EmptyState`. | None |
| R11 | `src/app/(tabs)/(drawer)/_layout.tsx`, new `src/utils/settings/mask-setting.ts` + hook | Add `PrivacyBadge` and `MaskToggle` to `headerRight`. Add a persisted mask setting. | New UI setting only. Movement storage untouched |
| R12 | New `src/utils/money/format-money.ts` | Add a shared amount formatter. | None |

The remaining English copy in touched components moves to Spanish. (Superseded: UI copy is now translated through `src/i18n`, see `docs/i18n.md`.)

---

## 7. Migration order

1. Create the color, type, space, radius and elevation tokens plus `useTokens()` — Depends on: none — Everything else consumes them.
2. Build the Paper MD3 and navigation themes from the tokens and update the `app.json` colors and light mode (R1) — Depends on: 1 — Lets Paper components and native chrome adopt the tokens at once.
3. Delete `src/global.css` (R2) — Depends on: none — Removes conflicting font declarations.
4. Build the primitives: Screen, AppText, Button, IconButton, Card, Divider, InlineBanner — Depends on: 1, 2 — Every later screen is assembled from these.
5. Add the money formatter and MoneyText (R12) — Depends on: 4 — Amount semantics are needed by the list, the confirmation card and the mask.
6. Add the mask setting, MaskToggle and PrivacyBadge in the drawer header (R11) — Depends on: 4, 5 — Establishes the persistent privacy cues early.
7. Migrate the stub screens to Screen + EmptyState (R10) — Depends on: 4 — A quick win that themes six routes.
8. Rebuild the setup flow as SetupProgress with error display (R9) — Depends on: 4 — The first screen users see should match the system.
9. Replace GastosTable with MovementList and MovementRow and fix the bottom inset (R8) — Depends on: 5, 6 — Needs MoneyText and masking.
10. Replace the emoji tab button with AgentLauncher (R3) — Depends on: 4 — Unifies the agent entry point and the tab-bar insets.
11. Add the agent UI state model, VoiceButton and AgentStatus (R4, R5) — Depends on: 4 — Required before chat and confirmation can show states.
12. Rebuild MessageContainer as MessageBubble with role filtering (R6) — Depends on: 4, 11 — The streaming bubble depends on the processing state.
13. ⚠ Add draft staging, ConfirmationCard, save and query invalidation (R7, **logic change**) — Depends on: 5, 11, 12 — Needs MoneyText, agent states and bubbles in place.
14. Add PrivacyBadge to the agent modal header and switch the remaining copy to Spanish — Depends on: 6, 11 — Finishes the privacy cue where voice is captured.
15. Run an accessibility pass: labels, roles, announcements, hit slop, font-scaling QA and contrast spot-check — Depends on: 6–14 — Verifies AA across the finished screens.

---

## Verification
- **Static checks:** run `npx tsc --noEmit` and `npm run lint` after each step.
- **Devices:** run `npx expo run:ios` and `npx expo run:android`, then check each migrated screen on both at the default font size and the largest one. Use VoiceOver and TalkBack to confirm labels and state announcements.
- **End-to-end:**
  1. Hold the voice button and check that it moves through the listening, transcribing and processing states.
  2. Check that a ConfirmationCard appears and that nothing has been inserted yet.
  3. Edit a field, save, and check that the Gastos list updates with the formatted, signed amount.
  4. Toggle the mask and check that amounts hide everywhere and the setting survives a restart.
  5. Turn on airplane mode and check that an error shows in the error banner.
- **Contrast:** re-check any color changed during implementation against the §5 table.
