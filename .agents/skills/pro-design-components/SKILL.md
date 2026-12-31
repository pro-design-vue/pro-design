---
name: pro-design-components
description: Use when selecting or using Pro Design Vue components in a Vue 3 project, or when looking up Pro component props, events, slots, expose methods, form field types, or table APIs.
---

# Pro Design Vue Components

## When to Use

Use this skill when the user asks to:

- Select a component for a Vue 3 desktop application.
- Look up a Pro component's props, events, slots, or instance methods.
- Configure `ProForm` field types or `ProTable` request/columns/toolbar behavior.
- Decide whether to use a Pro component, `ant-design-vue`, or another library.

## Selection Priority

1. Use a `pro-design-vue` Pro component when one exists.
2. If no Pro component fits, use `ant-design-vue`.
3. If neither fits, look for another third-party solution.

## Component Reference

The following files contain the API reference for each component:

| Component         | Import name                | Reference                      |
| ----------------- | -------------------------- | ------------------------------ |
| Button            | ProButton                  | `docs/button.md`               |
| Clipboard         | ProClipboard               | `docs/clipboard.md`            |
| ConfigProvider    | ProConfigProvider          | `docs/config-provider.md`      |
| Counter           | ProCounter                 | `docs/counter.md`              |
| Cropper           | ProCropper                 | `docs/cropper.md`              |
| Drawer            | ProDrawer                  | `docs/drawer.md`               |
| Form              | ProForm                    | `docs/form.md`                 |
| DrawerForm        | ProDrawerForm              | `docs/modal-form.md`           |
| ModalForm         | ProModalForm               | `docs/modal-form.md`           |
| QueryFilter       | ProQueryFilter             | `docs/query-filter.md`         |
| StepsForm         | ProStepsForm               | `docs/steps-form.md`           |
| Icon              | ProIcon                    | `docs/icon.md`                 |
| Layout            | ProLayout                  | `docs/layout.md`               |
| Loading           | ProLoading                 | `docs/loading.md`              |
| Modal             | ProModal                   | `docs/modal.md`                |
| Page              | ProPage                    | `docs/page.md`                 |
| Slot              | ProSlot                    | `docs/slot.md`                 |
| Spinner           | ProSpinner                 | `docs/spinner.md`              |
| Table             | ProTable                   | `docs/table.md`                |
| Table sort        | ProTable sorting           | `docs/table-sort.md`           |
| Table filter      | ProTable filtering         | `docs/table-filter.md`         |
| Table editable    | ProTable editing           | `docs/table-editable.md`       |
| Table valueType   | ProTable value types       | `docs/table-value-type.md`     |
| Table summary     | ProTable summary row       | `docs/table-summary.md`        |
| Table selection   | ProTable selection         | `docs/table-selection.md`      |
| Table expand      | ProTable expand/tree       | `docs/table-expand.md`         |
| Table scroll      | ProTable scroll/virtual    | `docs/table-scroll-virtual.md` |
| Table request     | ProTable remote data       | `docs/table-request.md`        |
| Table toolbar     | ProTable search/toolbar    | `docs/table-toolbar-search.md` |
| Table column drag | ProTable column width/drag | `docs/table-column-drag.md`    |
| TableColumn       | ProTableColumn             | `docs/table.md`                |
| TableColumnGroup  | ProTableColumnGroup        | `docs/table.md`                |
| TableSummaryRow   | ProTableSummaryRow         | `docs/table.md`                |
| TableSummaryCell  | ProTableSummaryCell        | `docs/table.md`                |

The authoritative website docs live in `docs/component/` at the workspace root. The `docs/` directory in this skill is a condensed API copy; update both when an API changes.

## Usage

```vue
<script setup lang="ts">
import {
  ProTable,
  ProForm,
  ProButton,
  ProDrawer,
  ProModal,
  ProQueryFilter,
  ProStepsForm,
  ProDrawerForm,
  ProModalForm,
  ProLayout,
  ProPage,
  ProConfigProvider,
  type ProTableColumnType,
  type ProFormItemType,
} from 'pro-design-vue'
</script>
```

All Pro components use the `Pro*` prefix.

