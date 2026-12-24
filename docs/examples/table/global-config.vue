<script setup lang="ts">
import { computed, ref } from 'vue'
import { ProButton, ProConfigProvider, ProTable, type ProTableColumnType } from 'pro-design-vue'

const version = ref(0)
const bordered = ref(true)

const tableConfig = computed(() => ({
  animateRows: true,
  bordered: bordered.value,
  cardBordered: true,
  childrenColumnName: 'children',
  expandRowByClick: false,
  selectRowByClick: true,
  rowKey: 'id',
  cardProps: false,
  size: 'middle' as const,
  columnDrag: true,
  columnResizable: true,
  editErrorDisplay: 'inline' as const,
  expandIconType: 'arrow' as const,
  rowHover: true,
  summaryPosition: 'bottom',
  columnEmptyText: '-',
  highlightSelectRow: true,
  options: {
    density: true,
    filter: true,
    fullScreen: true,
    reload: true,
    setting: true,
    search: true,
  },
  pagination: {
    pageSize: 5,
    pageSizeOptions: ['5', '10', '20'],
    fieldNames: {
      current: 'pageNo',
      pageSize: 'limit',
    },
  },
}))

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
  { title: '状态', dataIndex: 'status' },
]

const dataSource = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: ['张三', '李四', '王五'][index % 3],
  age: 18 + index,
  status: index % 2 ? '启用' : '禁用',
}))

const request = async (params: any) => {
  const current = params.pageNo ?? 1
  const pageSize = params.limit ?? 5
  const start = (current - 1) * pageSize
  return {
    success: true,
    data: dataSource.slice(start, start + pageSize),
    total: dataSource.length,
  }
}

const toggleBordered = () => {
  bordered.value = !bordered.value
  version.value += 1
}
</script>

<template>
  <ProConfigProvider :key="version" :table="tableConfig">
    <ProButton type="primary" @click="toggleBordered">
      {{ bordered ? '关闭全局边框' : '开启全局边框' }}
    </ProButton>

    <ProTable :columns :request row-key="id" />
  </ProConfigProvider>
</template>
