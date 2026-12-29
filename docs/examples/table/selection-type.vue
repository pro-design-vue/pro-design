<script setup lang="ts">
import { computed, ref } from 'vue'
import { Checkbox, RadioButton, RadioGroup, Space, TypographyText } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableKey,
  type ProTableProps,
} from 'pro-design-vue'

const type = ref<'checkbox' | 'radio'>('checkbox')
const allowCancelRadio = ref(false)
const selectRowByClick = ref(true)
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
]

const rowSelection = computed<ProTableProps['rowSelection']>(() => ({
  type: type.value,
  allowCancelRadio: allowCancelRadio.value,
  selectRowByClick: selectRowByClick.value,
  onChange: (keys) => {
    selectedRowKeys.value = keys
    eventLog.value = `onChange：${JSON.stringify(keys)}`
  },
}))
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <RadioGroup v-model:value="type" button-style="solid" size="small">
        <RadioButton value="checkbox">checkbox 多选</RadioButton>
        <RadioButton value="radio">radio 单选</RadioButton>
      </RadioGroup>
      <Checkbox v-if="type === 'radio'" v-model:checked="allowCancelRadio" size="small">
        allowCancelRadio（允许取消单选）
      </Checkbox>
      <Checkbox v-model:checked="selectRowByClick" size="small">
        selectRowByClick（点击整行选中）
      </Checkbox>
    </Space>
    <ProTable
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
