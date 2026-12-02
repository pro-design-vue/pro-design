<script setup lang="ts">
import { ref } from 'vue'
import { ProButton, ProConfigProvider, ProModal } from 'pro-design-vue'

const open = ref(false)

const modalConfig = {
  draggable: true,
  showFullscreen: true,
}
</script>

<template>
  <ProConfigProvider :modal="modalConfig">
    <ProButton type="primary" @click="open = true">打开全局配置弹窗</ProButton>

    <ProModal v-model:open="open" title="全局配置弹窗"> 右上角显示全屏按钮，弹窗可拖拽。 </ProModal>
  </ProConfigProvider>
</template>
