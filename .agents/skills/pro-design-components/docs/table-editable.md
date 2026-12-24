## ProTable - 可编辑表格

完整说明与在线演示见根目录 `docs/component/table-editable.md`。本文件是 API 速查；三处文档（官方 + 两份 skill）需保持一致。

可编辑表格统一使用 `editable`。表格级 `editable: boolean | TableEditableConfig` 描述模式、编辑行与保存行为；列级 `editable: boolean | EditableColumnConfig` 描述单元格编辑器。列级 `true` 使用默认编辑器（结合 `valueType` 自动推断）。内置编辑器**优先用 `valueType`**（如 `select`、`date`、`switch`，20 种均支持，自动推断只读展示与编辑组件），仅当编辑与展示不同或需显式指定编辑器时再传 `fieldType`（20 种，见下表）；只有自定义组件或按行动态选择编辑器时才用 `component`（组件或 `(context) => Component`），其优先级最高，存在时忽略 `fieldType`。cell 模式校验通过后立即写回内部数据；row 模式保存在内部编辑缓存，调用 `saveEdit()` 成功后写回。**自定义编辑器的示例导航**：自定义组件怎么定义（`value` / `update:value` / `change` 契约、`expose focus()`）看 `docs/examples/table/editable-custom-component.vue` 的 `ScoreEditor`；自定义组件带多个弹层（`expose getPopupElement()` / `isPopupOpen()`）看同文件的 `PopupSelectEditor`；按行动态选编辑器看同文件的 `dynamicEditor` 或 `docs/examples/table/editable-column-advanced.vue` 的 `value` 列；列级 `component`/`fieldProps`/`rules` 函数形式与值转换、联动看 `editable-column-advanced.vue`。契约表与最小实现见 `docs/component/table-editable.md`「自定义编辑器组件」。

### 表格级 editable 配置

| 属性             | 说明                                                                                                      | 类型                                                                                           | 默认值      |
| ---------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------- |
| mode             | 编辑模式                                                                                                  | `'cell' \| 'row'`                                                                              | `'cell'`    |
| trigger          | 单元格编辑触发事件                                                                                        | `'click' \| 'dblclick'`                                                                        | `'click'`   |
| editErrorDisplay | 校验错误展示方式                                                                                          | `'inline' \| 'tooltip'`                                                                        | `'tooltip'` |
| editMode         | cell 模式下编辑态呈现方式：`'active'` 点击激活、失焦退出；`'always'` 全部常驻编辑；列级 `keepEdit` 可覆盖 | `'active' \| 'always'`                                                                         | `'active'`  |
| editKeys         | 行编辑模式下处于编辑态的行 key（受控）                                                                    | `Key[]`                                                                                        | `[]`        |
| defaultEditKeys  | 非受控模式下的初始编辑行                                                                                  | `Key[]`                                                                                        | `[]`        |
| onlyOne          | 行编辑模式下同时只允许一行处于编辑态，新增/切换会被阻止                                                   | `boolean`                                                                                      | `false`     |
| onOnlyOneReject  | `onlyOne` 阻止编辑时触发                                                                                  | `(keys: Key[]) => void`                                                                        | -           |
| onChange         | 编辑行变化时触发                                                                                          | `(keys: Key[]) => void`                                                                        | -           |
| onSave           | 校验通过后触发，返回 `false` / `{ success: false }` 中止写回；按行调用                                    | `(record, changes: EditableChange[]) => void \| boolean \| EditableSaveResult \| Promise<any>` | -           |
| onCancel         | 取消编辑时触发                                                                                            | `(keys: Key[]) => void`                                                                        | -           |
| onValidate       | 校验完成后触发                                                                                            | `(result: TablePromiseErrorData) => void`                                                      | -           |

回调触发时机：`onChange` 在行进入/退出编辑、保存写回、`clearEdit()` 时触发（外部改 `editKeys` 不触发）；`onCancel` 只在 row 模式 `stopEdit(rowKey)` 且该行确实在编辑态时触发，cell 模式退出和 `clearEdit()` 不触发；`onOnlyOneReject` 在 `onlyOne` 阻止编辑时触发，未配置时显示默认提示。`onlyOne: true` 会截断初始编辑行只保留第一个。传了 `editKeys` 时以受控值为准，否则用 `defaultEditKeys` 作初始值。

