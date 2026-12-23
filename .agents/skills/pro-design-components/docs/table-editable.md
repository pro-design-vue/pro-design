## ProTable - 可编辑表格

完整说明与在线演示见根目录 `docs/component/table-editable.md`。本文件是 API 速查；三处文档（官方 + 两份 skill）需保持一致。

可编辑表格统一使用 `editable`。表格级 `editable: boolean | TableEditableConfig` 描述模式、编辑行与保存行为；列级 `editable: boolean | EditableColumnConfig` 描述单元格编辑器。列级 `true` 使用默认编辑器（结合 `valueType` 自动推断）。内置编辑器优先用 `fieldType`（19 种，见下表），未指定时按 `valueType`（如 `select`、`date`、`switch`）自动推断；只有自定义组件或按行动态选择编辑器时才用 `component`（组件或 `(context) => Component`），其优先级最高，存在时忽略 `fieldType`。cell 模式校验通过后立即写回内部数据；row 模式保存在内部编辑缓存，调用 `saveEdit()` 成功后写回。**自定义编辑器的示例导航**：自定义组件怎么定义（`value` / `update:value` / `change` 契约、`expose focus()`）看 `docs/examples/table/editable-custom-component.vue` 的 `ScoreEditor`；按行动态选编辑器看同文件的 `dynamicEditor` 或 `docs/examples/table/editable-column-advanced.vue` 的 `value` 列；列级 `component`/`fieldProps`/`rules` 函数形式与值转换、联动看 `editable-column-advanced.vue`。契约表与最小实现见 `docs/component/table-editable.md`「自定义编辑器组件」。

### 表格级 editable 配置

| 属性             | 说明                                                                                     | 类型                                                                                           | 默认值      |
| ---------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------- |
| mode             | 编辑模式                                                                                 | `'cell' \| 'row'`                                                                              | `'cell'`    |
| trigger          | 单元格编辑触发事件                                                                       | `'click' \| 'dblclick'`                                                                        | `'click'`   |
| editErrorDisplay | 校验错误展示方式                                                                         | `'inline' \| 'tooltip'`                                                                        | `'tooltip'` |
| singleActive     | cell 模式下同时只激活一个单元格，校验失败保持编辑态；覆盖 defaultEdit，keepEdit 列仍常驻 | `boolean`                                                                                      | `false`     |
| editKeys         | 行编辑模式下处于编辑态的行 key（受控）                                                   | `Key[]`                                                                                        | `[]`        |
| defaultEditKeys  | 非受控模式下的初始编辑行                                                                 | `Key[]`                                                                                        | `[]`        |
| onlyOne          | 行编辑模式下同时只允许一行处于编辑态，新增/切换会被阻止                                  | `boolean`                                                                                      | `false`     |
| onOnlyOneReject  | `onlyOne` 阻止编辑时触发                                                                 | `(keys: Key[]) => void`                                                                        | -           |
| onChange         | 编辑行变化时触发                                                                         | `(keys: Key[]) => void`                                                                        | -           |
| onSave           | 校验通过后触发，返回 `false` / `{ success: false }` 中止写回；按行调用                   | `(record, changes: EditableChange[]) => void \| boolean \| EditableSaveResult \| Promise<any>` | -           |
| onCancel         | 取消编辑时触发                                                                           | `(keys: Key[]) => void`                                                                        | -           |
| onValidate       | 校验完成后触发                                                                           | `(result: TablePromiseErrorData) => void`                                                      | -           |

回调触发时机：`onChange` 在行进入/退出编辑、保存写回、`clearEdit()` 时触发（外部改 `editKeys` 不触发）；`onCancel` 只在 row 模式 `stopEdit(rowKey)` 且该行确实在编辑态时触发，cell 模式退出和 `clearEdit()` 不触发；`onOnlyOneReject` 在 `onlyOne` 阻止编辑时触发，未配置时显示默认提示。`onlyOne: true` 会截断初始编辑行只保留第一个。传了 `editKeys` 时以受控值为准，否则用 `defaultEditKeys` 作初始值。

### 列级 editable 配置

