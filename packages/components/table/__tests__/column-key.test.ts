import assert from 'node:assert/strict'
import test from 'node:test'
import { ref } from 'vue'

import { genProColumnToColumn } from '../src/utils/genProColumnToColumn'

const convert = (columns: any[], parents?: any) =>
  genProColumnToColumn(
    {
      columns,
      counter: { columnsMap: ref({}) } as any,
      rowKey: 'id',
      childrenColumnName: 'children',
    },
    parents,
  )

test('duplicate dataIndex without key gets unique column keys', () => {
  const columns = convert([
    { title: 'a', dataIndex: 'id', valueType: 'index', width: 80 },
    { title: 'b', dataIndex: 'id', valueType: 'indexBorder', width: 110 },
  ])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['id-0', 'id-1'],
  )
})

test('single dataIndex without key keeps its original key', () => {
  const columns = convert([{ title: 'a', dataIndex: 'name', width: 100 }])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['name'],
  )
})

test('explicit duplicate keys are left untouched', () => {
  const columns = convert([
    { title: 'a', key: 'x', dataIndex: 'id' },
    { title: 'b', key: 'x', dataIndex: 'id' },
  ])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['x', 'x'],
  )
})

test('columns without dataIndex or key still use positional keys', () => {
  const columns = convert([
    { title: 'a', valueType: 'index' },
    { title: 'b', valueType: 'indexBorder' },
  ])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['0', '1'],
  )
})

test('nested duplicate dataIndex keys include the parent key', () => {
  const columns = convert([
    {
      title: 'group',
      key: 'group',
      children: [
        { title: 'a', dataIndex: 'id' },
        { title: 'b', dataIndex: 'id' },
      ],
    },
  ])
  const children = columns[0]!.children as any[]
  assert.deepEqual(
    children.map((column) => column.key),
    ['group-id-0', 'group-id-1'],
  )
})
