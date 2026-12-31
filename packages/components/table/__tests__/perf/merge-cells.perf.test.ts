/**
 * 合并单元格性能基准 / 护栏。
 *
 * 覆盖「虚拟滚动 + 合并单元格」引入的额外开销，验证三项约束：
 * 1. 普通表格（无自定义渲染列）零侵入：mergeSpan 门控关闭，滚动成本与基线一致；
 * 2. 大跨度 rowSpan 合并下的滚动帧成本受控，且探测按行缓存、稳态滚动不重复调用用户回调；
 * 3. 复杂度守卫：合并场景滚动帧成本不随总行数增长（虚拟滚动意义所在）。
 *
 * 全部使用真实 `createTableHarness`（useFlattenRecords → useColumns → useMergeSpan →
 * useCal → useData → useCellProps → BodyRows），仅几何值由参数给定。
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf-env'
import { fmtMs } from './bench'
import { createTableHarness } from './table-harness'

installPerfEnv()

const WINDOW_ROWS = 24
const ROW_HEIGHT = 55

/** 生成带 rowSpan 合并的 customRender：每 GROUP 行首行合并 GROUP 行 */
function makeMergeColumns(colCount: number, group: number, counter?: { calls: number }) {
  return Array.from({ length: colCount }, (_, i) => ({
    title: `列${i}`,
    dataIndex: `field${i}`,
    key: `field${i}`,
    width: 150,
    customRender: ({ index }: any) => {
      if (counter) counter.calls++
      return { props: { rowSpan: index % group === 0 ? group : 0 } }
    },
  }))
}

function makeDataset(rowCount: number, colCount: number) {
  const data = new Array(rowCount)
  for (let i = 0; i < rowCount; i++) {
    const row: any = { id: i }
    for (let c = 0; c < colCount; c++) row[`field${c}`] = `${i}-${c}`
    data[i] = row
  }
  return data
}

async function measureScroll(
  rowCount: number,
  options: { mergeGroup?: number; colCount?: number } = {},
) {
  const { nextTick } = await import('vue')
  const colCount = options.colCount ?? 12
  const columns = options.mergeGroup
    ? makeMergeColumns(colCount, options.mergeGroup)
    : Array.from({ length: colCount }, (_, i) => ({
        title: `列${i}`,
        dataIndex: `field${i}`,
        key: `field${i}`,
        width: 150,
      }))
  const data = makeDataset(rowCount, colCount)

  const harness = await createTableHarness({
    columns,
    data,
    windowRows: WINDOW_ROWS,
    rowHeight: ROW_HEIGHT,
    virtual: true,
    mergeSpan: true,
    render: false,
  })

  const step = ROW_HEIGHT * WINDOW_ROWS
  const warmup = 5
  for (let i = 1; i <= warmup; i++) {
    harness.api.scrollTop.value = step * i
    await nextTick()
    flushFrames(2)
    await nextTick()
  }
  const samples: number[] = []
  for (let i = warmup + 1; i <= warmup + 20; i++) {
    const start = performance.now()
    harness.api.scrollTop.value = step * i
    await nextTick()
    flushFrames(2)
    await nextTick()
    samples.push(performance.now() - start)
  }
  harness.unmount()
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length
  return { avg, min: Math.min(...samples), max: Math.max(...samples) }
}

