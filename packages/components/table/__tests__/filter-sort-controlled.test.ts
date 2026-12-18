import assert from 'node:assert/strict'
import test from 'node:test'

import { computed, nextTick, reactive, shallowRef } from 'vue'
import type {
  DefaultRecordType,
  FinallyColumnType,
  TableFilters,
} from '../src/components/interface'
import useFilter, { generateFilterInfo } from '../src/hooks/useFilter'
import useSorter from '../src/hooks/useSorter'

const textColumn = (columnKey: string) =>
  ({ columnKey, dataIndex: columnKey, filter: { fieldType: 'text' } }) as FinallyColumnType

const sortColumn = (columnKey: string, multiple?: number) =>
  ({
    columnKey,
    dataIndex: columnKey,
    sorter: multiple ? { compare: compareValue(columnKey), multiple } : compareValue(columnKey),
  }) as FinallyColumnType

function compareValue(columnKey: string) {
  return (a: any, b: any) =>
    typeof a[columnKey] === 'string'
      ? a[columnKey].localeCompare(b[columnKey])
      : a[columnKey] - b[columnKey]
}

const keysOf = (data: DefaultRecordType[]) => data.map((item) => item.key)

test('controlled filters applies initial value and follows prop updates', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([textColumn('name')])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
    { key: 3, name: 'Alicia' },
  ])
  const props = reactive<{ filters?: TableFilters }>({ filters: { name: 'ali' } })
  const { filterData, filters } = useFilter(props as any, allData, allColumns, () => {})
  await nextTick()

  assert.deepEqual(keysOf(filterData.value), [1, 3])
  assert.deepEqual(filters.value, { name: 'ali' })

  props.filters = { name: 'bob' }
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [2])

  props.filters = { name: null }
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1, 2, 3])
  assert.deepEqual(filters.value, { name: null })
})

test('controlled filters keeps other columns controlled values when one column changes', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([textColumn('name'), textColumn('status')])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', status: 'active' },
    { key: 2, name: 'Bob', status: 'inactive' },
    { key: 3, name: 'Alicia', status: 'active' },
  ])
  const props = reactive<{ filters?: TableFilters }>({ filters: { status: 'active' } })
  const emitted: TableFilters[] = []
  const { changeFilter } = useFilter(props as any, allData, allColumns, (value) => {
    emitted.push(value)
  })
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'ali' })

  // 其余列的受控值必须原样带回，否则 v-model:filters 回写后会清掉它们
  assert.deepEqual(emitted, [{ name: 'ali', status: 'active' }])
})

test('controlled filters merges consecutive same-tick changes into one payload', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([textColumn('name'), textColumn('status')])
  const allData = computed<DefaultRecordType[]>(() => [{ key: 1, name: 'Alice', status: 'active' }])
  const props = reactive<{ filters?: TableFilters }>({ filters: {} })
  const emitted: TableFilters[] = []
  const { changeFilter } = useFilter(props as any, allData, allColumns, (value) => {
    emitted.push(value)
  })
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'ali' })
  changeFilter({ column: allColumns.value[1]!, key: 'status', filteredKeys: 'active' })

  assert.deepEqual(emitted[1], { name: 'ali', status: 'active' })
})

test('controlled filters only applies internal change after prop is updated', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([textColumn('name')])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
  ])
  const props = reactive<{ filters?: TableFilters }>({ filters: {} })
  const emitted: TableFilters[] = []
  const { filterData, changeFilter } = useFilter(props as any, allData, allColumns, (value) => {
    emitted.push(value)
  })
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'ali' })
  await nextTick()
  // 受控：父组件未回写前保持原样
  assert.deepEqual(keysOf(filterData.value), [1, 2])

  props.filters = emitted[0]!
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1])
})

test('controlled filters clears a column with null, empty array or a missing key', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'select', fieldProps: { mode: 'multiple' } },
    } as unknown as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
  ])
  const props = reactive<{ filters?: TableFilters }>({ filters: { status: [1] } })
  const { filterData } = useFilter(props as any, allData, allColumns, () => {})
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1])

  props.filters = { status: [] }
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1, 2])

  props.filters = { status: null }
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1, 2])

  props.filters = {}
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1, 2])
})

