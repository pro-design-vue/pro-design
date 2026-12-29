<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Checkbox, RadioButton, RadioGroup, Space, TypographyText } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const columnWidth = ref(48)
const columnTitle = ref(false)
const fixed = ref(false)
const renderCell = ref(false)

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 160 },
  { title: '年龄', dataIndex: 'age', width: 120 },
  { title: '角色', dataIndex: 'role', width: 160 },
  { title: '邮箱', dataIndex: 'email', width: 220 },
]

const dataSource: ProTableProps['dataSource'] = [
  { id: 1, name: '王五', age: 28, role: '前端工程师', email: 'wangwu@example.com' },
  { id: 2, name: '张三', age: 32, role: '后端工程师', email: 'zhangsan@example.com' },
  { id: 3, name: '李四', age: 25, role: '产品经理', email: 'lisi@example.com' },
  { id: 4, name: '赵六', age: 36, role: '测试工程师', email: 'zhaoliu@example.com' },
]

const rowSelection = computed<ProTableProps['rowSelection']>(() => ({
  columnWidth: columnWidth.value,
  columnTitle: columnTitle.value ? '选择' : undefined,
  fixed: fixed.value,
  renderCell: renderCell.value
    ? (checked, record, index, originNode) =>
        h('span', { style: 'display:inline-flex;align-items:center;gap:4px' }, [
          originNode,
          h('small', { style: 'color:#999' }, `#${index + 1}`),
        ])
    : undefined,
}))
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <RadioGroup v-model:value="columnWidth" button-style="solid" size="small">
        <RadioButton :value="48">columnWidth 48</RadioButton>
        <RadioButton :value="72">columnWidth 72</RadioButton>
      </RadioGroup>
      <Checkbox v-model:checked="columnTitle" size="small">columnTitle</Checkbox>
      <Checkbox v-model:checked="fixed" size="small">fixed（横向滚动时固定选择列）</Checkbox>
      <Checkbox v-model:checked="renderCell" size="small">renderCell（附加行号）</Checkbox>
    </Space>
    <ProTable
      :columns="columns"
      :data-source="dataSource"
      :row-selection="rowSelection"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      :scroll="{ x: 760 }"
      row-key="id"
    />
    <TypographyText type="secondary">
      设置 columnTitle 后，表头不再渲染全选 Checkbox 与选择项下拉
    </TypographyText>
  </Space>
</template>
