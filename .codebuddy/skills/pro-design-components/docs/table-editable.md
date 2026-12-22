## ProTable - 可编辑表格

可编辑表格完整说明与演示见根目录 `docs/component/table-editable.md`。

可编辑表格统一使用 `editable`。列级 `editable` 描述单元格编辑器，表格级 `editable` 描述编辑模式、编辑行与保存行为。列级 `editable` 支持 `boolean` 简写，也可用 `fieldType` 选择内置编辑器；`component` 是自定义编辑器入口，优先级最高。当列配置了 `valueType` 且未指定 `editable.component` / `editable.fieldType` 时，表格会自动按 `valueType` 选择对应的内置编辑器，例如 `valueType: 'select'` 使用 Select、`valueType: 'date'` 使用 DatePicker。

| 配置              | 说明           | 关键字段                                                                                                                     |
| ----------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `column.editable` | 单元格编辑配置 | `component`、`fieldType`、`fieldProps`、`onChange`、`trigger`、`defaultEdit`、`keepEdit`、`rules`、`request`、`dependencies` |
| `editable`        | 表格编辑配置   | `mode: cell/row`、`trigger`、`editKeys`、`editErrorDisplay`、`singleActive`、`onChange`、`onSave`                            |

常用实例方法：`startEdit()`、`stopEdit()`、`startEditRow()`、`stopEditRow()`、`saveEdit()`、`saveEditRow()`、`validateEdit()`、`validateAll()`、`clearValidate()`、`getEditData()`、`clearEdit()`、`addEditRow()`、`removeEditRow()`。`customRender` / `bodyCell` 参数中的 `isEditing`、`saving` 是布尔值，可分别用于按编辑态、保存中状态渲染按钮；`startEditRow` 仅适用于已有行，新增行用 `addEditRow`。cell 模式校验通过后立即写回内部数据，row 模式保存时写回；父级通过 `v-model:data-source` 回写同一个数组引用不会清空编辑态，传入新数组引用会清空。

`saveEdit` / `saveEditRow` 返回 Promise，会等待 `editable.onSave` 的异步结果完成后再写回。`onSave(record, changes)` 的第一个参数始终是当前保存行对象，可直接提交后端；第二个参数是该行实际变更字段数组，每项含 `rowKey`、`columnKey`、`value`、`record`、`originRecord`。批量保存多行时，会按行依次调用 `onSave`，每次只传入当前行及其变更字段。保存期间每行会维护 `saving` 状态，可通过 `customRender` / `bodyCell` 的布尔参数 `saving` 给当前行按钮设置 loading，无需在表格外按行维护 loading。

### 列级 editable 配置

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

### Form.Item 校验

表格不作为 Form 受控字段。通过 `createProTableValidator(tableRef)` 生成 `Form.Item` 的 `validator`：

```ts
import { createProTableValidator } from 'pro-design-vue'

const rules = [{ validator: createProTableValidator(tableRef) }]
```
