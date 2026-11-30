# Editable Table Hardening Design

## Goal

Improve the ProTable editable implementation without changing unrelated table behavior:

1. Make validation visible in the row editing demo.
2. Support partial default cell editing in cell mode, demonstrated with row data.
3. Support single-row editing and demonstrate adding a new editable row.
4. Document Select option fallback to `valueEnum`.
5. Remove performance and virtual-scroll correctness gaps introduced by editable state handling.
6. Demonstrate the existing `addEditRow()` instance method in the row editing demo.

## Scope

Affected areas:

- `packages/components/table/src/hooks/useEditable.ts`
- `packages/components/table/src/components/Body/BodyCell.vue`
- `packages/components/table/src/components/Body/BodyEditCell.tsx`
- `packages/components/table/src/components/Body/BodyRow.vue`
- `packages/components/table/src/utils/editable.ts`
- `packages/components/table/src/hooks/useData.ts`
- `packages/components/table/src/components/context/TableContext.ts`
- `packages/components/table/src/components/interface.ts`
- `docs/component/table.md`
- `docs/examples/table/editable.vue`
- `docs/examples/table/cell-editable.vue`
- related unit tests

Non-goals:

- No new editor components.
- No new instance methods; `addEditRow()` already exists and will be documented and demonstrated.
- Public configuration additions are limited to function-valued `defaultEdit`, table-level `onlyOne`, and `onOnlyOneReject`.
- No change to the published version or changelog.

## Design

### 1. Row validation feedback

Keep the existing validation flow: `saveEdit()` validates before `onSave`, `updateRowData`, and exiting edit mode.

Update `docs/examples/table/editable.vue`:

- Capture the `Promise<boolean>` returned by `saveEdit()`.
- Display a short per-row result message near the action buttons.
- Configure `editable.onValidate` to show the number of failed fields.
- Add an email format rule to the email column using the supported `pattern` rule.

This is a demo-level change; the core validation result type remains `TablePromiseErrorData`.

Add table-level `onlyOne?: boolean` to `TableEditableConfig`:

- When `true`, row mode keeps at most one row in the editing state.
- Starting another row, including through `addEditRow()`, is rejected while a row is already editing. The current row is not cancelled, changed, or written back.
- `startEdit(rowKey)` and `addEditRow(record)` return `false` when rejected.
- Add `onOnlyOneReject?: (keys: Key[]) => void` so callers can customize the rejection feedback. When omitted, the table shows a default `message.warning('同一时间只能编辑一行')`.
- `addEditRow()` checks the guard before inserting the record, so no new row is added when rejected.
- Initial `editKeys`/`defaultEditKeys` are trimmed to the first key when `onlyOne` is enabled.
- Default value is `false`, preserving current multi-row behavior.

Update the row demo with `onlyOne: true` and a toolbar button that calls `addEditRow()` with a new generated `id`, demonstrating the rejection prompt and manual row insertion when no row is active.

### 2. Partial default cell editing

Widen column-level `defaultEdit` from `boolean` to:

```ts
defaultEdit?: boolean | ((context: EditableContext<T>) => boolean)
```

Behavior:

- In cell mode, `BodyCell.vue` evaluates `defaultEdit` with the same cell context used by `editable`, including `record` and `column`.
- When true, the cell renders its editor immediately on mount without registering a user-opened cell key.
- This avoids `editCellKeys` growth under virtual scrolling.
- Row mode continues to use `editKeys` only.
- `keepEdit` remains a column-level boolean and keeps rendering the editor.

Update `docs/examples/table/cell-editable.vue` so one data column uses `defaultEdit: ({ record }) => record.id === 1`, demonstrating that default editing can be decided from row data.

No new table-level cell-key option is introduced in this change.

### 3. Select `valueEnum` fallback

Keep the existing fallback order in `BodyEditCell.tsx`:

1. `request` result
2. `editable.props.options`
3. column `valueEnum`

Documentation changes:

