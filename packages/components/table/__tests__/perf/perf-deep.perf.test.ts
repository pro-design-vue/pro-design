/**
 * ProTable 深度性能基准（补充维度）。
 *
 * 与 `cell-render.perf.test.ts` / `virtual-scroll.perf.test.ts` 互补，覆盖：
 * 1. 大规模前端筛选（多条件）
 * 2. 大规模多列排序（useSorter）
 * 3. 汇总聚合（aggregate / collectColumnSummary）
 * 4. valueType 批量格式化
 * 5. 全选联动（conductCheck）
 * 6. 大量列生成（genProColumnToColumn）
 * 7. 横向虚拟（xVirtual）+ 可编辑列场景的滚动帧渲染成本
 *
 * 预算按本地实测值放宽，只用于拦截数量级退化，同时输出实测耗时供对比。
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf-env'
import { bench, assertWithinBudget, fmtMs } from './bench'
import { makeRows, fillFields, makeColumns } from './fixtures'
import { createTableHarness } from './table-harness'

installPerfEnv()

const FILTER_ROWS = 50_000
const SORT_ROWS = 50_000
const AGG_ROWS = 10_000
const FORMAT_CELLS = 10_000

function runInSetup<T>(fn: () => T): { result: T; unmount: () => void } {
  // 延迟到 installPerfEnv 之后动态取 vue
  const vue = (globalThis as any).__perfVue
  let result!: T
  const root = document.createElement('div')
  const app = vue.createApp(
    vue.defineComponent({
      setup() {
        result = fn()
        return () => null
      },
    }),
  )
  app.config.warnHandler = () => {}
  app.mount(root)
  return {
    result,
    unmount() {
      app.unmount()
      root.remove()
    },
  }
}

describe('ProTable 深度性能基准', () => {
  it('50k 行多条件前端筛选', async () => {
    const { getFilterData } = await import('../../src/hooks/useFilter')
    const data = Array.from({ length: FILTER_ROWS }, (_, i) => ({
      id: i,
      status: i % 5,
      score: i % 100,
      name: `Name${i % 1000}`,
    }))
    const states = [
      {
        column: { dataIndex: 'status', filter: { fieldType: 'select' } },
        key: 'status',
        filteredKeys: [1, 2, 3],
      },
      {
        column: { dataIndex: 'score', filter: { fieldType: 'select' } },
        key: 'score',
        filteredKeys: [11, 22, 33],
      },
    ] as any
    const r = bench('50k 行双列筛选', () => getFilterData(data, states))
    assertWithinBudget('deep-perf', r, 100, '预算 100ms')
    assert.ok(r.last.length > 0 && r.last.length < data.length)
  })

  it('50k 行多列排序（useSorter）', async () => {
    const vue = await import('vue')
    ;(globalThis as any).__perfVue = vue
    const { default: useSorter } = await import('../../src/hooks/useSorter')
    const data = Array.from({ length: SORT_ROWS }, (_, i) => ({
      id: i,
      score: (i * 7919) % 100_000,
      name: `Name${(i * 31) % 10_000}`,
    }))
    const columns = [
      {
        key: 'score',
        columnKey: 'score',
        dataIndex: 'score',
        sorter: (a: any, b: any) => a.score - b.score,
      },
      {
        key: 'name',
        columnKey: 'name',
        dataIndex: 'name',
        sorter: (a: any, b: any) => a.name.localeCompare(b.name),
      },
    ] as any
    const allData = vue.shallowRef(data)
    const host = runInSetup(() =>
      useSorter(
        { defaultSorters: { score: 'ascend' } } as any,
        allData,
        vue.shallowRef(columns),
        () => {},
      ),
    )
    await vue.nextTick()
    assert.ok(host.result.sorterStates.value.length > 0, '默认排序应生成 sorterStates')
    const r = bench('50k 行默认排序重算', () => {
      allData.value = data.slice()
      const sorted = host.result.sortedData.value
      return sorted.length
    })
    assertWithinBudget('deep-perf', r, 200, '预算 200ms')
    assert.equal(r.last, SORT_ROWS)
    host.unmount()
  })

  it('10k 行 × 8 列汇总聚合', async () => {
    const { aggregate, collectColumnSummary } = await import('../../src/utils/resolveSummary')
    const rows = makeRows(AGG_ROWS)
    fillFields(rows, 8)
    const columns = makeColumns(8, { width: 120 }).map((c: any, i: number) => ({
      ...c,
      columnIndex: i,
      summary: { method: i % 2 === 0 ? 'sum' : 'avg' },
    }))
    const r = bench('10k 行 × 8 列 sum/avg', () => {
      const { cells } = collectColumnSummary(columns)
      return cells.map((cell) => {
        const values = rows.map((row: any) => row[`field${cell.index}`] ?? 0)
        return aggregate(cell.method ?? 'sum', values)
      })
    })
    assertWithinBudget('deep-perf', r, 100, '预算 100ms')
    assert.equal(r.last.length, 8)
  })

  it('10k 单元格 valueType 格式化', async () => {
    const { formatWithValueType } = await import('../../src/utils/valueType')
    const types = ['text', 'digit', 'money', 'dateTime', 'percent']
    const values = Array.from({ length: FORMAT_CELLS }, (_, i) => ({
      value: i % 2 === 0 ? i : `文本${i}`,
      type: types[i % types.length]!,
    }))
    const r = bench('10k 格多类型格式化', () =>
      values.map(({ value, type }) =>
        formatWithValueType(value, type as any, { dateFormatter: 'string' }),
      ),
    )
    assertWithinBudget('deep-perf', r, 500, '预算 500ms')
    assert.equal(r.last.length, FORMAT_CELLS)
  })

  it('10k key 全选联动（conductCheck）', async () => {
    const { conductCheck } = await import('../../src/utils/conductUtil')
    const keys = Array.from({ length: 10_000 }, (_, i) => i)
    const keyEntities: any = {}
    const levelEntities = new Map([[0, new Set<any>()]])
    for (const key of keys) {
      const entity = { key, pos: `0-${key}`, children: [], parent: null, level: 0 }
      keyEntities[key] = entity
      levelEntities.get(0)!.add(entity)
    }
    const r = bench('10k key 全选联动', () =>
      conductCheck(keys, true, keyEntities, levelEntities, 0),
    )
    assertWithinBudget('deep-perf', r, 30, '预算 30ms')
    assert.equal(r.last.checkedKeys.length, 10_000)
  })

  it('200 列列生成与 key 归一化', async () => {
    const { genProColumnToColumn } = await import('../../src/utils/genProColumnToColumn')
    const { buildDefaultColumnKeyMap } = await import('../../src/utils/buildDefaultColumnKeyMap')
    const columns = makeColumns(200, { width: 120 })
    const counter: any = {
      columnsMap: { value: buildDefaultColumnKeyMap(columns) },
      defaultColumnKeyMap: { value: buildDefaultColumnKeyMap(columns) },
      sortKeyColumns: { value: [] },
      setSortKeyColumns: () => {},
      setColumnsMap: () => {},
    }
    const r = bench('200 列归一化', () => genProColumnToColumn({ columns, counter, rowKey: 'id' }))
    assertWithinBudget('deep-perf', r, 20, '预算 20ms')
    assert.equal(r.last.length, 200)
  })

  it('xVirtual + 可编辑列的滚动帧渲染成本', async () => {
    const { nextTick } = await import('vue')
    const columns = makeColumns(24, { width: 150, valueEnumColumns: 4 }).map((c: any, i: number) =>
      i < 6 ? { ...c, editable: { fieldProps: () => ({}) } } : c,
    )
    const data = makeRows(10_000)
    fillFields(data, columns.length)
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: 20,
      rowHeight: 50,
      xVirtual: true,
      bodyWidth: 1200,
      render: true,
    })
    const step = 50 * 20
    for (let i = 1; i <= 5; i++) {
      harness.api.scrollTop.value = step * i
      await nextTick()
      flushFrames(2)
      await nextTick()
    }
    const samples: number[] = []
    for (let i = 6; i <= 20; i++) {
      const start = performance.now()
      harness.api.scrollTop.value = step * i
      await nextTick()
      flushFrames(2)
      await nextTick()
      samples.push(performance.now() - start)
    }
    const sorted = [...samples].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]!
    const cells =
      harness.api.windowData.value.length * harness.api.visibleCenterColumns.value.length
    console.log(
      `[deep-perf] xVirtual+editable 滚动帧中位数: ${fmtMs(median)}（窗口 ${cells} 格，可视列 ${harness.api.visibleCenterColumns.value.length}/24）`,
    )
    assert.ok(
      harness.api.visibleCenterColumns.value.length < columns.length,
      'xVirtual 应裁剪不可见列',
    )
    assert.ok(median < 100, `滚动帧中位数 ${fmtMs(median)} 超出 100ms 回归护栏`)
    harness.unmount()
  })
})
