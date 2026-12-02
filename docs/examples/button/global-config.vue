<script setup lang="ts">
import { ProButton, ProConfigProvider } from 'pro-design-vue'

const accessCodes = new Set(['user:add'])
</script>

<template>
  <ProConfigProvider :access-codes="accessCodes">
    <ProButton type="primary" access-code="user:add">有权限</ProButton>
    <span>下面的“无权限”按钮不会渲染：</span>
    <ProButton access-code="user:delete">无权限</ProButton>
  </ProConfigProvider>
</template>
