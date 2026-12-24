---
'@pro-design-vue/components': major
---

BREAKING CHANGE(table): unify sorting API. Table props `sortOrder` / `defaultSortOrder` are renamed to `sorters` / `defaultSorters` (`Sorters = Record<string, SortOrder>`), with `v-model:sorters` / `update:sorters` replacing `v-model:sortOrder` / `update:sortOrder`. `onSorterChange` is renamed to `onSortersChange` with signature `(sorters, sortStates, changed)` where `sorters` is the full column-key map and `changed` is the column just operated. The 3rd arg of `onChange` and the 2nd arg of `request` are now `Sorters` maps instead of `SorterResult[]`.

Column-level `sortDirections` / `showSorterTooltip` are removed; use `sorter.directions` / `sorter.showTooltip` inside the object form of `sorter` (`{ compare?, multiple?, directions?, showTooltip? }`). Table-level `showSorterTooltip` remains as the fallback.

Multi-column sorting now requires `sorter.multiple` on the columns; when absent, only the first sorted column takes effect even if multiple keys are set in the controlled `sorters`. This applies to both controlled and default values, and to user clicks and external updates.

The `Sorters` type is exported as `ProTableSorters`. The `sorters` map emits keys in descending `sorter.multiple` priority order, matching the effective sort priority. A dedicated sorting guide and examples are available at `docs/component/table-sort.md`.

BREAKING CHANGE(table): unify filter API with sorting. `onFiltersChange` now receives `(filters, filterStates, changed)` where `changed` is the column just operated. `TableFilters` is exported as `ProTableFilters`; the 3rd argument of `request` is renamed to `filters`. Date filter values exposed through `v-model:filters` / `onFiltersChange` / `onChange` / `request` are now formatted to strings (default) or numbers (`dateFormatter='number'`) instead of dayjs objects; pass `dateFormatter: false` to keep raw values. Internal filtering still uses the original dayjs values.

FEATURE(table): column-level `filter` now accepts a function `(value, record) => boolean` as shorthand for `{ onFilter: fn }`, with all other options at their defaults (`fieldType` derived from `valueType`, default `text`). A dedicated filtering guide and examples are available at `docs/component/table-filter.md`.

FEATURE(table): initial filter/sort state (controlled `filters` / `sorters` or non-controlled `defaultFilters` / `defaultSorters` / `filter.defaultValue`) now emits an initial `onChange` with `extra.action === 'init'`. In backend mode (`remoteFilterSort: true` or a response containing `total`), the first `request` carries the normalized filters/sorters; in frontend paging mode (response without `total`) it does not. `onFiltersChange` / `onSortersChange` still do not fire on initialization. When controlled values are present, defaults are ignored, but the controlled initial values still emit the initial `onChange`.

BREAKING CHANGE(table): remove the legacy flat filter APIs. Column-level `filters` (`ColumnFilterItem[]`), `filterMultiple`, `onFilter`, and `filterDropdown` are removed; use `column.filter` (`true`, `(value, record) => boolean`, or `FilterConfig`) for all header filtering, `filterIcon` for custom icons, and `customFilterDropdown` with the `#customFilterDropdown` slot for custom dropdowns. The deprecated aliases `filterDropdownVisible` / `onFilterDropdownVisibleChange` (use `filterDropdownOpen` / `onFilterDropdownOpenChange`) and `column.slots.filterIcon` / `column.slots.filterDropdown` are removed as well. `ColumnFilterValue` is now always the control's raw value (`string | number | boolean | object | null`), never a legacy key array.
