<script setup lang="tsx">
import { h, ref } from 'vue'
import { message } from 'ant-design-vue'
import { CopyOutlined, DeleteOutlined } from '@ant-design/icons-vue'
import { ProFieldType, ProForm, type ProFormActionType, type ProFormItemType } from 'pro-design-vue'

const formRef = ref<ProFormActionType>()

const formItems: ProFormItemType[] = [
  {
    name: 'users',
    title: '成员',
    fieldType: ProFieldType.FORM_LIST,
    fieldProps: {
      min: 1,
      max: 5,
      creatorRecord: () => ({ name: '', role: undefined, status: 'enabled' }),
      creatorButtonProps: { creatorButtonText: '添加成员', position: 'bottom' },
      copyIconProps: { icon: h(CopyOutlined), tooltipText: '复制该成员' },
      deleteIconProps: { icon: h(DeleteOutlined), tooltipText: '删除该成员' },
      actionGuard: {
        beforeAddRow: (_record, _index, count) => (count ?? 0) < 5,
        beforeRemoveRow: (_index, count) => count > 1,
      },
      onAfterAdd: (_record, index, count) =>
        message.success(`已在第 ${index + 1} 行添加，共 ${count} 行`),
      onAfterRemove: (_indexes, count) => message.success(`删除后剩余 ${count} 行`),
    },
    children: [
      {
        name: 'name',
        title: '姓名',
        width: 'md',
      },
      {
        name: 'role',
        title: '角色',
        width: 'sm',
        fieldType: ProFieldType.SELECT,
        valueEnum: (_formData, rowData) => ({
          admin: { text: `管理员（${rowData?.name || '未命名'}）` },
          user: { text: '普通用户' },
        }),
      },
      {
        name: 'status',
        title: '状态',
        width: 'sm',
        fieldType: ProFieldType.SELECT,
        options: ['enabled', 'disabled'],
        initialValue: 'enabled',
      },
      {
        key: 'city',
        name: 'city',
        title: '城市',
        width: 'sm',
        fieldType: ProFieldType.SELECT,
        dependencies: ['status'],
        request: async (params, index) => {
          const status = params?.users?.[index ?? 0]?.status
          return status === 'disabled'
            ? []
            : [
                { value: 'hz', label: '杭州' },
                { value: 'sh', label: '上海' },
              ]
        },
      },
      {
        name: 'level',
        title: '级别',
        width: 'sm',
        fieldType: ProFieldType.SELECT,
        options: ['normal', 'vip'],
        linkage: {
          // 行内 linkage.request：level 变化时刷新 benefit
          request: () => ['benefit'],
        },
      },
      {
        key: 'benefit',
        name: 'benefit',
        title: '权益',
        width: 'sm',
        fieldType: ProFieldType.SELECT,
        params: (formData) => ({ users: formData.users }),
        request: async (params, index) => {
          const level = params?.users?.[index ?? 0]?.level
          return level === 'vip'
            ? [{ value: 'vip', label: '专属客服' }]
            : [{ value: 'normal', label: '基础权益' }]
        },
      },
    ],
  },
]

const handleFinish = async (values: Record<string, any>) => {
  console.log(values)
  message.success('提交成功')
}
</script>

<template>
  <ProForm ref="formRef" :items="formItems" layout="vertical" @finish="handleFinish" />
</template>
