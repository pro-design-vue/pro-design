## API

### ProTable

核心表格组件，高性能大数据渲染，支持虚拟滚动、远程加载、查询表单、工具栏等。

| 参数                  | 说明                              | 类型                                                                                                             | 默认值       |
| --------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------ |
| columns               | 表格列的配置描述                  | `ProTableColumnType[]`                                                                                           | `[]`         |
| dataSource            | 数据源（静态数据）                | `T[]`                                                                                                            | -            |
| request               | 远程加载数据，接管 loading 和分页 | `(params, sorters, filter, abort: AbortController) => Promise<{ data: T[], success?: boolean, total?: number }>` | -            |
| params                | request 的额外参数                | `Record<string, any>`                                                                                            | -            |
| manual-request        | 是否需要手动触发首次请求          | `boolean`                                                                                                        | `false`      |
| polling               | 定时轮询间隔（ms），最小 2000     | `number`                                                                                                         | -            |
| loading               | 页面是否加载中                    | `boolean \| SpinProps`                                                                                           | `false`      |
| row-key               | 表格行 key 的取值                 | `string \| (record) => string`                                                                                   | `'id'`       |
| size                  | 表格大小                          | `'large' \| 'middle' \| 'small'`                                                                                 | `'middle'`   |
| bordered              | 是否展示外边框和列边框            | `boolean`                                                                                                        | `false`      |
| stripe                | 是否展示斑马纹                    | `boolean`                                                                                                        | `false`      |
| show-header           | 是否显示表头                      | `boolean`                                                                                                        | `true`       |
| row-hover             | 是否展示行悬浮效果                | `boolean`                                                                                                        | `true`       |
| scroll                | 表格是否可滚动                    | `{ x?: number\|string, y?: number\|string }`                                                                     | -            |
| height                | 表格固定高度                      | `number \| string`                                                                                               | -            |
| max-height            | 表格最大高度                      | `number \| string`                                                                                               | -            |
| sticky                | 设置粘性头部和滚动条              | `boolean \| { offsetHeader?, offsetScroll?, getContainer?, topSummary? }`                                        | `true`       |
| pagination-sticky     | 设置粘性分页                      | `boolean \| { offsetBottom? }`                                                                                   | `true`       |
| pagination            | 分页器，false 不展示              | `PaginationProps`                                                                                                | -            |
| search                | 搜索表单配置，false 不显示        | `false \| ProQueryFilterProps`                                                                                   | -            |
| tool-bar              | 是否显示工具栏                    | `boolean`                                                                                                        | `true`       |
| options               | 工具栏选项控制                    | `OptionConfig \| false`                                                                                          | -            |
| row-selection         | 列表项是否可选择                  | `RowSelectionProps`                                                                                              | -            |
| select-row-by-click   | 是否点击整行切换选中状态          | `boolean`                                                                                                        | `false`      |
| children-column-name  | 树形结构的列名                    | `string`                                                                                                         | `'children'` |
| indent-size           | 树形数据每层缩进宽度              | `number`                                                                                                         | `15`         |
| expand-row-by-click   | 通过点击行来展开子行              | `boolean`                                                                                                        | `false`      |
| animate-rows          | 是否开启动画                      | `boolean`                                                                                                        | -            |
| virtual               | 是否开启虚拟滚动                  | `boolean`                                                                                                        | `false`      |
| virtual-max-count     | 虚拟滚动单次最多渲染行数          | `number`                                                                                                         | `2000`       |
| column-drag           | 是否开启列拖拽排序                | `boolean`                                                                                                        | `false`      |
| column-resizable      | 是否开启列宽调整                  | `boolean`                                                                                                        | `false`      |
| highlight-select-row  | 是否高亮选中行                    | `boolean`                                                                                                        | `false`      |
| always-show-alert     | 是否总是显示多选提示              | `boolean`                                                                                                        | `true`       |
| card-props            | 卡片包裹时的 props                | `CardProps`                                                                                                      | -            |
| title                 | 表格标题                          | `string`                                                                                                         | -            |
| sub-title             | 表格子标题                        | `string`                                                                                                         | -            |
| tooltip               | 表格标题提示                      | `string`                                                                                                         | -            |
| summary-fixed         | 汇总行是否固定                    | `boolean \| 'top' \| 'bottom'`                                                                                   | `false`      |
| columns-state         | 列状态持久化配置                  | `{ persistenceKey, persistenceType: 'localStorage'\|'sessionStorage' }`                                          | -            |
| has-contextmenu-popup | 是否开启右键菜单                  | `boolean`                                                                                                        | `false`      |