test('controlled filters normalizes legacy wrapped values', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    textColumn('name'),
    {
      columnKey: 'age',
      dataIndex: 'age',
      filter: { fieldType: 'digitRange' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', age: 18 },
    { key: 2, name: 'Bob', age: 30 },
  ])
  const props = reactive<{ filters?: TableFilters }>({
    filters: { name: ['Ali'], age: [[10, 20]] },
  })
  const { filterData, filters } = useFilter(props as any, allData, allColumns, () => {})
  await nextTick()

  assert.deepEqual(keysOf(filterData.value), [1])
  assert.deepEqual(filters.value, { name: 'Ali', age: [10, 20] })
})

test('controlled filters keeps key arrays for legacy filters list columns', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      filters: [
        { text: '启用', value: 1 },
        { text: '禁用', value: 0 },
      ],
      onFilter: (value: any, record: any) => record.status === value,
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
    { key: 3, status: 1 },
  ])
  const props = reactive<{ filters?: TableFilters }>({ filters: { status: ['1'] } })
  const { filterData, filters } = useFilter(props as any, allData, allColumns, () => {})
  await nextTick()

  assert.deepEqual(keysOf(filterData.value), [1, 3])
  assert.deepEqual(filters.value, { status: [1] })

  props.filters = { status: [] }
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1, 2, 3])
})

test('controlled filters ignores defaultFilters and filter.defaultValue', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      filter: { fieldType: 'text', defaultValue: 'ali' },
    } as FinallyColumnType,
    textColumn('status'),
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', status: 'active' },
    { key: 2, name: 'Bob', status: 'inactive' },
  ])
  const props = reactive<{ filters?: TableFilters; defaultFilters?: TableFilters }>({
    filters: {},
    defaultFilters: { status: 'active' },
  })
  const { filterData, filters } = useFilter(props as any, allData, allColumns, () => {})
  await nextTick()

  assert.deepEqual(keysOf(filterData.value), [1, 2])
  assert.deepEqual(filters.value, { name: null, status: null })
})

test('switching controlled filters back to uncontrolled keeps the last applied state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([textColumn('name')])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
  ])
  const props = reactive<{ filters?: TableFilters }>({ filters: { name: 'ali' } })
  const { filterData, changeFilter } = useFilter(props as any, allData, allColumns, () => {})
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1])

  props.filters = undefined
  await nextTick()

  assert.deepEqual(keysOf(filterData.value), [1])

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'bob' })
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [2])
})

test('uncontrolled filters keeps other columns when one column changes', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([textColumn('name'), textColumn('status')])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', status: 'active' },
    { key: 2, name: 'Bob', status: 'inactive' },
    { key: 3, name: 'Alicia', status: 'active' },
  ])
  const emitted: TableFilters[] = []
  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, (value) => {
    emitted.push(value)
  })
  await nextTick()

  changeFilter({ column: allColumns.value[1]!, key: 'status', filteredKeys: 'active' })
  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'ali' })
  await nextTick()

  assert.deepEqual(keysOf(filterData.value), [1, 3])
  assert.deepEqual(emitted[1], { name: 'ali', status: 'active' })

  changeFilter({ column: allColumns.value[1]!, key: 'status', filteredKeys: null })
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1, 3])
  assert.deepEqual(emitted[2], { name: 'ali', status: null })
})

test('onFilterChange receives normalized filter states', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([textColumn('name')])
  const allData = computed<DefaultRecordType[]>(() => [{ key: 1, name: 'Alice' }])
  const calls: any[] = []
  const { changeFilter } = useFilter({} as any, allData, allColumns, (...args: any[]) => {
    calls.push(args)
  })
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: ['Ali'] })

  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][0], { name: 'Ali' })
  assert.equal(calls[0][1][0].key, 'name')
  assert.equal(calls[0][1][0].filteredKeys, 'Ali')
})

