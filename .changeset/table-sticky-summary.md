---
'@pro-design-vue/components': minor
---

feat(table): unify page-level sticky config into a single `sticky` object and add declarative summary via `column.summary` / `summary` prop. Old `paginationSticky` / `horizontalScrollSticky` / `summaryFixed` keep working but are deprecated. Also fixes summary cell `align` being ignored and sum silently dropping rows after a non-numeric value.

Behavior changes: with `sticky` enabled, a top summary now follows the sticky header by default (previously it scrolled away); a bottom summary on `summaryFixed: 'bottom'` / `summaryPosition: 'bottom'` now sticks to the viewport bottom by default instead of scrolling with the table.
