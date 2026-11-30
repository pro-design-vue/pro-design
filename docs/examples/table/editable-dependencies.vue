<script setup lang="ts">
import { ref } from 'vue'
import { Select } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableProps,
  type ProTableValueEnumType,
} from 'pro-design-vue'

const provinceValueEnum: Record<string, ProTableValueEnumType> = {
  '1': { value: '1', text: '黑龙江省' },
  '2': { value: '2', text: '浙江省' },
}

const cityValueEnum: Record<string, ProTableValueEnumType> = {
  harbin: { value: 'harbin', text: '哈尔滨市' },
  qiqihar: { value: 'qiqihar', text: '齐齐哈尔市' },
  hangzhou: { value: 'hangzhou', text: '杭州市' },
  ningbo: { value: 'ningbo', text: '宁波市' },
}

const cityOptions: Record<string, { label: string; value: string }[]> = {
  '1': [
    { label: '哈尔滨市', value: 'harbin' },
    { label: '齐齐哈尔市', value: 'qiqihar' },
  ],
  '2': [
    { label: '杭州市', value: 'hangzhou' },
    { label: '宁波市', value: 'ningbo' },
  ],
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const requestCount = ref(0)
const requestLog = ref('修改省份后，这里会显示 request 收到的参数')

const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    width: 120,
  },
  {
    title: '省份',
    dataIndex: 'province',
    valueEnum: provinceValueEnum,
    editable: {
      component: Select,
      defaultEdit: true,
    },
  },
  {
    title: '城市',
    dataIndex: 'city',
    valueEnum: cityValueEnum,
    editable: {
      component: Select,
      defaultEdit: true,
      dependencies: ['province'],
      request: async (params) => {
        requestCount.value += 1
        await sleep(300)
        requestLog.value = `第 ${requestCount.value} 次请求：\n${JSON.stringify(params, null, 2)}`
        return cityOptions[params.province] ?? []
      },
    },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', province: '1', city: 'harbin' },
  { id: 2, name: '李四', province: '2', city: 'hangzhou' },
])
</script>

<template>
  <div>
    <pre class="editable-dependencies-log">{{ requestLog }}</pre>
    <ProTable
      :columns
      :data-source="dataSource"
      :editable="{ mode: 'cell', trigger: 'click' }"
      :search="false"
      :pagination="false"
      bordered
    />
  </div>
</template>

<style scoped>
.editable-dependencies-log {
  min-height: 72px;
  padding: 12px;
  margin: 0 0 12px;
  font-size: 12px;
  white-space: pre-wrap;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
}
</style>
