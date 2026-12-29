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
import PdTableEditableLifecycle from '../examples/table/editable-lifecycle.vue'
import PdTableEditableInstanceApi from '../examples/table/editable-instance-api.vue'
import PdTableEditableColumnAdvanced from '../examples/table/editable-column-advanced.vue'
import PdTableEditableCustomComponent from '../examples/table/editable-custom-component.vue'
import PdTableEditableFieldTypes from '../examples/table/editable-field-types.vue'
import PdTableEditableAutoHeight from '../examples/table/editable-auto-height.vue'
import PdTableEditableValidation from '../examples/table/editable-validation.vue'
import PdFormEditableFormValidator from '../examples/form/editable-form-validator.vue'
import PdTableEditableVirtualLarge from '../examples/table/editable-virtual-large.vue'
</vp-script>

# ProTable - 可编辑表格

`ProTable` 内置可编辑能力，支持**单元格编辑**和**整行编辑**。两种方式可以单独使用，也可以组合使用。

所有编辑配置统一使用 `editable`：**列级 `editable`** 描述单元格如何编辑，**表格级 `editable`** 描述编辑模式、编辑行和保存行为。表格级 `editable` 支持 `boolean` 简写（`true` 等价于默认配置），列级 `editable` 支持 `boolean` 简写（`true` 使用默认编辑器）。

表格级 `editable.mode` 支持 `cell`（单元格编辑）和 `row`（整行编辑）。列级 `editable` 可用 `fieldType` 选择内置编辑器，也可用 `component` 指定任意自定义组件；`component` 优先级最高。自定义组件需要支持 `value` 与 `update:value`，建议同时支持 `change`（触发表格校验与提交），完整契约见下文。

**推荐优先使用 `valueType`**：当列配置了 `valueType` 且未指定 `editable.component` / `editable.fieldType` 时，表格会自动按 `valueType` 选择对应的内置编辑器，例如 `valueType: 'select'` 使用 Select、`valueType: 'date'` 使用 DatePicker、`valueType: 'switch'` 使用 Switch。这样可以把“显示格式化”和“编辑组件”统一在列配置里描述，不必重复声明；只有希望编辑态与只读展示使用不同控件（或显式指定编辑器）时，才在 `editable` 中指定 `fieldType` 覆盖推断结果。

## 整行编辑

行编辑模式下点击单元格不会进入编辑态，只通过操作列的「编辑」按钮（或实例方法 `startEditRow(rowKey)` / `startEdit(rowKey)`）激活；每行操作列提供「编辑 / 保存 / 取消」按钮；操作列通过 `customRender` 的布尔参数 `isEditing` 判断当前行是否处于编辑态，通过布尔参数 `saving` 判断当前行是否正在保存，无需在外部维护 `editKeys` 或各行的 loading 状态。示例的 `onSave` 用 600ms 延迟模拟异步接口，保存期间按钮会显示 loading。示例工具栏提供 `onlyOne` 开关，可在单行编辑和多行编辑间切换；单行模式下已有编辑行时会阻止新增或切换并提示，从多行切换为单行时会清空已有编辑行。校验失败会阻止保存，并在表格上方显示结果。`startEditRow(rowKey)` 只让已有行进入编辑；新增行请使用 `addEditRow(record)`，它会先插入数据再进入编辑。

```ts
const tableRef = ref<ProTableInstance>()

const editable = {
  mode: 'row' as const,
  onlyOne: true,
  onSave: async (row, changes) => {
    await api.update(row, changes)
  },
}

const columns = [
  { title: '姓名', dataIndex: 'name', editable: { rules: [{ required: true }] } },
  {
    title: '操作',
    key: 'action',
    customRender: ({ record, isEditing, saving, startEdit, stopEdit, saveEdit }) =>
      isEditing
        ? h(Space, null, {
            default: () => [
              h(AButton, { type: 'link', loading: saving, onClick: () => saveEdit(record.id) }, () => '保存'),
              h(AButton, { type: 'link', onClick: () => stopEdit(record.id) }, () => '取消'),
            ],
          })
        : h(AButton, { type: 'link', onClick: () => startEdit(record.id) }, () => '编辑'),
  },
]
```

::::demo

table/editable

::::

## 单元格编辑

所有配置 `editable` 的数据列均可编辑，编辑器默认占满单元格宽度；示例使用列级 `keepEdit` 函数让第一行按行数据默认进入编辑态，并在顶部提供校验和保存按钮。cell 模式下单元格校验通过后立即写回内部数据；调用 `saveEdit()` 可批量校验并写回，并触发 `onSave`。

::::demo

table/cell-editable

::::

## 编辑组件

可编辑列支持直接使用 antd 表单控件或 `fieldType` 作为编辑器：

