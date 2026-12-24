<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Button as AButton, Switch as ASwitch } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const alwaysEdit = ref(true)

const selectOptions = [
  { label: '选项一', value: '1' },
  { label: '选项二', value: '2' },
  { label: '选项三', value: '3' },
  { label: '选项四', value: '4' },
  { label: '选项五', value: '5' },
  { label: '选项六', value: '6' },
]

const shortOptions = selectOptions.slice(0, 2)

const treeData = [
  {
    title: '华东',
    value: 'east',
    children: [
      { title: '上海', value: 'shanghai' },
      { title: '杭州', value: 'hangzhou' },
    ],
  },
]

const cascaderOptions = [
  {
    label: '华东',
    value: 'east',
    children: [{ label: '上海', value: 'shanghai' }],
  },
]

const testInvalid = ref(false)

const columns = computed<ProTableColumnType[]>(() => [
  {
    title: 'text',
    dataIndex: 'text',
    width: 160,
    valueType: 'text',
    editable: {
      required: true,
      rules: [
        { required: true, message: '请输入姓名' },
        { whitespace: true, message: '姓名不能全是空格' },
      ],
    },
  },
  {
    title: 'digit',
    dataIndex: 'digit',
    width: 160,
    valueType: 'digit',
    editable: {
      required: true,
      fieldProps: { allowClear: false },
      rules: [
        { required: true, message: '请输入年龄' },
        { number: true, min: 0, max: 120, message: '年龄需为 0-120 的数字' },
      ],
    },
  },
  {
    title: 'digitRange',
    dataIndex: 'digitRange',
    width: 200,
    valueType: 'digitRange',
    editable: {
      required: true,
      rules: [
        { required: true, type: 'array', message: '请输入数字区间' },
        { type: 'array', min: 2, message: '请填写完整的数字区间' },
      ],
    },
  },
  {
    title: 'textarea',
    dataIndex: 'textarea',
    width: 220,
    valueType: 'textarea',
    autoHeight: true,
    editable: {
      required: true,
      fieldProps: { autoSize: true },
      rules: [
        { required: true, message: '请输入备注' },
        { whitespace: true, message: '备注不能全是空格' },
        { max: 100, message: '备注不超过 100 字' },
      ],
    },
  },
  {
    title: 'password',
    dataIndex: 'password',
    width: 160,
    valueType: 'password',
    editable: {
      required: true,
      rules: [{ required: true, message: '请输入密码' }],
    },
  },
  {
    title: 'select',
    dataIndex: 'select',
    width: 160,
    valueType: 'select',
    editable: {
      required: true,
      fieldProps: { options: shortOptions },
      rules: [{ required: true, message: '请选择选项' }],
    },
  },
  {
    title: 'multiSelect',
    dataIndex: 'multiSelect',
    width: 220,
    valueType: 'select',
    autoHeight: true,
    editable: {
      required: true,
      fieldProps: { mode: 'multiple', options: selectOptions },
      rules: [
        { required: true, type: 'array', message: '请选择标签' },
        { type: 'array', min: 2, message: '至少选择 2 个标签' },
      ],
    },
  },
  {
    title: 'treeSelect',
    dataIndex: 'treeSelect',
    width: 160,
    valueType: 'treeSelect',
    editable: {
      required: true,
      fieldProps: { treeData },
      rules: [{ required: true, message: '请选择地区' }],
    },
  },
  {
    title: 'cascader',
    dataIndex: 'cascader',
    width: 160,
    valueType: 'cascader',
    editable: {
      required: true,
      fieldProps: { options: cascaderOptions },
      rules: [{ required: true, type: 'array', message: '请选择级联项' }],
    },
  },
  {
    title: 'autoComplete',
    dataIndex: 'autoComplete',
    width: 160,
    valueType: 'autoComplete',
    editable: {
      required: true,
      fieldProps: { options: shortOptions },
      rules: [{ required: true, message: '请输入或选择' }],
    },
  },
  { title: 'checkbox', dataIndex: 'checkbox', width: 120, valueType: 'checkbox', editable: true },
  {
    title: 'checkboxGroup',
    dataIndex: 'checkboxGroup',
    width: 220,
    valueType: 'checkboxGroup',
    autoHeight: true,
    editable: {
      required: true,
      fieldProps: { options: selectOptions },
      rules: [
        { required: true, type: 'array', message: '请至少选择 1 个选项' },
        { type: 'array', min: 2, message: '至少选择 2 个选项' },
      ],
    },
  },
  {
    title: 'radioGroup',
    dataIndex: 'radioGroup',
    width: 220,
    valueType: 'radioGroup',
    autoHeight: true,
    editable: {
      required: true,
      fieldProps: { options: selectOptions },
      rules: [{ required: true, message: '请选择一项' }],
    },
  },
  { title: 'switch', dataIndex: 'switch', width: 100, valueType: 'switch', editable: true },
  { title: 'slider', dataIndex: 'slider', width: 160, valueType: 'slider', editable: true },
  { title: 'rate', dataIndex: 'rate', width: 160, valueType: 'rate', editable: true },
  {
    title: 'color',
    dataIndex: 'color',
    width: 120,
    valueType: 'color',
    editable: {
      required: true,
      rules: [{ required: true, message: '请选择颜色' }],
    },
  },
  {
    title: 'date',
    dataIndex: 'date',
    width: 160,
    valueType: 'date',
    editable: {
      required: true,
      rules: [{ required: true, message: '请选择日期' }],
    },
  },
  {
    title: 'dateRange',
    dataIndex: 'dateRange',
    width: 220,
    valueType: 'dateRange',
    editable: {
      required: true,
      rules: [
        { required: true, type: 'array', message: '请选择日期区间' },
        { type: 'array', min: 2, message: '请填写完整的日期区间' },
      ],
    },
  },
  {
    title: 'time',
    dataIndex: 'time',
    width: 140,
    valueType: 'time',
    editable: {
      required: true,
      rules: [{ required: true, message: '请选择时间' }],
    },
  },
  {
    title: 'timeRange',
    dataIndex: 'timeRange',
    width: 220,
    valueType: 'timeRange',
    editable: {
      required: true,
      rules: [
        { required: true, type: 'array', message: '请选择时间区间' },
        { type: 'array', min: 2, message: '请填写完整的时间区间' },
      ],
    },
  },
  {
    title: 'kebab-case',
    dataIndex: 'kebab',
    width: 220,
    valueType: 'date-range',
    editable: {
      required: true,
      rules: [
        { required: true, type: 'array', message: '请选择日期区间' },
        { type: 'array', min: 2, message: '请填写完整的日期区间' },
      ],
    },
  },
  {
    title: '非法值回退 text',
    dataIndex: 'invalid',
    width: 180,
    editable: {
      required: true,
      fieldType: testInvalid.value ? ('not-a-type' as any) : 'text',
      rules: [{ required: true, message: '请输入内容' }],
    },
  },
  {
    title: 'valueType money→digit',
    dataIndex: 'money',
    width: 180,
    valueType: 'money',
    editable: {
      required: true,
      rules: [{ required: true, type: 'number', message: '请输入金额' }],
    },
  },
  {
    title: 'valueType dateTime→date',
    dataIndex: 'dateTime',
    width: 200,
    valueType: 'dateTime',
    editable: {
      required: true,
      fieldProps: { format: 'YYYY-MM-DD HH:mm:ss' },
      rules: [{ required: true, message: '请选择日期时间' }],
    },
  },
  {
    title: 'format 覆盖',
    dataIndex: 'format',
    width: 180,
    valueType: 'date',
    editable: {
      required: true,
      fieldProps: { format: 'YYYY/MM/DD' },
      rules: [{ required: true, message: '请选择日期' }],
    },
  },
])

