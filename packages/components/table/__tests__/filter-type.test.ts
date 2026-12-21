import assert from 'node:assert/strict'
import test from 'node:test'

import dayjs from 'dayjs'
import { computed, shallowRef, nextTick } from 'vue'
import type { DefaultRecordType, FinallyColumnType } from '../src/components/interface'
import useFilter, { generateFilterInfo, getFilterData } from '../src/hooks/useFilter'
import { normalizeFilterValue, resolveFilterFieldType } from '../src/utils/util'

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

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'Ali' })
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

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: 18 })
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

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: [18, 20] })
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

  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: '2024-01-01' })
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
    filteredKeys: ['2024-01-01', '2024-01-05'],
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
    filteredKeys: ['09:00:00', '12:00:00'],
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

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: 1 })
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

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'Ali' })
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
        fieldProps: { mode: 'multiple' },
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

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: [0, 1] })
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

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'Ali' })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.name, 'Alice')
})

test('function filter is used as onFilter with default field config', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      valueType: 'text',
      filter: (value: any, record: any) => !record.name.includes(value),
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
    { key: 3, name: 'Vali' },
  ])

  assert.equal(resolveFilterFieldType(allColumns.value[0]!), 'text')

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'Ali' })
  await nextTick()

  assert.equal(filterData.value.length, 2)
  assert.deepEqual(
    filterData.value.map((record) => record.name),
    ['Bob', 'Vali'],
  )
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
    filteredKeys: ['zhejiang', 'hangzhou'],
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
    { defaultFilters: { name: 'Ali' }, testId: 'defaultFilters' } as any,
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

  const { filterData } = useFilter({ filters: { status: 1 } } as any, allData, allColumns, () => {})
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

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'ali' })
  await nextTick()
  changeFilter({ column: allColumns.value[1]!, key: 'status', filteredKeys: 1 })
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
  assert.deepEqual(filters.value, { status: 1 })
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
  assert.deepEqual(filters.value, { age: [18, 20] })
})

test('filter.defaultValue works with multiple select', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: {
        fieldType: 'select',
        fieldProps: { mode: 'multiple' },
        defaultValue: [0, 1],
      },
    } as unknown as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 1 },
    { key: 2, status: 0 },
    { key: 3, status: 2 },
  ])

  const { filterData, filters } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  assert.equal(filterData.value.length, 2)
  assert.deepEqual(filters.value, { status: [0, 1] })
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

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: 'inactive' })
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

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: 25 })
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

  changeFilter({ column: allColumns.value[0]!, key: 'age', filteredKeys: 25 })
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.equal(filterData.value[0]!.age, 25)
})

test('cascader filter treats empty filteredKeys as no filter', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'city',
      dataIndex: 'city',
      filter: { fieldType: 'cascader' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, city: ['gd', 'gz'] },
    { key: 2, city: ['bj', 'dc'] },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'city', filteredKeys: ['gd', 'gz'] })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1],
  )

  // 受控 filters 传入空数组时等同于清除过滤，而不是过滤掉所有数据
  changeFilter({ column: allColumns.value[0]!, key: 'city', filteredKeys: [] })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1, 2],
  )
})

test('select filter treats empty filteredKeys as no filter', async () => {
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

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: 1 })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1],
  )

  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: [] })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1, 2],
  )
})

test('date filter matches records on the same calendar day', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'date',
      dataIndex: 'date',
      filter: { fieldType: 'date' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, date: '2024-01-01 10:00:00' },
    { key: 2, date: '2024-01-01' },
    { key: 3, date: '2024-01-02 00:00:00' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: '2024-01-01' })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1, 2],
  )
})

