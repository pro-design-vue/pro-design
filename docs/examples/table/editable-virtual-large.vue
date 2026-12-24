<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Button, Space, Switch as ASwitch } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const statusEnum = {
  active: { text: '启用', color: 'success' },
  inactive: { text: '禁用', color: 'error' },
}

function createData(count: number) {
  const start = performance.now()
  const rows: Record<string, any>[] = new Array(count)
  for (let i = 0; i < count; i++) {
    rows[i] = {
      id: i + 1,
      name: `用户 ${i + 1}`,
      age: 18 + (i % 50),
      status: i % 2 === 0 ? 'active' : 'inactive',
      score: (i * 37) % 101,
      email: `user${i + 1}@example.com`,
      address: `上海市浦东新区第 ${i + 1} 号`,
    }
  }
  return { rows, elapsed: performance.now() - start }
}

const rowCount = ref(20_000)
const initial = createData(rowCount.value)
const dataSource = ref<ProTableProps['dataSource']>(initial.rows)
const genCost = ref(initial.elapsed)
const editableEnabled = ref(true)
const alwaysMode = ref(false)
const tableRef = ref<ProTableInstance>()

const savedCount = ref(0)
const lastSaveCost = ref<number | null>(null)

const editableConfig = computed(() =>
  editableEnabled.value
    ? {
        mode: 'cell' as const,
        editMode: alwaysMode.value ? ('always' as const) : ('active' as const),
        onSave: async () => {
          const start = performance.now()
          // 模拟接口写回
          await new Promise((resolve) => setTimeout(resolve, 120))
          lastSaveCost.value = performance.now() - start
          savedCount.value += 1
          return true
        },
      }
    : undefined,
)

const editColumn = (fieldType: 'text' | 'digit' | 'select', extra: Record<string, any> = {}) =>
  editableEnabled.value ? { fieldType, ...extra } : undefined

const columns = computed<ProTableColumnType[]>(() => [
  { title: 'ID', dataIndex: 'id', width: 90, fixed: 'left' },
  { title: '姓名', dataIndex: 'name', width: 150, fixed: 'left', editable: editColumn('text') },
  {
    title: '年龄',
    dataIndex: 'age',
    width: 110,
    editable: editColumn('digit', { fieldProps: { min: 0, max: 120 } }),
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 120,
    valueEnum: statusEnum,
    editable: editColumn('select'),
  },
  { title: '分数', dataIndex: 'score', width: 110 },
  { title: '邮箱', dataIndex: 'email', width: 200 },
  { title: '地址', dataIndex: 'address', width: 240 },
  {
    title: '操作',
    key: 'action',
    width: 130,
    fixed: 'right',
    customRender: ({ record }) =>
      editableEnabled.value
        ? h(
            Button,
            {
              type: 'link',
              size: 'small',
              onClick: () => tableRef.value?.saveEdit(record.id),
            },
            () => '保存',
          )
        : null,
  },
])

function switchRowCount(count: number) {
  const next = createData(count)
  rowCount.value = count
  dataSource.value = next.rows
  genCost.value = next.elapsed
  savedCount.value = 0
  lastSaveCost.value = null
}
</script>

<template>
  <div>
    <Space wrap style="margin-bottom: 12px">
      <span>数据量：</span>
      <Button
        :type="rowCount === 20_000 ? 'primary' : 'default'"
        size="small"
        @click="switchRowCount(20_000)"
      >
        20,000 行
      </Button>
      <Button
        :type="rowCount === 50_000 ? 'primary' : 'default'"
        size="small"
        @click="switchRowCount(50_000)"
      >
        50,000 行
      </Button>
      <span style="margin-left: 12px">启用可编辑：</span>
      <ASwitch v-model:checked="editableEnabled" size="small" />
      <span style="margin-left: 12px">常驻编辑（always）：</span>
      <ASwitch v-model:checked="alwaysMode" size="small" :disabled="!editableEnabled" />
    </Space>
    <div style="margin-bottom: 12px; font-size: 12px; color: #666">
      生成 {{ rowCount.toLocaleString() }} 行耗时 {{ genCost.toFixed(1) }}ms ·
      仅渲染可视窗口内的行与列 · 累计保存 {{ savedCount }} 次<span v-if="lastSaveCost !== null">
        · 最近一次 onSave 模拟耗时 {{ lastSaveCost.toFixed(1) }}ms</span
      >
    </div>
    <ProTable
      ref="tableRef"
      virtual
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :editable="editableConfig"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      :scroll="{ x: 1200, y: 420 }"
    />
  </div>
</template>
