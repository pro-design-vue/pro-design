<script setup lang="ts">
import { ref } from 'vue'
import { message, Space, Tag } from 'ant-design-vue'
import { ProClipboard } from 'pro-design-vue'

const copied = ref(false)

const onCopiedChange = (value: boolean) => {
  copied.value = value
  if (value) {
    message.success('自定义反馈：复制成功')
  }
}
</script>

<template>
  <Space>
    <ProClipboard text="自定义反馈文本" :tooltip="false" @copied-change="onCopiedChange">
      <a>点击复制（无内置提示）</a>
    </ProClipboard>
    <Tag :color="copied ? 'success' : 'default'">
      {{ copied ? '已复制' : '未复制' }}
    </Tag>
  </Space>
</template>
