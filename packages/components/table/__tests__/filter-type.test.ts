import assert from 'node:assert/strict'
import test from 'node:test'

import { computed, shallowRef, nextTick } from 'vue'
import type { DefaultRecordType, FinallyColumnType } from '../src/components/interface'
import useFilter, { generateFilterInfo } from '../src/hooks/useFilter'

test('text filter works with string value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      filter: { fieldType: 'text' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: ['Ali'] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.name, 'Alice')
})

test('digit filter works with numeric value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      filter: { fieldType: 'digit' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, age: 18 },
    { key: 2, age: 20 },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: [18] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.age, 18)
})

test('digitRange filter works with array value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      filter: { fieldType: 'digitRange' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, age: 18 },
    { key: 2, age: 20 },
    { key: 3, age: 25 },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: [[18, 20]] })
  await nextTick()

  assert.equal(filterData.value.length, 2)
})

test('date filter works with string value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'date',
      dataIndex: 'date',
      filter: { fieldType: 'date' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, date: '2024-01-01' },
    { key: 2, date: '2024-01-02' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: ['2024-01-01'] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.date, '2024-01-01')
})

test('dateRange filter works with array value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'date',
      dataIndex: 'date',
      filter: { fieldType: 'dateRange' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, date: '2024-01-01' },
    { key: 2, date: '2024-01-05' },
    { key: 3, date: '2024-01-10' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({
    column: allColumns.value[0]!,
    key: 'date',
    filteredKeys: [['2024-01-01', '2024-01-05']],
  })
  await nextTick()

  assert.equal(filterData.value.length, 2)
})

test('timeRange filter works with array value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'time',
      dataIndex: 'time',
      filter: { fieldType: 'timeRange' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, time: '09:00:00' },
    { key: 2, time: '12:00:00' },
    { key: 3, time: '18:00:00' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({
    column: allColumns.value[0]!,
    key: 'time',
    filteredKeys: [['09:00:00', '12:00:00']],
  })
  await nextTick()

  assert.equal(filterData.value.length, 2)
})

test('select filter works with valueEnum', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      columnIndex: 0,
      showTitle: true,
      filter: {
        fieldType: 'select',
        valueEnum: {
          0: { text: '禁用' },
          1: { text: '启用' },
        },
      },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: [1] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.status, 1)
})

test('default filter type is text when not specified', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      filter: {},
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: ['Ali'] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.name, 'Alice')
})

test('select filter with multiple values matches any selected value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      columnIndex: 0,
      showTitle: true,
      filter: {
        fieldType: 'select',
        valueEnum: {
          0: { text: '禁用' },
          1: { text: '启用' },
        },
      },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
    { key: 3, status: 1 },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: [[0, 1]] })
  await nextTick()

  assert.equal(filterData.value.length, 3)
})

test('custom onFilter in filter config works', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      filter: {
        fieldType: 'text',
        onFilter: (value: any, record: any) => record.name.startsWith(value),
      },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: ['Ali'] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.name, 'Alice')
})

test('cascader filter matches array paths value', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'cascader',
      dataIndex: 'cascader',
      filter: { fieldType: 'cascader' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, cascader: ['zhejiang', 'hangzhou'] },
    { key: 2, cascader: ['jiangsu', 'nanjing'] },
    { key: 3, cascader: ['zhejiang', 'ningbo'] },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({
    column: allColumns.value[0]!,
    key: 'cascader',
    filteredKeys: [['zhejiang', 'hangzhou']],
  })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.deepEqual(filterData.value[0]!.cascader, ['zhejiang', 'hangzhou'])
})

test('table-level defaultFilters initializes filter state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      filter: { fieldType: 'text' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
  ])

  const { filterData } = useFilter(
    { defaultFilters: { name: ['Ali'] }, testId: 'defaultFilters' } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.name, 'Alice')
})

test('table-level controlled filters overrides column filter state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'select' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
  ])

  const { filterData } = useFilter(
    { filters: { status: [1] } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.status, 1)
})

test('legacy filters + onFilter matches string keys against original values', async () => {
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

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: ['1'] })
  await nextTick()

  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1, 3],
  )
})

test('resetting filteredKeys restores all data', async () => {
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
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: ['1'] })
  await nextTick()
  assert.equal(filterData.value.length, 1)

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: [] })
  await nextTick()
  assert.equal(filterData.value.length, 2)

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: undefined })
  await nextTick()
  assert.equal(filterData.value.length, 2)
})

test('multiple column filters combine with AND semantics', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      filter: { fieldType: 'text' },
    } as FinallyColumnType,
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'select' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', status: 1 },
    { key: 2, name: 'Bob', status: 1 },
    { key: 3, name: 'Alicia', status: 0 },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: ['ali'] })
  await nextTick()
  changeFilter({ column: allColumns.value[1]!, key: 'status', filteredKeys: [1] })
  await nextTick()

  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1],
  )
})

test('generateFilterInfo maps keys back to original filter values', () => {
  const filters = [
    { text: '启用', value: 1 },
    { text: '禁用', value: 0 },
  ]
  const info = generateFilterInfo([
    { column: { filters }, key: 'status', filteredKeys: ['1'] },
    { column: { filters }, key: 'unset', filteredKeys: undefined },
    {
      column: { filterDropdown: () => null },
      key: 'custom',
      filteredKeys: ['raw'],
    },
  ] as any)

  assert.deepEqual(info, {
    status: [1],
    unset: null,
    custom: ['raw'],
  })
})

test('filter.defaultValue initializes filter state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'select', defaultValue: 1 },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
  ])

  const { filterData, filters } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.status, 1)
  assert.deepEqual(filters.value, { status: [1] })
})

test('filter.defaultValue works with range fieldType', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      filter: { fieldType: 'digitRange', defaultValue: [18, 20] },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, age: 18 },
    { key: 2, age: 20 },
    { key: 3, age: 25 },
  ])

  const { filterData, filters } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  assert.equal(filterData.value.length, 2)
  assert.deepEqual(filters.value, { age: [[18, 20]] })
})

test('filter.defaultValue works with multiple select', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'select', defaultValue: [0, 1] },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
    { key: 3, status: 2 },
  ])

  const { filterData, filters } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  assert.equal(filterData.value.length, 2)
  assert.deepEqual(filters.value, { status: [[0, 1]] })
})

test('filter: true filters by valueType-derived select with column valueEnum', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      columnIndex: 0,
      showTitle: true,
      valueType: 'select',
      valueEnum: { active: { text: '启用' }, inactive: { text: '禁用' } },
      filter: true,
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 'active' },
    { key: 2, status: 'inactive' },
    { key: 3, status: 'active' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: ['inactive'] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.status, 'inactive')
})

test('filter: true derives fieldType from valueType (digit equality)', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      columnIndex: 0,
      showTitle: true,
      valueType: 'digit',
      filter: true,
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, age: 25 },
    { key: 2, age: 251 },
    { key: 3, age: 30 },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: [25] })
  await nextTick()

  // 若误用 text 的"字符串包含"规则，251 也会被保留
  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.age, 25)
})

test('filter object without fieldType derives fieldType from valueType', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'age',
      dataIndex: 'age',
      columnIndex: 0,
      showTitle: true,
      valueType: 'digit',
      filter: {},
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, age: 25 },
    { key: 2, age: 251 },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: [25] })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.age, 25)
})
