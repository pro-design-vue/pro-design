## ProTable - 选择与提示栏

表格「选择与提示栏」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-selection.md`。

在表单选择或批量操作场景中，可在数据行前直接单选或多选操作对象。选择相关配置集中在 `rowSelection`，受控状态、提示栏和实例方法统一对齐。

## 单选与多选

第一列是联动的选择框，通过 `rowSelection.type` 指定选择类型，默认 `checkbox`。

根据 HTML 标准规范，Radio 选择后不可置空；如需允许取消选择，配置 `rowSelection.allowCancelRadio`。

在 `rowSelection` 中配置 `selectRowByClick: true` 后，点击整行即可切换选中状态（默认不开启；也可由 `ProConfigProvider.table.selectRowByClick` 提供全局默认，实例显式值优先）；选择框、展开图标、编辑输入框和拖拽手柄的点击不会触发。

多选模式下，选中行时默认显示提示栏 `alert`，通过 `alertInfo` 和 `alertActions` 插槽自定义；设置 `always-show-alert="false"` 可关闭提示栏。设置 `highlight-select-row` 启用高亮选中行。

## rowSelection 配置项

- 选择类型与联动：`type` / `allowCancelRadio` / `selectRowByClick` / `checkStrictly`（默认 `true`，树形父子独立；`false` 时联动，且 `onSelectMultiple` 仅在 `true` 时生效）/ `preserveSelectedRowKeys`（内部强制 `true`）。
- 选择列外观：`columnWidth`（默认 `48`）/ `columnTitle`（设置后表头不再渲染全选 Checkbox 与选择项下拉）/ `fixed` / `renderCell`。
- 禁用与选择项：`getCheckboxProps` / `hideSelectAll` / `selections`（默认 `true`；可用 `SELECTION_ALL` / `SELECTION_INVERT` / `SELECTION_NONE` 及自定义 `SelectionItem`，自定义项的 `onSelect` 需自行调用 `setSelectedRowKeys`）。
- 选中值与回调：`defaultSelectedRowKeys` / `selectedRowKeys` / `onChange` / `onSelect` / `onSelectMultiple` / `onSelectNone`。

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
      onSelect: (keys) =>
        tableRef.value?.setSelectedRowKeys(keys.filter((k) => Number(k) % 2 === 0)),
    },
  ],
}
```

## 受控选中与提示栏

选中项支持 `v-model:selected-row-keys`（优先级高于 `rowSelection.selectedRowKeys`），提示栏显隐支持 `v-model:show-alert`。

实例方法 `setSelectedRowKeys(keys, rows?)` 以**覆盖**方式设置选中项（与 `v-model:selectedRowKeys` 语义一致），传入 `rows` 可用于跨分页回显；需要追加时应由调用方自行合并 keys，例如 `setSelectedRowKeys([...selectedRowKeys, ...extraKeys])`。`cleanSelected(keys?)` 清空全部或移除指定 key。两者都会触发 `update:selectedRowKeys` 与 `rowSelection.onChange`，因此受控用法同样生效。

选中项由空变为非空时，内部会自动把 `showAlert` 置为 `true`；清空选中时置为 `false`。也可手动关闭提示栏，此时保留选中项但不展示提示栏。

提示栏显示条件：存在 `rowSelection` 且 `type !== 'radio'`、`always-show-alert !== false`（启用开关，默认 `true`）、`showAlert` 为 `true`。`highlight-select-row` 高亮选中行（单选、多选均适用）。

## 提示栏插槽

| 插槽           | 说明                                                               |
| -------------- | ------------------------------------------------------------------ |
| `alertInfo`    | 自定义提示信息区（左侧）；自定义后不再自动显示「取消选择」         |
| `alertActions` | 自定义操作区（右侧）                                               |
| `alert`        | 完全自定义整个提示栏；提供后 `alertInfo` / `alertActions` 不再渲染 |

插槽参数均为 `AlertArg`：`{ actionsRef, selectedRowKeys, selectedRows, onCleanSelected }`。

