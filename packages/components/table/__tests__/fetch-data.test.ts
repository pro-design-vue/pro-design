import assert from 'node:assert/strict'
import test from 'node:test'
import { registerHooks } from 'node:module'
import { JSDOM } from 'jsdom'

// useFetchData 间接引入 config-provider 的 SFC，node 测试环境下将 .vue 文件桩为空组件
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.vue')) {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default { name: "VueStub" }',
      }
    }
    return nextLoad(url, context)
  },
})

// runtime-dom 在模块加载时捕获 document，需先注入 DOM 再动态导入 vue
const dom = new JSDOM('<!doctype html><html><body></body></html>')
;(globalThis as any).window = dom.window
;(globalThis as any).document = dom.window.document
;(globalThis as any).Element = dom.window.Element
;(globalThis as any).SVGElement = dom.window.SVGElement
;(globalThis as any).Node = dom.window.Node

type RequestCall = {
  params: Record<string, any>
  sorters: any
  filter: any
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 40))

const makeRows = (count: number, start = 0) =>
  Array.from({ length: count }, (_, i) => ({ id: start + i }))

let modulesPromise: Promise<any> | undefined
const loadModules = () => {
  modulesPromise ??= (async () => {
    const vue = await import('vue')
    const { useFetchData } = await import('../src/hooks/useFetchData')
    return { vue, useFetchData }
  })()
  return modulesPromise
}

async function setupFetchData(options: {
  props?: Record<string, any>
  respond: (call: RequestCall, callIndex: number) => any
  initialChange?: (actions: any) => void
  withRequest?: boolean
}) {
  const { vue, useFetchData } = await loadModules()
  const { createApp, computed, reactive } = vue
  const calls: RequestCall[] = []
  const props = reactive({
    search: false,
    debounceTime: 1,
    ...options.props,
  }) as any
  // 与 Table.tsx 的 fetchData 包装保持一致：合并 props.params
  const getData = computed(() =>
    options.withRequest === false
      ? undefined
      : async (params: any, sorters: any, filter: any) => {
          const call: RequestCall = {
            params: { ...params, ...(props.params || {}) },
            sorters,
            filter,
          }
          calls.push(call)
          return options.respond(call, calls.length - 1)
        },
  )
  let actions: any
  const app = createApp({
    setup() {
      actions = useFetchData(getData, props)
      options.initialChange?.(actions)
      return () => null
    },
  })
  const el = document.createElement('div')
  document.body.appendChild(el)
  app.mount(el)
  return { actions, props, calls, unmount: () => app.unmount() }
}

const paginate = (actions: any, current: number, pageSize = 10) =>
  actions.onTableChange(
    { current, pageSize },
    {},
    {},
    {
      action: 'paginate',
      currentDataSource: [],
    },
  )

test('request 首次加载携带默认分页参数并回填 total', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()

  assert.equal(calls.length, 1)
  assert.equal(calls[0]!.params.current, 1)
  assert.equal(calls[0]!.params.pageSize, 10)
  assert.equal(actions.dataSource.value.length, 10)
  assert.equal(actions.pagination.value.total, 25)
  unmount()
})

test('自定义初始分页参数透传给 request', async () => {
  const { calls, unmount } = await setupFetchData({
    props: { pagination: { current: 2, pageSize: 5 } },
    respond: () => ({ data: makeRows(5, 5), total: 25, success: true }),
  })
  await flush()

  assert.equal(calls[0]!.params.current, 2)
  assert.equal(calls[0]!.params.pageSize, 5)
  unmount()
})

test('翻页触发 request 并携带新的 current', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()

  paginate(actions, 2)
  await flush()

  assert.equal(calls.length, 2)
  assert.equal(calls[1]!.params.current, 2)
  assert.equal(actions.pagination.value.current, 2)
  unmount()
})

test('修改 pageSize 触发 request', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()

  paginate(actions, 1, 20)
  await flush()

  assert.equal(calls.length, 2)
  assert.equal(calls[1]!.params.pageSize, 20)
  unmount()
})

test('排序变化重置页码并过滤空值后传递 sorters', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()
  paginate(actions, 2)
  await flush()

  actions.onTableChange(
    { current: 2, pageSize: 10 },
    {},
    { age: 'desc', name: 'asc', other: null },
    { action: 'sort', currentDataSource: [] },
  )
  await flush()

  const last = calls[calls.length - 1]!
  assert.equal(last.params.current, 1)
  assert.deepEqual(last.sorters, { age: 'desc', name: 'asc' })
  unmount()
})

