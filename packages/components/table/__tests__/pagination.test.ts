import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'

// runtime-dom 在模块加载时捕获 document，需先注入 DOM 再动态导入 vue
const dom = new JSDOM('<!doctype html><html><body></body></html>')
;(globalThis as any).window = dom.window
;(globalThis as any).document = dom.window.document
;(globalThis as any).Element = dom.window.Element
;(globalThis as any).SVGElement = dom.window.SVGElement
;(globalThis as any).Node = dom.window.Node

const makeRows = (count: number, start = 0) =>
  Array.from({ length: count }, (_, i) => ({ id: start + i }))

let modulesPromise: Promise<any> | undefined
const loadModules = () => {
  modulesPromise ??= (async () => {
    const vue = await import('vue')
    const { default: usePagination } = await import('../src/hooks/usePagination')
    return { vue, usePagination }
  })()
  return modulesPromise
}

const nextTick = async () => {
  const { vue } = await loadModules()
  await vue.nextTick()
}

async function setupPagination(propsInit: Record<string, any>, data: any[]) {
  const { vue, usePagination } = await loadModules()
  const { createApp, computed, reactive, shallowRef } = vue
  const props = reactive(propsInit) as any
  const dataRef = shallowRef(data)
  const total = computed(() => dataRef.value.length)
  const changes: [number, number][] = []
  let res: any
  const app = createApp({
    setup() {
      res = usePagination(
        total,
        props,
        computed(() => dataRef.value),
        (current, pageSize) => {
          changes.push([current, pageSize])
        },
      )
      return () => null
    },
  })
  const el = document.createElement('div')
  document.body.appendChild(el)
  app.mount(el)
  return { res, props, dataRef, changes, unmount: () => app.unmount() }
}

test('默认按 pageSize 切片本地数据', async () => {
  const { res, unmount } = await setupPagination({ pagination: {} }, makeRows(25))
  await nextTick()

  assert.equal(res.mergedPagination.value.total, 25)
  assert.equal(res.pageData.value.length, 10)
  assert.deepEqual(
    res.pageData.value.map((r: any) => r.id),
    makeRows(10).map((r) => r.id),
  )

  res.refreshPagination(3)
  await nextTick()
  assert.deepEqual(
    res.pageData.value.map((r: any) => r.id),
    makeRows(5, 20).map((r) => r.id),
  )
  unmount()
})

test('pagination=false 时返回全部数据', async () => {
  const { res, unmount } = await setupPagination({ pagination: false }, makeRows(25))
  await nextTick()

  assert.equal(res.pageData.value.length, 25)
  assert.deepEqual(res.mergedPagination.value, {})
  unmount()
})

test('异步模式：数据量小于 total 且不超过 pageSize 时不再切片', async () => {
  const page2 = makeRows(10, 10)
  const { res, unmount } = await setupPagination(
    { pagination: { total: 100, current: 2, pageSize: 10 } },
    page2,
  )
  await nextTick()

  assert.deepEqual(res.pageData.value, page2)
  assert.equal(res.mergedPagination.value.total, 100)
  unmount()
})

test('current 超出最大页数时自动收敛', async () => {
  const { res, unmount } = await setupPagination({ pagination: { current: 9 } }, makeRows(25))
  await nextTick()

  assert.equal(res.mergedPagination.value.current, 3)
  assert.deepEqual(
    res.pageData.value.map((r: any) => r.id),
    makeRows(5, 20).map((r) => r.id),
  )
  unmount()
})

test('数据减少后 current 自动收敛到有效页', async () => {
  const { res, dataRef, unmount } = await setupPagination(
    { pagination: { current: 3 } },
    makeRows(25),
  )
  await nextTick()
  assert.equal(res.pageData.value.length, 5)

  dataRef.value = makeRows(5)
  await nextTick()
  assert.equal(res.mergedPagination.value.current, 1)
  assert.equal(res.pageData.value.length, 5)
  unmount()
})

test('onChange 回调携带新的页码与 pageSize', async () => {
  const { res, changes, unmount } = await setupPagination({ pagination: {} }, makeRows(25))
  await nextTick()

  res.onChange(2, 10)
  await new Promise((resolve) => setTimeout(resolve, 20))

  assert.deepEqual(changes, [[2, 10]])
  assert.equal(res.mergedPagination.value.current, 2)
  unmount()
})

test('自定义 pageSize 生效', async () => {
  const { res, unmount } = await setupPagination({ pagination: { pageSize: 5 } }, makeRows(25))
  await nextTick()

  assert.equal(res.pageData.value.length, 5)
  assert.equal(res.mergedPagination.value.pageSize, 5)
  unmount()
})

test('本地查询表头过滤后分页 total 取过滤后长度，不触发异步分页警告', async () => {
  const errors: string[] = []
  const originalError = console.error
  console.error = (...args: any[]) => errors.push(args.join(' '))
  const { resetWarned } = await import('../src/utils/warning')
  resetWarned()
  try {
    // request + remoteQuery=false：useFetchData 回填未过滤全量 total=60，本地过滤后剩 20 条
    const { res, unmount } = await setupPagination(
      {
        request: async () => ({ data: [] }),
        remoteQuery: false,
        pagination: { total: 60, pageSize: 5 },
      },
      makeRows(20),
    )
    await nextTick()

    assert.equal(res.mergedPagination.value.total, 20)
    assert.equal(res.pageData.value.length, 5)
    assert.equal(
      errors.filter((msg) => msg.includes('async mode')).length,
      0,
      '本地查询表头过滤不应触发异步分页警告',
    )
    unmount()
  } finally {
    console.error = originalError
  }
})
