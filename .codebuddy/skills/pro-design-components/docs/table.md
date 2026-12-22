## API

### ProTable

核心表格组件，高性能大数据渲染，支持虚拟滚动、远程加载、查询表单、工具栏等。

| 参数                     | 说明                                                                                                                                                                    | 类型                                                                                                              | 默认值          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------- |
| columns                  | 表格列的配置描述                                                                                                                                                        | `ProTableColumnType[]`                                                                                            | `[]`            |
| dateFormatter            | 日期时间类只读单元格的展示格式化方式                                                                                                                                    | `'string' \| 'number' \| false \| ((value, valueType, record, column) => string \| number)`                       | 默认 `'string'` |
| dataSource               | 数据源（静态数据）                                                                                                                                                      | `T[]`                                                                                                             | -               |
| request                  | 远程加载数据，接管 loading 和分页；第 2 参 `sorters` 为 `Sorters` map（键为 columnKey），第 3 参 `filters` 为过滤值 map                                                 | `(params, sorters, filters, abort: AbortController) => Promise<{ data: T[], success?: boolean, total?: number }>` | -               |
| params                   | request 的额外参数                                                                                                                                                      | `Record<string, any>`                                                                                             | -               |
| remote-filter-sort       | `request` 模式下强制把过滤和排序交给服务端处理；分页仍按响应是否返回 `total` 自动判断前后端模式                                                                         | `boolean`                                                                                                         | `false`         |
| manual-request           | 是否需要手动触发首次请求                                                                                                                                                | `boolean`                                                                                                         | `false`         |
| polling                  | 轮询间隔（ms），最低 2000；函数形式接收当前数据返回间隔                                                                                                                 | `number \| ((dataSource: T[]) => number)`                                                                         | -               |
| loading                  | 页面是否加载中                                                                                                                                                          | `boolean \| SpinProps`                                                                                            | `false`         |
| row-key                  | 表格行 key 的取值                                                                                                                                                       | `string \| (record) => string`                                                                                    | `'id'`          |
| size                     | 表格大小                                                                                                                                                                | `'large' \| 'middle' \| 'small'`                                                                                  | `'middle'`      |
| bordered                 | 是否展示外边框和列边框                                                                                                                                                  | `boolean`                                                                                                         | `false`         |
| stripe                   | 是否展示斑马纹                                                                                                                                                          | `boolean`                                                                                                         | `false`         |
| show-header              | 是否显示表头                                                                                                                                                            | `boolean`                                                                                                         | `true`          |
| column-resizable         | 允许拖拽调整列宽（列 `resizable` 优先）                                                                                                                                 | `boolean`                                                                                                         | -               |
| wrap-text                | 单元格文本换行，行高随内容撑开；开启后该列 ellipsis 失效（列 `wrapText` 优先）                                                                                          | `boolean`                                                                                                         | `false`         |
| auto-height              | 高度自适应剩余视口，自动开启虚拟滚动                                                                                                                                    | `boolean \| ((height: number) => number)`                                                                         | `false`         |
| header-height            | 自定义表头行高，数组按行设置                                                                                                                                            | `number \| number[]`                                                                                              | -               |
| expand-column-width      | 展开列宽度                                                                                                                                                              | `number`                                                                                                          | `48`            |
| expand-icon-type         | 展开图标样式                                                                                                                                                            | `'default' \| 'arrow'`                                                                                            | `'default'`     |
| expanded-row-render      | 额外展开行，属性优先于同名插槽                                                                                                                                          | `(opt: { record, index, indent, expanded }) => any`                                                               | -               |
| expand-icon              | 自定义展开图标，属性优先于同名插槽                                                                                                                                      | `(props: { prefixCls, expanded, record, expandable, onExpand }) => any`                                           | -               |
| footer                   | 表格底部内容，属性优先于同名插槽                                                                                                                                        | `() => any`                                                                                                       | -               |
| row-hover-delay          | 行悬浮高亮延迟(ms)                                                                                                                                                      | `number`                                                                                                          | `59`            |
| custom-header-cell       | 头部单元格属性（列 `customHeaderCell` 优先）                                                                                                                            | `(column) => Record<string, any>`                                                                                 | -               |
| locale                   | 表格国际化文案                                                                                                                                                          | `TableLocale`                                                                                                     | -               |
| scroll-x                 | 横向滚动宽度，优先于 `scroll.x`                                                                                                                                         | `string \| number`                                                                                                | -               |
| horizontal-scroll-sticky | 横向滚动条吸底，`offsetBottom` 为吸底偏移；固定表头或全屏时不生效                                                                                                       | `boolean \| { offsetBottom?: number }`                                                                            | `true`          |
| show-alert               | 选择提示栏显隐，支持 `v-model:showAlert`；选中项变非空自动置 true，清空自动置 false                                                                                     | `boolean`                                                                                                         | -               |
| selected-row-keys        | 选中 key，支持 `v-model:selectedRowKeys`，优先于 `rowSelection.selectedRowKeys`                                                                                         | `Key[]`                                                                                                           | -               |
| editable                 | 表格级编辑配置                                                                                                                                                          | `boolean \| TableEditableConfig`                                                                                  | -               |
| before-search-submit     | 查询提交前改写参数，入参为表单值（不含分页），返回值经 omitUndefined 后与分页合并                                                                                       | `(params) => any`                                                                                                 | -               |
| row-hover                | 是否展示行悬浮效果                                                                                                                                                      | `boolean`                                                                                                         | `true`          |
| scroll                   | 表格是否可滚动                                                                                                                                                          | `{ x?: number\|string, y?: number\|string }`                                                                      | -               |
| height                   | 表格固定高度                                                                                                                                                            | `number \| string`                                                                                                | -               |
| max-height               | 表格最大高度                                                                                                                                                            | `number \| string`                                                                                                | -               |
| sticky                   | 设置粘性表头，`offsetHeader` 为吸顶偏移，`topSummary` 让总结栏吸附在表头下方；固定表头（`height`/`scroll.y`/`maxHeight`/`auto-height`）时自动失效                       | `boolean \| { offsetHeader?: number, topSummary?: boolean }`                                                      | `true`          |
| pagination-sticky        | 设置粘性分页和滚动条，`offsetBottom` 为吸底偏移；固定表头或全屏时不生效                                                                                                 | `boolean \| { offsetBottom? }`                                                                                    | `true`          |
| pagination               | 分页器，false 不展示                                                                                                                                                    | `PaginationProps`                                                                                                 | -               |
| search                   | 搜索表单配置，false 不显示                                                                                                                                              | `false \| ProQueryFilterProps`                                                                                    | -               |
| filters                  | 表格级受控过滤值，格式 `{ [columnKey]: value }`，新版 `filter` 列为控件原始值（单值为基础类型，区间 / 多选为数组），旧版 `filters` 列表为选中 key 数组，未过滤为 `null` | `Record<string, ColumnFilterValue>`                                                                               | -               |
| defaultFilters           | 表格级默认过滤值                                                                                                                                                        | `Record<string, ColumnFilterValue>`                                                                               | -               |
| sorters                  | 表格级受控排序状态，格式 `Sorters = { [columnKey]: 'asc' \| 'desc' }`（兼容 `'ascend' \| 'descend'` 输入），支持 `v-model:sorters`                                      | `Sorters`                                                                                                         | -               |
| defaultSorters           | 表格级默认排序状态，格式 `Sorters`                                                                                                                                      | `Sorters`                                                                                                         | -               |
| show-sorter-tooltip      | 表头是否显示下一次排序的 tooltip 提示；列未设置 `sorter.showTooltip` 时以此为准                                                                                         | `boolean \| TooltipProps`                                                                                         | `true`          |
| tool-bar                 | 是否显示工具栏                                                                                                                                                          | `boolean`                                                                                                         | `true`          |
| options                  | 工具栏选项控制                                                                                                                                                          | `false \| OptionConfig`（density/filter/fullScreen/reload/setting/search）                                        | -               |
| row-selection            | 列表项是否可选择                                                                                                                                                        | `RowSelectionProps`                                                                                               | -               |
| select-row-by-click      | 是否点击整行切换选中状态                                                                                                                                                | `boolean`                                                                                                         | `false`         |
| children-column-name     | 树形结构的列名                                                                                                                                                          | `string`                                                                                                          | `'children'`    |
| indent-size              | 树形数据每层缩进宽度                                                                                                                                                    | `number`                                                                                                          | `15`            |
| expand-row-by-click      | 通过点击行来展开子行                                                                                                                                                    | `boolean`                                                                                                         | `false`         |
| animate-rows             | 是否开启动画                                                                                                                                                            | `boolean`                                                                                                         | -               |
| virtual                  | 是否开启虚拟滚动                                                                                                                                                        | `boolean`                                                                                                         | `false`         |
| virtual-max-count        | 虚拟滚动单次最多渲染行数                                                                                                                                                | `number`                                                                                                          | `2000`          |
| column-drag              | 是否开启列拖拽排序                                                                                                                                                      | `boolean`                                                                                                         | `false`         |
| column-resizable         | 是否开启列宽调整                                                                                                                                                        | `boolean`                                                                                                         | `false`         |
| highlight-select-row     | 是否高亮选中行                                                                                                                                                          | `boolean`                                                                                                         | `false`         |
| always-show-alert        | 是否总是显示多选提示                                                                                                                                                    | `boolean`                                                                                                         | `true`          |
| card-props               | 卡片包裹时的 props                                                                                                                                                      | `CardProps`                                                                                                       | -               |
| title                    | 表格标题                                                                                                                                                                | `string`                                                                                                          | -               |
| sub-title                | 表格子标题                                                                                                                                                              | `string`                                                                                                          | -               |
| tooltip                  | 表格标题提示                                                                                                                                                            | `string`                                                                                                          | -               |
| summary-fixed            | 把总结栏固定在表体顶部/底部，`true` 等价 `'bottom'`；不设置时总结栏绝对定位在表体底部。顶部总结栏可配合 `sticky.topSummary` 随表头一起吸顶                              | `boolean \| 'top' \| 'bottom'`                                                                                    | `false`         |
| summary                  | 表格级总结栏配置，支持多行、跨列合并。详见下方「总结栏」章节                                                                                                            | `TableSummaryConfig[]`                                                                                            | -               |
| columns-state            | 列状态持久化配置                                                                                                                                                        | `{ persistenceType?, persistenceKey?, defaultValue?, value?, onChange? }`                                         | -               |
| has-contextmenu-popup    | 右键菜单开关，内部由是否存在 `contextmenuPopup` 插槽决定，无需手动设置                                                                                                  | `boolean`                                                                                                         | `false`         |

