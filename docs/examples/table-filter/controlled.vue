<script setup lang="ts">
import { ref } from 'vue'
import { Button, Space } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableFilters } from 'pro-design-vue'

interface RecordType {
  key: number
  name: string
  age: number
  status: string
}

const dataSource: RecordType[] = [
  { key: 1, name: '张三', age: 28, status: 'active' },
  { key: 2, name: '李四', age: 24, status: 'inactive' },
  { key: 3, name: '王五', age: 31, status: 'active' },
  { key: 4, name: '赵六', age: 26, status: 'inactive' },
]

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', filter: { fieldType: 'text' } },
  { title: '年龄', dataIndex: 'age', filter: { fieldType: 'digit' } },
  { title: '状态', dataIndex: 'status', filter: { fieldType: 'select' } },
]

// 受控过滤：用户操作写回；外部改值覆盖
const filters = ref<ProTableFilters>({ status: 'active' })
const lastChanged = ref<string>('')

const setExternal = () => {
  // 局部更新：保留其他列已生效的过滤值
  filters.value = { ...filters.value, age: 28 }
}
const reset = () => {
  filters.value = {}
}
</script>

<template>
  <div>
    <Space style="margin-bottom: 12px">
      <Button @click="setExternal">外部设置：年龄 28</Button>
      <Button @click="reset">清空过滤</Button>
    </Space>
    <p>当前过滤：{{ filters }}</p>
    <p>最近一次操作列：{{ lastChanged }}</p>
    <ProTable
      row-key="key"
      :columns="columns"
      :data-source="dataSource"
      :pagination="false"
      v-model:filters="filters"
      @filters-change="
        (f, states, changed) =>
          (lastChanged = changed ? `${changed.columnKey}: ${changed.value}` : '外部改值')
      "
    />
  </div>
</template>