### 可编辑表格

可编辑表格统一使用 `editable`。列级 `editable` 描述单元格编辑器，表格级 `editable` 描述编辑模式、编辑行与保存行为。列级 `editable` 支持 `boolean` 简写，也可用 `fieldType` 选择内置编辑器；`component` 是自定义编辑器入口，优先级最高。

| 配置              | 说明           | 关键字段                                                                                                                     |
| ----------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `column.editable` | 单元格编辑配置 | `component`、`fieldType`、`fieldProps`、`onChange`、`trigger`、`defaultEdit`、`keepEdit`、`rules`、`request`、`dependencies` |
| `editable`        | 表格编辑配置   | `mode: cell/row`、`trigger`、`editKeys`、`editErrorDisplay`、`singleActive`、`onChange`、`onSave`                            |

常用实例方法：`startEdit()`、`stopEdit()`、`startEditRow()`、`stopEditRow()`、`saveEdit()`、`saveEditRow()`、`validateEdit()`、`validateAll()`、`clearValidate()`、`getEditData()`、`clearEdit()`、`addEditRow()`、`removeEditRow()`。

#### 列级 editable 配置

| 属性             | 说明                                                                    | 类型                                        | 默认值  |
| ---------------- | ----------------------------------------------------------------------- | ------------------------------------------- | ------- |
| component        | 自定义编辑器，优先级最高；存在时忽略 fieldType                          | `Component \| (context) => Component`       | -       |
| fieldType        | 编辑器类型，取 ProFieldType 可编辑子集                                  | `ProFieldType 可编辑子集 \| 'autoComplete'` | `text`  |
| trigger          | 进入编辑态的触发事件，覆盖表格级配置                                    | `'click' \| 'dblclick'` 或数组              | -       |
| defaultEdit      | 单元格默认进入编辑态，仅在单元格模式生效，支持按行数据判断              | `boolean \| (context) => boolean`           | `false` |
| keepEdit         | 始终保持编辑态                                                          | `boolean`                                   | `false` |
| editable         | 按单元格判断是否可编辑                                                  | `(context) => boolean`                      | -       |
| fieldProps       | 透传给编辑组件的属性，支持函数形式                                      | `object \| (context) => object`             | -       |
| onChange         | 编辑值变化回调，`rest` 最后一项为 `context`；`fieldProps.onChange` 优先 | `(value, ...rest) => void`                  | -       |
| rules            | 校验规则                                                                | `EditRule[] \| (context) => EditRule[]`     | -       |
| onEdited         | 编辑器卸载时触发                                                        | `(context) => void`                         | -       |
| request          | 异步加载编辑组件选项                                                    | `(params) => Promise<Option[]>`             | -       |
| dependencies     | 选项联动依赖字段，自动注入 `request` 参数                               | `DataIndex[]`                               | -       |
| inlineError      | 校验错误内联显示                                                        | `boolean`                                   | `false` |
| required         | 表头是否显示必填星号，`false` 优先于 rules                              | `boolean`                                   | -       |
| editErrorDisplay | 校验错误展示方式，覆盖表格级配置                                        | `'inline' \| 'tooltip'`                     | -       |
| valueGetter      | 自定义读取单元格值                                                      | `(context) => any`                          | -       |
| valueSetter      | 自定义写回单元格值                                                      | `(context) => boolean \| Promise<any>`      | -       |

`fieldProps`、`rules`、`defaultEdit`、`editable` 的函数形式接收同一个 context：`{ value, record, recordIndexs, column, updateValue, updateRecord, setFieldValue }`，其中 `record` 是当前行数据；`onChange` 的 `rest` 最后一项也是该 context。`updateRecord(patch)` 与 `setFieldValue(dataIndex, value)` 只修改编辑态行，不递归触发 `onChange`。

`editable.component` 是自定义编辑器入口，优先级高于 `fieldType`。自定义组件需要遵循以下契约：

