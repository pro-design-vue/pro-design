/**
 * Mac 触摸板 / momentum 滚动同帧接管：
 * wheel 事件应在同一帧内同步写入所有参与同步的滚动容器，
 * 避免合成器先滚源容器、主线程 scroll 事件滞后导致的表头错位与竖向留白。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let useHScrollSync: any
let useVScrollSync: any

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

function makeWheel(init: Record<string, any> = {}): WheelEvent {
  return new (window as any).WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
}

before(async () => {
  vue = await import('vue')
  useHScrollSync = await import('../src/hooks/useHScrollSync')
  useVScrollSync = await import('../src/hooks/useVScrollSync')
})

describe('wheel 同帧接管', () => {
  it('横向 wheel 同帧同步所有容器，回声 scroll 不反向拉扯', async () => {
    const scrollLeft = vue.ref(0)
    const maxScrollLeft = vue.ref(100)
    const bodyWidth = vue.ref(500)
    let scrollEvents = 0
    const h = withProvideInject(
      () =>
        useHScrollSync.useHScrollSyncProvide({
          scrollLeft,
          maxScrollLeft,
          bodyWidth,
          onScroll: () => scrollEvents++,
        }),
      () => useHScrollSync.useHScrollSyncInject(),
    )
    const d1 = document.createElement('div')
    const d2 = document.createElement('div')
    h.result.addHScrollDom(d1)
    h.result.addHScrollDom(d2)

    assert.equal(h.result.handleWheel(makeWheel({ deltaX: 40, deltaY: 0 })), true)
    assert.equal(scrollLeft.value, 40)
    assert.equal(d1.scrollLeft, 40, 'wheel 应同帧写入源容器')
    assert.equal(d2.scrollLeft, 40, 'wheel 应同帧写入表头等其它容器，无需等待异步 scroll 事件')
    assert.equal(scrollEvents, 1)

    // 同步写入派发的回声不应反向改写 scrollLeft
    d2.dispatchEvent(new Event('scroll'))
    await vue.nextTick()
    flushFrames(2)
    assert.equal(scrollLeft.value, 40)
    assert.equal(d1.scrollLeft, 40)

    // 推到边界
    assert.equal(h.result.handleWheel(makeWheel({ deltaX: 999, deltaY: 0 })), true)
    assert.equal(scrollLeft.value, 100)
    // 已到边界后继续同方向滚动不再接管，放行外层页面滚动
    assert.equal(h.result.handleWheel(makeWheel({ deltaX: 10, deltaY: 0 })), false)
    // 反方向滚动仍正常接管
    assert.equal(h.result.handleWheel(makeWheel({ deltaX: -10, deltaY: 0 })), true)
    assert.equal(scrollLeft.value, 90)

    // 缩放手势不接管
    assert.equal(h.result.handleWheel(makeWheel({ deltaX: 10, ctrlKey: true })), false)
    h.unmount()
  })

  it('竖向 wheel 同帧同步所有容器并更新动画状态', async () => {
    const scrollTop = vue.ref(0)
    const maxScrollTop = vue.ref(100)
    const bodyWidth = vue.ref(500)
    let scrollEvents = 0
    let animateCalls = 0
    const v = withProvideInject(
      () =>
        useVScrollSync.useVScrollSyncProvide({
          scrollTop,
          maxScrollTop,
          bodyWidth,
          onScroll: () => scrollEvents++,
          updateAnimate: () => animateCalls++,
        }),
      () => useVScrollSync.useVScrollSyncInject(),
    )
    const d1 = document.createElement('div')
    const d2 = document.createElement('div')
    v.result.addVScrollDom(d1)
    v.result.addVScrollDom(d2)

    assert.equal(v.result.handleWheel(makeWheel({ deltaX: 0, deltaY: 30 })), true)
    assert.equal(scrollTop.value, 30)
    assert.equal(d1.scrollTop, 30)
    assert.equal(d2.scrollTop, 30)
    assert.equal(scrollEvents, 1)
    assert.equal(animateCalls, 1)

    d2.dispatchEvent(new Event('scroll'))
    await vue.nextTick()
    flushFrames(2)
    assert.equal(scrollTop.value, 30)
    assert.equal(d1.scrollTop, 30)

    assert.equal(v.result.handleWheel(makeWheel({ deltaX: 0, deltaY: 999 })), true)
    assert.equal(scrollTop.value, 100)
    assert.equal(v.result.handleWheel(makeWheel({ deltaX: 0, deltaY: 10 })), false)
    v.unmount()
  })

  it('deltaMode=1（行）按行高换算，deltaX/deltaY 各自独立判断可滚方向', () => {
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
    h.result.addHScrollDom(d1)

    assert.equal(h.result.handleWheel(makeWheel({ deltaX: 2, deltaMode: 1 })), true)
    assert.equal(scrollLeft.value, 32, '行模式按 16px/行 换算')
    assert.equal(d1.scrollLeft, 32)

    // 仅纵向 deltaY、无横向 deltaX 时不接管横向
    assert.equal(h.result.handleWheel(makeWheel({ deltaX: 0, deltaY: 50 })), false)
    assert.equal(scrollLeft.value, 32)
    h.unmount()
  })
})
