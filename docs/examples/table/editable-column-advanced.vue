<script setup lang="ts">
import { ref } from 'vue'
import { Input, InputNumber } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const logs = ref<string[]>([])
const pushLog = (text: string) => {
  logs.value = [`${new Date().toLocaleTimeString()} ${text}`, ...logs.value].slice(0, 10)
}

const columns: ProTableColumnType[] = [
  {
    title: '动态编辑器',
    dataIndex: 'value',
    width: 200,
    editable: {
      // component 支持函数形式，按行数据选择编辑器
      component: ({ record }) => (record.valueType === 'number' ? InputNumber : Input),
      // fieldProps 支持函数形式，按行数据控制属性
      fieldProps: ({ record }) => ({
        placeholder: record.locked ? '该行已锁定' : '请输入',
      }),
      // rules 支持函数形式
      rules: ({ record }) => [{ required: true, message: `请输入${record.name}的值` }],
      // editable 按单元格判断是否可编辑
      editable: ({ record }) => !record.locked,
      onEdited: (context) => pushLog(`onEdited：${JSON.stringify(context.value)}`),
    },
  },
  {
    title: '金额（分）',
    dataIndex: 'amount',
    width: 180,
    editable: {
      fieldType: 'digit',
      // 列级 disabled 支持布尔/函数，按行数据禁用编辑器（锁定行可进入编辑态但输入框禁用）
      disabled: ({ record }) => !!record.locked,
      // 编辑器里按「元」显示，提交时写回「分」
      valueGetter: ({ value }) => (typeof value === 'number' ? value / 100 : value),
      valueSetter: ({ value, updateValue }) => {
        updateValue(Math.round(Number(value) * 100))
        return true
      },
      // 列级覆盖表格级错误展示方式
      editErrorDisplay: 'inline',
      // required: false 优先于 rules.required，表头不显示星号
      required: false,
      rules: [{ required: true, message: '请输入金额' }],
    },
  },
  {
    title: '省份',
    dataIndex: 'province',
    width: 150,
    editable: {
      // editable 支持布尔与函数，false 可整列禁止编辑
      editable: true,
      fieldType: 'select',
      fieldProps: {
        options: [
          { label: '广东', value: 'gd' },
          { label: '浙江', value: 'zj' },
        ],
        // fieldProps.onChange 的最后一个参数是 context
        onChange: (value: string, ...rest: any[]) => {
          const context = rest[rest.length - 1]
          context.setFieldValue('city', value === 'gd' ? '广州' : '杭州')
          pushLog(`setFieldValue('city', '${value === 'gd' ? '广州' : '杭州'}')`)
          context.updateRecord({ province: value })
        },
      },
    },
  },
  {
    title: '城市（联动写入）',
    dataIndex: 'city',
    width: 180,
    editable: { fieldType: 'text', keepEdit: true },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  {
    id: 1,
    name: '文本行',
    valueType: 'text',
    value: '张三',
    amount: 12500,
    province: 'gd',
    city: '广州',
    locked: false,
  },
  {
    id: 2,
    name: '数字行',
    valueType: 'number',
    value: 28,
    amount: 9800,
    province: 'zj',
    city: '杭州',
    locked: false,
  },
  {
    id: 3,
    name: '锁定行',
    valueType: 'text',
    value: '不可编辑',
    amount: 0,
    province: 'gd',
    city: '广州',
    locked: true,
  },
])
</script>

<template>
  <div>
    <p style="margin: 0 0 12px">
      第一行/第二行演示 component、fieldProps、rules 的函数形式与 valueGetter/valueSetter；第三行
      locked=true，第一列 editable 函数使其不可编辑，金额列 disabled
      函数使其进入编辑态但输入框禁用。 修改省份会通过 context.setFieldValue
      联动写入城市。金额列使用列级 inline 错误展示。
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
    <pre class="editable-column-advanced-log">{{ logs.join('\n') }}</pre>
  </div>
</template>

<style scoped>
.editable-column-advanced-log {
  min-height: 72px;
  padding: 12px;
  margin: 12px 0 0;
  font-size: 12px;
  white-space: pre-wrap;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
}
</style>
