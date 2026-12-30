---
title: ProForm - 自定义渲染
outline: deep
---

# ProForm - 自定义渲染

ProForm 内置了很多[Field](./form-field-types#fieldtype-列表)，基本能满足大多数业务场景，当然任何组件不支持自定义，那是不完美的，ProForm 不仅仅支持自定义 `Field`，还支持自定义 `title、extra、render` 等，并且所有都支持使用 `函数|插槽` 两种方式实现，且参数一致。

自定义 Field 支持局部和全局配置，局部使用 `renderFormItem` 配置，全局使用 `registerField` 注册。如果自定义组件希望 `Form.Item` 进行校验展示，你需要 `const {id, onFieldChange, onFieldBlur} = useInjectFormItemContext()` 注入，并调用相应的方法。

支持 Ant Design Vue FormItem 的 `'extra'、'help'` 自定义插槽，使用方式：`formItemProps: {extra: 'custom-item-extra', help: 'custom-item-help'}`。

支持 Ant Design Vue Form Field 的自定义插槽，如：`Input|Select|Checkbox`，根据定义的 `fieldType` 使用，使用方式：`fieldProps: {addonAfter: 'addonAfter', suffix: 'suffix'}`。

1. 使用函数时，需要返回 `jsx|tsx` 或 `h函数` 的 VNode，`((params: { formData: T }) => VNode)`。
2. 使用插槽时，没有固定的 `slot name`，在支持插槽的配置下使用字符串时会优先查找有没有插槽，如：`title: 'custom-title'`，需要在 ProForm 下使用插槽，`<template #custom-title={formData}>我是自定义标题</template>`。

::: tip
在 script setup 下使用 `jsx|tsx` 时，需要设置语言 `<script setup lang="tsx">`。

全局注册：

```ts
import { registerField } from 'pro-design-vue'
import CustomField from '@/components/custom-field'
registerField('custom-field', CustomField)
```

使用时 `fieldType:'custom-field'` 即可，当然全局注册组件也需要满足一些基本条件，参考下方详情。
:::

::::demo

form/render

::::

## 全局注册自定义字段

局部自定义可通过 `renderFormItem` 完成；若某个自定义字段需要在多个表单中复用，使用 `registerField(fieldType, Component)` 全局注册后即可像内置字段一样通过 `fieldType` 使用（同类型重复注册会覆盖旧实现，kebab-case 与 camelCase 归一为同一键，覆盖内置字段后注销会自动恢复内置实现）。`registerField` 返回仅注销本次注册的句柄，也可用 `unregisterField(fieldType)` 按类型注销；微前端等多实例场景可用 `createFieldRegistry()` 创建隔离的字段注册表。自定义字段组件注入 `Form.useInjectFormItemContext()` 并调用 `onFieldChange` 即可接入校验。

::::demo 全局注册 TagPicker 字段并在表单中使用

form/register-field

::::

:::: details custom-item.vue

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

::::

:::: details 全局注册的自定义Field，此处是参考代码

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

::::

## 相关 API

### ProFormItemType 自定义渲染相关

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| renderFormItem | 自定义渲染表单项的 Field，支持 `jsx、插槽` 等多种渲染方式 | `string \| (({ value, onChange, defaultDom, formData, rowData?, action }) => VNode \| string)` | - |
| render | 自定义渲染表单项，包含 label | `ProVNode \| ((params: { formData: T; defaultDom: VNode; rowData?: Entity }) => ProVNode)` | - |
| title | 标题的内容，是 form 中的 label | `ProVNode \| ((params: { formData: T; readonly?: boolean; rowData?: Entity }) => ProVNode)` | - |
| extra | 额外扩展，支持标题及表单控件后方展示 | `{ label?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode); item?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode) }` | - |
| formItemProps | [Ant Design Vue FormItem](https://www.antdv.com/components/form-cn/#form-item) 的部分属性 | `FormItemProps \| ((formData: T, config: ProFormItemType<T, FieldType>) => FormItemProps` | - |

### 字段注册 API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| registerField | 全局注册自定义字段；同类型重复注册会覆盖，返回仅注销本次注册的句柄；覆盖内置字段时开发态告警，注销后自动恢复内置实现 | `(customFieldType: string, fieldComponent: Component) => () => void` |
| unregisterField | 按字段类型注销自定义字段并恢复内置实现，内置字段永不被删除 | `(customFieldType: string) => void` |
| createFieldRegistry | 创建作用域隔离的字段注册表，包含响应式 `customFieldMap`、`registerField`、`unregisterField`、`getFieldComponent`、`resolveFieldComponent` | `() => FieldRegistry` |
| getFieldComponent | 查询当前生效字段（自定义 → 内置，不含兜底），会建立响应式依赖 | `(fieldType: string) => Component \| undefined` |
| resolveFieldComponent | 解析当前生效字段，兜底为内置 `text` | `(fieldType: string) => Component \| undefined` |
