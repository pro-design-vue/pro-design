---
title: ProTable - 可编辑表格
outline: deep
---

<vp-script setup>
import PdTableEditable from '../examples/table/editable.vue'
import PdTableCellEditable from '../examples/table/cell-editable.vue'
import PdFormEditableComponents from '../examples/form/editable-components.vue'
import PdTableEditableSingleActive from '../examples/table/editable-single-active.vue'
import PdTableEditableDependencies from '../examples/table/editable-dependencies.vue'
</vp-script>

# ProTable - 可编辑表格

`ProTable` 内置可编辑能力，支持**单元格编辑**和**整行编辑**。两种方式可以单独使用，也可以组合使用。

所有编辑配置统一使用 `editable`：**列级 `editable`** 描述单元格如何编辑，**表格级 `editable`** 描述编辑模式、编辑行和保存行为。

表格级 `editable.mode` 支持 `cell`（单元格编辑）和 `row`（整行编辑）。列级 `editable` 支持 `boolean` 简写，`true` 使用默认输入组件；也可用 `fieldType` 选择内置编辑器。自定义组件需要支持 `value` 与 `update:value`，建议同时支持 `change`（触发表格校验与提交），完整契约见下文。

当列配置了 `valueType` 且未指定 `editable.component` / `editable.fieldType` 时，表格会自动按 `valueType` 选择对应的内置编辑器，例如 `valueType: 'select'` 使用 Select、`valueType: 'date'` 使用 DatePicker、`valueType: 'switch'` 使用 Switch。这样可以把“显示格式化”和“编辑组件”统一在列配置里描述，不必重复声明。

## 整行编辑

每行操作列提供「编辑 / 保存 / 取消」按钮；操作列通过 `customRender` 的布尔参数 `isEditing` 判断当前行是否处于编辑态，通过布尔参数 `saving` 判断当前行是否正在保存，无需在外部维护 `editKeys` 或各行的 loading 状态。示例的 `onSave` 用 600ms 延迟模拟异步接口，保存期间按钮会显示 loading。示例工具栏提供 `onlyOne` 开关，可在单行编辑和多行编辑间切换；开启单行时，已有行编辑会阻止新增或切换并提示，切换回单行会清空已有编辑行。校验失败会阻止保存，并在表格上方显示结果。`startEditRow(rowKey)` 只让已有行进入编辑；新增行请使用 `addEditRow(record)`，它会先插入数据再进入编辑。

:::demo

table/editable

:::

## 单元格编辑

所有配置 `editable` 的数据列均可编辑，编辑器默认占满单元格宽度；示例使用 `defaultEdit` 让第一行按行数据默认进入编辑态，并在顶部提供校验和保存按钮。

:::demo

table/cell-editable

:::

## 编辑组件

可编辑列支持直接使用 antd 表单控件作为 `editable.component`：Input/Password/TextArea、InputNumber、Select、TreeSelect、Cascader、AutoComplete、Checkbox/CheckboxGroup、RadioGroup、Switch、Slider、Rate、DatePicker/RangePicker、TimePicker/TimeRangePicker、Mentions。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 由表格自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Mentions/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker 默认开启 `allowClear`，可通过 `editable.fieldProps.allowClear: false` 覆盖。输入类组件默认 placeholder 为「请输入」，选择类为「请选择」，区间类为 `['请选择', '请选择']`（与 Form 组件一致，走国际化文案），可通过 `editable.fieldProps.placeholder` 覆盖。选择类组件（Select/TreeSelect/Cascader/AutoComplete/日期时间类）遇到空字符串时按未选择处理（传给组件的值为 `undefined`），placeholder 正常显示。配置列的 `valueEnum` 后，普通渲染展示对应文本，编辑时自动作为选项来源，无需再在 `editable.fieldProps.options` 中重复配置；若未配置 `valueEnum` 但编辑组件通过 `fieldProps.options` / `treeData` 提供了选项，普通渲染同样会尝试把值映射成对应文本，保证退出编辑后看到的是中文 label 而不是原始 value。普通渲染还内置了展示格式化：数组按 valueEnum 映射后以 `、` 连接，boolean 显示「是/否」，dayjs 显示格式化字符串（`customRender` 仍优先，且不影响编辑态）。Switch/Checkbox/CheckboxGroup/RadioGroup/Rate 点击后保持编辑态，只在切换其他单元格时退出，`onChange` 回调收到实际值。编辑态下 InputNumber 数字垂直居中、加减按钮撑满操作区，TextArea 撑满单元格，RadioGroup/CheckboxGroup 选项会自动换行且文字不被压缩。

