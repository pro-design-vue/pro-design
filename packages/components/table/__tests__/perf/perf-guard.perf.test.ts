/**
 * 2.0 性能护栏补充：覆盖此前未被基准覆盖的新特性热路径。
 *
 * 1. 树懒加载单次展开（useTreeLazyLoad + writeChildrenByIndexs）
 * 2. requestKey 按源独立序列化（大 params + 小 formSearch 变更）
 * 3. 悬浮滚动条 thumb 几何同步（getThumbGeometry 幂等）
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { installPerfEnv } from './perf-env'
import { bench, assertWithinBudget } from './bench'

installPerfEnv()

function runInSetup<T>(vue: any, fn: () => T): { result: T; unmount: () => void } {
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

describe('2.0 性能护栏', () => {
  it('树懒加载单次展开 50k 根节点写回', async () => {
    const vue = await import('vue')
    const { nextTick, shallowRef, computed } = vue
    const { useTreeLazyLoad } = await import('../../src/hooks/core/useTreeLazyLoad')
    const ROOT_COUNT = 50_000
    const childrenColumnName = computed(() => 'children')
    const rawData = shallowRef<any[]>(
      Array.from({ length: ROOT_COUNT }, (_, i) => ({ id: i, name: `n${i}` })),
    )
    const emitted: any[][] = []
    const { result: lazy, unmount } = runInSetup(vue, () =>
      useTreeLazyLoad({
        props: {
          loadData: async (record: any) => [{ id: `${record.id}-c`, name: 'child' }],
        } as any,
        rawData,
        childrenColumnName,
        getIndexsByKey: (key) => [Number(key)],
        emitDataSourceChange: (data) => emitted.push(data),
      }),
    )

    const samples: number[] = []
    for (let i = 0; i < 3; i += 1) {
      delete rawData.value[7].children
      emitted.length = 0
      const start = performance.now()
      await lazy.loadChildren(rawData.value[7], 7)
      await nextTick()
      samples.push(performance.now() - start)
    }
    const minMs = Math.min(...samples)
    console.log(
      `[tree-lazy] 50k 根节点单次懒加载写回: min ${minMs.toFixed(2)}ms / avg ${(
        samples.reduce((a, b) => a + b, 0) / samples.length
      ).toFixed(2)}ms`,
    )
    assert.equal(rawData.value[7].children.length, 1)
    assert.equal(rawData.value.length, ROOT_COUNT, '写回应保持根数组长度')
    assert.equal(emitted.length, 1, '写回应发出一次 data-source change')
    unmount()
    assert.ok(minMs < 40, `50k 根节点写回最快一轮 ${minMs.toFixed(2)}ms 超出预算 40ms`)
  })

  it('requestKey 仅序列化发生变化的源', async () => {
    const { ref, computed, nextTick } = await import('vue')
    const { createRequestKey, watchRequestKeyChange } = await import('../../src/utils/requestKey')
    const hugeParams = ref<any>({ items: Array.from({ length: 2000 }, (_, i) => ({ i })) })
    const formSearch = ref<any>({ keyword: '' })
    const requestKey = computed(() =>
      createRequestKey(hugeParams.value, {}, formSearch.value, undefined, undefined),
    )
    let calls = 0
    const stop = watchRequestKeyChange(requestKey, () => {
      calls++
    })
    assert.equal(calls, 1)

    let stringifyCalls = 0
    const originalStringify = JSON.stringify
    ;(JSON as any).stringify = (value: any, ...rest: any[]) => {
      stringifyCalls++
      return originalStringify(value, ...rest)
    }
    try {
      formSearch.value = { keyword: 'a' }
      await nextTick()
      assert.equal(calls, 2)
      assert.equal(stringifyCalls, 5, '仅应序列化 5 个请求源各一次，不重复序列化大 params')
    } finally {
      ;(JSON as any).stringify = originalStringify
      stop()
    }
  })

  it('悬浮滚动条 thumb 几何同步幂等', async () => {
    const { getThumbGeometry } = await import('../../src/utils/scrollbarThumb')
    const run = bench('thumb 几何计算 1000 次', () => {
      let result: ReturnType<typeof getThumbGeometry> | undefined
      for (let i = 0; i < 1000; i += 1) {
        result = getThumbGeometry(10_000, 800, i * 8)
      }
      return result
    })
    assert.ok((run.last?.size ?? 0) > 0)
    assertWithinBudget('scrollbar-thumb', run, 20, '1000 次几何计算')
  })
})