## Component Characteristics

- Most Pro components extend `ant-design-vue` 4.x and accept its props.
- Pro components add business features such as Button `tooltip`/`mode="confirm"` + `confirmProps`/`dropdown`/`accessCode`, Form JSON-schema fields and linkage, and Table `request`/query form/toolbar/virtual scroll.
- For `ProForm` `formList`, add/remove/copy options belong to that item's `fieldProps`; row children belong to `children`. Check `docs/form.md` for the full option table.
- Some components filter or override `ant-design-vue` props (`ProButton`, `ProTable`, `ProConfigProvider`). Do not assume every `ant-design-vue` prop passes through unchanged; check the corresponding reference file.

## Common Exports

```ts
import {
  ProTable,
  ProForm,
  ProButton,
  ProModal,
  ProDrawer,
  type ProTableColumnType,
  type ProTableExposeType,
  type ProTableValueEnumType,
  type ProFormActionType,
  type ProFormItemType,
  type ProTableRowSelection,
  type ProTableSorters,
  type ProTableFilters,
  type ProTableDateFormatter,
  type ProTableProps,
  type ProTableInstance,
  type CellRenderArgs,
  ProTableSummaryRow,
  ProTableSummaryCell,
  ProTableColumn,
  ProTableColumnGroup,
  createProTableValidator,
  type ProStepsFormInstance,
  ProFieldType,
  dayjs,
  registerField,
  unregisterField,
  createFieldRegistry,
  type FieldRegistry,
  SELECTION_ALL,
  SELECTION_INVERT,
  SELECTION_NONE,
} from 'pro-design-vue'
```

| Export                                          | Kind      | Description                                             |
| ----------------------------------------------- | --------- | ------------------------------------------------------- |
| `ProFieldType`                                  | enum      | Form field type enum                                    |
| `ProFormActionType`                             | type      | Form ref action methods                                 |
| `ProTableExposeType`                            | type      | Table ref action methods                                |
| `ProStepsFormInstance`                          | type      | StepsForm ref instance                                  |
| `ProTableColumnType`                            | type      | Table column config                                     |
| `ProTableValueEnumType`                         | type      | Table value enum config                                 |
| `ProTableRowSelection`                          | type      | Row selection config                                    |
| `dayjs`                                         | utility   | Re-exported date library                                |
| `registerField`                                 | utility   | Register a custom form field (returns a dispose handle) |
| `unregisterField`                               | utility   | Unregister a custom form field                          |
| `createFieldRegistry`                           | utility   | Create an isolated field registry                       |
| `FieldRegistry`                                 | type      | Isolated field registry contract                        |
| `SELECTION_ALL/SELECTION_INVERT/SELECTION_NONE` | constant  | Table selection action constants                        |
| `ProTableSummaryRow` / `ProTableSummaryCell`    | component | Custom summary row/cell                                 |
| `ProTableColumn` / `ProTableColumnGroup`        | component | Declarative column definition                           |
| `createProTableValidator`                       | utility   | Create table validator                                  |
| `resize` / `cellResize`                         | directive | Auto-registered by `app.use(ProDesign)`                 |
| `makeInstaller` / `ProDesignVueResolver`        | utility   | Installer factory and resolver                          |

## Demos

| File                      | Covered scenarios                                                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `demo/form.md`            | Basic form / grid / linkage / linkage.request / FormList / remote data / custom render                                                                             |
| `demo/table.md`           | Basic table / remote data / query form / toolbar / virtual scroll / tree / expand row / custom expand icon / selection config / alert slots / large-data selection |
| `demo/config-provider.md` | Theme switch performance / View Transition toggle for large tables                                                                                                 |

## Notes

- Use `ref` to access `ProForm`/`ProTable` action methods, e.g. `formRef.submit()` or `tableRef.reload()`.
- `ProTable.request` manages loading and pagination automatically.
- `ProForm.items` is the JSON-schema array; `fieldType` selects the field component.
- `setFieldsValue(values, isMerge = true)` merges by default, unlike `ant-design-vue` Form's overwrite behavior.
- `ProForm` / `ProTable` use Vue 3 Composition API and `<script setup lang="ts">`.
