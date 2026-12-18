/**
 * 单元格渲染链路的性能基准。
 *
 * 渲染的是**真实组件树**：`BodyRows.vue → BodyRow.vue → BodyTextCell.ts`，
 * 只把 DOM 换成 null-renderer，因此测到的是纯 JS 渲染成本
 * （组件实例创建、setup 内 computed/eagerComputed 求值、函数式单元格求值、props diff）。
 *
 * 这一层才是滚动掉帧的主因：Tier 1（virtual-perf）已经证明
 * 「索引计算 + 窗口切片 + allCellProps 重算」只要 ~0.5ms/帧，
 * 剩下的时间几乎全花在把窗口内 rows × cols 个单元格重新渲染出来。
 *
 * 参考 surely-vue 的单元格优化思路，这里重点量化三件事：
 * 1. 每帧要渲染多少个单元格 / 创建多少个元素节点
 * 2. 每帧调用多少次「本可按列缓存」的用户回调（valueEnum、customCell、customRender、fieldProps）
 * 3. 首屏挂载 vs 滚动更新的成本差
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf-env'
import { fmtMs, createCounter } from './bench'
import { makeRows, fillFields, makeColumns } from './fixtures'
import { createTableHarness } from './table-harness'

installPerfEnv()

const COLS = 12
const WINDOW_ROWS = 24
const ROW_HEIGHT = 55
const ROWS = 20_000

/** 构造一组「可计数」的列：把列级配置写成函数，就能数出每帧被调用几次 */
function makeInstrumentedColumns(counter: ReturnType<typeof createCounter>) {
  const columns = makeColumns(COLS, { width: 150 })
  // field0：valueEnum 用函数形式 → 每次求值都会重建整张字典
  columns[0]!.valueType = 'select'
  columns[0]!.valueEnum = () => {
    counter.hit('valueEnum')
    return [
      { label: '进行中', value: 0 },
      { label: '已完成', value: 1 },
      { label: '已关闭', value: 2 },
      { label: '异常', value: 3 },
    ]
  }
  // field1：customRender → 每格每帧调用
  columns[1]!.customRender = ({ text }: any) => {
    counter.hit('customRender')
    return `#${text}`
  }
  // field2：copy 用函数形式 → resolveColumnCopy 每格每帧调用
  columns[2]!.copy = () => {
    counter.hit('columnCopy')
    return true
  }
  // field3：可编辑列，fieldProps 用函数形式 → 即使不在编辑态也可能被求值
  columns[3]!.editable = {
    fieldProps: () => {
      counter.hit('editableFieldProps')
      return {}
    },
  }
  return columns
}

