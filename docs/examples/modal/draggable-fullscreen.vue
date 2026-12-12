<script setup lang="ts">
import { ref } from 'vue'
import { Space } from 'ant-design-vue'
import { ProButton, ProModal } from 'pro-design-vue'

const dragOpen = ref(false)
const fullscreenOpen = ref(false)
</script>

<template>
  <Space>
    <ProButton type="primary" @click="dragOpen = true">可拖拽弹窗</ProButton>
    <ProButton @click="fullscreenOpen = true">可全屏弹窗</ProButton>
  </Space>
  <ProModal
    v-model:open="dragOpen"
    title="可拖拽弹窗"
    description="按住标题区域拖动弹窗位置"
    draggable
    :width="480"
  >
    <p>开启 draggable 后，按住标题区域即可拖动弹窗。</p>
    <p>全屏状态下拖拽自动禁用。</p>
  </ProModal>
  <ProModal
    v-model:open="fullscreenOpen"
    title="可全屏弹窗"
    description="点击标题右侧按钮切换全屏"
    show-fullscreen
    :width="520"
  >
    <p>点击标题右侧的全屏按钮切换全屏状态。</p>
    <p>移动端下弹窗自动全屏，且不显示全屏按钮。</p>
  </ProModal>
</template>