```vue
<ProTable :columns="columns" :data-source="dataSource" :row-selection="{}">
  <template #alertInfo="{ selectedRowKeys, selectedRows }">
    已选 {{ selectedRowKeys.length }} 项：{{ selectedRows.map((r) => r.name).join('、') }}
  </template>
  <template #alertActions="{ selectedRowKeys, onCleanSelected }">
    <a @click="onCleanSelected">取消选择</a>
    <ProButton @click="batchDelete(selectedRowKeys)">批量删除</ProButton>
  </template>
</ProTable>
```

## 相关 API

### 表格属性

| 名称                 | 说明                                                                                         | 类型                   | 默认值  |
| -------------------- | -------------------------------------------------------------------------------------------- | ---------------------- | ------- |
| row-selection        | 列表项是否可选择，[配置项](#rowselection)                                                    | `ProTableRowSelection` | -       |
| selected-row-keys    | 选中项的 key 数组，支持 `v-model:selectedRowKeys`，优先级高于 `rowSelection.selectedRowKeys` | `Key[]`                | -       |
| show-alert           | 是否显示选择提示栏，支持 `v-model:showAlert`                                                 | `boolean`              | -       |
| always-show-alert    | 是否启用选中提示栏，设为 `false` 时始终不展示                                                | `boolean`              | `true`  |
| highlight-select-row | 单选或多选时是否高亮选中行                                                                   | `boolean`              | `false` |

> `rowSelection` 存在时内部强制开启 `preserveSelectedRowKeys`；`type='radio'` 时不渲染选择提示栏。

### rowSelection {#rowselection}

| 名称                    | 说明                                                                   | 类型                                                                                | 默认值     |
| ----------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------- |
| type                    | 多选/单选                                                              | `'checkbox' \| 'radio'`                                                             | `checkbox` |
| allowCancelRadio        | 是否允许取消单选                                                       | `boolean`                                                                           | `false`    |
| selectRowByClick        | 点击整行切换选中，实例显式值优先于全局 `table.selectRowByClick`        | `boolean`                                                                           | `false`    |
| checkStrictly           | 树形数据父子选择完全受控；`true` 时支持 Shift 连选                     | `boolean`                                                                           | `true`     |
| preserveSelectedRowKeys | 数据被删除时仍保留选项 key（内部强制开启）                             | `boolean`                                                                           | `true`     |
| columnWidth             | 自定义选择列宽度                                                       | `string \| number`                                                                  | `48`       |
| columnTitle             | 自定义选择列表头，设置后不再渲染全选 Checkbox 与选择项下拉             | `string \| VNode \| (() => VNode)`                                                  | -          |
| fixed                   | 把选择框列固定在左边                                                   | `boolean`                                                                           | -          |
| renderCell              | 自定义选择框单元格                                                     | `(checked: boolean, record, index, originNode) => any`                              | -          |
| getCheckboxProps        | 选择框的默认属性配置                                                   | `(record) => Partial<CheckboxProps>`                                                | -          |
| hideSelectAll           | 隐藏全选勾选框与自定义选择项                                           | `boolean`                                                                           | `false`    |
| selections              | 自定义选择项，`true` 默认选择项，`false` 关闭                          | `SelectionItem[] \| boolean`                                                        | `true`     |
| defaultSelectedRowKeys  | 默认选中项的 key 数组                                                  | `Key[]`                                                                             | `[]`       |
| selectedRowKeys         | 指定选中项 key，需配合 `onChange`；组件 `v-model:selectedRowKeys` 优先 | `Key[]`                                                                             | -          |
| onChange                | 选中项变化回调                                                         | `(selectedRowKeys: Key[], selectedRows: RecordType[]) => void`                      | -          |
| onSelect                | 用户手动选择/取消选择某行回调                                          | `(record, selected, selectedRows, nativeEvent) => void`                             | -          |
| onSelectMultiple        | 用户 Shift 连选回调（`checkStrictly: true` 时生效）                    | `(selected: boolean, selectedRows: RecordType[], changeRows: RecordType[]) => void` | -          |
| onSelectNone            | 用户清空选择回调                                                       | `() => void`                                                                        | -          |

### 事件

| 名称                   | 说明                                               | 类型                                                           |
| ---------------------- | -------------------------------------------------- | -------------------------------------------------------------- |
| update:selectedRowKeys | 选中项变化时触发，支持 `v-model:selectedRowKeys`   | `(selectedRowKeys: Key[], selectedRows: RecordType[]) => void` |
| update:showAlert       | 选择提示栏显隐变化时触发，支持 `v-model:showAlert` | `(show: boolean) => void`                                      |

### 实例方法

| 名称               | 说明                                             | 参数                                         |
| ------------------ | ------------------------------------------------ | -------------------------------------------- |
| setSelectedRowKeys | 覆盖式设置选中项，可一并传入行数据用于跨分页回显 | `(keys: Key[], rows?: RecordType[]) => void` |
| cleanSelected      | 清空选中项（可传 keys 移除指定项）               | `(keys?: Key[]) => void`                     |

### 插槽

| 名称         | 说明                 | 参数                  |
| ------------ | -------------------- | --------------------- |
| alertInfo    | 选择提示信息         | [AlertArg](#alertarg) |
| alertActions | 选择提示操作区       | [AlertArg](#alertarg) |
| alert        | 完全自定义选择提示栏 | [AlertArg](#alertarg) |

### AlertArg {#alertarg}

```ts
interface AlertArg {
  actionsRef: UseFetchDataAction<any> // 数据操作对象（reload / reset 等）
  selectedRowKeys: Key[] // 当前选中的 key
  selectedRows: RecordType[] // 当前选中的行数据
  onCleanSelected: (keys?: Key[]) => void // 清空选中，或传入 keys 移除指定项
}
```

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

| 示例文件                                           | 覆盖场景                                                                                                  |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `docs/examples/table/selection.vue`                | 基础多选、`getCheckboxProps`、`highlight-select-row`、`alertInfo` / `alertActions`                        |
| `docs/examples/table/selection-type.vue`           | `type`、`allowCancelRadio`、`selectRowByClick`                                                            |
| `docs/examples/table/selection-column.vue`         | `columnWidth`、`columnTitle`、`fixed`、`renderCell`                                                       |
| `docs/examples/table/selection-checkbox-props.vue` | `getCheckboxProps`、`hideSelectAll`、`selections` 常量与自定义项、`onSelectNone`                          |
| `docs/examples/table/selection-events.vue`         | `checkStrictly`、`preserveSelectedRowKeys`、`onChange` / `onSelect` / `onSelectMultiple` / `onSelectNone` |
| `docs/examples/table/controlled-selection.vue`     | `v-model:selectedRowKeys`、`v-model:show-alert`、`setSelectedRowKeys`、`cleanSelected`                    |
| `docs/examples/table/selection-alert-display.vue`  | `show-alert`、`always-show-alert`、`highlight-select-row`                                                 |
| `docs/examples/table/selection-instance-api.vue`   | `setSelectedRowKeys(keys, rows?)` 跨分页回显、`cleanSelected(keys?)`                                      |
| `docs/examples/table/selection-alert-info.vue`     | `alertInfo` 插槽                                                                                          |
| `docs/examples/table/selection-alert-actions.vue`  | `alertActions` 插槽                                                                                       |
| `docs/examples/table/selection-alert.vue`          | `alert` 插槽、`AlertArg`                                                                                  |
| `docs/examples/table/selection-large-data.vue`     | 50,000 行前端分页（100/500/1000 行每页）、虚拟滚动、全选与性能观测                                        |

## 大数据量前端分页与全选

50,000 行数据示例可切换前端分页（100 / 500 / 1000 行每页）与虚拟滚动（`virtual` + `scroll.y`），并实时显示全选 / 清空耗时。前端分页下表头全选仅选当前页，下拉「全选所有」会选中全部 50,000 行；虚拟滚动只渲染可视窗口行，适合大数据量全量选择。选择记录缓存按数据源索引 O(1) 查找，选中变化不随总行数线性遍历；剩余开销主要取决于每页 DOM 行数，建议每页 100–200 行或开启虚拟滚动。

受控状态口径详见 [受控状态矩阵](table-controlled-state.md)。
