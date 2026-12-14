<script setup lang="ts">
import { ref } from 'vue'
import {
  ProTable,
  ProTableSummaryRow,
  ProTableSummaryCell,
  type ProTableProps,
  type ProTableColumnType,
  type ProTableSummaryConfig,
} from 'pro-design-vue'

// 列级总结（日常首选，仅支持单行）：位置由列自身决定，无需插槽
const summaryColumns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', summary: { text: '合计' } },
  { title: '年龄', dataIndex: 'age', summary: true },
  { title: '分数', dataIndex: 'score', summary: { method: 'avg', precision: 1 } },
]

// 普通列：供表格级 summary prop 与 #summary 插槽演示
const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
  { title: '分数', dataIndex: 'score' },
]

// 表格级总结（多行 / 跨列合并）
const summary: ProTableSummaryConfig[] = [
  {
    cells: [{ dataIndex: 'name', text: '本页合计' }, { dataIndex: 'age' }, { dataIndex: 'score' }],
  },
  {
    cells: [
      { dataIndex: 'name', text: '平均年龄' },
      { dataIndex: 'age', method: 'avg', precision: 1 },
    ],
  },
]

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < 20; i++) {
  data.push({
    id: i + 1,
    name: ['王五', '张三', '李四'][i % 3],
    age: [20, 31, 18, 45][i % 4],
    score: [80, 92, 65, 99][i % 4],
  })
}

const dataSource = ref(data)
</script>

<template>
  <!-- 列级（日常首选）：只写 column.summary，summary-position 固定总结栏位置 -->
  <ProTable
    :search="false"
    :tool-bar="false"
    :scroll="{ y: 240 }"
    :pagination="false"
    :dataSource
    :columns="summaryColumns"
    summary-position="bottom"
  />

  <!-- 表格级（多行 / 跨列合并）：表格级 summary prop -->
  <ProTable
    :search="false"
    :tool-bar="false"
    :scroll="{ y: 240 }"
    :pagination="false"
    :dataSource
    :columns
    summary-position="bottom"
    :summary
  />

  <!-- 插槽（优先级最高，最灵活）：三者同时存在时只生效插槽 -->
  <ProTable
    :search="false"
    :tool-bar="false"
    :scroll="{ y: 240 }"
    :pagination="false"
    :dataSource
    :columns
    summary-position="bottom"
  >
    <template #summary>
      <ProTableSummaryRow>
        <ProTableSummaryCell :index="0"> 合计 </ProTableSummaryCell>
        <ProTableSummaryCell :index="1">
          <template #default="{ total }">
            {{ total }}
          </template>
        </ProTableSummaryCell>
      </ProTableSummaryRow>
      <ProTableSummaryRow>
        <ProTableSummaryCell :index="0"> 平均年龄 </ProTableSummaryCell>
        <ProTableSummaryCell :index="1">
          <template #default="{ total }"> {{ total / 20 }} </template>
        </ProTableSummaryCell>
      </ProTableSummaryRow>
    </template>
  </ProTable>

  <!-- 总结栏吸顶：summary-position='top' + sticky.topSummary -->
  <ProTable
    :search="false"
    :tool-bar="false"
    :dataSource
    :columns
    :pagination="false"
    summary-position="top"
    :summary
    :sticky="{
      offsetTop: 64,
      topSummary: true,
    }"
  />

  <!-- 总结栏吸底：summary-position='bottom' + sticky.bottomSummary（默认开启） -->
  <ProTable
    :search="false"
    :tool-bar="false"
    :dataSource
    :columns
    :pagination="false"
    summary-position="bottom"
    :summary
    :sticky="{
      bottomSummary: true,
    }"
  />
</template>
