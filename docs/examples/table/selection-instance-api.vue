<script setup lang="ts">
import { ref } from 'vue'
import { Button, Space, TypographyParagraph } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableKey,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref()
const selectedRowKeys = ref<ProTableKey[]>([1, 2])

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 80 },
  { title: '姓名', dataIndex: 'name', width: 120 },
  { title: '邮箱', dataIndex: 'email' },
]

const dataSource = ref<ProTableProps['dataSource']>(
  Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    name: ['王五', '张三', '李四', '赵六'][i % 4],
    email: `user${i + 1}@example.com`,
  })),
)

const offPageRows = [
  { id: 9, name: '跨页行 9', email: 'user9@example.com' },
  { id: 10, name: '跨页行 10', email: 'user10@example.com' },
]

const setOffPageSelection = () => {
  tableRef.value?.setSelectedRowKeys([9, 10], offPageRows)
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <Button size="small" @click="tableRef?.setSelectedRowKeys([1, 2])">
        setSelectedRowKeys([1, 2])
      </Button>
      <Button size="small" @click="tableRef?.setSelectedRowKeys([...selectedRowKeys, 5, 6])">
        追加 5、6（先合并 keys）
      </Button>
      <Button size="small" @click="setOffPageSelection">跨分页回显 9、10</Button>
      <Button size="small" @click="tableRef?.cleanSelected([1])">cleanSelected([1])</Button>
      <Button size="small" @click="tableRef?.cleanSelected()">cleanSelected()</Button>
    </Space>
    <ProTable
      ref="tableRef"
      v-model:selected-row-keys="selectedRowKeys"
      :columns="columns"
      :data-source="dataSource"
      :row-selection="{}"
      :search="false"
      :tool-bar="false"
      :pagination="{ pageSize: 4 }"
      row-key="id"
    >
      <template #alertInfo="{ selectedRowKeys: keys, selectedRows, onCleanSelected }">
        <span>
          已选 {{ keys.length }} 项：{{ selectedRows.map((row) => row.name).join('、') || '无' }}
          <a style="margin-inline-start: 8px" @click="onCleanSelected">取消选择</a>
        </span>
      </template>
    </ProTable>
    <TypographyParagraph type="secondary" style="margin-bottom: 0">
      selectedRowKeys：{{ selectedRowKeys.join('、') || '无' }}
    </TypographyParagraph>
  </Space>
</template>
