<script setup lang="ts">
import { computed, ref } from 'vue'
import { Checkbox, RadioButton, RadioGroup, Space, TypographyText } from 'ant-design-vue'
import {
  ProTable,
  SELECTION_ALL,
  SELECTION_INVERT,
  SELECTION_NONE,
  type ProTableColumnType,
  type ProTableKey,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref()
const disableSome = ref(true)
const hideSelectAll = ref(false)
const selectionsMode = ref<'default' | 'none' | 'custom'>('default')
const selectedRowKeys = ref<ProTableKey[]>([])
const eventLog = ref('')

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 140 },
  { title: '年龄', dataIndex: 'age', width: 100 },
  { title: '角色', dataIndex: 'role' },
]

const dataSource: ProTableProps['dataSource'] = [
  { id: 1, name: '王五', age: 28, role: '前端工程师' },
  { id: 2, name: '张三', age: 32, role: '后端工程师' },
  { id: 3, name: '李四', age: 25, role: '产品经理' },
  { id: 4, name: '赵六', age: 36, role: '测试工程师' },
  { id: 5, name: '孙七', age: 29, role: '运维工程师' },
  { id: 6, name: '周八', age: 31, role: '设计师' },
]

const rowSelection = computed<ProTableProps['rowSelection']>(() => ({
  getCheckboxProps: disableSome.value
    ? (record) => ({ disabled: record.name === '王五' })
    : undefined,
  hideSelectAll: hideSelectAll.value,
  selections:
    selectionsMode.value === 'default'
      ? true
      : selectionsMode.value === 'none'
        ? false
        : [
            SELECTION_ALL,
            SELECTION_INVERT,
            SELECTION_NONE,
            {
              key: 'even',
              text: '选中偶数 ID 行',
              onSelect: (keys: ProTableKey[]) =>
                tableRef.value?.setSelectedRowKeys(keys.filter((key) => Number(key) % 2 === 0)),
            },
          ],
  onChange: (keys) => {
    selectedRowKeys.value = keys
    eventLog.value = `onChange：${JSON.stringify(keys)}`
  },
  onSelectNone: () => {
    eventLog.value = 'onSelectNone：通过「清空选择」清空了选中项'
  },
}))
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <Checkbox v-model:checked="disableSome" size="small">
        getCheckboxProps（禁用「王五」）
      </Checkbox>
      <Checkbox v-model:checked="hideSelectAll" size="small">hideSelectAll</Checkbox>
      <RadioGroup v-model:value="selectionsMode" button-style="solid" size="small">
        <RadioButton value="default">selections: true</RadioButton>
        <RadioButton value="none">selections: false</RadioButton>
        <RadioButton value="custom">自定义 selections</RadioButton>
      </RadioGroup>
    </Space>
    <ProTable
      ref="tableRef"
      :columns="columns"
      :data-source="dataSource"
      :row-selection="rowSelection"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      row-key="id"
    />
    <TypographyText type="secondary">
      当前选中：{{ selectedRowKeys.join('、') || '无' }} {{ eventLog }}
    </TypographyText>
  </Space>
</template>
