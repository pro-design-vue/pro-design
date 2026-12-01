<!--
 * @Author: shen
 * @Date: 2026-12-01 10:00:00
 * @LastEditors: shen
 * @LastEditTime: 2026-12-01 10:00:00
 * @Description: Form / FormList 回归测试页面
-->
<script setup lang="ts">
import { ref } from 'vue'
import { Button as AButton, Space, message } from 'ant-design-vue'
import {
  ProForm,
  ProFieldType,
  type ProFormInstance,
  type ProFormItemType,
} from '@pro-design-vue/components'

const formRef = ref<ProFormInstance>()
const log = ref('')
const remoteLoading = ref(false)

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const makeRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    name: `用户${index + 1}`,
    age: 18 + (index % 40),
    status: index % 2 === 0 ? 'enabled' : 'disabled',
    role: index % 3 === 0 ? 'admin' : 'user',
  }))

const initialValues = {
  username: 'Pro Design',
  status: 'enabled',
  dateRange: ['2026-01-01', '2026-12-31'],
  users: makeRows(40),
}

const statusValueEnum = {
  enabled: { text: '启用' },
  disabled: { text: '禁用' },
}

const roleValueEnum = {
  admin: { text: '管理员' },
  user: { text: '普通用户' },
  guest: { text: '访客' },
}

const items: ProFormItemType[] = [
  {
    name: 'username',
    title: '用户名',
    fieldType: ProFieldType.TEXT,
    rules: [{ required: true, message: '请输入用户名' }],
    width: 'md',
  },
  {
    name: 'status',
    title: '状态',
    fieldType: ProFieldType.SELECT,
    valueEnum: statusValueEnum,
    width: 'sm',
  },
  {
    name: 'remoteSelect',
    title: '远程 Select',
    fieldType: ProFieldType.SELECT,
    dependencies: ['status'],
    fieldProps: {
      showSearch: true,
      placeholder: '输入关键字搜索',
    },
    request: async (params: any) => {
      remoteLoading.value = true
      await sleep(500)
      remoteLoading.value = false
      const keyword = String(params?.keyword ?? '').toLowerCase()
      return [
        { label: `选项 A-${params?.status ?? 'all'}`, value: 'a' },
        { label: `选项 B-${params?.status ?? 'all'}`, value: 'b' },
        { label: '测试关键字', value: 'keyword' },
      ].filter((item) => !keyword || item.label.toLowerCase().includes(keyword))
    },
    width: 'md',
  },
  {
    name: 'dateRange',
    title: '日期区间',
    fieldType: ProFieldType.DATE_RANGE,
    transform: (value: any) => ({
      startDate: value?.[0],
      endDate: value?.[1],
    }),
    width: 'md',
  },
  {
    name: ['profile', 'nickname'],
    title: '嵌套昵称',
    fieldType: ProFieldType.TEXT,
    transform: (value: any) => ({ nickname: value }),
    width: 'sm',
  },
  {
    name: 'users',
    title: '成员列表',
    fieldType: ProFieldType.FORM_LIST,
    fieldProps: {
      creatorButtonProps: { creatorButtonText: '新增成员' },
      alwaysShowRowTitle: false,
      isValidateList: true,
      emptyListMessage: '请至少添加一个成员',
      min: 0,
      max: 500,
    },
    children: [
      {
        name: 'name',
        title: '姓名',
        fieldType: ProFieldType.TEXT,
        rules: [{ required: true, message: '请输入成员姓名' }],
        width: 'md',
      },
      {
        name: 'age',
        title: '年龄',
        fieldType: ProFieldType.DIGIT,
        fieldProps: { min: 0, max: 120 },
        width: 'sm',
      },
      {
        name: 'status',
        title: '状态',
        fieldType: ProFieldType.SELECT,
        valueEnum: statusValueEnum,
        width: 'sm',
      },
      {
        name: 'role',
        title: '角色',
        fieldType: ProFieldType.SELECT,
        dependencies: ['status'],
        valueEnum: roleValueEnum,
        width: 'sm',
      },
    ],
  },
]

const appendLog = (label: string, value: unknown) => {
  log.value = `${label}: ${JSON.stringify(value, null, 2)}`
  console.log(`[FormPlayground] ${label}`, value)
}

const getValues = () => {
  appendLog('getFieldsValue', formRef.value?.getFieldsValue())
}

const getFormatValues = async () => {
  appendLog(
    'validateFieldsReturnFormatValue',
    await formRef.value?.validateFieldsReturnFormatValue(),
  )
}

const validate = async () => {
  try {
    const values = await formRef.value?.validateFields()
    appendLog('validateFields success', values)
    message.success('校验通过')
  } catch (error) {
    appendLog('validateFields failed', error)
    message.error('校验失败')
  }
}

const submit = () => {
  formRef.value?.submit()
}

const reset = () => {
  formRef.value?.reset()
  log.value = ''
}

const fillUsers = (count: number) => {
  const values = formRef.value?.getFieldsValue() ?? {}
  formRef.value?.setFieldsValue({
    ...values,
    users: makeRows(count),
  })
  appendLog(`setFieldsValue users(${count})`, { count })
}

const onFinish = async (values: any) => {
  await sleep(300)
  appendLog('finish', values)
  message.success('提交成功')
}

const onFinishFailed = (error: any) => {
  appendLog('finish-failed', error)
  message.error('提交失败')
}

const onValuesChange = (values: any) => {
  console.log('[FormPlayground] values-change', values)
}
</script>

<template>
  <div style="padding: 24px">
    <h2>Form / FormList 回归测试</h2>

    <Space wrap style="margin-bottom: 16px">
      <AButton @click="getValues">获取表单值</AButton>
      <AButton @click="getFormatValues">获取格式化值</AButton>
      <AButton type="primary" @click="validate">校验</AButton>
      <AButton type="primary" @click="submit">提交</AButton>
      <AButton @click="reset">重置</AButton>
      <AButton @click="fillUsers(100)">填充 100 行</AButton>
      <AButton @click="fillUsers(300)">填充 300 行</AButton>
      <span>remoteLoading: {{ remoteLoading }}</span>
    </Space>

    <ProForm
      ref="formRef"
      :items="items"
      :initial-values="initialValues"
      layout="vertical"
      grid
      @finish="onFinish"
      @finish-failed="onFinishFailed"
      @values-change="onValuesChange"
      @init="(values, action) => appendLog('init', { values, action: !!action })"
    />

    <pre
      style="
        max-height: 320px;
        padding: 12px;
        margin-top: 16px;
        overflow: auto;
        background: #f6f8fa;
        border: 1px solid #ddd;
      "
      >{{ log || '操作日志会显示在这里' }}</pre>
  </div>
</template>
