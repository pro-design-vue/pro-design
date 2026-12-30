/**
 * 多 DOM 横向同步防回环：某个参与同步的容器因可滚范围较小被钳制后，
 * 它派发的 scroll 事件不应反向把其它已对齐的容器拉回去（慢滚抖动/错位来源）。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let useHScrollSync: any

const settle = async (times = 3) => {
  for (let i = 0; i < times; i++) {
    await vue.nextTick()
    flushFrames(2)
  }
  await vue.nextTick()
}

function withProvideInject<T>(provideFn: () => void, injectFn: () => T) {
  let result!: T
  const root = document.createElement('div')
  const Child = vue.defineComponent({
    setup() {
      result = injectFn()
      return () => null
    },
  })
  const Parent = vue.defineComponent({
    setup() {
      provideFn()
      return () => vue.h(Child)
    },
  })
  const app = vue.createApp(Parent)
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

before(async () => {
  vue = await import('vue')
  useHScrollSync = await import('../src/hooks/useHScrollSync')
})

describe('useHScrollSyncProvide 防回环', () => {
  it('同步写入触发的 scroll 事件不会反向拉扯已对齐的容器', async () => {
    const scrollLeft = vue.ref(0)
    const maxScrollLeft = vue.ref(100)
    const bodyWidth = vue.ref(500)
    const h = withProvideInject(
      () =>
        useHScrollSync.useHScrollSyncProvide({
          scrollLeft,
          maxScrollLeft,
          bodyWidth,
          onScroll: () => {},
        }),
      () => useHScrollSync.useHScrollSyncInject(),
    )
    const d1 = document.createElement('div')
    const d2 = document.createElement('div')
    h.result.addHScrollDom(d1)
    h.result.addHScrollDom(d2)

    // 用户滚动 d1 到 100（在 maxScrollLeft 范围内）。
    // 浏览器会在同一帧内把 setAllDoms 写入 d2 引起的 scroll 事件一起派发。
    d1.scrollLeft = 100
    d1.dispatchEvent(new Event('scroll'))
    assert.equal(scrollLeft.value, 100)
    assert.equal(d2.scrollLeft, 100)

    // d2 实际可滚范围较小，浏览器把它钳制到 60 并派发回声 scroll 事件，
    // 不应把 scrollLeft 和 d1 拉回 60。
    d2.scrollLeft = 60
    d2.dispatchEvent(new Event('scroll'))
    await settle()

    assert.equal(scrollLeft.value, 100, '同步引起的回声不应反向改写 scrollLeft')
    assert.equal(d1.scrollLeft, 100, '已对齐的 d1 不应被拉回')

    // 回声标记隔帧清空后，用户真实滚动应照常被处理
    d1.scrollLeft = 80
    d1.dispatchEvent(new Event('scroll'))
    await settle()
    assert.equal(scrollLeft.value, 80, '真实用户滚动应被正常处理')
    assert.equal(d2.scrollLeft, 80)
    h.unmount()
  })
})