test('generateFilterInfo reports null for cleared columns', () => {
  const info = generateFilterInfo([
    { column: textColumn('name'), key: 'name', filteredKeys: null },
    { column: textColumn('status'), key: 'status', filteredKeys: undefined },
  ])
  assert.deepEqual(info, { name: null, status: null })
})

test('controlled sortOrder applies initial value and follows prop updates', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age')])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
    { key: 3, age: 2 },
  ])
  const props = reactive<{ sortOrder?: Record<string, any> }>({ sortOrder: { age: 'descend' } })
  const { sortedData } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()

  assert.deepEqual(keysOf(sortedData.value), [1, 3, 2])

  props.sortOrder = { age: 'ascend' }
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [2, 3, 1])

  props.sortOrder = {}
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [1, 2, 3])
})

test('controlled sortOrder accepts asc / desc shorthand', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age')])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
  ])
  const props = reactive<{ sortOrder?: Record<string, any> }>({ sortOrder: { age: 'desc' } })
  const { sortedData, sorterStates } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()

  assert.equal(sorterStates.value[0]?.sortOrder, 'desc')
  assert.deepEqual(keysOf(sortedData.value), [1, 2])
})

test('controlled sortOrder ignores defaultSortOrder and unknown column keys', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age')])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
  ])
  const props = reactive<{
    sortOrder?: Record<string, any>
    defaultSortOrder?: Record<string, any>
  }>({
    sortOrder: { nope: 'ascend' },
    defaultSortOrder: { age: 'descend' },
  })
  const { sortedData } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()

  assert.deepEqual(keysOf(sortedData.value), [1, 2])
})

test('controlled sortOrder only applies header change after prop is updated', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age')])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
  ])
  const props = reactive<{ sortOrder?: Record<string, any> }>({ sortOrder: {} })
  const emitted: Record<string, any>[] = []
  const { sortedData, changeSorter } = useSorter(
    props as any,
    allData,
    allColumns,
    (_s, states) => {
      const order: Record<string, any> = {}
      states.forEach((state) => state.sortOrder && (order[state.key] = state.sortOrder))
      emitted.push(order)
    },
  )
  await nextTick()

  changeSorter({
    column: allColumns.value[0]!,
    key: 'age',
    multiplePriority: false,
    sortOrder: 'asc',
  })
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [1, 2])

  props.sortOrder = { age: 'ascend' }
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [2, 1])
})

test('controlled multi-sort keeps other columns when one column changes', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age', 2), sortColumn('name', 1)])
  const allData = shallowRef([
    { key: 1, age: 2, name: 'b' },
    { key: 2, age: 1, name: 'z' },
    { key: 3, age: 2, name: 'a' },
  ])
  const props = reactive<{ sortOrder?: Record<string, any> }>({ sortOrder: { age: 'ascend' } })
  const calls: any[] = []
  const { changeSorter, sortedData } = useSorter(props as any, allData, allColumns, (...args) => {
    calls.push(args)
  })
  await nextTick()

  changeSorter({ column: allColumns.value[1]!, key: 'name', multiplePriority: 1, sortOrder: 'asc' })
  assert.deepEqual(
    calls[0][1].map((state: any) => [state.key, state.sortOrder]),
    [
      ['age', 'asc'],
      ['name', 'asc'],
    ],
  )

  props.sortOrder = { age: 'ascend', name: 'ascend' }
  await nextTick()
  assert.deepEqual(keysOf(sortedData.value), [2, 3, 1])
})

test('cancelling controlled multi-sort emits remaining columns', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age', 2), sortColumn('name', 1)])
  const allData = shallowRef([{ key: 1, age: 2, name: 'b' }])
  const props = reactive<{ sortOrder?: Record<string, any> }>({
    sortOrder: { age: 'ascend', name: 'ascend' },
  })
  const calls: any[] = []
  const { sorter, changeSorter } = useSorter(props as any, allData, allColumns, (...args) => {
    calls.push(args)
  })
  await nextTick()
  assert.equal(Array.isArray(sorter.value), true)

  changeSorter({ column: allColumns.value[0]!, key: 'age', multiplePriority: 2, sortOrder: null })
  const remaining = calls[0][0]
  assert.equal(Array.isArray(remaining), false)
  assert.equal((remaining as any).columnKey, 'name')
})

