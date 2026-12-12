<script setup lang="ts">
import { ref } from 'vue'
import { Space, Checkbox, TypographyParagraph } from 'ant-design-vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const columnResizable = ref(true)
const wrapText = ref(false)
const log = ref('拖动表头右侧的分隔线试试')

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 120, minWidth: 80, maxWidth: 240 },
  { title: '邮箱', dataIndex: 'email', width: 200, minWidth: 120 },
  { title: '简介', dataIndex: 'intro', width: 260, minWidth: 120, ellipsis: true },
  { title: '毕业日期', dataIndex: 'graduateDate', width: 140 },
]

const dataSource = ref<ProTableProps['dataSource']>(
  Array.from({ length: 5 }, (_, i) => ({
    id: i + 1,
    name: ['王五', '张三', '李四'][i % 3],
    email: ['wangwu@example.com', 'zhangsan@example.com', 'lisi@example.com'][i % 3],
    intro:
      '这是一段比较长的简介文本，用于演示列宽拖拽与文本换行效果，超出宽度时可以选择省略或换行。',
    graduateDate: ['2024-01-01', '2012-02-01', '2025-03-01'][i % 3],
  })),
)

const onResizeColumn: ProTableProps['onResizeColumn'] = (width, column, action) => {
  if (action === 'end') log.value = `列「${column.title}」宽度调整为 ${width}px`
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space>
      <Checkbox v-model:checked="columnResizable">允许拖拽列宽</Checkbox>
      <Checkbox v-model:checked="wrapText">文本换行</Checkbox>
    </Space>
    <ProTable
      :tool-bar="false"
      :search="false"
      :pagination="false"
      :column-resizable="columnResizable"
      :wrap-text="wrapText"
      :data-source="dataSource"
      :columns="columns"
      @resize-column="onResizeColumn"
    />
    <TypographyParagraph type="secondary">{{ log }}</TypographyParagraph>
  </Space>
</template>