表格级排序状态类型 `Sorters = Record<string, SortOrder>`，即 `{ [columnKey]: 'asc' | 'desc' }`（键为列 `columnKey`）。`SorterResult`（含 `order`）、`SortState.sortOrder`、`normalizeSortOrder` 为内部实现，不对外暴露为参数结构。

### 总结栏

支持列级 `column.summary` 与表格级 `summary` prop 两种声明式配置，同时存在时优先级：`#summary` 插槽 > `summary` prop > `column.summary`。单元格内容渲染优先级为：`render` > `value` > `text` > `method`。

`ctx` 结构：

```ts
{
  column: FinallyColumnType  // 当前列配置
  total: number             // 已聚合总值
  data: DefaultRecordType[] // 当前页数据
}
```

#### 列级 `column.summary`

| 属性        | 说明                                                        | 类型                                          |
| ----------- | ----------------------------------------------------------- | --------------------------------------------- |
| `text`      | 静态文案，配置后不再按 `method` 聚合                        | `string`                                      |
| `method`    | 聚合方式，默认 `'sum'`                                      | `'sum' \| 'avg' \| 'count' \| 'max' \| 'min'` |
| `value`     | 自定义计算函数，返回值再经 `precision/prefix/suffix` 格式化 | `(ctx) => number \| string`                   |
| `render`    | 自定义渲染函数，优先级最高                                  | `(ctx) => VNode \| string \| number`          |
| `precision` | 数值保留小数位                                              | `number`                                      |
| `prefix`    | 前缀                                                        | `string`                                      |
| `suffix`    | 后缀                                                        | `string`                                      |
| `align`     | 单元格对齐方式                                              | `'left' \| 'center' \| 'right'`               |
| `colSpan`   | 跨列合并                                                    | `number`                                      |

#### 表格级 `summary` prop

`summary` 类型为 `TableSummaryConfig[]`，每行 `cells` 为 `TableSummaryCellConfig`。除了包含列级所有字段外，还额外支持定位字段：

| 属性                                                                                             | 说明                   | 类型                 |
| ------------------------------------------------------------------------------------------------ | ---------------------- | -------------------- |
| `columnKey`                                                                                      | 列 key，定位优先级最高 | `Key`                |
| `dataIndex`                                                                                      | 列 dataIndex           | `string \| string[]` |
| `index`                                                                                          | 可见列下标，优先级最低 | `number`             |
| `text` / `method` / `value` / `render` / `precision` / `prefix` / `suffix` / `align` / `colSpan` | 同列级配置             | -                    |

跨列合并示例（列级）：

```vue
{ title: '姓名', dataIndex: 'name', summary: { text: '合计', colSpan: 2 } }
```

### 可编辑表格

可编辑表格统一使用 `editable`。列级 `editable` 描述单元格编辑器，表格级 `editable` 描述编辑模式、编辑行与保存行为。列级 `editable` 支持 `boolean` 简写，也可用 `fieldType` 选择内置编辑器；`component` 是自定义编辑器入口，优先级最高。当列配置了 `valueType` 且未指定 `editable.component` / `editable.fieldType` 时，表格会自动按 `valueType` 选择对应的内置编辑器，例如 `valueType: 'select'` 使用 Select、`valueType: 'date'` 使用 DatePicker。

| 配置              | 说明           | 关键字段                                                                                                                     |
| ----------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `column.editable` | 单元格编辑配置 | `component`、`fieldType`、`fieldProps`、`onChange`、`trigger`、`defaultEdit`、`keepEdit`、`rules`、`request`、`dependencies` |
| `editable`        | 表格编辑配置   | `mode: cell/row`、`trigger`、`editKeys`、`editErrorDisplay`、`singleActive`、`onChange`、`onSave`                            |

常用实例方法：`startEdit()`、`stopEdit()`、`startEditRow()`、`stopEditRow()`、`saveEdit()`、`saveEditRow()`、`validateEdit()`、`validateAll()`、`clearValidate()`、`getEditData()`、`clearEdit()`、`addEditRow()`、`removeEditRow()`。`customRender` / `bodyCell` 参数中的 `isEditing`、`saving` 是布尔值，可分别用于按编辑态、保存中状态渲染按钮；`startEditRow` 仅适用于已有行，新增行用 `addEditRow`。cell 模式校验通过后立即写回内部数据，row 模式保存时写回；父级通过 `v-model:data-source` 回写同一个数组引用不会清空编辑态，传入新数组引用会清空。

