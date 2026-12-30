---
title: ProForm 高级表单
outline: deep
---

# ProForm 高级表单

ProForm 是核心组件之一，高性能表单控件，自带数据域管理。包含数据录入、校验以及对应样式。解决复杂表单控件数据联动，使用配置解决大部分业务问题，使复杂功能简单化实现。ProForm 是根据 JSON Schema 来生成表单。ProForm 会根据 fieldType 来映射成不同的[表单项](#proformitemtype)。

## 何时使用 ProForm？

当你想快速实现一个表单但不想花太多时间去布局时 ProForm 是最好的选择。

ProForm 是基于 Ant Design Vue Form 的 JSON Schema 封装，但在其之上还增加了一些预设行为和多种布局。这些布局之间可以无缝切换，并且拥有公共的 API。

| 布局                                        | 使用场景                                                                                                                      |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [ProForm](#props)                           | 标准 Form，增加了 `onFinish` 中自动 `loading` 和根据 `request` 自动获取默认值的功能。通过设置 `layoutType` 可以实现所有布局。 |
| [ProModalForm / ProDrawerForm](./modal-form) | 在 ProForm 的基础上增加了 `trigger`，无需维护 `open` 状态。 |
| [ProQueryFilter](./query-filter)            | 一般用于作为筛选表单，需要配合其他数据展示组件使用。                                                                          |
| [ProStepsForm](./steps-form)                | 分步表单，需要配置 `steps` 生成步骤使用。                                                                                     |

## 使用演示

分步表单、Modal 表单、Drawer 表单、查询表单等多种 layout 可以覆盖大部分的使用场景，让我们脱离复杂而且繁琐的表单布局工作，用更少的代码完成更多的功能。

### 基本使用

:::demo

form/basic

:::

### 字段类型

`fieldType` 决定表单项渲染的控件。除基础示例中的文本、数字、日期、下拉、级联、树选择外，还支持密码、数字区间、颜色、时间、时间区间、复选、复选组、单选组、开关、滑动条、评分等类型；`select` 可用 `valueEnum` 配置选项。完整类型见 [fieldType 列表](#fieldtype-列表)。

:::demo 提交后展示各字段类型的提交值

form/field-types

:::

### 上传

`uploadButton`、`uploadDragger`、`uploadPicture`、`uploadPictureList` 四种上传类型，值为文件列表（`uploadPicture` 为图片地址）。通过 `fieldProps.customRequest` 接管上传逻辑，返回 `{ success, data }`（`uploadPicture` 返回 `{ url }`）；`uploadPicture` 默认 `isCropper: true` 会先弹出裁剪框。

:::demo 示例用 customRequest 模拟上传，无需真实后端

form/upload

:::

### 标签与表单项布局

除了 `ProQueryFilter` 这样固定布局的表单样式，其他表单布局支持配置与 Ant Design Vue 一致的两种布局方式，不支持 `inline` 布局方式。

:::demo

form/layout

:::

### 栅格化布局

同时支持在 `ProForm`, `ProModalForm`, `ProDrawerForm`, `ProStepsForm` 中使用，`ProQueryFilter` 默认使用栅格化布局，无法更改。

:::demo

form/grid

:::

### 只读模式

设置表单级 `readonly` 后所有表单项切换为只读展示，表单项也可单独配置 `readonly`（支持函数）。`readonlyProps` 控制只读展示：`emptyText` 空值占位、`ellipsis` 超长省略、`tooltip` 悬浮提示、`copy` 复制按钮、`autoLine` 自动换行、`theme` 主题。

:::demo 切换只读/编辑，体验各 readonlyProps 配置

form/readonly

:::

### 表单联动

表单联动是及其常用的功能，由于场景非常多，实现时比较复杂，组件内部支持了各种联动方式，可以满足大多数业务场景。大多数情况下，你不再需要使用`onChange` 事件手动处理表单联动。

1. 使用表单项`linkage` 配置，支持 `clear`、`disabled`、`hidden`、`request` 四种配置，还支持函数方式使用，例如：`{hidden: ['name'], clear: ['name'], disabled: ['name'], request: ['city']}`。其中`request` 用于主动触发目标表单项重新请求远程 options，目标项通过`key` 指定。
2. 使用函数，表单项很多配置都支持函数类型，如：`title`、`options`、`valueEnum`、`formItemProps`、`readonly`、`disabled`、`rules`、`fieldProps`、`render`、`renderFormItem`。在`FormList` 内这些函数会收到当前行 `rowData`。
3. 使用表单项`dependencies` 配置，此配置只针对使用request请求的Field有效，会根据dependencies配置的`namePath` 值变化重新请求，非常适合下拉多级联动功能。在`FormList` 内依赖路径会自动补全为行内路径，请求参数会按完整路径注入，例如 `users[0].status`。`null`/`undefined` 不会注入，`0`、`false`、空字符串会保留。`dependencies` 只接受 `NamePath[]`，不是函数；如果需要按当前行计算展示或参数，请使用 `valueEnum`、`options`、`params` 等函数，或在`request(params, index)` 中使用行索引。

::: details 表单项部分配置类型

```ts
{
  linkage?: {
    disabled?: Key[] | ((value: any, formData: any, rowData?: Entity) => Key[])
    hidden?: Key[] | ((value: any, formData: any, rowData?: Entity) => Key[])
    clear?: NamePath[] | ((value: any, formData: any, rowData?: Entity) => NamePath[])
    request?: Key[] | ((value: any, formData: any, rowData?: Entity) => Key[])
  };
  title?: ProVNode | ((formData: T) => ProVNode);
  options?:
    | (string | number | RequestOptionsType)[]
    | ((formData: T, rowData?: Entity) => (string | number | RequestOptionsType)[]);
  formItemProps?:
    | Record<string, any>
    | ((formData: T, config: ProFormItemType<T, FieldType>) => Record<string, any>);
  readonly?: ((formData: T, rowData?: Entity) => boolean) | boolean
  disabled?: ((formData: T, rowData?: Entity) => boolean) | boolean
  rules?:
    | ((formData: T, action: ProFormActionType) => FormItemProps['rules'])
    | FormItemProps['rules']
  fieldProps?: ((formData: T) => Record<string, any>) | Record<string, any>
  renderFormItem?:
    | string
    | ((config: {
        value: any
        onChange: <T = any>(value: T, ...args: any[]) => void
        defaultDom: VNode
        formData: T
        action: ProFormActionType
      }) => VNode | string)
  render?: ProVNode | ((formData: T) => ProVNode)
  /** @name 依赖字段的name，暂时只在拥有 request 的项目中生效，会自动注入到 params 中 */
  dependencies?: NamePath[]
}
```

:::

::: tip linkage.request 与 dependencies 的区别
`dependencies` 通过字段值变化触发目标字段重新请求，并把依赖值注入 `request.params`；`linkage.request` 由源字段主动指定要刷新的目标字段 `key`，不注入额外参数，目标字段仍可使用自己的 `params` 读取表单数据。若目标字段在 `FormList` 中，目标 `key` 会自动带上行前缀。
:::

:::demo

form/linkage

:::

### 值转换

`convertValue` 在组件拿到值之前做前置转换（如后端逗号分隔字符串转数组）；`transform` 在提交时转换，返回基本类型替换原值，返回对象则用对象的键值替换原字段（如 `{ amountFen: 1250 }` 替换 `amount`）。表单级 `dateFormatter` 统一控制日期提交格式（`string`/`number`/`false`/自定义 dayjs 格式串/函数），`omitNil` 控制提交和重置时是否剔除 `null`/`undefined` 字段。

:::demo 对比转换前后的表单值与提交值

form/value-transform

:::

### 校验与提交

`rules` 支持函数形式，可依据其他字段值动态生成规则；`requiredMark="optional"` 会给非必填项标注「可选」；`scrollToFirstError` 提交失败自动滚动到第一个错误字段；`finishFailed` 在校验失败时回调；`isKeyPressSubmit` 支持回车提交。

:::demo 空提交触发校验、滚动定位与失败回调

form/validation

:::

### 表单事件

`values-change` 在字段值变化后 200ms 防抖返回变更字段与全量值 `(changedValues, values)`；`init` 在表单初始化后回调（可拿到 `action`）；`finish` 提交成功、`reset` 点击重置时回调。表单级 `initialValues` 提供默认值，重置时恢复。

:::demo 修改字段观察事件日志

form/events

:::

### 动态表单列表

`formList` 用于动态增减表单项列表。增删复制配置放在对应表单项的 `fieldProps` 中，子项通过 `children` 配置。行内字段可通过 `options`、`valueEnum` 等函数拿到当前行 `rowData`；`params` 收到完整 `formData`，`request(params, index)` 的第二个参数是行索引。

:::demo

form/list

:::

### FormList 自定义渲染

通过 `fieldProps.creatorRender`、`actionRender`、`itemRender` 指定 ProForm 插槽名，可分别自定义添加按钮、行操作区和整行内容；`creator` 插槽参数为 `{ defaultDom, add, count }`，`action` 为 `{ index, action, defaultDom, record }`（`action.add/remove` 可编程增删行），`item` 为 `{ listDom, actionDom, record }`。配合 `rowTitle`、`alwaysShowItemLabel`、`isValidateList` 等配置满足复杂列表场景。

:::demo 自定义添加按钮、行操作与整行渲染

form/list-custom

:::

### 表单项集合 formSet

`fieldType: 'formSet'` 把多个子表单项组合为一个表单项，值为子项值按顺序组成的数组，子项通过 `children` 配置，适合「一组固定字段作为一个整体」的场景（如起止区间、省市区组合）。非 grid 模式下可用 `spaceProps` 控制子项间距。注意：子项同时注册为独立字段，提交值中会同时包含集合数组与各子项的键（如下例的 `workTime` 与 `startTime`/`endTime`）。

:::demo formSet 组合字段，提交值为数组

form/form-set

:::

### 表单方法调用

你可以通过 `formRef` 获取到表单实例的引用，通过引用可以调用表单方法实现表单重置，设置表单，获取表单值等功能。标准模式、`ProQueryFilter`、`ProModalForm` 和 `ProDrawerForm` 均支持。

`ProModalForm` / `ProDrawerForm` 会代理内部表单方法；浮层未打开时内部表单尚未渲染，可通过 `init` 事件的第二个参数 `action` 调用表单方法。

`ProStepsForm` 暴露 `formArrayRef`，可通过 `formRef.value.formArrayRef[current]` 获取当前步骤表单实例。

表单项配置`onChange` 事件最后一个参数都是 `action`，可以在`onChange` 事件内直接使用表单方法，不需要使用 `formRef`，这个所有布局都支持。

:::demo

form/method

:::

### 自定义提交

ProForm 默认内置验证提交，只需要在`finish` 回调事件中执行业务逻辑即可，比如执行网络请求，当然完全可以自定义提交逻辑。

自定义提交按钮需要使用 `submitter.render` 或 `submitter插槽 ` 来进行自定义，使用 `submitter.render` 自定义按钮时可以使用`jsx|tsx` 的方式或使用`h` 函数，submitter.render和submitter插槽的参数完全一致。

ProForm 支持修改提交按钮位置，使用 `submitter.teleport` 配置可以将提交按钮放到你想要的任意位置，`teleport` 使用 Vue 3 内置的 [Teleport](https://cn.vuejs.org/guide/built-ins/teleport.html) 组件。

1. 使用 `submitter.onSubmit` 事件自定义提交，如果返回一个 `false`，会阻止默认提交，当然如果你确定不使用默认提交时，请一定要返回 `false`，否会默认提交也会执行。

2. 使用`submitter插槽 ` 自定义提交按钮配合`validateFields` 表单实例方法，实现完全自定义。

::: details submitter 配置类型

```ts
type SubmitterProps<T = Record<string, any>> = {
  /** @name 提交方法 */
  onSubmit?: (formData: T, action?: ProFormActionType) => Promise<boolean | void> | boolean | void
  /** @name 重置方法 */
  onReset?: (formData: T, action?: ProFormActionType) => Promise<boolean | void> | boolean | void
  /** @name 搜索的配置，一般用来配置文本 */
  searchConfig?: {
    /** @name 重置按钮的文本 */
    resetText?: ProVNode
    /** @name 提交按钮的文本 */
    submitText?: ProVNode
  }
  /** @name 提交按钮的 props */
  submitButtonProps?: false | (ButtonProps & { preventDefault?: boolean })
  /** @name 重置按钮的 props */
  resetButtonProps?: false | (ButtonProps & { preventDefault?: boolean })
  /** @name 操作按钮渲染位置 */
  teleport?: string | HTMLElement
  /** @name 反转提交及重置按钮 */
  reverse?: boolean
  /** @name grid布局下 */
  colProps?: ColProps
  /** @name 自定义操作的渲染 */
  render?:
    | ((paramer: {
        props: SubmitterProps & {
          submit: () => void
          reset: () => void
        }
        action: ProFormActionType
        defaultDoms: VNode | VNode[]
      }) => VNode | false)
    | false
}
```

:::

:::demo

form/submitter

:::

### 可编辑表格

`fieldType: 'editableTable'`（`ProFieldType.EDITABLE_TABLE`）可以把可编辑表格直接作为表单项，实现“主表单 + 明细表格”的填写场景。表单项的值就是行数据数组，单元格编辑、增删行都会实时同步给表单，提交、重置、只读、禁用均由 `ProForm` 统一管理，无需再调用 `saveEdit()`，也不需要自己封装组件。

- 列配置与 `ProTable` 一致，通过 `fieldProps.columns` 传入。`editable.fieldType` 可选 `text`、`digit`、`select`、`date` 等内置编辑器，也可以用 `editable.component` 自定义编辑器。
- 单元格校验配置在列的 `editable.rules` 上。可编辑列默认常驻编辑态（内部通过 `keepEdit: true` 实现），无需额外配置；校验失败的单元格会红框并显示红色三角。
- 表单项自带汇总校验：提交时只要存在未通过的单元格，就在表单项下提示「表格中有 N 项未通过校验」并阻止提交，错误只标记在对应的单元格上，不会让整张表格变红。修正单元格后提示会实时更新或消失；表单项自身的 `rules`（如 `required`）可以正常使用。
- 数据行缺少 `rowKey` 时，组件会自动生成临时行标识用于内部定位，不会写入表单值。
- 只读时表格仅展示数据，不显示新增和操作列；禁用时不能编辑、新增和删除行。

:::demo

form/editable-table

:::

::: details 可编辑表格的 fieldProps

| 参数                | 说明                                                                                   | 类型                                                          | 默认值  |
| ------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------- |
| columns             | 表格列配置，同 `ProTable` 的 `columns`，带 `editable` 的列为可编辑列                   | `ProTableColumnType[]`                                        | `[]`    |
| rowKey              | 行标识，可以是字段名或取值函数                                                         | `string \| ((record) => ProTableKey)`                         | `'id'`  |
| editable            | 表格级编辑配置，同 `ProTable` 的 `editable`                                            | `boolean \| TableEditableConfig`                              | -       |
| creatorRecord       | 新增行的默认数据，可以是函数                                                           | `object \| (() => object)`                                    | -       |
| creatorButtonProps  | 新增按钮的配置，支持 `creatorButtonText`（按钮文案）和 `position`（`top` / `bottom`），传 `false` 不渲染新增按钮 | `ButtonProps & { creatorButtonText?: string; position?: 'top' \| 'bottom' } \| false` | -       |
| deleteButtonProps   | 删除按钮的配置，支持 `text`（按钮文案），传 `false` 不渲染操作列                      | `ButtonProps & { text?: string } \| false`                    | -       |
| max                 | 最多可添加的行数，达到上限后隐藏新增按钮                                               | `number`                                                      | -       |
| min                 | 最少保留的行数，达到下限后删除按钮置为禁用                                             | `number`                                                      | -       |

:::

可编辑表格推荐优先使用 `valueType` 自动推断编辑器；编辑态与只读展示不同或需显式指定编辑器时，可通过 `editable.fieldType` 使用全部 20 种内置编辑器：`text`/`password`/`textarea`、`digit`、`digitRange`、`select`、`treeSelect`、`cascader`、`autoComplete`、`checkbox`/`checkboxGroup`、`radioGroup`、`switch`、`slider`、`rate`、`color`、`date`/`dateRange`、`time`/`timeRange`；只有自定义 Vue 组件或按行动态选择编辑器时才用 `editable.component`。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 由组件自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker/EditableColor 默认开启 `allowClear`，可通过 `editable.fieldProps.allowClear: false` 覆盖。输入类默认 placeholder 为「请输入」，选择类为「请选择」，区间类为 `['请选择', '请选择']`（与 Form 一致，走国际化），可通过 `editable.fieldProps.placeholder` 覆盖。

:::demo

form/editable-components

:::

### 自定义渲染

ProForm 内置了很多[Field](#fieldtype-列表)，基本能满足大多数业务场景，当然任何组件不支持自定义，那是不完美的，ProForm 不仅仅支持自定义 `Field`，还支持自定义`title、extra、render` 等，并且所有都支持使用 `函数|插槽` 两种方式实现，且参数一致。

自定义Field支持局部和全局配置，局部使用`renderFormItem` 配置，全局使用`registerField` 注册。如果自定义组件如果希望 `Form.Item` 进行校验展示，你需要 `const {id, onFieldChange, onFieldBlur} = useInjectFormItemContext()` 注入，并调用相应的方法。

支持Ant Design Vue FormItem的`'extra'、'help'` 自定义插槽，使用方式：`formItemProps: {extra: 'custom-item-extra', help: 'custom-item-help'}`。

支持Ant Design Vue Form Field的自定义插槽，如：`Input|Select|Checkbox`，根据定义的`fieldType` 使用，使用方式：`fieldProps: {addonAfter: 'addonAfter', suffix: 'suffix'}`。

1. 使用函数时，需要返回 `jsx|tsx` 或 `h函数 ` 的VNode，`((params: { formData: T }) => VNode)`。
2. 使用插槽时，没有固定的 `slot name`，在支持插槽的配置下使用字符串时会优先查找有没有插槽，如：`title: 'custom-title'`，需要在 ProForm 下使用插槽，`<template #custom-title={formData}>我是自定义标题</template>`。

::: tip
在 script setup 下使用`jsx|tsx` 时，需要设置语言 `<script setup lang="tsx">`。

全局注册：

```ts
import { registerField } from 'pro-design-vue'
import CustomField from '@/components/custom-field'
registerField('custom-field', CustomField)
```

使用时`fieldType:'custom-field'` 即可，当然全局注册组件也需要满足一些基本条件，参考下方详情。
:::

:::demo

form/render

:::

::: details custom-item.vue

```vue
<script setup lang="ts">
import {
  ProTable,
  type ProTableColumnsType,
  type ProTableRowSelection,
  type ProFormItemType,
} from 'pro-design-vue'
import { type PropType } from 'vue'
import { Form } from 'ant-design-vue'

defineProps({
  value: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  onChange: {
    type: Function as PropType<ProFormItemType['onChange']>,
  },
})
const emit = defineEmits(['change', 'update:value'])

const formItemContext = Form.useInjectFormItemContext()

const columns: ProTableColumnsType = [
  {
    title: 'id',
    dataIndex: 'id',
    width: 100,
  },
  {
    title: '名称',
    dataIndex: 'name',
    width: 200,
  },
]

const dataSource = [
  { id: '1', name: 'pro design' },
  { id: '2', name: 'pro design admin' },
  { id: '3', name: 'pro design vue' },
]

const rowSelection: ProTableRowSelection = {
  type: 'checkbox',
  onChange(selectedRowKeys) {
    emit('change', selectedRowKeys)
    emit('update:value', selectedRowKeys)
    formItemContext.onFieldChange()
  },
}
</script>

<template>
  <ProTable
    :selected-row-keys="value"
    :row-selection="rowSelection"
    :columns="columns"
    :tool-bar="false"
    :card-props="false"
    :pagination="false"
    :data-source="dataSource"
  >
  </ProTable>
</template>

<style scoped lang="less"></style>
```

:::

::: details 全局注册的自定义Field，此处是参考代码

```vue
<script setup lang="ts">
import { ref, useAttrs, computed, PropType } from 'vue'
import { Form, Input } from 'ant-design-vue'
import { ProFieldReadonly, ProFormItemType, ProModal } from 'pro-design-vue'
import { SCron } from '@micro-front/components'
import type { SCronInstance } from '@micro-front/components'

defineOptions({
  name: 'CronField',
})

const props = defineProps({
  value: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: '请输入',
  },
  readonly: {
    type: Boolean,
    default: undefined,
  },
  readonlyProps: {
    type: Object as PropType<ProFormItemType['readonlyProps']>,
    default: undefined,
  },
  onChange: {
    type: Function as PropType<ProFormItemType['onChange']>,
  },
})
const emit = defineEmits(['change', 'update:value'])
const attrs = useAttrs()
const cronRef = ref<SCronInstance>()
const open = ref(false)
const cronValue = ref('')
const formItemContext = Form.useInjectFormItemContext()

const internalValue = computed({
  get: () => {
    return props.value
  },
  set: (val) => {
    emit('change', val)
    emit('update:value', val)
  },
})

const onInputChange = (e: any) => {
  emit('change', e.target.value)
  emit('update:value', e.target.value)
  formItemContext.onFieldChange()
}

const onShowCron = () => {
  open.value = true
  cronValue.value = internalValue.value
}

const onConfirm = () => {
  const cronValue = cronRef.value?.getCurrentCrobValue()
  emit('change', cronValue)
  emit('update:value', cronValue)
  formItemContext.onFieldChange()
  return true
}
</script>

<template>
  <template v-if="readonly">
    <ProFieldReadonly :text="internalValue" v-bind="readonlyProps" />
  </template>
  <template v-else>
    <Input
      v-model:value="internalValue"
      v-bind="attrs"
      :placeholder="placeholder"
      @change="onInputChange"
    >
      <template #addonAfter>
        <a style="font-size: 12px" @click="onShowCron">配置</a>
      </template>
    </Input>
    <ProModal title="配置Cron表达式" v-model:open="open" destroy-on-close @confirm="onConfirm">
      <SCron ref="cronRef" v-model:value="cronValue" style="height: 506px" />
    </ProModal>
  </template>
</template>
```

:::

## 全局配置

ProForm 的标签和校验提示可以通过 `ProConfigProvider` 的 `form` 字段统一设置。`searchText`、`resetText`、`resetOnSubmit`、`labelWidth` 只在 `layout-type="QueryFilter"` 或 `ProQueryFilter` 中生效。

:::demo 表单全局配置
form/global-config
:::

| 配置 | 作用 |
| --- | --- |
| layout | 表单布局（`ProForm` 默认 `vertical`；`ProQueryFilter` 默认按宽度响应式，设为 `vertical` 强制上下布局） |
| labelWidth / labelAlign / labelCol / wrapperCol | 标签和栅格布局 |
| requiredMark / colon | 必填标记与冒号 |
| resetOnSubmit | 提交后是否重置 |
| searchText / resetText | 查询、重置按钮文案 |
| validateMessages | 校验提示文案 |

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#form)。

## API

### Props

| 参数              | 说明                                                                                                                                                                     | 类型                                                                                                         | 默认值                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| colon             | 配置 Form.Item 的 colon 的默认值 (只有在属性 layout 为 horizontal 时有效)                                                                                                | `boolean`                                                                                                    | `true`                               |
| disabled          | 设置全部表单项禁用，表单项单独配置优先级更高                                                                                                                             | `boolean`                                                                                                    | `false`                              |
| required-mark    | 是否展示必选标记，支持 `optional` 表示可选                                                                                                                               | `boolean \| 'optional'`                                                                                       | -                                    |
| label-align       | label 标签的文本对齐方式                                                                                                                                                 | `left` \| `right`                                                                                            | -                                    |
| label-col         | label 标签布局，[Ant Design Vue Col](https://www.antdv.com/components/grid-cn/#col) 的所有属性，设置 `span` `offset` 值，如 `{span: 3, offset: 12}` 或 `sm: {span: 3, offset: 12}` | `ColProps`                                                                                                   | -                                    |
| label-wrap        | label 标签的文本换行方式                                                                                                                                                 | `boolean`                                                                                                    | `false`                              |
| layout            | 表单布局                                                                                                                                                                 | `horizontal`\|`vertical`                                                                                     | `'vertical'`                         |
| form-key          | 表单key，默认不需要配置，系统自动递增                                                                                                                                    | `string`                                                                                                     | -                                    |
| name              | 表单名称，与 [Ant Design Vue Form](https://www.antdv.com/components/form-cn#api) 相同                                                                                             | `string`                                                                                                     | -                                    |
| wrapper-col        | 需要为输入控件设置布局样式时，使用该属性，用法同 labelCol                                                                                                                | `ColProps`                                                                                                   | -                                    |
| validate-messages   | 验证提示模板，与 [Ant Design Vue Form](https://www.antdv.com/components/form-cn#api) 相同                                                                                         | `object`                                                                                                     | -                                    |
| validate-trigger    | 统一设置字段触发验证的时机                                                                                                                                               | `string \\| string[]`                                                                                         | `'change'`                           |
| validate-on-rule-change | 是否在 rules 属性改变后立即触发一次验证                                                                                                                              | `boolean`                                                                                                    | `true`                               |
| scroll-to-first-error | 提交失败自动滚动到第一个错误字段                                                                                                                                       | `boolean \\| ScrollOptions`                                                                                   | `false`                              |
| prefix-cls          | 设置表单的 class 前缀                                                                                                                                                    | `string`                                                                                                     | -                                    |
| label-width         | label 宽度，在 ProQueryFilter 中使用                                                                                                                                    | `number \\| 'auto'`                                                                                           | -                                    |
| loading           | 表单受控加载动画，默认表单内部控制，提交表单时触发                                                                                                                       | `boolean`                                                                                                    | -                                    |
| readonly          | 设置全部表单项只读，表单项单独配置优先级更高                                                                                                                             | `boolean`                                                                                                    | `false`                              |
| readonly-props    | 全部只读表单项的配置，与表单项单独配置合并处理                                                                                                                           | `{ theme?: Theme; customUi?: boolean; tooltip?: boolean \| string; copy?: boolean; emptyText?: string; ellipsis?: boolean; autoLine?: boolean}` | `{ emptyText: '-', ellipsis: true }` |
| grid              | 表单布局的栅格化，基于行（row）和列（col）来定义信息区块的外部框架                                                                                                       | `boolean`                                                                                                    | `false`                              |
| col-props         | 在开启 grid 模式时传递给 Col，表单项单独配置优先级更高，支持 [Ant Design Vue Col](https://www.antdv.com/components/grid-cn/#col) 的所有属性 | `ColProps` | `{ xs: 24 }` |
| row-props         | 在开启 grid 模式时传递给 Row，表单项（group、formList、formSet）单独配置优先级更高，支持 [Ant Design Vue Row](https://www.antdv.com/components/grid-cn/#row) 的所有属性 | `RowProps` | `{ gutter: 16 }` |
| initial-values    | 表单默认值，只有初始化以及重置时生效                                                                                                                                     | `object`                                                                                                     | -                                    |
| request           | 获取表单默认值的网络请求，返回值会和`initialValues` 合并                                                                                                                  | `(params)=>Promise<data>`                                                                                    | -                                    |
| params            | 用于 request 查询的额外参数，变化不会触发重新加载                                                                                                                        | `object`                                                                                                     | -                                    |
| request-abort     | 终止网络请求，初始化有效                                                                                                                                                 | `boolean`                                                                                                    | `false`                              |
| submitter         | 提交按钮相关配置                                                                                                                                                         | `boolean` \| `SubmitterProps`                                                                                | `true`                               |
| items             | 表单的定义，一般是 json 数组，如果是分步表单，需要使用数组嵌套 json 数组来生成多个表单                                                                                   | [`ProFormItemType[]` \| `ProFormItemType[][]`](#proformitemtype)                                             | `[]`                                 |
| show-loading       | 是否显示加载动画（内部加载时），默认表单提交时会显示                                            | `boolean`                                                                                                    | `true`                               |
| submit-on-loading  | 提交时是否显示加载动画                                                                          | `boolean`                                                                                                    | `true`                               |
| grid-submitter     | 提交按钮区域是否使用 grid 布局                                                                  | `boolean`                                                                                                    | `false`                              |
| omit-nil           | 提交和重置时是否删除值为 `null`/`undefined` 的字段                                              | `boolean`                                                                                                    | `true`                               |
| is-key-press-submit | 是否支持回车键提交表单                                                                         | `boolean`                                                                                                    | -                                    |
| auto-focus-first-input | 挂载后自动聚焦第一个可输入字段                                                                 | `boolean`                                                                                                    | `false`                              |
| sync-to-url            | 同步表单值到 URL 查询参数，函数可自定义 get/set 转换                                             | `boolean \| ((values, type: 'get' \| 'set') => values)`                                                       | `false`                              |
| sync-to-url-as-important | 开启 `sync-to-url` 时，回显是否以 URL 参数为主                                                  | `boolean`                                                                                                    | `false`                              |
| extra-url-params       | 同步到 URL 时附带的额外参数                                                                    | `Record<string, any>`                                                                                        | -                                    |
| close-on-finish    | 提交成功后是否自动关闭（Modal/Drawer 表单时有效）                                               | `boolean`                                                                                                    | `true`                               |
| preserve           | 表单卸载后是否保留字段值                                                                        | `boolean`                                                                                                    | `true`（QueryFilter）                |
| layout-type       | 使用的表单布局模式                                                                                                                                                       | `Form` \| `DrawerForm` \| `ModalForm` \| `QueryFilter` \| `StepForm`                                         | `'Form'`                             |
| theme             | 表单主题，支持默认主题和自定义主题                                                                                                                                       | `'custom'`                                                                                                   | `'custom'`                           |
| date-formatter    | 日期格式化模式，支持字符串格式与函数                                                                                                                                    | `'string'` \| `'number'` \| `false` \| `string` \| `((value: Dayjs, fieldType) => string \| number)`        | `'string'`                           |

### Events

| 事件名         | 说明                             | 类型                                    |
| -------------- | -------------------------------- | --------------------------------------- |
| init           | 表单初始化后回调事件             | `(values: any, action: ProFormActionType) => void` |
| finish         | 提交表单且数据验证成功后回调事件 | `(values: T) => Promise<void>`          |
| reset          | 点击重置按钮的回调               | `(formData: T) => void`                 |
| finish-failed  | 提交或校验失败后回调，参数为原始错误 | `(error: any) => void`               |
| values-change  | 表单字段值变化时的回调，200ms 防抖后返回变更字段与全量值 | `(changedValues: Partial<T>, values: T) => void` |
| loading-change | 加载动画变化后的回调事件         | `(loading: boolean) => void`            |
| open-change    | 浮层打开关闭后的回调（模态/抽屉表单有效） | `(open: boolean) => void`         |

### Slots

| 插槽名    | 说明     | 类型                           |
| --------- | -------- | ------------------------------ |
| submitter | 提交按钮 | `{props, action, defaultDoms}` |

### Exposes

| 名称                            | 说明                                                                                                     | 类型                                                  |
| ------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| getFieldValue                   | 获取对应字段名的值                                                                                       | `(name: NamePath) => any	`                             |
| getFieldsValue                  | 获取一组字段名对应的值，会按照对应结构返回。默认返回现存字段值，当调用 getFieldsValue(true) 时返回所有值 | `(nameList?: true \| NamePath[]) => object`           |
| resetInitialValues              | 重新设置表单默认值                                                                                       | `(values: object) => void`                            |
| getFieldFormatValue             | 获取格式化之后的单个数据                                                                                 | `(name: NamePath) => any`                             |
| getFieldFormatValueObject       | 获取格式化之后的单个数据                                                                                 | `(name: NamePath) => object`                          |
| validateFieldsReturnFormatValue | 验字段后返回格式化之后的所有数据                                                                         | `(nameList?: NamePath[]) => Promise<object>`          |
| setFieldValue                   | 设置单个表单项的值                                                                                       | `(name: NamePath, value: any) => void`                |
| setFieldsValue                  | 设置表单的值                                                                                             | ` (values: object, isMerge?: boolean = true) => void` |
| resetField                      | 重置字段到 initialValue，并清除验证信息                                                                  | `(name: NamePath) => void`                            |
| clearValidate                   | 移除表单项的校验结果。传入待移除的表单项的 name 属性或者 name 组成的数组，如不传则移除整个表单的校验结果 | `(nameList?: NamePath[]) => void	`                     |
| validateFields                  | 触发表单验证                                                                                             | `(nameList?: NamePath[]) => Promise`                  |
| reset                           | 对整个表单进行重置，将所有字段值重置为初始值并移除校验结果                                               | `() => void`                                          |
| submit                          | 提交表单，与点击 `submit` 按钮效果相同                                                                   | `() => void`                                          |

### ProFormItemType

| 字段名称       | 说明                                                                                                                                         | 类型                                                                                                                                                                                         | 默认值                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| key            | 确定这个列的唯一值，一般用于 name 重复的情况                                                                                                 | `string \| number`                                                                                                                                                                           | -                                    |
| originKey      | 保持原始 key，用于 FormList 等组件中追踪表单项                                                                                              | `string \| number`                                                                                                                                                                           | -                                    |
| name           | 与实体映射的 key，数组会被转化 [a,b] => Entity.a.b，支持数字索引                                                                             | `string \| number \| (string \| number)[]`                                                                                                                                                  | -                                    |
| originName     | 保持原始 name，不会被转化 name，用于 FormList 等组件中                                                                                       | `string \| number \| (string \| number)[]`                                                                                                                                                  | -                                    |
| fieldType      | 表单项渲染方式，我们自带了一部分，你也可以自定义 fieldType                                                                                   | [`ProFieldType`](#fieldtype-列表)                                                                                                                                                            | `ProFieldType.TEXT`                  |
| title          | 标题的内容，是 form 中的 label                                                                                                               | `ProVNode \| ((params: { formData: T; readonly?: boolean; rowData?: Entity }) => ProVNode)`                                                                                                  | -                                    |
| tooltip        | 会在 title 旁边展示一个 icon，鼠标浮动之后展示                                                                                               | `string`                                                                                                                                                                                     | -                                    |
| initialValue   | 表单项默认值，类型根据表单项而定                                                                                                             | `any`                                                                                                                                                                                        | -                                    |
| order          | 表单中的权重，权重大排序靠前                                                                                                                 | `number`                                                                                                                                                                                     | -                                    |
| placeholder    | 占位符                                                                                                                                       | `string \| string[]`                                                                                                                                                                         | -                                    |
| width          | Field 的长度，我们归纳了常用的 Field 长度以及适合的场景，支持了一些枚举 "xs" , "sm" , "md" ,"lg" , "xl"                                      | `number \| "xs" \| "sm" \| "md" \| "lg" \| "xl"`                                                                                                                                             | -                                    |
| ignoreWidth    | 是否忽略全局或表单设置的 width，使用组件默认宽度                                                                                            | `boolean`                                                                                                                                                                                    | `false`                              |
| className      | 表单项自定义 class 名称                                                                                                                      | `string`                                                                                                                                                                                     | -                                    |
| customUi       | 是否使用自定义 UI 模式，设置为 true 后 formItemProps 不会自动合并默认样式                                                                    | `boolean`                                                                                                                                                                                    | `false`                              |
| defaultKeyWords | 搜索表单中使用，表单项的默认搜索关键词                                                                                                       | `string`                                                                                                                                                                                     | -                                    |
| grid           | 开启 grid 模式，仅在 `group` 中有效，默认继承表单配置 | `boolean` | - |
| colProps       | 在开启 grid 模式时传递给 Col，支持 [Ant Design Vue Col](https://www.antdv.com/components/grid-cn/#col) 的所有属性 | `ColProps` | `{ xs: 24 }` |
| rowProps       | 在开启 grid 模式时传递给 Row，仅在 `group、formList、formSet` 中有效，支持 [Ant Design Vue Row](https://www.antdv.com/components/grid-cn/#row) 的所有属性 | `RowProps` | `{ gutter: 16 }` |
| spaceProps     | 没有开启 grid 模式时传递给 Space，仅在 `group、formSet` 中有效，支持 [Ant Design Vue Space](https://www.antdv.com/components/space-cn/#api) 的所有属性 | `SpaceProps` | - |
| allowClear     | 可以点击清除图标删除内容                                                                                                                     | `boolean`                                                                                                                                                                                    | `false`                              |
| rules          | 表单验证规则，和 `FormItem` 的 `rules` 相同 | `FormItemProps['rules'] \| ((formData: T, action: ProFormActionType, rowData?: Entity) => FormItemProps['rules'])` | - |
| hidden         | 是否隐藏                                                                                                                                     | `boolean`                                                                                                                                                                                    | `false`                              |
| disabled       | 是否禁用状态                                                                                                                                 | `((formData: T, rowData?: Entity) => boolean) \| boolean`                                                                                                                                    | `false`                              |
| readonly       | 是否只读状态                                                                                                                                 | `((formData: T, rowData?: Entity) => boolean) \| boolean`                                                                                                                                    | `false`                              |
| readonlyProps  | 只读状态配置                                                                                                                                 | `{ theme?: Theme; customUi?: boolean; tooltip?: boolean \| string; copy?: boolean; emptyText?: string; ellipsis?: boolean; autoLine?: boolean}`                                                                                 | `{ emptyText: '-', ellipsis: true }` |
| formItemProps  | [Ant Design Vue FormItem](https://www.antdv.com/components/form-cn/#form-item) 的部分属性                                                              | `FormItemProps \| ((formData: T, config: ProFormItemType<T, FieldType>) => FormItemProps`                                                                                                    | -                                    |
| fieldProps     | Field 的额外属性，不同 Field 值不同                                                                                                          | `((formData: T, action: ProFormActionType, rowData?: Entity) => Record<string, any>) \| Record<string, any>`                                                                                | -                                    |
| extra          | 额外扩展，支持标题及表单控件后方展示                                                                                                         | `{ label?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode); item?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode) }`                         | -                                    |
| valueEnum      | 部分表单项支持，支持 object 和 Map，Map 是支持其他基础类型作为 key                                                                           | `((formData: T, rowData?: Entity) => ProValueEnumObj \| ProValueEnumMap) \| ProValueEnumObj \| ProValueEnumMap`                                                                                                | -                                    |
| colSize        | 一个表单项占用的格子数量，占比= `colSize*span`，`colSize` 默认为 1，仅在查询表单中生效                                                       | `number`                                                                                                                                                                                     | 1                                    |
| convertValue   | 前置转化，发生在组件获得数据之前，一般是后端直接给前端的数据，有时需要精加工一下                                                             | `(value: any,namePath: NamePath) => string \| boolean \| Record<string, any>`                                                                                                                | -                                    |
| transform      | 提交时转化，发生在提交的时候，一般来说都是吐给后端的存在数据库里的数据                                                                       | `(value: any,namePath: NamePath,allValues: any) => string \| Record<string, any>`                                                                                                           | -                                    |
| options        | 部分表单项支持，select、checkboxGroud、radioGroup、treeSelect等                                                                              | `(string \| number \| RequestOptionsType)[] \| ((formData: T, rowData?: Entity) => (string \| number \| RequestOptionsType)[])`                                                              | -                                    |
| request        | 部分表单项支持，从网络获取`options` 数据                                                                                                      | `(params: U,index?: number) => Promise<(string \| number \| RequestOptionsType)[] \| { success: true; total: number; data: (string \| number \| RequestOptionsType)[] }>`                      | -                                    |
| params         | 用于 request 查询的额外参数，改变了会触发重新加载；函数中收到完整 `formData`，不直接收到 `rowData`                                                | `((formData: T) => Record<string, any>) \| Record<string, any>`                                                                                                                                | -                                    |
| dependencies   | 所依赖的 values 变化后，触发 request 重新执行，并把 values 注入到 params 里                                                                  | `NamePath[]`                                                                                                                                                                                 | -                                    |
| linkage        | 联动功能，可以`清空、禁用、隐藏 ` 其他表单项，也支持触发其他表单项的`request` 请求                                                               | `{ disabled?: Key[] \| ((value: any, formData: any, rowData?: Entity) => Key[]); hidden?: Key[] \| ((value: any, formData: any, rowData?: Entity) => Key[]); clear?: NamePath[] \| ((value: any, formData: any, rowData?: Entity) => NamePath[]); request?: Key[] \| ((value: any, formData: any, rowData?: Entity) => Key[]) }` | -                                    |
| renderFormItem | 自定义渲染表单项的Field，支持`jsx、插槽 ` 等多种渲染方式                                                                                       | `string \| (({value: any; onChange: <T = any>(value: T, ...args: any[]) => void;defaultDom: VNode; formData: T; rowData?: Entity; action: ProFormActionType }) => VNode \| string)`        | -                                    |
| render         | 自定义渲染表单项，包含label                                                                                                                  | `ProVNode \| ((params: { formData: T; defaultDom: VNode; rowData?: Entity }) => ProVNode)`                                                                                                    | -                                    |
| onChange       | 表单项value变化时的回调，在强大`linkage` 下，基本使用不到                                                                                     | `(...args: any[]) => void`                                                                                                                                                                   | -                                    |
| onInit         | 表单项初始化时的回调，此处可以回去到Field的ref                                                                                               | `(ref: any) => void`                                                                                                                                                                         | -                                    |
| children       | 表单控件，`group、formList、formSet` 下有效                                                                                                  | `ProFormItemType<T, FieldType>[] \| ((formData: T, rowData?: Entity) => ProFormItemType<T, FieldType>[])`                                                                                    | -                                    |

#### FormList fieldProps 配置

`fieldType: 'formList'` 时，以下配置放在该表单项的 `fieldProps` 中，子项放在 `children` 中。

| 参数                        | 说明                                             | 类型                                                                                                              | 默认值                                    |
| --------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| min                         | 最少行数，达到后隐藏删除图标                     | `number`                                                                                                          | `0`                                       |
| max                         | 最多行数，达到后隐藏添加按钮和复制图标           | `number`                                                                                                          | 无限制                                    |
| creatorRecord               | 新增行的初始值                                   | `Entity \| (() => Entity)`                                                                                        | `{}`                                      |
| creatorButtonProps          | 添加按钮配置，传 `false` 隐藏添加按钮            | `false \| (ButtonProps & { creatorButtonText?: string; position?: 'top' \| 'bottom' })`                             | `{ position: 'bottom', creatorButtonText: '添加一行数据' }` |
| copyIconProps               | 复制图标配置，传 `false` 隐藏                    | `false \| { icon?: string \| VNode; tooltipText?: string }`                                                        | -                                         |
| deleteIconProps             | 删除图标配置，传 `false` 隐藏                    | `false \| { icon?: string \| VNode; tooltipText?: string }`                                                        | -                                         |
| actionGuard                 | 增删前置守卫，返回 `false` 阻止操作              | `{ beforeAddRow?: (record, index?, count?) => boolean \| Promise<boolean>; beforeRemoveRow?: (index, count) => boolean \| Promise<boolean> }` | -                                         |
| onAfterAdd                  | 添加完成后的回调                                 | `(record, insertIndex, count) => void`                                                                            | -                                         |
| onAfterRemove               | 删除完成后的回调                                 | `(deleteIndex: number \| number[], count) => void`                                                                 | -                                         |
| actionRef                   | 获取列表操作 API（`get`/`getList`/`add`/`remove`/`move`） | `((action: ListActionType) => void) \| { current?: ListActionType }`                                        | -                                         |
| rowTitle / rowTitleStyle    | 行标题及其样式                                   | `string` / `CSSProperties`                                                                                        | -                                         |
| alwaysShowRowTitle          | 是否每行都显示行标题                             | `boolean`                                                                                                         | `true`                                    |
| alwaysShowItemLabel         | 是否每行都显示子表单项 label                     | `boolean`                                                                                                         | `false`                                   |
| isValidateList              | 是否校验列表非空                                 | `boolean`                                                                                                         | `false`                                   |
| emptyListMessage            | 列表为空时的校验提示                             | `string`                                                                                                          | `'列表不能为空'`                          |
| actionRender / creatorRender / itemRender | 自定义操作区/添加按钮/整行内容，值为 ProForm 插槽名或 VNode | `string \| VNode`                                                                                        | -                                         |

`min` 只限制删除按钮，不会自动创建初始行；如果需要初始行，请通过 `initialValues` 提供。

通过 `action` 插槽暴露的实例方法：

```ts
interface ListOperations {
  add: (defaultValue: Entity, index?: number) => Promise<boolean>
  remove: (index: number | number[]) => Promise<boolean>
}
```

插槽参数：

- `creator`：`{ defaultDom, add, count }`
- `action`：`{ index, action, defaultDom, record }`
- `item`：`{ listDom, actionDom, record }`

### fieldType 列表

fieldType 是 ProForm 的灵魂，ProForm 会根据 fieldType 来映射成不同的表单项。以下是支持的常见表单项：

| fieldType           | 枚举                               | 说明             |
| ------------------- | ---------------------------------- | ---------------- |
| `text`              | `ProFieldType.TEXT`                | 文本框           |
| `color`             | `ProFieldType.COLOR`               | 颜色选择器       |
| `password`          | `ProFieldType.PASSWORD`            | 密码输入框       |
| `digit`             | `ProFieldType.DIGIT`               | 数字输入框       |
| `digitRange`        | `ProFieldType.DIGIT_RANGE`         | 数字区间输入框   |
| `select`            | `ProFieldType.SELECT`              | 下拉框           |
| `treeSelect`        | `ProFieldType.TREE_SELECT`         | 树形下拉框       |
| `cascader`          | `ProFieldType.CASCADER`            | 级联选择器       |
| `textarea`          | `ProFieldType.TEXTAREA`            | 文本域           |
| `checkbox`          | `ProFieldType.CHECKBOX`            | 多选框           |
| `checkboxGroup`     | `ProFieldType.CHECKBOX_GROUP`      | 多选框组         |
| `radioGroup`        | `ProFieldType.RADIO_GROUP`         | 单选框组         |
| `switch`            | `ProFieldType.SWITCH`              | 开关             |
| `slider`            | `ProFieldType.SLIDER`              | 滑动输入条       |
| `rate`              | `ProFieldType.RATE`                | 星级组件         |
| `date`              | `ProFieldType.DATE`                | 日期             |
| `dateRange`         | `ProFieldType.DATE_RANGE`          | 日期区间         |
| `time`              | `ProFieldType.TIME`                | 时间             |
| `timeRange`         | `ProFieldType.TIME_RANGE`          | 时间区间         |
| `uploadButton`      | `ProFieldType.UPLOAD_BUTTON`       | 上传（按钮）     |
| `uploadDragger`     | `ProFieldType.UPLOAD_DRAGGER`      | 上传（拖拽）     |
| `uploadPicture`     | `ProFieldType.UPLOAD_PICTURE`      | 上传（图片）     |
| `uploadPictureList` | `ProFieldType.UPLOAD_PICTURE_LIST` | 上传（图片列表） |
| `group`             | `ProFieldType.GROUP`               | 分组             |
| `divider`           | `ProFieldType.DIVIDER`             | 分隔线           |
| `formSet`           | `ProFieldType.FORM_SET`            | 表单集合         |
| `formList`          | `ProFieldType.FORM_LIST`           | 表单列表         |
| `editableTable`     | `ProFieldType.EDITABLE_TABLE`      | 可编辑表格       |
