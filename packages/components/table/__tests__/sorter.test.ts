import assert from 'node:assert/strict'
import test from 'node:test'

import { shallowRef, nextTick } from 'vue'
import type { FinallyColumnType } from '../src/components/interface'
import useSorter from '../src/hooks/useSorter'

test('defaultSortOrder is applied after columns become available', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([])
  const allData = shallowRef([
    { key: 2, age: 2 },
    { key: 1, age: 1 },
  ])

  const { sorterStates, sortedData } = useSorter({} as any, allData, allColumns, () => {})

  await nextTick()
  allColumns.value = [
    {
      columnKey: 'age',
      dataIndex: 'age',
      sorter: (a: any, b: any) => a.age - b.age,
      defaultSortOrder: 'ascend',
    } as FinallyColumnType,
  ]
  await nextTick()

  assert.equal(sorterStates.value[0]?.sortOrder, 'asc')
  assert.deepEqual(
    sortedData.value.map((item) => item.key),
    [1, 2],
  )
})

test('user interaction prevents defaultSortOrder from being reapplied', async () => {
  const createColumn = () =>
    ({
      columnKey: 'age',
      dataIndex: 'age',
      sorter: true,
      defaultSortOrder: 'asc',
    }) as FinallyColumnType

  const allColumns = shallowRef<FinallyColumnType[]>([createColumn()])
  const allData = shallowRef([
    { key: 2, age: 2 },
    { key: 1, age: 1 },
  ])
  const { sorterStates, changeSorter } = useSorter({} as any, allData, allColumns, () => {})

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