`saveEdit` / `saveEditRow` 返回 Promise，会等待 `editable.onSave` 的异步结果完成后再写回。`onSave(record, changes)` 的第一个参数始终是当前保存行对象，可直接提交后端；第二个参数是该行实际变更字段数组，每项含 `rowKey`、`columnKey`、`value`、`record`、`originRecord`。批量保存多行时，会按行依次调用 `onSave`，每次只传入当前行及其变更字段。保存期间每行会维护 `saving` 状态，可通过 `customRender` / `bodyCell` 的布尔参数 `saving` 给当前行按钮设置 loading，无需在表格外按行维护 loading。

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

可编辑列支持 antd 表单控件：Input/Password/TextArea、InputNumber、Select、TreeSelect、Cascader、AutoComplete、Checkbox/CheckboxGroup、RadioGroup、Switch、Slider、Rate、DatePicker/RangePicker、TimePicker/TimeRangePicker、Mentions。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Mentions/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker 默认开启 `allowClear`，可在 `editable.fieldProps` 中传 `allowClear: false` 覆盖。默认 placeholder 与 Form 一致：输入类「请输入」、选择类「请选择」、区间类 `['请选择', '请选择']`，均走国际化，可在 `editable.fieldProps` 中传 `placeholder` 覆盖。选择类组件（Select/TreeSelect/Cascader/AutoComplete/日期时间类）遇到空字符串时按未选择处理（传给组件的值为 `undefined`），placeholder 正常显示。配置列的 `valueEnum` 后，普通渲染展示对应文本，编辑时自动作为选项来源，无需再在 `editable.fieldProps.options` 中重复配置；若未配置 `valueEnum` 但编辑组件通过 `fieldProps.options` / `treeData` 提供了选项，普通渲染同样会尝试把值映射成对应文本，保证退出编辑后看到的是 label 而不是原始 value。普通渲染还内置了展示格式化：数组按 valueEnum 映射后以 `、` 连接，boolean 显示「是/否」，dayjs 显示格式化字符串（`customRender` 仍优先，且不影响编辑态）。Switch/Checkbox/CheckboxGroup/RadioGroup/Rate 点击后保持编辑态，只在切换其他单元格时退出，`onChange` 回调收到实际值。编辑态下 InputNumber 数字垂直居中、加减按钮撑满操作区，TextArea 撑满单元格，RadioGroup/CheckboxGroup 选项会自动换行且文字不被压缩。

大批量可编辑单元格建议设置 `editable.singleActive: true`：所有单元格默认普通渲染，点击/双击才挂载表单项并自动聚焦；失焦时单元格先提交并校验，通过则退出、失败则保持编辑态，期间可继续激活其他单元格（失败单元格与新单元格并存）。激活新单元格时会先提交并校验其他单元格，通过后关闭，只保留校验失败者与新激活者，不依赖失焦事件是否触发。该开关仅对 cell 模式生效，`singleActive` 覆盖列级 `defaultEdit`，但 `keepEdit: true` 的列仍常驻编辑、不参与失焦退出；`validateAll` 仍覆盖它。自动聚焦仅发生在点击/双击激活（`startEdit`）时，常驻编辑单元格随页面挂载不会抢占焦点，避免浏览器把视口外的输入框滚动进视口导致页面加载即跳位。

注意：`singleActive` 下 `isEditing` 完全依赖 `editCellKeys`。父组件通过 `v-model:data-source` 或 `@update:data-source` 回写表格抛出的同一个数组引用时，编辑状态会保留；传入新数组引用（如重新请求数据、对数据做拷贝）才会触发 `clearEdit()` 并卸载正在编辑的单元格。完整演示见 `docs/examples/table/editable-single-active.vue`。

`addEditRow(record)` 会同时写入内部 `rawData` 并 emit `update:dataSource`，调用方只需监听 `@update:data-source` 同步数据，不要手动先 push `dataSource`（会导致重复插入）。组件内部会在下一 tick 自动重新进入编辑态。

表格内部维护独立 `rawData`。cell 模式校验通过后立即写回内部数据；row 模式调用 `saveEdit()` 成功后写回。`saveEdit()` 返回 `[err, dataSource]`，`onSave` 在 cell / row 两种模式下调用 `saveEdit` / `saveEditRow` 校验通过后都会触发，返回 `false` 或 `{ success: false }` 可中止保存；第一参数始终为当前保存行对象，批量保存时按行调用多次，第二参数为该行实际变更字段数组（含 `record` / `originRecord`）。`customRender`/`bodyCell` 参数包含 `startEdit`、`stopEdit`、`saveEdit`、布尔值 `isEditing`。

#### Form.Item 校验

表格不作为 Form 受控字段。通过 `createProTableValidator(tableRef)` 生成 `Form.Item` 的 `validator`：

```ts
import { createProTableValidator } from 'pro-design-vue'

const rules = [{ validator: createProTableValidator(tableRef) }]
```

### Events

| 事件名                 | 说明                                                                                                                                                 | 类型                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| load                   | 数据加载完成后触发                                                                                                                                   | `(dataSource: T[]) => void`                                                                                               |
| request-error          | 数据加载失败时触发                                                                                                                                   | `(error: Error) => void`                                                                                                  |
| reset                  | 重置查询表单时触发                                                                                                                                   | `(params: Record<string, any>) => void`                                                                                   |
| submit                 | 查询表单提交                                                                                                                                         | `(params: Record<string, any>) => void`                                                                                   |
| keydown                | 表格根节点键盘按下                                                                                                                                   | `(event: KeyboardEvent) => void`                                                                                          |
| update:pagination      | 分页变化，支持 `v-model:pagination`                                                                                                                  | `(pagination: TablePaginationConfig) => void`                                                                             |
| update:selectedRowKeys | 选中变化，支持 `v-model:selectedRowKeys`                                                                                                             | `(keys: Key[], rows: T[]) => void`                                                                                        |
| update:expandedRowKeys | 展开行变化，支持 `v-model:expandedRowKeys`                                                                                                           | `(keys: Key[]) => void`                                                                                                   |
| update:columns         | 列宽/列序变化，支持 `v-model:columns`                                                                                                                | `(columns, action: 'resize' \| 'drag') => void`                                                                           |
| update:showAlert       | 提示栏显隐变化                                                                                                                                       | `(show: boolean) => void`                                                                                                 |
| update:filters         | 过滤值变化，支持 `v-model:filters`                                                                                                                   | `(filters: TableFilters) => void`                                                                                         |
| update:sorters         | 排序状态变化（`Sorters` = `{ [columnKey]: 'asc' \| 'desc' }`），支持 `v-model:sorters`                                                               | `(sorters: Sorters) => void`                                                                                              |
| change                 | 分页 / 过滤 / 排序变化或初始值生效（`extra.action === 'init'`）                                                                                      | `(pagination, filters, sorters: Sorters, extra)`                                                                          |
| onFiltersChange        | 过滤值变化（用户操作 / 外部改值 / 列变化均触发，初始渲染不触发）；第 2 参为内部状态，第 3 参仅用户操作时为本次操作的列（`value` 为对外格式化后的值） | `(filters: TableFilters, filterStates: FilterState[], changed?: { columnKey: string; value: ColumnFilterValue }) => void` |
| onSortersChange        | 排序状态变化（用户操作 / 外部改值 / 列变化均触发，初始渲染不触发）；第 1 参为全部列的排序状态 map，第 3 参仅用户操作时为本次操作的列                 | `(sorters: Sorters, sortStates: SortState[], changed?: { columnKey: string; sortOrder: SortOrder }) => void`              |
| resize-column          | 列宽拖拽，返回 `false` 阻止内部写回                                                                                                                  | `(width, column, action: 'start' \| 'move' \| 'end') => boolean \| void`                                                  |
| column-drag-end        | 列拖拽排序结束                                                                                                                                       | `(dragKey, targetKey, position) => void`                                                                                  |
| row-drag-end           | 行拖拽排序结束（列上配 `rowDrag`），结束后组件内部会修改数据源并更新视图；如需同步外部数据，可配合 `v-model:dataSource` 或监听 `@update:data-source` | `(dragKey, targetKey, position) => void`                                                                                  |
| cell-click             | 单元格点击（行/单元格编辑模式下内部接管）                                                                                                            | `(e, { rowKey, record, column, columnIndex, isEdit }) => void`                                                            |
| row-click              | 行点击                                                                                                                                               | `(e, { rowKey, record, index }) => void`                                                                                  |
| expand                 | 展开/收起行                                                                                                                                          | `(expanded, record) => void`                                                                                              |
| expanded-rows-change   | 展开行集合变化                                                                                                                                       | `(expandedRows: T[]) => void`                                                                                             |
| scroll                 | 表格滚动                                                                                                                                             | `(event: UIEvent) => void`                                                                                                |
| data-change            | 内部数据源变化                                                                                                                                       | `(data: T[]) => void`                                                                                                     |

