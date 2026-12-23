<script setup lang="ts">
import { defineComponent, h, ref, Teleport } from 'vue'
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

// 带多个弹出层的自定义编辑器：弹层通过 Teleport 挂到 body。
// expose getPopupElement() 返回全部打开的弹层 DOM（支持单个或多个），
// 让表格识别「点在弹层内，不失活」；isPopupOpen() 作为无法提供 DOM 时的兜底。
const PopupSelectEditor = defineComponent({
  name: 'PopupSelectEditor',
  props: {
    value: String,
    disabled: Boolean,
  },
  emits: ['update:value', 'change'],
  setup(props, { emit, expose }) {
    const triggerRef = ref<HTMLElement>()
    const mainPopupRef = ref<HTMLElement>()
    const subPopupRef = ref<HTMLElement>()
    const mainOpen = ref(false)
    const subOpen = ref(false)
    const popupPos = ref({ top: 0, left: 0 })

    const choose = (value: string) => {
      mainOpen.value = false
      subOpen.value = false
      emit('update:value', value)
      emit('change', value)
    }

    expose({
      focus: () => triggerRef.value?.focus(),
      getPopupElement: () =>
        [mainPopupRef.value, subPopupRef.value].filter(Boolean) as HTMLElement[],
      isPopupOpen: () => mainOpen.value || subOpen.value,
    })

    return () =>
      h('div', { style: { display: 'inline-flex', alignItems: 'center', width: '100%' } }, [
        h(
          'button',
          {
            ref: triggerRef,
            disabled: props.disabled,
            class: 'editable-popup-trigger',
            onClick: () => {
              const rect = triggerRef.value?.getBoundingClientRect()
              if (rect) popupPos.value = { top: rect.bottom + 4, left: rect.left }
              mainOpen.value = !mainOpen.value
              subOpen.value = false
            },
          },
          () => props.value || '请选择',
        ),
        mainOpen.value
          ? h(
              Teleport,
              { to: 'body' },
              h(
                'div',
                {
                  ref: mainPopupRef,
                  class: 'editable-popup-panel',
                  style: { top: `${popupPos.value.top}px`, left: `${popupPos.value.left}px` },
                },
                [
                  h(
                    'div',
                    { class: 'editable-popup-option', onClick: () => choose('紧急') },
                    '紧急',
                  ),
                  h(
                    'div',
                    { class: 'editable-popup-option', onClick: () => choose('普通') },
                    '普通',
                  ),
                  h('div', { class: 'editable-popup-option', onClick: () => choose('低') }, '低'),
                  h(
                    'div',
                    {
                      class: 'editable-popup-option',
                      onClick: () => {
                        subOpen.value = !subOpen.value
                      },
                    },
                    '更多标签 ▸',
                  ),
                ],
              ),
            )
          : null,
        subOpen.value
          ? h(
              Teleport,
              { to: 'body' },
              h(
                'div',
                {
                  ref: subPopupRef,
                  class: 'editable-popup-panel editable-popup-sub',
                  style: {
                    top: `${popupPos.value.top}px`,
                    left: `${popupPos.value.left + 140}px`,
                  },
                },
                [
                  h(
                    'div',
                    { class: 'editable-popup-option', onClick: () => choose('标签A') },
                    '标签A',
                  ),
                  h(
                    'div',
                    { class: 'editable-popup-option', onClick: () => choose('标签B') },
                    '标签B',
                  ),
                ],
              ),
            )
          : null,
      ])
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
    title: '优先级（自定义多弹层）',
    dataIndex: 'priority',
    width: 180,
    editable: { component: PopupSelectEditor },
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
  { id: 1, name: '张三', score: 4, priority: '紧急', valueType: 'number', value: 28 },
  { id: 2, name: '李四', score: 3, priority: '普通', valueType: 'text', value: '文本示例' },
])
</script>

<template>
  <div>
    <p style="margin: 0 0 12px">
      内置编辑器优先用 <code>fieldType</code>；只有自定义组件或按行动态选择组件时才用
      <code>component</code>。「评分」列是遵循编辑器契约的自定义组件，「优先级」列的弹层通过
      <code>Teleport</code> 挂到 body，并通过 <code>expose getPopupElement()</code> /
      <code>isPopupOpen()</code> 让表格识别弹层内点击不失活（含主面板与二级面板两个弹层），
      「数值」列按行的 <code>valueType</code> 动态选择 InputNumber / Input。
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

<style scoped>
:global(.editable-popup-trigger) {
  width: 100%;
  height: 100%;
  padding: 0 8px;
  color: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
}

:global(.editable-popup-panel) {
  position: fixed;
  z-index: 1050;
  min-width: 120px;
  padding: 4px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  box-shadow: 0 6px 16px rgb(0 0 0 / 12%);
}

:global(.editable-popup-option) {
  padding: 4px 8px;
  cursor: pointer;
  border-radius: 4px;
}

:global(.editable-popup-option:hover) {
  background: var(--vp-c-bg-soft);
}
</style>
