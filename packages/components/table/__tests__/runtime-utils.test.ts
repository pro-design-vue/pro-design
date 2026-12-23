/**
 * 运行时工具深度测试：横向虚拟列裁剪、列排序、二分查找、缓存与引用稳定化、tooltip 延迟。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv } from './perf/perf-env'

installPerfEnv()

let vue: any
let mods: Record<string, any>

before(async () => {
  vue = await import('vue')
  const [
    searchColumns,
    columnSort,
    binSearchStartIndex,
    lru,
    stable,
    flatColumnsHandle,
    useTooltip,
    columnWidth,
  ] = await Promise.all([
    import('../src/utils/searchColumns'),
    import('../src/utils/columnSort'),
    import('../src/utils/binSearchStartIndex'),
    import('../src/utils/lruCache'),
    import('../src/utils/stableComputed'),
    import('../src/utils/flatColumnsHandle'),
    import('../src/hooks/useTooltip'),
    import('../src/utils/columnWidth'),
  ])
  mods = {
    searchColumns: searchColumns.default,
    columnSort: columnSort.columnSort,
    binSearchStartIndex: binSearchStartIndex.default,
    LRUCache: lru.LRUCache,
    stableComputed: stable.stableComputed,
    shallowEqual: stable.shallowEqual,
    flatColumnsHandle: flatColumnsHandle.flatColumnsHandle,
    useTooltip: useTooltip.default,
    clampColumnResizeWidth: columnWidth.clampColumnResizeWidth,
  }
})

describe('横向虚拟列搜索与列排序', () => {
  const cols = [0, 1, 2, 3, 4, 5].map((i) => ({ key: `c${i}`, left: i * 100, width: 100 }))

  it('searchColumns 按 left/right 范围裁剪可见列', () => {
    assert.deepEqual(
      mods.searchColumns(cols, 220, 340).map((c: any) => c.key),
      ['c2', 'c3'],
    )
    assert.deepEqual(
      mods.searchColumns(cols, 0, 100).map((c: any) => c.key),
      ['c0', 'c1'],
    )
    assert.deepEqual(
      mods.searchColumns(cols, 1000, 1200).map((c: any) => c.key),
      ['c5'],
      '越界时保留最后一列作为缓冲',
    )
  })

  it('columnSort 固定列优先，order 覆盖默认 index', () => {
    const list = [
      { key: 'a', index: 0 },
      { key: 'b', index: 1, fixed: 'right' },
      { key: 'c', index: 2, fixed: 'left' },
      { key: 'd', index: 3 },
    ]
    const sorted = list.slice().sort(mods.columnSort({}))
    assert.deepEqual(
      sorted.map((c) => c.key),
      ['c', 'a', 'd', 'b'],
    )

    const ordered = list.slice().sort(mods.columnSort({ d: { order: 0 }, a: { order: 3 } }))
    assert.equal(ordered[0]?.key, 'c')
    assert.ok(ordered.findIndex((c) => c.key === 'd') < ordered.findIndex((c) => c.key === 'a'))
  })

  it('flatColumnsHandle 递归展开多级表头', () => {
    const flat = mods.flatColumnsHandle([
      { key: 'a' },
      { key: 'g', children: [{ key: 'b' }, { key: 'g2', children: [{ key: 'c' }] }] },
    ])
    assert.deepEqual(
      flat.map((c: any) => c.key),
      ['a', 'b', 'c'],
    )
  })
})

describe('二分、缓存与引用稳定化', () => {
  it('binSearchStartIndex 找到首个满足谓词的位置', () => {
    const arr = [0, 10, 20, 30, 40, 50]
    assert.equal(
      mods.binSearchStartIndex(arr, (v: number) => v >= 25),
      3,
    )
    assert.equal(
      mods.binSearchStartIndex(arr, (v: number) => v >= 0),
      0,
    )
    assert.equal(
      mods.binSearchStartIndex(arr, (v: number) => v >= 999),
      5,
    )
    assert.equal(
      mods.binSearchStartIndex([], () => true),
      0,
    )
  })

  it('LRUCache 容量淘汰与最近使用刷新', () => {
    const cache = new mods.LRUCache<string, number>(2)
    cache.set('a', 1)
    cache.set('b', 2)
    assert.equal(cache.get('a'), 1, '访问 a 应刷新其最近使用顺序')
    cache.set('c', 3)
    assert.equal(cache.has('b'), false, '最久未使用的 b 应被淘汰')
    assert.equal(cache.get('a'), 1)
    assert.equal(cache.get('c'), 3)
    cache.clear()
    assert.equal(cache.has('a'), false)
  })

  it('shallowEqual / stableComputed 保持内容相同对象的引用稳定', () => {
    assert.equal(mods.shallowEqual({ a: 1 }, { a: 1 }), true)
    assert.equal(mods.shallowEqual([1, 2], [1, 2]), true)
    assert.equal(mods.shallowEqual([1, 2], [1, 3]), false)
    assert.equal(mods.shallowEqual({ a: 1 }, { a: 1, b: 2 }), false)

    const trigger = vue.ref(0)
    const value = mods.stableComputed(() => {
      trigger.value
      return { a: 1, b: 2 }
    })
    const first = value.value
    trigger.value++
    assert.equal(value.value, first, '第一层内容未变应复用同一引用')
    assert.equal(
      mods.shallowEqual({ a: 1, list: [1, 2] }, { a: 1, list: [1, 2] }),
      false,
      '浅比较不递归比较嵌套数组',
    )
  })
})

describe('列宽裁剪与 Tooltip 延迟', () => {
  it('clampColumnResizeWidth 将列宽约束在 min/max 之间并解析 px 字符串', () => {
    assert.equal(mods.clampColumnResizeWidth(80, 50, 200), 80)
    assert.equal(mods.clampColumnResizeWidth(10, '60px', '300px'), 60)
    assert.equal(mods.clampColumnResizeWidth(500, 50, '200px'), 200)
    assert.equal(mods.clampColumnResizeWidth(10, undefined, undefined), 50)
  })

  it('useTooltip 延迟打开、移出立即关闭', async () => {
    const hoverColumnKey = vue.ref<string | undefined>(undefined)
    let exposed: any
    const root = document.createElement('div')
    const app = vue.createApp(
      vue.defineComponent({
        setup() {
          exposed = mods.useTooltip({ hoverColumnKey })
          return () => null
        },
      }),
    )
    app.mount(root)
    assert.equal(exposed.open.value, false)
    hoverColumnKey.value = 'col1'
    assert.equal(exposed.open.value, false, '尚未达到 300ms 延迟时不应打开')
    await new Promise((r) => setTimeout(r, 340))
    assert.equal(exposed.open.value, true)
    hoverColumnKey.value = undefined
    await vue.nextTick()
    assert.equal(exposed.open.value, false)
    app.unmount()
    root.remove()
  })
})
