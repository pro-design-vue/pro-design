---
outline: deep
---

# 从 1.x 迁移到 2.0

2.0 集中清理了 1.x 的废弃 API，统一了排序、吸顶、汇总与全局配置合并语义，并重构了 ProTable 内核架构。公开组件注册与绝大部分 props 保持兼容，以下为需要调整的破坏性变更。

## 排序 API 收敛

| 1.x | 2.0 |
|---|---|
| `sortOrder` / `defaultSortOrder` | `sorters` / `defaultSorters`（`Sorters = Record<string, SortOrder>`） |
| `v-model:sortOrder` / `update:sortOrder` | `v-model:sorters` / `update:sorters` |
| `onSorterChange` | `onSortersChange(sorters, sortStates, changed)` |
| `onChange` / `request` 第 2 参 `SorterResult[]` | `Sorters` 映射 |
| 列级 `sortDirections` / `showSorterTooltip` | `sorter.directions` / `sorter.showTooltip` |

`SortOrder` 统一为 `'desc' | 'asc' | null`。表级 `showSorterTooltip` 保留作为兜底。

```ts
// 1.x
const sortOrder = ref({ key: 'age', order: 'ascend' })

// 2.0
const sorters = ref<Record<string, 'asc' | 'desc' | null>>({ age: 'asc' })
```

## 查询模式收敛

| 旧 | 2.0 |
|---|---|
| `remote-filter-sort`（默认 `false`，仅控制过滤/排序） | `remote-query`（未设置时随 `request` 推导：有 `request` 为 `true`，否则 `false`） |
| 根据响应是否返回 `total` 自动判断前端/后端查询模式 | 由 `remote-query` 显式控制，不依赖 `total`；`total` 仅用于分页器展示 |

- 传 `request` 时默认服务端查询，`current`/`pageSize`、`sorters`、`filters` 全部透传；响应未返回 `total` 时 `total` 为 `0`（开发环境告警），不再退化为本地查询。
- 需要本地分页/过滤/排序时显式设置 `remote-query=false`（`request` 只取全量数据）；使用 `dataSource` + 外部分页 + 服务端过滤排序时设置 `remote-query=true`。
- 详见 [远程数据加载与查询模式](/component/table-request)。

## 吸顶与汇总

- 页面级吸附统一为 `sticky?: boolean | TableStickyConfig`，布尔与对象严格等价：`false` 关闭全部吸附层，`true` / 不设置开启全部。旧 `offsetHeader`、`offsetSummary`、`offsetScroll`、`container`、`paginationSticky`、`horizontalScrollSticky` 及 `summaryFixed` 均已移除。
- 偏移仅保留 `offsetTop` / `offsetBottom` 两个方向基准，表头、总结栏、分页、横向滚动条的偏移由栈自动叠加；`pagination` 不再支持 `{ offset }`。
- 总结栏位置由 `summaryPosition`（`'top'` / `'bottom'`）决定、是否吸附由 `sticky.summary` 决定，二者正交；不再有 `topSummary` / `bottomSummary` 两个开关。
- 汇总行统一使用 `summaryPosition` 与列级声明式 `column.summary`，1.x 的旧汇总兼容 API 已移除。
- `ProTable` 内部不再注册与门面同名的组件；仅对外暴露 `ProTable`、`ProTableColumn`、`ProTableColumnGroup`、`ProTableSummaryRow`、`ProTableSummaryCell`。

## ConfigProvider 全局配置合并

统一为单一规则：**实例显式值 > 全局 `config.table` > 默认值**（`size` 另回落 antd `componentSize`）。

- `sticky` 与 `pagination` 的实例默认值由 `true` / `() => ({})` 改为 `undefined`：现在全局 `sticky: false` 可以生效；分页仍以 `pagination: false` 显式关闭。
- `rowKey` 全局配置支持 `string | (record) => Key`；`columnEmptyText` 全局配置支持 `string | false`。
- `options` 与 `options.search` 均为浅合并。

各受控状态的受控键、默认键、变更回调与 `onChange` 合并行为见 [ProTable 受控状态矩阵](./table-controlled-state.md)。

## 其他清理

- 删除未启用的 license / watermark 授权相关代码与 `usePerf` 调试钩子。
- 删除 `FormList` 拼写错误的 `after-remvoe` 事件（请使用 `after-remove`）与未实现的 `FieldType.EDITOR` 枚举及其 props 映射。
- form 侧不再在运行时导入 table：`ProForm` 的 `editableTable` 字段由引入主包时自动注册；若采用细粒度按需引入，需一并引入 `ProTable`。
- 发布包新增 `files` 清单与修正后的 `sideEffects`；`unpkg` / `jsdelivr` 指向压缩产物 `dist/index.full.min.js`。

## API 契约与一致性修复

2.0 同时将审查报告中「声明了但从未生效」的 API 一次性修齐，不再留待后续小版本：

