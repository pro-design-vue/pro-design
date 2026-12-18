<script setup lang="ts">
import { ref } from 'vue'
import {
  ProTable,
  type ProTableProps,
  type ProTableColumnType,
} from 'pro-design-vue'
import { Modal } from 'ant-design-vue'

const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    width: 200,
    rowDrag: true,
  },
  {
    title: '年龄',
    dataIndex: 'age',
  },
  {
    title: '状态',
    dataIndex: 'status',
  },
]

const data: ProTableProps['dataSource'] = [
  {
    id: 1,
    name: '王五',
    age: 20,
    status: '启用',
    children: [
      { id: '1-1', name: '王五-子1', age: 5, status: '启用' },
      { id: '1-2', name: '王五-子2', age: 6, status: '启用' },
    ],
  },
  {
    id: 2,
    name: '张三',
    age: 31,
    status: '启用',
    children: [
      { id: '2-1', name: '张三-子1', age: 7, status: '启用' },
      { id: '2-2', name: '张三-子2', age: 8, status: '启用' },
    ],
  },
  {
    id: 3,
    name: '李四',
    age: 18,
    status: '禁用',
    children: [
      { id: '3-1', name: '李四-子1', age: 4, status: '禁用' },
    ],
  },
]

const dataSource = ref(data)

const onRowDragEnd = ({ record, preTargetInfo, nextTargetInfo }: any) => {
  return new Promise((resolve, reject) => {
    Modal.confirm({
      title: `Do you Want to drag ${record.name} to ${
        preTargetInfo?.record.name || nextTargetInfo?.record.name
      }?`,
      onOk() {
        resolve(true)
      },
      onCancel() {
        reject()
      },
    })
  })
}
</script>

<template>
  <ProTable
    virtual
    :search="false"
    :tool-bar="false"
    :scroll="{ y: 300 }"
    :pagination="false"
    :dataSource
    :columns
    @row-drag-end="onRowDragEnd"
  >
  </ProTable>
</template>