:::demo

form/editable-components

:::

## 单单元格激活（大批量编辑）

大批量可编辑单元格建议设置 `editable.singleActive: true`：所有单元格默认普通渲染，点击/双击才挂载表单项并自动聚焦；失焦时单元格先提交并校验，通过则退出、失败则保持编辑态，期间可继续激活其他单元格（失败单元格与新单元格并存）。激活新单元格时会先提交并校验其他单元格，通过后关闭，只保留校验失败者与新激活者，不依赖失焦事件是否触发。该开关仅对 cell 模式生效，`singleActive` 覆盖列级 `defaultEdit`，但 `keepEdit: true` 的列仍常驻编辑、不参与失焦退出；`validateAll` 仍覆盖它。

下例可切换开关对比两种模式。试试：点击单元格后直接输入（自动聚焦）；清空「姓名」后失焦（保持编辑态并显示红色三角），再点击其他单元格（两者并存）；修正后失焦（自动退出）。上方日志会显示数据变化与校验结果。

注意：`singleActive` 下 `isEditing` 完全依赖 `editCellKeys`。父组件通过 `v-model:data-source`（或 `update:data-source`）把表格抛出的同一个数组回写时，编辑状态会保留，可以边编辑边回写；只有传入新的数组引用（如重新请求数据、对数据做拷贝）才会触发 `clearEdit()` 并卸载正在编辑的单元格。

:::demo

table/editable-single-active

:::

## 联动选项

`dependencies` 中声明依赖字段后，对应列的 `request` 会在依赖值变化时触发，`params` 会包含当前 `rowKey` 和所有依赖字段值。依赖变化时当前单元格值会自动清空；相同 `request` 且参数完全一致（含 `rowKey`）时会复用请求结果，避免同一单元格重复远程调用。下例中修改省份后，城市值会被清空并重新请求，表格上方展示调用次数和收到的参数。

:::demo

table/editable-dependencies

:::

## 表格级 editable 配置

| 属性             | 说明                                                                                     | 类型                                                                                   | 默认值      |
| ---------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------- |
| mode             | 编辑模式                                                                                 | `'cell' \| 'row'`                                                                      | `'cell'`    |
| trigger          | 单元格编辑触发事件                                                                       | `'click' \| 'dblclick'`                                                                | `'click'`   |
| editErrorDisplay | 校验错误展示方式                                                                         | `'inline' \| 'tooltip'`                                                                | `'tooltip'` |
| singleActive     | cell 模式下同时只激活一个单元格，校验失败保持编辑态；覆盖 defaultEdit，keepEdit 列仍常驻 | `boolean`                                                                              | `false`     |
| editKeys         | 行编辑模式下处于编辑态的行 key                                                           | `Key[]`                                                                                | `[]`        |
| defaultEditKeys  | 非受控模式下的初始编辑行                                                                 | `Key[]`                                                                                | `[]`        |
| onlyOne          | 行编辑模式下同时只允许一行处于编辑态，新增/切换会被阻止并提示                            | `boolean`                                                                              | `false`     |
| onOnlyOneReject  | `onlyOne` 阻止编辑时触发，未配置时使用默认提示                                           | `(keys: Key[]) => void`                                                                | -           |
| onChange         | 编辑行变化时触发                                                                         | `(keys: Key[]) => void`                                                                | -           |
| onSave           | 调用 `saveEdit` / `saveEditRow` 校验通过后触发（cell 模式同样触发），返回 `false` 或 `{ success: false }` 可中止写回；`record` 始终为当前保存行（批量保存时按行调用多次），`changes` 为该行实际变更字段数组（含 `record` / `originRecord`） | `(record: DefaultRecordType, changes: EditableChange[]) => void \| boolean \| EditableSaveResult \| Promise<any>` | -           |
| onCancel         | 取消编辑时触发                                                                           | `(keys: Key[]) => void`                                                                | -           |
| onValidate       | 校验完成后触发                                                                           | `(result: TablePromiseErrorData) => void`                                              | -           |

