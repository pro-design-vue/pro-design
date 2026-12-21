# 2026-12-21 表格排序 API 统一重构计划

## 目标

统一排序相关 API，消除 `sortOrder` 多义混淆，规则一致：

1. 列级 sorter 配置聚合到 `sorter` 对象：删 `column.sortDirections` / `column.showSorterTooltip`，改为 `sorter.directions` / `sorter.showTooltip`。
2. 表格级 prop 改名：`sortOrder` → `sorters`，`defaultSortOrder` → `defaultSorters`，`onUpdate:sortOrder` / `update:sortOrder` → `onUpdate:sorters` / `update:sorters`。
3. `onSorterChange` → `onSortersChange`，签名 `(sorters, sortStates, changed)`：
   - `sorters: Sorters`（`Record<string, SortOrder>`，全部列）
   - `sortStates: SortState[]`
   - `changed: { columnKey: string; sortOrder: SortOrder }`（本次操作的列）
4. `onChange` 第 3 参、`request` 第 2 参统一为 `Sorters`（`Record<string, SortOrder>`）。
5. 多列排序方案 2：没配 `sorter.multiple` 时只认第一个有排序的列；受控/非受控统一；修 `changeSorter` 的 `sorterStates[0]` 启发式。
6. 删除 `update:sorter` 死代码。

## 新增/变更类型（interface.ts）

- 新增 `Sorters = Record<string, SortOrder>`（表格级排序状态 map）。
- `ColumnType.sorter` 对象扩展 `{ compare?, multiple?, directions?: SortOrder[], showTooltip?: boolean | TooltipProps }`；删除列级 `sortDirections`、`showSorterTooltip` 字段。
- 表格级 `showSorterTooltip` prop 保留（作为列未设置时的回退）。
- `ChangeEvent` 第 3 参、`Request` 第 2 参改为 `Sorters`。
- `SorterResult` 保留为内部类型（供 `SortState` / 内部比较），不再作为对外 API 参数。

## 实施阶段（TDD：先红后绿）

### 阶段 1：类型定义（interface.ts）
- 定义 `Sorters`；改 prop；改 `ChangeEvent` / `Request`；改列级 sorter 类型；删列级两字段。

### 阶段 2：核心逻辑（useSorter.ts）
- `props.sortOrder` → `props.sorters`；`props.defaultSortOrder` → `props.defaultSorters`。
- 回调传 `(sorters, sortStates, changed)`；`sorters` 由 sortStates 归约。
- 方案 2 统一 multipleMode 校验；`changeSorter` 按被点击列 `multiplePriority` 判断。
- `sortDirections` 从 `column.sorter.directions` 读取（HeaderCell.vue 同步）。

### 阶段 3：接线层
- `InteralTable.vue`：emits 删 `update:sorter`、`update:sortOrder` → `update:sorters`；回调改签名；`triggerOnChange` 传 sorters map。
- `useFetchData.ts`：`formatSorters` 从 map 过滤空值、按 multiple 排序；`onTableChange` 第 3 参改为 map；`sorters` ref 类型改 `Sorters`；`Request` 第 2 参映射。
- `Table.tsx`：`fetchData` 签名 `sorters?: Sorters`。
- `HeaderCell.vue`：`column.sorter.directions` / `column.sorter.showTooltip`。

### 阶段 4：测试
- `sorter.test.ts`、`filter-sort-controlled.test.ts`：表格级 `sortOrder`/`defaultSortOrder` 改 `sorters`/`defaultSorters`；内部 `state.sortOrder` 断言不变。
- 新增：方案 2 规则、`onSortersChange` 三参、列级 `sorter.directions`/`showTooltip`、`v-model:sorters`。
- 运行 `npx tsx --test packages/components/table/__tests__/*.test.ts`。

### 阶段 5：文档与示例
- `docs/component/table.md`：props 表、列属性表、事件表、受控章节、类型说明、示例。明确说明：
  - 多列排序必须给列配 `sorter.multiple`，未配时受控填多列也只生效第一个。
  - `sorter.directions` / `sorter.showTooltip` 需写在 `sorter` 对象内（`sorter: true` / 函数写法不支持）。
  - `sorters` 状态 map 与 request 第 2 参同为 `Sorters`，与内部 `SortState.sortOrder` 区分。
- 示例：`docs/examples/table/table-level-state.vue`、`play/src/views/TableLevelState.vue`、`play/src/views/TableDefaultState.vue`。
- 同步两处 skill：`docs/table.md`（`.agents` 与 `.codebuddy`）；`demo/table.md` 无命中不改。

### 阶段 6：收尾
- 加 changeset 说明破坏性迁移映射。
- `npx vue-tsc -p tsconfig.web.json --noEmit` 类型检查。
- 全量单测。

## 关键决策记录

- 表格级 `showSorterTooltip` 保留，列级改为 `sorter.showTooltip`，回退链：列级 → 表格级。
- `onSorterChange` 直接改名 `onSortersChange`（不做过渡别名），因其传全部状态。
- `onSortersChange` 第 1 参传全部列 `sorters`（非当前列），当前列放第 3 参 `changed`。
- `onChange` 第 3 参、`request` 第 2 参一起改为 `Sorters`。

## 追加：过滤统一改造（2026-12-21 续）

### 目标
1. `onFiltersChange` 加第 3 参 `changed: { columnKey: string; value: ColumnFilterValue }`，与 `onSortersChange` 对齐（第 1 参全部列 `filters` map、第 2 参 `filterStates`）。
2. 导出 `ProTableFilters` 类型（与 `ProTableSorters` 对称）。
3. `onChange` 第 2 参、`request` 第 3 参命名统一为 `filters`（当前 `onChange` 已是 `filters`，`Request` 第 3 参名为 `filter`）。
4. 所有日期过滤值对外（onFiltersChange / onChange / request / v-model）统一转为字符串或数字，不再出现 dayjs：默认 `'string'`、`dateFormatter='number'` 转时间戳。`dateFormatter=false` 保持原值（用户确认为"所有日期过滤值对外都转字符串/数字"，默认 string；false 语义保留为不格式化）。

### 实施
- `interface.ts`：`onFiltersChange` 签名加第 3 参；`Request` 第 3 参改名 `filters`；导出 `TableFilters as ProTableFilters`。
- `useFilter.ts`：`generateFilterInfo(filterStates, dateFormatter)` 对日期类字段做 dayjs→字符串/数字转换（复用 `getDefaultDateFormat`）；`changeFilter` 回调传 `changed`；`onFilterChange` 回调签名加第 3 参；`filters` computed 传 `props.dateFormatter`。
- `InteralTable.vue`：useFilter 回调接线传第 3 参。
- `index.ts`：导出 `ProTableFilters`。
- `useFetchData.ts`：`filter` → `filters` 命名统一（含 `searchParams`、`requestKey`）。
- 测试：新增 `filter-api-unify.test.ts`（三参、日期字符串/数字、受控/非受控、区间、旧版 filters 不受影响）；更新既有测试。
- 文档：主文档 + 独立排序文档 + 两处 skill 同步；明确日期过滤值对外格式规则。
