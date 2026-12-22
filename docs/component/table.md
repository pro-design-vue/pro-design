---
title: ProTable 高级表格
outline: deep
---

<vp-script setup>
import PdFormEditableComponents from '../examples/form/editable-components.vue'
</vp-script>

# ProTable 高级表格

ProTable 是核心组件之一，该组件致力于解决大数据渲染等复杂高频问题。使用该组件可以流畅滚动 10 万行、10 万列的数据，你不必担心页面卡顿造成用户投诉，进而影响业务进展。

![pro design table](/table.png)

## 使用演示

:::demo

table/demo

:::

### 基本使用

简单表格，使用分页切换数据。使用边框线、斑马纹等清晰呈现各数据单元格边界线，辅助信息区隔。

:::demo

table/basic

:::

### 远程加载数据

`request` 是 ProTable 最重要的 API，request 会返回一个对象。对象中需要 `data`；`success === false` 会中止渲染，未返回 `total` 时按 `data.length` 走前端分页。`request` 会接管 `loading` 的设置，同时在查询表单查询时和 `params` 参数发生修改时重新执行。函数第 4 个参数为 `AbortController`，可用于取消过期请求。

另外，本例也展示了筛选排序功能如何交给服务端实现，列不需要指定具体的 `onFilter` 和 `sorter` 函数，而是在把筛选和排序的参数发到服务端来处理。

使用表格属性 `remoteFilterSort` 可以强制在 `request` 模式下把过滤和排序交给服务端处理；不设置时，若响应未返回 `total`（走前端分页），过滤和排序默认在本地处理。分页模式始终由响应是否返回 `total` 决定。

使用 `rowSelection` 时，表格内部已开启 `preserveSelectedRowKeys`，数据更新后会保留选中项的 `key`。

使用表格属性 `manualRequest` 是否需要手动触发首次请求，可以通过控制 `params` 变化触发请求，也可以通过搜索表单手动请求数据。

使用表格属性 `polling` 开启定时轮训，`polling` 最低不能小于 `2000` ms，轮训模式下没有 `loading`。

:::demo

table/request

:::

### 查询表单

`ProTable` 会根据列来生成一个 Form，用于筛选列表数据，最后的值会根据通过 `request` 的第一个参数返回。通过列配置 `hideInSearch` 和 `hideInTable` 灵活控制列是显示在 table 中还是 form 中。

按照规范，table 的表单不需要任何的必选参数，点击搜索会触发 `request` 来发起一次查询。如果需要点击重置发起一次查询，配置表格属性 `search.resetOnSubmit=true`。

