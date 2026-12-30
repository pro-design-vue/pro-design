/**
 * 表头与表体共用同一横向列窗口：在任意 scrollLeft 下，
 * 两侧可见列集合与覆盖范围一致（不会因独立切片口径而错位）。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv } from './perf/perf-env'

installPerfEnv()

let vue: any
let useColumns: any

const cols = (count: number, width = 100) =>
  Array.from({ length: count }, (_, i) => ({
    key: `c${i}`,
    dataIndex: `c${i}`,
    width,
  }))

before(async () => {
  vue = await import('vue')
  useColumns = (await import('../src/hooks/useColumns')).default
})

describe('表头/表体横向可见窗口一致性', () => {
  it('不同 scrollLeft 下，表头与表体可见列集合与覆盖范围一致', async () => {
    const rawColumns = vue.ref(cols(10))
    const bodyScrollWidth = vue.ref(0)
    const scrollLeft = vue.ref(0)
    const bodyWidth = vue.ref(300)
    const c = useColumns({
      props: {} as any,
      rawColumns,
      bodyScrollWidth,
      baseHeight: vue.ref(30),
      measureWidthRef: vue.ref(true),
      expandType: vue.ref('row'),
      expandable: vue.ref(false),
      scrollLeft,
      bodyWidth,
      xVirtual: vue.ref(true),
      draggingColumnKey: vue.ref(''),
    })

    await vue.nextTick()
    bodyScrollWidth.value = 1000
    await vue.nextTick()
    await vue.nextTick()

    for (const left of [0, 250, 600, 900]) {
      scrollLeft.value = left
      await vue.nextTick()
      await vue.nextTick()
      const bodyKeys = c.visibleCenterColumns.value.map((col: any) => col.columnKey)
      const headerKeys = c.visibleCenterHeaderColumns.value.map((col: any) => col.columnKey)
      assert.ok(bodyKeys.length > 0, `scrollLeft=${left} 时表体可见列应非空`)
      assert.deepEqual(headerKeys, bodyKeys, `scrollLeft=${left} 时表头/表体可见列应同源`)
      const lefts = c.visibleCenterColumns.value.map((col: any) => col.left)
      assert.ok(
        lefts[0]! <= left + 100,
        `scrollLeft=${left} 时首列应覆盖视口左边缘，实际 lefts[0]=${lefts[0]}`,
      )
      assert.ok(
        lefts[lefts.length - 1]! + 100 >= Math.min(left + bodyWidth.value, 1000),
        `scrollLeft=${left} 时末列应覆盖视口右边缘（或表格右边界）`,
      )
    }
  })

  it('列宽变化导致列重建后 left 缓存失效，窗口仍准确', async () => {
    const rawColumns = vue.ref(cols(10, 100))
    const bodyScrollWidth = vue.ref(1000)
    const scrollLeft = vue.ref(0)
    const bodyWidth = vue.ref(300)
    const c = useColumns({
      props: {} as any,
      rawColumns,
      bodyScrollWidth,
      baseHeight: vue.ref(30),
      measureWidthRef: vue.ref(true),
      expandType: vue.ref('row'),
      expandable: vue.ref(false),
      scrollLeft,
      bodyWidth,
      xVirtual: vue.ref(true),
      draggingColumnKey: vue.ref(''),
    })
    await vue.nextTick()
    await vue.nextTick()

    // 列宽 100 -> 200，触发列重建（新的 centerColumns 数组引用）
    rawColumns.value = cols(10, 200)
    bodyScrollWidth.value = 2000
    await vue.nextTick()
    await vue.nextTick()
    await vue.nextTick()

    scrollLeft.value = 400
    await vue.nextTick()
    await vue.nextTick()

    const bodyCols = c.visibleCenterColumns.value
    const headerKeys = c.visibleCenterHeaderColumns.value.map((col: any) => col.columnKey)
    assert.deepEqual(
      bodyCols.map((col: any) => col.columnKey),
      headerKeys,
      '列重建后表头/表体可见列仍同源',
    )
    assert.equal(bodyCols[0]?.left, 200, '列宽变为 200 后应按新 left 坐标切片（而非缓存的旧值）')
    assert.ok(
      bodyCols[bodyCols.length - 1].left + 200 >= scrollLeft.value + bodyWidth.value,
      '末列应覆盖视口右边缘',
    )
  })
})
