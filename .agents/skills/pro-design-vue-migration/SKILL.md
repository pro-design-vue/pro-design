---
name: pro-design-vue-migration
description: Use when upgrading a Vue 3 project from pro-design-vue 1.x to 2.0.0, scanning for removed or renamed 1.x APIs, or verifying a completed 2.0 migration.
---

# Pro Design Vue 1.x → 2.0 Migration

## When to Use

Use this skill when the user asks to:

- Upgrade `pro-design-vue` from 1.x (`<=1.6.1`) to `2.0.0`.
- Find 1.x-only props, events, or instance methods in a codebase (`sortOrder`, `remote-filter-sort`, `summaryFixed`, `setSelected`, `onSelectAll`, `column.slots`, etc.).
- Verify that a project's 2.0 migration is complete and semantically correct.

Do NOT use this skill for normal component usage or API lookup; use `pro-design-components` instead.

## Workflow

1. **Scan**: run the ripgrep commands in `references/scan-rules.md` against the project source (`src/`, `*.vue`, `*.ts`, `*.tsx`) and record every hit with file path and line number.
2. **Map**: for each hit, look up the replacement in `references/migration-table.md`; never guess a rename. Flag hits that require semantic changes (e.g. `request` second argument, `onChange` init action, `setSelectedRowKeys` overwrite semantics) for explicit review.
3. **Migrate**: apply replacements in the dependency order given in `references/scan-rules.md`, then update `package.json` to `pro-design-vue@^2.0.0` with peer deps `ant-design-vue@^4.2.0` and `vue@^3.5.0`.
4. **Verify**: run every check in `references/verify-checklist.md`, including a re-scan expecting zero 1.x-only API hits.
5. **Report**: summarize changed files, remaining manual review items, and verification results.

## References

- `references/migration-table.md` — authoritative breaking-change table (aligned with the 2.0 migration guide).
- `references/scan-rules.md` — grep/ripgrep detection commands and ordered replacement instructions.
- `references/verify-checklist.md` — type-check, test, and runtime regression checklist.

Official guide: https://pro-design.shene.org.cn/guide/advanced/migration-v2
1.x (1.6.1) archived docs: https://pro-design.shene.org.cn/v1/
