/**
 * 虚拟滚动行高增量修正的回归测试：锚点补偿与位置正确性。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let useCal: any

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
  ({
    prefixCls: 'pro-table',
    size: undefined,
    rowHeight: undefined,
    ...extra,
  }) as any

const makeFlat = (count: number, height = 55) =>
  Array.from({ length: count }, (_, i) => ({
    rowKey: i + 1,
    record: { id: i + 1 },
    indent: 0,
    rowIndex: i,
    pos: `0-${i}`,
    level: 0,
    flattenIndex: i,
    height,
  }))

before(async () => {
  vue = await import('vue')
  useCal = (await import('../src/hooks/useCal')).default
})

describe('useCal 增量行高与锚点补偿', () => {
  it('视口上方的行变高时补偿 scrollTop，保持可见内容不跳动', async () => {
    const flatten = vue.shallowRef(makeFlat(100))
    const scrollHeight = vue.ref(200)
    // 视口停在 3300（第 60 行顶部，默认行高 55）
    const scrollTop = vue.ref(3300)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const h = withSetup(() =>
      useCal(props(), flatten, scrollHeight, scrollTop, virtual, keyEntities),
    )
    await settle()

    // 第 10 行（index 10，位置 550，在视口上方）高度 55 -> 90，delta = 35
    h.result.addRowHeight('u10', 11, 90)
    await settle()

    assert.equal(scrollTop.value, 3335, '上方行增高 35px 时 scrollTop 应同步补偿 35px')
    assert.equal(h.result.viewportHeight.value, 5535, '总高度应增加 35px')
    assert.equal(h.result.rowPosition.value[11], 640, '第 11 行起始位置应后移 35px')
    h.unmount()
  })

  it('视口内的行变高时不补偿 scrollTop，但后续行位置随增量平移', async () => {
    const flatten = vue.shallowRef(makeFlat(100))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(3300)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const h = withSetup(() =>
      useCal(props(), flatten, scrollHeight, scrollTop, virtual, keyEntities),
    )
    await settle()

    // 第 60 行（index 60，位置 3300 == scrollTop，位于视口内顶部）高度 55 -> 90
    h.result.addRowHeight('u60', 61, 90)
    await settle()

    assert.equal(scrollTop.value, 3300, '视口内的行变高不应改变 scrollTop')
    assert.equal(h.result.rowPosition.value[61], 3390, '紧随其后的行应后移 35px')
    assert.equal(h.result.viewportHeight.value, 5535)
    h.unmount()
  })
})
