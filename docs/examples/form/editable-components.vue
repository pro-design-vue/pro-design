<script setup lang="ts">
import {
  AutoComplete,
  Button as AButton,
  Cascader,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Mentions,
  RadioGroup,
  Rate,
  Select,
  Slider,
  Space,
  Switch,
  TimePicker,
  TimeRangePicker,
  TreeSelect,
  message,
} from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableInstance } from 'pro-design-vue'
import { h, ref } from 'vue'

interface RecordItem {
  id: number
  text: string
  password: string
  textarea: string
  digit: number
  select: string
  treeSelect: string
  cascader: string[]
  autoComplete: string
  checkbox: boolean
  checkboxGroup: string[]
  radioGroup: string
  switch: boolean
  slider: number
  rate: number
  date: string
  dateRange: string[]
  time: string
  timeRange: string[]
  mentions: string
}

const props = defineProps<{
  value?: RecordItem[]
  name?: string
}>()

const emit = defineEmits<{
  change: [value: RecordItem[]]
  'update:value': [value: RecordItem[]]
}>()

const formItemContext = Form.useInjectFormItemContext()
const tableRef = ref<ProTableInstance>()
const innerData = ref<RecordItem[]>(
  props.value ? props.value.map((item) => ({ ...item })) : createInitialData(),
)
const nextId = ref(100)

const selectOptions = [
  { label: '选项一', value: 'a' },
  { label: '选项二', value: 'b' },
  { label: '选项三', value: 'c' },
]

const treeData = [
  {
    title: '父节点',
    value: 'parent',
    children: [
      { title: '子节点一', value: 'child1' },
      { title: '子节点二', value: 'child2' },
    ],
  },
]

const cascaderOptions = [
  {
    label: '浙江',
    value: 'zhejiang',
    children: [
      { label: '杭州', value: 'hangzhou' },
      { label: '宁波', value: 'ningbo' },
    ],
  },
]

function createInitialData(): RecordItem[] {
  return [
    {
      id: 1,
      text: '张三',
      password: '123456',
      textarea: '备注',
      digit: 18,
      select: 'a',
      treeSelect: 'child1',
      cascader: ['zhejiang', 'hangzhou'],
      autoComplete: '自动',
      checkbox: true,
      checkboxGroup: ['a'],
      radioGroup: 'b',
      switch: true,
      slider: 30,
      rate: 4,
      date: '2026-01-01',
      dateRange: ['2026-01-01', '2026-01-02'],
      time: '10:00:00',
      timeRange: ['09:00:00', '18:00:00'],
      mentions: '@张三',
    },
  ]
}

function emptyRecord(id: number): RecordItem {
  return {
    id,
    text: '',
    password: '',
    textarea: '',
    digit: 0,
    select: '',
    treeSelect: '',
    cascader: [],
    autoComplete: '',
    checkbox: false,
    checkboxGroup: [],
    radioGroup: '',
    switch: false,
    slider: 0,
    rate: 0,
    date: '',
    dateRange: [],
    time: '',
    timeRange: [],
    mentions: '',
  }
}

const requiredRule = (message: string) => [{ required: true, message }]

const syncToForm = (data: RecordItem[]) => {
  const next = data.map((item) => ({ ...item }))
  emit('change', next)
  emit('update:value', next)
  formItemContext.onFieldChange()
}

const onDataSourceChange = (data: Record<string, any>[]) => syncToForm(data as RecordItem[])

const validate = async () => {
  const result = await tableRef.value?.validateAll()
  if (!result?.errors?.length) return true
  const firstError = result.errors[0]
  throw new Error(firstError?.errorList?.[0]?.message || '表格校验未通过')
}

defineExpose({ validate })

const addRow = () => {
  tableRef.value?.addEditRow(emptyRecord(nextId.value++))
}

const removeRow = (id: number) => {
  tableRef.value?.removeEditRow(id)
  tableRef.value?.clearValidate({ rowKey: id })
}

const handleValidate = async () => {
  try {
    await validate()
    message.success('校验通过')
  } catch (error) {
    message.error((error as Error).message || '校验未通过')
  }
}

const handleSubmit = async () => {
  try {
    await validate()
    message.success(`提交成功，共 ${innerData.value.length} 行`)
  } catch {
    message.error('请先修正校验不通过的字段')
  }
}