### 列级 editable 配置

| 属性             | 说明                                                                                                                                                                                                                                                               | 类型                                    | 默认值  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | ------- |
| component        | 自定义编辑器，用于自定义组件/按行动态选组件；优先级最高，存在时忽略 fieldType                                                                                                                                                                                      | `Component \| (context) => Component`   | -       |
| fieldType        | 编辑器类型：`text`、`digit`、`digitRange`、`textarea`、`password`、`select`、`treeSelect`、`cascader`、`autoComplete`、`checkbox`、`checkboxGroup`、`radioGroup`、`switch`、`slider`、`rate`、`color`、`date`、`dateRange`、`time`、`timeRange`（支持 kebab-case） | `EditableFieldType`                     | `text`  |
| trigger          | 进入编辑态的触发事件，覆盖表格级配置                                                                                                                                                                                                                               | `'click' \| 'dblclick'` 或数组          | -       |
| keepEdit         | 覆盖表格级 `editMode`，控制单元格是否常驻编辑态（`'always'` 下设 `false` 可按需激活）                                                                                                                                                                              | `boolean \| (context) => boolean`       | -       |
| editable         | 是否允许编辑，支持布尔值与按行数据判断                                                                                                                                                                                                                             | `boolean \| (context) => boolean`       | -       |
| popupSelector    | 自定义编辑器弹出层选择器，弹层内点击不失活（无法修改组件源码时使用）                                                                                                                                                                                               | `string`                                | -       |
| fieldProps       | 透传给编辑组件的属性，支持函数形式                                                                                                                                                                                                                                 | `object \| (context) => object`         | -       |
| onChange         | 编辑值变化回调，`rest` 最后一项为 `context`；`fieldProps.onChange` 优先                                                                                                                                                                                            | `(value, ...rest) => void`              | -       |
| rules            | 校验规则                                                                                                                                                                                                                                                           | `EditRule[] \| (context) => EditRule[]` | -       |
| onEdited         | 编辑器卸载时触发                                                                                                                                                                                                                                                   | `(context) => void`                     | -       |
| request          | 异步加载编辑组件选项                                                                                                                                                                                                                                               | `(params) => Promise<Option[]>`         | -       |
| dependencies     | 选项联动依赖字段，自动注入 `request` 参数                                                                                                                                                                                                                          | `DataIndex[]`                           | -       |
| inlineError      | 已废弃且不生效，请改用 `editErrorDisplay`                                                                                                                                                                                                                          | `boolean`                               | `false` |
| required         | 表头是否显示必填星号，`false` 优先于 rules                                                                                                                                                                                                                         | `boolean`                               | -       |
| disabled         | 是否禁用编辑器，支持按行数据判断，优先于 `fieldProps.disabled`                                                                                                                                                                                                     | `boolean \| (context) => boolean`       | -       |
| editErrorDisplay | 校验错误展示方式，覆盖表格级配置                                                                                                                                                                                                                                   | `'inline' \| 'tooltip'`                 | -       |
| valueGetter      | 自定义读取单元格值                                                                                                                                                                                                                                                 | `(context) => any`                      | -       |
| valueSetter      | 自定义写回单元格值（需显式调用 `updateValue` / `setFieldValue` / `updateRecord`）                                                                                                                                                                                  | `(context) => boolean \| Promise<any>`  | -       |

### 编辑态自动行高