### Exposes (TableExposeType)

| 方法             | 说明                                                                                           | 类型                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| reload           | 重新加载数据（可传 resetPageIndex）                                                            | `(resetPageIndex?: boolean) => Promise<void>`                         |
| reset            | 重置查询表单并刷新                                                                             | `() => void`                                                          |
| formSearchSubmit | 提交查询表单                                                                                   | `() => void`                                                          |
| getSearchParams  | 获取查询表单参数                                                                               | `() => Record<string, any>`                                           |
| scrollTo         | 滚动到指定位置                                                                                 | `(pos: string \| Position, behavior: 'auto' \| 'smooth') => void`     |
| cleanSelected    | 清空选中                                                                                       | `(keys?: Key[]) => void`                                              |
| clearDataSource  | 清空数据源                                                                                     | `() => void`                                                          |
| calcTableHeight  | 重新计算表格高度                                                                               | `() => Promise<void>`                                                 |
| startEdit        | 进入行或单元格编辑态                                                                           | `(rowKey: Key, columnKey?: Key) => boolean`                           |
| stopEdit         | 退出行或单元格编辑态                                                                           | `(rowKey: Key, columnKey?: Key) => boolean`                           |
| startEditRow     | 开始行编辑，仅 row 模式生效                                                                    | `(rowKey: Key) => boolean`                                            |
| stopEditRow      | 停止行编辑，仅 row 模式生效                                                                    | `(rowKey: Key) => boolean`                                            |
| saveEdit         | 校验并保存，返回内部完整数据源                                                                 | `(rowKey?: Key) => Promise<[err, dataSource]>`                        |
| saveEditRow      | 校验并保存指定行，返回该行数据                                                                 | `(rowKey: Key) => Promise<[err, rowData]>`                            |
| validateEdit     | 按 scope 校验编辑数据（省略校验全部；指定时需包含 `rowKey`，`columnKey` 可进一步限定到单元格） | `(scope?: { rowKey?, columnKey? }) => Promise<TablePromiseErrorData>` |
| validateAll      | 校验全部编辑单元格                                                                             | `() => Promise<TablePromiseErrorData>`                                |
| clearValidate    | 清空校验错误                                                                                   | `(scope?: { rowKey?, columnKey? }) => void`                           |
| getEditData      | 获取编辑数据                                                                                   | `(rowKey?: Key) => EditableChange[]`                                  |
| clearEdit        | 清空编辑态                                                                                     | `() => void`                                                          |
| addEditRow       | 新增记录并进入编辑态                                                                           | `(record, position?: 'top' \| 'bottom') => boolean`                   |
| removeEditRow    | 从内部数据源删除行，并清除该行单元格的编辑与校验状态                                           | `(rowKey: Key) => boolean`                                            |
| formAction       | 获取表单 action（可操作查询表单）                                                              | `ProFormActionType`                                                   |

### Slots

| 插槽名               | 说明                                                  | 作用域                                                                                       |
| -------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| default              | 表格上方内容，通常放操作按钮                          | -                                                                                            |
| toolbar              | 自定义工具栏                                          | `{ selectedRowKeys, selectedRows, actionsRef, searchParams, onCleanSelected }`               |
| alertActions         | 多选提示操作区                                        | `{ actionsRef, selectedRowKeys, selectedRows, onCleanSelected }`                             |
| alertInfo            | 多选提示信息区                                        | `{ actionsRef, selectedRowKeys, selectedRows, onCleanSelected }`                             |
| expandedRowRender    | 展开行内容                                            | `{ record, index, indent, expanded }`                                                        |
| contextmenuPopup     | 右键菜单内容                                          | `Partial<CellRenderArgs> & { event, isExpand?, hidePopup }`                                  |
| headerCellPopover    | 表头气泡卡片内容                                      | `{ title, column }`                                                                          |
| tooltipTitle         | 单元格 tooltip 内容                                   | `CellRenderArgs`                                                                             |
| emptyText            | 空数据展示                                            | -                                                                                            |
| alert                | 完全自定义选择提示栏                                  | `{ actionsRef, selectedRowKeys, selectedRows, onCleanSelected }`                             |
| summary              | 总结栏，配合 ProTableSummaryRow / ProTableSummaryCell | -                                                                                            |
| bodyCell             | 自定义单元格                                          | `CellRenderArgs`                                                                             |
| headerCell           | 自定义表头单元格                                      | `{ title, column }`                                                                          |
| customFilterDropdown | 自定义筛选菜单                                        | `{ prefixCls, setSelectedKeys, selectedKeys, confirm, clearFilters, filters, column, open }` |
| customFilterIcon     | 自定义筛选图标                                        | `{ filtered, column }`                                                                       |
| menuPopup            | 表头菜单弹层内容                                      | `{ column }`                                                                                 |
| menuIcon             | 表头菜单图标                                          | `{ column, filtered }`                                                                       |
| toolbarActions       | 工具栏操作区                                          | `{ setParams, selectedRowKeys, selectedRows, actionsRef, searchParams, onCleanSelected }`    |
| expandIcon           | 自定义展开图标                                        | `{ prefixCls, expanded, record, expandable, onExpand }`                                      |
| title                | 表格标题                                              | `{ selectedRowKeys, selectedRows, actionsRef, searchParams, onCleanSelected }`               |
| footer               | 表格底部内容                                          | -                                                                                            |
| searchExtra          | 查询区额外操作                                        | `{ setParams, selectedRowKeys, selectedRows, actionsRef, searchParams, onCleanSelected }`    |
| toolbarTop           | 工具栏顶部内容                                        | `{ selectedRowKeys, selectedRows, actionsRef, searchParams, onCleanSelected }`               |
| toolbarBottom        | 工具栏底部内容                                        | `{ selectedRowKeys, selectedRows, actionsRef, searchParams, onCleanSelected }`               |
| rowDragGhost         | 行拖拽跟随内容                                        | `RowDragGhostArg`                                                                            |
| columnDragGhost      | 列拖拽跟随内容                                        | `ColumnDragGhostArg`                                                                         |

---

### Column 配置 (ProTableColumnType)

基于 antdv Table Column 扩展。