完整的内置编辑器列表见文末 [相关 API](#相关-api)。

`fieldType` 也接受 kebab-case 写法（如 `tree-select`、`date-range`），内部会自动转驼峰；不支持的值会回退到 `text` 并给出一次警告。上表以内的编辑器**优先用 `valueType`**（自动推断展示与编辑组件），仅当编辑与展示不同或需显式指定编辑器时再传 `fieldType`；只有自定义 Vue 组件、或需要按行数据动态选择编辑器时，才用 `editable.component`（组件或 `(context) => Component` 函数）。`component` 优先级最高，存在时忽略 `fieldType`。

日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 由表格自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker/EditableColor 默认开启 `allowClear`，可通过 `editable.fieldProps.allowClear: false` 覆盖。输入类组件默认 placeholder 为「请输入」，选择类为「请选择」，日期/时间区间类为 `['请选择', '请选择']`，`digitRange` 为 `['请输入', '请输入']`（走国际化文案），`color` 与其他选择类一致为「请选择」（走国际化），placeholder 颜色与 antdv 的 `colorTextPlaceholder` 一致，可通过 `editable.fieldProps.placeholder` 覆盖。`color` 编辑器与 Form 的 `color` 字段一致：展示色块与大写 HEX 值，点击色块打开取色器，点击清除图标后值为 `undefined`。选择类组件（Select/TreeSelect/Cascader/AutoComplete/日期时间类）遇到空字符串时按未选择处理（传给组件的值为 `undefined`），placeholder 正常显示。配置列的 `valueEnum` 后，普通渲染展示对应文本，编辑时自动作为选项来源，无需再在 `editable.fieldProps.options` 中重复配置；若未配置 `valueEnum` 但编辑组件通过 `fieldProps.options` / `treeData` 提供了选项，普通渲染同样会尝试把值映射成对应文本，保证退出编辑后看到的是中文 label 而不是原始 value。普通渲染还内置了展示格式化：数组按 valueEnum 映射后以 `、` 连接，boolean 显示「是/否」，dayjs 显示格式化字符串（`customRender` 仍优先，且不影响编辑态）。所有编辑器（含 Switch/CheckboxGroup/RadioGroup/Rate）在 `editMode: 'active'` 下点击编辑容器与弹层之外的区域都会提交并退出，`onChange` 回调收到实际值。编辑态容器保留 1px 内边距：未开启 `autoHeight` 的列容器高度跟随表格 `size`、内部组件垂直居中，同行被其它列撑高时不变形；开启 `autoHeight` 的列容器按内容自动撑高、内部组件顶部对齐。RadioGroup/CheckboxGroup 选项会自动换行且文字不被压缩。日期时间值必须与编辑器 `format` 匹配：例如 `valueType: 'dateTime'` 会推断为 `fieldType: 'date'`（默认 `YYYY-MM-DD`），若数据是 `'2026-03-01 12:00:00'` 这类带时间的字符串，需显式传 `editable.fieldProps.format: 'YYYY-MM-DD HH:mm:ss'`，否则严格解析失败后原始字符串传给 antd DatePicker 会触发 `date.locale is not a function` 错误。

::::demo

form/editable-components

::::

下例用 `fieldType` 逐一演示全部 20 种内置编辑器（含 `color`、`digitRange`）、kebab-case 写法（如 `date-range`）、非法值回退 `text` 并告警，以及 `valueType` 自动推断（`money` → `digit`、`dateTime` → `date`、`digitRange` → `digitRange`）、`allowClear: false` 与 `format` 覆盖。

::::demo

table/editable-field-types

::::

## 编辑模式（大批量编辑）

cell 模式下通过表格级 `editable.editMode` 选择编辑态呈现方式，默认 `'active'`：

- `'active'`（默认）：所有可编辑单元格默认普通渲染，点击/双击才挂载表单项并自动聚焦；点击编辑容器及弹出层之外的任意区域（含页面空白、非聚焦单元格）时先提交并校验，通过则退出、失败则保持编辑态，期间可继续激活其他单元格（失败单元格与新单元格并存）。激活新单元格时会先提交并校验其他单元格，通过后关闭，只保留校验失败者与新激活者，不依赖失焦事件是否触发。这样 Switch / CheckboxGroup / RadioGroup 等无法可靠聚焦的控件也能正常失活。
- `'always'`：所有可编辑单元格常驻编辑态，适合整表直接填写的场景。

列级 `keepEdit` 支持布尔值或 `(context) => boolean`，可覆盖表格级 `editMode`：在 `'active'` 下设 `keepEdit: true` 可让某列常驻编辑且不参与失焦退出；在 `'always'` 下设 `keepEdit: false` 可让某列按需激活。`validateAll` 仍覆盖常驻编辑单元格。自动聚焦仅发生在点击/双击激活（`startEdit`）时，常驻编辑单元格随页面挂载不会抢占焦点，避免浏览器把视口外的输入框滚动进视口导致页面加载即跳位。

性能提示：只读展示态下，若列未配置 `valueEnum` 但配置了 `editable.fieldProps`（尤其是函数形式），表格仍会为每个可见单元格调用一次该函数以获取 `options` / `treeData` 作为展示文本兜底；大表格高频滚动时，建议避免在 `fieldProps` 函数内做昂贵计算，或优先使用 `valueEnum` / 静态 `options`。

下例可切换开关对比两种模式。试试：点击单元格后直接输入（自动聚焦）；清空「姓名」后失焦（保持编辑态并显示红色三角），再点击其他单元格（两者并存）；修正后失焦（自动退出）。上方日志会显示数据变化与校验结果。

注意：`editMode: 'active'` 下 `isEditing` 完全依赖 `editCellKeys`。父组件通过 `v-model:data-source`（或 `update:data-source`）把表格抛出的同一个数组回写时，编辑状态会保留，可以边编辑边回写；只有传入新的数组引用（如重新请求数据、对数据做拷贝）才会触发 `clearEdit()` 并卸载正在编辑的单元格。

::::demo

table/editable-single-active

::::

## 大数据量虚拟滚动

开启 `virtual` 并设置 `scroll.y` 后，可编辑表格只挂载可视窗口内的单元格，支持 20,000 / 50,000 行级别的数据编辑。下例提供「启用可编辑」与「常驻编辑（always）」开关，可对比普通表格与不同编辑模式下的滚动手感，并展示数据生成耗时与 `onSave` 写回耗时。开启 `editMode: 'active'`（默认）时未激活单元格保持普通渲染，适合大批量数据场景。

:::::demo

table/editable-virtual-large

:::::

## 联动选项

`dependencies` 中声明依赖字段后，对应列的 `request` 会在依赖值变化时触发，`params` 会包含当前 `rowKey` 和所有依赖字段值。依赖变化时当前单元格值会自动清空；相同 `request` 且参数完全一致（含 `rowKey`）时会复用请求结果，避免同一单元格重复远程调用。下例中修改省份后，城市值会被清空并重新请求，表格上方展示调用次数和收到的参数。

```ts
{
  title: '城市',
  dataIndex: 'city',
  editable: {
    fieldType: 'select',
    dependencies: ['province'],
    request: async ({ rowKey, province }) => {
      const data = await api.getCities(province)
      return data.map((item) => ({ label: item.name, value: item.id }))
    },
  },
}
```

::::demo

table/editable-dependencies

::::

## 表格级 editable 配置

表格级 `editable` 类型为 `boolean | TableEditableConfig`；`true` 表示使用默认配置（cell 模式、`editMode: 'active'`、点击触发）。

完整属性列表见文末 [相关 API](#相关-api)。

`editKeys` 为受控编辑行时，请配合 `onChange` 自行更新；未传 `editKeys` 时由表格内部维护编辑行，`defaultEditKeys` 只作为初始值（传了 `editKeys` 时以 `editKeys` 为准）。`onSave` 返回 `false` 或 `{ success: false }`（包括 Promise resolve 为该值）时，表格不会把编辑缓存写回数据源，也不会退出编辑态；返回其他值视为成功。

补充几个回调的触发时机：

- `onChange(keys)` 在行进入/退出编辑、保存完成写回、`clearEdit()` 时都会触发，参数为变化后的编辑行 key 数组；外部受控修改 `editKeys` 不会触发。
- `onCancel(keys)` 只在 row 模式下调用 `stopEdit(rowKey)` 且该行确实处于编辑态时触发；cell 模式退出单元格、调用 `clearEdit()` 不会触发。
- `onOnlyOneReject(keys)` 在 `onlyOne: true` 且已有编辑行时阻止新增/切换触发，未配置时显示默认提示「同一时间只能编辑一行」。
- `onlyOne: true` 会截断初始编辑行，只保留第一个 key。

下例可切换受控 `editKeys` / 非受控 `defaultEditKeys`、`onlyOne` 与 `onSave` 失败开关，观察各回调日志，以及 `data-change` / `update:dataSource` 的触发。操作列直接使用 `customRender` 注入的 `startEdit` / `stopEdit` / `saveEdit` 参数。

::::demo

table/editable-lifecycle

::::

## 列级 editable 配置

列级 `editable` 类型为 `boolean | EditableColumnConfig`；`true` 表示使用默认编辑器（结合 `valueType` 自动推断）。

完整属性列表见文末 [相关 API](#相关-api)。

## 编辑态自动行高

默认情况下，编辑态容器高度跟随表格 `size` 对应的行高（保留 1px 内边距），容器内组件垂直居中，不为单元格挂载尺寸观察器。多行文本（`textarea`）、多选 select（tag 换行）、换行选项组（`checkboxGroup` / `radioGroup`）等高度会随内容增长的编辑器，如需在编辑态撑开行高、完整显示内容，在**列上**配置 `autoHeight: true` 即可：

```ts
{
  title: '备注',
  dataIndex: 'remark',
  valueType: 'textarea',
  editable: true,
  autoHeight: true, // 只读态与编辑态均按内容自动撑开行高
}
```

`autoHeight` 是列级开关，同时作用于只读态与编辑态：开启后该列编辑容器高度由内容自动撑开、内部组件顶部对齐，并挂载 `ResizeObserver` 参与行高测量；退出编辑态时缓存同步回退，行高回退到只读态对应高度（内容不超限时即 `size` 对应高度）。未开启的列容器高度跟随表格 `size`、内部组件垂直居中，不挂观察器，避免全表开启带来的性能开销，因此不建议对所有列默认开启。自定义编辑器同样适用，只需在列上开启 `autoHeight`。`textarea` 若希望随输入内容自动增高，可配合 `editable.fieldProps.autoSize: true`；`select` 多选 tag 换行、`checkboxGroup` / `radioGroup` 选项换行在开启 `autoHeight` 后会自动撑开行高。下例常驻编辑态展示全部编辑组件，带 `*` 的列配置了必填、字数/数值范围、最少选项等校验规则，可点击「清空必填项并校验」查看校验提示与行高联动；关闭开关后切换为点击单元格编辑，可观察退出编辑态后的行高回退。

::::demo

table/editable-auto-height

::::

### 全列开启 autoHeight 样式对照

如需查看所有列统一开启列级 `autoHeight: true` 时的样式，可参考下例：常驻编辑态展示全部编辑组件，便于对照各控件在自动行高模式下的高度与对齐表现。全表开启会为每格挂载 `ResizeObserver`，生产环境建议仅对内容会撑高的列开启。

::::demo

table/editable-auto-height-all

::::

## 编辑上下文 context

`fieldProps`、`rules`、`keepEdit`、`editable`、`disabled` 的函数形式接收同一个 context；`onChange` 的 `rest` 最后一项、 `onEdited`、`valueGetter`、`valueSetter` 的参数也是该 context。

各字段类型与说明见文末 [相关 API](#相关-api)。

`updateRecord(patch)` 与 `setFieldValue(dataIndex, value)` 只修改编辑态行，不递归触发 `onChange`。例如按行数据动态设置输入框是否禁用：

```ts
{
  title: '备注',
  dataIndex: 'remark',
  editable: {
    disabled: ({ record }) => !!record.locked,
    fieldProps: ({ record }) => ({
      placeholder: record.locked ? '该行已锁定' : '请输入备注',
    }),
  },
}
```

`disabled` 为 `true` 时编辑器禁用；传函数可按行数据判断。未配置 `disabled` 时仍兼容在 `fieldProps` 里直接传 `disabled`，同时配置时以 `disabled` 为准。

## 自定义编辑器组件（component）

内置编辑器用 `fieldType` 即可；只有**自定义 Vue 组件**或**按行动态选择编辑器**时才用 `editable.component`。想知道怎么写、看哪个示例，按需求对照下表：

| 需求 | 示例 | 看点 |
| ---- | ---- | ---- |
| 自定义一个编辑器组件（遵循契约） | `table/editable-custom-component` 的 `ScoreEditor` | `value` / `update:value` / `change` 契约、`expose focus()`，见下方示例与代码 |
| 自定义编辑器带多个弹出层 | `table/editable-custom-component` 的 `PopupSelectEditor` | `expose getPopupElement()` / `isPopupOpen()` 识别弹层内点击，不失活 |
| 按行数据选择不同编辑器 | `table/editable-custom-component` 的 `dynamicEditor`、`table/editable-column-advanced` 的 `value` 列 | `component: ({ record }) => Component` 函数形式 |
| 列级高级配置（component/fieldProps/rules 函数形式、值转换、联动） | `table/editable-column-advanced` | 见该示例说明 |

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

自定义组件需要遵循以下契约，完整清单见文末 [相关 API](#相关-api)。

`fieldProps` 中 `value`、`options`、`onChange` 由表格接管：`value` 用编辑态值覆盖，`options` 与 `valueEnum`/`request` 合并后传入，`onChange` 由表格触发校验与提交（原 `fieldProps.onChange` 仍会在提交时调用，并收到 `context`）。其余字段（含 `disabled`、自定义属性）会透传给自定义组件；`loading` 与 `status` 由表格状态覆盖，`disabled` 若同时在列级配置则以列级为准。

内置 antd 弹出类编辑器（Select / TreeSelect / Cascader / AutoComplete / DatePicker / RangePicker / TimePicker / TimeRangePicker）的弹层默认挂在 body，表格已内置识别。自定义组件若有弹层（挂在 body 或 Teleport），建议通过 `expose` 暴露 `getPopupElement()`（可返回多个弹层 DOM，支持级联/并列弹层）或 `isPopupOpen()`；无法修改第三方组件源码时可用列级 `popupSelector` 指定弹层选择器。弹层内选值不会失活，点击编辑容器与所有弹层之外才提交并退出。

自定义组件的最小实现（完整可运行版本见下一示例 `table/editable-custom-component` 的 `ScoreEditor` 与 `PopupSelectEditor`）：

```ts
import { defineComponent, h, ref } from 'vue'
import { Rate } from 'ant-design-vue'

const ScoreEditor = defineComponent({
  props: { value: { type: Number, default: 0 }, disabled: Boolean },
  emits: ['update:value', 'change'],
  setup(props, { emit, expose }) {
    const rootRef = ref()
    expose({ focus: () => rootRef.value?.querySelector('[tabindex]')?.focus() })
    return () =>
      h('div', { ref: rootRef, style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } }, [
        h(Rate, {
          value: props.value,
          disabled: props.disabled,
          'onUpdate:value': (next: number) => {
            emit('update:value', next) // 同步值
            emit('change', next) // 触发表格校验与提交
          },
        }),
      ])
  },
})
```

`fieldProps.onChange`（或 `editable.onChange`）的 `rest` 最后一项是 context，可用 `setFieldValue` 修改同行其他字段：

```ts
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

```ts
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

说明：`valueSetter` 会被等待执行，但其返回值仍会被忽略，必须通过 `updateValue` / `setFieldValue` / `updateRecord` 显式写回；内部随后会统一把编辑值同步到编辑缓存。`valueGetter` 返回 `undefined` 时会回退到原始单元格值。

Select 编辑器未传 `editable.fieldProps.options` 时会自动使用列的 `valueEnum` 生成选项，优先级为 `request 结果 > fieldProps.options > valueEnum`。显式传入 `options: []` 表示不展示选项，不会回退到 `valueEnum`。`valueEnum` 的 key 为字符串，数字类型的值需要使用字符串 key 才能正确回显。`request` 带 200ms 防抖，相同参数（含 `rowKey`）的结果会缓存复用，缓存条目上限 100，请求失败的结果会被移除。

下例演示 `component` 的正确使用场景：自定义评分组件（遵循 `value` / `update:value` / `change` 契约并 `expose focus()`）、带多个 Teleport 弹层的优先级选择器（`expose getPopupElement()` / `isPopupOpen()`），以及按行数据动态选择 InputNumber / Input 编辑器。

::::demo

table/editable-custom-component

::::

下例集中演示列级高级配置：`component` / `fieldProps` / `rules` 的函数形式、按单元格的 `editable` 布尔与函数、`onEdited`、`valueGetter` / `valueSetter` 的值转换、`fieldProps.onChange` 中用 `context.setFieldValue` 联动同行字段、`required: false` 优先于 `rules.required`，以及列级 `editErrorDisplay: 'inline'` 覆盖表格级配置。

::::demo

table/editable-column-advanced

::::

## 校验规则 EditRule

`editable.rules` 支持静态数组或 `(context) => EditRule[]`，规则会在编辑值变化时执行。常用字段：

常用字段见文末 [相关 API](#相关-api)。

一条规则可同时组合多个约束（如 `{ required: true, number: true, min: 0, max: 120, message: '...' }`），逐一校验，任一约束不满足即失败。校验结果 `TablePromiseErrorData` 结构为 `{ errors: ErrorListObjectType[], errorMap: TableErrorListMap, data?: DefaultRecordType[] }`，其中 `errors` 为失败单元格列表，`errorMap` 以单元格 key 为键存放错误列表。以下情况会跳过校验：值与原值相同且原值非空；非必填的空值（空数组且 `min > 0` 仍会校验）。中文按 2 个字符计算长度。

下例演示 `whitespace` / `enum` / `len` / `telnumber` / `idcard` / `validator` 异步校验 / `type: 'warning'` 等规则，并输出 `errors` 与 `errorMap`。

::::demo

table/editable-validation

::::

## 可编辑校验错误展示

`editable.editErrorDisplay` 支持 `inline` 和 `tooltip`，默认 `tooltip`。列级 `editable.editErrorDisplay` 可覆盖表格级配置，表格级配置可覆盖 ConfigProvider 的 `table.editErrorDisplay`。

- `inline`：错误文本显示在单元格右侧并垂直居中，不撑高行高，超长时省略，hover 显示完整内容。
- `tooltip`：每个校验失败的单元格显示红色三角（紧贴单元格左上角），鼠标移到三角上时显示红底白字的错误提示。可编辑态的内置编辑器会撑满单元格并保留 1px 间距，`Switch` 等紧凑组件保持原尺寸，`Slider` 只撑满宽度；自定义编辑器（`component`）只撑满宽度、由单元格容器垂直居中，根节点结构不受固定高度约束。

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

## 事件与插槽

可编辑状态主要通过表格级 `editable` 的回调获取；同时表格提供 `data-change` / `update:dataSource` 事件，以及 `bodyCell` 插槽 / `customRender` 的编辑相关参数（`isEditing`、`saving`、`startEdit`、`stopEdit`、`saveEdit`），详见文末 [相关 API](#相关-api)。校验行、保存、取消等生命周期事件请使用表格级 `editable.onChange` / `onValidate` / `onSave` / `onCancel`；`customRender` 还包含 ant-design-vue 原有的 `text`、`record`、`index` 等参数。

## 编辑实例方法

通过 `ref` 获取 `ProTableInstance`（即 `TableExposeType`）后调用以下方法：

见文末 [相关 API](#相关-api)。

`saveEdit` / `saveEditRow` 返回 Promise，会等待 `editable.onSave` 的异步结果完成后再写回。`onSave(record, changes)` 的第一个参数始终是当前保存行对象，可直接提交后端；第二个参数是该行实际变更字段数组，每项含 `rowKey`、`columnKey`、`value`、`record`、`originRecord`（`EditableChange`）。批量保存多行时，会按行依次调用 `onSave`，每次只传入当前行及其变更字段。保存期间每行会维护 `saving` 状态，可通过 `customRender` / `bodyCell` 的布尔参数 `saving` 给当前行按钮设置 loading，无需在表格外按行维护 loading。

`saveEdit` 的错误对象 `EditableSaveError` 有三种：`validate`（校验失败，含 `errors` / `errorMap`）、`save`（`onSave` 返回失败，原因在 `reason`）、`row`（`rowKey` 未找到）。`startEdit` / `stopEdit` / `startEditRow` / `stopEditRow` / `addEditRow` / `removeEditRow` 返回 `boolean`，表示操作是否成功（例如 `onlyOne` 阻止或行不存在时返回 `false`）。

`validateEdit(scope)` 的 `columnKey` 必须和 `rowKey` 一起传，只传 `columnKey` 匹配不到任何单元格。`saveEditRow(rowKey)` 仅在 row 模式下校验并调用 `onSave`；非 row 模式直接返回当前行，不校验也不调用 `onSave`。`getEditData(rowKey?)` 返回编辑缓存中的字段（默认全部字段），不传 `rowKey` 时返回所有编辑行；只有 `saveEdit` 内部取的是「仅变更字段」。

下例逐个演示全部实例方法、返回结构与三类 `EditableSaveError`。

::::demo

table/editable-instance-api

::::

`addEditRow(record)` 会同时写入内部 `rawData` 并 emit `update:dataSource`，调用方只需监听 `@update:data-source` 同步数据，不要手动先 push `dataSource`（会导致重复插入）。组件内部会在下一 tick 自动重新进入编辑态。

:::: tip 注意
表格内部维护独立的 `rawData`，`props.dataSource` 只在初始化和父级更新时覆盖内部数据。cell 模式校验通过后立即写回内部数据；row 模式编辑中的值保存在内部编辑缓存中，调用 `saveEdit()` 成功后才写回。内部数据变化会同时触发 `data-change` 和 `update:dataSource`，支持 `v-model:dataSource`。传入新的数组引用（重新请求、拷贝数据）会清空编辑态。
::::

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

`createProTableValidator` 在校验失败时抛出一个 `Error`，除 `message` 外还带有 `errors` 与 `errorMap`（类型 `ProTableValidationError`），可在 `Form` 的 `finishFailed` 中读取以定位失败单元格。

::::demo

form/editable-form-validator

::::

如果希望可编辑表格直接作为表单项（主表单 + 明细表格），使用 `ProForm` 的 [`fieldType: 'editableTable'`](./form.md#可编辑表格)（`ProFieldType.EDITABLE_TABLE`）。表单项的值就是行数据数组，单元格编辑、增删行实时同步给表单，提交、重置、只读、禁用均由 `ProForm` 统一管理，无需再调用 `saveEdit()`。支持 `columns`、`rowKey`、`creatorRecord`、`creatorButtonProps`、`deleteButtonProps`、`max`、`min` 等 `fieldProps`，详见 [ProForm 可编辑表格文档](./form.md#可编辑表格)。


## 相关 API

### 表格级 editable 配置

| 属性             | 说明                                                                                     | 类型                                                                                   | 默认值      |
| ---------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------- |
| mode             | 编辑模式                                                                                 | `'cell' \| 'row'`                                                                      | `'cell'`    |
| editMode         | cell 模式下编辑态呈现方式：`'active'` 点击激活、失焦退出；`'always'` 全部常驻编辑；列级 `keepEdit` 可覆盖 | `'active' \| 'always'`                                                           | `'active'`  |
| trigger          | 单元格编辑触发事件                                                                       | `'click' \| 'dblclick'`                                                                | `'click'`   |
| editErrorDisplay | 校验错误展示方式                                                                         | `'inline' \| 'tooltip'`                                                                | `'tooltip'` |
| editKeys         | 行编辑模式下处于编辑态的行 key                                                           | `Key[]`                                                                                | `[]`        |
| defaultEditKeys  | 非受控模式下的初始编辑行                                                                 | `Key[]`                                                                                | `[]`        |
| onlyOne          | 行编辑模式下同时只允许一行处于编辑态，新增/切换会被阻止并提示                            | `boolean`                                                                              | `false`     |
| onOnlyOneReject  | `onlyOne` 阻止编辑时触发，未配置时使用默认提示                                           | `(keys: Key[]) => void`                                                                | -           |
| onChange         | 编辑行变化时触发                                                                         | `(keys: Key[]) => void`                                                                | -           |
| onSave           | 调用 `saveEdit` / `saveEditRow` 校验通过后触发（cell 模式同样触发），返回 `false` 或 `{ success: false }` 可中止写回；`record` 始终为当前保存行（批量保存时按行调用多次），`changes` 为该行实际变更字段数组（含 `record` / `originRecord`） | `(record, changes: EditableChange[]) => void \| boolean \| EditableSaveResult \| Promise<any>` | -           |
| onCancel         | 取消编辑时触发                                                                           | `(keys: Key[]) => void`                                                                | -           |
| onValidate       | 校验完成后触发                                                                           | `(result: TablePromiseErrorData) => void`                                              | -           |

### 列级 editable 配置

| 属性             | 说明                                                                    | 类型                                        | 默认值  |
| ---------------- | ----------------------------------------------------------------------- | ------------------------------------------- | ------- |
| component        | 自定义编辑器，优先级最高；存在时忽略 fieldType                          | `Component \| (context) => Component`       | -       |
| fieldType        | 编辑器类型，取 ProFieldType 可编辑子集（20 种，支持 kebab-case）       | `EditableFieldType`                         | `text`  |
| trigger          | 进入编辑态的触发事件，覆盖表格级配置                                    | `'click' \| 'dblclick'` 或数组              | -       |
| keepEdit         | 覆盖表格级 `editMode`，控制单元格是否常驻编辑态（`'always'` 下设 `false` 可按需激活） | `boolean \| (context) => boolean`  | -       |
| editable         | 是否允许编辑，支持布尔值与按行数据判断                                  | `boolean \| (context) => boolean`           | -       |
| popupSelector    | 自定义编辑器弹出层选择器，弹层内点击不失活（无法修改组件源码时使用）    | `string`                                    | -       |
| fieldProps       | 透传给编辑组件的属性，支持函数形式                                      | `object \| (context) => object`             | -       |
| onChange         | 编辑值变化回调，`rest` 最后一项为 `context`；`fieldProps.onChange` 优先 | `(value, ...rest) => void`                  | -       |
| rules            | 校验规则                                                                | `EditRule[] \| (context) => EditRule[]`     | -       |
| onEdited         | 编辑器卸载时触发                                                        | `(context) => void`                         | -       |
| request          | 异步加载编辑组件选项                                                    | `(params) => Promise<Option[]>`             | -       |
| dependencies     | 选项联动依赖字段，自动注入 `request` 参数                               | `DataIndex[]`                               | -       |
| required         | 表头是否显示必填星号，`false` 优先于 rules                              | `boolean`                                   | -       |
| disabled         | 是否禁用编辑器，支持按行数据判断，优先于 `fieldProps.disabled`          | `boolean \| (context) => boolean`           | -       |
| editErrorDisplay | 校验错误展示方式，覆盖表格级配置                                        | `'inline' \| 'tooltip'`                     | -       |
| valueGetter      | 自定义读取单元格值                                                      | `(context) => any`                          | -       |
| valueSetter      | 自定义写回单元格值                                                      | `(context) => boolean \| Promise<any>`      | -       |

### 内置编辑器 fieldType

| `fieldType`    | 编辑器         | 说明                                   |
| -------------- | -------------- | -------------------------------------- |
| `text`         | Input          | 默认值                                 |
| `digit`        | InputNumber    | 数字输入                               |
| `digitRange`   | EditableDigitRange | 数字区间输入，值为 `[min, max]`     |
| `textarea`     | Input.TextArea | 多行文本                               |
| `password`     | Input.Password | 密码输入                               |
| `select`       | Select         | 下拉选择，支持 `valueEnum` / `options` |
| `treeSelect`   | TreeSelect     | 树形选择                               |
| `cascader`     | Cascader       | 级联选择                               |
| `autoComplete` | AutoComplete   | 自动补全                               |
| `checkbox`     | Checkbox       | 单项勾选                               |
| `checkboxGroup`| CheckboxGroup  | 多选组                                 |
| `radioGroup`   | RadioGroup     | 单选组                                 |
| `switch`       | Switch         | 开关                                   |
| `slider`       | Slider         | 滑动输入                               |
| `rate`         | Rate           | 评分                                   |
| `color`        | EditableColor  | 颜色选择（与 Form color 一致，支持清除） |
| `date`         | DatePicker     | 日期                                   |
| `dateRange`    | RangePicker    | 日期区间                               |
| `time`         | TimePicker     | 时间                                   |
| `timeRange`    | TimeRangePicker| 时间区间                               |

### 编辑上下文 context

| 字段           | 类型                                              | 说明                                                        |
| -------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| value          | `any`                                             | 当前单元格值                                                |
| record         | `T`                                               | 当前行数据                                                  |
| recordIndexs   | `number[]`                                        | 当前行的索引路径（层级表格为多级索引）                      |
| column         | `{ key?: Key; dataIndex?: DataIndex }`            | 当前列信息                                                  |
| updateValue    | `(value: any) => void`                            | 更新当前单元格的编辑值                                      |
| updateRecord   | `(patch: Partial<T>) => void`                     | 更新当前行的多个字段（仅编辑态）                            |
| setFieldValue  | `(dataIndex: DataIndex, value: any) => void`      | 更新同行指定字段（仅编辑态）                                |

### 自定义编辑器契约

| 类别   | 名称                       | 说明                                                     |
| ------ | -------------------------- | -------------------------------------------------------- |
| prop   | `value`                    | 当前编辑值                                               |
| prop   | `options`                  | 由 request / fieldProps.options / valueEnum 解析出的选项 |
| prop   | `loading`                  | request 加载状态                                         |
| prop   | `status`                   | 校验错误时为 `error`                                     |
| prop   | `disabled`                 | 列级 `editable.disabled` 或 `fieldProps.disabled`，列级优先 |
| prop   | `...fieldProps`            | 列级 `fieldProps` 对象（或函数返回值）中的其余字段原样透传 |
| prop   | `style`                    | 自动撑满单元格宽度，并与 `fieldProps.style` 合并          |
| event  | `update:value`             | 同步编辑值                                               |
| event  | `change`                   | 触发表格校验与提交，仅 `update:value` 不会提交           |
| expose | `focus()`                  | 可选，供单元格自动聚焦                                   |
| expose | `getPopupElement()`        | 可选，返回当前打开的弹层 DOM（单个或数组），命中时不失活 |
| expose | `isPopupOpen()`            | 可选，弹层打开状态，无法提供 DOM 时的兜底                |

### 校验规则 EditRule

| 字段       | 类型                       | 说明                                                       |
| ---------- | -------------------------- | ---------------------------------------------------------- |
| required   | `boolean`                  | 是否必填                                                   |
| message    | `string`                   | 校验失败提示                                               |
| type       | `'error' \| 'warning'`     | 提示类型，默认 `error`；仅 `warning` 时不阻止保存，显示为橙色告警提示                  |
| number     | `boolean`                  | 校验是否为数字                                             |
| boolean    | `boolean`                  | 校验是否为布尔值                                           |
| enum       | `string[]`                 | 校验值是否属于枚举                                         |
| len / min / max | `number \| boolean`   | 长度/数值范围校验（number 类型时按数值比较）               |
| pattern    | `RegExp`                   | 正则校验                                                   |
| whitespace | `boolean`                  | 是否不允许空白字符                                         |
| idcard     | `boolean`                  | 身份证号校验                                               |
| telnumber  | `boolean`                  | 手机号校验                                                 |
| validator  | `(value, rule) => boolean \| Promise<boolean>` | 自定义校验函数                    |

### 事件

| 事件                | 参数                                | 说明                                                                 |
| ------------------- | ----------------------------------- | -------------------------------------------------------------------- |
| `data-change`       | `(dataSource: DefaultRecordType[])` | 内部数据源（含编辑写回、新增、删除）变化后触发                       |
| `update:dataSource` | `(dataSource: DefaultRecordType[])` | 同上，支持 `v-model:dataSource`；父组件回写同一数组引用不会清空编辑态 |

### 插槽与 customRender 参数

| 参数        | 类型                                            | 说明                                                     |
| ----------- | ----------------------------------------------- | -------------------------------------------------------- |
| isEditing   | `boolean`                                       | 当前单元格或所在行是否处于编辑态                         |
| saving      | `boolean`                                       | 当前行是否正在保存（等待 onSave 异步结果）               |
| startEdit   | `(rowKey: Key, columnKey?: Key) => boolean`     | 进入编辑态                                               |
| stopEdit    | `(rowKey: Key, columnKey?: Key) => boolean`     | 退出编辑态                                               |
| saveEdit    | `(rowKey?: Key) => Promise<[err, dataSource]>`  | 校验并保存；row 模式需传 rowKey                          |

### 编辑实例方法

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
| getEditData   | 获取指定行的编辑缓存字段（默认全部字段）             | `(rowKey?) => EditableChange[]`                                       |
| clearEdit     | 清空所有编辑态                                       | `() => void`                                                          |
| addEditRow    | 新增一条记录并进入编辑态                             | `(record, position?: 'top' \| 'bottom') => boolean`                   |
| removeEditRow | 从内部数据源删除行，并清除该行单元格的编辑与校验状态 | `(rowKey) => boolean`                                                 |