默认编辑态容器高度跟随表格 `size` 对应行高（保留 1px 内边距）、内部组件垂直居中，不挂尺寸观察器。`textarea`、多选 select（tag 换行）、换行 `checkboxGroup`/`radioGroup` 等高度随内容增长的编辑器，需在**列上**配置 `autoHeight: true` 才能在编辑态撑开行高。该开关同时作用于只读态与编辑态：开启后该列编辑容器高度由内容自动撑开、内部组件顶部对齐，并挂载 `ResizeObserver` 参与行高测量，退出编辑态时同步回退缓存、行高回退到只读态对应高度；未开启的列容器高度跟随表格 `size`、内部组件垂直居中，不挂观察器，不建议全列开启。自定义编辑器同样适用，列上开启 `autoHeight` 即可。`textarea` 随输入内容增高可配合 `editable.fieldProps.autoSize: true`；多选 select / 换行选项组开启 `autoHeight` 后自动撑开。

### 编辑上下文 context

`fieldProps`、`rules`、`keepEdit`、`editable`、`disabled` 的函数形式以及 `onChange`（rest 最后一项）、`onEdited`、`valueGetter`、`valueSetter` 共用同一个 context：`{ value, record, recordIndexs, column, updateValue, updateRecord, setFieldValue }`。`updateRecord(patch)` 与 `setFieldValue(dataIndex, value)` 只修改编辑态行，不递归触发 `onChange`。表格级 `editMode` 默认 `'active'`（点击激活，点击编辑容器及弹出层之外的任意区域提交并退出，含页面空白与非聚焦单元格），`'always'` 表示全部常驻编辑；列级 `keepEdit` 可覆盖该模式。列级 `editable` 与 `disabled` 均支持布尔/函数，`disabled` 优先于 `fieldProps.disabled`；未配置时仍兼容在 `fieldProps` 里直接传 `disabled`。性能提示：只读展示态下，若列未配置 `valueEnum` 但配置了 `editable.fieldProps`（尤其是函数形式），表格仍会为每个可见单元格调用一次该函数以获取 `options` / `treeData` 作为展示文本兜底；大表格高频滚动时，建议避免在 `fieldProps` 函数内做昂贵计算，或优先使用 `valueEnum` / 静态 `options`。

`editable.component` 是自定义编辑器入口，优先级高于 `fieldType`。自定义组件契约：prop `value` / `options` / `loading` / `status` / `disabled` / `...fieldProps` / `style`（列级 `fieldProps` 除 `value`/`options`/`onChange` 外原样透传，`disabled` 由列级 `editable.disabled` 或 `fieldProps.disabled` 提供、列级优先，`loading`/`status` 由表格状态覆盖，`style` 自动撑满宽度），event `update:value`（同步值）/ `change`（触发表格校验与提交，仅 `update:value` 不会提交，`fieldProps.onChange` 仍在提交时调用），可选 expose `focus()`（供单元格自动聚焦）、`getPopupElement()`（返回当前弹层 DOM，支持单个或多个，命中时不失活）、`isPopupOpen()`（弹层打开状态，无法提供 DOM 时的兜底）。内置 antd 弹出类编辑器弹层默认挂 body，已内置识别；自定义组件弹层挂 body / Teleport 时建议 expose 上述方法，无法修改第三方组件源码时可用列级 `popupSelector`。`valueGetter` 返回 `undefined` 时回退原值；`valueSetter` 会被等待但返回值被忽略，需显式 `updateValue` / `setFieldValue` / `updateRecord`。`request` 带 200ms 防抖，相同参数（含 `rowKey`）结果缓存复用，上限 100 条，失败结果会被移除。