test('dateRange filter includes records on the boundary days', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'date',
      dataIndex: 'date',
      filter: { fieldType: 'dateRange' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, date: '2023-12-31 23:59:59' },
    { key: 2, date: '2024-01-01 00:00:00' },
    { key: 3, date: '2024-01-02 23:59:59' },
    { key: 4, date: '2024-01-03 00:00:00' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({
    column: allColumns.value[0]!,
    key: 'date',
    filteredKeys: ['2024-01-01', '2024-01-02'],
  })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [2, 3],
  )
})

test('dateMonth filter matches records in the same month', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'date',
      dataIndex: 'date',
      filter: { fieldType: 'dateMonth' },
    } as unknown as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, date: '2024-01-15' },
    { key: 2, date: '2024-02-01' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  changeFilter({ column: allColumns.value[0]!, key: 'date', filteredKeys: '2024-01' })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1],
  )
})

test('filters ignore records with empty values', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'name',
      dataIndex: 'name',
      filter: { fieldType: 'text' },
    } as FinallyColumnType,
    {
      columnKey: 'age',
      dataIndex: 'age',
      filter: { fieldType: 'digit' },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: null, age: null },
    { key: 2, name: 'null', age: 0 },
    { key: 3, name: 'Ann', age: '' },
  ])

  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()

  // `String(null)` 为 'null'，不应命中文本过滤
  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'ul' })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [2],
  )

  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: null })
  changeFilter({ column: allColumns.value[1]!, key: 'age', filteredKeys: 0 })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [2],
  )
})

test('new filter values are raw control values in filters / onFilter', async () => {
  const seen: any[] = []
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
    {
      columnKey: 'age',
      dataIndex: 'age',
      filter: {
        fieldType: 'digitRange',
        onFilter: (value: any, record: any) => {
          seen.push(value)
          const [min, max] = value || []
          return record.age >= min && record.age <= max
        },
      },
    } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', age: 18 },
    { key: 2, name: 'Bob', age: 30 },
  ])

  const { filterData, changeFilter, filters } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()
  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'Ali' })
  changeFilter({ column: allColumns.value[1]!, key: 'age', filteredKeys: [10, 20] })
  await nextTick()

  // 单值为基本类型，区间为 [start, end]，不再包裹一层数组
  assert.deepEqual(filters.value, { name: 'Ali', age: [10, 20] })
  assert.equal(filterData.value.length, 1)
  // onFilter 每条记录收到的是完整的区间值，而不是逐个 key
  assert.ok(seen.length > 0)
  assert.ok(seen.every((value) => Array.isArray(value) && value.length === 2 && value[0] === 10))
})

test('legacy wrapped filter values are unwrapped for new filter columns', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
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

  // 兼容旧的 `[value]` / `[[start, end]]` 写法
  const { filterData, filters } = useFilter(
    { defaultFilters: { name: ['Ali'], age: [[10, 20]] } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  assert.equal(filterData.value.length, 1)
  assert.deepEqual(filters.value, { name: 'Ali', age: [10, 20] })
})

test('falsy filter values are not treated as empty', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'switch' },
    } as FinallyColumnType,
    { columnKey: 'age', dataIndex: 'age', filter: { fieldType: 'digit' } } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: false, age: 0 },
    { key: 2, status: true, age: 1 },
  ])

  const { filterData, filters } = useFilter(
    { filters: { status: false, age: 0 } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()

  // `false` / `0` 是合法的过滤值，不能被当作"未过滤"
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1],
  )
  assert.deepEqual(filters.value, { status: false, age: 0 })
})

test('multiple select keeps array value even with a single item', async () => {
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

  const { filterData, changeFilter, filters } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()
  changeFilter({ column: allColumns.value[0]!, key: 'status', filteredKeys: [0] })
  await nextTick()

  assert.deepEqual(filters.value, { status: [0] })
  assert.equal(filterData.value.length, 1)
})