## 列级 editable 配置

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

`fieldProps`、`rules`、`defaultEdit`、`editable` 的函数形式接收同一个 context：`{ value, record, recordIndexs, column, updateValue, updateRecord, setFieldValue }`，其中 `record` 是当前行数据；`onChange` 的 `rest` 最后一项也是该 context。`updateRecord(patch)` 与 `setFieldValue(dataIndex, value)` 只修改编辑态行，不递归触发 `onChange`。例如按行数据动态设置输入框是否禁用：

```ts
{
  title: '备注',
  dataIndex: 'remark',
  editable: {
    fieldProps: ({ record }) => ({
      placeholder: record.locked ? '该行已锁定' : '请输入备注',
      disabled: !!record.locked,
    }),
  },
}
```

`component` 也可以按行数据渲染不同的表单项组件：

```ts
{
  title: '值',
  dataIndex: 'value',
  editable: {
    component: ({ record }) =>
      record.valueType === 'number' ? InputNumber : Input,
  },
}
```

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
{
  title: '城市',
  dataIndex: 'city',
  editable: {
    fieldType: 'select',
    fieldProps: {
      options: [{ label: '广州', value: 'gz' }],
      onChange: (value, ...rest) => {
        const context = rest[rest.length - 1]
        context.setFieldValue('district', value === 'gz' ? '天河' : undefined)
      },
    },
  },
}
```

日期等需要转换的值可用 `valueGetter` / `valueSetter` 在读值和提交时互转：

```vue
{
  title: '标签',
  dataIndex: 'tags',
  editable: {
    fieldType: 'select',
    fieldProps: {
      mode: 'multiple',
      options: [{ label: '设计', value: 'design' }, { label: '开发', value: 'dev' }],
    },
    valueGetter: ({ value }) => (typeof value === 'string' ? value.split(',') : value),
    valueSetter: ({ value, updateValue }) => {
      updateValue(Array.isArray(value) ? value.join(',') : value)
    },
  },
}
```

说明：`valueSetter` 的返回值不会自动写回，必须通过 `updateValue` / `setFieldValue` / `updateRecord` 显式写回。

Select 编辑器未传 `editable.fieldProps.options` 时会自动使用列的 `valueEnum` 生成选项，优先级为 `request 结果 > fieldProps.options > valueEnum`。显式传入 `options: []` 表示不展示选项，不会回退到 `valueEnum`。`valueEnum` 的 key 为字符串，数字类型的值需要使用字符串 key 才能正确回显。

## 可编辑校验错误展示

`editable.editErrorDisplay` 支持 `inline` 和 `tooltip`，默认 `tooltip`。列级 `editable.editErrorDisplay` 可覆盖表格级配置，表格级配置可覆盖 ConfigProvider 的 `table.editErrorDisplay`。

- `inline`：错误文本显示在单元格右侧并垂直居中，不撑高行高，超长时省略，hover 显示完整内容。
- `tooltip`：每个校验失败的单元格显示红色三角（紧贴单元格左上角），鼠标移到三角上时显示红底白字的错误提示。可编辑态的组件会撑满单元格并保留 1px 间距，`Switch` 等紧凑组件保持原尺寸，`Slider` 只撑满宽度。

旧的 `inlineError` 仅为兼容保留，当前实际由 `editErrorDisplay` 控制校验错误展示方式。

列级 `editable.required` 控制表头必填星号；未设置时兼容静态 `rules` 中的 `required: true`，`required: false` 优先于 `rules.required`。

```vue
<ProTable
  :editable="{ editErrorDisplay: 'tooltip' }"
  :columns="[
    {
      title: '姓名',
      dataIndex: 'name',
      editable: {
        required: true,
        rules: [{ required: true, message: '请输入姓名' }],
      },
    },
  ]"
