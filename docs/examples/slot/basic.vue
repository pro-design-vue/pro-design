<script setup lang="ts">
import { message, Space } from 'ant-design-vue'
import { ProSlot } from 'pro-design-vue'

const onOuterClick = () => {
  message.info('外层透传的 onClick 触发')
}

const onInnerClick = () => {
  message.info('内部节点自身的 onClick 触发')
}
</script>

<template>
  <Space>
    <ProSlot class="slot-demo-btn" title="透传的 title" @click="onOuterClick">
      <button class="inner-btn" @click="onInnerClick">内部按钮</button>
    </ProSlot>
  </Space>
</template>

<style scoped>
:deep(.slot-demo-btn) {
  color: #1677ff;
  border-color: #1677ff;
}
</style>
