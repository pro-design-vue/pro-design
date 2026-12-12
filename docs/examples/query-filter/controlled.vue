<script setup lang="ts">
import { ref } from 'vue'
import { message, Space } from 'ant-design-vue'
import { ProQueryFilter, ProButton, type ProFormItemType } from 'pro-design-vue'

const collapsed = ref(true)

const items: ProFormItemType[] = [
  { name: 'name', title: '名称' },
  {
    name: 'status',
    title: '状态',
    fieldType: 'select',
    options: [
      { label: '启用', value: 'enabled' },
      { label: '禁用', value: 'disabled' },
    ],
  },
  { name: 'owner', title: '负责人' },
  { name: 'createdAt', title: '创建时间', fieldType: 'date' },
  { name: 'updatedAt', title: '更新时间', fieldType: 'date' },
  { name: 'remark', title: '备注' },
]

const onFinish = async (values: Record<string, any>) => {
  message.success(`查询：${JSON.stringify(values)}`)
}

const onCollapse = (val: boolean) => {
  collapsed.value = val
}
</script>

<template>
  <Space style="margin-bottom: 16px">
    <ProButton size="small" @click="collapsed = !collapsed">
      外部{{ collapsed ? '展开' : '收起' }}
    </ProButton>
    <span>当前状态：{{ collapsed ? '折叠' : '展开' }}</span>
  </Space>
  <ProQueryFilter
    :items="items"
    :collapsed="collapsed"
    show-hidden-num
    reset-on-submit
    @collapse="onCollapse"
    @finish="onFinish"
  />
</template>