| 参数                 | 说明                                                                                                                                                                                                                                                           | 类型                                                                                                               | 默认值   |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------- |
| dataIndex            | 列数据字段名，支持 `a.b.c` 嵌套                                                                                                                                                                                                                                | `string \| number \| readonly (string \| number)[]`                                                                | -        |
| title                | 列标题                                                                                                                                                                                                                                                         | `string \| VNode \| ((column, type) => VNode)`                                                                     | -        |
| key                  | 列唯一标识                                                                                                                                                                                                                                                     | `string`                                                                                                           | -        |
| width                | 列宽度（像素）；显式设置后保持固定，不参与剩余宽度分配，详见「列宽分配规则」                                                                                                                                                                                   | `number`                                                                                                           | -        |
| minWidth             | 最小列宽，拖拽列宽时生效                                                                                                                                                                                                                                       | `number`                                                                                                           | `50`     |
| maxWidth             | 最大列宽，拖拽列宽时生效                                                                                                                                                                                                                                       | `number`                                                                                                           | -        |
| fixed                | 列是否固定                                                                                                                                                                                                                                                     | `'left' \| 'right' \| true`                                                                                        | `false`  |
| align                | 列对齐方式                                                                                                                                                                                                                                                     | `'left' \| 'right' \| 'center'`                                                                                    | `'left'` |
| ellipsis             | 超出宽度自动省略，支持多行                                                                                                                                                                                                                                     | `boolean \| { showTitle?: boolean, line?: number }`                                                                | -        |
| tooltip              | 单元格 tooltip                                                                                                                                                                                                                                                 | `boolean \| CellTooltip`                                                                                           | -        |
| header-tooltip       | 表头提示                                                                                                                                                                                                                                                       | `boolean \| TooltipProps`                                                                                          | -        |
| valueEnum            | 值枚举映射                                                                                                                                                                                                                                                     | `Record<string, ValueEnumType> \| ValueEnumType[] \| ((row) => Record<string, ValueEnumType>)`                     | -        |
| children             | 子列（表头分组）                                                                                                                                                                                                                                               | `ProTableColumnType[]`                                                                                             | -        |
| colSpan              | 表头合并列数                                                                                                                                                                                                                                                   | `number`                                                                                                           | -        |
| hideInTable          | 在表格中隐藏                                                                                                                                                                                                                                                   | `boolean`                                                                                                          | `false`  |
| hideInSearch         | 在查询表单中隐藏                                                                                                                                                                                                                                               | `boolean`                                                                                                          | `false`  |
| sorter               | 排序配置，仅对象形式支持 `directions`（默认 `['asc', 'desc']`）与 `showTooltip`（未设置时回退到表格级 `showSorterTooltip`）；`sorter: true` / `function` 不支持                                                                                                | `boolean \| CompareFn \| { compare?, multiple?, directions?: SortOrder[], showTooltip?: boolean \| TooltipProps }` | -        |
| filters              | 表头筛选配置（旧写法，与 `filter` 互斥）                                                                                                                                                                                                                       | `{ text, value }[]`                                                                                                | -        |
| filter               | 表头过滤配置，支持函数简写（等价于 `{ onFilter: fn }`），配置后 `filters`/`filterMultiple` 等旧属性失效。配置 `filter.field` 可自定义对外输出字段名：单值为一个字段名，区间用 `'start\|end'` 拆成两个；原列 key 保留，别名作为增量输出，全部对外过滤出口生效。 | `boolean \| ((value, record) => boolean) \| FilterConfig`                                                          | -        |
| search               | 搜索表单中为此列单独配置                                                                                                                                                                                                                                       | `ProFormItemType`                                                                                                  | -        |
| fieldType            | 查询表单组件类型                                                                                                                                                                                                                                               | `ProFieldType`                                                                                                     | -        |
| valueType            | 列值的只读展示类型，支持字符串或 `(record, type) => valueType`；只影响展示，不影响搜索和编辑                                                                                                                                                                   | `string \| ((record, type) => string)`                                                                             | -        |
| copy                 | 只读单元格整格点击复制原始值；支持 `boolean` 或 `{ icon?, text? }`；自定义渲染和编辑态不生效                                                                                                                                                                   | `boolean \| { icon?: boolean; text?: string \| (text, record, rowIndex) => string }`                               | `false`  |
| initialValue         | 查询表单项初始值                                                                                                                                                                                                                                               | `any`                                                                                                              | -        |
| customRender         | 自定义渲染单元格（推荐）                                                                                                                                                                                                                                       | `(opt: { value, text, record, index, column, startEdit, stopEdit, saveEdit, isEditing }) => any`                   | -        |
| formItemProps        | 传递给查询表单 Form.Item 的 props                                                                                                                                                                                                                              | `Record<string, any>`                                                                                              | -        |
| fieldProps           | 传递给查询表单控件的 props                                                                                                                                                                                                                                     | `Record<string, any>`                                                                                              | -        |
| editable             | 可编辑单元格配置                                                                                                                                                                                                                                               | `boolean \| EditableColumnConfig`                                                                                  | -        |
| rowDrag              | 该列作为行拖拽手柄列                                                                                                                                                                                                                                           | `boolean`                                                                                                          | -        |
| resizable            | 该列是否可拖拽调整宽度                                                                                                                                                                                                                                         | `boolean`                                                                                                          | -        |
| wrapText             | 该列文本换行                                                                                                                                                                                                                                                   | `boolean`                                                                                                          | -        |
| autoHeight           | 该列启用自动行高，行高随内容自适应（如多行 JSON）                                                                                                                                                                                                              | `boolean`                                                                                                          | `false`  |
| showMenu             | 表头菜单图标，`'hover'` 悬浮才显示                                                                                                                                                                                                                             | `boolean \| 'hover'`                                                                                               | -        |
| renderText           | 渲染前改写文本                                                                                                                                                                                                                                                 | `(text, record, rowIndex, pageIndex) => string \| number`                                                          | -        |
| valueStatus          | 单元格状态色                                                                                                                                                                                                                                                   | `ValueStatus \| ((value, row, valueEnum?) => ValueStatus)`                                                         | -        |
| filterIcon           | 自定义筛选图标                                                                                                                                                                                                                                                 | `(opt: { filtered, column }) => any`                                                                               | -        |
| filterDropdown       | 自定义筛选菜单                                                                                                                                                                                                                                                 | `((props: FilterDropdownProps) => any) \| VNode`                                                                   | -        |
| customFilterDropdown | 使用内置筛选容器 + 自定义内容                                                                                                                                                                                                                                  | `boolean`                                                                                                          | `false`  |
| customCell           | 单元格属性                                                                                                                                                                                                                                                     | `(record, rowIndex, column) => Record<string, any>`                                                                | -        |
| customHeaderCell     | 表头单元格属性                                                                                                                                                                                                                                                 | `(column) => Record<string, any>`                                                                                  | -        |

#### 列宽分配规则

- **未设置 `width` 的叶子列是自动列**：组件按容器宽度计算其宽度，吸收其余固定列之外的全部剩余空间；多个自动列时平均分配，最后一列拿取整余量。可用 `minWidth` / `maxWidth` 限制自动列的范围。
- **显式设置 `width` 的列保持固定宽度**：不会被容器宽度拉伸，也不参与剩余宽度分配。
- **所有列都设置固定 `width` 时**，若宽度之和小于表格容器宽度，表格右侧会留白，组件不会自动把剩余宽度分摊给固定列。此时至少让一列不设 `width`（推荐把名称、地址、备注这类内容列作为自动列），其余列按需固定。
- 是否参与自动分配由列初始化时是否设置 `width` 决定，建议在定义 `columns` 时就确定，不要在运行时动态增删 `width`。