test('过滤变化重置页码并传递 filter', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()
  paginate(actions, 2)
  await flush()

  actions.onTableChange(
    { current: 2, pageSize: 10 },
    { status: [1, 2] },
    {},
    {
      action: 'filter',
      currentDataSource: [],
    },
  )
  await flush()

  const last = calls[calls.length - 1]!
  assert.equal(last.params.current, 1)
  assert.deepEqual(last.filter, { status: [1, 2] })
  unmount()
})

test('request 默认走服务端查询：响应无 total 也不退化为本地查询', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), success: true }),
  })
  await flush()

  assert.equal(calls.length, 1)
  assert.equal(calls[0]!.params.current, 1)
  assert.equal(calls[0]!.params.pageSize, 10)
  assert.equal(actions.pagination.value.total, 0, '服务端模式不以 data.length 兜底 total')

  actions.onTableChange(
    { current: 1, pageSize: 10 },
    {},
    { id: 'desc' },
    { action: 'sort', currentDataSource: [] },
  )
  await flush()
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[1]!.sorters, { id: 'desc' })
  assert.equal(calls[1]!.params.current, 1)

  paginate(actions, 2)
  await flush()
  assert.equal(calls.length, 3)
  assert.equal(calls[2]!.params.current, 2)
  assert.deepEqual(calls[2]!.sorters, { id: 'desc' })
  unmount()
})

test('默认过滤/排序参数在响应无 total 时仍持续透传', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), success: true }),
    initialChange: (actions) =>
      actions.onTableChange(
        {},
        { status: 'active' },
        { age: 'asc' },
        { action: 'init', currentDataSource: [] },
      ),
  })
  await flush()

  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0]!.filter, { status: 'active' })
  assert.deepEqual(calls[0]!.sorters, { age: 'asc' })
  assert.equal(actions.pagination.value.total, 0)

  await actions.reload()
  await flush()
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[1]!.filter, { status: 'active' })
  assert.deepEqual(calls[1]!.sorters, { age: 'asc' })
  unmount()
})

test('remoteQuery=false 时 request 只取数据，分页/过滤/排序在本地处理', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    props: { remoteQuery: false },
    respond: () => ({ data: makeRows(25), success: true }),
  })
  await flush()

  assert.equal(calls.length, 1)
  assert.equal('current' in calls[0]!.params, false)
  assert.equal('pageSize' in calls[0]!.params, false)
  assert.equal(calls[0]!.sorters, undefined)
  assert.equal(calls[0]!.filter, undefined)
  assert.equal(actions.pagination.value.total, 25)

  paginate(actions, 2)
  await flush()
  actions.onTableChange(
    { current: 2, pageSize: 10 },
    { status: 'active' },
    { age: 'asc' },
    { action: 'filter', currentDataSource: [] },
  )
  await flush()
  assert.equal(calls.length, 1, '本地查询模式下翻页与过滤排序不触发 request')

  await actions.reload()
  await flush()
  assert.equal(calls.length, 2)
  assert.equal('current' in calls[1]!.params, false)
  assert.equal('pageSize' in calls[1]!.params, false)
  assert.equal(calls[1]!.sorters, undefined)
  assert.equal(calls[1]!.filter, undefined)
  unmount()
})

test('无 request 时 remoteQuery=true 不清零外部 pagination.total', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    props: { remoteQuery: true, pagination: { total: 80 } },
    respond: () => ({ data: [] }),
    withRequest: false,
  })
  await flush()

  assert.equal(calls.length, 0)
  assert.equal(actions.pagination.value.total, 80)
  unmount()
})

test('响应 total 波动不改变服务端查询模式', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: (_call, index) =>
      index === 0
        ? { data: makeRows(10), total: 25, success: true }
        : { data: makeRows(25), success: true },
  })
  await flush()
  assert.equal(actions.pagination.value.total, 25)

  actions.onTableChange(
    { current: 1, pageSize: 10 },
    {},
    { age: 'asc' },
    { action: 'sort', currentDataSource: [] },
  )
  await flush()
  assert.deepEqual(calls[1]!.sorters, { age: 'asc' })
  assert.equal(actions.pagination.value.total, 0)

  await actions.reload()
  await flush()
  assert.deepEqual(calls[calls.length - 1]!.sorters, { age: 'asc' })
  assert.equal(calls[calls.length - 1]!.params.current, 1)
  unmount()
})

