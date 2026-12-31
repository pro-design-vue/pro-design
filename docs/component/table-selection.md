---
title: ProTable - 选择与提示栏
outline: deep
---

# ProTable - 选择与提示栏

在表单选择或批量操作场景中，可在数据行前直接单选或多选操作对象。选择相关配置集中在 `rowSelection`，受控状态、提示栏和实例方法统一对齐。

下文按 API 分组给出完整可运行示例；各 API 的类型与默认值统一见文末 [相关 API](#相关-api)。

## 单选与多选

- `rowSelection.type`：`'checkbox'`（默认多选）或 `'radio'`（单选）。
- `rowSelection.allowCancelRadio`：单选时是否允许再次点击取消选择，默认 `false`（遵循 HTML Radio 规范）。
- `rowSelection.selectRowByClick`：点击整行切换选中状态，默认 `false`；实例显式值优先于 `ProConfigProvider.table.selectRowByClick`。选择框、展开图标、编辑输入框和拖拽手柄的点击不会触发。

基础多选示例（含 `getCheckboxProps` 禁用行、`highlight-select-row` 高亮选中行与提示栏插槽）：

::::demo

table/selection

::::

切换单选/多选、允许取消单选与点击整行选中：

::::demo

table/selection-type

::::

## 选择列外观

- `rowSelection.columnWidth`：选择列宽度，默认 `48`。
- `rowSelection.columnTitle`：自定义选择列表头；设置后表头不再渲染全选 Checkbox 与选择项下拉，因此会覆盖 `selections` / `hideSelectAll` 的表头表现。
- `rowSelection.fixed`：把选择列固定在左侧，设为 `true` 等效于 `'left'`。
- `rowSelection.renderCell`：`(checked, record, index, originNode) => any`，基于 `originNode` 自定义选择框单元格。

::::demo

table/selection-column

::::

## 禁用行与选择项下拉

- `rowSelection.getCheckboxProps`：`(record) => Partial<CheckboxProps>`，按行配置 `disabled` 等属性；禁用的行不可勾选，也不计入全选。
- `rowSelection.hideSelectAll`：隐藏表头全选勾选框与选择项下拉，默认 `false`。
- `rowSelection.selections`：自定义全选下拉项，默认 `true`（「全选所有 / 反选当页 / 清空所有」），设为 `false` 关闭下拉；传数组时使用 `SELECTION_ALL`、`SELECTION_INVERT`、`SELECTION_NONE` 或自定义 `SelectionItem`（`{ key, text, onSelect }`）。自定义项的 `onSelect` 会收到当前页可勾选的 keys，需要自行调用 `setSelectedRowKeys` 更新选中态。

```ts
import { ProTable, SELECTION_ALL, SELECTION_INVERT, SELECTION_NONE } from 'pro-design-vue'

const rowSelection = {
  selections: [
    SELECTION_ALL,
    SELECTION_INVERT,
    SELECTION_NONE,
    {
      key: 'even',
      text: '选中偶数 ID 行',
      onSelect: (keys) => tableRef.value?.setSelectedRowKeys(keys.filter((k) => Number(k) % 2 === 0)),
    },
  ],
}
```

::::demo

table/selection-checkbox-props

::::

## 树形选择与回调

- `rowSelection.checkStrictly`：树形数据下父子节点是否完全独立，默认 `true`；设为 `false` 时勾选父节点会联动勾选子节点，且 Shift 连选（`onSelectMultiple`）仅在 `true` 时生效。
- `rowSelection.preserveSelectedRowKeys`：数据被删除后是否保留选中 key；组件内部强制开启为 `true`。
- `rowSelection.selectedRowKeys` / `defaultSelectedRowKeys`：受控 / 非受控选中项，组件上的 `v-model:selectedRowKeys` 优先级高于 `rowSelection.selectedRowKeys`。
- `onChange(selectedRowKeys, selectedRows)`：选中项变化。
- `onSelect(record, selected, selectedRows, nativeEvent)`：用户手动选择/取消选择某一行。
- `onSelectMultiple(selected, selectedRows, changeRows)`：Shift 连选。
- `onSelectNone()`：通过「清空所有」下拉项清空。

::::demo

table/selection-events

::::

## 受控选中与提示栏显隐

- `v-model:selected-row-keys`：受控选中项，优先级高于 `rowSelection.selectedRowKeys`。
- `v-model:show-alert`：提示栏显隐。选中项由空变为非空时内部自动置 `true`，清空选中时置 `false`；也可手动关闭，此时保留选中项但不展示提示栏。
- `always-show-alert`：**启用开关**（默认 `true`），设为 `false` 时始终不展示提示栏，且不受 `showAlert` 影响。
- `highlight-select-row`：高亮选中行（单选、多选均适用，默认 `false`），也可由 `ProConfigProvider.table.highlightSelectRow` 提供全局默认。

提示栏显示条件：存在 `rowSelection` 且 `type !== 'radio'`、`always-show-alert !== false`、`showAlert` 为 `true`。

受控选中与提示栏联动：

::::demo

table/controlled-selection

::::

提示栏显隐与行高亮开关：

::::demo

table/selection-alert-display

::::

## 实例方法

通过 `ref` 获取 `ProTableInstance` 后调用：

- `setSelectedRowKeys(keys, rows?)`：以**覆盖**方式设置选中项（与 `v-model:selectedRowKeys` 语义一致），会去重 keys；传入 `rows` 可补充行数据缓存，用于跨分页回显。需要追加时由调用方自行合并 keys，例如 `setSelectedRowKeys([...selectedRowKeys, ...extraKeys])`。
- `cleanSelected(keys?)`：不传参数清空全部选中，传入 keys 仅移除指定项。

两者都会触发 `update:selectedRowKeys` 与 `rowSelection.onChange`，因此受控用法同样生效。

::::demo

table/selection-instance-api

::::

## 提示栏插槽

提示栏提供三个插槽，参数均为 [AlertArg](#alertarg)：

- `alertInfo`：自定义提示信息区（左侧）。自定义后不会自动追加「取消选择」，如需保留请在 `alertInfo` / `alertActions` 中自行调用 `onCleanSelected`。
- `alertActions`：自定义操作区（右侧），常用于批量删除、导出等。
- `alert`：完全自定义整个提示栏；提供后 `alertInfo` / `alertActions` 不再渲染。

### alertInfo

::::demo

table/selection-alert-info

::::

### alertActions

::::demo

table/selection-alert-actions

::::

### alert

::::demo

table/selection-alert

::::

### AlertArg {#alertarg}

```ts
interface AlertArg {
  actionsRef: UseFetchDataAction<any> // 数据操作对象（reload / reset 等）
  selectedRowKeys: Key[] // 当前选中的 key
  selectedRows: RecordType[] // 当前选中的行数据
  onCleanSelected: (keys?: Key[]) => void // 清空选中，或传入 keys 移除指定项
}
```

完整类型与工具函数说明见 [类型声明](/component/table#types)。

## 大数据量前端分页与全选

下方示例使用 50,000 行数据，可切换「前端分页（100 / 500 / 1000 行每页）」与「虚拟滚动（50,000 行全量）」，并实时显示全选 / 清空的更新耗时：

- 前端分页模式下，表头全选仅选当前页；下拉「全选所有」会选中全部 50,000 行（含「反选当页」「清空所有」）。
- 虚拟滚动模式（`virtual` + `scroll.y`）只渲染可视窗口内的行，适合大数据量全量选择场景，详见 [虚拟滚动](/component/table-scroll-virtual)。
- 选择记录缓存按数据源索引 O(1) 查找，选中变化不随总行数线性遍历；剩余开销主要取决于每页实际渲染的 DOM 行数，建议每页控制在 100–200 行或开启虚拟滚动。

::::demo

table/selection-large-data

::::

## 相关 API

### 表格属性

| 名称 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| row-selection | 列表项是否可选择，[配置项](#rowselection) | `ProTableRowSelection` | - |
| selected-row-keys | 选中项的 key 数组，支持 `v-model:selectedRowKeys`，优先级高于 `rowSelection.selectedRowKeys` | `Key[]` | - |
| show-alert | 是否显示选择提示栏，支持 `v-model:showAlert` | `boolean` | - |
| always-show-alert | 是否启用选中提示栏，设为 `false` 时始终不展示 | `boolean` | `true` |
| highlight-select-row | 单选或多选时是否高亮选中行 | `boolean` | `false` |

> `rowSelection` 存在时内部强制开启 `preserveSelectedRowKeys`；`type='radio'` 时不渲染选择提示栏。

### rowSelection {#rowselection}

| 名称 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 多选/单选 | `'checkbox' \| 'radio'` | `'checkbox'` |
| allowCancelRadio | 是否允许取消单选 | `boolean` | `false` |
| selectRowByClick | 点击整行切换选中状态，实例显式值优先于全局 `table.selectRowByClick` | `boolean` | `false` |
| checkStrictly | 树形数据下父子节点选择是否完全受控；`true` 时支持 Shift 连选 | `boolean` | `true` |
| preserveSelectedRowKeys | 数据被删除时仍然保留选项的 key（内部强制开启） | `boolean` | `true` |
| columnWidth | 自定义选择列宽度 | `string \| number` | `48` |
| columnTitle | 自定义选择列表头；设置后不再渲染全选 Checkbox 与选择项下拉 | `string \| VNode \| (() => VNode)` | - |
| fixed | 把选择框列固定在左边 | `boolean` | - |
| renderCell | 自定义选择框单元格 | `(checked: boolean, record, index, originNode) => any` | - |
| getCheckboxProps | 选择框的默认属性配置 | `(record) => Partial<CheckboxProps>` | - |
| hideSelectAll | 隐藏全选勾选框与自定义选择项 | `boolean` | `false` |
| selections | 自定义选择项，`true` 使用默认选择项，`false` 关闭 | `SelectionItem[] \| boolean` | `true` |
| defaultSelectedRowKeys | 默认选中项的 key 数组 | `Key[]` | `[]` |
| selectedRowKeys | 指定选中项的 key 数组，需配合 `onChange`；组件 `v-model:selectedRowKeys` 优先 | `Key[]` | - |
| onChange | 选中项发生变化时的回调 | `(selectedRowKeys: Key[], selectedRows: RecordType[]) => void` | - |
| onSelect | 用户手动选择/取消选择某行的回调 | `(record, selected, selectedRows, nativeEvent) => void` | - |
| onSelectMultiple | 用户 Shift 连选的回调（`checkStrictly: true` 时生效） | `(selected: boolean, selectedRows: RecordType[], changeRows: RecordType[]) => void` | - |
| onSelectNone | 用户清空选择的回调 | `() => void` | - |

### 事件

| 名称 | 说明 | 类型 |
| --- | --- | --- |
| update:selectedRowKeys | 选中项变化时触发，支持 `v-model:selectedRowKeys` | `(selectedRowKeys: Key[], selectedRows: RecordType[]) => void` |
| update:showAlert | 选择提示栏显隐变化时触发，支持 `v-model:showAlert` | `(show: boolean) => void` |

### 实例方法

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| setSelectedRowKeys | 覆盖式设置选中项，可一并传入行数据用于跨分页回显 | `(keys: Key[], rows?: RecordType[]) => void` |
| cleanSelected | 清空选中项（可传 keys 移除指定项） | `(keys?: Key[]) => void` |

### 插槽

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| alertInfo | 选择提示信息 | [AlertArg](#alertarg) |
| alertActions | 选择提示操作区 | [AlertArg](#alertarg) |
| alert | 完全自定义选择提示栏 | [AlertArg](#alertarg) |

### 常量与类型

```ts
import type { ProTableRowSelection } from 'pro-design-vue'
import { SELECTION_ALL, SELECTION_INVERT, SELECTION_NONE } from 'pro-design-vue'

interface SelectionItem {
  key: string
  text: any
  onSelect?: (currentRowKeys: Key[]) => void
}
```

## 示例索引

| 示例 | 覆盖的 API / 场景 |
| --- | --- |
| `docs/examples/table/selection.vue` | 基础多选、`getCheckboxProps`、`highlight-select-row`、`alertInfo` / `alertActions` |
| `docs/examples/table/selection-type.vue` | `type`、`allowCancelRadio`、`selectRowByClick` |
| `docs/examples/table/selection-column.vue` | `columnWidth`、`columnTitle`、`fixed`、`renderCell` |
| `docs/examples/table/selection-checkbox-props.vue` | `getCheckboxProps`、`hideSelectAll`、`selections` 常量与自定义项、`onSelectNone` |
| `docs/examples/table/selection-events.vue` | `checkStrictly`、`preserveSelectedRowKeys`、`onChange` / `onSelect` / `onSelectMultiple` / `onSelectNone` |
| `docs/examples/table/controlled-selection.vue` | `v-model:selectedRowKeys`、`v-model:show-alert`、`setSelectedRowKeys`、`cleanSelected` |
| `docs/examples/table/selection-alert-display.vue` | `show-alert`、`always-show-alert`、`highlight-select-row` |
| `docs/examples/table/selection-instance-api.vue` | `setSelectedRowKeys(keys, rows?)` 跨分页回显、`cleanSelected(keys?)` |
| `docs/examples/table/selection-alert-info.vue` | `alertInfo` 插槽 |
| `docs/examples/table/selection-alert-actions.vue` | `alertActions` 插槽 |
| `docs/examples/table/selection-alert.vue` | `alert` 插槽、`AlertArg` |
| `docs/examples/table/selection-large-data.vue` | 50,000 行前端分页（100/500/1000 行每页）、虚拟滚动、全选与性能观测 |

受控状态口径详见 [受控状态矩阵](../guide/advanced/table-controlled-state.md)。
