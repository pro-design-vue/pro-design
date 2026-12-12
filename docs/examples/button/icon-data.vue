<script setup lang="ts">
import { ref } from 'vue'
import { message, Space } from 'ant-design-vue'
import { PlusOutlined } from '@ant-design/icons-vue'
import { ProButton } from 'pro-design-vue'

const row = ref({ id: 1, name: '记录 A', locked: false })

const items = [
  { key: 'edit', label: '编辑' },
  { key: 'lock', label: '锁定', hidden: (data: any) => data.locked },
  { key: 'delete', label: '删除', disabled: (data: any) => data.locked },
]

const onClick = (_e: MouseEvent, data: any) => {
  message.info(`点击，data：${JSON.stringify(data)}`)
}

const onMenuClick = (info: any, data: any) => {
  message.info(`菜单 ${info.key}，data：${JSON.stringify(data)}`)
}

const onConfirm = (data: any) => {
  message.success(`已删除：${JSON.stringify(data)}`)
}
</script>

<template>
  <Space wrap>
    <ProButton :icon="PlusOutlined" :data="row" @click="onClick"> 图标 + data </ProButton>
    <ProButton mode="dropdown" :items="items" :data="row" @menu-click="onMenuClick">
      操作
    </ProButton>
    <ProButton
      mode="confirm"
      danger
      :data="row"
      :confirm-props="{ title: 'confirmTitle', content: 'confirmContent' }"
      @confirm="onConfirm"
    >
      删除
      <template #confirmTitle>自定义标题</template>
      <template #confirmContent>确定删除「{{ row.name }}」吗？</template>
    </ProButton>
    <ProButton size="small" @click="row.locked = !row.locked">
      {{ row.locked ? '解锁' : '锁定' }}记录
    </ProButton>
  </Space>
</template>
