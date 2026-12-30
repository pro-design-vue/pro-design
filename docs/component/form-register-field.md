---
title: ProForm - 注册字段
outline: deep
---

# ProForm - 注册字段

自定义表单项控件有两种方式：单个表单内使用 `renderFormItem`（见 [ProForm - 自定义渲染](/component/form-custom-render)），跨表单复用则使用 `registerField(fieldType, Component)` 全局注册，之后像内置字段一样通过 `fieldType` 使用。

如果自定义组件希望 `Form.Item` 进行校验展示，你需要注入 `Form.useInjectFormItemContext()` 并调用 `onFieldChange` / `onFieldBlur`；如需支持只读模式，接收 `readonly` 与 `readonlyProps` 并渲染 `ProFieldReadonly`。

::: tip
在 script setup 下使用 `jsx|tsx` 时，需要设置语言 `<script setup lang="tsx">`。

全局注册：

```ts
import { registerField } from 'pro-design-vue'
import CustomField from '@/components/custom-field'
const dispose = registerField('custom-field', CustomField)
// 卸载时：dispose()，或 unregisterField('custom-field')
```

使用时 `fieldType: 'custom-field'` 即可。
:::

## 基本用法

`registerField` 支持同类型重复注册（后者覆盖前者），返回仅注销本次注册的句柄；字段类型名统一规范化（kebab-case 与 camelCase 归一为同一键），因此 `demo-tag-picker` 与 `demoTagPicker` 指向同一字段组件。

::::demo 全局注册 TagPicker 字段并在表单中使用

form/register-field

::::

::::: details custom-item.vue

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

:::::

::::: details 全局注册的自定义Field，此处是参考代码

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

:::::

## 覆盖内置字段与注销

内置字段基线（`builtinFieldMap`）被冻结，仅作为兜底与恢复源，注册/注销操作都不会删除内置字段：

- 用内置字段名（如 `text`、`date`）调用 `registerField` 会覆盖该字段在表单中的渲染，开发态输出告警；调用返回的注销句柄或 `unregisterField('text')` 后自动恢复内置实现。
- `registerField` 返回的句柄只注销本次注册：若同一类型先后注册了组件 A、B，注销 A 不会影响 B；注销 B 时才移除自定义键。
- 未知 `fieldType` 在开发态告警并回退到内置 `text`；动态注册会触发响应式重新分派，已渲染的表单项会切换到新组件。

```ts
import { registerField, unregisterField, getFieldComponent } from 'pro-design-vue'

const dispose = registerField('my-field', MyField)
// 解析当前生效组件（自定义 → 内置，不含兜底）
getFieldComponent('my-field')

// 组件卸载时任选其一
dispose()
// 或 unregisterField('my-field')
```

## 作用域隔离

默认全局注册表供 `ProForm` 使用；需要独立维护字段映射（如微前端子应用各自注册、单元测试隔离）时，可用 `createFieldRegistry()` 创建互不影响的注册表实例：

```ts
import { createFieldRegistry } from 'pro-design-vue'
import type { FieldRegistry } from 'pro-design-vue'

const registry: FieldRegistry = createFieldRegistry()
const dispose = registry.registerField('isolated-field', MyField)

registry.getFieldComponent('isolatedField') // MyField
registry.customFieldMap.value // 响应式自定义字段表
dispose()
```

`FieldRegistry` 提供 `customFieldMap`（`ShallowRef<Record<string, Component>>`）、`registerField`、`unregisterField`、`getFieldComponent` 与 `resolveFieldComponent`。其中 `getFieldComponent` 会读取 `customFieldMap.value` 建立响应式依赖，`resolveFieldComponent` 在自定义与内置都未命中时兜底为内置 `text`。

## 相关 API

### 字段注册 API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| registerField | 全局注册自定义字段；同类型重复注册会覆盖，返回仅注销本次注册的句柄；覆盖内置字段时开发态告警，注销后自动恢复内置实现 | `(customFieldType: string, fieldComponent: Component) => () => void` |
| unregisterField | 按字段类型注销自定义字段并恢复内置实现，内置字段永不被删除 | `(customFieldType: string) => void` |
| createFieldRegistry | 创建作用域隔离的字段注册表，包含响应式 `customFieldMap`、`registerField`、`unregisterField`、`getFieldComponent`、`resolveFieldComponent` | `() => FieldRegistry` |
| getFieldComponent | 查询当前生效字段（自定义 → 内置，不含兜底），会建立响应式依赖 | `(fieldType: string) => Component \| undefined` |
| resolveFieldComponent | 解析当前生效字段，兜底为内置 `text` | `(fieldType: string) => Component \| undefined` |

### FieldRegistry

| 属性 | 说明 | 类型 |
| --- | --- | --- |
| customFieldMap | 响应式的自定义字段表（规范键 → 组件） | `ShallowRef<Record<string, Component>>` |
| registerField | 注册自定义字段并返回注销句柄 | `(customFieldType: string, fieldComponent: Component) => () => void` |
| unregisterField | 注销自定义字段并恢复内置实现 | `(customFieldType: string) => void` |
| getFieldComponent | 查询当前生效字段（自定义 → 内置，不含兜底） | `(fieldType: string) => Component \| undefined` |
| resolveFieldComponent | 解析当前生效字段，兜底为内置 `text` | `(fieldType: string) => Component \| undefined` |
