import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick, shallowRef } from 'vue'

import type { FinallyColumnType } from '../../src/components/interface'
import useSorter from '../../src/hooks/useSorter'

const ROWS = 100_000

function sortColumn(columnKey: string, multiple?: number): FinallyColumnType {
  return {
    columnKey,
    dataIndex: columnKey,
    sorter: {
      compare: (a: any, b: any) => a[columnKey] - b[columnKey],
      ...(multiple ? { multiple } : {}),
    },
  } as FinallyColumnType
}

const data = Array.from({ length: ROWS }, (_, i) => ({
  key: i,
  // age 只有 1000 种取值，大量并列，用于覆盖多列比较的回退逻辑
  age: (i * 7919) % 1000,
  score: (i * 104729) % 1000,
}))

/** 通过表头切换排序触发重新计算，只计量读取 sortedData（即排序本身）的耗时 */
async function measureSort(
  label: string,
  budgetMs: number,
  change: () => void,
  sortedData: () => any[],
) {
  for (let i = 0; i < 2; i += 1) {
    change()
    await nextTick()
    const start = performance.now()
    const result = sortedData()
    const cost = performance.now() - start
    if (i === 1) {
      console.log(`[sorter-perf] ${label}: ${cost.toFixed(1)}ms / ${ROWS} rows`)
      assert.ok(cost < budgetMs, `${label} 耗时 ${cost.toFixed(1)}ms 超出预算 ${budgetMs}ms`)
      return result
    }
    assert.equal(result.length, ROWS)
  }
  return []
}

test('single sort on 100k rows stays within budget', async () => {
  const columns = shallowRef([sortColumn('age')])
  const { sortedData, changeSorter } = useSorter({} as any, shallowRef(data), columns, () => {})
  // 用对象持有当前方向：TS 5.4 起会按初始值窄化闭包中的 let 变量
  const state = { order: 'desc' as 'asc' | 'desc' }
  const result = await measureSort(
    'single sort',
    300,
    () => {
      state.order = state.order === 'asc' ? 'desc' : 'asc'
      changeSorter({
        column: columns.value[0]!,
        key: 'age',
        multiplePriority: false,
        sortOrder: state.order,
      })
    },
    () => sortedData.value,
  )

  const ages = result.map((item) => item.age)
  assert.deepEqual(ages.slice(0, 3), state.order === 'asc' ? [0, 0, 0] : [999, 999, 999])
  assert.deepEqual(ages.slice(-3), state.order === 'asc' ? [999, 999, 999] : [0, 0, 0])
})

test('multi sort on 100k rows stays within budget and keeps priority', async () => {
  const columns = shallowRef([sortColumn('age', 2), sortColumn('score', 1)])
  const { sortedData, changeSorter } = useSorter({} as any, shallowRef(data), columns, () => {})
  // 次级排序固定为 score 升序，每次只切换高优先级的 age
  changeSorter({ column: columns.value[1]!, key: 'score', multiplePriority: 1, sortOrder: 'asc' })
  await nextTick()
  const state = { order: 'desc' as 'asc' | 'desc' }
  const result = await measureSort(
    'multi sort',
    400,
    () => {
      state.order = state.order === 'asc' ? 'desc' : 'asc'
      changeSorter({
        column: columns.value[0]!,
        key: 'age',
        multiplePriority: 2,
        sortOrder: state.order,
      })
    },
    () => sortedData.value,
  )

  const sign = state.order === 'asc' ? 1 : -1
  for (let i = 1; i < result.length; i += 1) {
    const prev = result[i - 1]!
    const current = result[i]!
    // age 为高优先级，age 相同时按 score 升序
    assert.ok(
      sign * (prev.age - current.age) < 0 ||
        (prev.age === current.age && prev.score <= current.score),
      `第 ${i} 行：${JSON.stringify(prev)} -> ${JSON.stringify(current)}`,
    )
  }
})
