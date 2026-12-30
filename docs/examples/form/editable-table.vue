<script setup lang="tsx">
import { defineComponent, h, ref } from 'vue'
import type { PropType } from 'vue'
import { Input, message } from 'ant-design-vue'
import {
  ProButton,
  ProFieldType,
  ProForm,
  type ProFormActionType,
  type ProFormItemType,
  type ProTableColumnType,
} from 'pro-design-vue'

interface OrderItem {
  name: string
  count: number
  price: number
  type: string
  color: string
  discountRange?: [number, number]
  deliverDate?: string
  remark?: string
}

// 自定义单元格编辑器：通过 value / onChange 与表格编辑态联动
const CustomRemarkEditor = defineComponent({
  name: 'CustomRemarkEditor',
  props: {
    value: String,
    onChange: Function as PropType<(value: string) => void>,
  },
  setup(props) {
    return () =>
      h(Input, {
        value: props.value,
        placeholder: '自定义编辑器（备注）',
        onChange: (e: any) => props.onChange?.(e.target.value),
      })
  },
})

const formRef = ref<ProFormActionType>()
const readonly = ref(false)
const disabled = ref(false)

const required = (msg: string) => [{ required: true, message: msg }]

// 列配置同 ProTable：editable.fieldType 可选 text / digit / select / date 等
const columns: ProTableColumnType<OrderItem>[] = [
  {
    title: '商品名称',
    dataIndex: 'name',
    editable: { rules: required('请输入商品名称') },
  },
  {
    title: '数量',
    dataIndex: 'count',
    width: 120,
    editable: {
      fieldType: 'digit',
      fieldProps: { min: 1, precision: 0 },
      rules: required('请输入数量'),
    },
  },
  {
    title: '单价（元）',
    dataIndex: 'price',
    width: 140,
    editable: {
      fieldType: 'digit',
      fieldProps: { min: 0, precision: 2 },
      rules: required('请输入单价'),
    },
  },
  {
    title: '类型',
    dataIndex: 'type',
    width: 130,
    // valueEnum 同时作为下拉选项与只读时的展示文案
    valueEnum: [
      { value: 'physical', text: '实物' },
      { value: 'virtual', text: '虚拟' },
    ],
    editable: { fieldType: 'select', rules: required('请选择类型') },
  },
  {
    title: '标记色',
    dataIndex: 'color',
    width: 90,
    editable: { fieldType: 'color' },
  },
  {
    title: '折扣区间',
    dataIndex: 'discountRange',
    width: 200,
    editable: {
      fieldType: 'digitRange',
      fieldProps: { min: 0, max: 100, placeholder: ['最低', '最高'] },
    },
  },
  {
    title: '交付日期',
    dataIndex: 'deliverDate',
    width: 150,
    editable: {
      fieldType: 'date',
      fieldProps: { format: 'YYYY/MM/DD', allowClear: false, placeholder: '请选择交付日' },
    },
  },
  {
    title: '备注（自定义编辑器）',
    dataIndex: 'remark',
    width: 180,
    editable: { component: CustomRemarkEditor },
  },
]

const formItems: ProFormItemType[] = [
  {
    name: 'orderNo',
    title: '订单编号',
    tooltip: '可编辑表格作为表单项：值、校验、重置都由 ProForm 统一管理',
  },
  {
    name: 'items',
    title: '订单明细',
    fieldType: ProFieldType.EDITABLE_TABLE,
    readonly: () => readonly.value,
    disabled: () => disabled.value,
    // 与表格内各列的校验共同生效
    rules: [{ required: true, message: '请添加订单明细' }],
    fieldProps: {
      columns,
      rowKey: 'id',
      max: 5,
      min: 1,
      creatorRecord: () => ({ count: 1, price: undefined, type: 'physical', color: '#1677FF' }),
    },
  },
]

// 数据行没有 id 时，组件会自动生成临时行标识，不会写入表单值
const initialValues = {
  orderNo: 'SO-20261210',
  items: [
    {
      name: '机械键盘',
      count: 2,
      price: 199,
      type: 'physical',
      color: '#1677FF',
      discountRange: [1, 9],
      deliverDate: '2026/12/20',
      remark: '加急',
    },
    { name: '设计服务', count: 1, price: 500, type: 'virtual', color: '#52C41A' },
  ] as OrderItem[],
}

const handleFinish = async (values: Record<string, any>) => {
  console.log(values)
  message.success('提交成功，请查看控制台输出的表单值')
}

const toggleReadonly = () => {
  readonly.value = !readonly.value
  disabled.value = false
}

const toggleDisabled = () => {
  disabled.value = !disabled.value
  readonly.value = false
}
</script>

<template>
  <ProForm
    ref="formRef"
    :items="formItems"
    :initial-values="initialValues"
    layout="vertical"
    @finish="handleFinish"
  >
    <template #submitter="{ defaultDoms }">
      <component :is="defaultDoms"></component>
      <ProButton type="link" @click="toggleReadonly">切换只读</ProButton>
      <ProButton type="link" @click="toggleDisabled">切换禁用</ProButton>
    </template>
  </ProForm>
</template>