| 类别   | 名称           | 说明                                                     |
| ------ | -------------- | -------------------------------------------------------- |
| prop   | `value`        | 当前编辑值                                               |
| prop   | `options`      | 由 request / fieldProps.options / valueEnum 解析出的选项 |
| prop   | `loading`      | request 加载状态                                         |
| prop   | `status`       | 校验错误时为 `error`                                     |
| event  | `update:value` | 同步编辑值                                               |
| event  | `change`       | 触发表格校验与提交，仅 `update:value` 不会提交           |
| expose | `focus()`      | 可选，供单元格自动聚焦                                   |

`fieldProps.onChange`（或 `editable.onChange`）的 `rest` 最后一项是 context，可用 `setFieldValue` 修改同行其他字段：

```vue
{ title: '城市', dataIndex: 'city', editable: { fieldType: 'select', fieldProps: { options: [{
label: '广州', value: 'gz' }], onChange: (value, ...rest) => { const context = rest[rest.length - 1]
context.setFieldValue('district', value === 'gz' ? '天河' : undefined) }, }, }, }
```

日期等需要转换的值可用 `valueGetter` / `valueSetter` 在读值和提交时互转：

```vue
{ title: '标签', dataIndex: 'tags', editable: { fieldType: 'select', fieldProps: { mode: 'multiple',
options: [{ label: '设计', value: 'design' }, { label: '开发', value: 'dev' }], }, valueGetter: ({
value }) => (typeof value === 'string' ? value.split(',') : value), valueSetter: ({ value,
updateValue }) => { updateValue(Array.isArray(value) ? value.join(',') : value) }, }, }
```

说明：`valueSetter` 的返回值不会自动写回，必须通过 `updateValue` / `setFieldValue` / `updateRecord` 显式写回。

可编辑列支持 antd 表单控件：Input/Password/TextArea、InputNumber、Select、TreeSelect、Cascader、AutoComplete、Checkbox/CheckboxGroup、RadioGroup、Switch、Slider、Rate、DatePicker/RangePicker、TimePicker/TimeRangePicker、Mentions。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Mentions/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker 默认开启 `allowClear`，可在 `editable.fieldProps` 中传 `allowClear: false` 覆盖。默认 placeholder 与 Form 一致：输入类「请输入」、选择类「请选择」、区间类 `['请选择', '请选择']`，均走国际化，可在 `editable.fieldProps` 中传 `placeholder` 覆盖。选择类组件（Select/TreeSelect/Cascader/AutoComplete/日期时间类）遇到空字符串时按未选择处理（传给组件的值为 `undefined`），placeholder 正常显示。配置列的 `valueEnum` 后，普通渲染展示对应文本，编辑时自动作为选项来源，无需再在 `editable.fieldProps.options` 中重复配置。普通渲染还内置了展示格式化：数组按 valueEnum 映射后以 `、` 连接，boolean 显示「是/否」，dayjs 显示格式化字符串（`customRender` 仍优先，且不影响编辑态）。Switch/Checkbox/CheckboxGroup/RadioGroup/Rate 点击后保持编辑态，只在切换其他单元格时退出，`onChange` 回调收到实际值。编辑态下 InputNumber 数字垂直居中、加减按钮撑满操作区，TextArea 撑满单元格，RadioGroup/CheckboxGroup 选项会自动换行且文字不被压缩。

大批量可编辑单元格建议设置 `editable.singleActive: true`：所有单元格默认普通渲染，点击/双击才挂载表单项并自动聚焦；失焦时单元格自行校验，通过则退出、失败则保持编辑态，期间可继续激活其他单元格（失败单元格与新单元格并存）。激活新单元格时会主动校验并关闭其他合法单元格，只保留校验失败者与新激活者，不依赖失焦事件是否触发。该开关仅对 cell 模式生效，`singleActive` 覆盖列级 `defaultEdit`，但 `keepEdit: true` 的列仍常驻编辑、不参与失焦退出；`validateAll` 仍覆盖它。

注意：`singleActive` 下 `isEditing` 完全依赖 `editCellKeys`，父组件回写 `dataSource` 会触发 `clearEdit()` 并立即卸载正在编辑的单元格。受控用法中不要回写 `dataSource`（示例只监听 `update:data-source` 记录变化即可）。完整演示见 `docs/examples/table/editable-single-active.vue`。