可编辑列支持 antd 表单控件：Input/Password/TextArea、InputNumber、EditableDigitRange（数字区间，值为 `[min, max]`）、Select、TreeSelect、Cascader、AutoComplete、Checkbox/CheckboxGroup、RadioGroup、Switch、Slider、Rate、Color、DatePicker/RangePicker、TimePicker/TimeRangePicker。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker/EditableColor 默认开启 `allowClear`，可在 `editable.fieldProps` 中传 `allowClear: false` 覆盖。默认 placeholder 与 Form 一致：输入类「请输入」、选择类「请选择」、日期/时间区间类 `['请选择', '请选择']`、`digitRange` 为 `['请输入', '请输入']`、`color` 为「请选择」，均走国际化，placeholder 颜色与 antdv 的 `colorTextPlaceholder` 一致，可在 `editable.fieldProps` 中传 `placeholder` 覆盖。`color` 编辑器与 Form 的 `color` 字段一致：展示色块与大写 HEX 值，点击色块打开取色器，点击清除图标后值为 `undefined`。选择类组件遇到空字符串时按未选择处理（传给组件的值为 `undefined`），placeholder 正常显示。配置列的 `valueEnum` 后，普通渲染展示对应文本，编辑时自动作为选项来源；优先级为 `request 结果 > fieldProps.options > valueEnum`，显式 `options: []` 不回退。普通渲染数组以 `、` 连接，boolean 显示「是/否」，dayjs 显示格式化字符串（`customRender` 仍优先）。所有编辑器（含 Switch/CheckboxGroup/RadioGroup/Rate）在 `editMode: 'active'` 下点击编辑容器与弹层之外的区域都会提交并退出。日期时间值必须与编辑器 `format` 匹配：`valueType: 'dateTime'` 推断为 `fieldType: 'date'`（默认 `YYYY-MM-DD`），带时间的数据须显式传 `editable.fieldProps.format: 'YYYY-MM-DD HH:mm:ss'`，否则 antd DatePicker 会因收到原始字符串报 `date.locale is not a function`。

### 校验与错误展示

`editable.editErrorDisplay` 支持 `inline`（错误文本显示在单元格右侧，不撑高行高）和 `tooltip`（红色三角 + 提示），默认 `tooltip`；列级可覆盖表格级，表格级可覆盖 ConfigProvider 的 `table.editErrorDisplay`。列级 `editable.required` 控制表头必填星号，`false` 优先于静态 `rules.required`。`EditRule` 支持 `required`、`message`、`type`、`number`、`boolean`、`enum`、`len`、`min`、`max`、`pattern`、`whitespace`、`idcard`、`telnumber`、`validator`；一条规则可组合多个约束，任一不满足即失败；`type: 'warning'` 仅显示橙色告警提示、不阻止保存。校验结果 `TablePromiseErrorData` 为 `{ errors, errorMap, data? }`。值与原值相同且原值非空、非必填空值（空数组且 `min > 0` 仍会校验）会跳过校验；中文按 2 字符计长。`inlineError` 已废弃不生效。

### 事件与插槽

`data-change` / `update:dataSource` 参数均为 `(dataSource: DefaultRecordType[])`，内部数据变化后触发，支持 `v-model:dataSource`。`customRender` 和 `bodyCell` 参数包含 `startEdit`、`stopEdit`、`saveEdit`、布尔值 `isEditing`、布尔值 `saving`；`isEditing` 表示当前单元格或行处于编辑态，`saving` 表示当前行正在等待 `onSave` 异步结果。行编辑模式点击单元格不会进入编辑态，只通过操作列编辑按钮或 `startEditRow(rowKey)` / `startEdit(rowKey)` 激活；`startEditRow` 仅适用于已有行，新增行用 `addEditRow`。

### 实例方法

常用实例方法：`startEdit(rowKey, columnKey?)`、`stopEdit(rowKey, columnKey?)`、`startEditRow(rowKey)`、`stopEditRow(rowKey)`、`saveEdit(rowKey?)`、`saveEditRow(rowKey)`、`validateEdit(scope?)`、`validateAll()`、`clearValidate(scope?)`、`getEditData(rowKey?)`、`clearEdit()`、`addEditRow(record, position?)`、`removeEditRow(rowKey)`。其中 `getEditData` 返回编辑缓存字段（默认全部），`validateEdit` 的 `columnKey` 必须配合 `rowKey`，`saveEditRow` 仅在 row 模式校验并调用 `onSave`（非 row 模式直接返回当前行）。

`saveEdit` / `saveEditRow` 返回 Promise，等待 `editable.onSave` 的异步结果完成后再写回。`saveEdit` 返回 `[err, dataSource]`，`saveEditRow` 返回 `[err, rowData]`；错误 `EditableSaveError` 类型为 `validate`（校验失败）、`save`（保存失败）、`row`（行不存在）。`onSave(record, changes)` 的第一个参数始终是当前保存行对象，可直接提交后端；第二个参数是该行实际变更字段数组，每项含 `rowKey`、`columnKey`、`value`、`record`、`originRecord`（`EditableChange`）。批量保存多行时按行依次调用 `onSave`，每次只传入当前行及其变更字段。保存期间每行维护 `saving` 状态，可通过 `customRender` / `bodyCell` 的布尔参数 `saving` 设置按钮 loading，无需在表格外维护。

