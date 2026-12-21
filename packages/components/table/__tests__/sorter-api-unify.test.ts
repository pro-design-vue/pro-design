import assert from 'node:assert/strict'
import test from 'node:test'

import { nextTick, reactive, shallowRef } from 'vue'
import type { FinallyColumnType } from '../src/components/interface'
import useSorter from '../src/hooks/useSorter'

const compareValue = (columnKey: string) => (a: any, b: any) =>
  typeof a[columnKey] === 'string'
    ? a[columnKey].localeCompare(b[columnKey])
    : a[columnKey] - b[columnKey]

const col = (columnKey: string, multiple?: number) =>
  ({
    columnKey,
    dataIndex: columnKey,
    sorter: multiple
      ? { compare: compareValue(columnKey), multiple }
      : compareValue(columnKey),
  }) as FinallyColumnType

const keysOf = (data: any[]) => data.map((item) => item.key)

test('sorters prop applies initial value and follows prop updates', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age')])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
  ])
  const props = reactive<{ sorters?: Record<string, any> }>({ sorters: { age: 'asc' } })
  const { sortedData } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [2, 1])

  props.sorters = { age: 'desc' }
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [1, 2])
})

test('onSortersChange emits when column config adds a default-sorted column', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age')])
  const allData = shallowRef([
    { key: 1, age: 3, name: 'b' },
    { key: 2, age: 1, name: 'a' },
  ])
  const calls: any[] = []
  useSorter(
    { defaultSorters: { name: 'asc' } } as any,
    allData,
    allColumns,
    (...args) => calls.push(args),
  )
  await nextTick()
  assert.equal(calls.length, 0)

  allColumns.value = [col('age'), col('name')]
  await nextTick()

  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][0], { name: 'asc' })
  assert.equal(calls[0][2], undefined)
})

test('defaultSorters initializes sort state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age')])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
  ])
  const { sortedData } = useSorter(
    { defaultSorters: { age: 'asc' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [2, 1])
})

test('onSortersChange emits full sorters map, sortStates and changed column', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age'), col('name')])
  const allData = shallowRef([{ key: 1, age: 1, name: 'a' }])
  const calls: any[] = []
  const { changeSorter } = useSorter({} as any, allData, allColumns, (...args) => {
    calls.push(args)
  })
  await nextTick()

  changeSorter({ column: allColumns.value[0]!, key: 'age', multiplePriority: false, sortOrder: 'asc' })
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][0], { age: 'asc' })
  assert.equal(Array.isArray(calls[0][1]), true)
  assert.deepEqual(calls[0][2], { columnKey: 'age', sortOrder: 'asc' })
})

test('scheme 2: controlled sorters with multiple columns but no sorter.multiple only applies first', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age'), col('name')])
  const allData = shallowRef([
    { key: 1, age: 1, name: 'b' },
    { key: 2, age: 1, name: 'a' },
  ])
  const props = reactive<{ sorters?: Record<string, any> }>({
    sorters: { age: 'asc', name: 'asc' },
  })
  const { sortedData, sorterStates } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()
  const active = sorterStates.value.filter((s: any) => s.sortOrder).map((s: any) => s.key)
  assert.deepEqual(active, ['age'])
  assert.deepEqual(keysOf(sortedData.value), [1, 2])
})

test('scheme 2: controlled sorters with sorter.multiple applies all columns', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age', 2), col('name', 1)])
  const allData = shallowRef([
    { key: 1, age: 1, name: 'b' },
    { key: 2, age: 1, name: 'a' },
  ])
  const props = reactive<{ sorters?: Record<string, any> }>({
    sorters: { age: 'asc', name: 'asc' },
  })
  const { sortedData, sorterStates } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()
  const active = sorterStates.value.filter((s: any) => s.sortOrder).map((s: any) => s.key)
  assert.deepEqual(active, ['age', 'name'])
  assert.deepEqual(keysOf(sortedData.value), [2, 1])
})

