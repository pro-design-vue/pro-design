<script setup lang="ts">
import { ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ListActionType, ProFormItemType } from 'pro-design-vue'
import { Button, message, Space } from 'ant-design-vue'

// items 经过 Vue 响应式代理，Vue Ref 会被解包，因此用回调或 { current } 对象接收 action
const actionRef = ref<ListActionType>()
const objectActionRef: { current?: ListActionType } = {}

const items: ProFormItemType[] = [
  {
    name: 'users',
    title: '成员（回调形式 actionRef）',
    fieldType: 'formList',
    initialValue: [{ name: '张三' }, { name: '李四' }, { name: '王五' }],
    children: [{ name: 'name', title: '姓名', width: 'md' }],
    fieldProps: {
      actionRef: (action: ListActionType) => {
        actionRef.value = action
      },
    },
  },
  {
    name: 'tags',
    title: '标签（对象形式 actionRef）',
    fieldType: 'formList',
    initialValue: [{ name: 'Vue' }],
    children: [{ name: 'name', title: '标签名', width: 'md' }],
    fieldProps: {
      actionRef: objectActionRef,
    },
  },
]

const onFinish = async (values: Record<string, any>) => {
  console.log('submit', values)
  message.success('提交成功')
}
</script>

<template>
  <Space style="margin-bottom: 16px" wrap>
    <Button @click="actionRef?.add({ name: '新成员' })">add 末尾新增</Button>
    <Button @click="actionRef?.getList() && message.info(JSON.stringify(actionRef?.getList()))">
      getList
    </Button>
    <Button @click="message.info(JSON.stringify(actionRef?.get(0)))">get(0)</Button>
    <Button @click="actionRef?.move(0, 2)">move(0, 2)</Button>
    <Button @click="actionRef?.remove(0)">remove(0)</Button>
    <Button @click="objectActionRef.current?.add({ name: '新标签' })">标签列表 add</Button>
  </Space>
  <ProForm :items="items" @finish="onFinish" />
</template>
