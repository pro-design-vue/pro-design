<script setup lang="ts">
import { Tag } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 140 },
  { title: '角色', dataIndex: 'role' },
]

const dataSource: ProTableProps['dataSource'] = [
  { id: 1, name: '王五', role: '前端工程师' },
  { id: 2, name: '张三', role: '后端工程师' },
  { id: 3, name: '李四', role: '产品经理' },
  { id: 4, name: '赵六', role: '测试工程师' },
]
</script>

<template>
  <ProTable
    :columns="columns"
    :data-source="dataSource"
    :row-selection="{}"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    row-key="id"
  >
    <template #alertInfo="{ selectedRowKeys, selectedRows, onCleanSelected }">
      <span>
        已选 <strong>{{ selectedRowKeys.length }}</strong> 项：
        <Tag v-for="row in selectedRows" :key="row.id" color="blue">{{ row.name }}</Tag>
        <a style="margin-inline-start: 8px" @click="onCleanSelected">取消选择</a>
      </span>
    </template>
  </ProTable>
</template>