```ts
const columns = [
  { title: 'ID', dataIndex: 'id', width: 80 },
  { title: '名称', dataIndex: 'name', minWidth: 120 }, // 不设 width：自动吸收剩余宽度
  { title: '状态', dataIndex: 'status', width: 100 },
]
```

### 表头过滤配置（filter）

`filter` 支持对象配置与函数简写 `filter: (value, record) => boolean`（等价于 `{ onFilter: fn }`，其他属性取默认值），配置后旧的 `filters` / `filterMultiple` / `onFilter` 不再用于过滤；`filterIcon` / `filterDropdown` 仍可作为自定义表头图标和下拉内容的扩展点，但过滤控件与值以新版 `filter` 配置为准。

| 参数           | 说明                                                                               | 类型                                                                                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fieldType`    | 过滤控件类型，默认从 `valueType` 推导，推导不出默认 `text`                         | `'text' \| 'textarea' \| 'password' \| 'digit' \| 'digitRange' \| 'date' \| 'dateRange' \| 'time' \| 'timeRange' \| 'select' \| 'radioGroup' \| 'checkboxGroup' \| 'switch' \| 'treeSelect' \| 'cascader'` |
| `fieldProps`   | 透传给对应 antd 组件的 props                                                       | `Record<string, any>`                                                                                                                                                                                      |
| `valueEnum`    | 值枚举，用于 `select` / `radioGroup` / `checkboxGroup` / `treeSelect` / `cascader` | `Record<string, ValueEnumType> \| ValueEnumType[] \| ((row) => Record<string, ValueEnumType>)`                                                                                                             |
| `defaultValue` | 默认值                                                                             | `any`                                                                                                                                                                                                      |
| `onFilter`     | 新版 `filter` 配置中的自定义前端过滤函数，每条记录调用一次                         | `(value, record) => boolean`                                                                                                                                                                               |

函数简写示例（等价于对象形式的 `onFilter`，`fieldType` 仍按 `valueType` 推导，其余属性取默认值）：

```ts
{
  dataIndex: 'name',
  title: '姓名',
  filter: (value, record) => record.name.startsWith(value),
}
```

#### filter 简写与选项来源

`filter` 也支持简写为 `true`，仅表示开启表头过滤。此时过滤控件类型仍由 `valueType` 推导（推导不出时默认 `text`），并不会因为是布尔列就固定为 `switch`。选择类控件的选项按以下优先级获取：

1. `filter.valueEnum`
2. `column.valueEnum`
3. `filter.fieldProps.options`（`select` / `radioGroup` / `checkboxGroup` / `cascader`）或 `filter.fieldProps.treeData`（`treeSelect`）

因此 `filter: true, valueType: 'select'` 的下拉选项来自列配置的 `valueEnum`；若未配置 `valueEnum`，下拉列表为空。

```ts
{
  title: '状态',
  dataIndex: 'status',
  valueType: 'select',
  valueEnum: {
    0: { text: '禁用' },
    1: { text: '启用' },
  },
  filter: true,
}
```

#### 默认过滤规则

未提供 `filter.onFilter` 时，根据 `fieldType` 自动匹配：

| fieldType                                                      | 匹配规则                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| `text` / `textarea` / `password` / ...                         | 字符串包含（忽略大小写）                                           |
| `digit`                                                        | 数值相等                                                           |
| `digitRange` / `timeRange`                                     | 值在区间内                                                         |
| `dateRange`                                                    | 按天比较，包含起止边界                                             |
| `date` / `dateWeek` / `dateMonth` / `dateQuarter` / `dateYear` | 同一天 / 同一周 / 同一月 / 同一季度 / 同一年（统一按本地时区解析） |
| `dateTime` / `dateTimeRange`                                   | 时间点相等 / 时间点在区间内                                        |
| `select` / `radioGroup` / `switch`                             | 单值相等                                                           |
| `checkboxGroup` / `treeSelect` / `cascader`                    | 多值包含                                                           |

空值记录（`null` / `undefined` / `''`）不会命中任何默认过滤规则；受控 `filters` 传入空数组（如 `{ status: [] }`）视为清除该列过滤。

#### 示例

```ts
{
  dataIndex: 'status',
  title: '状态',
  valueType: 'select',
  valueEnum: {
    0: { text: '禁用' },
    1: { text: '启用' },
  },
  filter: true,
}
```

```ts
{
  dataIndex: 'age',
  title: '年龄',
  valueType: 'digit',
  filter: true,
}
```

#### 复杂 filter 配置

当需要更精细的控制时，`filter` 可以传入对象，通过 `valueType` 推导控件类型，并配合 `fieldProps`、`defaultValue`、`onFilter` 等实现复杂过滤：

```ts
{
  dataIndex: 'status',
  title: '状态',
  valueType: 'select',
  valueEnum: {
    0: { text: '禁用', value: 0 },
    1: { text: '启用', value: 1 },
  },
  filter: {
    fieldProps: { mode: 'multiple', allowClear: true, placeholder: '请选择状态' },
    // 多选控件的值是数组，默认值也是数组，元素需与选项值类型一致
    defaultValue: [1],
    onFilter: (value, record) => value.includes(record.status),
  },
}
```

> 对象形式的 `valueEnum` 若不指定 `value`，过滤选项的值是对象键（字符串，如 `'1'`），与数字类型的记录字段用 `includes` / `===` 比较会不相等；默认过滤规则按字符串比较，不受影响。

```ts
{
  dataIndex: 'age',
  title: '年龄',
  valueType: 'digit',
  filter: {
    fieldProps: { placeholder: '请输入年龄' },
    defaultValue: 18,
  },
}
```

```ts
{
  dataIndex: 'score',
  title: '分数',
  valueType: 'digit',
  filter: {
    // 需要区间过滤时显式覆盖 fieldType
    fieldType: 'digitRange',
    fieldProps: { placeholder: ['最小值', '最大值'] },
  },
}
```

- `fieldProps`: 透传给对应 antd 组件的 props。`allowClear: true` 会在控件内显示清除按钮，点击后立即清空当前列过滤并生效；`mode: 'multiple'` 开启多选。
- `defaultValue`: 默认过滤值，类型与过滤控件返回值一致。未使用表格级 `v-model:filters` 时生效；受控时请通过表格级 `filters` 设置初始值，不要与 `defaultFilters` 混用。
- `onFilter`: 自定义前端过滤函数，`(value, record) => boolean`，返回 `true` 表示保留该条记录；`value` 为该列当前的过滤值（单值控件为基础类型，区间为 `[start, end]`，多选为数组），每条记录调用一次。未提供时按默认规则匹配。
- 清除过滤：控件内通过 `fieldProps.allowClear` 清除并立即生效；代码中可通过表格级受控 `v-model:filters` 删除对应 `columnKey` 来清除。

#### 受控过滤与排序

通过表格级 `filters` / `sorters` 统一控制过滤和排序状态：

```vue
<ProTable
  :columns="columns"
  :data-source="dataSource"
  :search="false"
  :tool-bar="false"
  v-model:filters="filters"
  v-model:sorters="sorters"
