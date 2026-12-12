<script setup lang="ts">
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { ProPage } from 'pro-design-vue'

const activeKey = ref('base')

const tabList = [
  { key: 'base', tab: '基本信息' },
  { key: 'detail', tab: '详细信息' },
  { key: 'admin', tab: '管理设置', accessCode: 'page:admin' },
]

const onTabChange = (key: string | number) => {
  message.info(`切换到：${key}`)
}
</script>

<template>
  <ProPage
    v-model:active-key="activeKey"
    title="标签页示例"
    description="插槽名与 tab key 一致时自动渲染为对应标签内容"
    :tab-list="tabList"
    :on-tab-change="onTabChange"
  >
    <template #base>基本信息内容（插槽名与 tab key 一致）</template>
    <template #detail>详细信息内容</template>
    <template #admin>管理设置内容（配置了 accessCode，受全局权限码控制）</template>
  </ProPage>
</template>
