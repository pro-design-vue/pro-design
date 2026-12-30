/**
 * 快速拖动竖向滚动条（YScroll 走 addVScrollDom(dom, true)）时：
 * 1) scroll 事件当帧就应同步 scrollTop ref 与表体，推迟到下一帧会表现为大片空白；
 * 2) 同步写入不应把正在被用户拖动的源滚动条加入回声抑制而反向拉扯。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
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

before(async () => {
  vue = await import('vue')
  useVScrollSync = await import('../src/hooks/useVScrollSync')
})

describe('快速拖动竖向滚动条', () => {
  it('scroll 事件当帧同步 ref 与表体，不推迟到下一帧', async () => {
    const scrollTop = vue.ref(0)
    const maxScrollTop = vue.ref(1000)
    const bodyWidth = vue.ref(500)
    const v = withProvideInject(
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
    const body = document.createElement('div')
    const yScroll = document.createElement('div')
    v.result.addVScrollDom(body)
    v.result.addVScrollDom(yScroll, true)

    yScroll.scrollTop = 300
    yScroll.dispatchEvent(new Event('scroll'))
    assert.equal(scrollTop.value, 300, 'scroll 事件当帧即应更新 scrollTop ref')
    assert.equal(body.scrollTop, 300, 'scroll 事件当帧即应同步表体')
    v.unmount()
  })

  it('连续快速拖动时源滚动条不被回声抑制拉回', async () => {
    const scrollTop = vue.ref(0)
    const maxScrollTop = vue.ref(1000)
    const bodyWidth = vue.ref(500)
    const v = withProvideInject(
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
    const body = document.createElement('div')
    const yScroll = document.createElement('div')
    v.result.addVScrollDom(body)
    v.result.addVScrollDom(yScroll, true)

    for (const top of [100, 250, 400, 550, 700, 850, 950]) {
      yScroll.scrollTop = top
      yScroll.dispatchEvent(new Event('scroll'))
      assert.equal(scrollTop.value, top, `拖动到 ${top} 时 ref 应同步`)
      assert.equal(body.scrollTop, top, `拖动到 ${top} 时表体应同步`)
      await vue.nextTick()
      flushFrames(1)
    }
    v.unmount()
  })
})
