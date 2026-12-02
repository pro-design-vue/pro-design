<script setup lang="ts">
import { ref } from 'vue'
import { ProButton, ProConfigProvider, ProDrawer } from 'pro-design-vue'

const open = ref(false)

const drawerConfig = {
  showFullscreen: true,
}
</script>

<template>
  <ProConfigProvider :drawer="drawerConfig">
    <ProButton type="primary" @click="open = true">打开全局配置抽屉</ProButton>

    <ProDrawer v-model:open="open" title="全局配置抽屉"> 右上角显示全屏按钮。 </ProDrawer>
  </ProConfigProvider>
</template>