test('generateFilterInfo keeps raw values and null for cleared columns', () => {
  const info = generateFilterInfo([
    { column: { filter: { fieldType: 'text' } }, key: 'name', filteredKeys: 'Ali' },
    { column: { filter: { fieldType: 'digit' } }, key: 'age', filteredKeys: 0 },
    { column: { filter: { fieldType: 'digitRange' } }, key: 'range', filteredKeys: [1, 2] },
    { column: { filter: { fieldType: 'text' } }, key: 'empty', filteredKeys: '' },
    { column: { filter: { fieldType: 'text' } }, key: 'none', filteredKeys: null },
  ] as any)
  assert.deepEqual(info, { name: 'Ali', age: 0, range: [1, 2], empty: null, none: null })
})

test('normalizeFilterValue unwraps legacy shapes only for single / range controls', () => {
  const column = (filter: any) => ({ filter })
  assert.equal(normalizeFilterValue(column({ fieldType: 'text' }), ['Ali']), 'Ali')
  assert.equal(normalizeFilterValue(column({ fieldType: 'digit' }), [18]), 18)
  assert.equal(normalizeFilterValue(column({ fieldType: 'select' }), [1]), 1)
  assert.deepEqual(normalizeFilterValue(column({ fieldType: 'digitRange' }), [[18, 20]]), [18, 20])
  // 多选 / 级联的值本身是数组，不会被解包
  assert.deepEqual(
    normalizeFilterValue(column({ fieldType: 'select', fieldProps: { mode: 'multiple' } }), [1]),
    [1],
  )
  assert.deepEqual(normalizeFilterValue(column({ fieldType: 'cascader' }), ['zj']), ['zj'])
  // 旧版 filters 列表的 key 数组保持不变
  assert.deepEqual(normalizeFilterValue({ filters: [] } as any, ['1']), ['1'])
  assert.equal(normalizeFilterValue(column({ fieldType: 'text' }), null), null)
})

async function runDefaultFilter(
  fieldType: string,
  value: any,
  records: DefaultRecordType[],
  column: Record<string, any> = {},
) {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'v',
      dataIndex: 'v',
      filter: { fieldType },
      ...column,
    } as unknown as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => records)
  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()
  changeFilter({ column: allColumns.value[0]!, key: 'v', filteredKeys: value })
  await nextTick()
  return filterData.value.map((item) => item.key)
}

test('dateTime filter matches the exact timestamp', async () => {
  const keys = await runDefaultFilter('dateTime', '2024-01-05 10:00:00', [
    { key: 1, v: '2024-01-05 10:00:00' },
    { key: 2, v: '2024-01-05 10:00:01' },
    { key: 3, v: '2024-01-05 09:59:59' },
    { key: 4, v: new Date(2024, 0, 5, 10, 0, 0) },
  ])
  assert.deepEqual(keys, [1, 4])
})

test('dateTimeRange filter includes both boundaries by time point', async () => {
  const keys = await runDefaultFilter(
    'dateTimeRange',
    ['2024-01-05 10:00:00', '2024-01-05 11:00:00'],
    [
      { key: 1, v: '2024-01-05 09:59:59' },
      { key: 2, v: '2024-01-05 10:00:00' },
      { key: 3, v: '2024-01-05 10:30:00' },
      { key: 4, v: '2024-01-05 11:00:00' },
      { key: 5, v: '2024-01-05 11:00:01' },
      { key: 6, v: '2024-01-06 10:30:00' },
    ],
  )
  assert.deepEqual(keys, [2, 3, 4])
})

test('dateWeek filter matches records in the same week regardless of week start', async () => {
  // 2024-01-02（周二）与 2024-01-05（周五）在周日起始与周一起始的locale下都属于同一周
  const keys = await runDefaultFilter('dateWeek', '2024-01-03', [
    { key: 1, v: '2024-01-02' },
    { key: 2, v: '2024-01-05' },
    { key: 3, v: '2024-01-09' },
  ])
  assert.deepEqual(keys, [1, 2])
})

