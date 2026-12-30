<script setup lang="tsx">
import { ref, useTemplateRef } from 'vue'
import { Button, Space, message } from 'ant-design-vue'
import { ProForm, type ProFormInstance, type ProFormItemType } from 'pro-design-vue'

const formRef = useTemplateRef<ProFormInstance>('form')
const resetCount = ref(0)
const validatedValues = ref<Record<string, any>>()

const items: ProFormItemType[] = [
  { name: 'name', title: '姓名', rules: [{ required: true, message: '请输入姓名' }], width: 'md' },
  { name: 'age', title: '年龄', fieldType: 'digit', width: 'md' },
]

const onReset = async (values: Record<string, any>) => {
  resetCount.value++
  message.info(`已重置，重置前的值：${JSON.stringify(values)}`)
  return true
}

// submitter.render 完全自定义提交区：调用 validateFields 自己控制提交流程
const renderSubmitter = ({ action, defaultDoms }: any) => (
  <Space>
    {defaultDoms}
    <Button onClick={() => formRef.value?.submit()}>表单实例 submit</Button>
    <Button
      onClick={async () => {
        const values = await formRef.value?.validateFieldsReturnFormatValue()
        validatedValues.value = values
        message.success(`校验通过：${JSON.stringify(values)}`)
      }}
    >
      仅校验取值
    </Button>
    <span style="font-size: 12px; opacity: 0.7">action: {action ? 'ready' : '-'}</span>
  </Space>
)

const submitterConfig = {
  searchConfig: { submitText: '保存', resetText: '清空' },
  reverse: true,
  submitButtonProps: { type: 'primary' as const, danger: true },
  resetButtonProps: { ghost: true },
  onReset,
  render: renderSubmitter,
  colProps: { span: 24 },
}
</script>

<template>
  <ProForm ref="form" :items="items" :submitter="submitterConfig" />
  <p style="font-size: 12px; opacity: 0.7">
    重置次数：{{ resetCount }}；最近一次校验取值：{{ JSON.stringify(validatedValues) }}
  </p>
</template>