`addEditRow(record)` 会同时写入内部 `rawData` 并 emit `update:dataSource`，调用方只需监听 `@update:data-source` 同步数据，不要手动先 push `dataSource`（会导致重复插入）。组件内部会在下一 tick 自动重新进入编辑态。

表格内部维护独立 `rawData`。cell 模式校验通过后立即写回内部数据；row 模式调用 `saveEdit()` 成功后写回。`saveEdit()` 返回 `[err, dataSource]`，`onSave` 返回 `false` 或 `{ success: false }` 可中止保存。`customRender`/`bodyCell` 参数包含 `startEdit`、`stopEdit`、`saveEdit`、`isEditing`。

#### Form.Item 校验

表格不作为 Form 受控字段。通过 `createProTableValidator(tableRef)` 生成 `Form.Item` 的 `validator`：

```ts
import { createProTableValidator } from 'pro-design-vue'

const rules = [{ validator: createProTableValidator(tableRef) }]
```

### Events

| 事件名        | 说明               | 类型                                    |
| ------------- | ------------------ | --------------------------------------- |
| load          | 数据加载完成后触发 | `(dataSource: T[]) => void`             |
| request-error | 数据加载失败时触发 | `(error: Error) => void`                |
| reset         | 重置查询表单时触发 | `(params: Record<string, any>) => void` |

### Exposes (TableExposeType)

| 方法             | 说明                                | 类型                                                                  |
| ---------------- | ----------------------------------- | --------------------------------------------------------------------- |
| reload           | 重新加载数据（可传 resetPageIndex） | `(resetPageIndex?: boolean) => Promise<void>`                         |
| reset            | 重置查询表单并刷新                  | `() => void`                                                          |
| formSearchSubmit | 提交查询表单                        | `() => void`                                                          |
| getSearchParams  | 获取查询表单参数                    | `() => Record<string, any>`                                           |
| scrollTo         | 滚动到指定位置                      | `(pos: string \| Position, behavior: 'auto' \| 'smooth') => void`     |
| cleanSelected    | 清空选中                            | `(keys?: Key[]) => void`                                              |
| clearDataSource  | 清空数据源                          | `() => void`                                                          |
| calcTableHeight  | 重新计算表格高度                    | `() => Promise<void>`                                                 |
| startEdit        | 进入行或单元格编辑态                | `(rowKey: Key, columnKey?: Key) => boolean`                           |
| stopEdit         | 退出行或单元格编辑态                | `(rowKey: Key, columnKey?: Key) => boolean`                           |
| startEditRow     | 开始行编辑，仅 row 模式生效         | `(rowKey: Key) => boolean`                                            |
| stopEditRow      | 停止行编辑，仅 row 模式生效         | `(rowKey: Key) => boolean`                                            |
| saveEdit         | 校验并保存，返回内部完整数据源      | `(rowKey?: Key) => Promise<[err, dataSource]>`                        |
| saveEditRow      | 校验并保存指定行，返回该行数据      | `(rowKey: Key) => Promise<[err, rowData]>`                            |
| validateEdit     | 按 scope 校验编辑数据               | `(scope?: { rowKey?, columnKey? }) => Promise<TablePromiseErrorData>` |
| validateAll      | 校验全部编辑单元格                  | `() => Promise<TablePromiseErrorData>`                                |
| clearValidate    | 清空校验错误                        | `(scope?: { rowKey?, columnKey? }) => void`                           |
| getEditData      | 获取编辑数据                        | `(rowKey?: Key) => EditableChange[]`                                  |
| clearEdit        | 清空编辑态                          | `() => void`                                                          |
| addEditRow       | 新增记录并进入编辑态                | `(record, position?: 'top' \| 'bottom') => boolean`                   |
| removeEditRow    | 从内部数据源删除行                  | `(rowKey: Key) => boolean`                                            |
| formAction       | 获取表单 action（可操作查询表单）   | `ProFormActionType`                                                   |

### Slots