test('changeSorter keeps other multiple columns when controlled first column is single sorter', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age'), col('score', 2), col('name', 1)])
  const allData = shallowRef([{ key: 1, age: 1, score: 1, name: 'a' }])
  const props = reactive<{ sorters?: Record<string, any> }>({ sorters: { score: 'asc' } })
  const calls: any[] = []
  const { changeSorter } = useSorter(props as any, allData, allColumns, (...args) => {
    calls.push(args)
  })
  await nextTick()

  changeSorter({ column: allColumns.value[2]!, key: 'name', multiplePriority: 1, sortOrder: 'asc' })
  assert.deepEqual(calls[0][0], { score: 'asc', name: 'asc' })
  assert.deepEqual(calls[0][2], { columnKey: 'name', sortOrder: 'asc' })
})

test('sorters map keys follow multiplePriority descending', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('low', 1), col('high', 3), col('mid', 2)])
  const allData = shallowRef([{ key: 1, low: 1, high: 1, mid: 1 }])
  const props = reactive<{ sorters?: Record<string, any> }>({
    sorters: { low: 'asc', high: 'asc', mid: 'asc' },
  })
  const { sorters, sorterStates } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()
  assert.ok(sorterStates.value.length > 0)
  assert.deepEqual(Object.keys(sorters.value), ['high', 'mid', 'low'])
})

test('switching between controlled and uncontrolled keeps a stable sorters map', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age')])
  const allData = shallowRef([{ key: 1, age: 1 }])
  const props = reactive<{ sorters?: Record<string, any> }>({ sorters: { age: 'asc' } })
  const { sorters } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()
  assert.deepEqual(sorters.value, { age: 'asc' })

  delete props.sorters
  await nextTick()
  assert.deepEqual(sorters.value, {})

  props.sorters = { age: 'desc' }
  await nextTick()
  assert.deepEqual(sorters.value, { age: 'desc' })
})

test('sorter.directions controls the next sort order on header clicks', async () => {
  const column = {
    columnKey: 'age',
    dataIndex: 'age',
    sorter: { compare: compareValue('age'), directions: ['desc', 'asc'] },
  } as FinallyColumnType
  const allColumns = shallowRef<FinallyColumnType[]>([column])
  const allData = shallowRef([{ key: 1, age: 1 }])
  const calls: any[] = []
  const { changeSorter } = useSorter({} as any, allData, allColumns, (...args) => calls.push(args))
  await nextTick()

  changeSorter({ column, key: 'age', multiplePriority: false, sortOrder: 'desc' })
  assert.deepEqual(calls[0][0], { age: 'desc' })
  changeSorter({ column, key: 'age', multiplePriority: false, sortOrder: 'asc' })
  assert.deepEqual(calls[1][0], { age: 'asc' })
})

test('onSortersChange fires on external controlled prop change, not only on user click', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age')])
  const allData = shallowRef([{ key: 1, age: 1 }])
  const props = reactive<{ sorters?: Record<string, any> }>({ sorters: { age: 'asc' } })
  const calls: any[] = []
  const { sorters } = useSorter(props as any, allData, allColumns, (...args) => calls.push(args))
  await nextTick()
  assert.equal(calls.length, 0) // 初始值不算变化，不触发

  props.sorters = { age: 'desc' }
  await nextTick()
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][0], { age: 'desc' })
  assert.deepEqual(sorters.value, { age: 'desc' })
})

test('onSortersChange changed arg is undefined for external changes', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([col('age')])
  const allData = shallowRef([{ key: 1, age: 1 }])
  const props = reactive<{ sorters?: Record<string, any> }>({ sorters: {} })
  const calls: any[] = []
  useSorter(props as any, allData, allColumns, (...args) => calls.push(args))
  await nextTick()
  calls.length = 0

  props.sorters = { age: 'asc' }
  await nextTick()
  assert.equal(calls[0][2], undefined)
})