| 属性             | 说明                                                                                                                                                                                                                                                 | 类型                                    | 默认值  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------- |
| component        | 自定义编辑器，用于自定义组件/按行动态选组件；优先级最高，存在时忽略 fieldType                                                                                                                                                                        | `Component \| (context) => Component`   | -       |
| fieldType        | 编辑器类型：`text`、`digit`、`textarea`、`password`、`select`、`treeSelect`、`cascader`、`autoComplete`、`checkbox`、`checkboxGroup`、`radioGroup`、`switch`、`slider`、`rate`、`color`、`date`、`dateRange`、`time`、`timeRange`（支持 kebab-case） | `EditableFieldType`                     | `text`  |
| trigger          | 进入编辑态的触发事件，覆盖表格级配置                                                                                                                                                                                                                 | `'click' \| 'dblclick'` 或数组          | -       |
| defaultEdit      | 单元格默认进入编辑态，仅在单元格模式生效，支持按行数据判断                                                                                                                                                                                           | `boolean \| (context) => boolean`       | `false` |
| keepEdit         | 始终保持编辑态                                                                                                                                                                                                                                       | `boolean`                               | `false` |
| editable         | 按单元格判断是否可编辑                                                                                                                                                                                                                               | `(context) => boolean`                  | -       |
| fieldProps       | 透传给编辑组件的属性，支持函数形式                                                                                                                                                                                                                   | `object \| (context) => object`         | -       |
| onChange         | 编辑值变化回调，`rest` 最后一项为 `context`；`fieldProps.onChange` 优先                                                                                                                                                                              | `(value, ...rest) => void`              | -       |
| rules            | 校验规则                                                                                                                                                                                                                                             | `EditRule[] \| (context) => EditRule[]` | -       |
| onEdited         | 编辑器卸载时触发                                                                                                                                                                                                                                     | `(context) => void`                     | -       |
| request          | 异步加载编辑组件选项                                                                                                                                                                                                                                 | `(params) => Promise<Option[]>`         | -       |
| dependencies     | 选项联动依赖字段，自动注入 `request` 参数                                                                                                                                                                                                            | `DataIndex[]`                           | -       |
| inlineError      | 已废弃且不生效，请改用 `editErrorDisplay`                                                                                                                                                                                                            | `boolean`                               | `false` |
| required         | 表头是否显示必填星号，`false` 优先于 rules                                                                                                                                                                                                           | `boolean`                               | -       |
| editErrorDisplay | 校验错误展示方式，覆盖表格级配置                                                                                                                                                                                                                     | `'inline' \| 'tooltip'`                 | -       |
| valueGetter      | 自定义读取单元格值                                                                                                                                                                                                                                   | `(context) => any`                      | -       |
| valueSetter      | 自定义写回单元格值（需显式调用 `updateValue` / `setFieldValue` / `updateRecord`）                                                                                                                                                                    | `(context) => boolean \| Promise<any>`  | -       |

### 编辑上下文 context

`fieldProps`、`rules`、`defaultEdit`、`editable` 的函数形式以及 `onChange`（rest 最后一项）、`onEdited`、`valueGetter`、`valueSetter` 共用同一个 context：`{ value, record, recordIndexs, column, updateValue, updateRecord, setFieldValue }`。`updateRecord(patch)` 与 `setFieldValue(dataIndex, value)` 只修改编辑态行，不递归触发 `onChange`。

`editable.component` 是自定义编辑器入口，优先级高于 `fieldType`。自定义组件契约：prop `value` / `options` / `loading` / `status`，event `update:value`（同步值）/ `change`（触发表格校验与提交，仅 `update:value` 不会提交），可选 expose `focus()`（供单元格自动聚焦）。`valueGetter` 返回 `undefined` 时回退原值；`valueSetter` 会被等待但返回值被忽略，需显式 `updateValue` / `setFieldValue` / `updateRecord`。`request` 带 200ms 防抖，相同参数（含 `rowKey`）结果缓存复用，上限 100 条，失败结果会被移除。

