<script setup lang="ts">
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { ProButton, ProDrawer } from 'pro-design-vue'

const open = ref(false)
</script>

<template>
  <ProButton type="primary" @click="open = true">打开抽屉</ProButton>
  <ProDrawer
    v-model:open="open"
    title="全屏与扩展区"
    description="点击标题右侧按钮切换全屏"
    show-fullscreen
    :width="480"
  >
    <template #extra>
      <ProButton size="small" type="link" @click="message.info('extra 插槽按钮')"> 更多 </ProButton>
    </template>
    <p>extra 插槽渲染在标题右侧、全屏按钮左边。</p>
    <p>移动端下抽屉高度强制全屏，且不显示全屏按钮。</p>
    <p>关闭抽屉后全屏状态重置为 default-fullscreen。</p>
  </ProDrawer>
</template>
