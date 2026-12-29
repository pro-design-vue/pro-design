<script setup lang="ts">
import { ref } from 'vue'
import { Checkbox, Space, TypographyText } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableKey,
  type ProTableProps,
} from 'pro-design-vue'

const selectedRowKeys = ref<ProTableKey[]>([1, 2])
const showAlert = ref(true)
const alwaysShowAlert = ref(true)
const highlightSelectRow = ref(true)

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 80 },
  { title: '姓名', dataIndex: 'name', width: 140 },
  { title: '角色', dataIndex: 'role' },
]

const dataSource: ProTableProps['dataSource'] = [
  { id: 1, name: '王五', role: '前端工程师' },
  { id: 2, name: '张三', role: '后端工程师' },
  { id: 3, name: '李四', role: '产品经理' },
  { id: 4, name: '赵六', role: '测试工程师' },
]
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <Checkbox v-model:checked="showAlert">v-model:show-alert（提示栏显隐）</Checkbox>
      <Checkbox v-model:checked="alwaysShowAlert">
        always-show-alert（启用提示栏，false 时始终不展示）
      </Checkbox>
      <Checkbox v-model:checked="highlightSelectRow">highlight-select-row（高亮选中行）</Checkbox>
    </Space>
    <ProTable
      v-model:selected-row-keys="selectedRowKeys"
      v-model:show-alert="showAlert"
      :always-show-alert="alwaysShowAlert"
      :highlight-select-row="highlightSelectRow"
      :columns="columns"
      :data-source="dataSource"
      :row-selection="{}"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      row-key="id"
    />
    <TypographyText type="secondary">
      selectedRowKeys：{{ selectedRowKeys.join('、') || '无' }}；showAlert：{{ showAlert }}
    </TypographyText>
  </Space>
</template>
