/**
 * 窗口缓冲语义：按「条数 ±1」而非固定像素缓冲，
 * 且默认不再对可见切片施加 2000 硬上限。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let useCal: any
let getTableSliceEndIndex: any

const settle = async (times = 3) => {
  for (let i = 0; i < times; i++) {
    await vue.nextTick()
    flushFrames(2)
  }
  await vue.nextTick()
}

function withSetup<T>(composable: () => T): { result: T; unmount: () => void } {
  let result!: T
  const root = document.createElement('div')
  const app = vue.createApp(
    vue.defineComponent({
      setup() {
        result = composable()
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

const props = (extra: Record<string, any> = {}) =>
  ({ prefixCls: 'pro-table', size: undefined, rowHeight: undefined, ...extra }) as any

const makeFlat = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    rowKey: i + 1,
    record: { id: i + 1 },
    indent: 0,
    rowIndex: i,
    pos: `0-${i}`,
    level: 0,
    flattenIndex: i,
  }))

before(async () => {
  vue = await import('vue')
  useCal = (await import('../src/hooks/useCal')).default
  getTableSliceEndIndex = (await import('../src/utils/virtual')).getTableSliceEndIndex
})

describe('虚拟窗口缓冲与上限', () => {
  it('默认不截断可见切片（取消 2000 行硬上限）', () => {
    assert.equal(getTableSliceEndIndex({ virtual: true }, 0, 5000), 5001)
    // 显式传入 virtualMaxCount 时仍然生效
    assert.equal(getTableSliceEndIndex({ virtual: true, virtualMaxCount: 10 }, 5, 5000), 15)
  })

  it('行窗口按「±1 行」缓冲，而非 50px 像素缓冲', async () => {
    const flatten = vue.shallowRef(makeFlat(1000))
    const scrollHeight = vue.ref(200) // 4 行视口
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const h = withSetup(() =>
      useCal(props({ rowHeight: 50 }), flatten, scrollHeight, scrollTop, virtual, keyEntities),
    )
    await settle()

    // 行高 50px，scrollTop=0，视口 200px：
    // startIndex 应为 0（首行前多 1 行但不越界），endIndex 覆盖视口末尾 +1 行
    assert.equal(h.result.startIndex.value, 0)
    assert.ok(
      h.result.endIndex.value >= 4 && h.result.endIndex.value <= 6,
      `endIndex 应覆盖 4 行视口并约多渲染 1 行，实际 ${h.result.endIndex.value}`,
    )

    // 滚到 10000（第 200 行顶部）：startIndex 应约为 firstVisible - 1 = 199，
    // 而不是 50px 像素缓冲下的结果
    scrollTop.value = 10_000
    await settle()
    assert.equal(
      h.result.startIndex.value,
      199,
      `startIndex 应为首行索引 200 前 1 行（199），实际 ${h.result.startIndex.value}`,
    )
    h.unmount()
  })

  it('滚动到底部时窗口覆盖最后一行，不产生底部留白', async () => {
    const flatten = vue.shallowRef(makeFlat(1000))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const h = withSetup(() =>
      useCal(props({ rowHeight: 50 }), flatten, scrollHeight, scrollTop, virtual, keyEntities),
    )
    await settle()
    // 总高 50000，视口 200
    scrollTop.value = 49_800
    await settle()
    assert.equal(h.result.endIndex.value, 999, '底部应渲染到最后一行')
    assert.ok(
      h.result.startIndex.value <= 996 && h.result.startIndex.value >= 994,
      `底部 startIndex 应保证视口被填满，实际 ${h.result.startIndex.value}`,
    )
    h.unmount()
  })
})