`addEditRow(record)` 会同时写入内部 `rawData` 并 emit `update:dataSource`，调用方只需监听 `@update:data-source` 同步数据，不要手动先 push `dataSource`（会导致重复插入）。组件内部会在下一 tick 自动重新进入编辑态。`removeEditRow(rowKey)` 从内部数据源删除行并清除该行的编辑与校验状态。`editMode: 'active'` 下父组件通过 `v-model:data-source` 回写同一个数组引用不会清空编辑态，传入新数组引用（重新请求、拷贝）会触发 `clearEdit()`。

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

| 示例文件                             | 覆盖场景                                                                                                                                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `table/editable.vue`                 | 整行编辑、`onlyOne`、`onSave` 异步、`customRender` 的 `isEditing` / `saving`                                                                                                                        |
| `table/cell-editable.vue`            | 单元格编辑、`keepEdit` 函数形式、`validateEdit` / `saveEdit`                                                                                                                                        |
| `form/editable-components.vue`       | 18 种 antd 编辑器、`required`、`validateAll` / `clearValidate` / `addEditRow` / `removeEditRow`                                                                                                     |
| `table/editable-single-active.vue`   | `editMode` 切换、`keepEdit`、`valueType` 自动推断、`editErrorDisplay`                                                                                                                               |
| `table/editable-dependencies.vue`    | `dependencies` / `request` 联动选项与请求日志                                                                                                                                                       |
| `table/editable-lifecycle.vue`       | 受控 `editKeys` / `defaultEditKeys`、`onChange` / `onCancel` / `onOnlyOneReject` / `onValidate` / `onSave` 失败、`data-change`                                                                      |
| `table/editable-column-advanced.vue` | `component` / `fieldProps` / `rules` 函数形式、`editable` 布尔/函数、`disabled`、`onEdited`、`valueGetter` / `valueSetter`、`setFieldValue`、列级 `editErrorDisplay`                                |
| `table/editable-field-types.vue`     | 20 种 `fieldType`（含 `color`、`digitRange`）、kebab-case、非法值回退、`valueType` 推断、`format` / `allowClear`                                                                                    |
| `table/editable-auto-height.vue`     | 优先 `valueType` 推断编辑器；常驻编辑态展示全部编辑组件；列级 `autoHeight`：textarea / 多选 select / 换行选项组撑开行高，其余列跟随 `size` 垂直居中；必填/范围/最少选项校验，可切换按需编辑观察回退 |
| `table/editable-validation.vue`      | `whitespace` / `enum` / `len` / `telnumber` / `idcard` / 异步 `validator` / `type: 'warning'`、`errors` / `errorMap`                                                                                |
| `table/editable-instance-api.vue`    | 全部实例方法、`[err, data]` 返回、`EditableSaveError` 三类                                                                                                                                          |
| `table/editable-virtual-large.vue`   | 大数据量虚拟滚动（20,000 / 50,000 行）、启用/关闭可编辑与 `active`/`always` 模式对比、生成与 `onSave` 耗时展示                                                                                      |
| `form/editable-form-validator.vue`   | `createProTableValidator` + `Form.Item` 校验、`finishFailed` 读取错误对象                                                                                                                           |

`docs/examples/form/editable-table.vue` 演示 `ProForm` 的 `fieldType: 'editableTable'`，被 `docs/component/form.md` 引用。新增示例由 `play/src/router/componentRoutes.ts` 的 `import.meta.glob` 自动注册路由，无需手动配置。

完整属性、编辑器类型、context、契约、校验规则、事件、插槽与实例方法参考表统一收录于根目录 `docs/component/table-editable.md` 文末「相关 API」章节。