/>
```

## 编辑实例方法

| 方法          | 说明                                                 | 类型                                                                  |
| ------------- | ---------------------------------------------------- | --------------------------------------------------------------------- |
| startEdit     | 进入行或单元格编辑态                                 | `(rowKey, columnKey?) => boolean`                                     |
| stopEdit      | 退出行或单元格编辑态                                 | `(rowKey, columnKey?) => boolean`                                     |
| startEditRow  | 开始行编辑，仅 row 模式生效                          | `(rowKey) => boolean`                                                 |
| stopEditRow   | 停止行编辑，仅 row 模式生效                          | `(rowKey) => boolean`                                                 |
| saveEdit      | 校验并保存，返回内部完整数据源                       | `(rowKey?) => Promise<[err, dataSource]>`                             |
| saveEditRow   | 校验并保存指定行，返回该行数据                       | `(rowKey) => Promise<[err, rowData]>`                                 |
| validateEdit  | 按 scope 校验全部/行/单元格                          | `(scope?: { rowKey?, columnKey? }) => Promise<TablePromiseErrorData>` |
| validateAll   | 校验全部编辑单元格                                   | `() => Promise<TablePromiseErrorData>`                                |
| clearValidate | 清空全部/行/单元格校验错误                           | `(scope?: { rowKey?, columnKey? }) => void`                           |
| getEditData   | 获取编辑变更                                         | `(rowKey?) => EditableChange[]`                                       |
| clearEdit     | 清空所有编辑态                                       | `() => void`                                                          |
| addEditRow    | 新增一条记录并进入编辑态                             | `(record, position?: 'top' \| 'bottom') => boolean`                   |
| removeEditRow | 从内部数据源删除行，并清除该行单元格的编辑与校验状态 | `(rowKey) => boolean`                                                 |

`saveEdit` / `saveEditRow` 返回 Promise，会等待 `editable.onSave` 的异步结果完成后再写回。`onSave(record, changes)` 的第一个参数始终是当前保存行对象，可直接提交后端；第二个参数是该行实际变更字段数组，每项含 `rowKey`、`columnKey`、`value`、`record`、`originRecord`。批量保存多行时，会按行依次调用 `onSave`，每次只传入当前行及其变更字段。保存期间每行会维护 `saving` 状态，可通过 `customRender` / `bodyCell` 的布尔参数 `saving` 给当前行按钮设置 loading，无需在表格外按行维护 loading。

`customRender` 参数包含 `startEdit`、`stopEdit`、`saveEdit`、布尔值 `isEditing`、布尔值 `saving`；`bodyCell` 插槽参数包含 `startEdit`、`stopEdit`、布尔值 `isEditing`、布尔值 `saving`。当前单元格或所在行处于编辑态时，`isEditing` 为 `true`；当前行正在保存时，`saving` 为 `true`。

::: tip 注意
表格内部维护独立的 `rawData`，`props.dataSource` 只在初始化和父级更新时覆盖内部数据。cell 模式校验通过后立即写回内部数据；row 模式编辑中的值保存在内部编辑缓存中，调用 `saveEdit()` 成功后才写回。内部数据变化会同时触发 `data-change` 和 `update:dataSource`，支持 `v-model:dataSource`。
:::

## Form.Item 校验

表格不作为 Form 受控字段，不新增 `value` / `onChange`。Form 提交时通过 `Form.Item` 的 `rules.validator` 调用表格校验：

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
