<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { message, Space } from 'ant-design-vue'
import { ProButton, ProCounter } from 'pro-design-vue'

const counterRef = useTemplateRef<any>('counter')
const status = ref('未开始')

const onStarted = () => {
  status.value = '动画中'
}

const onFinished = () => {
  status.value = '已完成'
  message.success('动画结束')
}
</script>

<template>
  <Space direction="vertical">
    <ProCounter
      ref="counter"
      :start-val="0"
      :end-val="8848.86"
      :decimals="2"
      :duration="2000"
      :autoplay="false"
      transition="easeOutCubic"
      prefix="海拔 "
      suffix=" m"
      @started="onStarted"
      @finished="onFinished"
    />
    <Space>
      <ProButton size="small" type="primary" @click="counterRef?.start()"> 开始 </ProButton>
      <ProButton size="small" @click="counterRef?.reset()">重置</ProButton>
      <span>状态：{{ status }}</span>
    </Space>
  </Space>
</template>
