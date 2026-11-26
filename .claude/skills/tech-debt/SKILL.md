---
name: tech-debt
description: Add an item to docs/tech-debt.md. Use when the user asks to note, log or add something as technical debt, or to leave a known issue for later.
---

# Add technical debt

1. Read `docs/tech-debt.md`. If an item already covers the issue, update it instead of adding one.
2. Add one bullet at the end of the list:

   `- **<Imperative title.>** <What's wrong and where (file paths).> <The fix.> <Priority or trigger, if any.>`

   Keep it to 1–3 sentences. Example:

   `- **Merge the settings helpers.** \`language-setting.ts\` and \`mask-setting.ts\` repeat the same get/parse/save code. Replace it with a typed \`createSetting(key, parse, serialize)\` helper. Low priority until a third setting is added.`
3. Don't fix the issue unless the user asks.
