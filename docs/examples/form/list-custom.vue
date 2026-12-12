<script setup lang="ts">
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType } from 'pro-design-vue'
import { Button, message, Space } from 'ant-design-vue'

const items: ProFormItemType[] = [
  {
    name: 'members',
    title: '成员列表',
    fieldType: 'formList',
    tooltip: 'rowTitle 行标题 + alwaysShowItemLabel 每行显示 label + isValidateList 非空校验',
    fieldProps: {
      rowTitle: '成员 ',
      alwaysShowItemLabel: true,
      isValidateList: true,
      emptyListMessage: '请至少添加一名成员',
      creatorButtonProps: { creatorButtonText: '添加成员', position: 'top' },
      creatorRender: 'members-creator',
      actionRender: 'members-action',
    },
    children: [
      {
        name: 'name',
        title: '姓名',
        rules: [{ required: true, message: '请输入姓名' }],
        width: 'md',
      },
      {
        name: 'role',
        title: '角色',
        fieldType: 'select',
        initialValue: 'member',
        options: [
          { label: '成员', value: 'member' },
          { label: '管理员', value: 'admin' },
        ],
        width: 'sm',
      },
    ],
  },
  {
    name: 'contacts',
    title: '联系方式（item 插槽整行自定义）',
    fieldType: 'formList',
    fieldProps: {
      creatorRender: 'contacts-creator',
      itemRender: 'contacts-item',
    },
    children: [
      {
        name: 'type',
        title: '类型',
        fieldType: 'select',
        initialValue: 'phone',
        options: [
          { label: '电话', value: 'phone' },
          { label: '邮箱', value: 'email' },
        ],
        width: 'sm',
      },
      {
        name: 'value',
        title: '号码',
        rules: [{ required: true, message: '请输入号码' }],
        width: 'md',
      },
    ],
  },
]

const onFinish = async (values: Record<string, any>) => {
  console.log('submit', values)
  message.success('提交成功')
}
</script>

<template>
  <ProForm :items="items" @finish="onFinish">
    <!-- creator 插槽：自定义添加按钮，拿到 add/count/defaultDom -->
    <template #members-creator="{ add, count }">
      <Space style="margin-bottom: 12px">
        <Button type="dashed" @click="add({ role: 'member' })">添加成员</Button>
        <Button type="dashed" @click="add({ role: 'admin' })">添加管理员</Button>
        <span>共 {{ count }} 行</span>
      </Space>
    </template>
    <!-- action 插槽：保留默认复制/删除，追加「后方插入」 -->
    <template #members-action="{ index, action, defaultDom }">
      <Space>
        <component :is="defaultDom" />
        <Button type="link" size="small" @click="action.add({ role: 'member' }, index + 1)">
          后方插入
        </Button>
      </Space>
    </template>
    <template #contacts-creator="{ add, defaultDom }">
      <Space style="margin-bottom: 12px">
        <component :is="defaultDom" />
        <Button type="dashed" @click="add({ type: 'email' })">添加邮箱</Button>
      </Space>
    </template>
    <!-- item 插槽：整行自定义，listDom 为字段区、actionDom 为操作区 -->
    <template #contacts-item="{ listDom, actionDom, record }">
      <div class="contact-card">
        <div class="contact-card-header">
          <span>{{ record.type === 'email' ? '邮箱' : '电话' }}</span>
          <component :is="actionDom" />
        </div>
        <component :is="listDom" />
      </div>
    </template>
  </ProForm>
</template>

<style scoped>
.contact-card {
  padding: 12px;
  margin-bottom: 12px;
  border: 1px solid rgb(127 127 127 / 25%);
  border-radius: 6px;
}

.contact-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-weight: 600;
}
</style>
