# 1.x API 扫描规则与改造顺序

在项目根目录运行（将 `src` 替换为实际源码目录）：

```sh
rg -n "sortOrder|defaultSortOrder|v-model:sortOrder|onSorterChange|sortDirections|showSorterTooltip" src
rg -n "remote-filter-sort|topSummary|bottomSummary|paginationSticky|horizontalScrollSticky|summaryFixed|offsetHeader|offsetSummary|offsetScroll|HeaderSticky|BottomSticky|SummaryFixed|ProTableSummary\b" src
rg -n "onSelectAll|onSelectInvert|setSelected\(|select-row-by-click|rowKey\s*=" src
rg -n "filterMultiple|filterDropdownVisible|onFilterDropdownVisibleChange|onFiltersChange|:filters\s*=|sortColumn|ColumnType\.slots|inlineError|ascend|descend" src
rg -n "after-remvoe|FieldType\.EDITOR|usePerf|license|watermark" src
```

改造顺序（先机械替换，再语义核对）：

1. 依赖与模板编译错误：`sorters`、`summaryPosition`、`column.summary`、`remote-query`、`setSelectedRowKeys`。
2. 列配置：`column.filter`、`filter` 函数简写、`sorter.directions` / `sorter.multiple`、`v-slot:bodyCell` / `v-slot:headerCell`。
3. 回调签名：`onSortersChange`、`onFiltersChange`、`onChange` / `request` 参数、`extra.action === 'init'` 的首次请求行为。
4. 全局配置与事件：`ConfigProvider` 的 `sticky` / `pagination` 默认值、`@close` / `@full-screen`、`<ProIcon>`、`v-resize` / `v-cellResize`。
5. 重跑上述全部 `rg` 命令，确认零命中（保留业务自定义同名标识符的需人工确认）。
