<script setup lang="ts">
import { ref } from 'vue'
import { message, Space, Switch } from 'ant-design-vue'
import { ProStepsForm, ProButton, type ProFormItemType } from 'pro-design-vue'

const current = ref(0)
const allowNext = ref(true)

const steps = [
  {
    title: '基本信息',
    formProps: {
      onFinish: async () => {
        if (!allowNext.value) {
          message.warning('已拦截：不允许进入下一步')
          return false
        }
        return true
      },
    },
  },
  {
    title: '补充信息',
  },
]

const formItems: ProFormItemType[][] = [
  [
    {
      name: 'name',
      title: '姓名',
      rules: [{ required: true, message: '请输入姓名' }],
      width: 'md',
    },
  ],
  [
    {
      name: 'remark',
      title: '备注',
      fieldType: 'textarea',
    },
  ],
]

const onCurrentChange = (val: number) => {
  current.value = val
}

const onFinish = async (values: Record<string, any>) => {
  message.success(`全部提交：${JSON.stringify(values)}`)
}
</script>

<template>
  <Space style="margin-bottom: 16px">
    <span>允许进入下一步</span>
    <Switch v-model:checked="allowNext" size="small" />
    <ProButton size="small" :disabled="current === 0" @click="current--"> 外部上一步 </ProButton>
    <ProButton size="small" :disabled="current === 1" @click="current++"> 外部下一步 </ProButton>
  </Space>
  <ProStepsForm
    :current="current"
    :steps="steps"
    :items="formItems"
    @current-change="onCurrentChange"
    @finish="onFinish"
  />
</template>
