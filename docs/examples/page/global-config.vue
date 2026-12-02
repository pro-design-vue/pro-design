<script setup lang="ts">
import { ProConfigProvider, ProPage } from 'pro-design-vue'

const pageConfig = {
  contentClass: 'global-page-content',
  pageStyle: { minHeight: '240px' },
  contentStyle: { background: '#fafafa' },
  autoContentHeight: false,
  headerClass: 'global-page-header',
  footerClass: 'global-page-footer',
  heightOffset: 0,
  contentPadding: 16,
}
</script>

<template>
  <ProConfigProvider :page="pageConfig">
    <ProPage title="全局配置页面">
      <div>页面内容区域使用全局 page 配置。</div>
      <template #footer>页面底部</template>
    </ProPage>
  </ProConfigProvider>
</template>
