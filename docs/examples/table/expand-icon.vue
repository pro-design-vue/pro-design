<script setup lang="ts">
import { computed, ref } from 'vue'
import { Checkbox, RadioButton, RadioGroup, Space } from 'ant-design-vue'
import { MinusOutlined, PlusOutlined } from '@ant-design/icons-vue'
import { ProTable, type ProTableColumnType, type ProTableKey } from 'pro-design-vue'

type MemberRecord = {
  key: string
  name: string
  role: string
  allowExpand?: boolean
  projects: string[]
}

const dataSource: MemberRecord[] = [
  { key: '1', name: '张伟', role: '部门负责人', projects: ['设计系统', '组件库'] },
  { key: '2', name: '刘洋', role: '产品经理', allowExpand: false, projects: ['需求管理平台'] },
  { key: '3', name: '赵敏', role: '测试工程师', projects: ['自动化测试', '性能测试'] },
]

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 200 },
  { title: '角色', dataIndex: 'role' },
]

const iconMode = ref<'default' | 'arrow' | 'custom'>('custom')
const expandIconColumnIndex = ref(0)
const expandColumnWidth = ref(48)
const expandFixed = ref(false)
const expandRowByClick = ref(false)
const disablePartialRows = ref(true)
const expandLog = ref('')

const fixedType = computed(() =>
  !expandFixed.value
    ? undefined
    : expandIconColumnIndex.value === 0
      ? 'left'
      : expandIconColumnIndex.value === columns.length
        ? 'right'
        : undefined,
)

const rowExpandable = (record: MemberRecord) => record.allowExpand !== false

const onExpand = (expanded: boolean, record: MemberRecord) => {
  expandLog.value = `${expanded ? '展开' : '收起'} ${record.name}`
}

const onExpandedRowsChange = (keys: ProTableKey[]) => {
  expandLog.value = `当前展开 ${keys.length} 行`
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <RadioGroup v-model:value="iconMode" button-style="solid">
        <RadioButton value="default">默认图标</RadioButton>
        <RadioButton value="arrow">箭头图标</RadioButton>
        <RadioButton value="custom">自定义图标</RadioButton>
      </RadioGroup>
      <RadioGroup v-model:value="expandIconColumnIndex" button-style="solid">
        <RadioButton :value="0">展开列在首列</RadioButton>
        <RadioButton :value="columns.length">展开列在末列</RadioButton>
      </RadioGroup>
      <RadioGroup v-model:value="expandColumnWidth" button-style="solid">
        <RadioButton :value="48">列宽 48</RadioButton>
        <RadioButton :value="64">列宽 64</RadioButton>
      </RadioGroup>
    </Space>
    <Space wrap>
      <Checkbox v-model:checked="expandFixed">固定展开列</Checkbox>
      <Checkbox v-model:checked="expandRowByClick">点击行展开</Checkbox>
      <Checkbox v-model:checked="disablePartialRows">禁止部分行展开</Checkbox>
      <span style="color: rgb(0 0 0 / 45%)">{{ expandLog || '点击展开图标或行查看参与项目' }}</span>
    </Space>
    <ProTable
      :columns="columns"
      :data-source="dataSource"
      :expand-icon-type="iconMode === 'arrow' ? 'arrow' : 'default'"
      :expand-icon-column-index="expandIconColumnIndex"
      :expand-column-width="expandColumnWidth"
      :expand-fixed="fixedType"
      :expand-row-by-click="expandRowByClick"
      :row-expandable="disablePartialRows ? rowExpandable : undefined"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      row-key="key"
      @expand="onExpand"
      @expanded-rows-change="onExpandedRowsChange"
    >
      <template #expandedRowRender="{ record }">
        <div style="padding: 8px 24px">参与项目：{{ record.projects.join('、') }}</div>
      </template>
      <template
        v-if="iconMode === 'custom'"
        #expandIcon="{ expanded, expandable, onExpand, record }"
      >
        <button
          v-if="expandable"
          type="button"
          :aria-label="expanded ? '收起' : '展开'"
          style="
            padding: 0 8px;
            color: #1677ff;
            cursor: pointer;
            background: transparent;
            border: 0;
          "
          @click="onExpand(record)"
        >
          <MinusOutlined v-if="expanded" />
          <PlusOutlined v-else />
        </button>
      </template>
    </ProTable>
  </Space>
</template>