const columns: ProTableColumnType[] = [
  {
    title: '输入框',
    dataIndex: 'text',
    width: 160,
    editable: {
      component: Input,
      defaultEdit: true,
      required: true,
      rules: requiredRule('请输入文本'),
    },
  },
  {
    title: '密码框',
    dataIndex: 'password',
    width: 160,
    editable: {
      component: Input.Password,
      defaultEdit: true,
      rules: requiredRule('请输入密码'),
    },
  },
  {
    title: '文本域',
    dataIndex: 'textarea',
    width: 160,
    editable: {
      component: Input.TextArea,
      defaultEdit: true,
      fieldProps: { autoSize: false },
      rules: requiredRule('请输入备注'),
    },
  },
  {
    title: '数字框',
    dataIndex: 'digit',
    width: 140,
    editable: {
      component: InputNumber,
      defaultEdit: true,
      fieldProps: { min: 0, max: 100 },
      rules: [{ type: 'number', min: 0, max: 100, message: '数字需在 0-100 之间' }],
    },
  },
  {
    title: '下拉框',
    dataIndex: 'select',
    width: 150,
    editable: {
      component: Select,
      defaultEdit: true,
      fieldProps: { options: selectOptions },
      rules: requiredRule('请选择下拉框'),
    },
  },
  {
    title: '树选择',
    dataIndex: 'treeSelect',
    width: 150,
    editable: {
      component: TreeSelect,
      defaultEdit: true,
      fieldProps: { treeData },
      rules: requiredRule('请选择树节点'),
    },
  },
  {
    title: '级联选择',
    dataIndex: 'cascader',
    width: 160,
    editable: {
      component: Cascader,
      defaultEdit: true,
      fieldProps: { options: cascaderOptions },
      rules: requiredRule('请选择级联项'),
    },
  },
  {
    title: '自动完成',
    dataIndex: 'autoComplete',
    width: 160,
    editable: {
      component: AutoComplete,
      defaultEdit: true,
      fieldProps: { options: selectOptions },
      rules: requiredRule('请输入自动完成'),
    },
  },
  {
    title: '复选框',
    dataIndex: 'checkbox',
    width: 90,
    editable: { component: Checkbox, defaultEdit: true },
  },
  {
    title: '复选组',
    dataIndex: 'checkboxGroup',
    width: 180,
    editable: {
      required: true,
      component: CheckboxGroup,
      defaultEdit: true,
      fieldProps: { options: selectOptions },
      rules: [{ type: 'array', min: 1, message: '请至少选择一项' }],
    },
  },
  {
    title: '单选组',
    dataIndex: 'radioGroup',
    width: 180,
    editable: {
      component: RadioGroup,
      defaultEdit: true,
      fieldProps: { options: selectOptions },
      rules: requiredRule('请选择单选组'),
    },
  },
  {
    title: '开关',
    dataIndex: 'switch',
    width: 80,
    editable: { component: Switch, defaultEdit: true },
  },
  {
    title: '滑块',
    dataIndex: 'slider',
    width: 180,
    editable: { component: Slider, defaultEdit: true },
  },
  {
    title: '评分',
    dataIndex: 'rate',
    width: 130,
    editable: {
      component: Rate,
      defaultEdit: true,
      rules: [{ type: 'number', min: 1, message: '请至少评一星' }],
    },
  },
  {
    title: '日期',
    dataIndex: 'date',
    width: 160,
    editable: {
      component: DatePicker,
      defaultEdit: true,
      rules: requiredRule('请选择日期'),
    },
  },
  {
    title: '日期区间',
    dataIndex: 'dateRange',
    width: 220,
    editable: {
      component: DatePicker.RangePicker,
      defaultEdit: true,
      rules: requiredRule('请选择日期区间'),
    },
  },
  {
    title: '时间',
    dataIndex: 'time',
    width: 150,
    editable: {
      component: TimePicker,
      defaultEdit: true,
      rules: requiredRule('请选择时间'),
    },
  },
  {
    title: '时间区间',
    dataIndex: 'timeRange',
    width: 200,
    editable: {
      component: TimeRangePicker,
      defaultEdit: true,
      rules: requiredRule('请选择时间区间'),
    },
  },
  {
    title: '提及',
    dataIndex: 'mentions',
    width: 160,
    editable: {
      component: Mentions,
      defaultEdit: true,
      fieldProps: { options: selectOptions },
      rules: requiredRule('请输入提及'),
    },
  },
  {
    title: '操作',
    key: 'action',
    width: 80,
    fixed: 'right',
    customRender: ({ record }) =>
      h(
        AButton,
        {
          type: 'link',
          size: 'small',
          danger: true,
          onClick: () => removeRow(record.id as number),
        },
        { default: () => '删除' },
      ),
  },
]
</script>

<template>
  <div>
    <Space style="margin-bottom: 8px">
      <AButton type="dashed" @click="addRow">新增一行</AButton>
      <AButton @click="handleValidate">校验</AButton>
      <AButton type="primary" @click="handleSubmit">提交</AButton>
    </Space>
    <ProTable
      ref="tableRef"
      row-key="id"
      :columns="columns"
      :data-source="innerData"
      :editable="{ mode: 'cell', trigger: 'click', editErrorDisplay: 'tooltip' }"
      :search="false"
      :pagination="{ pageSize: 10, showSizeChanger: false }"
      :scroll="{ x: 'max-content' }"
      @update:data-source="onDataSourceChange"
    />
  </div>
</template>