可编辑列支持 antd 表单控件：Input/Password/TextArea、InputNumber、Select、TreeSelect、Cascader、AutoComplete、Checkbox/CheckboxGroup、RadioGroup、Switch、Slider、Rate、Color、DatePicker/RangePicker、TimePicker/TimeRangePicker。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker 默认开启 `allowClear`，可在 `editable.fieldProps` 中传 `allowClear: false` 覆盖。默认 placeholder 与 Form 一致：输入类「请输入」、选择类「请选择」、区间类 `['请选择', '请选择']`，均走国际化，可在 `editable.fieldProps` 中传 `placeholder` 覆盖。选择类组件遇到空字符串时按未选择处理（传给组件的值为 `undefined`），placeholder 正常显示。配置列的 `valueEnum` 后，普通渲染展示对应文本，编辑时自动作为选项来源；优先级为 `request 结果 > fieldProps.options > valueEnum`，显式 `options: []` 不回退。普通渲染数组以 `、` 连接，boolean 显示「是/否」，dayjs 显示格式化字符串（`customRender` 仍优先）。Switch/Checkbox/CheckboxGroup/RadioGroup/Rate 点击后保持编辑态，只在切换其他单元格时退出。日期时间值必须与编辑器 `format` 匹配：`valueType: 'dateTime'` 推断为 `fieldType: 'date'`（默认 `YYYY-MM-DD`），带时间的数据须显式传 `editable.fieldProps.format: 'YYYY-MM-DD HH:mm:ss'`，否则 antd DatePicker 会因收到原始字符串报 `date.locale is not a function`。

### 校验与错误展示

`editable.editErrorDisplay` 支持 `inline`（错误文本显示在单元格右侧，不撑高行高）和 `tooltip`（红色三角 + 提示），默认 `tooltip`；列级可覆盖表格级，表格级可覆盖 ConfigProvider 的 `table.editErrorDisplay`。列级 `editable.required` 控制表头必填星号，`false` 优先于静态 `rules.required`。`EditRule` 支持 `required`、`message`、`type`、`number`、`boolean`、`enum`、`len`、`min`、`max`、`pattern`、`whitespace`、`idcard`、`telnumber`、`validator`。校验结果 `TablePromiseErrorData` 为 `{ errors, errorMap, data? }`。值与原值相同且原值非空、非必填空值（空数组且 `min > 0` 仍会校验）会跳过校验；中文按 2 字符计长。`inlineError` 已废弃不生效。

### 事件与插槽

`data-change` / `update:dataSource` 参数均为 `(dataSource: DefaultRecordType[])`，内部数据变化后触发，支持 `v-model:dataSource`。`customRender` 和 `bodyCell` 参数包含 `startEdit`、`stopEdit`、`saveEdit`、布尔值 `isEditing`、布尔值 `saving`；`isEditing` 表示当前单元格或行处于编辑态，`saving` 表示当前行正在等待 `onSave` 异步结果。`startEditRow` 仅适用于已有行，新增行用 `addEditRow`。

### 实例方法

常用实例方法：`startEdit(rowKey, columnKey?)`、`stopEdit(rowKey, columnKey?)`、`startEditRow(rowKey)`、`stopEditRow(rowKey)`、`saveEdit(rowKey?)`、`saveEditRow(rowKey)`、`validateEdit(scope?)`、`validateAll()`、`clearValidate(scope?)`、`getEditData(rowKey?)`、`clearEdit()`、`addEditRow(record, position?)`、`removeEditRow(rowKey)`。其中 `getEditData` 返回编辑缓存字段（默认全部），`validateEdit` 的 `columnKey` 必须配合 `rowKey`，`saveEditRow` 仅在 row 模式校验并调用 `onSave`（非 row 模式直接返回当前行）。

`saveEdit` / `saveEditRow` 返回 Promise，等待 `editable.onSave` 的异步结果完成后再写回。`saveEdit` 返回 `[err, dataSource]`，`saveEditRow` 返回 `[err, rowData]`；错误 `EditableSaveError` 类型为 `validate`（校验失败）、`save`（保存失败）、`row`（行不存在）。`onSave(record, changes)` 的第一个参数始终是当前保存行对象，可直接提交后端；第二个参数是该行实际变更字段数组，每项含 `rowKey`、`columnKey`、`value`、`record`、`originRecord`（`EditableChange`）。批量保存多行时按行依次调用 `onSave`，每次只传入当前行及其变更字段。保存期间每行维护 `saving` 状态，可通过 `customRender` / `bodyCell` 的布尔参数 `saving` 设置按钮 loading，无需在表格外维护。