/>
```

- `filters` / `defaultFilters`：`TableFilters = Record<string, ColumnFilterValue>`（对外导出别名 `ProTableFilters`，与 `ProTableSorters` 对称）。新版 `filter` 配置列的 `value` 形态：单值为基础类型，区间为 `[start, end]`，多选为数组；旧版 `filters` 列表列为选中 key 组成的数组（与 antd 一致），清除后为 `[]`；新版 `filter` 配置列清除后为 `null`。兼容旧的 `[value]` / `[[start, end]]` 包裹写法，会自动解包。`request` 的第 3 参 `filters` 与此形态一致。受控值优先：只要传入 `filters`，`defaultFilters` 与列级 `filter.defaultValue` 就全部失效，也不会回写到外部 ref；需要初始值时请初始化 `filters` 本身。
- `sorters` / `defaultSorters`：`Sorters = { [columnKey]: 'asc' | 'desc' }`，键为列 `columnKey`，兼容 `'ascend' | 'descend'` 输入；输出格式与 `update:sorters` 一致。
- 存在初始过滤/排序值（受控 `filters` / `sorters` 或非受控默认值）时视为数据变化：触发一次 `onChange`（`extra.action === 'init'`），后端模式首次 `request` 携带归一化后的值；`onFiltersChange` / `onSortersChange` 不因初始化触发。

日期时间类过滤值（`date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 等）对外统一按 `dateFormatter` 格式化，不再输出 dayjs 对象：默认 `'string'` 按列 `valueType` 选格式（`time` → `HH:mm:ss`，`dateTime` → `YYYY-MM-DD HH:mm:ss`，其余 → `YYYY-MM-DD`）；`'number'` 输出时间戳；`false` 保持原始值（显式不格式化）；函数形式由 `fn(dayjsValue, valueType, record, column)` 自定义。区间值 `[start, end]` 的每个元素分别转换。该规则作用于 `v-model:filters` / `update:filters`、`onFiltersChange`、`change` 第 2 参、`request` 第 3 参 `filters`；内部过滤匹配仍使用原始 dayjs 值，不受影响。旧版 `filters` 列表（key 数组）不受影响。

`ColumnFilterValue` 形态：`FilterKey = any[] | null`（旧版 key 数组 / 未过滤）、`string | number | boolean | object`（新版单值、区间 / 多选数组、日期原始值）。

**多列排序（方案 2）**：只有给列配置了 `sorter.multiple`（数字优先级）才允许多列排序。未配置 `sorter.multiple` 的列，即使在受控 `sorters` 中填入多个列，也**只生效第一个有排序的列**，其余被忽略。该规则同时适用于受控（`sorters`）与非受控（`defaultSorters`），用户点击与外部设置均遵循。

示例中隐藏了查询表单与工具栏，仅展示表格级受控能力。

### 只读展示类型（valueType）

`valueType` 只控制只读单元格展示，支持字符串或 `(record, type) => valueType`；不影响搜索和编辑。搜索使用 `fieldType` / `fieldProps`，编辑使用 `editable.fieldType` / `editable.component` / `editable.fieldProps`。

| 分类       | 支持的 valueType                                                                                        | 展示                                                                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 文本与数值 | `text`、`textarea`、`password`、`digit`、`digitRange`、`percent`、`second`、`money`、`code`、`jsonCode` | 文本、掩码、千分位数字、区间、百分比、可读时长、¥ 金额、行内/块级代码                                                                                                                                       |
| 选择类     | `select`、`radioGroup`、`checkboxGroup`、`switch`                                                       | valueEnum 文本反查、`是/否`                                                                                                                                                                                 |
| 树与级联   | `treeSelect`、`cascader`                                                                                | `treeSelect` 递归反查 `valueEnum` / `editable.fieldProps.treeData` 中的树节点文本，`children` 支持嵌套；`cascader` 反查数组 valueEnum 的级联路径，例如 `广州 / 天河`                                        |
| 日期时间   | `date`、`dateRange`、`dateTime`、`dateTimeRange`、`time`、`timeRange`、`fromNow`                        | 内置 `YYYY-MM-DD` / `YYYY-MM-DD HH:mm:ss` / `HH:mm:ss` 格式及区间；`fromNow` 显示相对时间如 `3分钟前`；接受 dayjs、`string`、`Date`、`number` 输入                                                          |
| 展示型     | `color`、`index`、`indexBorder`、`avatar`、`image`、`progress`、`rate`、`slider`                        | 18×18 色块 + 色值、行序号（跨页连续，不需要 `dataIndex`）、浅蓝 pill 序号（跨页连续，不需要 `dataIndex`）、头像、antdv `Image`（hover 只显示眼睛图标）、进度条、紧凑只读星级（支持半星）、只读进度条 + 数值 |

### valueType 与编辑、搜索的映射

`valueType` 只决定只读展示，但编辑态和搜索表单**默认**会从 `valueType` 推导出对应的编辑器。显式指定 `editable.fieldType` 或 `search.fieldType` 时，推导值会被覆盖。

| valueType               | 只读展示                                  | 可编辑表格 editable.fieldType | 搜索表单 search.fieldType | 备注                                     |
| ----------------------- | ----------------------------------------- | ----------------------------- | ------------------------- | ---------------------------------------- |
| `text`                  | 原样展示                                  | `text`                        | `text`                    | 默认值                                   |
| `textarea`              | 原样展示                                  | `textarea`                    | `text`                    | 搜索无 textarea，回退 text               |
| `password`              | 固定掩码                                  | `password`                    | `text`                    | 搜索无 password，回退 text               |
| `digit`                 | 数字千分位                                | `digit`                       | `digit`                   |                                          |
| `digitRange`            | 数字区间                                  | `text`                        | `digitRange`              | 可编辑表格无区间编辑器，回退 text        |
| `percent`               | 小数转百分比                              | `digit`                       | `digit`                   | 编辑和搜索按 digit 处理                  |
| `second`                | 秒数转可读时长                            | `digit`                       | `digit`                   | 编辑和搜索按 digit 处理                  |
| `money`                 | ¥ 千分位金额                              | `digit`                       | `digit`                   | 编辑和搜索按 digit 处理                  |
| `code`                  | 行内代码样式                              | `text`                        | `text`                    | 无对应编辑器                             |
| `jsonCode`              | 块级代码样式                              | `text`                        | `text`                    | 无对应编辑器                             |
| `select`                | valueEnum 反查文本                        | `select`                      | `select`                  | 需要 valueEnum                           |
| `radioGroup`            | valueEnum 反查文本                        | `radioGroup`                  | `select`                  | 搜索无 radioGroup，回退 select           |
| `checkboxGroup`         | valueEnum 反查文本                        | `checkboxGroup`               | `select`                  | 搜索无 checkboxGroup，回退 select        |
| `switch`                | 是 / 否                                   | `switch`                      | `switch`                  |                                          |
| `treeSelect`            | 递归反查树节点文本                        | `treeSelect`                  | `treeSelect`              | 数据源支持 children / options / treeData |
| `cascader`              | 反查级联路径                              | `cascader`                    | `cascader`                | 数据源支持 children / options            |
| `date`                  | YYYY-MM-DD                                | `date`                        | `date`                    |                                          |
| `dateRange`             | YYYY-MM-DD ~ YYYY-MM-DD                   | `dateRange`                   | `dateRange`               |                                          |
| `dateTime`              | YYYY-MM-DD HH:mm:ss                       | `date`                        | `date`                    | 无独立日期时间编辑器，回退 date          |
| `dateTimeRange`         | YYYY-MM-DD HH:mm:ss ~ YYYY-MM-DD HH:mm:ss | `dateRange`                   | `dateRange`               | 无独立区间编辑器，回退 dateRange         |
| `fromNow`               | 相对时间                                  | `date`                        | `date`                    | 编辑/搜索回退 date                       |
| `time`                  | HH:mm:ss                                  | `time`                        | `time`                    |                                          |
| `timeRange`             | HH:mm:ss ~ HH:mm:ss                       | `timeRange`                   | `timeRange`               |                                          |
| `color`                 | 色块 + 色值                               | `color`                       | `text`                    | 搜索无 color，回退 text                  |
| `rate`                  | 只读星级                                  | `rate`                        | `rate`                    |                                          |
| `slider`                | 只读进度条 + 数值                         | `slider`                      | `slider`                  |                                          |
| `index` / `indexBorder` | 行序号                                    | `text`                        | `text`                    | 展示型，通常不参与编辑/搜索              |
| `avatar` / `image`      | 头像 / 图片                               | `text`                        | `text`                    | 展示型，通常不参与编辑/搜索              |
| `progress`              | 进度条                                    | `text`                        | `text`                    | 展示型，通常不参与编辑/搜索              |

