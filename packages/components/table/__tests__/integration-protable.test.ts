/**
 * ProTable 组件级集成测试。
 *
 * 与同目录的纯函数 / hook 单测不同，这里通过 `perf-env` 的即时编译能力
 * **真实挂载 ProTable / InteralTable**，覆盖 expose、request 生命周期、
 * v-model 联动、行选择、可编辑、汇总、插槽与工具栏等组件级链路。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let ProTable: any

const sleep = (ms = 90) => new Promise((resolve) => setTimeout(resolve, ms))

before(async () => {
  vue = await import('vue')
  ProTable = (await import('../index')).default
})

interface MountOptions {
  props?: Record<string, any>
  slots?: Record<string, any>
  attrs?: Record<string, any>
}

function mountTable(options: MountOptions = {}) {
  const { createApp, nextTick, h, defineComponent, ref } = vue
  const root = document.createElement('div')
  document.body.appendChild(root)
  let tableRef: any
  const props = ref({ ...(options.props ?? {}) })
  const slots = options.slots ?? {}
  const attrs = options.attrs ?? {}
  const Wrapper = defineComponent({
    setup() {
      return () => h(ProTable, { ...props.value, ...attrs, ref: (r: any) => (tableRef = r) }, slots)
    },
  })
  const app = createApp(Wrapper)
  app.config.warnHandler = () => {}
  app.mount(root)
  return {
    root,
    app,
    props,
    get api() {
      return tableRef
    },
    get inner() {
      return tableRef?.rootRef ? tableRef : undefined
    },
    async settle(times = 4, waitMs = 0) {
      if (waitMs) await sleep(waitMs)
      for (let i = 0; i < times; i++) {
        await nextTick()
        flushFrames(2)
      }
      await nextTick()
    },
    async update(patch: Record<string, any>, waitMs = 0) {
      props.value = { ...props.value, ...patch }
      await this.settle(5, waitMs)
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

const BASE_COLUMNS = [
  { title: 'ID', dataIndex: 'id', key: 'id', valueType: 'digit' },
  { title: '名称', dataIndex: 'name', key: 'name' },
  { title: '状态', dataIndex: 'status', key: 'status' },
]

const BASE_DATA = [
  { id: 1, name: 'Alice', status: 'open' },
  { id: 2, name: 'Bob', status: 'closed' },
  { id: 3, name: 'Carol', status: 'open' },
]

const baseProps = () => ({
  columns: BASE_COLUMNS,
  dataSource: BASE_DATA,
  pagination: false,
  options: false,
  search: false,
  virtual: false,
})

describe('ProTable 组件级集成测试', () => {
  describe('挂载 / 渲染 / 插槽', () => {
    it('真实挂载并渲染列头与数据行', async () => {
      const t = mountTable({ props: baseProps() })
      await t.settle()
      assert.ok(t.api, '应能获取 ProTable expose 实例')
      assert.ok(t.root.textContent?.includes('Alice'))
      assert.ok(t.root.textContent?.includes('Bob'))
      assert.ok(t.root.textContent?.includes('Carol'))
      assert.ok(t.root.textContent?.includes('名称'))
      t.unmount()
    })

    it('title / subTitle / footer 渲染', async () => {
      const t = mountTable({
        props: { ...baseProps(), title: '用户列表', subTitle: '总计 3 条', footer: '表格底部' },
      })
      await t.settle()
      assert.ok(t.root.textContent?.includes('用户列表'))
      assert.ok(t.root.textContent?.includes('总计 3 条'))
      assert.ok(t.root.textContent?.includes('表格底部'))
      t.unmount()
    })

    it('bodyCell / headerCell / emptyText 插槽生效', async () => {
      const t = mountTable({
        props: { ...baseProps(), dataSource: [] },
        slots: {
          headerCell: ({ title }: any) => `H:${title}`,
          emptyText: () => vue.h('span', { class: 'my-empty' }, '暂无记录'),
        },
      })
      await t.settle()
      assert.ok(t.query('.my-empty')?.textContent?.includes('暂无记录'))
      assert.ok(t.root.textContent?.includes('H:ID'))
      t.unmount()

      const t2 = mountTable({
        props: baseProps(),
        slots: {
          bodyCell: ({ text, column }: any) =>
            column.key === 'name' ? vue.h('b', { class: 'name-slot' }, `★${text}`) : text,
        },
      })
      await t2.settle()
      const cells = t2.queryAll('.name-slot')
      assert.equal(cells.length, 3)
      assert.equal(cells[0]?.textContent, '★Alice')
      t2.unmount()
    })

    it('ProTable 附属静态成员与导出符号完整', async () => {
      const mod = (await import('../index')) as any
      assert.equal(typeof mod.ProTable.install, 'function')
      assert.equal(typeof mod.ProTableColumn, 'object')
      assert.equal(typeof mod.ProTableColumnGroup, 'object')
      assert.equal(typeof mod.ProTableSummaryRow, 'object')
      assert.equal(typeof mod.ProTableSummaryCell, 'object')
      assert.equal(typeof mod.createProTableValidator, 'function')
      assert.ok(mod.SELECTION_ALL && mod.SELECTION_INVERT && mod.SELECTION_NONE)
    })
  })

  describe('expose API', () => {
    it('暴露全部数据/选中/滚动/编辑方法', async () => {
      const t = mountTable({ props: baseProps() })
      await t.settle()
      const expected = [
        'reload',
        'reset',
        'clearDataSource',
        'getSearchParams',
        'formSearchSubmit',
        'calcTableHeight',
        'cleanSelected',
        'setSelectedRowKeys',
        'scrollTo',
        'startEdit',
        'stopEdit',
        'startEditRow',
        'stopEditRow',
        'saveEdit',
        'saveEditRow',
        'validateEdit',
        'validateAll',
        'clearValidate',
        'getEditData',
        'clearEdit',
        'addEditRow',
        'removeEditRow',
      ]
      for (const key of expected) {
        assert.equal(typeof t.api[key], 'function', `expose.${key} 应为函数`)
      }
      for (const key of [
        'scrollLeft',
        'scrollTop',
        'bodyRef',
        'rootRef',
        'paginationRef',
        'formAction',
      ]) {
        assert.ok(key in t.api, `expose.${key} 应存在`)
      }
      t.unmount()
    })

    it('clearDataSource 清空数据', async () => {
      const t = mountTable({ props: baseProps() })
      await t.settle()
      assert.ok(t.root.textContent?.includes('Alice'))
      t.api.clearDataSource()
      await t.settle()
      assert.ok(!t.root.textContent?.includes('Alice'))
      t.unmount()
    })
  })

  describe('request / 请求生命周期', () => {
    const waitRequest = async (t: ReturnType<typeof mountTable>, ms = 160) => {
      await t.settle(5, ms)
    }

    it('首次请求携带 params 并渲染响应数据', async () => {
      const calls: any[] = []
      const request = async (params: any) => {
        calls.push(params)
        return { data: BASE_DATA, total: 3, success: true }
      }
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          request,
          params: { group: 'dev' },
          pagination: {},
          options: false,
          search: false,
        },
      })
      await waitRequest(t)
      assert.equal(calls.length, 1)
      assert.equal(calls[0]?.group, 'dev')
      assert.ok(t.root.textContent?.includes('Alice'))
      const searchParams = t.api.getSearchParams()
      assert.equal(searchParams.params.current, 1)
      assert.equal(searchParams.params.pageSize, 10)
      t.unmount()
    })

    it('reload 重新发起请求，params 更新触发自动重请求', async () => {
      let n = 0
      const seen: any[] = []
      const request = async (params: any) => {
        seen.push({ ...params, seq: ++n })
        return { data: [{ id: n, name: `Row${n}`, status: 'open' }], total: 1, success: true }
      }
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          request,
          params: { q: 'a' },
          pagination: false,
          options: false,
          search: false,
        },
      })
      await waitRequest(t)
      assert.ok(t.root.textContent?.includes('Row1'))

      await t.api.reload()
      await waitRequest(t)
      assert.ok(t.root.textContent?.includes('Row2'))

      await t.update({ params: { q: 'b' } }, 160)
      assert.equal(seen.length, 3)
      assert.equal(seen[2]?.q, 'b')
      t.unmount()
    })

    it('onLoad / onLoadingChange 与 success=false 分支', async () => {
      let loaded = 0
      const loadingStates: boolean[] = []
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          request: async () => ({ data: BASE_DATA, total: 3, success: false }),
          pagination: false,
          options: false,
          search: false,
          onLoad: () => loaded++,
          onLoadingChange: (v: boolean) => loadingStates.push(v),
        },
      })
      await waitRequest(t)
      assert.equal(loaded, 0, 'success=false 不应触发 onLoad')
      assert.ok(!t.root.textContent?.includes('Alice'))
      assert.ok(loadingStates.includes(true) && loadingStates.includes(false))
      t.unmount()
    })

    it('onRequestError 捕获请求异常', async () => {
      let captured: Error | undefined
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          request: async () => {
            throw new Error('network down')
          },
          pagination: false,
          options: false,
          search: false,
          onRequestError: (err: Error) => (captured = err),
        },
      })
      await waitRequest(t)
      assert.equal(captured?.message, 'network down')
      t.unmount()
    })

    it('manual 模式不自动请求，reload 后手动触发', async () => {
      let count = 0
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          request: async () => {
            count++
            return { data: BASE_DATA, total: 3, success: true }
          },
          manual: true,
          pagination: false,
          options: false,
          search: false,
        },
      })
      await waitRequest(t, 120)
      assert.equal(count, 0, 'manual 模式不应自动请求')
      await t.api.reload()
      await waitRequest(t)
      assert.equal(count, 1)
      assert.ok(t.root.textContent?.includes('Alice'))
      t.unmount()
    })
  })

  describe('行选择与 Alert', () => {
    it('rowSelection.onChange / onUpdate:selectedRowKeys 与 setSelectedRowKeys / cleanSelected', async () => {
      const changes: any[] = []
      const updates: any[] = []
      const t = mountTable({
        props: {
          ...baseProps(),
          rowSelection: {
            onChange: (keys: any[], rows: any[]) => changes.push({ keys, rows }),
          },
          'onUpdate:selectedRowKeys': (keys: any[], rows: any[]) => updates.push({ keys, rows }),
        },
      })
      await t.settle()

      t.api.setSelectedRowKeys([1], [BASE_DATA[0]])
      await t.settle()
      assert.equal(changes.at(-1)?.keys.length, 1)
      assert.equal(changes.at(-1)?.rows[0]?.name, 'Alice')
      assert.equal(updates.at(-1)?.keys[0], 1)
      assert.ok(t.root.textContent?.includes('已选择'), '应展示 Alert 选中提示')

      t.api.setSelectedRowKeys([2, 3])
      await t.settle()
      assert.deepEqual(changes.at(-1)?.keys, [2, 3], 'setSelectedRowKeys 应为覆盖式设置')

      t.api.cleanSelected([1])
      await t.settle()
      assert.deepEqual(changes.at(-1)?.keys, [2, 3])

      t.api.cleanSelected()
      await t.settle()
      assert.deepEqual(changes.at(-1)?.keys, [])
      t.unmount()
    })

    it('selectedRowKeys 受控模式与 preserveSelectedRowKeys', async () => {
      const t = mountTable({
        props: {
          ...baseProps(),
          rowSelection: { selectedRowKeys: [99] },
          selectedRowKeys: [99],
        },
      })
      await t.settle()
      assert.ok(t.root.textContent?.includes('已选择'))
      await t.update({ dataSource: [{ id: 100, name: 'New', status: 'open' }] })
      assert.ok(t.root.textContent?.includes('已选择'), '跨页保留选中 key')
      t.unmount()
    })
  })

  describe('可编辑集成', () => {
    const editableProps = () => ({
      ...baseProps(),
      editable: {
        type: 'cell' as const,
        onSave: async () => true,
      },
    })

    it('startEdit / stopEdit / getEditData / clearEdit', async () => {
      const t = mountTable({ props: editableProps() })
      await t.settle()
      assert.ok(typeof t.api.startEdit === 'function')
      t.api.startEdit(1, 'name')
      await t.settle()
      const editData = t.api.getEditData?.()
      assert.ok(editData !== undefined)
      t.api.stopEdit?.(1, 'name')
      await t.settle()
      t.api.clearEdit?.()
      await t.settle()
      t.unmount()
    })

    it('addEditRow / removeEditRow 改变表格数据', async () => {
      const t = mountTable({ props: editableProps() })
      await t.settle()
      t.api.addEditRow?.({ id: 4, name: 'Dave', status: 'open' }, 'top')
      await t.settle()
      assert.ok(t.root.textContent?.includes('Dave'))
      t.api.removeEditRow?.(4)
      await t.settle()
      assert.ok(!t.root.textContent?.includes('Dave'))
      t.unmount()
    })

    it('validateAll / clearValidate 可安全调用', async () => {
      const t = mountTable({
        props: {
          ...baseProps(),
          editable: {
            type: 'cell',
            onSave: async () => true,
          },
        },
      })
      await t.settle()
      const result = await t.api.validateAll()
      assert.ok(result === undefined || Array.isArray(result) || typeof result === 'object')
      t.api.clearValidate()
      await t.settle()
      t.unmount()
    })
  })

  describe('汇总 / 列状态 / 虚拟', () => {
    it('summary 汇总配置渲染', async () => {
      const t = mountTable({
        props: {
          ...baseProps(),
          summary: {
            cells: [{ dataIndex: 'id', method: 'sum' }],
          },
        },
      })
      await t.settle()
      assert.ok(t.root.textContent?.includes('汇总') || t.root.textContent?.includes('6'))
      t.unmount()
    })

    it('columnsState 隐藏指定列', async () => {
      const t = mountTable({
        props: {
          ...baseProps(),
          columnsState: {
            value: { name: { show: false } },
          },
        },
      })
      await t.settle()
      assert.ok(!t.root.textContent?.includes('名称'), 'name 列应被隐藏')
      assert.ok(!t.root.textContent?.includes('Alice'), '隐藏列的数据不应渲染')
      assert.ok(t.root.textContent?.includes('ID'), '其他列应正常渲染')
      t.unmount()
    })

    it('scrollTo 调用不抛错并更新滚动状态', async () => {
      const t = mountTable({
        props: {
          ...baseProps(),
          dataSource: Array.from({ length: 40 }, (_, i) => ({
            id: i + 1,
            name: `Name${i + 1}`,
            status: 'open',
          })),
          height: 200,
          virtual: true,
          rowHeight: 40,
        },
      })
      await t.settle()
      t.api.scrollTo({ top: 400 }, 'auto')
      await t.settle(6, 40)
      assert.ok(t.api.scrollTop !== undefined)
      t.unmount()
    })
  })

  describe('查询表单联动', () => {
    it('search 配置 + formSearchSubmit + getSearchParams', async () => {
      const calls: any[] = []
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          request: async (params: any) => {
            calls.push(params)
            return { data: BASE_DATA, total: 3, success: true }
          },
          search: {
            items: [{ name: 'name', label: '名称', fieldType: 'text' }],
          },
          options: false,
          pagination: false,
        },
      })
      await waitForm(t)
      assert.ok(calls.length >= 1)
      assert.ok(t.api.formAction, '查询表单 action 应已初始化')
      t.api.formAction.setFieldsValue({ name: 'Alice' })
      await t.settle(3)
      t.api.formSearchSubmit()
      await t.settle(6, 180)
      assert.ok(
        calls.some((c) => c.name === 'Alice'),
        'formSearchSubmit 应把表单值带入 request 参数',
      )
      t.unmount()
    })

    it('getSearchParams 含 props.params 且外部静态参数优先', async () => {
      const calls: any[] = []
      let exportedActionsRef: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          params: { tenantId: 'T1', name: 'static-name' },
          request: async (params: any) => {
            calls.push(params)
            return { data: BASE_DATA, total: 3, success: true }
          },
          options: false,
          pagination: false,
        },
        slots: {
          toolbarActions: ({ actionsRef }: any) => {
            exportedActionsRef = actionsRef
            return null
          },
        },
      })
      await t.settle(5, 120)
      const sp = t.api.getSearchParams()
      assert.equal(sp.params.tenantId, 'T1')
      assert.equal(sp.params.name, 'static-name')
      assert.ok(calls.some((c) => c.tenantId === 'T1' && c.name === 'static-name'))

      // 动态参数与外部静态参数同名冲突时，外部静态参数应优先
      assert.ok(exportedActionsRef, '工具栏插槽应导出 actionsRef')
      exportedActionsRef.setParams('name', 'dynamic')
      await t.settle(3)
      const conflictParams = t.api.getSearchParams().params
      assert.equal(conflictParams.name, 'static-name', '外部静态参数 name 应优先于动态参数')
      assert.equal(conflictParams.tenantId, 'T1')
      t.unmount()
    })

    it('setParams 后未发请求即可从 getSearchParams 读到最新值', async () => {
      const calls: any[] = []
      let exportedActionsRef: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          manual: true,
          request: async (params: any) => {
            calls.push(params)
            return { data: BASE_DATA, total: 3, success: true }
          },
          options: false,
          pagination: false,
        },
        slots: {
          toolbarActions: ({ actionsRef }: any) => {
            exportedActionsRef = actionsRef
            return null
          },
        },
      })
      assert.deepEqual(t.api.getSearchParams().params, {})
      // 通过工具栏插槽的 actionsRef.setParams 写入，验证未等请求即可实时派生最新值
      assert.ok(exportedActionsRef, '工具栏插槽应导出 actionsRef')
      exportedActionsRef.setParams('status', 'OPEN')
      assert.equal(t.api.getSearchParams().params.status, 'OPEN')
      // 等待超过 fetchListDebounce 防抖窗口（debounceTime || 30ms），避免假阳性
      await t.settle(3, 120)
      assert.equal(calls.length, 0, 'manual 模式下 setParams 不应触发请求')
      t.unmount()
    })

    it('工具栏插槽 searchParams 为已解包对象', async () => {
      let slotArg: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: false,
          pagination: false,
        },
        slots: {
          toolbarActions: (arg: any) => {
            slotArg = arg
            return null
          },
        },
      })
      await t.settle(3)
      assert.ok(slotArg.searchParams, '插槽应提供 searchParams')
      assert.equal(slotArg.searchParams.value, undefined, '不应再是 Ref')
      assert.equal(typeof slotArg.searchParams.params, 'object')
      t.unmount()
    })
  })

  describe('工具栏导出', () => {
    it('options.export 开启后渲染导出按钮，关闭时不渲染', async () => {
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: {
            export: true,
            reload: false,
            density: false,
            setting: false,
            fullScreen: false,
          },
          pagination: false,
        },
      })
      await t.settle(3)
      const items = t.queryAll('[class*="toolbar-actions-item"]')
      assert.equal(items.length, 1, '应渲染导出按钮')
      const t2 = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: {
            export: false,
            reload: false,
            density: false,
            setting: false,
            fullScreen: false,
          },
          pagination: false,
        },
      })
      await t2.settle(3)
      assert.equal(t2.queryAll('[class*="toolbar-actions-item"]').length, 0)
      t.unmount()
      t2.unmount()
    })

    it('exportData 导出当前 dataSource 的 CSV 并透传查询参数给 handler', async () => {
      let context: any
      let payload: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          params: { tenantId: 'T1' },
          request: async () => ({ data: BASE_DATA, total: BASE_DATA.length, success: true }),
          options: {
            export: {
              handler: (p: any, c: any) => {
                payload = p
                context = c
                return false
              },
            },
          },
          pagination: false,
        },
      })
      await t.settle(5, 120)
      t.api.exportData({ fileName: 'report' })
      assert.equal(payload.fileName, 'report')
      assert.deepEqual(payload.headers, ['ID', '名称', '状态'])
      assert.deepEqual(payload.rows, [
        [1, 'Alice', 'open'],
        [2, 'Bob', 'closed'],
        [3, 'Carol', 'open'],
      ])
      assert.equal(context.params.tenantId, 'T1')
      assert.equal(context.searchParams.tenantId, 'T1')
      assert.ok(Array.isArray(context.dataSource))
      assert.ok(Array.isArray(context.selectedRows))
      t.unmount()
    })

    it('options.export.onClick 覆盖点击并透传事件与查询参数', async () => {
      let called = 0
      let ctx: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          params: { dept: 'ops' },
          options: {
            export: {
              onClick: (context: any) => {
                called += 1
                ctx = context
              },
            },
            reload: false,
            density: false,
            setting: false,
            fullScreen: false,
          },
          pagination: false,
        },
      })
      await t.settle(3)
      const btn = t.query('[class*="toolbar-actions-item"] .anticon-download')
      assert.ok(btn, '导出图标应存在')
      ;(btn as Element).dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await t.settle(2)
      assert.equal(called, 1)
      assert.ok(ctx.event instanceof MouseEvent)
      assert.equal(ctx.searchParams.dept, 'ops')
      t.unmount()
    })

    it('options.export.loading 显式为 true 时驱动按钮 spin 并拦截重复点击', async () => {
      let called = 0
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: {
            export: {
              loading: true,
              onClick: () => {
                called += 1
              },
            },
            reload: false,
            density: false,
            setting: false,
            fullScreen: false,
          },
          pagination: false,
        },
      })
      await t.settle(3)
      const btn = t.query('[class*="toolbar-actions-item"] .anticon-download')
      assert.ok(btn?.classList.contains('anticon-spin'), 'loading=true 时图标应有 spin 类')
      ;(btn as Element).dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await t.settle(2)
      assert.equal(called, 0, '外部 loading=true 时应拦截点击')
      // 切换到 loading: false
      await t.update({
        options: {
          export: {
            loading: false,
            onClick: () => {
              called += 1
            },
          },
          reload: false,
          density: false,
          setting: false,
          fullScreen: false,
        },
      })
      const btn2 = t.query('[class*="toolbar-actions-item"] .anticon-download')
      assert.ok(
        btn2 && !btn2.classList.contains('anticon-spin'),
        'loading=false 时图标不应有 spin 类',
      )
      ;(btn2 as Element).dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await t.settle(2)
      assert.equal(called, 1, 'loading=false 时点击应正常触发')
      t.unmount()
    })
  })

  describe('虚拟滚动默认行为', () => {
    const manyRows = Array.from({ length: 500 }, (_, i) => ({
      id: i + 1,
      name: `N${i + 1}`,
      status: 'open',
    }))

    it('提供高度来源时默认开启虚拟滚动，只挂载可视窗口', async () => {
      for (const extra of [{ maxHeight: 400 }, { height: 400 }, { scroll: { y: 400 } }]) {
        const t = mountTable({
          props: { ...baseProps(), virtual: undefined, dataSource: manyRows, ...extra },
        })
        await t.settle()
        assert.ok(
          t.queryAll('[class*="-cell"]').length < 100,
          `${JSON.stringify(extra)} 有高度时应默认虚拟滚动，仅渲染窗口单元格`,
        )
        t.unmount()
      }
    })

    it('virtual=false 显式关闭虚拟滚动，全量挂载', async () => {
      const t = mountTable({
        props: { ...baseProps(), virtual: false, dataSource: manyRows, maxHeight: 400 },
      })
      await t.settle()
      assert.ok(t.queryAll('[class*="-cell"]').length > 1000, 'virtual=false 时应全量渲染 500 行')
      t.unmount()
    })

    it('无高度来源时全量渲染', async () => {
      const t = mountTable({
        props: { ...baseProps(), virtual: undefined, dataSource: manyRows },
      })
      await t.settle()
      assert.ok(t.queryAll('[class*="-cell"]').length > 1000, '无高度来源时应全量渲染')
      t.unmount()
    })
  })
})

async function waitForm(t: ReturnType<typeof mountTable>) {
  await t.settle(6, 180)
}
