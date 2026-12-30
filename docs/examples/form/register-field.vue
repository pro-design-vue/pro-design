<script setup lang="ts">
import { computed, defineComponent, h, onUnmounted, useAttrs } from 'vue'
import type { PropType } from 'vue'
import { Form, Tag, Select, message } from 'ant-design-vue'
import { ProForm, registerField } from 'pro-design-vue'
import type { ProFormItemType } from 'pro-design-vue'

// 1. 定义自定义字段组件，注入 Form.Item 上下文以支持校验
const TagPickerField = defineComponent({
  name: 'DemoTagPickerField',
  props: {
    value: Array as PropType<string[]>,
    onChange: Function as PropType<(value: string[]) => void>,
    readonly: Boolean,
  },
  setup(props) {
    const attrs = useAttrs()
    const formItemContext = Form.useInjectFormItemContext()
    const options = ['Vue', 'React', 'Angular', 'Svelte']
    return () =>
      props.readonly
        ? h(
            'div',
            (props.value ?? []).map((v) => h(Tag, { key: v }, () => v)),
          )
        : h(Select as any, {
            ...attrs,
            mode: 'multiple',
            value: props.value ?? [],
            options: options.map((label) => ({ label, value: label })),
            onChange: (val: string[]) => {
              props.onChange?.(val)
              formItemContext.onFieldChange()
            },
          })
  },
})

// 2. 全局注册（同类型重复注册会覆盖旧实现，返回仅注销本次注册的句柄）
const FIELD_TYPE = 'demo-tag-picker'
const dispose = registerField(FIELD_TYPE, TagPickerField)

// 3. 在 items 中通过 fieldType 使用；卸载时注销避免影响其它页面
const items = computed<ProFormItemType[]>(() => [
  {
    name: 'frameworks',
    title: '掌握的框架（全局注册字段）',
    fieldType: FIELD_TYPE,
    rules: [{ required: true, message: '请选择至少一个框架' }],
    initialValue: ['Vue'],
  },
  { name: 'name', title: '姓名', initialValue: 'Pro Design' },
])

const onFinish = async (values: Record<string, any>) => {
  message.success(`提交成功：${JSON.stringify(values)}`)
}

// 在组件卸载时注销本次注册；也可用 unregisterField(FIELD_TYPE) 按类型注销
onUnmounted(dispose)
</script>

<template>
  <ProForm :items="items" @finish="onFinish" />
</template>
