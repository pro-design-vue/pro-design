/**
 * 虚拟滚动核心计算的性能基准（10w 行 × 12 列）。
 *
 * 覆盖 `useFlattenRecords → useColumns → useCal → useData → useCellProps` 这条
 * 决定「滚动一帧要算多少东西」的链路，全部使用真实实现（仅几何值由参数给定）。
 *
 * 关注三件事：
 * 1. 首屏装配成本（flatten + 列归一化 + 行位置构建 + 窗口切片 + 单元格 props）
 * 2. 滚动一帧成本（索引计算 + 窗口切片 + allCellProps 重算）
 * 3. 复杂度守卫：滚动帧成本不应随总行数增长（虚拟滚动的意义所在）
 *
 * 注意：`installPerfEnv()` 必须在 import 任何 vue / table 模块之前执行，
 * 因此这里只用静态 import 引入不含 vue 依赖的本地模块。
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf-env'
import { fmtMs } from './bench'
import { makeRows, fillFields, makeColumns } from './fixtures'
import { createTableHarness } from './table-harness'

installPerfEnv()

const ROWS = 100_000
const COLS = 12
/** 与 docs/examples/table/virtual-large.vue 对齐：可视约 20 行、55px 行高 */
const WINDOW_ROWS = 24
const ROW_HEIGHT = 55

function makeDataset(rowCount = ROWS, colCount = COLS) {
  const columns = makeColumns(colCount, { width: 150 })
  const data = makeRows(rowCount)
  fillFields(data, colCount)
  return { columns, data }
}

/** 模拟滚动一步并等待所有异步批次落定，返回耗时 */
async function scrollStep(harness: any, nextTick: () => Promise<void>, top: number) {
  const start = performance.now()
  harness.api.scrollTop.value = top
  await nextTick()
  flushFrames(2)
  await nextTick()
  return performance.now() - start
}

async function measureScrollFrames(rowCount: number, frames = 20, warmup = 5) {
  const { nextTick } = await import('vue')
  const { columns, data } = makeDataset(rowCount)
  const harness = await createTableHarness({
    columns,
    data,
    windowRows: WINDOW_ROWS,
    rowHeight: ROW_HEIGHT,
    render: false,
  })
  const step = ROW_HEIGHT * WINDOW_ROWS
  for (let i = 1; i <= warmup; i++) {
    await scrollStep(harness, nextTick, step * i)
  }
  const samples: number[] = []
  for (let i = warmup + 1; i <= warmup + frames; i++) {
    samples.push(await scrollStep(harness, nextTick, step * i))
  }
  harness.unmount()
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length
  return { avg, min: Math.min(...samples), max: Math.max(...samples), harness }
}

describe('ProTable 虚拟滚动计算性能', () => {
  it('10w 行首屏装配：flatten + 列归一化 + 行位置构建 + 窗口切片', async () => {
    const { columns, data } = makeDataset()

    const samples: number[] = []
    let snapshot: any
    for (let i = 0; i < 3; i++) {
      const start = performance.now()
      const harness = await createTableHarness({
        columns,
        data,
        windowRows: WINDOW_ROWS,
        rowHeight: ROW_HEIGHT,
        render: false,
      })
      samples.push(performance.now() - start)
      snapshot = {
        flattenLength: harness.api.flattenData.value.length,
        rowPositionLength: harness.api.rowPosition.value.length,
        windowLength: harness.api.windowData.value.length,
        viewportHeight: harness.api.viewportHeight.value,
        cellPropsRows: Object.keys(harness.api.allCellProps.value).length,
        centerColumns: harness.api.centerColumns.value.length,
      }
      harness.unmount()
    }
    const min = Math.min(...samples)
    console.log(
      `[virtual-perf] 首屏装配 ${ROWS.toLocaleString()} 行 × ${COLS} 列: min ${fmtMs(
        min,
      )} / avg ${fmtMs(samples.reduce((a, b) => a + b, 0) / samples.length)}`,
    )
    console.log(`[virtual-perf] 装配结果: ${JSON.stringify(snapshot)}`)

    assert.equal(snapshot.flattenLength, ROWS, 'flattenData 应包含全部行')
    assert.equal(snapshot.rowPositionLength, ROWS, 'rowPosition 应包含全部行')
    assert.ok(snapshot.windowLength > 0, '虚拟窗口应非空')
    assert.ok(snapshot.cellPropsRows > 0, '应为窗口内每行生成单元格 props')
    assert.equal(snapshot.centerColumns, COLS, '全部列都应落在 center 区')
    // 预算：本地实测的数倍，只拦截数量级退化
    assert.ok(min < 8000, `首屏装配最快一轮 ${fmtMs(min)} 超出 8000ms 预算`)
  })

  it('滚动一帧：索引计算 + 窗口切片 + allCellProps 重算', async () => {
    const { avg, min, max } = await measureScrollFrames(ROWS)
    console.log(
      `[virtual-perf] 滚动一帧(${ROWS.toLocaleString()} 行): avg ${fmtMs(avg)} / min ${fmtMs(
        min,
      )} / max ${fmtMs(max)}`,
    )
    // 60fps 的帧预算是 16.7ms；这里只算 JS 计算，留出余量
    assert.ok(avg < 16, `滚动一帧均值 ${fmtMs(avg)} 超出 16ms（掉帧）预算`)
  })

  it('复杂度守卫：滚动帧成本不随总行数增长', async () => {
    const small = await measureScrollFrames(5_000)
    const large = await measureScrollFrames(200_000)
    console.log(
      `[virtual-perf] 滚动帧成本 5k 行=${fmtMs(small.avg)} vs 20w 行=${fmtMs(
        large.avg,
      )}（比值 ${(large.avg / Math.max(small.avg, 0.001)).toFixed(2)}x）`,
    )
    // 虚拟滚动下两者应处于同一数量级；放宽到 6x 容忍机器抖动
    assert.ok(
      large.avg < Math.max(small.avg * 6, 5),
      `滚动帧成本随数据量明显增长：5k=${fmtMs(small.avg)}, 20w=${fmtMs(large.avg)}`,
    )
  })

  it('allCellProps 重算规模：只与可视窗口相关，不与总行数相关', async () => {
    const { columns, data } = makeDataset(50_000)
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: WINDOW_ROWS,
      rowHeight: ROW_HEIGHT,
      render: false,
    })
    await harness.settle()

    const cellPropsRows = Object.keys(harness.api.allCellProps.value).length
    const firstRowCells = Object.values(
      Object.values(harness.api.allCellProps.value)[0] as Record<string, any>,
    ).length
    console.log(
      `[virtual-perf] allCellProps: ${cellPropsRows} 行 × ${firstRowCells} 列（窗口 ${
        harness.api.windowData.value.length
      } 行）`,
    )
    assert.ok(cellPropsRows <= WINDOW_ROWS + 8, 'allCellProps 应只覆盖可视窗口行')
    assert.equal(firstRowCells, COLS, '每行应生成全部列的 props')

    harness.unmount()
  })
})
