import assert from 'node:assert/strict'
import test from 'node:test'

import dayjs from 'dayjs'
import { computed, nextTick, reactive, shallowRef } from 'vue'
import type { DefaultRecordType, FinallyColumnType } from '../src/components/interface'
import useFilter, { generateFilterInfo } from '../src/hooks/useFilter'

const data = computed<DefaultRecordType[]>(() => [
  { key: 1, name: 'Alice', date: '2024-01-01', range: ['2024-01-01', '2024-01-31'] },
  { key: 2, name: 'Bob', date: '2024-02-01', range: ['2024-02-01', '2024-02-28'] },
])

test('onFiltersChange emits full filters map, filterStates and changed column', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
  ])
  const calls: any[] = []
  const { changeFilter } = useFilter({} as any, data, allColumns, (...args) => calls.push(args))
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'Ali' })
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][0], { name: 'Ali' })
  assert.equal(Array.isArray(calls[0][1]), true)
  assert.deepEqual(calls[0][2], { columnKey: 'name', value: 'Ali' })
})

test('onFiltersChange emits when column config changes effective filters', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
  ])
  const calls: any[] = []
  useFilter({} as any, data, allColumns, (...args) => calls.push(args))
  await nextTick()
  assert.equal(calls.length, 0)

  allColumns.value = [
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'text', defaultValue: 'active' },
    } as FinallyColumnType,
  ]
  await nextTick()

  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][0], { name: null, status: 'active' })
  assert.equal(calls[0][2], undefined)
})

test('column dateFormatter overrides table dateFormatter for filter output', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'date',
      dataIndex: 'date',
      valueType: 'date',
      dateFormatter: 'number',
      filter: { fieldType: 'date' },
    } as FinallyColumnType,
  ])
  const calls: any[] = []
  const { changeFilter } = useFilter(
    { dateFormatter: 'string' } as any,
    data,
    allColumns,
    (...args) => calls.push(args),
  )
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: dayjs('2024-01-15') })
  assert.equal(typeof calls[0]![0].date, 'number')
})

test('dateFormatter function receives column context for filter output', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'date',
      dataIndex: 'date',
      valueType: 'date',
      filter: { fieldType: 'date' },
    } as FinallyColumnType,
  ])
  const formatterCalls: any[] = []
  const formatter = (value: any, valueType: string, record: any, column: any) => {
    formatterCalls.push([value, valueType, record, column])
    return 'formatted'
  }
  const { changeFilter } = useFilter(
    { dateFormatter: formatter } as any,
    data,
    allColumns,
    () => {},
  )
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: dayjs('2024-01-15') })
  assert.equal(formatterCalls.length, 1)
  assert.equal(formatterCalls[0]![1], 'date')
  assert.equal(formatterCalls[0]![2], undefined)
  assert.equal(formatterCalls[0]![3], allColumns.value[0])
})

test('date filter value is exported as string by default', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'date', dataIndex: 'date', filter: { fieldType: 'date' } } as FinallyColumnType,
  ])
  const props = { dateFormatter: undefined }
  const calls: any[] = []
  const { changeFilter } = useFilter(props as any, data, allColumns, (...args) => calls.push(args))
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: dayjs('2024-01-15') })
  assert.deepEqual(calls[0][0], { date: '2024-01-15' })
  assert.deepEqual(calls[0][2], { columnKey: 'date', value: '2024-01-15' })
})

test('date filter value is exported as number when dateFormatter is number', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'date', dataIndex: 'date', filter: { fieldType: 'date' } } as FinallyColumnType,
  ])
  const props = { dateFormatter: 'number' }
  const calls: any[] = []
  const { changeFilter } = useFilter(props as any, data, allColumns, (...args) => calls.push(args))
  await nextTick()

  const value = dayjs('2024-01-15')
  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: value })
  assert.deepEqual(calls[0][0], { date: value.valueOf() })
  assert.equal(typeof calls[0][0].date, 'number')
})

test('date range filter values are exported as string array', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'range',
      dataIndex: 'range',
      filter: { fieldType: 'dateRange' },
    } as FinallyColumnType,
  ])
  const calls: any[] = []
  const { changeFilter } = useFilter({} as any, data, allColumns, (...args) => calls.push(args))
  await nextTick()

  changeFilter({
    column: allColumns.value[0]!,
    key: 'range',
    filteredKeys: [dayjs('2024-01-01'), dayjs('2024-01-31')],
  })
  assert.deepEqual(calls[0][0], { range: ['2024-01-01', '2024-01-31'] })
})

test('generateFilterInfo formats date values for external output', () => {
  const states = [
    {
      column: { columnKey: 'date', dataIndex: 'date', filter: { fieldType: 'date' } },
      key: 'date',
      filteredKeys: dayjs('2024-03-20'),
    },
  ] as any
  assert.deepEqual(generateFilterInfo(states), { date: '2024-03-20' })
  assert.deepEqual(generateFilterInfo(states, 'number'), { date: dayjs('2024-03-20').valueOf() })
})

test('controlled filters with dayjs values are exported as strings and internal filter still works', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'date', dataIndex: 'date', filter: { fieldType: 'date' } } as FinallyColumnType,
  ])
  const props = reactive<{ filters?: Record<string, any> }>({
    filters: { date: dayjs('2024-01-01') },
  })
  const { filters, filterData } = useFilter(props as any, data, allColumns, () => {})
  await nextTick()
  assert.deepEqual(filters.value, { date: '2024-01-01' })
  assert.equal(filterData.value.length, 1)
})

test('legacy filters list values are not converted', () => {
  const states = [
    {
      column: {
        columnKey: 'name',
        dataIndex: 'name',
        filters: [
          { text: 'Alice', value: 'a' },
          { text: 'Bob', value: 'b' },
        ],
      },
      key: 'name',
      filteredKeys: ['a'],
    },
  ] as any
  assert.deepEqual(generateFilterInfo(states), { name: ['a'] })
})

test('onFiltersChange fires on external controlled prop change, not only on user action', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
  ])
  const props = reactive<{ filters?: Record<string, any> }>({ filters: { name: 'Ali' } })
  const calls: any[] = []
  const { filters } = useFilter(props as any, data, allColumns, (...args) => calls.push(args))
  await nextTick()
  assert.equal(calls.length, 0) // 初始值不算变化，不触发

  props.filters = { name: 'Bob' }
  await nextTick()
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][0], { name: 'Bob' })
  assert.deepEqual(filters.value, { name: 'Bob' })
})

test('onFiltersChange changed arg is undefined for external changes', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
  ])
  const props = reactive<{ filters?: Record<string, any> }>({ filters: {} })
  const calls: any[] = []
  useFilter(props as any, data, allColumns, (...args) => calls.push(args))
  await nextTick()
  calls.length = 0

  props.filters = { name: 'Ali' }
  await nextTick()
  assert.equal(calls[0][2], undefined)
})
