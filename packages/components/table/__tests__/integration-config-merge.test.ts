/**
 * S0 基线加固：ProTable × ProConfigProvider 全局配置合并与受控行为的真实挂载用例。
 *
 * 目的：在 2.0 架构大改（域 Context / 门面 composable / ConfigProvider 合并语义统一）
 * 之前锁定关键外部可观察行为，确保重构不回退。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let ProTable: any
let useProConfigProvide: any

const sleep = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms))

before(async () => {
  vue = await import('vue')
  ProTable = (await import('../index')).default
  useProConfigProvide = (await import('../../config-provider/src/context')).useProConfigProvide
})

const COLUMNS = [
  { title: 'ID', dataIndex: 'id', key: 'id' },
  { title: '名称', dataIndex: 'name', key: 'name' },
]

const DATA = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'Carol' },
]

function mountWithProvider(
  options: {
    provider?: Record<string, any>
    props?: Record<string, any>
    slots?: Record<string, any>
  } = {},
) {
  const { createApp, h, defineComponent, ref } = vue
  const root = document.createElement('div')
  document.body.appendChild(root)
  let api: any
  const tableProps = ref({ ...(options.props ?? {}) })
  const slots = options.slots ?? {}
  const Inner = defineComponent({
    setup() {
      return () => h(ProTable, { ...tableProps.value, ref: (r: any) => (api = r) }, slots)
    },
  })
  const Root = defineComponent({
    setup() {
      if (options.provider) {
        // 直接复用真实 ConfigProvider 的 provide 链路，避开 antd locale 在 Node 测试环境的互操作问题
        useProConfigProvide({
          table: vue.computed(() => options.provider?.table ?? {}),
          dark: vue.computed(() => options.provider?.dark ?? false),
          componentSize: vue.computed(() => options.provider?.componentSize),
        })
      }
      return () => h(Inner)
    },
  })
  const app = createApp(Root)
  app.config.warnHandler = () => {}
  app.mount(root)
  return {
    root,
    get api() {
      return api
    },
    async settle(times = 4, waitMs = 0) {
      if (waitMs) await sleep(waitMs)
      for (let i = 0; i < times; i++) {
        await vue.nextTick()
        flushFrames(2)
      }
      await vue.nextTick()
    },
    async update(patch: Record<string, any>) {
      tableProps.value = { ...tableProps.value, ...patch }
      await this.settle(5)
    },
    query(selector: string) {
      return root.querySelector(selector)
    },
    queryAll(selector: string) {
      return Array.from(root.querySelectorAll(selector))
    },
    unmount() {
      app.unmount()
      root.remove()
    },
  }
}

const baseProps = () => ({
  columns: COLUMNS,
  dataSource: DATA,
  pagination: false,
  options: false,
  search: false,
  virtual: false,
})

describe('ProTable × ProConfigProvider 基线（S0）', () => {
  it('无 Provider 时按默认配置正常渲染', async () => {
    const t = mountWithProvider({
      props: { ...baseProps(), pagination: undefined, options: undefined },
    })
    await t.settle()
    assert.ok(t.root.textContent?.includes('Alice'))
    assert.ok(t.root.textContent?.includes('名称'))
    t.unmount()
  })

  it('全局 table.options:false / search:false 作用下不渲染工具栏与查询表单', async () => {
    const t = mountWithProvider({
      provider: {
        table: {
          options: false,
          search: false,
          rowKey: 'id',
        },
      },
      props: {
        columns: COLUMNS,
        dataSource: DATA,
        pagination: false,
        virtual: false,
      },
    })
    await t.settle()
    assert.ok(t.root.textContent?.includes('Alice'))
    assert.equal(t.query('.pro-table-toolbar'), null)
    t.unmount()
  })

  it('实例 options 显式配置覆盖全局 options:false', async () => {
    const t = mountWithProvider({
      provider: { table: { options: false } },
      props: {
        ...baseProps(),
        options: { density: true, fullScreen: false, setting: false },
      },
    })
    await t.settle()
    assert.ok(t.root.textContent?.includes('Alice'))
    assert.ok(t.queryAll('[class*="toolbar"], [class*="density"]').length > 0)
    t.unmount()
  })

  it('pagination:false 显式关闭时不渲染分页器', async () => {
    const t = mountWithProvider({ props: baseProps() })
    await t.settle()
    assert.equal(t.query('.ant-pagination'), null)
    assert.ok(t.root.textContent?.includes('Bob'))
    t.unmount()
  })

  it('分页开启时渲染分页器并接收 onChange', async () => {
    const changes: any[] = []
    const t = mountWithProvider({
      props: {
        ...baseProps(),
        pagination: { pageSize: 2, onChange: (p: any) => changes.push(p) },
      },
    })
    await t.settle()
    assert.ok(t.query('.ant-pagination'), '应渲染分页器')
    t.unmount()
  })

  it('sticky 对象配置下正常渲染并可滚动', async () => {
    const t = mountWithProvider({
      props: {
        ...baseProps(),
        dataSource: Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `N${i + 1}` })),
        height: 160,
        virtual: true,
        sticky: { offsetHeader: 8 },
      },
    })
    await t.settle()
    assert.ok(t.queryAll('[class*="table"]').length > 0, '应渲染表格 DOM')
    t.api.scrollTo({ top: 120 }, 'auto')
    await t.settle(4, 30)
    assert.ok(t.api.scrollTop !== undefined)
    t.unmount()
  })

  it('columns 受控更新后列头同步变化', async () => {
    const t = mountWithProvider({ props: baseProps() })
    await t.settle()
    assert.ok(t.root.textContent?.includes('名称'))
    await t.update({
      columns: [
        { title: 'ID', dataIndex: 'id', key: 'id' },
        { title: '新列名', dataIndex: 'name', key: 'name' },
      ],
    })
    assert.ok(t.root.textContent?.includes('新列名'))
    t.unmount()
  })

  it('expose 关键方法在 Provider 包裹下仍完整可用', async () => {
    const changes: any[] = []
    const t = mountWithProvider({
      provider: { table: { rowKey: 'id' } },
      props: {
        ...baseProps(),
        rowSelection: { onChange: (keys: any[]) => changes.push(keys) },
      },
    })
    await t.settle()
    assert.equal(typeof t.api.reload, 'function')
    assert.equal(typeof t.api.setSelectedRowKeys, 'function')
    assert.equal(typeof t.api.scrollTo, 'function')
    assert.equal(typeof t.api.clearDataSource, 'function')
    t.api.setSelectedRowKeys([1], [DATA[0]])
    await t.settle()
    assert.equal(changes.at(-1)?.[0], 1)
    assert.ok(t.root.textContent?.includes('已选择'))
    t.unmount()
  })

  it('S1：全局 table.pagination 生效且实例未显式配置时不被默认 {} 遮蔽', async () => {
    const t = mountWithProvider({
      provider: { table: { pagination: { pageSize: 2 } } },
      props: {
        columns: COLUMNS,
        dataSource: DATA,
        options: false,
        search: false,
        virtual: false,
      },
    })
    await t.settle()
    assert.ok(t.query('.ant-pagination'), '应继承全局 pagination 并渲染分页器')
    assert.ok(t.root.textContent?.includes('Alice'))
    t.unmount()
  })

  it('S1：全局 sticky:false 时实例默认 sticky 不再遮蔽全局关闭语义', async () => {
    const normalizeSticky = (await import('../src/utils/resolveSticky')).normalizeSticky
    assert.equal(
      normalizeSticky({ sticky: undefined, globalSticky: false }).header,
      false,
      '实例默认 undefined 时全局 sticky:false 应生效',
    )
    assert.equal(
      normalizeSticky({ sticky: undefined, globalSticky: undefined }).header,
      true,
      '无全局配置时仍默认开启',
    )
    assert.equal(
      normalizeSticky({ sticky: true, globalSticky: false }).header,
      true,
      '实例显式 true 应覆盖全局 false',
    )
  })

  it('S1：全局 rowKey 支持函数形式（与实例类型对齐）', async () => {
    const changes: any[] = []
    const t = mountWithProvider({
      provider: { table: { rowKey: (record: any) => `k-${record.id}` } },
      props: {
        ...baseProps(),
        rowSelection: { onChange: (keys: any[]) => changes.push(keys) },
      },
    })
    await t.settle()
    assert.ok(t.root.textContent?.includes('Bob'))
    t.api.setSelectedRowKeys(['k-2'], [DATA[1]])
    await t.settle()
    assert.equal(changes.at(-1)?.[0], 'k-2')
    t.unmount()
  })

  it('rowSelection.selectRowByClick 默认关闭，实例 > 全局 > 默认', async () => {
    const clickRow = async (t: ReturnType<typeof mountWithProvider>) => {
      const row = t.query('[data-row-key="1"]')
      assert.ok(row, '应渲染带 data-row-key 的行')
      row.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
      await t.settle()
    }
    const changes: any[] = []

    // 1. 默认不开启：点击行不选中
    const off = mountWithProvider({
      props: {
        ...baseProps(),
        rowSelection: { onChange: (keys: any[]) => changes.push(keys) },
      },
    })
    await off.settle()
    await clickRow(off)
    assert.equal(changes.length, 0, '未开启 selectRowByClick 时点击行不应选中')
    off.unmount()

    // 2. 全局 selectRowByClick: true 提供兜底
    const globalOn = mountWithProvider({
      provider: { table: { selectRowByClick: true } },
      props: {
        ...baseProps(),
        rowSelection: { onChange: (keys: any[]) => changes.push(keys) },
      },
    })
    await globalOn.settle()
    await clickRow(globalOn)
    assert.deepEqual(changes.at(-1), [1], '全局开启后点击行应选中')
    globalOn.unmount()

    // 3. 实例显式 false 覆盖全局 true
    const instanceOff = mountWithProvider({
      provider: { table: { selectRowByClick: true } },
      props: {
        ...baseProps(),
        rowSelection: { selectRowByClick: false, onChange: (keys: any[]) => changes.push(keys) },
      },
    })
    await instanceOff.settle()
    const before = changes.length
    await clickRow(instanceOff)
    assert.equal(changes.length, before, '实例显式 false 应覆盖全局 true')
    instanceOff.unmount()

    // 4. 实例显式 true 开启
    const instanceOn = mountWithProvider({
      props: {
        ...baseProps(),
        rowSelection: { selectRowByClick: true, onChange: (keys: any[]) => changes.push(keys) },
      },
    })
    await instanceOn.settle()
    await clickRow(instanceOn)
    assert.deepEqual(changes.at(-1), [1], '实例开启后点击行应选中')
    instanceOn.unmount()
  })

  it('响应式切换全局 table.bordered 仅更新样式，不重建表格或重复请求', async () => {
    const { createApp, h, defineComponent, ref, computed } = vue
    const root = document.createElement('div')
    document.body.appendChild(root)
    const bordered = ref(true)
    let requestCount = 0
    const request = async () => {
      requestCount++
      return { success: true, data: DATA, total: DATA.length }
    }
    const Root = defineComponent({
      setup() {
        useProConfigProvide({
          table: computed(() => ({ bordered: bordered.value, rowKey: 'id' })),
        })
        return () =>
          h(ProTable, {
            columns: COLUMNS,
            request,
            options: false,
            search: false,
            virtual: false,
          })
      },
    })
    const app = createApp(Root)
    app.config.warnHandler = () => {}
    app.mount(root)
    await sleep(120)
    for (let i = 0; i < 5; i++) {
      await vue.nextTick()
      flushFrames(2)
    }
    await vue.nextTick()
    const tableEl = root.querySelector('.pro-table') as HTMLElement
    assert.ok(tableEl, '表格应渲染')
    assert.ok(tableEl.classList.contains('pro-table-bordered'))
    assert.equal(requestCount, 1)

    bordered.value = false
    await sleep(120)
    for (let i = 0; i < 5; i++) {
      await vue.nextTick()
      flushFrames(2)
    }
    await vue.nextTick()
    assert.equal(root.querySelector('.pro-table'), tableEl, '表格根 DOM 节点应保持不变（未重建）')
    assert.ok(!tableEl.classList.contains('pro-table-bordered'), '边框 class 应被移除')
    assert.equal(requestCount, 1, '切换全局边框不应重新发起 request')

    app.unmount()
    root.remove()
  })
})