- State the fallback order explicitly.
- State that `options: []` is intentional and does not fall back.
- State that `valueEnum` keys are strings, so numeric values need matching string keys.
- Remove explicit `props.options` from at least one demo status column so the fallback is exercised.

### 4. Editable state and virtual scrolling

Change `useEditable.ts`:

- Replace eager `inject(EditableKey, defaultValue)` with lazy default context creation so non-editable tables do not allocate three `computed` and three `shallowRef` instances per row.
- Enforce `onlyOne` when initializing edit keys and inside `startEdit(rowKey)` by rejecting new rows and calling `onOnlyOneReject` or the default warning.
- Keep `editCellKeys` as the public array but maintain an internal `Set<string>` for O(1) `isEditing` checks.
- Change `editingCells` to `shallowRef` and update it with `triggerRef`.
- Keep editor validators registered while the cell key remains open. Unmounting an editor due to virtual scrolling must not unregister its validator.
- Remove validators only in `closeEditor`, `stopEdit`, `clearEdit`, and editable-state reset paths.
- Derive affected row keys from persistent editor metadata plus `editKeys`, so scrolled-out cell edits are still validated and saved.
- Remove the `watch(props.editable)` reset that clears state whenever an inline object prop is recreated.
- Use `getCellKey` consistently for error-map keys.

Change `BodyCell.vue`:

- Use `startEdit(rowKey, columnKey)` instead of raw `openEditor(cellKey)` so the hook knows both keys.
- Evaluate `defaultEdit` as a function or boolean.
- Remove `defaultEdit` mount/key watcher that accumulated cell keys.

Change `BodyEditCell.tsx`:

- Register the validator on mount.
- Do not unregister the validator on unmount; `onEdited` still fires there.
- Continue to update `editRowsMap` through `onUpdate:value`.

### 5. Virtual slice fix

In `useData.ts`, apply `getVirtualSliceLimit()` only when `virtual` is enabled. Non-virtual tables must render through `endIndex + 1` as before.

Keep `virtualMaxCount` behavior and tests for virtual tables unchanged.

## Risks and Mitigations

- Persistent validators may remain if a row is removed without `stopEdit`/`clearEdit`. The hook already exposes `clearEdit`, and explicit close paths remove metadata; this is acceptable for this change.
- Function-valued `defaultEdit` is evaluated per rendered cell; users should avoid expensive work in the callback.
- Removing the editable prop watcher means runtime changes to `editKeys` no longer reset internal state; callers should use `clearEdit()` or expose methods for explicit resets.

## Testing

Unit tests:

- `defaultEdit` boolean/function normalization helpers.
- `onlyOne` normalization for initial edit keys.
- `getVirtualSliceLimit` remains default 2000 for virtual tables.
- Non-virtual slice is not capped by `virtualMaxCount`.
- `withFullWidthStyle` remains covered.
- Existing editable and cloneDeep tests remain green.

Static checks:

- `pnpm typecheck`
- `pnpm lint`
- docs `vue-tsc --noEmit`
- `pnpm docs:build`

Browser checks:

- Row demo shows validation failure and blocks save.
- Row demo blocks starting or adding another row while one row is active, shows the prompt, and leaves the active row unchanged.
- Partial `defaultEdit` renders only cells from matching rows as editors.
- Select status column without explicit `options` still shows options from `valueEnum`.
- Cell edits scrolled out of the virtual viewport are still validated and saved.
- Non-virtual large table renders beyond 2000 rows.

## Success Criteria

- No Vue warnings introduced by the demos.
- Validation failures visibly block saving.
- Partial default editing works per row data and per cell.
- Row mode can be limited to one active editing row without cancelling it.
- Manual row insertion via `addEditRow()` enters edit mode only when no row is active, and is otherwise blocked with feedback.
- `valueEnum` fallback is documented and demonstrated.
- Virtual scrolling no longer loses edit validation/save context.
- Non-editable and non-virtual table behavior is restored.
- All automated checks pass.
