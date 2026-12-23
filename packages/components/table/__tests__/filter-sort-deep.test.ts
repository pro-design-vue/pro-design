import assert from 'node:assert/strict'
import test from 'node:test'

import dayjs from 'dayjs'
import { computed, reactive, shallowRef, nextTick } from 'vue'
import type { DefaultRecordType, FinallyColumnType } from '../src/components/interface'
import useFilter, { generateFilterInfo, getFilterData } from '../src/hooks/useFilter'
import useSorter, { nextSortDirection } from '../src/hooks/useSorter'

const column = (def: Record<string, any>) => def as FinallyColumnType
const keysOf = (data: any[]) => data.map((item) => item.key)

// ---------- 过滤边界 ----------

test('空字符串过滤值被当作未过滤，返回全部数据', () => {
  const data = [
    { key: 1, name: 'Alice' },
    { key: 2, name: 'Bob' },
  ]
  const result = getFilterData(data, [
    { key: 'name', filteredKeys: '', column: column({ columnKey: 'name', filter: true }) },
  ])
  assert.equal(result, data, '空字符串应跳过过滤，直接返回原数组引用')
})

test('cascader 多选路径：value 为路径数组的数组，按末级匹配标量记录值', () => {
  const col = column({
    columnKey: 'region',
    dataIndex: 'region',
    filter: { fieldType: 'cascader' },
  })
  const data = [
    { key: 1, region: 'hangzhou' },
    { key: 2, region: 'nanjing' },
    { key: 3, region: 'beijing' },
  ]
  const result = getFilterData(data, [
    {
      key: 'region',
      filteredKeys: [
        ['zhejiang', 'hangzhou'],
        ['jiangsu', 'nanjing'],
      ],
      column: col,
    },
  ])
  assert.deepEqual(keysOf(result), [1, 2])
})

test('cascader 多选路径：记录值为路径数组时按完整路径匹配', () => {
  const col = column({
    columnKey: 'region',
    dataIndex: 'region',
    filter: { fieldType: 'cascader' },
  })
  const data = [
    { key: 1, region: ['zhejiang', 'hangzhou'] },
    { key: 2, region: ['zhejiang', 'ningbo'] },
    { key: 3, region: ['jiangsu', 'nanjing'] },
  ]
  const result = getFilterData(data, [
    {
      key: 'region',
      filteredKeys: [
        ['zhejiang', 'hangzhou'],
        ['jiangsu', 'nanjing'],
      ],
      column: col,
    },
  ])
  assert.deepEqual(keysOf(result), [1, 3])
})

