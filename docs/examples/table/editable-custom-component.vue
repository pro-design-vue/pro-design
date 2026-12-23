<script setup lang="ts">
import { defineComponent, h, ref } from 'vue'
import { Input, InputNumber, Rate } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

// 自定义编辑器：遵循 value / update:value / change 契约，change 才触发表格校验与提交。
// expose focus() 让单元格激活时可以自动聚焦。
const ScoreEditor = defineComponent({
  name: 'ScoreEditor',
  props: {
    value: { type: Number, default: 0 },
    disabled: Boolean,
  },
  emits: ['update:value', 'change'],
  setup(props, { emit, expose }) {
    const rootRef = ref<HTMLElement>()
    expose({
      focus: () => rootRef.value?.querySelector<HTMLElement>('[tabindex]')?.focus(),
    })
    return () =>
      h(
        'div',
        { ref: rootRef, style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
        [
          h(Rate, {
            value: props.value,
            disabled: props.disabled,
            'onUpdate:value': (next: number) => {
              emit('update:value', next)
              emit('change', next)
            },
          }),
          h('span', null, `${props.value || 0} 分`),
        ],
      )
  },
})

// component 也支持函数形式：按行数据选择不同编辑器（内置或自定义均可）
const dynamicEditor = ({ record }: any) => (record.valueType === 'number' ? InputNumber : Input)

const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    width: 160,
    editable: { fieldType: 'text' },
  },
  {
    title: '评分（自定义组件）',
    dataIndex: 'score',
    width: 200,
    editable: { component: ScoreEditor },
  },
  {
    title: '数值（按行动态选组件）',
    dataIndex: 'value',
    width: 180,
    editable: {
      component: dynamicEditor,
      rules: [{ required: true, message: '请输入值' }],
    },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', score: 4, valueType: 'number', value: 28 },
  { id: 2, name: '李四', score: 3, valueType: 'text', value: '文本示例' },
])
</script>

<template>
  <div>
    <p style="margin: 0 0 12px">
      内置编辑器优先用 <code>fieldType</code>；只有自定义组件或按行动态选择组件时才用
      <code>component</code>。「评分」列是遵循编辑器契约的自定义组件，「数值」列按行的
      <code>valueType</code> 动态选择 InputNumber / Input。
    </p>
    <ProTable
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :editable="{ mode: 'cell', trigger: 'click' }"
      :search="false"
      :pagination="false"
      bordered
    />
  </div>
</template>
