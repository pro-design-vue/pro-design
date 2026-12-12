<script setup lang="ts">
import { ref } from 'vue'
import { Select, Space } from 'ant-design-vue'
import { ProLayout } from 'pro-design-vue'

const layout = ref<any>('sidebar-nav')

const options = [
  { label: '侧边菜单 sidebar-nav', value: 'sidebar-nav' },
  { label: '侧边混合菜单 sidebar-mixed-nav', value: 'sidebar-mixed-nav' },
  { label: '顶部菜单 header-nav', value: 'header-nav' },
  { label: '顶部通栏侧边导航 header-sidebar-nav', value: 'header-sidebar-nav' },
  { label: '侧边&顶部菜单 mixed-nav', value: 'mixed-nav' },
  { label: '混合双列菜单 header-mixed-nav', value: 'header-mixed-nav' },
  { label: '全屏内容 full-content', value: 'full-content' },
]
</script>

<template>
  <Space style="margin-bottom: 12px">
    <span>布局模式</span>
    <Select v-model:value="layout" :options="options" size="small" style="width: 340px" />
  </Space>
  <ProLayout
    :layout="layout"
    header-mode="static"
    :sidebar-fixed="false"
    :sidebar-fixed-button="false"
    :tabbar-enable="false"
    style="height: 420px"
  >
    <template #logo>Logo</template>
    <template #header>Header</template>
    <template #menu>Menu</template>
    <template #mixed-menu>Mixed Menu</template>
    <template #content>Content</template>
  </ProLayout>
</template>
