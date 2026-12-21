<script setup lang="ts">
import { ref } from 'vue'
import { Radio, RadioGroup, Space } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableFilters,
  type ProTableDateFormatter,
} from 'pro-design-vue'

interface RecordType {
  key: number
  name: string
  date: string
  dateTime: string
}

const dataSource: RecordType[] = [
  { key: 1, name: '张三', date: '2024-01-15', dateTime: '2024-01-15 10:30:00' },
  { key: 2, name: '李四', date: '2024-02-20', dateTime: '2024-02-20 14:00:00' },
  { key: 3, name: '王五', date: '2024-03-10', dateTime: '2024-03-10 09:15:00' },
]

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '日期', dataIndex: 'date', valueType: 'date', filter: { fieldType: 'date' } },
  {
    title: '日期时间',
    dataIndex: 'dateTime',
    valueType: 'dateTime',
    filter: { fieldType: 'date' },
  },
]

const dateFormatter = ref<ProTableDateFormatter>('string')
const filters = ref<ProTableFilters>({})
</script>

<template>
  <div>
    <Space style="margin-bottom: 12px">
      <span>dateFormatter：</span>
      <RadioGroup v-model:value="dateFormatter">
        <Radio value="string">string</Radio>
        <Radio value="number">number</Radio>
        <Radio :value="false">false（保持 dayjs）</Radio>
      </RadioGroup>
    </Space>
    <p>当前过滤值（对外）：{{ filters }}</p>
    <ProTable
      row-key="key"
      :columns="columns"
      :data-source="dataSource"
      :pagination="false"
      :date-formatter="dateFormatter"
      v-model:filters="filters"
    />
  </div>
</template>