test('dateFormatter 函数返回值被写入对外过滤值', async () => {
  const col = column({
    columnKey: 'date',
    dataIndex: 'date',
    filter: { fieldType: 'date' },
  })
  const allColumns = shallowRef<FinallyColumnType[]>([col])
  const allData = computed<DefaultRecordType[]>(() => [{ key: 1, date: dayjs('2024-01-15') }])
  const calls: any[][] = []
  const { filters } = useFilter(
    {
      filters: { date: dayjs('2024-01-15') },
      dateFormatter: (value: any, ...rest: any[]) => {
        calls.push([value, ...rest])
        return 'CUSTOM'
      },
    } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()
  assert.equal(filters.value.date, 'CUSTOM', '函数格式化器的返回值应成为对外过滤值')
  assert.equal(calls.length > 0, true, '格式化器应被调用')
})

test('dateFormatter=false 时对外保持 dayjs 原值', async () => {
  const col = column({
    columnKey: 'date',
    dataIndex: 'date',
    filter: { fieldType: 'date' },
  })
  const allColumns = shallowRef<FinallyColumnType[]>([col])
  const input = dayjs('2024-01-15')
  const allData = computed<DefaultRecordType[]>(() => [{ key: 1, date: input }])
  const { filters } = useFilter(
    { filters: { date: input }, dateFormatter: false } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()
  assert.equal(dayjs.isDayjs(filters.value.date), true, 'dateFormatter=false 应保持 dayjs 类型')
  assert.equal((filters.value.date as dayjs.Dayjs).isSame(input), true, 'dayjs 值内容应不变')
})

test('defaultFilters 优先于列级 filter.defaultValue', async () => {
  const col = column({
    columnKey: 'status',
    dataIndex: 'status',
    filter: { fieldType: 'select', defaultValue: 'inactive' },
  })
  const allColumns = shallowRef<FinallyColumnType[]>([col])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, status: 'active' },
    { key: 2, status: 'inactive' },
  ])
  const { filterData, filters } = useFilter(
    { defaultFilters: { status: 'active' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()
  assert.equal(filters.value.status, 'active', '表格级 defaultFilters 应胜过列级 defaultValue')
  assert.deepEqual(keysOf(filterData.value), [1])
})

test('受控 filters 增量更新：未给出的 key 回退为未过滤，不保留上次受控值', async () => {
  const cols = shallowRef<FinallyColumnType[]>([
    column({ columnKey: 'name', dataIndex: 'name', filter: true }),
    column({ columnKey: 'status', dataIndex: 'status', filter: true }),
  ])
  const allData = computed<DefaultRecordType[]>(() => [
    { key: 1, name: 'Alice', status: 'ON' },
    { key: 2, name: 'Alice', status: 'OFF' },
    { key: 3, name: 'Bob', status: 'ON' },
  ])
  const props = reactive<any>({ filters: { name: 'Alice', status: 'ON' } })
  const { filterData, filters } = useFilter(props, allData, cols, () => {})
  await nextTick()
  assert.deepEqual(keysOf(filterData.value), [1])

  // 只给出 name，status 被移除 → status 不再过滤
  props.filters = { name: 'Alice' }
  await nextTick()
  assert.equal(filters.value.status, null, '未给出的 key 应为 null')
  assert.deepEqual(keysOf(filterData.value), [1, 2])
})

// ---------- 排序边界 ----------

test('nextSortDirection 三方向循环（含 null 取消态）', () => {
  const dirs: any[] = ['asc', 'desc', null]
  assert.equal(nextSortDirection(dirs, null), 'asc')
  assert.equal(nextSortDirection(dirs, 'asc'), 'desc')
  assert.equal(nextSortDirection(dirs, 'desc'), null)
  assert.equal(nextSortDirection(dirs, null), 'asc', '末位取消后应回到首位')
})

test('compareFn 第 3 参收到当前排序方向 asc/desc', async () => {
  const seen: any[] = []
  const col = column({
    columnKey: 'age',
    dataIndex: 'age',
    sorter: (a: any, b: any, order: any) => {
      seen.push(order)
      return a.age - b.age
    },
  })
  const allColumns = shallowRef<FinallyColumnType[]>([col])
  const allData = shallowRef([
    { key: 1, age: 3 },
    { key: 2, age: 1 },
    { key: 3, age: 2 },
  ])
  const props = reactive<any>({ sorters: { age: 'asc' } })
  const { sortedData } = useSorter(props, allData, allColumns, () => {})
  await nextTick()
  sortedData.value
  assert.ok(seen.length > 0, 'compareFn 应被调用')
  assert.ok(
    seen.every((v) => v === 'asc' || v === 'desc'),
    '第 3 参应为 asc 或 desc',
  )

  seen.length = 0
  props.sorters = { age: 'desc' }
  await nextTick()
  sortedData.value
  assert.ok(seen.length > 0)
  assert.ok(
    seen.every((v) => v === 'desc'),
    '降序时第 3 参应为 desc',
  )
})

test('sorter.multiple=0 被视为合法的多列优先级（而非未配置）', async () => {
  const mk = (key: string, multiple: number) =>
    column({
      columnKey: key,
      dataIndex: key,
      sorter: { compare: (a: any, b: any) => a[key] - b[key], multiple },
    })
  const allColumns = shallowRef<FinallyColumnType[]>([mk('a', 0), mk('b', 1)])
  const allData = shallowRef([
    { key: 1, a: 1, b: 2 },
    { key: 2, a: 2, b: 1 },
  ])
  const { sorterStates, sorters } = useSorter(
    { sorters: { a: 'asc', b: 'asc' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()
  assert.equal(sorterStates.value.length, 2, 'multiple=0 的列应参与多列排序')
  assert.deepEqual(
    Object.keys(sorters.value),
    ['b', 'a'],
    'sorters map 按 multiple 降序输出：b(1) 在 a(0) 之前',
  )
})

test('树形 children 深层递归排序（超过 2 层）', async () => {
  const col = column({
    columnKey: 'age',
    dataIndex: 'age',
    sorter: (a: any, b: any) => a.age - b.age,
  })
  const allColumns = shallowRef<FinallyColumnType[]>([col])
  const allData = shallowRef([
    {
      key: 1,
      age: 10,
      children: [
        {
          key: 11,
          age: 20,
          children: [
            { key: 111, age: 30 },
            { key: 112, age: 10 },
          ],
        },
      ],
    },
  ])
  const { sortedData } = useSorter(
    { sorters: { age: 'asc' } } as any,
    allData,
    allColumns,
    () => {},
  )
  await nextTick()
  const grandChildren = (sortedData.value[0] as any).children[0].children
  assert.deepEqual(keysOf(grandChildren), [112, 111], '第三层 children 也应递归排序')
})

test('多列相同 multiple 优先级时保持稳定顺序', async () => {
  const mk = (key: string) =>
    column({
      columnKey: key,
      dataIndex: key,
      sorter: { compare: (a: any, b: any) => a[key] - b[key], multiple: 1 },
    })
  const allColumns = shallowRef<FinallyColumnType[]>([mk('a'), mk('b')])
  const allData = shallowRef([{ key: 1, a: 1, b: 1 }])
  const { sorterStates, changeSorter } = useSorter({} as any, allData, allColumns, () => {})
  await nextTick()
  changeSorter({ column: allColumns.value[0]!, key: 'a', sortOrder: 'asc', multiplePriority: 1 })
  await nextTick()
  changeSorter({ column: allColumns.value[1]!, key: 'b', sortOrder: 'asc', multiplePriority: 1 })
  await nextTick()
  assert.deepEqual(
    sorterStates.value.map((s) => s.key),
    ['a', 'b'],
    '相同优先级应保持点击顺序',
  )
})

// ---------- generateFilterInfo 直接断言 ----------

test('generateFilterInfo：旧版 filters key 数组映射回原始值', () => {
  const col = column({
    columnKey: 'status',
    filters: [
      { text: 'Active', value: 'active' },
      { text: 'Inactive', value: 'inactive' },
    ],
  })
  const result = generateFilterInfo([{ key: 'status', filteredKeys: ['active'], column: col }])
  assert.deepEqual(result.status, ['active'])
})
