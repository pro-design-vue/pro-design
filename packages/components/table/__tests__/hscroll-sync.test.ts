/**
 * 横向同步：DOM 触发的 overscroll 与程序设置统一钳制，
 * 避免 scrollLeft ref 与 DOM scrollLeft 不齐导致的来回拉扯 / 表头错位。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv } from './perf/perf-env'

installPerfEnv()

let vue: any
let useHScrollSync: any

const settle = async (times = 3) => {
  for (let i = 0; i < times; i++) await vue.nextTick()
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

describe('useHScrollSyncProvide 横向同步', () => {
  it('DOM 触发的 overscroll 同样被钳制到 maxScrollLeft 并写回 scrollLeft', async () => {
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

    d1.scrollLeft = 300 // 超过 maxScrollLeft=100 的 overscroll
    d1.dispatchEvent(new Event('scroll'))
    await settle()

    assert.equal(scrollLeft.value, 100, 'scrollLeft ref 应被钳制到 maxScrollLeft')
    assert.equal(d1.scrollLeft, 100)
    assert.equal(d2.scrollLeft, 100)
    h.unmount()
  })
})