test('sorter info exposes field / columnKey / order and empty state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age')])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
  ])
  const props = reactive<{ sortOrder?: Record<string, any> }>({ sortOrder: {} })
  const { sorter, changeSorter } = useSorter(props as any, allData, allColumns, () => {})
  await nextTick()

  changeSorter({
    column: allColumns.value[0]!,
    key: 'age',
    multiplePriority: false,
    sortOrder: 'desc',
  })
  props.sortOrder = { age: 'descend' }
  await nextTick()
  assert.equal((sorter.value as any).order, 'desc')
  assert.equal((sorter.value as any).field, 'age')
  assert.equal((sorter.value as any).columnKey, 'age')

  changeSorter({
    column: allColumns.value[0]!,
    key: 'age',
    multiplePriority: false,
    sortOrder: null,
  })
  props.sortOrder = {}
  await nextTick()
  assert.equal((sorter.value as any).order, null)
  assert.equal((sorter.value as any).column, undefined)
})

test('filtering runs on sorted data and keeps the sort order', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { ...sortColumn('age'), filter: { fieldType: 'text' } } as FinallyColumnType,
    textColumn('status'),
  ])
  const allData = shallowRef([
    { key: 1, age: 30, status: 'disabled' },
    { key: 2, age: 10, status: 'enabled' },
    { key: 3, age: 20, status: 'enabled' },
  ])
  const { sortedData, changeSorter } = useSorter({} as any, allData, allColumns, () => {})
  const { filterData, changeFilter } = useFilter({} as any, sortedData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[1]!, key: 'status', filteredKeys: 'enabled' })
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [2, 3])

  changeSorter({
    column: allColumns.value[0]!,
    key: 'age',
    multiplePriority: false,
    sortOrder: 'desc',
  })
  await nextTick()
  // 排序变化后过滤结果仍按最新排序展示
  assert.deepEqual(keysOf(filterData.value), [3, 2])
})

test('filter-then-sort yields the same result as sort-then-filter', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([sortColumn('age'), textColumn('status')])
  const records = [
    { key: 1, age: 30, status: 'enabled' },
    { key: 2, age: 10, status: 'disabled' },
    { key: 3, age: 10, status: 'enabled' },
    { key: 4, age: 20, status: 'enabled' },
    { key: 5, age: 30, status: 'disabled' },
  ]
  // 先排序后过滤
  const sortFirst = useSorter({} as any, shallowRef(records), allColumns, () => {})
  const filterAfterSort = useFilter({} as any, sortFirst.sortedData, allColumns, () => {})
  // 先过滤后排序（InteralTable 的接线方式）
  const filterFirst = useFilter({} as any, shallowRef(records), allColumns, () => {})
  const sortAfterFilter = useSorter({} as any, filterFirst.filterData, allColumns, () => {})
  await nextTick()

  for (const order of ['asc', 'desc'] as const) {
    sortFirst.changeSorter({
      column: allColumns.value[0]!,
      key: 'age',
      multiplePriority: false,
      sortOrder: order,
    })
    sortAfterFilter.changeSorter({
      column: allColumns.value[0]!,
      key: 'age',
      multiplePriority: false,
      sortOrder: order,
    })
    filterAfterSort.changeFilter({
      column: allColumns.value[1]!,
      key: 'status',
      filteredKeys: 'enabled',
    })
    filterFirst.changeFilter({
      column: allColumns.value[1]!,
      key: 'status',
      filteredKeys: 'enabled',
    })
    await nextTick()
    assert.deepEqual(
      keysOf(sortAfterFilter.sortedData.value),
      keysOf(filterAfterSort.filterData.value),
      `order: ${order}`,
    )
  }
  // 最后一轮为 age 降序
  assert.deepEqual(keysOf(sortAfterFilter.sortedData.value), [1, 4, 3])
})