`addEditRow(record)` 会同时写入内部 `rawData` 并 emit `update:dataSource`，调用方只需监听 `@update:data-source` 同步数据，不要手动先 push `dataSource`（会导致重复插入）。组件内部会在下一 tick 自动重新进入编辑态。`removeEditRow(rowKey)` 从内部数据源删除行并清除该行的编辑与校验状态。`singleActive` 下父组件通过 `v-model:data-source` 回写同一个数组引用不会清空编辑态，传入新数组引用（重新请求、拷贝）会触发 `clearEdit()`。

### Form.Item 校验

表格不作为 Form 受控字段。通过 `createProTableValidator(tableRef)` 生成 `Form.Item` 的 `validator`：

```ts
import { createProTableValidator } from 'pro-design-vue'

const rules = [{ validator: createProTableValidator(tableRef) }]

const onFinish = async () => {
  const result = await tableRef.value?.saveEdit()
  if (!result) return
  const [err, data] = result
  if (err) return
  // 提交 data
}
```

若希望可编辑表格直接作为表单项（主表单 + 明细表格），使用 `ProForm` 的 `fieldType: 'editableTable'`（`ProFieldType.EDITABLE_TABLE`）。表单项的值就是行数据数组，单元格编辑、增删行实时同步给表单，提交、重置、只读、禁用均由 `ProForm` 统一管理，无需再调用 `saveEdit()`。支持 `fieldProps.columns`、`rowKey`、`creatorRecord`、`creatorButtonProps`、`deleteButtonProps`、`max`、`min`，详见根目录 `docs/component/form.md` 的「可编辑表格」章节。

### 示例清单

官方 `docs/component/table-editable.md` 中的在线演示均来自 `docs/examples/`，按覆盖场景：

| 示例文件                             | 覆盖场景                                                                                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `table/editable.vue`                 | 整行编辑、`onlyOne`、`onSave` 异步、`customRender` 的 `isEditing` / `saving`                                                                        |
| `table/cell-editable.vue`            | 单元格编辑、`defaultEdit` 函数形式、`validateEdit` / `saveEdit`                                                                                     |
| `form/editable-components.vue`       | 18 种 antd 编辑器、`required`、`validateAll` / `clearValidate` / `addEditRow` / `removeEditRow`                                                     |
| `table/editable-single-active.vue`   | `singleActive`、`keepEdit`、`valueType` 自动推断、`editErrorDisplay`                                                                                |
| `table/editable-dependencies.vue`    | `dependencies` / `request` 联动选项与请求日志                                                                                                       |
| `table/editable-lifecycle.vue`       | 受控 `editKeys` / `defaultEditKeys`、`onChange` / `onCancel` / `onOnlyOneReject` / `onValidate` / `onSave` 失败、`data-change`                      |
| `table/editable-column-advanced.vue` | `component` / `fieldProps` / `rules` 函数形式、`editable` 函数、`onEdited`、`valueGetter` / `valueSetter`、`setFieldValue`、列级 `editErrorDisplay` |
| `table/editable-field-types.vue`     | 19 种 `fieldType`（含 `color`）、kebab-case、非法值回退、`valueType` 推断、`format` / `allowClear`                                                  |
| `table/editable-validation.vue`      | `whitespace` / `enum` / `len` / `telnumber` / `idcard` / 异步 `validator` / `type: 'warning'`、`errors` / `errorMap`                                |
| `table/editable-instance-api.vue`    | 全部实例方法、`[err, data]` 返回、`EditableSaveError` 三类                                                                                          |
| `form/editable-form-validator.vue`   | `createProTableValidator` + `Form.Item` 校验、`finishFailed` 读取错误对象                                                                           |

`docs/examples/form/editable-table.vue` 演示 `ProForm` 的 `fieldType: 'editableTable'`，被 `docs/component/form.md` 引用。新增示例由 `play/src/router/componentRoutes.ts` 的 `import.meta.glob` 自动注册路由，无需手动配置。