test('dateQuarter and dateYear filters match by quarter and year', async () => {
  assert.deepEqual(
    await runDefaultFilter('dateQuarter', '2024-01', [
      { key: 1, v: '2024-02-01' },
      { key: 2, v: '2024-04-01' },
      { key: 3, v: '2023-01-15' },
    ]),
    [1],
  )
  assert.deepEqual(
    await runDefaultFilter('dateYear', '2024', [
      { key: 1, v: '2024-12-31' },
      { key: 2, v: '2023-01-01' },
    ]),
    [1],
  )
})

test('time and timeRange filters compare by time of day', async () => {
  assert.deepEqual(
    await runDefaultFilter('time', '10:30', [
      { key: 1, v: '2024-01-05 10:30:00' },
      { key: 2, v: '10:30' },
      { key: 3, v: new Date(2024, 0, 5, 10, 30, 0) },
      { key: 4, v: '2024-01-05 10:31:00' },
    ]),
    [1, 2, 3],
  )
  assert.deepEqual(
    await runDefaultFilter(
      'timeRange',
      ['09:00', '17:30'],
      [
        { key: 1, v: '08:59:00' },
        { key: 2, v: '09:00:00' },
        { key: 3, v: '12:00:00' },
        { key: 4, v: '17:30:00' },
        { key: 5, v: '17:31:00' },
      ],
    ),
    [2, 3, 4],
  )
})

test('date filter accepts Date, dayjs and timestamp record values', async () => {
  const keys = await runDefaultFilter('date', '2024-01-05', [
    { key: 1, v: new Date(2024, 0, 5, 23, 59, 59) },
    { key: 2, v: new Date(2024, 0, 5).getTime() },
    { key: 3, v: new Date(2024, 0, 6, 0, 0, 0) },
  ])
  assert.deepEqual(keys, [1, 2])
})

test('radioGroup, switch, checkboxGroup and treeSelect match by option value', async () => {
  assert.deepEqual(
    await runDefaultFilter('radioGroup', 1, [
      { key: 1, v: 1 },
      { key: 2, v: 0 },
    ]),
    [1],
  )
  assert.deepEqual(
    await runDefaultFilter('switch', true, [
      { key: 1, v: true },
      { key: 2, v: false },
      { key: 3, v: 1 },
    ]),
    [1],
  )
  assert.deepEqual(
    await runDefaultFilter(
      'checkboxGroup',
      [1, 3],
      [
        { key: 1, v: 1 },
        { key: 2, v: 2 },
        { key: 3, v: [3, 4] },
      ],
    ),
    [1, 3],
  )
  assert.deepEqual(
    await runDefaultFilter(
      'treeSelect',
      ['a'],
      [
        { key: 1, v: 'a' },
        { key: 2, v: ['a', 'b'] },
        { key: 3, v: 'c' },
      ],
    ),
    [1, 2],
  )
})

test('default filters never match empty record values', async () => {
  const empties = [
    { key: 1, v: null },
    { key: 2, v: undefined },
    { key: 3, v: '' },
  ]
  // Number(null) === 0、String(null) === 'null'，必须先排除空值
  assert.deepEqual(await runDefaultFilter('digit', 0, [...empties, { key: 4, v: 0 }]), [4])
  assert.deepEqual(await runDefaultFilter('text', 'null', [...empties, { key: 4, v: 'null' }]), [4])
  assert.deepEqual(await runDefaultFilter('date', '2024-01-05', empties), [])
})

test('default filters read nested record values through array dataIndex', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'city',
      dataIndex: ['address', 'city'],
      filter: { fieldType: 'text' },
    } as unknown as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, address: { city: 'Shanghai' } },
    { key: 2, address: { city: 'Beijing' } },
    { key: 3, address: null },
  ])
  const { filterData, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()
  changeFilter({ column: allColumns.value[0]!, key: 'city', filteredKeys: 'shang' })
  await nextTick()

  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1],
  )
})

