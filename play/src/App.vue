<!--
 * @Author: shen
 * @Date: 2025-07-17 10:11:59
 * @LastEditors: shen
 * @LastEditTime: 2026-12-02 00:00:00
 * @Description:
-->
<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import { ProButton, ProConfigProvider } from '@pro-design-vue/components'

import ComponentMenu from './components/ComponentMenu.vue'

const token = ref({})
const dark = ref(false)

const handlePrimaryColor = () => {
  token.value = {
    colorPrimary: 'red',
  }
}

const handleDefaultColor = () => {
  token.value = {
    colorPrimary: '#006be6',
  }
}

const handleDark = () => {
  dark.value = !dark.value
}
</script>

<template>
  <ProConfigProvider
    :dark
    :token
    pro-prefix-cls="pro1"
    prefix-cls="pro-ant"
    :access-codes="new Set(['admin', 'user'])"
    :modal="{
      showFullscreen: true,
      draggable: false,
    }"
    :drawer="{
      showFullscreen: true,
    }"
    :table="{
      cardProps: false,
      columnResizable: true,
      columnDrag: true,
      options: {
        fullScreen: false,
      },
      pagination: {
        pageSize: 25,
        pageSizeOptions: ['5', '10', '25', '50'],
        fieldNames: {
          current: 'pageNum',
          pageSize: 'size',
        },
      },
    }"
  >
    <div class="play-shell">
      <ComponentMenu />

      <main class="play-main">
        <header class="play-header">
          <ProButton @click="handlePrimaryColor">#1677ff</ProButton>
          <ProButton @click="handleDefaultColor">#006be6</ProButton>
          <ProButton type="link" @click="handleDark">暗黑</ProButton>
        </header>

        <div class="play-content">
          <RouterView />
        </div>
      </main>
    </div>
  </ProConfigProvider>
</template>

<style scoped>
.play-shell {
  display: flex;
  min-height: 100vh;
}

.play-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.play-header {
  display: flex;
  gap: 8px;
  padding: 12px 24px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

.play-content {
  flex: 1;
  min-width: 0;
  background: #fff;
}
</style>