test('fieldNames 自定义分页参数名', async () => {
  const { calls, unmount } = await setupFetchData({
    props: { pagination: { fieldNames: { current: 'pageNo', pageSize: 'size' } } },
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()

  assert.equal(calls[0]!.params.pageNo, 1)
  assert.equal(calls[0]!.params.size, 10)
  assert.equal('current' in calls[0]!.params, false)
  assert.equal('pageSize' in calls[0]!.params, false)
  unmount()
})

test('pagination=false 时不携带分页参数', async () => {
  const { calls, unmount } = await setupFetchData({
    props: { pagination: false },
    respond: () => ({ data: makeRows(25), success: true }),
  })
  await flush()

  assert.equal('current' in calls[0]!.params, false)
  assert.equal('pageSize' in calls[0]!.params, false)
  unmount()
})

test('reload(true) 重置页码，reload() 保持当前页码', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()
  paginate(actions, 2)
  await flush()

  await actions.reload(true)
  await flush()
  assert.equal(calls[calls.length - 1]!.params.current, 1)

  paginate(actions, 2)
  await flush()
  await actions.reload()
  await flush()
  assert.equal(calls[calls.length - 1]!.params.current, 2)
  unmount()
})

test('params 变化重置页码并重新请求', async () => {
  const { actions, props, calls, unmount } = await setupFetchData({
    props: { params: { kw: 'a' } },
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()
  paginate(actions, 2)
  await flush()

  props.params = { kw: 'b' }
  await flush()

  const last = calls[calls.length - 1]!
  assert.equal(last.params.current, 1)
  assert.equal(last.params.kw, 'b')
  unmount()
})

test('success=false 不更新已有数据', async () => {
  const { actions, props, calls, unmount } = await setupFetchData({
    props: { params: { kw: 'a' } },
    respond: (_call, index) =>
      index === 0 ? { data: [{ id: 1 }], total: 1, success: true } : { success: false },
  })
  await flush()
  assert.deepEqual(actions.dataSource.value, [{ id: 1 }])

  props.params = { kw: 'b' }
  await flush()

  assert.equal(calls.length, 2)
  assert.deepEqual(actions.dataSource.value, [{ id: 1 }])
  unmount()
})

test('请求异常时回调 onRequestError 并清空数据', async () => {
  const errors: Error[] = []
  const { actions, unmount } = await setupFetchData({
    props: { onRequestError: (e: Error) => errors.push(e) },
    respond: () => {
      throw new Error('network error')
    },
  })
  await flush()

  assert.equal(errors.length, 1)
  assert.equal(errors[0]!.message, 'network error')
  assert.deepEqual(actions.dataSource.value, [])
  unmount()
})

test('manual 首次不请求，reload 后正常加载', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    props: { manual: true },
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()
  assert.equal(calls.length, 0)

  await actions.reload()
  await flush()
  assert.equal(calls.length, 1)
  unmount()
})

test('defaults applied during setup make the first request carry filters/sorters', async () => {
  const changes: any[] = []
  const { calls, unmount } = await setupFetchData({
    props: {
      remoteQuery: true,
      onChange: (...args: any[]) => changes.push(args),
    },
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
    initialChange: (actions) =>
      actions.onTableChange(
        {},
        { status: 'active' },
        { age: 'asc' },
        { action: 'init', currentDataSource: [] },
      ),
  })
  await flush()

  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0]!.filter, { status: 'active' })
  assert.deepEqual(calls[0]!.sorters, { age: 'asc' })
  assert.equal(changes.length, 1)
  assert.equal(changes[0]![3].action, 'init')
  unmount()
})

test('init action keeps configured initial pagination', async () => {
  const { actions, calls, unmount } = await setupFetchData({
    props: { pagination: { current: 2, pageSize: 5 }, remoteQuery: true },
    respond: () => ({ data: makeRows(5, 5), total: 25, success: true }),
    initialChange: (actions) =>
      actions.onTableChange(
        {},
        { status: 'active' },
        {},
        { action: 'init', currentDataSource: [] },
      ),
  })
  await flush()

  assert.equal(actions.pagination.value.current, 2)
  assert.equal(calls[0]!.params.current, 2)
  unmount()
})

test('init action seeds request with default filters/sorters and fires onChange', async () => {
  const changes: any[] = []
  const { actions, calls, unmount } = await setupFetchData({
    props: {
      remoteQuery: true,
      onChange: (...args: any[]) => changes.push(args),
    },
    respond: () => ({ data: makeRows(10), total: 25, success: true }),
  })
  await flush()
  assert.equal(calls[0]!.sorters, undefined)
  assert.equal(calls[0]!.filter, undefined)

  actions.onTableChange(
    {},
    { status: 'active' },
    { age: 'asc' },
    { action: 'init', currentDataSource: [] },
  )
  await flush()

  assert.equal(changes.length, 1)
  assert.deepEqual(changes[0]![1], { status: 'active' })
  assert.deepEqual(changes[0]![2], { age: 'asc' })
  assert.equal(changes[0]![3].action, 'init')
  const last = calls[calls.length - 1]!
  assert.deepEqual(last.sorters, { age: 'asc' })
  assert.deepEqual(last.filter, { status: 'active' })
  unmount()
})
