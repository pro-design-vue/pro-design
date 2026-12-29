<script setup lang="ts">
import { computed, ref } from 'vue'
import { RadioButton, RadioGroup, Space, TypographyText } from 'ant-design-vue'
import {
  ProTable,
  SELECTION_ALL,
  SELECTION_INVERT,
  SELECTION_NONE,
  type ProTableColumnType,
  type ProTableKey,
  type ProTableProps,
} from 'pro-design-vue'

type Mode = 'page-100' | 'page-500' | 'page-1000' | 'virtual'
const mode = ref<Mode>('page-100')
const selectedRowKeys = ref<ProTableKey[]>([])
const lastAction = ref('')

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 100 },
  { title: '姓名', dataIndex: 'name', width: 160 },
  { title: '角色', dataIndex: 'role', width: 160 },
  { title: '邮箱', dataIndex: 'email' },
]

const dataSource: ProTableProps['dataSource'] = Array.from({ length: 50_000 }, (_, i) => ({
  id: i + 1,
  name: `用户 ${i + 1}`,
  role: ['前端工程师', '后端工程师', '产品经理', '测试工程师'][i % 4],
  email: `user${i + 1}@example.com`,
}))

const pagination = computed(() =>
  mode.value === 'virtual'
    ? false
    : { pageSize: Number(mode.value.split('-')[1]), showSizeChanger: false },
)

const rowSelection = computed<ProTableProps['rowSelection']>(() => ({
  selections: [SELECTION_ALL, SELECTION_INVERT, SELECTION_NONE],
  onChange: (keys) => {
    const start = performance.now()
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        lastAction.value = `${keys.length ? '选中' : '清空'} ${keys.length} 项，更新耗时 ${(performance.now() - start).toFixed(1)}ms`
      })
    })
  },
}))

const onModeChange = () => {
  selectedRowKeys.value = []
  lastAction.value = ''
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <RadioGroup v-model:value="mode" button-style="solid" size="small" @change="onModeChange">
        <RadioButton value="page-100">前端分页 100 行/页</RadioButton>
        <RadioButton value="page-500">前端分页 500 行/页</RadioButton>
        <RadioButton value="page-1000">前端分页 1000 行/页</RadioButton>
        <RadioButton value="virtual">虚拟滚动 50,000 行</RadioButton>
      </RadioGroup>
    </Space>
    <ProTable
      :key="mode"
      v-model:selected-row-keys="selectedRowKeys"
      :virtual="mode === 'virtual'"
      :columns="columns"
      :data-source="dataSource"
      :row-selection="rowSelection"
      :pagination="pagination"
      :scroll="{ y: 400 }"
      :search="false"
      :tool-bar="false"
      row-key="id"
    >
      <template #alertInfo="{ selectedRowKeys: keys, selectedRows }">
        <span>
          已选 {{ keys.length }} 项
          <template v-if="selectedRows.length">
            （{{
              selectedRows
                .slice(0, 3)
                .map((row) => row.name)
                .join('、')
            }}{{ selectedRows.length > 3 ? '…' : '' }}）
          </template>
        </span>
        <TypographyText v-if="lastAction" type="secondary" style="margin-inline-start: 8px">
          {{ lastAction }}
        </TypographyText>
      </template>
    </ProTable>
    <TypographyText type="secondary">
      前端分页表头全选仅选当前页，下拉「全选所有」会选中全部 50,000 行；虚拟滚动只渲染可视窗口行。
    </TypographyText>
  </Space>
</template>