| 插槽名            | 说明                         | 作用域                                             |
| ----------------- | ---------------------------- | -------------------------------------------------- |
| default           | 表格上方内容，通常放操作按钮 | -                                                  |
| toolbar           | 自定义工具栏                 | -                                                  |
| alertActions      | 多选提示操作区               | `{ selectedRows, selectedRowKeys, cleanSelected }` |
| alertInfo         | 多选提示信息区               | `{ selectedRows, selectedRowKeys }`                |
| expandedRowRender | 展开行内容                   | `{ record }`                                       |
| contextmenuPopup  | 右键菜单内容                 | `{ record, column, event }`                        |
| headerCellPopover | 表头气泡卡片内容             | `{ column }`                                       |
| tooltipTitle      | 单元格 tooltip 内容          | `{ record, column }`                               |
| emptyText         | 空数据展示                   | -                                                  |

---

### Column 配置 (ProTableColumnType)

基于 antdv Table Column 扩展。

| 参数                 | 说明                                                                                         | 类型                                                                                 | 默认值   |
| -------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------- |
| dataIndex            | 列数据字段名，支持 `a.b.c` 嵌套                                                              | `string \| number \| readonly (string \| number)[]`                                  | -        |
| title                | 列标题                                                                                       | `string \| VNode \| ((column, type) => VNode)`                                       | -        |
| key                  | 列唯一标识                                                                                   | `string`                                                                             | -        |
| width                | 列宽度；显式设置后不会被容器宽度拉伸                                                         | `string \| number`                                                                   | -        |
| minWidth             | 最小列宽，拖拽列宽时生效                                                                     | `number`                                                                             | `50`     |
| maxWidth             | 最大列宽，拖拽列宽时生效                                                                     | `number`                                                                             | -        |
| fixed                | 列是否固定                                                                                   | `'left' \| 'right' \| true`                                                          | `false`  |
| align                | 列对齐方式                                                                                   | `'left' \| 'right' \| 'center'`                                                      | `'left'` |
| ellipsis             | 超出宽度自动省略，支持多行                                                                   | `boolean \| { showTitle?: boolean, line?: number }`                                  | -        |
| tooltip              | 单元格 tooltip                                                                               | `boolean \| CellTooltip`                                                             | -        |
| header-tooltip       | 表头提示                                                                                     | `boolean \| TooltipProps`                                                            | -        |
| valueEnum            | 值枚举映射                                                                                   | `Record<string, { text, color? }> \| Map`                                            | -        |
| children             | 子列（表头分组）                                                                             | `ProTableColumnType[]`                                                               | -        |
| colSpan              | 表头合并列数                                                                                 | `number`                                                                             | -        |
| hideInTable          | 在表格中隐藏                                                                                 | `boolean`                                                                            | `false`  |
| hideInSearch         | 在查询表单中隐藏                                                                             | `boolean`                                                                            | `false`  |
| sorter               | 排序配置                                                                                     | `boolean \| { compare, multiple? }`                                                  | -        |
| filters              | 表头筛选配置                                                                                 | `{ text, value }[]`                                                                  | -        |
| defaultSortOrder     | 默认排序                                                                                     | `'asc' \| 'desc'`                                                                    | -        |
| defaultFilteredValue | 默认筛选值                                                                                   | `(string \| number)[]`                                                               | -        |
| search               | 搜索表单中为此列单独配置                                                                     | `ProFormItemType`                                                                    | -        |
| fieldType            | 查询表单组件类型                                                                             | `ProFieldType`                                                                       | -        |
| valueType            | 列值的只读展示类型，支持字符串或 `(record, type) => valueType`；只影响展示，不影响搜索和编辑 | `string \| ((record, type) => string)`                                               | -        |
| copy                 | 只读单元格整格点击复制原始值；支持 `boolean` 或 `{ icon?, text? }`；自定义渲染和编辑态不生效 | `boolean \| { icon?: boolean; text?: string \| (text, record, rowIndex) => string }` | `false`  |
| initialValue         | 查询表单项初始值                                                                             | `any`                                                                                | -        |
| render               | 自定义渲染单元格（推荐使用）                                                                 | `(text, record, index) => VNode \| string`                                           | -        |
| customRender         | 同 antdv customRender                                                                        | `(opts) => VNode`                                                                    | -        |
| formItemProps        | 传递给查询表单 Form.Item 的 props                                                            | `Record<string, any>`                                                                | -        |
| fieldProps           | 传递给查询表单控件的 props                                                                   | `Record<string, any>`                                                                | -        |

