import assert from 'node:assert/strict'
import test from 'node:test'

import { shallowRef, nextTick } from 'vue'
import type { FinallyColumnType } from '../src/components/interface'
import useSorter, { nextSortDirection, normalizeSortOrder } from '../src/hooks/useSorter'

test('table-level defaultSortOrder is applied after columns become available', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([])
  const allData = shallowRef([
    { key: 2, age: 2 },
    { key: 1, age: 1 },
  ])

  const { sorterStates, sortedData } = useSorter(
    { defaultSortOrder: { age: 'ascend' } } as any,
    allData,
    allColumns,
    () => {},
  )

  await nextTick()
  allColumns.value = [
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: (a: any, b: any) => a.age - b.age,
    } as FinallyColumnType,
  ]
  await nextTick()

  assert.equal(sorterStates.value[0]?.sortOrder, 'asc')
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [1, 2],
  )
})

test('user interaction prevents table-level defaultSortOrder from being reapplied', async () => {
  const createColumn = () =>
    ({
      columnKey: 'age',
      dataIndex: 'age',
      sorter: true,
    }) as FinallyColumnType

  const allColumns = shallowRef<FinallyColumnType[]>([createColumn()])
  const allData = shallowRef([
    { key: 2, age: 2 },
    { key: 1, age: 1 },
  ])
  const { sorterStates, changeSorter } = useSorter(
    { defaultSortOrder: { age: 'asc' } } as any,
    allData,
    allColumns,
    () => {},
  )

  await nextTick()
  assert.equal(sorterStates.value[0]?.sortOrder, 'asc')

  changeSorter({
    column: allColumns.value[0]!,
    key: 'age',
    multiplePriority: false,
    sortOrder: null,
  })

  allColumns.value = [createColumn()]
  await nextTick()

  assert.equal(sorterStates.value[0]?.sortOrder, null)
})

test('table-level defaultSortOrder initializes sort state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: (a: any, b: any) => a.age - b.age,
    } as FinallyColumnType,
  ])
  const allData = shallowRef([
    { key: 2, age: 2 },
    { key: 1, age: 1 },
  ])

  const { sorterStates, sortedData } = useSorter(
    { defaultSortOrder: { age: 'ascend' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.equal(sorterStates.value[0]?.sortOrder, 'asc')
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [1, 2],
  )
})

test('table-level controlled sortOrder overrides default sort state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: (a: any, b: any) => a.age - b.age,
    } as FinallyColumnType,
  ])
  const allData = shallowRef([
    { key: 2, age: 2 },
    { key: 1, age: 1 },
  ])

  const { sorterStates, sortedData } = useSorter(
    { sortOrder: { age: 'descend' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.equal(sorterStates.value[0]?.sortOrder, 'desc')
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [2, 1],
  )
})

test('multiple sort applies columns by multiple priority', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: { compare: (a: any, b: any) => a.age - b.age, multiple: 2 },
    } as FinallyColumnType,
    {
      columnKey: 'name',
      dataIndex: 'name',
      sorter: { compare: (a: any, b: any) => a.name.localeCompare(b.name), multiple: 1 },
    } as FinallyColumnType,
  ])
  const allData = shallowRef([
    { key: 1, age: 2, name: 'b' },
    { key: 2, age: 1, name: 'z' },
    { key: 3, age: 2, name: 'a' },
  ])

  const { sortedData } = useSorter(
    { defaultSortOrder: { age: 'ascend', name: 'ascend' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [2, 3, 1],
  )
})

test('single-column sort replaces previous sort state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: (a: any, b: any) => a.age - b.age,
    } as FinallyColumnType,
    {
      columnKey: 'name',
      dataIndex: 'name',
      sorter: (a: any, b: any) => a.name.localeCompare(b.name),
    } as FinallyColumnType,
  ])
  const allData = shallowRef([
    { key: 1, age: 2, name: 'b' },
    { key: 2, age: 1, name: 'a' },
  ])

  const { sorterStates, sortedData, changeSorter } = useSorter(
    {} as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  changeSorter({
    column: allColumns.value[0]!,
    key: 'age',
    multiplePriority: false,
    sortOrder: 'desc',
  })
  changeSorter({
    column: allColumns.value[1]!,
    key: 'name',
    multiplePriority: false,
    sortOrder: 'desc',
  })
  await nextTick()

  assert.equal(sorterStates.value.length, 1)
  assert.equal(sorterStates.value[0]?.key, 'name')
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [1, 2],
  )
})

test('tree children are sorted recursively', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: (a: any, b: any) => a.age - b.age,
    } as FinallyColumnType,
  ])
  const allData = shallowRef([
    {
      key: 1,
      age: 2,
      children: [
        { key: 11, age: 9 },
        { key: 12, age: 3 },
      ],
    },
    { key: 2, age: 1 },
  ])

  const { sortedData } = useSorter(
    { defaultSortOrder: { age: 'ascend' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [2, 1],
  )
  assert.deepEqual(
    sortedData.value[1]!.children.map((item: any) => item.key),
    [12, 11],
  )
})

test('sorter=true keeps local data order for remote backend sorting', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: true,
    } as FinallyColumnType,
  ])
  const allData = shallowRef([
    { key: 2, age: 2 },
    { key: 1, age: 1 },
  ])

  const { sorterStates, sortedData, sorter } = useSorter(
    { defaultSortOrder: { age: 'ascend' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.equal(sorterStates.value[0]?.sortOrder, 'asc')
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [2, 1],
  )
  assert.equal((sorter.value as any).order, 'asc')
  assert.equal((sorter.value as any).field, 'age')
})

test('user sort click updates state after table-level defaultSortOrder was applied', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: (a: any, b: any) => a.age - b.age,
    } as FinallyColumnType,
    {
      columnKey: 'name',
      dataIndex: 'name',
      sorter: (a: any, b: any) => a.name.localeCompare(b.name),
    } as FinallyColumnType,
  ])
  const allData = shallowRef([
    { key: 2, age: 2, name: 'b' },
    { key: 1, age: 1, name: 'a' },
  ])

  const { sorterStates, sortedData, changeSorter } = useSorter(
    { defaultSortOrder: { age: 'ascend' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [1, 2],
  )

  changeSorter({
    column: allColumns.value[1]!,
    key: 'name',
    multiplePriority: false,
    sortOrder: 'desc',
  })
  await nextTick()

  assert.equal(sorterStates.value[0]?.key, 'name')
  assert.equal(sorterStates.value[0]?.sortOrder, 'desc')
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [2, 1],
  )
})

test('nextSortDirection cycles through sortDirections', () => {
  const directions = ['ascend', 'descend'] as any[]
  assert.equal(nextSortDirection(directions, null), 'ascend')
  assert.equal(nextSortDirection(directions, 'ascend'), 'descend')
  assert.equal(nextSortDirection(directions, 'descend'), undefined)
})

test('sortOrder accepts ascend / descend aliases and normalizes to asc / desc', () => {
  // 输入兼容 antd 写法，内部状态、sorter.order 与 update:sortOrder 统一输出 asc / desc
  assert.equal(normalizeSortOrder('ascend'), 'asc')
  assert.equal(normalizeSortOrder('descend'), 'desc')
  assert.equal(normalizeSortOrder('asc'), 'asc')
  assert.equal(normalizeSortOrder('desc'), 'desc')
  assert.equal(normalizeSortOrder(null), null)
  assert.equal(normalizeSortOrder(undefined), null)
})