- **全局注册与指令**：`ProIcon` 补 `defineOptions({ name: 'ProIcon' })`，全局名由 `<Icon>` 修正为 `<ProIcon>`；`app.use(ProDesign)` 自动注册 `v-resize` / `v-cellResize`。
- **事件通道统一为 emit**：
  - `ProButton` 的 `onClick` / `onConfirm` / `onCancel` / `onMenuClick` 改为标准 emit，模板使用 `@click` / `@confirm` / `@cancel` / `@menu-click`；`menu-click` 归一为 `menuClick`。
  - `ProModal`、`ProDrawer` 关闭事件统一为 `@close`（`ProModal` 的 `@cancel` 保留为兼容别名），全屏事件统一为 `@full-screen` / `@fullScreen`，不再出现二次触发；两者新增 `open()` / `close()` / `toggleFullscreen()` 实例方法。
  - `ProTable` 补声明 `@data-change`，`ProTableCore` 移除从未 emit 的空声明（如 `update:filters` / `update:sorters` / `update:pagination` / `update:selectedRowKeys`）。
  - `FormList` / `FormListContainer` 的 `after-add`、`after-remove` 同时支持 prop 回调与 emit；删除 `FormListItem` 的 `remove` / `copy`、`FieldDigitRange` 的 `update:value` / `change`、`FieldCheckbox` 的 `change` 等死声明。
- **删除死 prop 与冗余 prop**：`QueryFilter` 的 `onCollapse` / `onResize`；`ProTable` 的 `dropdownPrefixCls` / `virtualMaxCount` / `customSummaryCellProps` / 表格级 `rowDrag`（真实生效的是列级 `column.rowDrag`）/ `hasContextmenuPopup`（改由 `contextmenuPopup` 插槽自动开启）；同义的 `manualRequest` 合并为 `manual`，`scrollX` 合并为 `scroll.x`；`ProModal` / `ProDrawer` 自定义 props 与 `update:open` 不再泄漏到 antd 组件，`class` / `extra` 等透传与插槽恢复正常。
- **表单字段机制**：`registerField` 改为同类型覆盖注册并新增 `unregisterField` / `getEditableTableComponent`；未知 `fieldType` 在开发态告警并回退 `text`；`ProFieldType.DIVIDER` 现渲染为 `Divider`；`ProStepsForm` 支持 `submitter.render` 与 `#submitter` 插槽；`Form` 默认 `layout` 对齐为 `'vertical'`；`FieldSwitch` 只读态文案修正为未选中「关闭」/ 选中「打开」；`FormItem` 链式调用字段级与表单级 `onPressEnter`。
- **选中 API 明确化**：实例方法 `setSelected(keys, rows?)`（名为设置、实为追加）重命名为 `setSelectedRowKeys(keys, rows?)` 并改为**覆盖式**设置，与 `v-model:selectedRowKeys` 语义一致；需要追加时由调用方自行合并 keys。`select-row-by-click` 从表格顶层 prop 收敛到 `rowSelection.selectRowByClick`（默认不开启），ConfigProvider 的 `table.selectRowByClick` 保留为全局默认兜底，遵循「实例显式值 > 全局 > 默认值」。
- **类型与工具链**：`TableExposeType.scrollTo` 支持 `Position | number` 且对非法入参做保护，`scrollLeft` / `scrollTop` / `bodyRef` / `formAction` 等标注与实现对齐；`filterIcon` 参数与运行时一致、`customRender` 返回 `VNodeChild | RenderedCell`、`ValueStatus` 保留内置字面量提示；补齐 `ProTableChangeEvent` / `ProTableScroll` / `ProTableValueStatus` / `ProColumnsState` / `ProColumnsStateType` 类型导出。
- **全局副作用与默认值**：`ConfigProvider` 修正 `dayjs.locale` 调用；`ProPage` 合并规则统一为 `??` 并显式合并全局 `pageStyle`；`ProLayout` 的 `ThemeModeType.auto` 按系统偏好解析且 JSDoc `@default` 与运行时值对齐；`ProCropper` / `ProLoading` / `ProSpinner` 补齐卸载清理并避免原地修改 props；`BaseForm` 默认 `formKey` 改用 `useId()`，`QueryFilter` 不再在模块求值时读取 DOM。

## 按需引入与组件级样式

2.0 恢复了组件级样式构建，10 个带独立样式的组件（cropper / drawer / form / icon / layout / loading / modal / page / spinner / table）各自输出 `theme-chalk/pro-<name>.css` 与 `es|lib/components/<name>/style` 入口。

配合 `unplugin-vue-components` 可自动按需引入组件与样式：

```ts
// vite.config.ts
import Components from 'unplugin-vue-components/vite'
import { ProDesignVueResolver } from 'pro-design-vue'

export default defineConfig({
  plugins: [Components({ resolvers: [ProDesignVueResolver()] })],
})
```

手动按需引入时，先引入一次全局基础样式，再按需引入组件样式：

```ts
import 'pro-design-vue/theme-chalk/css-var.css'
import 'pro-design-vue/theme-chalk/base.css'
import 'pro-design-vue/es/components/table/style'
```

`ProDesignVueResolver({ importStyle: false })` 可关闭自动样式注入，交由业务自行管理样式顺序。