const createDataSource = (): ProTableProps['dataSource'] => [
  {
    id: 1,
    text: '张三',
    digit: 28,
    digitRange: [1000, 2000],
    textarea:
      '这是一段较长的备注，开启 autoHeight 后编辑态 textarea 随内容换行撑开行高、组件顶部对齐，退出编辑态行高自动回退。',
    password: '123456',
    select: '1',
    multiSelect: ['1', '2', '3', '4'],
    treeSelect: 'east',
    cascader: ['east', 'shanghai'],
    autoComplete: '自动补全',
    checkbox: true,
    checkboxGroup: ['1', '2', '3', '4', '5'],
    radioGroup: '1',
    switch: true,
    slider: 50,
    rate: 4,
    color: '#1677ff',
    date: '2026-01-01',
    dateRange: ['2026-01-01', '2026-01-31'],
    time: '10:00:00',
    timeRange: ['09:00:00', '18:00:00'],
    kebab: ['2026-02-01', '2026-02-28'],
    invalid: '非法 fieldType 回退为 Input',
    money: 12345,
    dateTime: '2026-03-01 12:00:00',
    format: '2026/04/01',
  },
]

const dataSource = ref<ProTableProps['dataSource']>(createDataSource())

const clearAndValidate = async () => {
  const cleared = createDataSource()
  const row: any = cleared?.[0]
  if (!row) return
  Object.assign(row, {
    text: '',
    digit: undefined,
    digitRange: [],
    textarea: '',
    password: '',
    select: undefined,
    multiSelect: [],
    treeSelect: undefined,
    cascader: [],
    autoComplete: '',
    checkboxGroup: [],
    radioGroup: undefined,
    color: undefined,
    date: undefined,
    dateRange: [],
    time: undefined,
    timeRange: [],
    kebab: [],
    invalid: '',
    money: undefined,
    dateTime: undefined,
    format: undefined,
  })
  alwaysEdit.value = false
  dataSource.value = cleared
  await nextTick()
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  tableRef.value?.clearEdit()
  alwaysEdit.value = true
  await nextTick()
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  void tableRef.value?.validateAll()
}

const resetData = () => {
  dataSource.value = createDataSource()
  tableRef.value?.clearValidate()
}
</script>

<template>
  <div>
    <p style="margin: 0 0 12px">
      优先通过
      <code>valueType</code>
      配置列，表格会自动推断对应的只读展示与编辑组件；仅当编辑与展示不同、或需要指定非法值回退等场景时才显式使用
      <code>editable.fieldType</code>（如示例中的「非法值回退 text」列）。开启
      <code>autoHeight</code>
      的列（textarea、多选
      select、checkboxGroup、radioGroup）容器自动撑高、组件顶部对齐；未开启的列容器高度跟随表格
      <code>size</code>、组件垂直居中。带
      <code>*</code>
      的输入、数字/区间、颜色、选择、日期时间与选项组列配置了必填及范围/最少选项等校验规则，可点击「清空必填项并校验」查看校验提示与行高联动。关闭开关后改为点击单元格进入编辑态，可查看退出编辑态行高回退。
    </p>
    <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 12px">
      <ASwitch v-model:checked="alwaysEdit" />
      <span>常驻编辑态（显示全部编辑组件）</span>
      <AButton size="small" @click="clearAndValidate">清空必填项并校验</AButton>
      <AButton size="small" @click="resetData">恢复数据</AButton>
    </div>
    <ProTable
      ref="tableRef"
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :editable="{ mode: 'cell', editMode: alwaysEdit ? 'always' : 'active', trigger: 'click' }"
      :scroll="{ x: 4560 }"
      :search="false"
      :pagination="false"
      bordered
    />
  </div>
</template>
