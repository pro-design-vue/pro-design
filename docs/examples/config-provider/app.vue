<script setup lang="ts">
import { App } from 'ant-design-vue'
import { defineComponent, h } from 'vue'
import { ProButton, ProConfigProvider } from 'pro-design-vue'

const appConfig = {
  message: {
    top: 24,
    duration: 2,
    prefixCls: 'pro-ant-message',
    getContainer: () => document.body,
    transitionName: 'move-up',
    maxCount: 3,
    rtl: false,
  },
  notification: {
    top: 24,
    bottom: 24,
    prefixCls: 'pro-ant-notification',
    getContainer: () => document.body,
    placement: 'topRight' as const,
    maxCount: 3,
    rtl: false,
  },
}

const AppDemo = defineComponent({
  setup() {
    const { message, notification } = App.useApp()

    const showMessage = () => {
      message.success('这是一条全局配置的 Message')
    }

    const showNotification = () => {
      notification.success({
        message: '全局配置通知',
        description: '通知位置、数量和容器由 app.notification 控制。',
      })
    }

    return () =>
      h('div', { class: 'app-demo' }, [
        h(ProButton, { type: 'primary', onClick: showMessage }, () => '显示 Message'),
        h(ProButton, { onClick: showNotification }, () => '显示 Notification'),
      ])
  },
})
</script>

<template>
  <ProConfigProvider :app="appConfig">
    <AppDemo />
  </ProConfigProvider>
</template>
