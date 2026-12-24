<script setup lang="ts">
import { ref } from 'vue'
import { Button as AButton, Space } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const logs = ref<string[]>([])
const errors = ref<any[]>([])
const errorMap = ref<Record<string, any>>({})

const pushLog = (text: string) => {
  logs.value = [`${new Date().toLocaleTimeString()} ${text}`, ...logs.value].slice(0, 8)
}

const columns: ProTableColumnType[] = [
  {
    title: '姓名（必填/非空白）',
    dataIndex: 'name',
    width: 200,
    editable: {
      fieldType: 'text',
      required: true,
      rules: [
        { required: true, message: '请输入姓名' },
        { whitespace: true, message: '姓名不能全是空格' },
      ],
    },
  },
  {
    title: '年龄（number:true + min/max）',
    dataIndex: 'age',
    width: 240,
    editable: {
      fieldType: 'digit',
      rules: [{ number: true, min: 0, max: 120, message: '年龄需为 0-120 的数字' }],
    },
  },
  {
    title: '城市（enum）',
    dataIndex: 'city',
    width: 160,
    editable: {
      fieldType: 'select',
      fieldProps: {
        options: [
          { label: '广州', value: 'gz' },
          { label: '深圳', value: 'sz' },
        ],
      },
      rules: [{ enum: ['gz', 'sz'], message: '城市只能是广州或深圳' }],
    },
  },
  {
    title: '编码（len:6）',
    dataIndex: 'code',
    width: 160,
    editable: {
      fieldType: 'text',
      rules: [{ len: 6, message: '编码长度必须为 6' }],
    },
  },
  {
    title: '手机号（telnumber）',
    dataIndex: 'tel',
    width: 180,
    editable: {
      fieldType: 'text',
      rules: [{ telnumber: true, message: '请输入正确的手机号' }],
    },
  },
  {
    title: '身份证（idcard）',
    dataIndex: 'idcard',
    width: 200,
    editable: {
      fieldType: 'text',
      rules: [{ idcard: true, message: '请输入正确的身份证号' }],
    },
  },
  {
    title: '异步校验（别填 taken）',
    dataIndex: 'asyncValue',
    width: 220,
    editable: {
      fieldType: 'text',
      rules: [
        {
          validator: async (value: string) => {
            await new Promise((resolve) => setTimeout(resolve, 300))
            return value !== 'taken'
          },
          message: '该值已被占用',
        },
      ],
    },
  },
  {
    title: '邮箱（warning 提示）',
    dataIndex: 'email',
    width: 220,
    editable: {
      fieldType: 'text',
      rules: [
        { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, type: 'warning', message: '邮箱格式可能不正确' },
      ],
    },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  {
    id: 1,
    name: '',
    age: undefined,
    city: undefined,
    code: '',
    tel: '',
    idcard: '',
    asyncValue: '',
    email: '',
  },
])

const runValidate = async () => {
  const result = await tableRef.value?.validateAll()
  errors.value = result?.errors ?? []
  errorMap.value = result?.errorMap ?? {}
  pushLog(`validateAll() => ${errors.value.length} 个错误`)
}

const runSave = async () => {
  const [err] = (await tableRef.value?.saveEdit()) ?? []
  errors.value = err?.errors ?? []
  errorMap.value = err?.errorMap ?? {}
  pushLog(
    `saveEdit() => ${err?.type ?? '成功'}${err?.errors?.length ? ` (${err.errors.length} 个错误)` : ''}`,
  )
}

const clear = () => {
  tableRef.value?.clearValidate()
  errors.value = []
  errorMap.value = {}
  pushLog('clearValidate()')
}
</script>

<template>
  <div>
    <p style="margin: 0 0 12px">
      先修改单元格再校验（值与原值相同时会跳过校验）。异步校验输入
      <code>taken</code> 会失败；warning 类型规则不会阻止保存。
    </p>
    <Space style="margin-bottom: 12px">
      <AButton type="primary" @click="runValidate">validateAll()</AButton>
      <AButton @click="runSave">saveEdit()</AButton>
      <AButton @click="clear">clearValidate()</AButton>
    </Space>
    <ProTable
      ref="tableRef"
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :editable="{ mode: 'cell', trigger: 'click', editErrorDisplay: 'tooltip' }"
      :search="false"
      :pagination="false"
      bordered
    />
    <pre class="editable-validation-log">
errors: {{ JSON.stringify(errors, null, 2) }}
errorMap: {{ JSON.stringify(errorMap, null, 2) }}
日志: {{ logs.join('\n') }}</pre>
  </div>
</template>

<style scoped>
.editable-validation-log {
  max-height: 220px;
  padding: 12px;
  margin: 12px 0 0;
  overflow: auto;
  font-size: 12px;
  white-space: pre-wrap;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
}
</style>
