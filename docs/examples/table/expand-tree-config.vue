<script setup lang="ts">
import { computed, ref } from 'vue'
import { Checkbox, RadioButton, RadioGroup, Space, TypographyText } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableKey } from 'pro-design-vue'

type TreeNode = {
  id: string
  name: string
  role: string
  children?: TreeNode[]
  subItems?: TreeNode[]
}

const rawData: TreeNode[] = [
  {
    id: '1',
    name: '张伟',
    role: '部门负责人',
    children: [
      { id: '1-1', name: '李娜', role: '前端工程师' },
      { id: '1-2', name: '王强', role: '后端工程师' },
    ],
  },
  {
    id: '2',
    name: '刘洋',
    role: '部门负责人',
    children: [{ id: '2-1', name: '陈静', role: '产品经理' }],
  },
  {
    id: '3',
    name: '赵敏',
    role: '部门负责人',
    children: [
      { id: '3-1', name: '孙浩', role: '测试工程师' },
      { id: '3-2', name: '周芳', role: '运维工程师' },
    ],
  },
]

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 200 },
  { title: '角色', dataIndex: 'role' },
]

const childrenColumnName = ref<'children' | 'subItems'>('children')
const indentSize = ref(15)
const expandIconColumnIndex = ref(0)
const expandRowByClick = ref(false)
const defaultExpandAllRows = ref(false)
const expandLog = ref('')

const dataSource = computed(() =>
  childrenColumnName.value === 'children'
    ? rawData
    : rawData.map((item) => ({
        ...item,
        children: undefined,
        subItems: item.children?.map((child) => ({ ...child })),
      })),
)

const onExpand = (expanded: boolean, record: TreeNode) => {
  expandLog.value = `${expanded ? '展开' : '收起'} ${record.name}`
}

const onExpandedRowsChange = (keys: ProTableKey[]) => {
  expandLog.value = `当前展开 ${keys.length} 行`
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <RadioGroup v-model:value="childrenColumnName" button-style="solid">
        <RadioButton value="children">children 字段</RadioButton>
        <RadioButton value="subItems">subItems 字段</RadioButton>
      </RadioGroup>
      <RadioGroup v-model:value="indentSize" button-style="solid">
        <RadioButton :value="15">缩进 15px</RadioButton>
        <RadioButton :value="30">缩进 30px</RadioButton>
      </RadioGroup>
      <RadioGroup v-model:value="expandIconColumnIndex" button-style="solid">
        <RadioButton :value="0">图标在首列</RadioButton>
        <RadioButton :value="1">图标在第二列</RadioButton>
      </RadioGroup>
      <Checkbox v-model:checked="expandRowByClick">点击行展开</Checkbox>
      <Checkbox v-model:checked="defaultExpandAllRows">默认展开所有行</Checkbox>
    </Space>
    <ProTable
      :columns="columns"
      :data-source="dataSource"
      :children-column-name="childrenColumnName"
      :indent-size="indentSize"
      :expand-icon-column-index="expandIconColumnIndex"
      :expand-row-by-click="expandRowByClick"
      :default-expand-all-rows="defaultExpandAllRows"
      :default-expanded-row-keys="['1']"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      row-key="id"
      @expand="onExpand"
      @expanded-rows-change="onExpandedRowsChange"
    />
    <TypographyText type="secondary">{{
      expandLog || '点击展开图标或行查看子节点'
    }}</TypographyText>
  </Space>
</template>
