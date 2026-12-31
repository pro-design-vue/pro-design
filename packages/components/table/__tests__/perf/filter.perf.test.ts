import assert from 'node:assert/strict'
import test from 'node:test'

import type { FinallyColumnType } from '../../src/components/interface'
import { getFilterData } from '../../src/hooks/useFilter'

const ROWS = 100_000

/** 预算按本地实测的数倍放宽，只用于拦截数量级退化，不作为精确基准 */
function assertWithinBudget<T>(
  label: string,
  budgetMs: number,
  fn: () => T,
  afterWarmUp?: () => void,
): T {
  fn()
  afterWarmUp?.()
  const start = performance.now()
  const result = fn()
  const cost = performance.now() - start
  console.log(`[filter-perf] ${label}: ${cost.toFixed(1)}ms / ${ROWS} rows`)
  assert.ok(cost < budgetMs, `${label} 耗时 ${cost.toFixed(1)}ms 超出预算 ${budgetMs}ms`)
  return result
}

test('filter.onFilter is called exactly once per record', () => {
  let calls = 0
  const column = {
    columnKey: 'status',
    dataIndex: 'status',
    filter: {
      onFilter: (value: any, record: any) => {
        calls += 1
        return record.status >= value.min
      },
    },
  } as unknown as FinallyColumnType
  const data = Array.from({ length: ROWS }, (_, i) => ({ key: i, status: i % 50 }))

  const result = assertWithinBudget(
    'filter.onFilter',
    100,
    () => getFilterData(data, [{ column, key: 'status', filteredKeys: { min: 45 } }] as any),
    () => {
      calls = 0
    },
  )

  assert.equal(calls, ROWS)
  assert.equal(result.length, ROWS / 10)
})

test('default text filter stays fast on large data', () => {
  const column = {
    columnKey: 'name',
    dataIndex: 'name',
    filter: { fieldType: 'text' },
  } as FinallyColumnType
  const data = Array.from({ length: ROWS }, (_, i) => ({ key: i, name: `name-${i}` }))

  const result = assertWithinBudget('text filter', 200, () =>
    getFilterData(data, [{ column, key: 'name', filteredKeys: '123' }] as any),
  )

  assert.ok(result.length > 0)
  assert.ok(result.every((item: any) => item.name.includes('123')))
})

test('default date filters do not re-parse the filter value for every record', () => {
  const dateColumn = {
    columnKey: 'date',
    dataIndex: 'date',
    filter: { fieldType: 'date' },
  } as FinallyColumnType
  const rangeColumn = {
    columnKey: 'date',
    dataIndex: 'date',
    filter: { fieldType: 'dateRange' },
  } as FinallyColumnType
  // 10 万行、日期值大量重复是业务数据的常见形态
  const data = Array.from({ length: ROWS }, (_, i) => ({
    key: i,
    date: `2024-01-${String((i % 28) + 1).padStart(2, '0')}`,
  }))

  const matched = assertWithinBudget('date filter', 200, () =>
    getFilterData(data, [{ column: dateColumn, key: 'date', filteredKeys: '2024-01-05' }] as any),
  )
  assert.equal(matched.length, data.filter((item) => item.date === '2024-01-05').length)
  assert.ok(matched.every((item: any) => item.date === '2024-01-05'))

  const ranged = assertWithinBudget('dateRange filter', 200, () =>
    getFilterData(data, [
      { column: rangeColumn, key: 'date', filteredKeys: ['2024-01-05', '2024-01-10'] },
    ] as any),
  )
  assert.equal(
    ranged.length,
    data.filter((item) => item.date >= '2024-01-05' && item.date <= '2024-01-10').length,
  )
})