test('filter states are collected from nested column groups', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    {
      columnKey: 'group',
      children: [
        { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } },
        { columnKey: 'age', dataIndex: 'age', filter: { fieldType: 'digit' } },
      ],
    } as unknown as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', age: 18 },
    { key: 2, name: 'Bob', age: 20 },
  ])
  const { filterData, filters, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()
  assert.deepEqual(filters.value, { name: null, age: null })

  const ageColumn = (allColumns.value[0]!.children as FinallyColumnType[]).find(
    (col) => col.columnKey === 'age',
  )!
  changeFilter({ column: ageColumn, key: 'age', filteredKeys: 18 })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [1],
  )
})

test('adding a filterable column later registers its filter state', async () => {
  const allColumns = shallowRef<FinallyColumnType[]>([
    { columnKey: 'name', dataIndex: 'name', filter: { fieldType: 'text' } } as FinallyColumnType,
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', status: 1 },
    { key: 2, name: 'Bob', status: 0 },
  ])
  const { filterData, filters, changeFilter } = useFilter({} as any, allData, allColumns, () => {})
  await nextTick()
  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: 'a' })

  allColumns.value = [
    ...allColumns.value,
    {
      columnKey: 'status',
      dataIndex: 'status',
      filter: { fieldType: 'digit' },
    } as FinallyColumnType,
  ]
  await nextTick()
  assert.deepEqual(filters.value, { name: 'a', status: null })
  changeFilter({ column: allColumns.value[1]!, key: 'status', filteredKeys: 0 })
  await nextTick()
  // 与已有的 name 过滤按 AND 组合
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [],
  )
  changeFilter({ column: allColumns.value[0]!, key: 'name', filteredKeys: null })
  await nextTick()
  assert.deepEqual(
    filterData.value.map((item) => item.key),
    [2],
  )
})

test('date fast path matches dayjs parsing for plain and non-plain formats', () => {
  const samples = [
    '2024-01-05',
    '2024-1-5',
    '2024-02-29',
    '2024-12-31 23:59:59',
    '2024-01-05T08:07:06.123',
    '2024-01-05 00:00:00.5',
    '2024/01/05',
    '2024-01-05T00:00:00.000Z',
    '20240105',
    'not-a-date',
  ]
  const records = samples.map((value, index) => ({ key: index, v: value }))
  const columnFor = (fieldType: string) =>
    ({ columnKey: 'v', dataIndex: 'v', filter: { fieldType } }) as FinallyColumnType
  const dayStart = (value: string) => dayjs(value).startOf('day').valueOf()
  const timeOf = (value: string) => dayjs(value).valueOf()
  const expectations: Record<string, (record: string, filter: string) => boolean> = {
    date: (record, filter) => dayjs(record).isValid() && dayStart(record) === dayStart(filter),
    dateTime: (record, filter) => dayjs(record).isValid() && timeOf(record) === timeOf(filter),
    dateRange: (record, filter) => {
      const start = dayjs(samples[0]).startOf('day').valueOf()
      const end = dayjs(filter).startOf('day').valueOf()
      return dayjs(record).isValid() && dayStart(record) >= start && dayStart(record) <= end
    },
    dateTimeRange: (record, filter) => {
      const start = timeOf(samples[0]!)
      const end = timeOf(filter)
      return dayjs(record).isValid() && timeOf(record) >= start && timeOf(record) <= end
    },
  }

  Object.entries(expectations).forEach(([fieldType, expected]) => {
    samples.forEach((sample) => {
      const keys = getFilterData(
        records as any[],
        [
          {
            column: columnFor(fieldType),
            key: 'v',
            filteredKeys: fieldType.endsWith('Range') ? [samples[0], sample] : sample,
          },
        ] as any,
      ).map((item) => item.key)
      assert.deepEqual(
        keys,
        records.filter((item) => expected(item.v, sample)).map((item) => item.key),
        `${fieldType} / ${sample}`,
      )
    })
  })
})
