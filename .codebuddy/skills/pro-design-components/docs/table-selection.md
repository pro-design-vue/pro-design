## ProTable - 选择与提示栏

表格「选择与提示栏」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-selection.md`。

在表单选择或批量操作场景中，可在数据行前直接单选或多选操作对象。选择相关配置集中在 `rowSelection`，受控状态、提示栏和实例方法统一对齐。

## 单选与多选

第一列是联动的选择框，通过 `rowSelection.type` 指定选择类型，默认 `checkbox`。

根据 HTML 标准规范，Radio 选择后不可置空；如需允许取消选择，配置 `rowSelection.allowCancelRadio`。

在 `rowSelection` 中配置 `selectRowByClick: true` 后，点击整行即可切换选中状态（默认不开启；也可由 `ProConfigProvider.table.selectRowByClick` 提供全局默认，实例显式值优先）；选择框、展开图标、编辑输入框和拖拽手柄的点击不会触发。

多选模式下，选中行时默认显示提示栏 `alert`，通过 `alertInfo` 和 `alertActions` 插槽自定义；设置 `always-show-alert="false"` 可关闭提示栏。设置 `highlight-select-row` 启用高亮选中行。

## 受控选中与提示栏

选中项支持 `v-model:selected-row-keys`（优先级高于 `rowSelection.selectedRowKeys`），提示栏显隐支持 `v-model:show-alert`。

实例方法 `setSelectedRowKeys(keys, rows?)` 以**覆盖**方式设置选中项（与 `v-model:selectedRowKeys` 语义一致），传入 `rows` 可用于跨分页回显；需要追加时应由调用方自行合并 keys，例如 `setSelectedRowKeys([...selectedRowKeys, ...extraKeys])`。`cleanSelected(keys?)` 清空全部或移除指定 key。两者都会触发 `update:selectedRowKeys` 与 `rowSelection.onChange`，因此受控用法同样生效。

选中项由空变为非空时，内部会自动把 `showAlert` 置为 `true`；清空选中时置为 `false`。也可手动关闭提示栏，此时保留选中项但不展示提示栏。

## 相关 API

### 表格属性

| 名称                 | 说明                                                                                         | 类型      | 默认值  |
| -------------------- | -------------------------------------------------------------------------------------------- | --------- | ------- |
| row-selection        | 列表项是否可选择，[配置项](table.md#rowselection)                                            | `object`  | `null`  |
| selected-row-keys    | 选中项的 key 数组，支持 `v-model:selectedRowKeys`，优先级高于 `rowSelection.selectedRowKeys` | `Key[]`   | -       |
| show-alert           | 是否显示选择提示栏，支持 `v-model:showAlert`                                                 | `boolean` | -       |
| always-show-alert    | 是否启用选中提示栏，设为 `false` 时始终不展示                                                | `boolean` | `true`  |
| highlight-select-row | 单选或多选时是否高亮选中行                                                                   | `boolean` | `false` |

> `rowSelection` 存在时内部强制开启 `preserveSelectedRowKeys`；`type='radio'` 时不渲染选择提示栏。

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

| 名称         | 说明                 | 参数                          |
| ------------ | -------------------- | ----------------------------- |
| alertInfo    | 选择提示信息         | [AlertArg](table.md#alertarg) |
| alertActions | 选择提示操作区       | [AlertArg](table.md#alertarg) |
| alert        | 完全自定义选择提示栏 | [AlertArg](table.md#alertarg) |

受控状态口径详见 [受控状态矩阵(table-controlled-state.md)。