### 只读展示类型（valueType）

`valueType` 只控制只读单元格展示，支持字符串或 `(record, type) => valueType`；不影响搜索和编辑。搜索使用 `fieldType` / `fieldProps`，编辑使用 `editable.fieldType` / `editable.component` / `editable.fieldProps`。

| 分类       | 支持的 valueType                                                                               | 展示                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 文本与数值 | `text`、`textarea`、`password`、`digit`、`digitRange`、`percent`、`second`、`code`、`jsonCode` | 文本、掩码、千分位数字、区间、百分比、可读时长、行内/块级代码                                                                                                                                               |
| 选择类     | `select`、`radioGroup`、`checkboxGroup`、`switch`                                              | valueEnum 文本反查、`是/否`                                                                                                                                                                                 |
| 树与级联   | `treeSelect`、`cascader`                                                                       | 树节点文本、数组 valueEnum 的级联路径                                                                                                                                                                       |
| 日期时间   | `date`、`dateRange`、`time`、`timeRange`                                                       | 内置 `YYYY-MM-DD` / `HH:mm:ss` 格式，接受 dayjs、`string`、`Date`、`number` 输入                                                                                                                            |
| 展示型     | `color`、`index`、`indexBorder`、`avatar`、`image`、`progress`、`rate`、`slider`               | 18×18 色块 + 色值、行序号（跨页连续，不需要 `dataIndex`）、浅蓝 pill 序号（跨页连续，不需要 `dataIndex`）、头像、antdv `Image`（hover 只显示眼睛图标）、进度条、紧凑只读星级（支持半星）、只读进度条 + 数值 |

本轮视觉优化不改单元格左右 padding；星级尺寸与外边距收紧只作用于 valueType 的只读星级展示。

列顶层 `fieldProps` 仅用于查询表单，不参与只读展示；`editable.fieldProps` 仅作用于编辑态。`valueEnum` 的 `status` / `color` 仍用于 Badge/Tag。`bodyCell` 插槽和 `customRender.children` 优先于 `valueType`，`renderText` 返回值会继续交给 `valueType` 格式化。

`index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽和 `customRender.children` 仍然优先。分页时使用跨页连续序号，无分页时等同于页内序号。

无显式 `key` 且 `dataIndex` 重复的列会自动生成唯一列标识（`dataIndex` + 列索引），无需强制指定 `key`。若需要稳定的持久化配置（列宽、显隐、排序），仍推荐显式指定 `key`。`index` / `indexBorder` 不需要 `dataIndex`。

```vue
{ title: '创建时间', dataIndex: 'createdAt', valueType: 'date', }, { title: '完成率', dataIndex:
'percent', valueType: 'percent', }, { title: '动态类型', dataIndex: 'value', valueType: (record) =>
(record.kind === 'percent' ? 'percent' : 'text'), },
```

### 一键复制

列配置 `copy: true` 后，只读单元格整格点击即可复制原始单元格值。复制内容由原始值序列化得到：字符串原样复制，数字/布尔值转为字符串，dayjs 按 `YYYY-MM-DD HH:mm:ss` 格式化，数组/对象用 `JSON.stringify`。`date`/`time` 也支持 `string`/`Date`/`number` 输入。

`copy` 也支持对象配置：

- `icon?: boolean`：为 `true` 时单元格右侧显示复制图标，点击图标复制；为 `false` 或未设置时保持整格点击复制。
- `text?: string | (text, record, rowIndex) => string`：自定义复制内容。传入字符串则直接复制该字符串；传入函数时接收单元格原始值、行记录、行索引，返回要复制的字符串。

`renderText` 只影响展示，不影响复制内容。`bodyCell` 插槽、`customRender.children`、编辑态和内建序号列不会启用复制。

```vue
{ title: '邮箱', dataIndex: 'email', copy: true } { title: '链接', dataIndex: 'url', copy: { icon:
true, text: (text) => text?.replace(/^https?:\/\//, '') } }
```

## 全局配置

ProTable 可通过 `ProConfigProvider.table` 统一配置边框、行 key、列拖拽、列宽调整、工具栏和分页。组件 props 优先级更高。

注意 `pagination.fieldNames` 会改变 `request` 收到的分页参数名。完整说明见 `docs/component/config-provider.md#table`。