说明：

- 推导出的 fieldType 是默认值；`editable.fieldType` 或 `search.fieldType` 显式存在时**优先使用**。
- 对于搜索表单，若 `valueType` 无对应表单组件，推导结果为 undefined，搜索表单会回退为 text 输入框；这类展示型列建议配合 `hideInSearch: true` 使用。
- 可编辑表格中，若 `valueType` 无对应编辑器，编辑单元格会回退为 text 输入框。

`fromNow` 相对时间、`money` 货币符号与千分位、`digit` / `digitRange` 数字格式，以及 `switch` 的“是/否”、`second` 的“秒/分/小时”均跟随 `ProConfigProvider` 的 `locale` / `intl`：相对时间用 `Intl.RelativeTimeFormat`，货币符号取 `intl.moneySymbol`，其余文案取 `valueType.*` 语言包；未配置时默认 `zh-CN`。

```vue
// 最简写法：只写 valueType，编辑和搜索自动推导 { title: '状态', dataIndex: 'status', valueType:
'select', valueEnum: StatusValueEnum, } // 覆盖编辑/搜索组件 { title: '完成率', dataIndex:
'percent', valueType: 'percent', editable: { fieldType: 'digit' }, // 编辑时按数字输入 search: {
fieldType: 'digit' }, // 搜索时按数字输入 }
```

本轮视觉优化不改单元格左右 padding；星级尺寸与外边距收紧只作用于 valueType 的只读星级展示。

列顶层 `fieldProps` 仅用于查询表单，不参与只读展示；`editable.fieldProps` 仅作用于编辑态。`valueEnum` 的 `status` / `color` 仍用于 Badge/Tag。`bodyCell` 插槽和 `customRender.children` 优先于 `valueType`，`renderText` 返回值会继续交给 `valueType` 格式化。

`index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽和 `customRender.children` 仍然优先。分页时使用跨页连续序号，无分页时等同于页内序号。

无显式 `key` 且 `dataIndex` 重复的列会自动生成唯一列标识（`dataIndex` + 列索引），无需强制指定 `key`。若需要稳定的持久化配置（列宽、显隐、排序），仍推荐显式指定 `key`。`index` / `indexBorder` 不需要 `dataIndex`。

```vue
{ title: '创建时间', dataIndex: 'createdAt', valueType: 'date', }, { title: '完成率', dataIndex:
'percent', valueType: 'percent', }, { title: '动态类型', dataIndex: 'value', valueType: (record) =>
(record.kind === 'percent' ? 'percent' : 'text'), },
```

### 日期格式化

`dateFormatter` 用于在只读展示层统一控制 `date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 的展示格式，同时决定日期类过滤值对外输出的格式（见「受控过滤与排序」），`fromNow` 始终展示相对时间不受影响；不影响搜索表单提交和编辑态行为。

支持三个层级配置，优先级从高到低为：

```
column.dateFormatter
  > ProTable.dateFormatter
  > ProConfigProvider.table.dateFormatter
  > 'string'
```

| 层级   | 配置位置                                | 说明                         |
| ------ | --------------------------------------- | ---------------------------- |
| 列级   | `column.dateFormatter`                  | 优先级最高，仅对当前列生效   |
| 表格级 | `ProTable.dateFormatter`                | 对当前表格所有日期时间列生效 |
| 全局   | `ProConfigProvider.table.dateFormatter` | 全局默认值，优先级最低       |

`dateFormatter` 类型：

```ts
type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | ((value: dayjs.Dayjs, valueType: string, record?: any, column?: any) => string | number)
```

不同取值的行为：

| `dateFormatter` | 展示结果                                                                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'string'`      | 默认字符串格式：`date` / `dateRange` 显示为 `YYYY-MM-DD`，`dateTime` / `dateTimeRange` 显示为 `YYYY-MM-DD HH:mm:ss`，`time` / `timeRange` 显示为 `HH:mm:ss` |
| `'number'`      | 输出时间戳，等价于 `dayjs(value).valueOf()`                                                                                                                 |
| `false`         | 不转换，原样返回原始值                                                                                                                                      |
| `function`      | 对每个有效日期调用 `fn(dayjsValue, valueType, record, column)`，返回自定义字符串或数字                                                                      |

对于 `dateRange` / `dateTimeRange` / `timeRange`，函数会逐元素应用，最终用 `~` 拼接；`'string'` / `'number'` / `false` 同样会对每个元素生效。`dateFormatter` 作用于 `date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 的只读单元格及日期类过滤值的对外输出，`fromNow` 不受影响；`customRender`、`bodyCell` 插槽和 `renderText` 优先级高于 `valueType`，因此不会受 `dateFormatter` 影响。`copy` 行为仍按原始值序列化，不受 `dateFormatter` 影响。

完整示例：`docs/examples/table/date-formatter.vue`。

### 一键复制

列配置 `copy: true` 后，只读单元格整格点击即可复制原始单元格值。复制内容由原始值序列化得到：字符串原样复制，数字/布尔值转为字符串，dayjs 按 `YYYY-MM-DD HH:mm:ss` 格式化，数组/对象用 `JSON.stringify`。`date`/`time` 也支持 `string`/`Date`/`number` 输入。

`copy` 也支持对象配置：

- `icon?: boolean`：为 `true` 时在文本后显示复制图标，点击图标复制；为 `false` 或未设置时保持整格点击复制。
- `text?: string | (text, record, rowIndex) => string`：自定义复制内容。传入字符串则直接复制该字符串；传入函数时接收单元格原始值、行记录、行索引，返回要复制的字符串。

`renderText` 只影响展示，不影响复制内容。`bodyCell` 插槽、`customRender.children`、编辑态和内建序号列不会启用复制。

图标复制可与单元格省略、自动换行、`tooltip` 组合使用，复制图标始终紧跟文本：单行省略时显示在省略号右侧且不被省略隐藏；多行省略（`ellipsis: { line: 2 }`）时显示在最后一行省略号右侧；自动换行（`wrapText: true`）时显示在最后一行右侧，不会被挤到单独一行；两者都与最后一行文字垂直居中对齐；与 `column.tooltip` 同用时，文本被截断后只弹出一个提示，完整内容下方显示“点击图标复制”，点击后原位显示“已复制到剪切板”；文本未被截断时，仍只在悬停复制图标时显示“点击复制”。整格点击复制不在单元格内插入额外元素，不影响省略和换行。示例：`docs/examples/table/copy.vue`、`docs/examples/table/copy-ellipsis.vue`。

```vue
{ title: '邮箱', dataIndex: 'email', copy: true } { title: '链接', dataIndex: 'url', copy: { icon:
true, text: (text) => text?.replace(/^https?:\/\//, '') } }
```

## 全局配置

ProTable 可通过 `ProConfigProvider.table` 统一配置边框、行 key、列拖拽、列宽调整、工具栏和分页。组件 props 优先级更高。

注意 `pagination.fieldNames` 会改变 `request` 收到的分页参数名。完整说明见 `docs/component/config-provider.md#table`。