Form 的列是根据 fieldType 来生成不同的类型，详细的值类型请查看[表单配置](/component/form#fieldtype-列表)。

表格属性 `search` 支持 form(ProQueryFilter) 的所有属性，设置值为 `false` 将不显示搜索表单。设置 `search.items` 时，将不会使用表格列生成表单项。设置 `search.cardProps` 添加标签搜索。

:::demo

table/search

:::

### 查询参数预处理

配置 `before-search-submit` 可以在查询表单提交后、发起 `request` 之前改写参数，常用于把日期区间拆成 `startDate` / `endDate`、去除空白关键字、补充固定筛选条件等。入参是查询表单的值（不含分页），返回值经 `omitUndefined` 处理后与分页参数合并，作为 `request` 的查询参数。

:::demo

table/before-search-submit

:::

### 列表工具栏

用于自定义表格的工具栏部分。`ProTable` 默认显示工具栏，配置表格属性 `tool-bar=false` 隐藏工具栏。

使用表格属性 `options` 可以控制某些栏，`options.density` 控制密度是否显示，`options.reload` 控制刷新是否显示，
`options.setting` 控制列设置是否显示，`options.search` 控制工具栏搜索框是否显示，默认不显示。`options=false` 隐藏所有工具。

:::demo

table/tool-bar

:::

### 可编辑表格

`ProTable` 内置可编辑能力，支持**单元格编辑**和**整行编辑**。两种方式可以单独使用，也可以组合使用。

所有编辑配置统一使用 `editable`：**列级 `editable`** 描述单元格如何编辑，**表格级 `editable`** 描述编辑模式、编辑行和保存行为。

表格级 `editable.mode` 支持 `cell`（单元格编辑）和 `row`（整行编辑）。列级 `editable` 支持 `boolean` 简写，`true` 使用默认输入组件；也可用 `fieldType` 选择内置编辑器。自定义组件需要支持 `value` 与 `update:value`，建议同时支持 `change`（触发表格校验与提交），完整契约见下文。

当列配置了 `valueType` 且未指定 `editable.component` / `editable.fieldType` 时，表格会自动按 `valueType` 选择对应的内置编辑器，例如 `valueType: 'select'` 使用 Select、`valueType: 'date'` 使用 DatePicker、`valueType: 'switch'` 使用 Switch。这样可以把“显示格式化”和“编辑组件”统一在列配置里描述，不必重复声明。

#### 整行编辑

每行操作列提供「编辑 / 保存 / 取消」按钮；操作列通过 `customRender` 的布尔参数 `isEditing` 判断当前行是否处于编辑态，通过布尔参数 `saving` 判断当前行是否正在保存，无需在外部维护 `editKeys` 或各行的 loading 状态。示例的 `onSave` 用 600ms 延迟模拟异步接口，保存期间按钮会显示 loading。示例工具栏提供 `onlyOne` 开关，可在单行编辑和多行编辑间切换；开启单行时，已有行编辑会阻止新增或切换并提示，切换回单行会清空已有编辑行。校验失败会阻止保存，并在表格上方显示结果。`startEditRow(rowKey)` 只让已有行进入编辑；新增行请使用 `addEditRow(record)`，它会先插入数据再进入编辑。

:::demo

table/editable

:::

#### 单元格编辑

所有配置 `editable` 的数据列均可编辑，编辑器默认占满单元格宽度；示例使用 `defaultEdit` 让第一行按行数据默认进入编辑态，并在顶部提供校验和保存按钮。

:::demo

table/cell-editable

:::

#### 编辑组件

可编辑列支持直接使用 antd 表单控件作为 `editable.component`：Input/Password/TextArea、InputNumber、Select、TreeSelect、Cascader、AutoComplete、Checkbox/CheckboxGroup、RadioGroup、Switch、Slider、Rate、DatePicker/RangePicker、TimePicker/TimeRangePicker、Mentions。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 由表格自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Mentions/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker 默认开启 `allowClear`，可通过 `editable.fieldProps.allowClear: false` 覆盖。输入类组件默认 placeholder 为「请输入」，选择类为「请选择」，区间类为 `['请选择', '请选择']`（与 Form 组件一致，走国际化文案），可通过 `editable.fieldProps.placeholder` 覆盖。选择类组件（Select/TreeSelect/Cascader/AutoComplete/日期时间类）遇到空字符串时按未选择处理（传给组件的值为 `undefined`），placeholder 正常显示。配置列的 `valueEnum` 后，普通渲染展示对应文本，编辑时自动作为选项来源，无需再在 `editable.fieldProps.options` 中重复配置；若未配置 `valueEnum` 但编辑组件通过 `fieldProps.options` / `treeData` 提供了选项，普通渲染同样会尝试把值映射成对应文本，保证退出编辑后看到的是中文 label 而不是原始 value。普通渲染还内置了展示格式化：数组按 valueEnum 映射后以 `、` 连接，boolean 显示「是/否」，dayjs 显示格式化字符串（`customRender` 仍优先，且不影响编辑态）。Switch/Checkbox/CheckboxGroup/RadioGroup/Rate 点击后保持编辑态，只在切换其他单元格时退出，`onChange` 回调收到实际值。编辑态下 InputNumber 数字垂直居中、加减按钮撑满操作区，TextArea 撑满单元格，RadioGroup/CheckboxGroup 选项会自动换行且文字不被压缩。

:::demo

form/editable-components

:::

#### 单单元格激活（大批量编辑）

大批量可编辑单元格建议设置 `editable.singleActive: true`：所有单元格默认普通渲染，点击/双击才挂载表单项并自动聚焦；失焦时单元格先提交并校验，通过则退出、失败则保持编辑态，期间可继续激活其他单元格（失败单元格与新单元格并存）。激活新单元格时会先提交并校验其他单元格，通过后关闭，只保留校验失败者与新激活者，不依赖失焦事件是否触发。该开关仅对 cell 模式生效，`singleActive` 覆盖列级 `defaultEdit`，但 `keepEdit: true` 的列仍常驻编辑、不参与失焦退出；`validateAll` 仍覆盖它。

下例可切换开关对比两种模式。试试：点击单元格后直接输入（自动聚焦）；清空「姓名」后失焦（保持编辑态并显示红色三角），再点击其他单元格（两者并存）；修正后失焦（自动退出）。上方日志会显示数据变化与校验结果。

注意：`singleActive` 下 `isEditing` 完全依赖 `editCellKeys`。父组件通过 `v-model:data-source`（或 `update:data-source`）把表格抛出的同一个数组回写时，编辑状态会保留，可以边编辑边回写；只有传入新的数组引用（如重新请求数据、对数据做拷贝）才会触发 `clearEdit()` 并卸载正在编辑的单元格。

:::demo

table/editable-single-active

:::

#### 联动选项

`dependencies` 中声明依赖字段后，对应列的 `request` 会在依赖值变化时触发，`params` 会包含当前 `rowKey` 和所有依赖字段值。依赖变化时当前单元格值会自动清空；相同 `request` 且参数完全一致（含 `rowKey`）时会复用请求结果，避免同一单元格重复远程调用。下例中修改省份后，城市值会被清空并重新请求，表格上方展示调用次数和收到的参数。

:::demo

table/editable-dependencies

:::

#### 表格级 editable 配置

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

#### 可编辑校验错误展示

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

#### 编辑实例方法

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

#### Form.Item 校验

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

### 固定表头和列

对于列数很多的数据，可以固定前后的列，横向滚动查看其它数据。对于数据量非常大且没有分页的数据，可以固定表头，竖向滚动查看其它数据。如果数据行和列都非常多，建议开启 `virtual` 虚拟滚动。

可通过给列属性设置 `fixed: 'left'` 或 `fixed: 'right'` 以达成固定列效果。

你需要设置表格属性 `scroll="{ x: 1500 }"` 或者给每一列都设置宽度，当 scroll.x 或 列宽总和超过表格宽度时出现横向滚动条。

你需要设置表格属性 `scroll="{ y: 300 }"` 或通过 `height` 或 `maxHeight` 设置表格高度，单位同 CSS 属性。建议使用 `maxHeight` 自适应高度。

`height` 是固定表格高度，不受内容多少的影响，`height` 和 `scroll.y` 一般只需要设置一个，当然你可以同时设置，组合出你想要的效果。

:::demo

table/fixed

:::

### 表头吸顶/分页吸底

- 表头吸顶，设置 `sticky` 即可（默认开启）。需要调整吸顶偏移及更多行为时使用对象：`sticky: { offsetTop: 80 }`（兼容旧字段 `offsetHeader`）。
- 分页器吸底、横向滚动条吸底现在统一由 `sticky` 控制：`sticky: { offsetBottom: 60 }` 会让分页器和滚动条一起吸底。
- 旧属性 `paginationSticky` / `horizontalScrollSticky` 仍然可用，但已被废弃，建议迁移到 `sticky` 对象。
- 设置了 `height`、`scroll.y`、`maxHeight` 或 `auto-height` 时表体内部纵向滚动、表头常驻，此时吸顶与吸底自动失效，滚动条与分页器跟随表体底部；全屏时同样不生效。

::: tip 注意
吸顶和吸底是使用的 position: sticky 实现，如果发现吸顶没有生效，请排查 table 父元素是否有元素设置了 overflow，具体原因请查看[规范](https://developer.mozilla.org/zh-CN/docs/Web/CSS/position)。
:::

:::demo

table/sticky

:::

### 合并表头/单元格

根据数据结构，可以将表格中的行列进行合并。

- 使用列属性 `colSpan` 设置表头合并。如果是多级表头，请参考下方「表头分组」示例。
- 使用列属性 `customRender` 设置表格内容合并元格，单元格属性 `colSpan`|`rowSpan`, 当设值为 0 时，设置的表格不会渲染。

:::demo

table/group

:::

### 合并单元格 + 虚拟滚动（大数据量）

在虚拟滚动场景下合并单元格时，需要保证**合并的起始行始终被渲染**。由于虚拟滚动只渲染可视区域内的行，如果起始行被滚出视口，而它的 `rowSpan` 又覆盖了下方仍在可视区域内的行，就会出现合并单元格缺失的情况。

下面的示例展示了 5000 条数据、每 10 行一个分组的场景。通过 `customRender` 返回 `rowSpan` 来实现纵向合并；同时开启 `virtual` 虚拟滚动，用来验证大数据量下合并单元格的显示效果。

:::demo

table/virtual-merge

:::

**如何避免问题**：

- 合并组的 `rowSpan` 不要超过虚拟滚动当前渲染窗口能容纳的行数（大致为 `scroll.y / 行高`），否则起始行滚出渲染窗口后，其覆盖的下方行会出现合并单元格缺失。
- 如果合并跨度确实很大，建议关闭 `virtual`，改用分页加载。
- 或者放弃纵向合并，改用每一行都显示分组标识，并使用样式隐藏相邻行的边框，达到视觉上的合并效果。

### 表头分组

表头数据标签可采用分组呈现，表述信息层级包含关系。

- 表头分组的配置只需要在列配置中添加 `children` 子列配置即可。
- 表头分组中的固定列，必须指定第一层 `fixed` 属性，不支持子列固定。
- 表头分组中的列宽设置，只需指定最后一层表头宽度。

:::demo

table/grouping-columns

:::

### 滚动到指定位置

通过 `scrollTo` 方法滚动到指定位置，默认不开启动画。

对于动态行高，虚拟滚动会动态修正行的位置，如果需要滚动到指定行，很有可能并没有滚动到预期位置。

:::demo

table/scroll

:::

### Tooltip 自定义提示

使用 `tooltip.title` 自定义更加友好的单元格提示。

使用 `headerTooltip` 配置表头提示。`headerTooltip = true` 使用title配置提示。

使用 `showCellPopover` 配置表头气泡卡片提示。`showCellPopover = true` 使用title配置标题。使用 `headerCellPopover` 插槽定义更加复杂的卡片内容。

你可以全量开启 tooltip，不用担心性能问题。本示例，姓名、邮箱 两列开启了 tooltip。

:::demo

table/tooltip

:::

### 日期格式化

`dateFormatter` 用于在只读展示层统一控制 `date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 的展示格式，同时决定日期类过滤值对外输出的格式；不影响搜索表单提交和编辑态行为。具体过滤值规则见「受控过滤与排序」。

支持三个层级配置，优先级从高到低为：

```
column.dateFormatter
  > ProTable.dateFormatter
  > ProConfigProvider.table.dateFormatter
  > 'string'
```

| 层级 | 配置位置 | 说明 |
| --- | --- | --- |
| 列级 | `column.dateFormatter` | 优先级最高，仅对当前列生效 |
| 表格级 | `ProTable.dateFormatter` | 对当前表格所有日期时间列生效 |
| 全局 | `ProConfigProvider.table.dateFormatter` | 全局默认值，优先级最低 |

`dateFormatter` 类型：

```ts
type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | ((value: dayjs.Dayjs, valueType: string, record?: any, column?: any) => string | number)
```

不同取值的行为：

| `dateFormatter` | 展示结果 |
| --- | --- |
| `'string'` | 默认字符串格式：`date` / `dateRange` 显示为 `YYYY-MM-DD`，`dateTime` / `dateTimeRange` 显示为 `YYYY-MM-DD HH:mm:ss`，`time` / `timeRange` 显示为 `HH:mm:ss` |
| `'number'` | 输出时间戳，等价于 `dayjs(value).valueOf()` |
| `false` | 不转换，原样返回原始值 |
| `function` | 对每个有效日期调用 `fn(dayjsValue, valueType, record, column)`，返回自定义字符串或数字 |

对于 `dateRange` / `dateTimeRange` / `timeRange`，函数会逐元素应用，最终用 ` ~ ` 拼接；`'string'` / `'number'` / `false` 同样会对每个元素生效。

:::: tip 注意
`dateFormatter` 作用于 `valueType` 为 `date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 的只读单元格，以及日期类过滤值的对外输出；`fromNow` 始终展示相对时间，不受影响。`customRender`、`bodyCell` 插槽和 `renderText` 等优先级高于 `valueType`，因此不会受 `dateFormatter` 影响。`copy` 行为仍按原始值序列化，不受 `dateFormatter` 影响。
::::

::::demo

table/date-formatter

::::

### 一键复制

给列配置 `copy: true` 后，只读单元格整格点击即可复制原始单元格值。复制内容由原始值序列化得到：字符串原样复制，数字/布尔值转为字符串，dayjs 按 `YYYY-MM-DD HH:mm:ss` 格式化，数组/对象用 `JSON.stringify`。

`copy` 也支持对象配置：

- `icon?: boolean`：为 `true` 时在文本后显示复制图标，点击图标复制；为 `false` 或未设置时保持整格点击复制。
- `text?: string | (text, record, rowIndex) => string`：自定义复制内容。传入字符串则直接复制该字符串；传入函数时接收单元格原始值、行记录、行索引，返回要复制的字符串。

`renderText` 只影响展示，不影响复制内容。`bodyCell` 插槽、`customRender.children`、编辑态和内建序号列不会启用复制。剪贴板不可用时保持原单元格；微前端 iframe 子应用复用 `ProClipboard` 的父窗口 navigator 能力。若同时配置 `column.tooltip`，文本被截断时只弹出一个提示，完整内容下方显示“点击单元格复制”，点击后原位显示“已复制到剪切板”。

::::demo

table/copy

::::

图标复制可以和单元格省略、自动换行、`tooltip` 组合使用，复制图标始终紧跟文本：

- 单行省略：文本超出时显示省略号，复制图标紧跟在省略号右侧，不会被省略隐藏。
- 多行省略（`ellipsis: { line: 2 }`）：复制图标显示在最后一行省略号右侧，与最后一行文字垂直居中对齐。
- 自动换行（`wrapText: true`）：复制图标显示在最后一行右侧，与最后一行文字垂直居中对齐，不会被挤到单独一行。
- 块级展示（`valueType: 'jsonCode'`）：复制图标与 `<pre>` 内容同行并顶部对齐，不会被挤到下一行；多行 JSON 内容建议同时设置 `autoHeight: true`，让行高随内容自适应。
- 单元格提示：文本被截断时，单元格提示与复制提示合并为一个，完整内容下方显示“点击图标复制”，点击图标后原位显示“已复制到剪切板”；文本未被截断时，仍只在悬停复制图标时显示“点击复制”。

整格点击复制不会在单元格内插入额外元素，不影响省略和换行。

:::demo

table/copy-ellipsis

:::

### 单元格超出省略

支持单元格文本超出省略，支持文本多行超出省略。表头标题超出自动省略，如果表头标题不想省略，参考自动高度。

使用 `ellipsis` 设置列文本超出省略显示；只要 ellipsis 为真，无论是何种数据类型都会出现超出省略。

使用 `ellipsis: { line: 2 }` 设置列文本多行超出省略显示。

:::demo

table/ellipsis

:::

### 自动高度

配置表格属性 `auto-header-height` 开启表头自动高度。拖动第一列查看效果吧。

列设置 `autoHeight: true` 开启列自动行高。拖动邮箱列查看效果吧。多行内容（例如 `valueType: 'jsonCode'` 的 JSON 字符串列）开启后，行高会随内容展开，不会被固定行高截断。

::: tip 注意
当自动表头高度时，表头部分会降级到全量渲染，如果你有很多很多很多列，全量渲染对表格性能有一定的影响。

不建议对每一列都设置自动行高，虽然你可以这么做，对于大多数场景，一般只有少数几列会有自动行高的需求。
:::

:::demo

table/auto-height

:::

### 列宽拖拽与文本换行

设置表格属性 `column-resizable` 后，所有配置了 `width` 的叶子列都可以拖拽调整宽度；也可以只在某一列上设置 `resizable`。配合列的 `minWidth` / `maxWidth` 可以限制拖拽范围，未设置 `width` 的列会参与剩余宽度分配。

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

拖拽结束会触发 `resize-column` 事件，返回 `false` 可以阻止内部自动写回宽度。列顺序、列宽的变化还会通过 `update:columns` 抛出，支持 `v-model:columns`。

设置表格属性 `wrap-text` 让单元格文本换行显示（行高随内容撑开），列上的 `wrapText` 优先级更高；开启换行后该列的 `ellipsis` 省略不再生效。

:::demo

table/column-resizable

:::

### 表尾总结栏

支持三种方式设置总结栏，**同时存在时优先级：插槽 `#summary` > `summary` prop > 列级 `column.summary`**。

- **列级 `column.summary`**：最简单，适合单行合计/平均值等，位置由 `summary-position` 统一控制。
- **表格级 `summary` prop**：支持多行、跨列合并，完全声明式。
- **`#summary` 插槽**：最灵活，使用 `pro-table-summary-row` / `pro-table-summary-cell` 自定义。

列级用法：

```vue
<ProTable
  :dataSource="dataSource"
  :columns="[
    { title: '姓名', dataIndex: 'name', summary: { text: '合计' } },
    { title: '年龄', dataIndex: 'age', summary: true },
    { title: '分数', dataIndex: 'score', summary: { method: 'avg', precision: 1 } },
  ]"
  summary-position="bottom"
/>
```

表格级 `summary` prop：

```vue
<ProTable
  :dataSource="dataSource"
  :columns="columns"
  summary-position="bottom"
  :summary="[
    { cells: [{ dataIndex: 'name', text: '本页合计' }, { dataIndex: 'age' }, { dataIndex: 'score' }] },
    { cells: [{ dataIndex: 'name', text: '平均年龄' }, { dataIndex: 'age', method: 'avg', precision: 1 }] },
  ]"
/>
```

`summary-position` 控制总结栏位置（`summary-fixed` 已废弃，仍可兼容）：

| 取值                | 位置               | 页面滚动时的表现                                        |
| ------------------- | ------------------ | ------------------------------------------------------- |
| 不设置              | 绝对定位在表体底部 | 跟随表体滚动                                            |
| `'bottom'` / `true` | 排在表体之后       | 页面级滚动时吸底（需开启 `sticky.bottomSummary`）       |
| `'top'`             | 排在表体之前       | 默认跟随表体滚动；开启 `sticky.topSummary` 后随表头吸顶 |

设置了 `height`、`scroll.y`、`maxHeight` 或 `auto-height` 时表体内部纵向滚动，`'top'` / `'bottom'` 的总结栏会常驻表体上/下边缘，无需额外配置。

`sticky.topSummary` / `sticky.bottomSummary` 默认开启，因此总结栏会随页面滚动自动吸顶/吸底：

```vue
<ProTable
  summary-position="top"
  :sticky="{ offsetTop: 64, topSummary: true, bottomSummary: false }"
/>
```


:::demo

table/summary

:::

### 总结栏单元格配置

总结栏单元格内容的渲染优先级为：`render` > `value` > `text` > `method`。即：

1. 配置了 `render` 时，完全由 `render` 决定内容；
2. 配置了 `value` 时，使用 `value(ctx)` 的返回值，并经过 `precision/prefix/suffix` 格式化；
3. 配置了 `text` 时，直接展示该静态文案，不再按 `method` 聚合；
4. 未配置上述内容时，默认按 `method`（默认 `sum`）对当前列聚合，再格式化展示。

`precision`、`prefix`、`suffix` 仅在 `value` 或 `method` 的结果为数值时生效。

`ctx` 结构：

```ts
{
  column: FinallyColumnType  // 当前列配置
  total: number              // 已按 method 聚合好的总值
  data: DefaultRecordType[]  // 当前页数据
}
```

#### 列级 `column.summary`

`column.summary` 支持 `boolean` 简写或完整配置 `TableColumnSummaryConfig`：

| 属性 | 说明 | 类型 |
| ---- | ---- | ---- |
| `text` | 静态文案，配置后不再按 `method` 聚合 | `string` |
| `method` | 聚合方式，默认 `'sum'` | `'sum' \| 'avg' \| 'count' \| 'max' \| 'min'` |
| `value` | 自定义计算函数，返回值再经 `precision/prefix/suffix` 格式化 | `(ctx) => number \| string` |
| `render` | 自定义渲染函数，优先级最高 | `(ctx) => VNode \| string \| number` |
| `precision` | 数值保留小数位 | `number` |
| `prefix` | 前缀，例如 `￥` | `string` |
| `suffix` | 后缀，例如 `元` | `string` |
| `align` | 单元格对齐方式 | `'left' \| 'center' \| 'right'` |
| `colSpan` | 跨列合并 | `number` |

```vue
<ProTable
  :columns="[
    { title: '姓名', dataIndex: 'name', summary: { text: '合计' } },
    { title: '年龄', dataIndex: 'age', summary: true },
    { title: '分数', dataIndex: 'score', summary: { method: 'avg', precision: 1 } },
  ]"
  summary-position="bottom"
/>
```

列级也支持 `colSpan` 跨列合并，例如把前两列合并成一格显示“合计”：

```vue
<ProTable
  :columns="[
    { title: '姓名', dataIndex: 'name', summary: { text: '合计', colSpan: 2 } },
    { title: '年龄', dataIndex: 'age' },
    { title: '分数', dataIndex: 'score', summary: true },
  ]"
  summary-position="bottom"
/>
```

注意：`colSpan` 会向右覆盖后续列，被覆盖的列在该总结行中无需再配置 `summary`。

#### 表格级 `summary` prop

`summary` 为 `TableSummaryConfig[]`，每行 `cells` 为 `TableSummaryCellConfig`。相比列级配置，额外支持定位字段：

| 属性 | 说明 | 类型 |
| ---- | ---- | ---- |
| `columnKey` | 列 key，定位优先级最高 | `Key` |
| `dataIndex` | 列 dataIndex | `string \| string[]` |
| `index` | 可见列下标，优先级最低，列隐藏/排序后易错位 | `number` |
| `text` / `method` / `value` / `render` / `precision` / `prefix` / `suffix` / `align` / `colSpan` | 同列级配置 | - |

```vue
<ProTable
  :columns="columns"
  summary-position="bottom"
  :summary="[
    {
      cells: [
        { dataIndex: 'name', text: '本页合计' },
        { dataIndex: 'age' },
        { dataIndex: 'score' },
      ],
    },
    {
      cells: [
        { dataIndex: 'name', text: '平均年龄' },
        { dataIndex: 'age', method: 'avg', precision: 1 },
      ],
    },
  ]"
/>
```

表格级同样支持 `colSpan`，例如把“姓名”、“年龄”两列合并为“合计”说明：

```vue
<ProTable
  :columns="columns"
  summary-position="bottom"
  :summary="[
    {
      cells: [
        { dataIndex: 'name', text: '合计', colSpan: 2, align: 'center' },
        { dataIndex: 'score' },
      ],
    },
  ]"
/>
```

### 自定义样式

自定义 `Header、Body、Summary、Row、Cell` 的样式。由于有固定列、固定行等功能，没有办法简单地改变样式。

:::demo

table/custom-style

:::

### 只读展示类型（valueType）

列的 `valueType` 只控制只读单元格的展示方式，支持字符串或 `(record, type) => valueType` 函数；它只影响展示，不影响搜索和编辑。搜索仍使用列顶层 `fieldType` / `fieldProps`，编辑仍使用 `editable.fieldType` / `editable.component` / `editable.fieldProps`。

| 分类       | valueType       | 只读展示                                                 |
| ---------- | --------------- | -------------------------------------------------------- |
| 文本与数值 | `text`          | 原样展示文本                                             |
| 文本与数值 | `textarea`      | 原样展示长文本                                           |
| 文本与数值 | `password`      | 固定掩码 `••••••`                                        |
| 文本与数值 | `digit`         | 数字千分位，例如 `12,345`                                |
| 文本与数值 | `digitRange`    | 数字区间，例如 `1,000 ~ 2,000`                           |
| 文本与数值 | `percent`       | 小数转百分比，例如 `0.256` 显示为 `25.6%`                |
| 文本与数值 | `second`        | 秒数转可读时长，例如 `3661` 显示为 `1小时1分1秒`         |
| 文本与数值 | `money`         | 人民币金额，例如 `12345.6` 显示为 `¥12,345.60`           |
| 文本与数值 | `code`          | 行内代码样式                                             |
| 文本与数值 | `jsonCode`      | `JSON.stringify(value, null, 2)` 的块级代码样式          |
| 选择类     | `select`        | 从 `valueEnum` 反查单项文本                              |
| 选择类     | `radioGroup`    | 从 `valueEnum` 反查单选文本                              |
| 选择类     | `checkboxGroup` | 从 `valueEnum` 反查多选文本，以 `、` 连接                |
| 选择类     | `switch`        | 显示 `是` / `否`                                         |
| 树与级联   | `treeSelect`    | 递归从 `valueEnum` / `editable.fieldProps.treeData` 反查树节点文本，`children` 支持嵌套 |
| 树与级联   | `cascader`      | 从数组 `valueEnum` 反查级联路径，例如 `广州 / 天河`      |
| 日期时间   | `date`          | dayjs 值按 `YYYY-MM-DD` 展示                             |
| 日期时间   | `dateRange`     | dayjs 区间按 `YYYY-MM-DD ~ YYYY-MM-DD` 展示              |
| 日期时间   | `dateTime`      | dayjs 值按 `YYYY-MM-DD HH:mm:ss` 展示                    |
| 日期时间   | `dateTimeRange` | dayjs 区间按 `YYYY-MM-DD HH:mm:ss ~ YYYY-MM-DD HH:mm:ss` 展示 |
| 日期时间   | `time`          | dayjs 值按 `HH:mm:ss` 展示                               |
| 日期时间   | `timeRange`     | dayjs 区间按 `HH:mm:ss ~ HH:mm:ss` 展示                  |
| 日期时间   | `fromNow`       | 相对时间，例如 `3分钟前` / `2小时后`                     |
| 展示型     | `color`         | 18×18 色块 + 色值                                        |
| 展示型     | `index`         | 当前行序号，跨页连续，不需要 `dataIndex`                 |
| 展示型     | `indexBorder`   | 浅蓝 pill 样式的当前行序号，跨页连续，不需要 `dataIndex` |
| 展示型     | `avatar`        | Ant Design Vue `Avatar`，值作为图片地址                           |
| 展示型     | `image`         | Ant Design Vue `Image`，hover 只显示眼睛图标                      |
| 展示型     | `progress`      | Ant Design Vue `Progress`，值作为百分比                           |
| 展示型     | `rate`          | 紧凑只读星级，支持半星                                   |
| 展示型     | `slider`        | 只读进度条 + 数值                                        |

### valueType 与编辑、搜索的映射

`valueType` 只决定只读展示，但编辑态和搜索表单**默认**会从 `valueType` 推导出对应的编辑器。显式指定 `editable.fieldType` 或 `search.fieldType` 时，推导值会被覆盖。

| valueType | 只读展示 | 可编辑表格 editable.fieldType | 搜索表单 search.fieldType | 备注 |
| --- | --- | --- | --- | --- |
| `text` | 原样展示 | `text` | `text` | 默认值 |
| `textarea` | 原样展示 | `textarea` | `text` | 搜索无 textarea，回退 text |
| `password` | 固定掩码 | `password` | `text` | 搜索无 password，回退 text |
| `digit` | 数字千分位 | `digit` | `digit` | |
| `digitRange` | 数字区间 | `text` | `digitRange` | 可编辑表格无区间编辑器，回退 text |
| `percent` | 小数转百分比 | `digit` | `digit` | 编辑和搜索按 digit 处理 |
| `second` | 秒数转可读时长 | `digit` | `digit` | 编辑和搜索按 digit 处理 |
| `money` | ¥ 千分位金额 | `digit` | `digit` | 编辑和搜索按 digit 处理 |
| `code` | 行内代码样式 | `text` | `text` | 无对应编辑器 |
| `jsonCode` | 块级代码样式 | `text` | `text` | 无对应编辑器 |
| `select` | valueEnum 反查文本 | `select` | `select` | 需要 valueEnum |
| `radioGroup` | valueEnum 反查文本 | `radioGroup` | `select` | 搜索无 radioGroup，回退 select |
| `checkboxGroup` | valueEnum 反查文本 | `checkboxGroup` | `select` | 搜索无 checkboxGroup，回退 select |
| `switch` | 是 / 否 | `switch` | `switch` | |
| `treeSelect` | 递归反查树节点文本 | `treeSelect` | `treeSelect` | 数据源支持 children / options / treeData |
| `cascader` | 反查级联路径 | `cascader` | `cascader` | 数据源支持 children / options |
| `date` | YYYY-MM-DD | `date` | `date` | |
| `dateRange` | YYYY-MM-DD ~ YYYY-MM-DD | `dateRange` | `dateRange` | |
| `dateTime` | YYYY-MM-DD HH:mm:ss | `date` | `date` | 无独立日期时间编辑器，回退 date |
| `dateTimeRange` | YYYY-MM-DD HH:mm:ss ~ YYYY-MM-DD HH:mm:ss | `dateRange` | `dateRange` | 无独立区间编辑器，回退 dateRange |
| `fromNow` | 相对时间 | `date` | `date` | 只读展示为相对时间，编辑/搜索回退 date |
| `time` | HH:mm:ss | `time` | `time` | |
| `timeRange` | HH:mm:ss ~ HH:mm:ss | `timeRange` | `timeRange` | |
| `color` | 色块 + 色值 | `color` | `text` | 搜索无 color，回退 text |
| `rate` | 只读星级 | `rate` | `rate` | |
| `slider` | 只读进度条 + 数值 | `slider` | `slider` | |
| `index` / `indexBorder` | 行序号 | `text` | `text` | 展示型，通常不参与编辑/搜索 |
| `avatar` / `image` | 头像 / 图片 | `text` | `text` | 展示型，通常不参与编辑/搜索 |
| `progress` | 进度条 | `text` | `text` | 展示型，通常不参与编辑/搜索 |

说明：
- 推导出的 fieldType 是默认值；`editable.fieldType` 或 `search.fieldType` 显式存在时**优先使用**。
- 对于搜索表单，若 `valueType` 无对应表单组件，推导结果为 undefined，搜索表单会回退为 text 输入框；这类展示型列建议配合 `hideInSearch: true` 使用。
- 可编辑表格中，若 `valueType` 无对应编辑器，编辑单元格会回退为 text 输入框。

`fromNow` 的相对时间、`money` 的货币符号与千分位、`digit` / `digitRange` 的数字格式，以及 `switch` 的“是/否”、`second` 的“秒/分/小时”均跟随 `ProConfigProvider` 的 `locale` / `intl`：相对时间由 `Intl.RelativeTimeFormat` 按语言生成，货币符号取 `intl` 的 `moneySymbol`，其余文案取 `valueType.*` 语言包。未配置时默认 `zh-CN`。

```vue
// 最简写法：只写 valueType，编辑和搜索自动推导
{
  title: '状态',
  dataIndex: 'status',
  valueType: 'select',
  valueEnum: StatusValueEnum,
}

// 覆盖编辑/搜索组件
{
  title: '完成率',
  dataIndex: 'percent',
  valueType: 'percent',
  editable: { fieldType: 'digit' },  // 编辑时按数字输入
  search: { fieldType: 'digit' },     // 搜索时按数字输入
}
```

本轮视觉优化不改单元格左右 padding；星级尺寸与外边距收紧只作用于 valueType 的只读星级展示。

日期时间类 `valueType`（`date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange`）使用内置展示格式，`dateFormatter` 同样适用；`fromNow` 始终展示相对时间，不受 `dateFormatter` 影响。列顶层 `fieldProps` 仅用于查询表单，不参与只读展示；`editable.fieldProps` 仅作用于编辑态。例如给日期列设置 `fieldProps: { format: 'YYYY/MM/DD' }`，只读单元格仍显示 `YYYY-MM-DD`。

`valueEnum` 中原有的 `status` / `color` 元数据仍然保留，命中时会继续渲染 `Badge` / `Tag`。`bodyCell` 插槽和 `customRender.children` 优先于 `valueType`；`renderText` 的返回值会继续交给 `valueType` 格式化。未列出的 `valueType` 退化为原有展示逻辑。

`index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽和 `customRender.children` 仍然优先。分页时使用跨页连续序号，无分页时等同于页内序号。

无显式 `key` 且 `dataIndex` 重复的列会自动生成唯一列标识（`dataIndex` + 列索引），无需强制指定 `key`。若需要稳定的持久化配置（列宽、显隐、排序），仍推荐显式指定 `key`。`index` / `indexBorder` 不需要 `dataIndex`。

::::demo

table/value-type

::::

```vue
{
  title: '创建时间',
  dataIndex: 'createdAt',
  valueType: 'date',
},
{
  title: '完成率',
  dataIndex: 'percent',
  valueType: 'percent',
},
{
  title: '动态类型',
  dataIndex: 'value',
  valueType: (record) => (record.kind === 'percent' ? 'percent' : 'text'),
},
```

### 自定义表头/单元格

表头标题默认使用 `title` 渲染，自定义标题则有以下 2 种方式：

- 使用 `title` 作为渲染函数，函数参数为：`({ column, sortColumns, filters }) => VNode`。
- 使用 `headerCell` 插槽，插槽参数为：`#headerCell="{ title, column }"`，根据 `column.key` 判断自定义渲染那一列。

单元格默认使用 row[dataIndex] 渲染数据内容，自定义单元格有以下 3 种方式：

- 【推荐】使用 `customRender` 作为渲染函数，函数参数为：`({ value, text, record, index, column }) => { props: {key, class,    style, colSpan, rowSpan }, children: VNode } | VNode`。
- 使用 `bodyCell` 插槽，插槽参数为：`#bodyCell="{ record, column, text, value, index, recordIndexs }"`，根据 `column.key` 判断自定义渲染那一列。
- 使用 `renderText` 渲染函数，函数参数为：`({text, record, rowIndex}) => string | number`，只支持返回 ` 字符串`，适合 ` 拼接｜计算` 等操作。

:::demo

table/custom-render

:::

### 虚拟滚动

虚拟滚动提升渲染速度，树形数据、展开内容、嵌套子表格、行列合并、自动行高、横向、纵向、吸顶、固定头、固定列等等一切都支持虚拟滚动。

- 虚拟滚动一般用于超大数据渲染的场景，以提供更优的前端性能表现，设置 `virtual=true` 即可开启虚拟滚动模式，设置 `xVirtual=false` 可以关闭横向虚拟滚动。
- 虚拟滚动根据表格高度计算渲染数据，所以必须设置 `scroll.y` 和 `height` 其中之一。

:::demo

table/virtual

:::

:::demo 固定列横向滚动对比：1000 行、8 列（左固定 Full Name/Age，右固定 Action，中间 Column 1-5），`scroll={ x: 2000, y: 400 }`，用于在同数据量下对比横向虚拟滚动与固定列跟随表现。

table/virtual-large

:::

### 分页配置

组件默认开启了分页，你不但可以通过表格属性 `pagination` 配置显示或隐藏，还可以配置显示位置。你还可以配置 [Ant Design Vue Pagination](https://www.antdv.com/components/pagination-cn#api) 组件的其它部分属性。

当 `dataSource.length` 长度超过 `pageSize`，单页已无法完整地显示数据，此时会自动开启本地数据分页，组件内部会对 `dataSource` 进行分页。如果希望禁用组件内部分页，可以设置 `pagination=false` 关闭分页。

::: tip
如果关闭了分页，且表格没有设置 `height` | `scroll.y` 和开启 `virtual` 虚拟滚动，表格数据将全量渲染，数据量大将会造成性能问题。
:::
:::demo

table/pagination

:::

### 拖拽排序

支持拖拽表格行调整顺序，支持拖拽表头调整列顺序。支持拖拽表头调整列宽。

- 设置列属性 `resizable = true`, 可以将列变成可拖拽改变宽度的列，通过设置 `minWidth`、`maxWidth` 控制列宽的最小宽度和最大宽度；拖拽调整后的宽度会始终被限制在该范围内。当有些列没有设置 width 时，该列将会是自动伸缩，其它可拖拽的列大小改变时，会重新计算自动伸缩列的宽度。已显式设置 width 的列会保持固定宽度，不会被容器宽度拉伸或分摊。
- 设置列属性 `rowDrag = true`, 该列将添加拖拽图标。rowDrag 同样可以是一个返回 boolean 类型的函数，用来自定义不同的行是否允许 拖拽。
- 设置表格属性 `columnDrag = true`,启用全列拖拽(选择、展开除外)。设置列属性 `drag = true`，单独控制某一列是否可以拖拽。
- 组件内部默认使用当前单元格的内容显示提示，你可以使用 `rowDragGhost` 插槽自定义内容。
- 使用 `rowDragEnd` 事件返回 `promise`，可以做行拖拽排序二次确认是否移动到目标位置。
- 使用 `columnDragEnd` 事件返回 `promise`，可以做列拖拽排序二次确认是否移动到目标位置。
- 行拖拽排序后，组件内部会修改数据源并更新页面显示；如需同步到外部数据源，请使用 `v-model:dataSource` 或监听 `@update:data-source` 自行维护。

::: tip
拖拽是一个很酷的功能，但你要知道当用户刷新或重新获取数据后，状态会被重置，除非你开启了缓存，使用表格属性 `columns-state` 设置缓存及初始状态 `{persistenceType: 'localStorage',persistenceKey: 'dragable-local'}`。

注意：表头分组仅支持叶子节点拖拽修改列宽，表头分组仅支持一级节点拖拽排序。
:::

:::demo

table/dragable

:::

#### 树形拖拽排序

对于带有 `children` 的树形数据，同样可以开启行拖拽排序。拖拽时既支持同层级子节点之间排序，也支持拖拽到其它节点的子节点中。组件内部会维护嵌套数据的位置。

::::demo

table/tree-dragable

::::

### 过滤和排序

对某一列数据进行筛选，使用列的 `filters` 属性来指定需要筛选菜单的列，`onFilter` 用于筛选当前数据，`filterMultiple` 用于指定多选和单选。

除了旧的平铺写法，ProTable 还支持 `filter` 对象配置，也支持函数简写 `filter: (value, record) => boolean`（等价于 `{ onFilter: fn }`，其余属性取默认值）。配置新版 `filter` 后，旧的 `filters` / `filterMultiple` / `onFilter` 不再用于过滤；`filterIcon` / `filterDropdown` 仍可作为自定义表头图标和下拉内容的扩展点，但过滤控件与值以新版 `filter` 配置为准。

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

| 参数        | 说明                                              | 类型                                                                                                                                                                                         |
| ----------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fieldType` | 过滤控件类型，默认从 `valueType` 推导，推导不出默认 `text` | `'text' \| 'textarea' \| 'password' \| 'digit' \| 'digitRange' \| 'date' \| 'dateRange' \| 'time' \| 'timeRange' \| 'select' \| 'radioGroup' \| 'checkboxGroup' \| 'switch' \| 'treeSelect' \| 'cascader'` |
| `fieldProps`| 透传给对应 antd 组件的 props                       | `Record<string, any>`                                                                                                                                                                        |
| `valueEnum` | 值枚举，用于 `select` / `radioGroup` / `checkboxGroup` / `treeSelect` / `cascader`                                                                                                            | `Record<string, ValueEnumType> \| ValueEnumType[] \| ((row) => Record<string, ValueEnumType>)`                                                                                              |
| `defaultValue` | 默认值                                         | `any`                                                                                                                                                                                        |
| `onFilter`  | 新版 `filter` 配置中的自定义前端过滤函数，每条记录调用一次                                          | `(value, record) => boolean`                                                                                                                                                                 |

#### `filter` 函数简写

只需要自定义匹配逻辑时，直接把函数传给 `filter`，与 `sorter: (a, b) => number` 的写法一致：

```ts
{
  dataIndex: 'name',
  title: '姓名',
  filter: (value, record) => record.name.startsWith(value),
}
```

该写法等价于 `filter: { onFilter: ... }`。`fieldType` 仍从列 `valueType` 推导（推导不出默认 `text`），`fieldProps` / `valueEnum` / `defaultValue` 等属性均取默认值；需要配置这些属性时，请使用对象形式并把函数放在 `onFilter` 字段。

#### `filter` 简写与选项来源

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

未提供 `filter.onFilter` 时，根据 `fieldType` 自动匹配过滤规则：

| fieldType                              | 匹配规则                          |
| -------------------------------------- | --------------------------------- |
| `text` / `textarea` / `password` / ... | 字符串包含（忽略大小写）          |
| `digit`                                | 数值相等                          |
| `digitRange` / `timeRange`             | 值在区间内                        |
| `dateRange`                            | 按天比较，包含起止边界            |
| `date` / `dateWeek` / `dateMonth` / `dateQuarter` / `dateYear` | 同一天 / 同一周 / 同一月 / 同一季度 / 同一年（统一按本地时区解析） |
| `dateTime` / `dateTimeRange`           | 时间点相等 / 时间点在区间内       |
| `select` / `radioGroup` / `switch`     | 单值相等                          |
| `checkboxGroup` / `treeSelect` / `cascader` | 多值包含                     |

空值记录（`null` / `undefined` / `''`）不会命中任何默认过滤规则；受控 `filters` 传入空数组（如 `{ status: [] }`）视为清除该列过滤。

#### 复杂 filter 配置

当需要更精细的控制时，`filter` 可以传入对象，在不显式指定 `fieldType` 的情况下通过 `valueType` 推导控件类型，并配合 `fieldProps`、`defaultValue`、`onFilter` 等实现复杂过滤：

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
    // 透传给过滤控件的 props，例如多选、清除、占位提示
    fieldProps: { mode: 'multiple', allowClear: true, placeholder: '请选择状态' },
    // 默认过滤值：多选控件的值是数组，默认值也是数组，元素需与选项值类型一致
    defaultValue: [1],
    // 自定义前端过滤逻辑，value 为当前选中值组成的数组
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

- `fieldProps`: 透传给对应 antd 组件的 props。`allowClear: true` 会在控件内显示清除按钮，`mode: 'multiple'` 开启多选。
- `defaultValue`: 默认过滤值，类型与过滤控件返回值一致（如多选为数组、区间为数组、单值为基本类型）。未使用表格级 `v-model:filters` 时生效；受控时请通过表格级 `filters` 设置初始值，不要与 `defaultFilters` 混用。
- `onFilter`: 自定义前端过滤函数，`(value, record) => boolean`，返回 `true` 表示保留该条记录；`value` 为该列当前的过滤值（单值控件为基础类型，区间为 `[start, end]`，多选为数组），每条记录调用一次。未提供时按默认规则匹配。

##### 清除过滤

- 控件内清除：通过 `filter.fieldProps.allowClear` 开启清除按钮，用户点击即可清空当前列过滤并立即生效。
- 代码清除：使用表格级受控 `v-model:filters`，删除对应 `columnKey` 即可清空该列过滤。

::::demo

table/filter-advanced

::::

#### 完整示例

以下示例覆盖了常用的 `filter.fieldType` 类型：

::::demo

table/filter

::::

对某一列数据进行排序，通过指定列的 `sorter` 属性来指定需要排序的列。`sorter: function(rowA, rowB) { ... }`，rowA、rowB 为比较的两个行数据。
`sorter` 支持对象形式 `{ compare?, multiple?, directions?, showTooltip? }`：`compare` 配置本地排序逻辑，`multiple` 配置多列排序优先级（数字，越大优先级越高），`directions` 配置排序切换顺序（默认 `['asc', 'desc']`），`showTooltip` 配置表头下一次排序的 tooltip 提示（`boolean | TooltipProps`，未设置时回退到表格级 `showSorterTooltip`）。只有对象形式的 `sorter` 才能配置 `directions` 与 `showTooltip`，`sorter: true` 和 `sorter: function` 写法不支持。

::: tip
表格使用 `request` 获取数据时，`sorters` 和 `filters` 值会传递给 `request` 函数，需要配合远程服务使用。`request` 的第 2 个参数 `sorters` 是 `Sorters` map（`{ [columnKey]: 'asc' | 'desc' }`，键为列 `columnKey`）；第 3 个参数 `filters` 为 `{ [columnKey]: value }`，其中 `value` 的形态与表格级 `filters` 一致（新版 `filter` 列为对外格式化后的控件值，旧版 `filters` 列表为选中 key 数组，未过滤为 `null`）。
:::

:::demo

table/sorter-filter

:::

### 受控过滤与排序

通过表格属性 `filters` / `sorters` 在表格级别统一控制过滤和排序状态。

- `filters` / `defaultFilters`：表格级受控 / 默认过滤值，格式为 `TableFilters = Record<string, ColumnFilterValue>`。新版 `filter` 配置列的 `value` 为控件值：单值控件为基础类型，区间为 `[start, end]`，多选为数组；清除后为 `null`。旧版 `filters` 列表列为选中 key 组成的数组（与 antd 一致），清除后为 `[]`。兼容旧的 `[value]` / `[[start, end]]` 包裹写法，会自动解包。受控值优先：只要传入 `filters`，`defaultFilters` 与列级 `filter.defaultValue` 就全部失效，也不会回写到外部 ref；需要初始值时请初始化 `filters` 本身。
- `sorters` / `defaultSorters`：表格级受控 / 默认排序状态，格式为 `Sorters = { [columnKey]: 'asc' | 'desc' }`，键为列 `columnKey`，输入兼容 `'ascend' | 'descend'` 写法；通过 `v-model:sorters` 双向绑定，输出格式与 `update:sorters` 一致。
- 通过 `v-model:filters` / `v-model:sorters` 或 `@update:filters` / `@update:sorters` 监听变化。
- 过滤/排序状态存在初始值时（受控 `filters` / `sorters`，或非受控默认值）视为数据变化：会触发一次 `onChange`（`extra.action === 'init'`），后端模式下的首次 `request` 也会携带归一化后的过滤/排序值；`onFiltersChange` / `onSortersChange` 不因初始化触发。

日期时间类过滤值（`date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 等）对外统一按 `dateFormatter` 格式化，不再输出 dayjs 对象：默认 `'string'` 按列 `valueType` 选格式（`time` → `HH:mm:ss`，`dateTime` → `YYYY-MM-DD HH:mm:ss`，其余 → `YYYY-MM-DD`）；`'number'` 输出时间戳；`false` 保持原始值（显式不格式化）；函数形式由 `fn(dayjsValue, valueType, record, column)` 自定义。区间值 `[start, end]` 的每个元素分别转换。该规则作用于 `v-model:filters` / `update:filters`、`onFiltersChange`、`change` 第 2 参与 `request` 第 3 参 `filters`；内部过滤匹配仍使用原始 dayjs 值，不受影响。旧版 `filters` 列表（key 数组）不受影响。

**多列排序（方案 2）**：只有给列配置了 `sorter.multiple`（数字优先级）才允许多列排序。未配置 `sorter.multiple` 的列，即使在受控 `sorters` 中填入多个列，也**只生效第一个有排序的列**，其余被忽略。该规则同时适用于受控（`sorters`）与非受控（`defaultSorters`），用户点击与外部设置均遵循。

示例中隐藏了查询表单与工具栏，仅展示表格级受控能力。

::::demo

table/table-level-state

::::

### 可选择

在涉及到表单选择、或批量操作场景中，可在数据行前直接单选或多选操作对象。

第一列是联动的选择框。可以通过表格属性 `rowSelection.type` 属性指定选择类型，默认为 `checkbox`。

根据 HTML 标准规范，Radio 选择后是不可以置空的，但的确有置空这类业务需求，我们提供了 `rowSelection.allowCancelRadio` 可以配置是否允许取消选择 Radio。

设置表格属性 `select-row-by-click` 后，点击整行即可切换选中状态；选择框、展开图标、编辑输入框和拖拽手柄的点击不会触发。

多选模式下，设置表格属性 `alwaysShowAlert`，是否显示 `alert`，通过 `alertInfo` 和 `alertActions` 插槽自定义 `alert`。

设置表格属性 `highlightSelectRow`，启用高亮选中行。

:::demo

table/selection

:::

### 受控选中与提示栏

选中项支持 `v-model:selectedRowKeys`（优先级高于 `rowSelection.selectedRowKeys`），提示栏显隐支持 `v-model:showAlert`。

实例方法 `setSelected(keys, rows?)` 会把新 key 追加到已有选中项中并去重，传入 `rows` 可用于跨分页回显；`cleanSelected()` 清空选中。两者都会触发 `update:selectedRowKeys` 与 `rowSelection.onChange`，因此受控用法同样生效。

选中项由空变为非空时，内部会自动把 `showAlert` 置为 `true`；清空选中时置为 `false`。也可以手动关闭提示栏，此时保留选中项但不展示提示栏。

:::demo

table/controlled-selection

:::

### 树形结构

表格支持树形数据的展示，当数据中有 `children` 字段时会自动展示为树形表格，如果不需要或配置为其他字段可以用 `childrenColumnName` 进行配置。

设置表格属性 `indentSize` 以控制每一层的缩进宽度。

当表格内容较多不能一次性完全展示时，通过 `expandedRowRender` 插槽可以添加可展开的额外内容 `#expandedRowRender="{ record }"`，树形表格和可展开表格不能同时使用。

:::demo

table/expand-tree

:::

### 轮询更新数据

配置表格属性 `polling` 可开启定时轮询请求，`polling` 最低不能小于 `2000` ms。轮询模式下不显示 loading。

:::demo

table/polling

:::

### 列状态保持

配置表格属性 `columnsState` 让用户对列宽、顺序等设置进行持久化缓存。`persistenceType` 支持 `localStorage` 和 `sessionStorage`。列顺序持久化需开启 `columnDrag`，列宽持久化需开启 `columnResizable` 或为列设置 `resizable`。

:::demo

table/columns-state

:::

### 上下文菜单

配置表格属性 `hasContextmenuPopup=true` 开启单元格右键菜单，通过 `contextmenuPopup` 插槽自定义菜单内容。

:::demo

table/context-menu

:::

## API

### Props

| 参数                      | 说明                                                                                                                                              | 类型                                                                                      | 默认值                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| animate-rows              | 是否开启动画                                                                                                                                      | `boolean`                                                                                 | -                                                               |
| auto-header-height        | 是否自动表头高度，开启后会全量加载表头部分，有一定的性能损耗                                                                                      | `boolean`                                                                                 | `false`                                                         |
| bordered                  | 是否展示外边框和列边框                                                                                                                            | `boolean`                                                                                 | `false`                                                         |
| columns                   | 表格列的配置描述，具体项见[下表](#column)                                                                                                         | `ProTableColumnType[]`                                                                    | `[]`                                                            |
| children-column-name      | 指定树形结构的列名                                                                                                                                | `string`                                                                                  | `children`                                                      |
| data-source               | 数据数组                                                                                                                                          | `object[]`                                                                                |                                                                 |
| default-expand-all-rows   | 初始时，是否展开所有行                                                                                                                            | `boolean`                                                                                 | `false`                                                         |
| default-expanded-row-keys | 默认展开的行                                                                                                                                      | `string[]`                                                                                | -                                                               |
| deep-watch-data-source    | 是否深度监听 dataSource 变化，开启后会对 dataSource 进行深度监听，有一定的性能损耗                                                                | `boolean`                                                                                 | `false`                                                         |
| deep-watch-columns        | 是否深度监听 columns 变化，开启后会对 columns 进行深度监听，有一定的性能损耗                                                                      | `boolean`                                                                                 | `false`                                                         |
| expanded-row-keys         | 展开的行，控制属性                                                                                                                                | `string[]`                                                                                | -                                                               |
| expand-fixed              | 控制展开图标是否固定，可选 true `left` `right`                                                                                                    | `boolean` \| `string`                                                                     | `false`                                                         |
| expand-row-by-click       | 通过点击行来展开子行                                                                                                                              | `boolean`                                                                                 | `false`                                                         |
| expand-icon-column-index  | 自定义展开按钮的列顺序，`-1` 时不展示                                                                                                             | `number`                                                                                  | -                                                               |
| get-popup-container       | 设置表格内各类浮层的渲染节点，如筛选菜单                                                                                                          | `(triggerNode) => HTMLElement   `                                                         | `() => TableHtmlElement`                                        |
| loading                   | 页面是否加载中                                                                                                                                    | `boolean` \| [SpinProps](https://www.antdv.com/components/spin-cn#api)                    | `false`                                                         |
| pagination                | 分页器，参考[Ant Design Vue Pagination](https://www.antdv.com/components/pagination-cn#api)，设为 false 时不展示和进行分页                                  | `PaginationProps`                                                                         | -                                                               |
| row-class-name            | 表格行的类名                                                                                                                                      | `string \| (record, index, indent?) => string`                                            | -                                                               |
| row-key                   | 表格行 key 的取值，可以是字符串或一个函数                                                                                                         | `string` \| `(record) => string`                                                          | `'id'`                                                          |
| row-selection             | 列表项是否可选择，[配置项](#rowselection)                                                                                                         | `object`                                                                                  | `null`                                                          |
| select-row-by-click       | 是否允许点击整行切换选中状态                                                                                                                      | `boolean`                                                                                 | `false`                                                         |
| scroll                    | 表格是否可滚动，也可以指定滚动区域的宽、高，[配置项](#scroll)                                                                                     | `object `                                                                                 | -                                                               |
| show-header               | 是否显示表头                                                                                                                                      | `boolean`                                                                                 | `true`                                                          |
| show-sorter-tooltip       | 表头是否显示下一次排序的 tooltip 提示。当参数类型为对象时，将被设置为 Tooltip 的属性；列未设置 `sorter.showTooltip` 时以此为准                    | `boolean` \| [TooltipProps](#tooltip)                                                     | `true`                                                          |
| sorters                   | 表格级受控排序状态，格式为 `Sorters = { [columnKey]: 'asc' \| 'desc' }`，支持 `v-model:sorters`                                                   | `Sorters`                                                                                 | -                                                               |
| default-sorters           | 表格级默认排序状态，格式为 `Sorters`                                                                                                             | `Sorters`                                                                                 | -                                                               |
| size                      | 表格大小                                                                                                                                          | `large` \| `middle` \| `small`                                                            | `'middle'`                                                      |
| stripe                    | 是否显示斑马纹                                                                                                                                    | `boolean`                                                                                 | `false`                                                         |
| sticky                    | 设置页面级吸附。`offsetTop`/`offsetHeader` 为吸顶偏移，`offsetBottom` 为吸底偏移；`topSummary`/`bottomSummary` 控制总结栏是否随表头/视口吸底。固定表头（`height`/`scroll.y`/`maxHeight`/`auto-height`）时自动失效 | `boolean \| StickyConfig`                                                                | `true`                                                          |
| pagination-sticky         | 【废弃】仍可用，建议改用 `sticky`。原设置粘性分页和滚动条，`offsetBottom` 为吸底偏移；固定表头或全屏时不生效                                       | `boolean` \| `{offsetBottom?: number }`                                                   | `true`                                                          |
| title                     | 表格标题                                                                                                                                          | `string`                                                                                  | -                                                               |
| sub-title                 | 表格子标题                                                                                                                                        | `string`                                                                                  | -                                                               |
| tooltip                   | 表格标题 提示                                                                                                                                     | `string`                                                                                  | -                                                               |
| indent-size               | 展示树形数据时，每层缩进的宽度，以 px 为单位                                                                                                      | `number`                                                                                  | 15                                                              |
| row-expandable            | 设置是否允许行展开                                                                                                                                | `(record) => boolean`                                                                     | -                                                               |
| row-hover                 | 设置是否显示悬浮效果                                                                                                                              | `boolean`                                                                                 | -                                                               |
| custom-row                | 设置行属性                                                                                                                                        | `Function(record, index)`                                                                 | -                                                               |
| custom-cell               | 设置单元格属性, column 如配置了 `customCell`, 优先使用 column.customCell                                                                          | `Function(obj: {record: any; rowIndex: number; column: ColumnType}) `                     | -                                                               |
| summary-position          | 总结栏位置，`true` / `'bottom'` 等价。不设置时总结栏绝对定位在表体底部，跟随表体滚动                                | `boolean` \| `'top'` \| `'bottom'`                                                        | -                                                               |
| summary                   | 表格级总结栏配置，支持多行、跨列合并。完整字段见 [总结栏单元格配置](#总结栏单元格配置)                              | `TableSummaryConfig[]`                                                                       | -                                                               |
| summary-fixed             | 【废弃】仍可用，等价于 `summary-position`                                                                                                        | `boolean` \| `'top'` \| `'bottom'`                                                        | -                                                               |
| column-drag               | 列表头是否允许拖拽                                                                                                                                | `boolean`                                                                                 | -                                                               |
| x-virtual                 | 横向是否虚拟滚动                                                                                                                                  | `boolean`                                                                                 | -                                                               |
| virtual                   | 是否虚拟滚动，包括横向和竖向                                                                                                                      | `boolean`                                                                                 | `false`                                                         |
| virtual-max-count         | 虚拟滚动时单次最多渲染的行数，默认与原有上限一致                                                                                                  | `number`                                                                                  | `2000`                                                          |
| ignore-cell-key           | 忽略单元格唯一 key，进一步提升自定义组件复用，bodyCell 插槽新增 key 参数，可根据组件情况自行选用。                                                | `boolean`                                                                                 | `false`                                                         |
| row-height                | 配置行高，组件内部默认会根据 size 自动调整高度，如果需要自定义高度可使用该属性                                                                    | `number \| ((record, isExpandRow: boolean, baseHeight: number) => number \| undefined)`   | `undefined`                                                     |
| request                   | 获取 `dataSource` 的方法，第 2 参 `sorters` 为 `Sorters` map（键为 columnKey），第 3 参 `filters` 为过滤值 map                                    | `(params?, sorters, filters, abort: AbortController) => Promise<{data, success?, total?}>` | -                                                               |
| params                    | 用于 `request` 查询的额外参数，一旦变化会触发重新加载                                                                                             | `object`                                                                                  | -                                                               |
| remote-filter-sort        | `request` 模式下强制把过滤和排序交给服务端处理；分页仍按响应是否返回 `total` 自动判断前后端模式                                                   | `boolean`                                                                                 | `false`                                                         |
| manual-request            | 用于 `request` 是否需要手动触发首次请求                                                                                                           | `boolean`                                                                                 | -                                                               |
| polling                   | 用于 `request` 是否自动轮询请求，最低 `2000` ms；函数形式接收当前数据并返回间隔                                                                   | `number \| ((dataSource: RecordType[]) => number)`                                        | -                                                               |
| tool-bar                  | table 标题栏，包含标题和工具栏，设为 `false` 时不显示                                                                                             | `boolean`                                                                                 | `true`                                                          |
| options                   | table 工具栏，设为 `false` 时不显示，[配置项](#optionconfig)                                                                                      | `false \| OptionConfig`                                                                   | `{ search: false, reload: true, density: true, setting: true }` |
| search                    | 是否显示搜索表单，传入对象时为搜索表单的配置                                                                                                      | `false \| SearchConfig`                                                                   | -                                                               |
| column-empty-text         | 空值时的显示，不设置时显示 `-`，`false` 可以关闭此功能                                                                                           | `false \| string`                                                                         | `'-'`                                                           |
| height                    | 表格高度                                                                                                                                          | `number \| string`                                                                        | -                                                               |
| min-height                | 表格最小高度                                                                                                                                      | `number \| string`                                                                        | -                                                               |
| max-height                | 表格最大高度                                                                                                                                      | `number \| string`                                                                        | -                                                               |
| always-show-alert         | 总是展示 `alert`，默认无选择不展示（`rowSelection` 内置属性）                                                                                      | `boolean`                                                                                 | `true`                                                          |
| highlight-select-row      | 单选或多选时是否高亮选中行                                                                                                                        | `boolean`                                                                                 | `false`                                                         |
| card-props                | 表格外层 Card 的属性，设为 `false` 时不包裹 Card                                                                                                  | `CardProps` \\| `boolean`                                                                 | -                                                               |
| card-bordered             | Card 是否有边框，可分别控制查询表单与表格                                                                                                         | `boolean \| { search?: boolean, table?: boolean }`                                        | -                                                               |
| columns-state             | 列状态配置，用于缓存列宽、顺序、显隐等用户设置，[配置项](#columnsstate)                                                                           | `ColumnsState`                                                                            | -                                                               |
| default-data              | 未请求时的默认数据                                                                                                                                | `RecordType[]`                                                                            | `[]`                                                            |
| manual                    | 是否手动触发首次请求                                                                                                                              | `boolean`                                                                                 | `false`                                                         |
| debounce-time             | 搜索防抖时间 (ms)                                                                                                                                 | `number`                                                                                  | -                                                               |
| has-contextmenu-popup     | 是否开启单元格右键菜单                                                                                                                            | `boolean`                                                                                 | `false`                                                         |
| direction                 | 表格排版方向，支持 RTL                                                                                                                            | `'rtl'`                                                                                   | -                                                               |
| show-header-scrollbar     | 是否在表头也显示滚动条                                                                                                                            | `boolean`                                                                                 | `false`                                                         |
| column-resizable          | 是否允许拖拽调整列宽，列的 `resizable` 优先级更高                                                                                                 | `boolean`                                                                                 | -                                                               |
| wrap-text                 | 表格文本是否换行，列的 `wrapText` 优先级更高                                                                                                      | `boolean`                                                                                 | `false`                                                         |
| auto-height               | 表格高度自适应剩余视口，开启后自动进入虚拟滚动；函数形式可修正计算得到的高度                                                                      | `boolean \| ((height: number) => number)`                                                 | `false`                                                         |
| header-height             | 自定义表头行高，数组按表头行依次设置，不足部分使用默认行高                                                                                        | `number \| number[]`                                                                      | -                                                               |
| expand-column-width       | 展开列的宽度                                                                                                                                      | `number`                                                                                  | `48`                                                            |
| expand-icon-type          | 展开图标样式                                                                                                                                      | `'default' \| 'arrow'`                                                                    | `'default'`                                                     |
| expanded-row-render       | 额外的展开行，与 `expandedRowRender` 插槽等价，属性优先                                                                                           | `(opt: { record, index, indent, expanded }) => any`                                       | -                                                               |
| expand-icon               | 自定义展开图标，与 `expandIcon` 插槽等价，属性优先                                                                                                | `(props: { prefixCls, expanded, record, expandable, onExpand }) => any`                   | -                                                               |
| footer                    | 表格底部内容，与 `footer` 插槽等价，属性优先                                                                                                      | `() => any`                                                                               | -                                                               |
| row-hover-delay           | 行悬浮高亮的延迟时间 (ms)                                                                                                                         | `number`                                                                                  | `59`                                                            |
| custom-header-cell        | 设置头部单元格属性，列的 `customHeaderCell` 优先级更高                                                                                            | `(column) => Record<string, any>`                                                         | -                                                               |
| locale                    | 表格国际化文案，覆盖 `ProConfigProvider` 注入的 locale，[配置项](#tablelocale)                                                                    | `TableLocale`                                                                             | -                                                               |
| scroll-x                  | 横向滚动区域宽度，优先级高于 `scroll.x`                                                                                                           | `string \| number`                                                                        | -                                                               |
| horizontal-scroll-sticky  | 【废弃】仍可用，建议改用 `sticky`。原横向滚动条吸底，`offsetBottom` 为吸底偏移；固定表头或全屏时不生效                                             | `boolean \| { offsetBottom?: number }`                                                    | `true`                                                          |
| show-alert                | 是否显示选择提示栏，支持 `v-model:showAlert`                                                                                                      | `boolean`                                                                                 | -                                                               |
| selected-row-keys         | 选中项的 key 数组，支持 `v-model:selectedRowKeys`，优先级高于 `rowSelection.selectedRowKeys`                                                      | `Key[]`                                                                                   | -                                                               |
| editable                  | 表格级编辑配置，[配置项](#表格级-editable-配置)                                                                                                   | `boolean \| TableEditableConfig`                                                          | -                                                               |
| before-search-submit      | 查询表单提交前的参数处理，返回值作为最终查询参数                                                                                                  | `(params: Record<string, any>) => any`                                                    | -                                                               |

- `expandFixed`
  - 当设置为 true 或 `left` 且 `expandIconColumnIndex` 未设置或为 0 时，开启固定
  - 当设置为 true 或 `right` 且 `expandIconColumnIndex` 设置为表格列数时，开启固定
- `hasContextmenuPopup` 由内部根据是否存在 `contextmenuPopup` 插槽自动决定，只要写了该插槽就会开启右键菜单，无需手动设置。
- `size`、`bordered`、`rowKey`、`rowHover`、`columnDrag`、`columnResizable`、`columnEmptyText`、`expandIconType`、`childrenColumnName`、`options`、`cardProps`、`cardBordered`、`pagination` 等未显式传值时，会回退到 `ProConfigProvider` 的 `table` 配置，详见[全局配置](#全局配置)。
- `autoHeight` 与全屏状态都会强制开启虚拟滚动；`virtual` 显式传值时以 `virtual` 为准。
- `rowSelection` 存在时内部强制开启 `preserveSelectedRowKeys`，且 `type='radio'` 时不渲染选择提示栏。

### Events

| 事件名                 | 说明                                                         | 类型                                                                                  |
| ---------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| expandedRowsChange     | 展开的行变化时触发                                           | `(expandedRows) => void`                                                              |
| change                 | 分页、排序、筛选变化或初始值生效时触发，第 3 参为排序状态 map | `(pagination, filters, sorters: Sorters, { action: 'paginate' \| 'sort' \| 'filter' \| 'init' }) => void` |
| data-change            | 内部 dataSource 发生变化时触发                               | `(dataSource: RecordType[]) => void`                                                  |
| update:dataSource      | 内部 dataSource 发生变化时触发，支持 `v-model:dataSource`    | `(dataSource: RecordType[]) => void`                                                  |
| expand                 | 点击展开图标时触发                                           | `(expanded, record) => void`                                                          |
| resizeColumn           | 拖动列时触发, 如果不需要内部自动更改宽度，可以返回 `false`   | `(width, column, action: 'start' \| 'move' \| 'end' ) => boolean \| void`             |
| rowDragEnd             | 拖拽行结束时触发                                             | `(opt: [DragRowEventInfo](#dragroweventinfo)) => boolean \| Promise \| void`          |
| columnDragEnd          | 拖拽列结束时触发                                             | `(opt: [DragColumnEventInfo](#dragcolumneventinfo)) => boolean \| Promise \| void`    |
| cellClick              | 单元格点击事件                                               | `(event: MouseEvent, params: [CellRenderArgs](#cellrenderargs)) => void`              |
| load                   | 数据加载完成时触发                                           | `(dataSource: RecordType[], extra: any) => void`                                      |
| loadingChange          | loading 状态变化时触发                                       | `(loading: boolean \\| SpinProps) => void`                                            |
| requestError           | 请求出错时触发                                               | `(error: Error) => void`                                                              |
| sizeChange             | 表格尺寸变更时触发                                           | `(size: 'large' \\| 'middle' \\| 'small') => void`                                    |
| scroll                 | 表格滚动时触发                                               | `(event: UIEvent) => void`                                                            |
| submit                 | 搜索表单提交时触发                                           | `(params: Record<string, any>) => void`                                               |
| reset                  | 搜索表单重置时触发                                           | `(params: Record<string, any>) => void`                                               |
| keydown                | 表格根节点键盘按下时触发（内部已阻止冒泡）                   | `(event: KeyboardEvent) => void`                                                      |
| update:pagination      | 分页变化时触发，支持 `v-model:pagination`                    | `(pagination: TablePaginationConfig) => void`                                         |
| update:selectedRowKeys | 选中项变化时触发，支持 `v-model:selectedRowKeys`             | `(selectedRowKeys: Key[], selectedRows: RecordType[]) => void`                        |
| update:expandedRowKeys | 展开行变化时触发，支持 `v-model:expandedRowKeys`             | `(expandedRowKeys: Key[]) => void`                                                    |
| update:columns         | 列宽拖拽、列顺序拖拽导致列变化时触发，支持 `v-model:columns` | `(columns: ProTableColumnType[], action: 'resize' \| 'drag') => void`                 |
| update:showAlert       | 选择提示栏显隐变化时触发，支持 `v-model:showAlert`           | `(show: boolean) => void`                                                             |
| update:filters         | 过滤值变化时触发，支持 `v-model:filters`                     | `(filters: TableFilters) => void`                              |
| update:sorters         | 排序状态变化时触发，值为 `Sorters`（`{ [columnKey]: 'asc' \| 'desc' }`），支持 `v-model:sorters` | `(sorters: Sorters) => void`                                                        |
| onFiltersChange        | 过滤值变化（用户操作 / 外部改值 / 列变化均触发，初始渲染不触发）；第 2 参为内部状态，第 3 参仅用户操作时为本次操作的列（`value` 为对外格式化后的值） | `(filters: TableFilters, filterStates: FilterState[], changed?: { columnKey: string; value: ColumnFilterValue }) => void` |
| onSortersChange        | 排序状态变化（用户操作 / 外部改值 / 列变化均触发，初始渲染不触发）；第 1 参为全部列的排序状态 map，第 3 参仅用户操作时为本次操作的列 | `(sorters: Sorters, sortStates: SortState[], changed?: { columnKey: string; sortOrder: SortOrder }) => void` |

### Exposes

| 事件名称         | 说明                                                               | 参数                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| scrollTo         | 滚动到指定位置, 优先级：left > columnIndex > columnKey             | `(pos: {left?: number; top?: number; columnIndex?: number; columnKey?: Key; rowKey?: Key; }, behavior?: 'auto' \| 'smooth') => void` |
| scrollLeft       | 当前横向滚动位置                                                   | `ComputedRef<number>`                                                                                                                |
| scrollTop        | 当前纵向滚动位置                                                   | `ComputedRef<number>`                                                                                                                |
| reload           | 重新加载数据，使用内置`request` 时有效                              | `(resetPageIndex?: boolean) => Promise<void>`                                                                                        |
| reset            | 重置分页等状态                                                     | `() => void`                                                                                                                         |
| clearDataSource  | 清空数据                                                           | `() => void`                                                                                                                         |
| saveEdit         | 校验并保存，返回内部完整数据源                                     | `(rowKey?: Key) => Promise<[err, dataSource]>`                                                                                       |
| saveEditRow      | 校验并保存指定行                                                   | `(rowKey: Key) => Promise<[err, rowData]>`                                                                                           |
| validateAll      | 校验全部编辑单元格                                                 | `() => Promise<TablePromiseErrorData>`                                                                                               |
| clearValidate    | 清空校验错误                                                       | `(scope?: { rowKey?, columnKey? }) => void`                                                                                          |
| removeEditRow    | 从内部数据源删除行，并清除该行单元格的编辑与校验状态               | `(rowKey: Key) => boolean`                                                                                                           |
| bodyRef          | 表格 body 容器 ref                                                 | `Ref<HTMLElement>`                                                                                                                   |
| rootRef          | 表格根容器 ref                                                     | `Ref<HTMLElement>`                                                                                                                   |
| paginationRef    | 分页组件 ref                                                       | `Ref<any>`                                                                                                                           |
| cleanSelected    | 清空选中项                                                         | `(keys?: Key[]) => void`                                                                                                             |
| setSelected      | 追加选中项（与已有选中项合并去重），可一并传入行数据用于跨分页回显 | `(keys: Key[], rows?: RecordType[]) => void`                                                                                         |
| calcTableHeight  | 重新计算表格高度                                                   | `() => Promise<void>`                                                                                                                |
| formAction       | 查询表单 action                                                    | `ProFormActionType`                                                                                                                  |
| formSearchSubmit | 提交查询表单                                                       | `() => void`                                                                                                                         |
| getSearchParams  | 获取查询表单参数                                                   | `() => Record<string, any>`                                                                                                          |
| startEdit        | 进入行或单元格编辑态                                               | `(rowKey: Key, columnKey?: Key) => boolean`                                                                                          |
| stopEdit         | 退出行或单元格编辑态                                               | `(rowKey: Key, columnKey?: Key) => boolean`                                                                                          |
| startEditRow     | 开始整行编辑，仅 `editable.mode='row'` 生效                        | `(rowKey: Key) => boolean`                                                                                                           |
| stopEditRow      | 停止整行编辑，仅 `editable.mode='row'` 生效                        | `(rowKey: Key) => boolean`                                                                                                           |
| validateEdit     | 按 scope 校验全部/指定行/指定单元格（scope 省略时校验全部；指定时需包含 `rowKey`，`columnKey` 可进一步限定到单元格）     | `(scope?: { rowKey?: Key, columnKey?: Key }) => Promise<TablePromiseErrorData>`                                                      |
| getEditData      | 获取编辑变更列表                                                   | `(rowKey?: Key) => EditableChange[]`                                                                                                 |
| clearEdit        | 清空所有编辑态                                                     | `() => void`                                                                                                                         |
| addEditRow       | 新增一条记录并进入编辑态                                           | `(record: RecordType, position?: 'top' \| 'bottom') => boolean`                                                                      |

### Slots

| 插槽名               | 说明                                                           | 类型                                                    |
| -------------------- | -------------------------------------------------------------- | ------------------------------------------------------- |
| bodyCell             | 个性化单元格                                                   | [CellRenderArgs](#cellrenderargs)                       |
| headerCell           | 个性化头部单元格                                               | `{title, column}`                                       |
| customFilterDropdown | 自定义筛选菜单，需要配合 `column.customFilterDropdown` 使用    | [FilterDropdownProps](#filterdropdownprops)             |
| customFilterIcon     | 自定义筛选图标                                                 | `{filtered, column}`                                    |
| emptyText            | 自定义空数据时的显示内容                                       | -                                                       |
| summary              | 总结栏，配合 `ProTableSummaryRow` / `ProTableSummaryCell` 使用 | -                                                       |
| rowDragGhost         | 自定义拖拽行时的提示内容                                       | [RowDragGhostArg](#rowdragghost)                        |
| columnDragGhost      | 自定义拖拽列时的提示内容                                       | [ColumnDragGhostArg](#columndragghost)                  |
| menuPopup            | 自定义筛选菜单弹出内容                                         | [MenuPopupArg](#MenuPopupArg)                           |
| menuIcon             | 自定义筛选菜单图标                                             | `{column, filtered}`                                    |
| expandedRowRender    | 额外的展开行                                                   | `{record, index, indent, expanded}`                     |
| expandIcon           | 自定义展开图标                                                 | `{ prefixCls, expanded, record, expandable, onExpand }` |
| contextmenuPopup     | 单元格右键菜单内容，写了该插槽即自动开启右键菜单               | [ContextmenuPopupArg](#contextmenupopuparg)             |
| toolbarActions       | 工具栏操作区                                                   | [ToolBarArg](#toolbararg) & `{ setParams }`             |
| toolbar              | 工具栏内容区                                                   | [ToolBarArg](#toolbararg)                               |
| alertInfo            | 选择提示信息（配合 `rowSelection`）                            | [AlertArg](#alertarg)                                   |
| alertActions         | 选择提示操作区（配合 rowSelection）                            | [AlertArg](#alertarg)                                   |
| alert                | 完全自定义选择提示栏                                           | [AlertArg](#alertarg)                                   |
| tooltipTitle         | 单元格 tooltip 内容                                            | [CellRenderArgs](#cellrenderargs)                       |
| headerCellPopover    | 表头气泡卡片内容                                               | `{ title, column }`                                     |
| searchExtra          | 查询表单额外操作区                                             | [ToolBarArg](#toolbararg) & `{ setParams }`             |
| toolbarTop           | 工具栏顶部内容                                                 | [ToolBarArg](#toolbararg)                               |
| toolbarBottom        | 工具栏底部内容                                                 | [ToolBarArg](#toolbararg)                               |
| title                | 表格标题区                                                     | [ToolBarArg](#toolbararg)                               |
| footer               | 表格底部内容                                                   | -                                                       |

> `expandIcon`、`expandedRowRender`、`footer` 同名属性优先级高于插槽。

#### ToolBarArg {#toolbararg}

工具栏相关插槽（`toolbar` / `title` / `toolbarActions` / `toolbarTop` / `toolbarBottom` / `searchExtra`）统一接收：

```ts
interface ToolBarArg {
  selectedRowKeys: Key[]
  selectedRows: RecordType[]
  actionsRef: TableActionType & { fullScreen: () => void }
  searchParams: Record<string, any>
  onCleanSelected: () => void
}
```

`toolbarActions` 与 `searchExtra` 额外提供 `setParams`，可直接改写查询参数。

#### AlertArg

```ts
interface AlertArg {
  actionsRef: Ref // 操作区 DOM 引用
  selectedRowKeys: Key[] // 当前选中的 key
  selectedRows: RecordType[] // 当前选中的行数据
  onCleanSelected: () => void // 清空选中
}
```

#### ContextmenuPopupArg {#contextmenupopuparg}

```ts
type ContextmenuPopupArg = Partial<CellRenderArgs> & {
  event: MouseEvent // 右键事件对象
  isExpand?: boolean // 当前行是否处于展开态
  hidePopup: () => void // 关闭右键菜单
}
```

### Column {#column}

| 属性                       | 描述                                                                                                                                                                                                                                         | 类型                                                                                                             | 默认值            |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------- |
| key                        | 确定这个列的唯一值，一般用于 `dataIndex` 重复的情况                                                                                                                                                                                          | `string` \| `number`                                                                                             | -                 |
| dataIndex                  | 与实体映射的 key，映射到查询表单中的 `name`，数组会被转化 [a,b] => Entity.a.b                                                                                                                                                                 | `string` \| `number` \| `readonly (string \| number)[]`                                                          | -                 |
| title                      | 与 antd 中基本相同，但是支持通过传入一个方法                                                                                                                                                                                                 | `string \| number \| object \| ((props: ColumnTitleProps) => any)`                                               | -                 |
| tooltip                    | 单元格是否显示 tooltip，它和 ellipsis.showTitle 是独立不相关的功能，`tooltip` 内容需要额外通过 `tooltip.title` 或 `cellTooltip` 插槽传递。设置为 true 时，使用 cellTooltip 内容。                                                            | `true \| CellTooltip`                                                                                            | -                 |
| ellipsis                   | 超过宽度将自动省略。设置为 true 时，showTitle 默认为 true，支持多行省略                                                                                                                                                                      | `boolean` \| `{showTitle?: boolean,  line?: number}`                                                             | -                 |
| align                      | 设置列的对齐方式                                                                                                                                                                                                                             | `left` \| `right` \| `center`                                                                                    | `'left'`          |
| fixed                      | 列是否固定，可选 true(等效于 left)                                                                                                                                                                                                           | `left` \| `right` \| `true`                                                                                      | `false`           |
| width                      | 列宽度（像素）；显式设置后保持固定，不参与剩余宽度分配，详见「列宽分配规则」                                                                                                                                                                 | `number`                                                                                                         | -                 |
| minWidth                   | 拖动列最小宽度，会受到表格自动调整分配宽度影响                                                                                                                                                                                               | `number`                                                                                                         | 50                |
| maxWidth                   | 拖动列最大宽度，会受到表格自动调整分配宽度影响                                                                                                                                                                                               | `number`                                                                                                         | -                 |
| resizable                  | 是否可拖动调整宽度，此时 width 必须是 number 类型, 仅支持叶子结点                                                                                                                                                                            | `boolean`                                                                                                        | `false`           |
| autoHeight                 | 是否启用自动行高                                                                                                                                                                                                                             | `boolean`                                                                                                        | `false`           |
| hidden                     | 隐藏列，一般不会使用                                                                                                                                                                                                                         | `boolean`                                                                                                        | `false`           |
| sorter                     | 排序配置。`true` 开启单列排序；`CompareFn` 为本地排序函数（参考 [Array.sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) 的 compareFunction）；对象形式 `{ compare?, multiple?, directions?, showTooltip? }`：`compare` 为本地排序函数，`multiple` 为多列排序优先级（数字，只有配置了 `multiple` 的列才参与多列排序），`directions` 为排序切换顺序（默认 `['asc', 'desc']`），`showTooltip` 为表头 tooltip 提示（`boolean \| TooltipProps`，未设置时回退到表格级 `showSorterTooltip`）。`directions` / `showTooltip` 仅在对象形式下生效 | `boolean \| CompareFn \| { compare?: CompareFn, multiple?: number, directions?: SortOrder[], showTooltip?: boolean \| TooltipProps }` | -                 |
| valueEnum                  | 值的枚举，会自动转化把值当成 key 来取出要显示的内容，有color会生成 `Tag`                                                                                                                                                                      | `Record<string, ValueEnumType> \| ValueEnumType[] \| ((row: RecordType) => Record<string, ValueEnumType>)`       | -                 |
| valueStatus                | 单元格状态，设置颜色，内置`'success' \| 'processing' \| 'error' \| 'warning'` 状态，还可以返回自定义颜色值                                                                                                                                    | `ValueStatus \| ((value: any, row: RecordType, valueEnum?: ValueEnumType) => ValueStatus)`                       | -                 |
| renderText                 | 类似 table 的 render，但是必须返回 string，如果只是希望转化枚举，可以使用 valueEnum                                                                                                                                                          | `(text: any, record: RecordType, rowIndex: number, pageIndex: number) => string \| number`                       | -                 |
| copy                       | 只读单元格点击复制原始值；为 `true` 时整格点击复制，为对象时可开启图标复制或自定义复制内容；自定义渲染和编辑态不生效                                                                                                                         | `boolean` \| `{ icon?: boolean, text?: string \| (text, record, rowIndex) => string }`                           | `false`           |
| hideInSearch               | 在查询表单中不展示此项                                                                                                                                                                                                                       | `boolean`                                                                                                        | -                 |
| hideInTable                | 在 Table 中不展示此列                                                                                                                                                                                                                        | `boolean`                                                                                                        | -                 |
| hideInSetting              | 在列设置中不展示此列                                                                                                                                                                                                                         | `boolean`                                                                                                        | -                 |
| filters                    | 表头的筛选菜单项（旧写法，与 `filter` 互斥）`                                                                                                                                                                                                | `ColumnFilterItem[]`（支持 `children` 级联）                                                                     | -                 |
| filterMultiple             | 是否多选 `                                                                                                                                                                                                                                   | `boolean`                                                                                                        | `true`            |
| onFilter                   | 筛选表单处理                                                                                                                                                                                                                                 | `(value: string \| number \| boolean, record: RecordType) => boolean`                                            | -                 |
| filter                     | 表头过滤配置，支持函数简写（等价于 `{ onFilter: fn }`），配置后 `filters` / `filterMultiple` 等旧属性失效。配置 `filter.field` 可自定义对外输出字段名：单值为一个字段名，区间用 `'start\|end'` 拆成两个；原列 key 保留，别名作为增量输出，全部对外过滤出口生效。                                                                                                                                      | `boolean \| ((value, record) => boolean) \| FilterConfig`                                                        | -                 |
| disable                    | 列设置中`disabled` 的状态                                                                                                                                                                                                                     | `boolean` \| `{ checkbox: boolean; }`                                                                            | -                 |
| headerTooltip              | 会在列 title 旁边展示一个 icon，鼠标浮动之后展示，值为`true` 时使用title作为提示，查询表单项中的 `tooltp`                                                                                                                                      | `string` \| `true`                                                                                               | -                 |
| showCellPopover            | 会在列 title 旁边展示一个 icon，鼠标浮动之后展示气泡卡片。                                                                                                                                                                                   | `boolean` \| [PopoverProps](https://www.antdv.com/components/popover-cn#api)                                     | -                 |
| colSpan                    | 表头列合并,设置为 0 时，不渲染                                                                                                                                                                                                               | `number`                                                                                                         | -                 |
| rowSpan                    | 表体行合并，设置为 0 时，不渲染。配合 `customRender` 返回 `{ props: { rowSpan } }` 使用                                                                                                                                                      | `number`                                                                                                         | -                 |
| customCell                 | 设置单元格属性                                                                                                                                                                                                                               | `Function(obj: {record: any; rowIndex: number; column: ColumnType})`                                             | -                 |
| customHeaderCell           | 设置头部单元格属性                                                                                                                                                                                                                           | `Function(column)`                                                                                               | -                 |
| customRender               | 生成复杂数据的渲染函数，参数分别为当前行的值，当前行数据，行索引，@return 里面可以设置表格行/列合并,可参考 demo 表格行/列合并                                                                                                                | `(opt: { value, text, record, index, column, startEdit, stopEdit, saveEdit, isEditing }) => any \| RenderedCell` | -                 |
| editable                   | 可编辑单元格配置，`true` 使用默认编辑器，[配置项](#列级-editable-配置)                                                                                                                                                                       | `boolean \| EditableColumnConfig`                                                                                | -                 |
| summary                    | 列级总结栏配置，`true` 自动对当前列求和。完整字段见 [总结栏单元格配置](#总结栏单元格配置)                                                                 | `boolean \| TableColumnSummaryConfig`                                                                             | -            |
| rowDrag                    | 当前列添加拖拽手柄                                                                                                                                                                                                                           | `boolean \| (arg: { record: RecordType; column: ColumnType }) => boolean`                                        | -                 |
| drag                       | 当前列允许拖拽排序，配合表格 `columnDrag` 属性使用                                                                                                                                                                                           | `boolean`                                                                                                        | -                 |
| flex                       | CSS flex-grow 值，用于 flex 布局时列宽分配                                                                                                                                                                                                   | `number`                                                                                                         | -                 |
| wrapText                   | 列文本是否换行，可配合 `autoHeight` 让行高随内容自适应                                                                                                                                                                                       | `boolean`                                                                                                        | `false`           |
| class                      | 列的类名                                                                                                                                                                                                                                     | `string`                                                                                                         | -                 |
| className                  | 列的 CSS 类名（同 `class`）                                                                                                                                                                                                                  | `string`                                                                                                         | -                 |
| showFilter                 | 列头是否显示筛选图标                                                                                                                                                                                                                         | `boolean`                                                                                                        | `true`            |
| showMenu                   | 列头是否显示菜单图标，`'hover'` 表示悬浮时才显示                                                                                                                                                                                             | `boolean \| 'hover'`                                                                                             | `true`            |
| getPopupContainer          | 弹出层（筛选下拉框等）渲染的父节点                                                                                                                                                                                                           | `(triggerNode: HTMLElement) => HTMLElement`                                                                      | -                 |
| filterIcon                 | 自定义筛选图标                                                                                                                                                                                                                               | `(opt: { filtered: boolean, column: ColumnType }) => any`                                                        | -                 |
| filterDropdown             | 自定义筛选菜单                                                                                                                                                                                                                               | `(props: FilterDropdownProps) => VNode`                                                                          | -                 |
| filterDropdownOpen         | 筛选菜单手动控制展开                                                                                                                                                                                                                         | `boolean`                                                                                                        | -                 |
| onFilterDropdownOpenChange | 筛选菜单展开/关闭回调                                                                                                                                                                                                                        | `(open: boolean) => void`                                                                                        | -                 |
| customFilterDropdown       | 自定义整列筛选，菜单需要自行控制关闭                                                                                                                                                                                                         | `boolean`                                                                                                        | `false`           |
| search                     | 搜索表单中为此列单独配置，可覆盖全局 search 的列配置                                                                                                                                                                                         | `ProFormItemType`                                                                                                | -                 |
| fieldType                  | 查询表单组件类型，参考 [表单 fieldType](/component/form#fieldtype-列表)                                                                                                                                                                      | `ProFieldType`                                                                                                   | -                 |
| valueType                  | 列值的只读展示类型，支持字符串或 `(record, type) => valueType`；只影响展示，不影响搜索和编辑                                                                                                                                                 | `string \| ((record, type) => string)`                                                                           | -                 |
| initialValue               | 查询表单项的初始值                                                                                                                                                                                                                           | `any`                                                                                                            | -                 |
| label                      | 列的标签，表格和查询表单均可使用                                                                                                                                                                                                             | `string`                                                                                                         | -                 |
| options                    | 查询表单中 Select/Radio 等组件选项                                                                                                                                                                                                           | `{ label: string, value: any }[]`                                                                                | -                 |
| placeholder                | 查询表单项的 placeholder                                                                                                                                                                                                                     | `string`                                                                                                         | -                 |
| fieldProps                 | 查询表单组件属性透传，用于配置 Select/Input 等组件原生属性                                                                                                                                                                                   | `Record<string, any> \\| ((formData, action, rowData) => Record<string, any>)`                                   | -                 |
| formItemProps              | 透传给查询表单 Form.Item 的属性                                                                                                                                                                                                              | `Record<string, any> \\| ((formData, config) => Record<string, any>)`                                            | -                 |
| disabled                   | 禁用查询表单项                                                                                                                                                                                                                               | `boolean \\| ((formData, rowData) => boolean)`                                                                   | -                 |
| request                    | 异步获取选项数据，适用于 Select/Radio 等组件                                                                                                                                                                                                 | `(params: Record<string, any>, index?: number) => Promise<any[]>`                                                | -                 |
| dependencies               | 依赖字段的 name，当依赖项值变化时会触发 `request` 和 `fieldProps` 重新执行                                                                                                                                                                   | `string[]`                                                                                                       | -                 |
| rules                      | 查询表单校验规则                                                                                                                                                                                                                             | `FormItemProps['rules'] \\| ((formData, action, rowData) => FormItemProps['rules'])`                             | -                 |
| children                   | 表格分组使用                                                                                                                                                                                                                                 | `ProTableColumnType[]`                                                                                           | -                 |

### StickyConfig

| 属性          | 说明                                                         | 类型                                                         | 默认值  |
| ------------- | ------------------------------------------------------------ | ------------------------------------------------------------ | ------- |
| offsetTop     | 吸顶基准偏移，兼容旧字段 `offsetHeader`                      | `number`                                                     | `0`     |
| offsetBottom  | 吸底基准偏移，分页器与横向滚动条共同使用                     | `number`                                                     | `0`     |
| header        | 表头是否吸顶                                                 | `boolean`                                                    | `true`  |
| topSummary    | 顶部总结栏是否随表头吸顶                                     | `boolean`                                                    | `true`  |
| bottomSummary | 底部总结栏是否吸底                                           | `boolean`                                                    | `true`  |
| pagination    | 分页器是否吸底，可额外指定 `{ offset: number }`              | `boolean \| { offset?: number }`                            | `true`  |
| scrollbar     | 横向滚动条是否吸底                                           | `boolean`                                                    | `true`  |
| container     | 声明滚动容器，仅用于校验祖先链可滚动性，不改变定位实现       | `string \| HTMLElement \| (() => HTMLElement \| undefined)` | -       |

### Scroll

| 参数                     | 说明                                                                                                                                                          | 类型                     | 默认值 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------ |
| scrollToFirstRowOnChange | 当分页、排序、筛选变化后是否滚动到表格顶部                                                                                                                    | boolean                  | -      |
| x                        | 设置横向滚动，也可用于指定滚动区域的宽，可以设置为像素值，百分比，true 和 ['max-content'](https://developer.mozilla.org/zh-CN/docs/Web/CSS/width#max-content) | string \| number \| true | -      |
| y                        | 设置纵向滚动，也可用于指定滚动区域的高，可以设置为像素值                                                                                                      | string \| number         | -      |

- `scroll.x` 会被表格属性 `scroll-x` 覆盖；`scroll.y` 未设置时依次回退到 `height`、`max-height`。
- `scrollToFirstRowOnChange` 默认为 `true`，显式设置为 `false` 才会在分页/排序/筛选变化后保持滚动位置。

### RowSelection

选择功能的配置。

| 参数                    | 说明                                                                                  | 类型                                                                                | 默认值     |
| ----------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------- |
| checkStrictly           | checkable 状态下节点选择完全受控（父子数据选中状态不再关联）                          | `boolean`                                                                           | `true`     |
| columnWidth             | 自定义列表选择框宽度                                                                  | `string \| number`                                                                  | -          |
| columnTitle             | 自定义列表选择框标题                                                                  | `string \| VNode \| (() => VNode)`                                                  | -          |
| fixed                   | 把选择框列固定在左边                                                                  | boolean                                                                             | -          |
| allowCancelRadio        | 是否允许取消单选                                                                      | boolean                                                                             | -          |
| getCheckboxProps        | 选择框的默认属性配置                                                                  | `(record) => Partial<CheckboxProps>`                                                | -          |
| hideSelectAll           | 隐藏全选勾选框与自定义选择项                                                          | boolean                                                                             | false      |
| preserveSelectedRowKeys | 当数据被删除时仍然保留选项的 `key`（组件内部已开启）                                  | boolean                                                                             | `true`     |
| defaultSelectedRowKeys  | 默认选中项的 key 数组                                                                 | `Key[]`                                                                             | `[]`       |
| selectedRowKeys         | 指定选中项的 key 数组，需要和 onChange 配合；也可用组件上的 `v-model:selectedRowKeys` | `Key[]`                                                                             | `[]`       |
| selections              | 自定义选择项 [配置项](#selection), 设为 `true` 时使用默认选择项                       | object\[] \| boolean                                                                | true       |
| type                    | 多选/单选，`checkbox` or `radio`                                                      | `'checkbox' \| 'radio'`                                                             | `checkbox` |
| onChange                | 选中项发生变化时的回调                                                                | `(selectedRowKeys: Key[], selectedRows: RecordType[]) => void`                      | -          |
| onSelect                | 用户手动选择/取消选择某列的回调                                                       | `(record, selected, selectedRows, nativeEvent) => void`                             | -          |
| onSelectMultiple        | 用户手动多选/取消多选（Shift 连选）的回调                                             | `(selected: boolean, selectedRows: RecordType[], changeRows: RecordType[]) => void` | -          |
| onSelectAll             | （已废弃，请用 `onChange`）用户手动选择/取消选择所有列的回调                          | Function(selected, selectedRows, changeRows)                                        | -          |
| onSelectInvert          | （已废弃，请用 `onChange`）用户手动选择反选的回调                                     | `(selectedRowKeys: Key[]) => void`                                                  | -          |
| onSelectNone            | 用户清空选择的回调                                                                    | `() => void`                                                                        | -          |
| renderCell              | 自定义选择框单元格                                                                    | `(checked: boolean, record, index, originNode) => any`                              | -          |

### ValueEnum

valueEnum 需要传入一个枚举，ProTable 会自动根据值获取响应的枚举，并且在 form 中生成一个下拉框。看起来是这样的：

```js
const valueEnum = {
  open: {
    text: '未解决',
    color: 'error',
  },
  closed: {
    text: '已解决',
    color: 'success',
  },
}

// 也可以设置为一个function
const valueEnum = (row) =>
  row.isMe
    ? {
        open: {
          text: '未解决',
          color: 'error',
        },
        closed: {
          text: '已解决',
          color: 'success',
        },
      }
    : {
        open: {
          text: '等待解决',
          color: 'error',
        },
        closed: {
          text: '已回应',
          color: 'success',
        },
      }

// 也可以直接传数组，value 取自每一项的 value 字段
const valueEnum = [
  { text: '未解决', value: 'open', status: 'Error' },
  { text: '已解决', value: 'closed', status: 'Success' },
]
```

枚举项类型：

```ts
type ValueEnumType = {
  text: string | number // 展示文本
  label?: string | number // 表单选项文本，缺省用 text
  status?: string // Badge 状态
  color?: string // 文本颜色，优先级低于 status
  disabled?: boolean // 表单选项是否禁用
  value?: string | number | boolean // 数组形式时的取值
  children?: ValueEnumType[] // 级联选项
}
```

- 对象形式以 key 作为单元格值；数组形式以 `value` 作为单元格值。
- 传函数时会在每次渲染该行时调用，可按行数据返回不同枚举。
- `valueEnum` 同时作用于表格展示与查询表单的下拉选项。

## 类型声明

### CellTooltip

```ts
export interface CellTooltip {
  placement?:
    | 'top'
    | 'left'
    | 'right'
    | 'bottom'
    | 'topLeft'
    | 'topRight'
    | 'bottomLeft'
    | 'bottomRight'
    | 'leftTop'
    | 'leftBottom'
    | 'rightTop'
    | 'rightBottom'
  color?: string
  overlayStyle?: CSSProperties
  overlayInnerStyle?: CSSProperties
  overlayClassName?: string
  openClassName?: string
  title?: (args: CellRenderArgs) => any
  align?: TooltipAlignConfig
  // 默认鼠标移入单元格后就会显示，你可以通过该函数自定义是否显示，isEllipsis 是内部计算出的当前单元格是否触发了 ellipsis
  shouldOpen?: (isEllipsis: boolean, args: CellRenderArgs) => boolean // 4.2.4
  // 是否允许进入 tooltip，默认允许
  allowEnter?: boolean // 4.2.4
}
```

### CellRenderArgs

```ts
export type CellRenderArgs = {
  record: any
  column: ColumnType<DefaultRecordType> | ColumnGroupType<DefaultRecordType>
  text: any
  value: any
  index: number // 当前页内的行索引
  oldValue?: any // 编辑态下修改前的值
  recordIndexs: number[] // 树形数据中的层级索引
  startEdit: () => void
  stopEdit: () => void
  isEditing: boolean
  saving: boolean
}
```

### RowDragGhostArg

```ts
interface DragRowsHandleInfo {
  y: number
  top: number
  height: number
  rowKey: Key
  centerY: number
  record: DefaultRecordType
  indexs: number[] // 这是一个索引数组，用以支持树形结构
}

export interface RowDragGhostArg<RecordT, ColumnT> {
  record: RecordT
  column: ColumnT
  icon: VNode
  allowed: boolean
  dragging: boolean
  event: MouseEvent | Touch
  preTargetInfo: DragRowsHandleInfo | null
  nextTargetInfo: DragRowsHandleInfo | null
}
```

### DragRowEventInfo

```ts
export interface DragRowEventInfo {
  top: number
  height: number
  record: DefaultRecordType
  dir: 'down' | 'up'
  rowKey: Key
  event: MouseEvent | Touch
  column: ColumnType
  preTargetInfo: DragRowsHandleInfo | null
  nextTargetInfo: DragRowsHandleInfo | null
  fromIndexs: number[] // 这是一个索引数组，用以支持树形结构
  insertToRowKey: Key
}
```

### DragColumnEventInfo

```ts
export interface DragColumnEventInfo {
  event: MouseEvent | Touch
  column: ColumnType
  targetColumn: ColumnType
  dir: 'left' | 'right'
}
```

### ColumnDragGhostArg

```ts
export interface ColumnDragGhostArg<ColumnT> {
  column: ColumnT
  icon: VNode
  allowed: boolean
  dragging: boolean
  event: MouseEvent | Touch
  targetColumn: ColumnT
}
```

```

### FilterDropdownProps

```ts
interface FilterDropdownProps {
  prefixCls: string
  setSelectedKeys: (selectedKeys: Key[]) => void
  selectedKeys: Key[]
  confirm: (param?: FilterConfirmProps) => void
  clearFilters?: () => void
  filters?: ColumnFilterItem[]
  open: boolean // 菜单是否展开（旧字段 visible 已废弃）
  column: ColumnType
}

interface FilterConfirmProps {
  closeDropdown: boolean
}
```

## 其它类型 {#other-types}

### SortOrder / Sorters / ValueStatus {#sortorder}

```ts
// 排序方向：'asc' | 'desc' 为原生格式（sorters、update:sorters 均按此输出），'ascend' | 'descend' 为兼容 antd 的输入写法
type SortOrder = 'desc' | 'asc' | 'descend' | 'ascend' | null
// 表格级排序状态：键为列 columnKey，值为该列排序方向
type Sorters = Record<string, SortOrder>
type CompareFn<T> = (a: T, b: T, sortOrder?: SortOrder) => number

// 单元格状态色
type ValueStatus = 'success' | 'processing' | 'error' | 'warning' | string | undefined
```

`SorterResult`（含 `order` 字段）、`SortState.sortOrder`、`normalizeSortOrder` 为内部实现，不对外暴露为参数结构；对外排序状态统一使用 `Sorters`。

### ColumnFilterValue / TableFilters / ProTableFilters {#tablefilters}

```ts
// 单列过滤值：旧版 filters 列表为选中 key 数组（FilterKey = any[] | null），新版 filter 列为控件值
type ColumnFilterValue = FilterKey | string | number | boolean | object
// 表格级过滤值 map：键为列 columnKey，与 Sorters 对称
type TableFilters = Record<string, ColumnFilterValue>
// 对外导出别名，与 ProTableSorters 对称
type ProTableFilters = TableFilters
```

`ColumnFilterValue` 的形态：旧版 `filters` 列表为选中 key 数组（未过滤为 `null`）；新版 `filter` 列为单值基础类型（字符串 / 数字 / 布尔）、区间 `[start, end]` 或多选数组，日期类对外按 `dateFormatter` 转为字符串或数字，未过滤为 `null`。

### TableLocale

```ts
interface TableLocale {
  filterTitle?: string
  filterConfirm?: any
  filterReset?: any
  filterEmptyText?: any
  emptyText?: any | (() => any)
  selectAll?: any
  selectNone?: any
  selectInvert?: any
  selectionAll?: any
  sortTitle?: string
  expand?: string
  collapse?: string
  triggerDesc?: string
  triggerAsc?: string
  cancelSort?: string
}
```

### OptionConfig

```ts
type OptionsType = boolean | ((e: any, action?: UseFetchDataAction) => void)

type OptionConfig = {
  density?: boolean // 密度切换
  filter?: boolean // 列筛选入口
  fullScreen?: OptionsType // 全屏按钮，函数形式可接管点击
  reload?: OptionsType // 刷新按钮，函数形式可接管点击
  setting?: boolean | SettingOptionType // 列设置
  search?: (OptionSearchProps & { name?: string }) | boolean // 关键字搜索
}

type SettingOptionType = {
  draggable?: boolean // 列设置中是否可拖拽排序
  checkable?: boolean // 列设置中是否可勾选显隐
  checkedReset?: boolean // 是否显示重置按钮
  listsHeight?: number // 列设置列表高度
}
```

### ColumnsState

`columns-state` 属性类型：

```ts
type ColumnStateType = {
  persistenceType?: 'localStorage' | 'sessionStorage'
  persistenceKey?: string
  defaultValue?: Record<string, ColumnsState>
  value?: Record<string, ColumnsState>
  onChange?: (map: Record<string, ColumnsState>) => void
}

type ColumnsState = {
  show?: boolean
  fixed?: true | 'left' | 'right'
  order?: number
  width?: number
  disable?: boolean | { checkbox: boolean }
}
```

### SearchConfig

`search` 属性为 `false` 或 `ProQueryFilterProps` 加下列字段：

```ts
type SearchConfig = ProQueryFilterProps & {
  cardProps?: CardProps | boolean
  tabName?: string // 多 Tab 查询时的字段名
  style?: CSSProperties
}
```

## 全局配置

ProTable 的常用配置可以通过 `ProConfigProvider` 的 `table` 字段统一设置。组件上显式传入的 props 优先级更高。

:::demo 表格全局配置
table/global-config
:::

| 配置                           | 作用                                                       |
| ------------------------------ | ---------------------------------------------------------- |
| animateRows                    | 行动画                                                     |
| bordered / cardBordered        | 表格与卡片边框                                             |
| cardProps                      | 外层卡片属性，`false` 时不包裹卡片                         |
| childrenColumnName             | 树形数据子节点字段名                                       |
| expandRowByClick               | 点击整行展开                                               |
| selectRowByClick               | 点击整行切换选中                                           |
| rowKey                         | 默认行 key                                                 |
| size                           | 表格密度                                                   |
| columnDrag / columnResizable   | 列拖拽与列宽调整                                           |
| editErrorDisplay               | 编辑校验错误展示方式：`inline` / `tooltip`                 |
| expandIconType                 | 展开图标样式                                               |
| rowHover                       | 行悬浮高亮                                                 |
| sticky                         | 页面级吸附默认配置，支持 `offsetTop` / `offsetBottom` / `topSummary` / `bottomSummary` |
| summaryPosition                  | 总结栏默认位置（`'top'` / `'bottom'`） |
| summaryFixed                   | 【废弃】等价于 `summaryPosition` |
| columnEmptyText                | 空值占位文本                                               |
| highlightSelectRow             | 选中行高亮                                                 |
| options                        | 工具栏按钮配置                                             |
| pagination                     | 分页默认配置                                               |
| pagination.fieldNames          | 修改 request 收到的分页参数名                              |

`pagination.fieldNames` 会让 `request` 的参数名发生变化，例如改成 `pageNum` 后，`params.current` 就拿不到页码。

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#table)。
