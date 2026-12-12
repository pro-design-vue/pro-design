<script setup lang="ts">
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType } from 'pro-design-vue'
import { message } from 'ant-design-vue'

const items: ProFormItemType[] = [
  {
    name: 'username',
    title: '用户名',
    fieldType: 'text',
    rules: [
      { required: true, message: '请输入用户名' },
      { min: 3, message: '至少 3 个字符' },
    ],
    width: 'md',
  },
  {
    name: 'email',
    title: '邮箱',
    fieldType: 'text',
    rules: [{ type: 'email', message: '邮箱格式不正确' }],
    formItemProps: { validateTrigger: 'blur' },
    tooltip: 'validateTrigger: blur，失焦才校验',
    width: 'md',
  },
  {
    name: 'password',
    title: '密码',
    fieldType: 'password',
    rules: [{ required: true, message: '请输入密码' }],
    width: 'md',
  },
  {
    name: 'confirmPassword',
    title: '确认密码',
    fieldType: 'password',
    tooltip: 'rules 为函数，可读取 formData 做跨字段校验',
    rules: (formData) => [
      { required: true, message: '请再次输入密码' },
      {
        validator: async (_rule, value) => {
          if (value && value !== formData.password) {
            return Promise.reject(new Error('两次输入的密码不一致'))
          }
          return Promise.resolve()
        },
      },
    ],
    width: 'md',
  },
  {
    name: 'age',
    title: '年龄',
    fieldType: 'digit',
    fieldProps: { min: 0, max: 150 },
    width: 'md',
  },
  {
    name: 'bio',
    title: '简介',
    fieldType: 'textarea',
    width: 'xl',
  },
]

const onFinish = async (values: Record<string, any>) => {
  console.log('submit', values)
  message.success('校验通过，提交成功')
}

const onFinishFailed = (error: any) => {
  message.error(`校验失败：${error?.errorFields?.length ?? 0} 个字段未通过`)
}
</script>

<template>
  <ProForm
    grid
    :col-props="{ xs: 24, sm: 12 }"
    :items="items"
    required-mark="optional"
    scroll-to-first-error
    is-key-press-submit
    @finish="onFinish"
    @finish-failed="onFinishFailed"
  />
</template>
