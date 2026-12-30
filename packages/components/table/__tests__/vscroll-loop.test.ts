/**
 * 多 DOM 竖向同步防回环：某个参与同步的容器因可滚范围较小被钳制后，
 * 它派发的 scroll 事件不应反向把其它已对齐的容器拉回去。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let useVScrollSync: any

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
  useVScrollSync = await import('../src/hooks/useVScrollSync')
})

describe('useVScrollSyncProvide 防回环', () => {
  it('同步写入触发的 scroll 事件不会反向拉扯已对齐的容器', async () => {
    const scrollTop = vue.ref(0)
    const maxScrollTop = vue.ref(100)
    const bodyWidth = vue.ref(500)
    const h = withProvideInject(
      () =>
        useVScrollSync.useVScrollSyncProvide({
          scrollTop,
          maxScrollTop,
          bodyWidth,
          onScroll: () => {},
          updateAnimate: () => {},
        }),
      () => useVScrollSync.useVScrollSyncInject(),
    )
    const d1 = document.createElement('div')
    const d2 = document.createElement('div')
    h.result.addVScrollDom(d1)
    h.result.addVScrollDom(d2)

    d1.scrollTop = 100
    d1.dispatchEvent(new Event('scroll'))
    assert.equal(scrollTop.value, 100)
    assert.equal(d2.scrollTop, 100)

    d2.scrollTop = 60
    d2.dispatchEvent(new Event('scroll'))
    await settle()

    assert.equal(scrollTop.value, 100, '同步引起的回声不应反向改写 scrollTop')
    assert.equal(d1.scrollTop, 100, '已对齐的 d1 不应被拉回')

    d1.scrollTop = 80
    d1.dispatchEvent(new Event('scroll'))
    await settle()
    assert.equal(scrollTop.value, 80, '真实用户滚动应被正常处理')
    assert.equal(d2.scrollTop, 80)
    h.unmount()
  })
})
