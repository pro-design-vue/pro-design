<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '名称', dataIndex: 'name', width: 200 },
  { title: '类型', dataIndex: 'type' },
]

const dataSource = ref([
  { id: '1', name: '根节点 A', type: '目录' },
  { id: '2', name: '根节点 B', type: '目录' },
  { id: '3', name: '叶子节点 C', type: '文件', isLeaf: true },
])

const childrenMap: Record<string, any[]> = {
  '1': [
    { id: '1-1', name: 'A-1', type: '文件', isLeaf: true },
    { id: '1-2', name: 'A-2', type: '目录' },
  ],
  '1-2': [{ id: '1-2-1', name: 'A-2-1', type: '文件', isLeaf: true }],
  '2': [{ id: '2-1', name: 'B-1', type: '文件', isLeaf: true }],
}

const loadData = async (record: any): Promise<any[]> => {
  await new Promise((resolve) => setTimeout(resolve, 400))
  return childrenMap[record.id] ?? []
}
</script>

<template>
  <ProTable
    :columns
    v-model:data-source="dataSource"
    :load-data="loadData"
    :pagination="false"
    :search="false"
    :tool-bar="false"
    row-key="id"
  />
</template>