describe('合并单元格性能基准 / 护栏', () => {
  it('普通表格零侵入：无自定义渲染列时 mergeSpan 门控关闭', async () => {
    const { nextTick } = await import('vue')
    const columns = Array.from({ length: 12 }, (_, i) => ({
      title: `列${i}`,
      dataIndex: `field${i}`,
      key: `field${i}`,
      width: 150,
    }))
    const data = makeDataset(100_000, 12)
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: WINDOW_ROWS,
      rowHeight: ROW_HEIGHT,
      virtual: true,
      mergeSpan: true,
      render: false,
    })
    assert.equal(harness.api.mergeSpan.hasMergeCandidate.value, false)
    // 稳态滚动帧成本
    const samples: number[] = []
    for (let i = 1; i <= 10; i++) {
      const start = performance.now()
      harness.api.scrollTop.value = ROW_HEIGHT * WINDOW_ROWS * i
      await nextTick()
      flushFrames(2)
      await nextTick()
      samples.push(performance.now() - start)
    }
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length
    console.log(`[merge-perf] 普通表格(10w 行, mergeSpan 门控关闭) 滚动帧 avg ${fmtMs(avg)}`)
    assert.ok(avg < 16, `普通表格滚动帧均值 ${fmtMs(avg)} 超出 16ms 预算`)
    harness.unmount()
  })

  it('10w 行 + 大跨度 rowSpan 合并：滚动帧成本受控且锚点回补生效', async () => {
    const { nextTick } = await import('vue')
    const GROUP = 20
    const columns = makeMergeColumns(12, GROUP)
    const data = makeDataset(100_000, 12)
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: WINDOW_ROWS,
      rowHeight: ROW_HEIGHT,
      virtual: true,
      mergeSpan: true,
      render: false,
    })
    assert.equal(harness.api.mergeSpan.hasMergeCandidate.value, true)

    const step = ROW_HEIGHT * WINDOW_ROWS
    for (let i = 1; i <= 5; i++) {
      harness.api.scrollTop.value = step * i
      await nextTick()
      flushFrames(2)
      await nextTick()
    }
    const samples: number[] = []
    let checkedAnchor = false
    for (let i = 6; i <= 25; i++) {
      const start = performance.now()
      harness.api.scrollTop.value = step * i
      await nextTick()
      flushFrames(2)
      await nextTick()
      samples.push(performance.now() - start)
      // 任意时刻 startIndex 都应落在某个合并组的锚点行（GROUP 的整数倍）
      if (!checkedAnchor && harness.api.startIndex.value > 0) {
        assert.equal(
          harness.api.startIndex.value % GROUP,
          0,
          `startIndex=${harness.api.startIndex.value} 应回补到合并锚点`,
        )
        checkedAnchor = true
      }
    }
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length
    console.log(
      `[merge-perf] 10w 行 + rowSpan=${GROUP} 滚动帧 avg ${fmtMs(avg)} / min ${fmtMs(Math.min(...samples))}`,
    )
    assert.ok(checkedAnchor, '应验证到锚点回补')
    assert.ok(avg < 16, `合并表格滚动帧均值 ${fmtMs(avg)} 超出 16ms（掉帧）预算`)
    harness.unmount()
  })

  it('复杂度守卫：合并场景滚动帧成本不随总行数增长', async () => {
    const small = await measureScroll(5_000, { mergeGroup: 20 })
    const large = await measureScroll(200_000, { mergeGroup: 20 })
    console.log(
      `[merge-perf] 滚动帧成本 5k=${fmtMs(small.avg)} vs 20w=${fmtMs(large.avg)} (比值 ${(
        large.avg / Math.max(small.avg, 0.001)
      ).toFixed(2)}x)`,
    )
    assert.ok(
      large.avg < Math.max(small.avg * 6, 5),
      `合并场景滚动帧成本随数据量明显增长：5k=${fmtMs(small.avg)}, 20w=${fmtMs(large.avg)}`,
    )
  })

  it('探测缓存稳态命中：重复探测同一范围不再调用 customRender', async () => {
    const counter = { calls: 0 }
    const columns = makeMergeColumns(4, 20, counter)
    const data = makeDataset(10_000, 4)
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: WINDOW_ROWS,
      rowHeight: ROW_HEIGHT,
      virtual: true,
      mergeSpan: true,
      render: false,
    })
    await harness.settle()
    // 首次探测某范围
    harness.api.mergeSpan.findMergeAnchoredStart(2050, 500, 2051)
    const afterFirst = counter.calls
    // 同一范围重复探测 10 次
    for (let i = 0; i < 10; i++) harness.api.mergeSpan.findMergeAnchoredStart(2050, 500, 2051)
    assert.equal(counter.calls, afterFirst, '缓存命中不应再调用 customRender')
    assert.ok(afterFirst > 0, '首次探测应真实调用 customRender')
    harness.unmount()
  })
})