describe('ProTable 单元格渲染性能', () => {
  it('首屏挂载：真实渲染 rows × cols 个单元格', async () => {
    const counter = createCounter()
    const columns = makeInstrumentedColumns(counter)
    const data = makeRows(ROWS)
    fillFields(data, COLS)

    // 预热：首次 createTableHarness 会即时编译并加载整条组件模块图（数秒），
    // 那是一次性的构建成本，不该算进「首屏挂载」。先建一个丢弃实例把模块图暖起来。
    const warmup = await createTableHarness({
      columns: makeColumns(2, { width: 150 }),
      data: makeRows(8),
      windowRows: 4,
      rowHeight: ROW_HEIGHT,
      render: true,
    })
    warmup.unmount()

    const start = performance.now()
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: WINDOW_ROWS,
      rowHeight: ROW_HEIGHT,
      render: true,
      tableProps: {
        customCell: () => {
          counter.hit('customCell')
          return {}
        },
      },
    })
    const mountMs = performance.now() - start

    const stats = { ...harness.renderer.stats }
    const windowRows = harness.api.windowData.value.length
    const cells = windowRows * harness.api.visibleCenterColumns.value.length

    console.log(
      `[cell-render] 首屏挂载: ${fmtMs(mountMs)}（窗口 ${windowRows} 行 × ${
        harness.api.visibleCenterColumns.value.length
      } 列 = ${cells} 个单元格）`,
    )
    console.log(
      `[cell-render] 挂载节点统计: ${JSON.stringify(stats)} → 平均每格 ${(
        stats.elementsCreated / Math.max(cells, 1)
      ).toFixed(1)} 个元素、${(stats.inserts / Math.max(cells, 1)).toFixed(1)} 次插入`,
    )
    console.log(`[cell-render] 挂载期回调计数: ${JSON.stringify(counter.snapshot())}`)

    assert.ok(windowRows > 0, '窗口应有行')
    assert.ok(stats.elementsCreated >= cells, '元素节点数不应少于单元格数')
    harness.unmount()
  })

  it('滚动一帧：窗口整体替换后的 patch 成本', async () => {
    const counter = createCounter()
    const columns = makeInstrumentedColumns(counter)
    const data = makeRows(ROWS)
    fillFields(data, COLS)
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: WINDOW_ROWS,
      rowHeight: ROW_HEIGHT,
      render: true,
      tableProps: {
        customCell: () => {
          counter.hit('customCell')
          return {}
        },
      },
    })
    const { nextTick } = await import('vue')
    const step = ROW_HEIGHT * WINDOW_ROWS

    // 预热 5 帧
    for (let i = 1; i <= 5; i++) {
      harness.api.scrollTop.value = step * i
      await nextTick()
      flushFrames(2)
      await nextTick()
    }

    const samples: number[] = []
    const statsBefore = { ...harness.renderer.stats }
    counter.reset()
    const frames = 20
    for (let i = 6; i <= 5 + frames; i++) {
      const start = performance.now()
      harness.api.scrollTop.value = step * i
      await nextTick()
      flushFrames(2)
      await nextTick()
      samples.push(performance.now() - start)
    }
    const statsAfter = { ...harness.renderer.stats }
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length
    const cells = harness.api.windowData.value.length * harness.api.visibleCenterColumns.value.length

    const delta = {
      elementsCreated: statsAfter.elementsCreated - statsBefore.elementsCreated,
      inserts: statsAfter.inserts - statsBefore.inserts,
      removes: statsAfter.removes - statsBefore.removes,
      propPatches: statsAfter.propPatches - statsBefore.propPatches,
    }
    const counts = counter.snapshot()

    console.log(
      `[cell-render] 滚动一帧(渲染层): avg ${fmtMs(avg)} / min ${fmtMs(
        Math.min(...samples),
      )} / max ${fmtMs(Math.max(...samples))}，窗口 ${cells} 个单元格`,
    )
    console.log(
      `[cell-render] 每帧节点增量: ${JSON.stringify({
        elements: +(delta.elementsCreated / frames).toFixed(1),
        inserts: +(delta.inserts / frames).toFixed(1),
        removes: +(delta.removes / frames).toFixed(1),
        propPatches: +(delta.propPatches / frames).toFixed(1),
      })}`,
    )
    console.log(
      `[cell-render] 每帧回调调用次数: ${JSON.stringify(
        Object.fromEntries(
          Object.entries(counts).map(([k, v]) => [k, +(v / frames).toFixed(1)]),
        ),
      )}（单元格数 ${cells}）`,
    )

    // 现状（26 行窗口 × 12 列 = 324 格）：中位数 ~60ms/帧，是 16.7ms 帧预算的 3~4 倍，
    // 也就是说真实浏览器里虚拟滚动只能跑到 ~16fps。
    // 这里不做「必须 < 16ms」的硬断言（现状达不到，常红等于没断言），
    // 而是设一条**回归护栏**：优化后应显著低于该值，劣化超过护栏则失败。
    // 用中位数而不是均值：单帧偶发的 GC/调度毛刺不应让基准变红。
    const FRAME_BUDGET_MS = 16.7
    const REGRESSION_GUARD_MS = 150
    const sorted = [...samples].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]!
    console.log(
      `[cell-render] 帧耗时中位数 ${fmtMs(median)}，距 ${FRAME_BUDGET_MS}ms 帧预算 ` +
        `${(median / FRAME_BUDGET_MS).toFixed(1)}x（等效 ${Math.min(
          60,
          Math.round(1000 / median),
        )}fps），回归护栏 ${REGRESSION_GUARD_MS}ms`,
    )
    assert.ok(
      median < REGRESSION_GUARD_MS,
      `滚动一帧渲染中位数 ${fmtMs(median)} 超过回归护栏 ${REGRESSION_GUARD_MS}ms`,
    )
    harness.unmount()
  })

  it('成本拆解：窗口内微调（复用行） vs 整窗替换（重建行）', async () => {
    const { nextTick } = await import('vue')
    const counter = createCounter()
    const columns = makeInstrumentedColumns(counter)
    const data = makeRows(ROWS)
    fillFields(data, COLS)
    const harness = await createTableHarness({
      columns,
      data,
      windowRows: WINDOW_ROWS,
      rowHeight: ROW_HEIGHT,
      render: true,
      tableProps: {
        customCell: () => {
          counter.hit('customCell')
          return {}
        },
      },
    })
    const api = harness.api
    const step = ROW_HEIGHT * WINDOW_ROWS
    const cells = api.windowData.value.length * api.visibleCenterColumns.value.length

    const run = async (label: string, apply: (i: number) => void) => {
      for (let i = 1; i <= 5; i++) {
        apply(i)
        await nextTick()
        flushFrames(2)
        await nextTick()
      }
      const samples: number[] = []
      counter.reset()
      for (let i = 6; i <= 25; i++) {
        const start = performance.now()
        apply(i)
        await nextTick()
        flushFrames(2)
        await nextTick()
        samples.push(performance.now() - start)
      }
      const sorted = [...samples].sort((a, b) => a - b)
      const frames = samples.length
      const perFrame = Object.fromEntries(
        Object.entries(counter.snapshot()).map(([k, v]) => [k, +(v / frames).toFixed(1)]),
      )
      return { label, median: sorted[Math.floor(sorted.length / 2)]!, perFrame }
    }

    // A：每帧只挪 1px（累计 6~25px，远小于一屏 1320px），起止行不变
    //    → 窗口内是同一批记录，Vue 按 key 复用行组件，只走 props patch
    const reuse = await run('微调1px(复用行)', (i) => {
      api.scrollTop.value = step * 6 + i
    })
    // B：每次只挪一行 → 1 行进窗口、1 行出窗口，其余 23 行本应被复用
    const oneRow = await run('滚动1行', (i) => {
      api.scrollTop.value = ROW_HEIGHT * i
    })
    // C：每次跨一整屏 → 窗口行全部换掉 → 行组件整体卸载/重建
    const rebuild = await run('整屏滚动(重建行)', (i) => {
      api.scrollTop.value = step * i
    })

    const rowsInWindow = api.windowData.value.length
    console.log(
      `[cell-render] 复用行: ${fmtMs(reuse.median)} / 滚1行: ${fmtMs(oneRow.median)} / ` +
        `整屏重建: ${fmtMs(rebuild.median)}（${cells} 格）`,
    )
    console.log(
      `[cell-render] 单格成本: 复用 ${((reuse.median * 1000) / cells).toFixed(1)}µs，` +
        `重建 ${((rebuild.median * 1000) / cells).toFixed(1)}µs；` +
        `单行重建 ${(oneRow.median * 1000).toFixed(0)}µs ≈ 整屏的 ` +
        `${((oneRow.median / Math.max(rebuild.median, 0.001)) * rowsInWindow).toFixed(1)}/${rowsInWindow}`,
    )
    // 关键证据：滚 1 行时 customCell 若仍被调用「整窗格数」次，
    // 说明 useCellProps 的 watchEffect 把整个窗口的 cellProps 全量重建，
    // 导致所有单元格 props 身份变化 → 未进/出窗口的行也被强制重渲染。
    console.log(`[cell-render] 每帧回调次数(滚1行): ${JSON.stringify(oneRow.perFrame)}`)
    console.log(`[cell-render] 每帧回调次数(整屏): ${JSON.stringify(rebuild.perFrame)}`)
    // 关键回归护栏：行级缓存生效后，滚 1 行只应重新计算约 1 行（12 列）的 cellProps，
    // 而不是整个窗口的 324 格。若远大于单行单元格数，说明行缓存失效。
    assert.ok(
      oneRow.perFrame.customCell <= 24,
      `滚 1 行时 customCell 调用次数 ${oneRow.perFrame.customCell} 远大于单行单元格数，说明行缓存失效`,
    )
    // 「滚 1 行」理应只重建 1 行；若成本接近 1/N（N=窗口行数），说明行没有被复用，
    // 每行都要走完整的组件卸载+重建 —— 这正是 surely-vue 行回收要解决的问题。
    assert.ok(
      oneRow.median > rebuild.median / (rowsInWindow * 2),
      `滚动 1 行的成本 ${fmtMs(oneRow.median)} 过低，测量可能没有触发窗口变化`,
    )
    // 复用行时不该有整窗重建的开销；若两者接近，说明行/单元格没有被有效复用
    assert.ok(
      reuse.median < rebuild.median,
      `微调滚动(${fmtMs(reuse.median)}) 不应慢于整屏滚动(${fmtMs(rebuild.median)})`,
    )
    harness.unmount()
  })

  it('列宽/列数扩展性：单元格数翻倍时渲染成本应近似线性', async () => {
    const { nextTick } = await import('vue')

    const measure = async (colCount: number) => {
      const columns = makeColumns(colCount, { width: 150 })
      const data = makeRows(ROWS)
      fillFields(data, colCount)
      const harness = await createTableHarness({
        columns,
        data,
        windowRows: WINDOW_ROWS,
        rowHeight: ROW_HEIGHT,
        render: true,
      })
      const step = ROW_HEIGHT * WINDOW_ROWS
      for (let i = 1; i <= 5; i++) {
        harness.api.scrollTop.value = step * i
        await nextTick()
        flushFrames(2)
        await nextTick()
      }
      const samples: number[] = []
      for (let i = 6; i <= 25; i++) {
        const start = performance.now()
        harness.api.scrollTop.value = step * i
        await nextTick()
        flushFrames(2)
        await nextTick()
        samples.push(performance.now() - start)
      }
      const cells =
        harness.api.windowData.value.length * harness.api.visibleCenterColumns.value.length
      harness.unmount()
      return {
        avg: samples.reduce((a, b) => a + b, 0) / samples.length,
        cells,
      }
    }

    const narrow = await measure(6)
    const wide = await measure(24)
    const ratio = wide.avg / Math.max(narrow.avg, 0.001)
    const cellRatio = wide.cells / Math.max(narrow.cells, 1)
    console.log(
      `[cell-render] 6 列: ${fmtMs(narrow.avg)}/${narrow.cells} 格；24 列: ${fmtMs(wide.avg)}/${
        wide.cells
      } 格；耗时比 ${ratio.toFixed(2)}x vs 单元格比 ${cellRatio.toFixed(2)}x`,
    )
    console.log(
      `[cell-render] 单格渲染成本: 6 列=${((narrow.avg * 1000) / narrow.cells).toFixed(
        1,
      )}µs/格，24 列=${((wide.avg * 1000) / wide.cells).toFixed(1)}µs/格`,
    )
    // 超线性增长说明存在与列数无关的全量重算
    assert.ok(
      ratio < cellRatio * 2.5,
      `渲染成本随列数超线性增长：耗时比 ${ratio.toFixed(2)}x，单元格比 ${cellRatio.toFixed(2)}x`,
    )
  })
})
