import assert from 'node:assert/strict'
import test from 'node:test'

import dayjs from 'dayjs'
import { computed, reactive, shallowRef, nextTick } from 'vue'
import type { DefaultRecordType, FinallyColumnType } from '../src/components/interface'
import useFilter, { generateFilterInfo } from '../src/hooks/useFilter'

const column = (def: Record<string, any>) => def as FinallyColumnType

// 单值别名：text
test('单值 filter.field 输出别名字段，原 key 保留', () => {
  const col = column({
    columnKey: 'name',
    dataIndex: 'name',
    filter: { fieldType: 'text', field: 'userName' },
  })
  const result = generateFilterInfo([{ key: 'name', filteredKeys: 'Alice', column: col }])
  assert.deepEqual(result, { name: 'Alice', userName: 'Alice' })
})

// 单值别名：清除时 null
test('单值 filter.field 在清除时输出 null 别名', () => {
  const col = column({
    columnKey: 'name',
    filter: { fieldType: 'text', field: 'userName' },
  })
  const result = generateFilterInfo([{ key: 'name', filteredKeys: null, column: col }])
  assert.deepEqual(result, { name: null, userName: null })
})

// 区间拆分：digitRange
test('区间 filter.field 用 | 拆成 start/end 两个字段', () => {
  const col = column({
    columnKey: 'score',
    filter: { fieldType: 'digitRange', field: 'minScore|maxScore' },
  })
  const result = generateFilterInfo([{ key: 'score', filteredKeys: [60, 90], column: col }])
  assert.deepEqual(result, { score: [60, 90], minScore: 60, maxScore: 90 })
})

// 区间拆分：dateRange（已格式化值不二次格式化）
test('区间别名复用已格式化的日期字符串', () => {
  const col = column({
    columnKey: 'createdAt',
    filter: { fieldType: 'dateRange', field: 'startTime|endTime' },
  })
  const states = [
    {
      key: 'createdAt',
      filteredKeys: [dayjs('2024-01-01'), dayjs('2024-01-31')],
      column: col,
    },
  ]
  const result = generateFilterInfo(states as any, 'string')
  assert.deepEqual(result, {
    createdAt: ['2024-01-01', '2024-01-31'],
    startTime: '2024-01-01',
    endTime: '2024-01-31',
  })
})

// dateFormatter=number 时别名为时间戳
test('区间别名与 dateFormatter=number 组合输出时间戳', () => {
  const col = column({
    columnKey: 'createdAt',
    filter: { fieldType: 'dateRange', field: 'startTime|endTime' },
  })
  const start = dayjs('2024-01-01')
  const end = dayjs('2024-01-31')
  const result = generateFilterInfo(
    [{ key: 'createdAt', filteredKeys: [start, end], column: col }] as any,
    'number',
  )
  assert.deepEqual(result, {
    createdAt: [start.valueOf(), end.valueOf()],
    startTime: start.valueOf(),
    endTime: end.valueOf(),
  })
})

// 含 | 但非数组：跳过别名
test('field 含 | 但过滤值非二元数组时不产出别名', () => {
  const col = column({
    columnKey: 'name',
    filter: { fieldType: 'text', field: 'a|b' },
  })
  const result = generateFilterInfo([{ key: 'name', filteredKeys: 'Alice', column: col }])
  assert.deepEqual(result, { name: 'Alice' })
})

// 含 | 且数组长度 > 2：只取前两项
test('field 含 | 且数组超过两项时只取前两项', () => {
  const col = column({
    columnKey: 'score',
    filter: { fieldType: 'digitRange', field: 'min|max' },
  })
  const result = generateFilterInfo([{ key: 'score', filteredKeys: [1, 2, 3], column: col }])
  assert.deepEqual(result, { score: [1, 2, 3], min: 1, max: 2 })
})

// 多个 | ：按第一个拆分
test('field 含多个 | 时按第一个拆分，第二段保留剩余内容', () => {
  const col = column({
    columnKey: 'score',
    filter: { fieldType: 'digitRange', field: 'a|b|c' },
  })
  const result = generateFilterInfo([{ key: 'score', filteredKeys: [1, 2], column: col }])
  assert.deepEqual(result, { score: [1, 2], a: 1, 'b|c': 2 })
})

// 冲突：先写入者为准
test('别名与已有列 key 冲突时不覆盖', () => {
  const colA = column({
    columnKey: 'name',
    filter: { fieldType: 'text', field: 'shared' },
  })
  const colB = column({
    columnKey: 'shared',
    filter: { fieldType: 'text', field: 'other' },
  })
  const result = generateFilterInfo([
    { key: 'shared', filteredKeys: 'B', column: colB },
    { key: 'name', filteredKeys: 'A', column: colA },
  ])
  assert.equal(result.shared, 'B', '已存在的 shared 不被 name 列的别名覆盖')
  assert.equal(result.other, 'B')
  assert.equal(result.name, 'A')
})

// 多选数组整体别名
test('不含 | 的 field 以数组整体作为别名值', () => {
  const col = column({
    columnKey: 'status',
    filter: { fieldType: 'select', field: 'statuses' },
  })
  const result = generateFilterInfo([
    { key: 'status', filteredKeys: ['ON', 'OFF'], column: col },
  ])
  assert.deepEqual(result, { status: ['ON', 'OFF'], statuses: ['ON', 'OFF'] })
})

// 旧版 filters 列表列
test('旧版 filters 列配置 field 时以 key 数组作为别名', () => {
  const col = column({
    columnKey: 'status',
    filters: [
      { text: 'ON', value: 'ON' },
      { text: 'OFF', value: 'OFF' },
    ],
    filter: { field: 'statusKeys' },
  })
  const result = generateFilterInfo([
    { key: 'status', filteredKeys: ['ON'], column: col },
  ])
  assert.deepEqual(result.status, ['ON'])
  assert.deepEqual(result.statusKeys, ['ON'])
})

// 经 useFilter 的对外出口（filters computed / onFiltersChange）
test('useFilter 的 filters 与 onFiltersChange 均含别名', async () => {
  const cols = shallowRef<FinallyColumnType[]>([
    column({ columnKey: 'createdAt', filter: { fieldType: 'dateRange', field: 'startTime|endTime' } }),
  ])
  const data = computed<DefaultRecordType[]>(() => [
    { key: 1, createdAt: dayjs('2024-01-01') },
    { key: 2, createdAt: dayjs('2024-02-01') },
  ])
  const emissions: any[] = []
  const { filters, changeFilter } = useFilter({} as any, data, cols, (f) => emissions.push(f))
  await nextTick()
  changeFilter({
    column: cols.value[0]!,
    key: 'createdAt',
    filteredKeys: [dayjs('2024-01-15'), dayjs('2024-01-31')],
  })
  await nextTick()
  for (const out of [filters.value, emissions[emissions.length - 1]]) {
    assert.deepEqual(out.createdAt, ['2024-01-15', '2024-01-31'])
    assert.equal(out.startTime, '2024-01-15')
    assert.equal(out.endTime, '2024-01-31')
  }
})

// 受控 filters 出口
test('受控 filters 中别名同样生效', async () => {
  const cols = shallowRef<FinallyColumnType[]>([
    column({ columnKey: 'name', filter: { fieldType: 'text', field: 'userName' } }),
  ])
  const data = computed<DefaultRecordType[]>(() => [{ key: 1, name: 'Alice' }])
  const props = reactive<any>({ filters: { name: 'Alice' } })
  const { filters } = useFilter(props, data, cols, () => {})
  await nextTick()
  assert.equal(filters.value.userName, 'Alice')
})
