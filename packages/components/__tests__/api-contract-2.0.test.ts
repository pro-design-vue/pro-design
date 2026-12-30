/**
 * 2.0 API 契约修复基线：覆盖注册名、指令注册、字段注册、浮层事件/expose、表单渲染与透传。
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from '../table/__tests__/perf/perf-env'

installPerfEnv()

async function settle(vue: any, times = 4) {
  for (let i = 0; i < times; i++) {
    await vue.nextTick()
    flushFrames(2)
  }
  await vue.nextTick()
}

function mount(vue: any, component: any, props: Record<string, any> = {}) {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const app = vue.createApp({
    render: () => vue.h(component, props),
  })
  app.mount(root)
  return {
    root,
    app,
    unmount: () => {
      app.unmount()
      root.remove()
    },
  }
}

describe('2.0 API 契约修复', () => {
  it('ProIcon 以 ProIcon 名称全局注册，不再退化为 Icon', async () => {
    const { ProIcon } = await import('../icon')
    const vue = await import('vue')
    const app = vue.createApp({})
    app.use(ProIcon)
    assert.equal(ProIcon.name, 'ProIcon')
    assert.equal(app.component('ProIcon'), ProIcon)
    assert.equal(app.component('Icon'), undefined)
  })

  it('makeInstaller 注册 resize 与 cellResize 指令', async () => {
    const { makeInstaller } = await import('../../pro-design-vue/make-installer')
    const vue = await import('vue')
    const app = vue.createApp({})
    app.use(makeInstaller())
    assert.ok(app._context.directives.resize)
    assert.ok(app._context.directives.cellResize)
  })

  it('ProSpinner 通过 attrs 合并用户 class', async () => {
    const { ProSpinner } = await import('../spinner')
    const vue = await import('vue')
    const instance = mount(vue, ProSpinner, {
      spinning: true,
      minLoadingTime: 0,
      class: 'custom-spinner',
    })
    await vue.nextTick()
    assert.ok(instance.root.querySelector('.custom-spinner'))
    instance.unmount()
  })

  it('ProButton 统一使用 emit 通道且不再声明死 onClick prop', async () => {
    const { ProButton } = await import('../button')
    assert.deepEqual(ProButton.emits, ['confirm', 'click', 'cancel', 'menuClick'])
    assert.equal((ProButton.props as any).onClick, undefined)
    assert.equal((ProButton.props as any).onConfirm, undefined)
  })

  it('registerField 支持覆盖注册，unregisterField 可注销', async () => {
    const vue = await import('vue')
    const { registerField, unregisterField } = await import('../form')
    const { fieldComponentMap } = await import('../form/src/fieldMap')
    const First = { setup: () => () => vue.h('span', 'first') }
    const Second = { setup: () => () => vue.h('span', 'second') }
    registerField('custom-probe', First)
    assert.equal(fieldComponentMap['custom-probe'], First)
    registerField('custom-probe', Second)
    assert.equal(fieldComponentMap['custom-probe'], Second)
    unregisterField('custom-probe')
    assert.equal(fieldComponentMap['custom-probe'], undefined)
  })

  it('FieldSwitch 只读态按选中与否输出关闭/打开文案', async () => {
    const vue = await import('vue')
    const { default: FieldSwitch } = await import('../form/src/fields/FieldSwitch')
    const { useProvideForm } = await import('../form/src/context/FormContext')
    const { useProvideFormList } = await import('../form/src/context/FormListContext')
    const Wrapper = {
      props: ['switchProps'],
      setup() {
        useProvideForm({ customUi: vue.computed(() => true), formData: vue.ref({}) } as any)
        useProvideFormList({
          isList: false,
          fieldKey: 0,
          rowData: vue.computed(() => ({})),
        } as any)
        return () => vue.h(FieldSwitch, (Wrapper as any).currentProps)
      },
    }
    const mountSwitch = (props: Record<string, any>) => {
      ;(Wrapper as any).currentProps = props
      return mount(vue, Wrapper)
    }
    const off = mountSwitch({ readonly: true, value: false })
    const on = mountSwitch({ readonly: true, value: true })
    const custom = mountSwitch({ readonly: true, value: false, unCheckedChildren: '停用' })
    assert.equal(off.root.textContent?.trim(), '关闭')
    assert.equal(on.root.textContent?.trim(), '打开')
    assert.equal(custom.root.textContent?.trim(), '停用')
    off.unmount()
    on.unmount()
    custom.unmount()
  })

  it('ProForm 支持 divider 字段类型', async () => {
    const vue = await import('vue')
    const { ProForm } = await import('../form')
    const instance = mount(vue, ProForm, {
      items: [{ key: 'divider', fieldType: 'divider', title: '分组标题' }],
    })
    await vue.nextTick()
    assert.ok(instance.root.textContent?.includes('分组标题'))
    assert.ok(instance.root.querySelector('.ant-divider'))
    instance.unmount()
  })

  it('ProModal 与 ProDrawer 统一 close/fullScreen 事件并暴露命令式方法', async () => {
    const { ProModal } = await import('../modal')
    const { ProDrawer } = await import('../drawer')
    assert.deepEqual(ProModal.emits, ['close', 'fullScreen', 'update:open'])
    assert.deepEqual(ProDrawer.emits, ['close', 'fullScreen', 'update:open'])

    const vue = await import('vue')
    let closes = 0
    let cancels = 0
    let fullscreens = 0
    const modalRef = vue.ref<any>()
    const modal = mount(vue, ProModal, {
      ref: modalRef,
      open: true,
      title: 'test',
      onClose: () => closes++,
      onCancel: () => cancels++,
      onFullScreen: () => fullscreens++,
    })
    await vue.nextTick()
    assert.equal(typeof modalRef.value?.open, 'function')
    assert.equal(typeof modalRef.value?.close, 'function')
    modalRef.value.toggleFullscreen()
    assert.equal(fullscreens, 1)
    modalRef.value.close()
    assert.equal(closes, 1)
    assert.equal(cancels, 0)
    modal.unmount()

    let drawerCloses = 0
    let drawerFullscreens = 0
    const drawerRef = vue.ref<any>()
    const drawer = mount(vue, ProDrawer, {
      ref: drawerRef,
      open: true,
      title: 'test',
      onClose: () => drawerCloses++,
      onFullScreen: () => drawerFullscreens++,
    })
    await vue.nextTick()
    drawerRef.value.toggleFullscreen()
    assert.equal(drawerFullscreens, 1)
    drawerRef.value.close()
    assert.equal(drawerCloses, 1)
    drawer.unmount()
  })

  it('ProTable 门面声明 data-change 事件', async () => {
    const { ProTable } = await import('../table')
    assert.ok((ProTable.emits as string[]).includes('data-change'))
    assert.ok((ProTable.props as any).onDataChange)
  })

  it('ProTable 选中 API：setSelectedRowKeys 覆盖式、selectRowByClick 收敛进 rowSelection', async () => {
    const { default: ProTable } = await import('../table')
    const vue = await import('vue')
    const changes: any[] = []
    const tableRef = vue.ref<any>()
    const instance = mount(vue, ProTable, {
      ref: tableRef,
      columns: [{ title: 'ID', dataIndex: 'id' }],
      dataSource: [{ id: 1 }, { id: 2 }, { id: 3 }],
      pagination: false,
      options: false,
      search: false,
      virtual: false,
      rowSelection: {
        selectRowByClick: true,
        onChange: (keys: any[]) => changes.push(keys),
      },
    })
    await settle(vue)
    assert.equal(typeof tableRef.value?.setSelectedRowKeys, 'function')
    assert.equal(tableRef.value?.setSelected, undefined, '不再暴露语义模糊的 setSelected')
    assert.equal(
      (ProTable.props as any).selectRowByClick,
      undefined,
      '不再声明顶层 select-row-by-click',
    )

    tableRef.value.setSelectedRowKeys([1, 2])
    await settle(vue)
    assert.deepEqual(changes.at(-1), [1, 2])
    tableRef.value.setSelectedRowKeys([3])
    await settle(vue)
    assert.deepEqual(changes.at(-1), [3], 'setSelectedRowKeys 应覆盖而非追加')

    tableRef.value.cleanSelected()
    await settle(vue)
    const row = instance.root.querySelector('[data-row-key="1"]')
    assert.ok(row, '应渲染行元素')
    row.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
    await settle(vue)
    assert.deepEqual(changes.at(-1), [1], 'rowSelection.selectRowByClick 开启后点击整行可切换选中')
    instance.unmount()
  })

  it('ProPage 未传 heightOffset 时回退全局 page.heightOffset，实例值优先', async () => {
    const vue = await import('vue')
    const { ProPage } = await import('../page')
    const { useProConfigProvide } = await import('../config-provider/src/context')
    const originalGetComputedStyle = globalThis.getComputedStyle
    globalThis.getComputedStyle = ((el: Element) => {
      const orig = originalGetComputedStyle(el)
      return el.classList?.contains('pro-page')
        ? Object.assign(Object.create(orig), { paddingBottom: '0px' })
        : orig
    }) as typeof globalThis.getComputedStyle

    const measure = async (globalOffset: number, instanceOffset?: number) => {
      const Wrapper = {
        setup() {
          useProConfigProvide({
            page: vue.computed(() => ({ autoContentHeight: true, heightOffset: globalOffset })),
          } as any)
          return () =>
            vue.h(ProPage, instanceOffset === undefined ? {} : { heightOffset: instanceOffset })
        },
      }
      const instance = mount(vue, Wrapper)
      await settle(vue)
      const height = (instance.root.querySelector('.pro-page-content') as HTMLElement)?.style.height
      instance.unmount()
      return height
    }

    try {
      assert.equal(await measure(100), `${window.innerHeight - 100}px`)
      assert.equal(await measure(100, 20), `${window.innerHeight - 20}px`)
    } finally {
      globalThis.getComputedStyle = originalGetComputedStyle
    }
  })

  it('ProModalForm / ProDrawerForm 的 v-model:open 在初值 undefined 时仍回写', async () => {
    const vue = await import('vue')
    const { ProModalForm, ProDrawerForm } = await import('../form')
    for (const Component of [ProModalForm, ProDrawerForm]) {
      const open = vue.ref<any>(undefined)
      const root = document.createElement('div')
      document.body.appendChild(root)
      const app = vue.createApp({
        render: () =>
          vue.h(
            Component,
            {
              open: open.value,
              'onUpdate:open': (val: boolean) => {
                open.value = val
              },
            },
            { trigger: () => vue.h('button', 'open') },
          ),
      })
      app.mount(root)
      await settle(vue)
      ;(root.querySelector('button') as HTMLElement).dispatchEvent(
        new window.MouseEvent('click', { bubbles: true }),
      )
      await settle(vue)
      assert.equal(open.value, true, `${Component.name} 应通过 update:open 回写父组件`)
      app.unmount()
      root.remove()
    }
  })

  it('ProModal / ProDrawer 合并用户 class（含数组形式）与 ProModal 保留用户 style', async () => {
    const vue = await import('vue')
    const { ProModal } = await import('../modal')
    const { ProDrawer } = await import('../drawer')
    const modal = mount(vue, ProModal, {
      open: true,
      class: ['custom-a', { 'custom-b': true }],
      style: { color: 'rgb(255, 0, 0)' },
    })
    await settle(vue)
    const modalEl = document.querySelector('.ant-modal') as HTMLElement | null
    assert.ok(modalEl?.classList.contains('custom-a'))
    assert.ok(modalEl?.classList.contains('custom-b'))
    assert.equal(modalEl?.style.color, 'rgb(255, 0, 0)')
    modal.unmount()

    const drawer = mount(vue, ProDrawer, {
      open: true,
      class: ['drawer-a', { 'drawer-b': true }],
    })
    await settle(vue)
    const drawerEl = document.querySelector('.ant-drawer') as HTMLElement | null
    assert.ok(drawerEl?.classList.contains('drawer-a'))
    assert.ok(drawerEl?.classList.contains('drawer-b'))
    drawer.unmount()
  })

  it('ProQueryFilter 默认横向且按容器宽度响应式切换，仅显式 vertical 强制上下', async () => {
    const vue = await import('vue')
    const { ProQueryFilter } = await import('../form')
    const { queryFilterProps } = await import('../form/src/props')

    assert.equal(queryFilterProps().layout.default, undefined)

    let roCallback: ((entries: any[]) => void) | undefined
    const originalRO = window.ResizeObserver
    const originalGlobalRO = globalThis.ResizeObserver
    const MockRO = class {
      constructor(cb: any) {
        roCallback = cb
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as any
    window.ResizeObserver = MockRO
    globalThis.ResizeObserver = MockRO

    try {
      const measure = async (width: number, layout?: string) => {
        const instance = mount(vue, ProQueryFilter, {
          ...(layout ? { layout } : {}),
          items: [{ title: '名称', name: 'name', fieldType: 'text' }],
        })
        await settle(vue)
        roCallback?.([{ contentRect: { width, height: 40 } }])
        await new Promise((resolve) => setTimeout(resolve, 130))
        await settle(vue)
        const el = instance.root.querySelector('.pro-query-filter') as HTMLElement | null
        const className = el?.className || ''
        instance.unmount()
        return className
      }

      assert.match(await measure(1200), /ant-form-horizontal/)
      assert.match(await measure(400), /ant-form-vertical/)
      assert.match(await measure(1200, 'vertical'), /ant-form-vertical/)
    } finally {
      window.ResizeObserver = originalRO
      globalThis.ResizeObserver = originalGlobalRO
    }
  })

  it('全局 form.layout 对 ProForm / ProQueryFilter 生效，实例值优先', async () => {
    const vue = await import('vue')
    const { ProForm, ProQueryFilter } = await import('../form')
    const { useProConfigProvide } = await import('../config-provider/src/context')

    const renderWithConfig = async (formLayout: string, component: any, props: any = {}) => {
      const Wrapper = {
        setup() {
          useProConfigProvide({
            form: vue.computed(() => ({ layout: formLayout })),
          } as any)
          return () => vue.h(component, props)
        },
      }
      const instance = mount(vue, Wrapper)
      await settle(vue)
      const el = instance.root.querySelector('.pro-form') as HTMLElement | null
      const className = el?.className || ''
      instance.unmount()
      return className
    }

    assert.match(await renderWithConfig('horizontal', ProForm), /ant-form-horizontal/)
    assert.match(await renderWithConfig('vertical', ProQueryFilter), /ant-form-vertical/)
    assert.match(
      await renderWithConfig('vertical', ProQueryFilter, { layout: 'horizontal' }),
      /ant-form-horizontal/,
    )
  })

  it('全局 queryFilter.layout 仅影响查询表单，优先级高于 form.layout 且低于实例值', async () => {
    const vue = await import('vue')
    const { ProForm, ProQueryFilter } = await import('../form')
    const { useProConfigProvide } = await import('../config-provider/src/context')

    const renderWithConfig = async (
      config: Record<string, any>,
      component: any,
      props: any = {},
    ) => {
      const Wrapper = {
        setup() {
          useProConfigProvide(
            Object.fromEntries(
              Object.entries(config).map(([key, value]) => [key, vue.computed(() => value)]),
            ) as any,
          )
          return () => vue.h(component, props)
        },
      }
      const instance = mount(vue, Wrapper)
      await settle(vue)
      const el = instance.root.querySelector('.pro-form') as HTMLElement | null
      const className = el?.className || ''
      instance.unmount()
      return className
    }

    assert.match(
      await renderWithConfig(
        { form: { layout: 'vertical' }, queryFilter: { layout: 'horizontal' } },
        ProQueryFilter,
      ),
      /ant-form-horizontal/,
      'queryFilter.layout 应覆盖 form.layout',
    )
    assert.match(
      await renderWithConfig({ queryFilter: { layout: 'vertical' } }, ProForm),
      /ant-form-vertical/,
      'queryFilter.layout 不改变 ProForm 默认布局',
    )
    assert.match(
      await renderWithConfig({ queryFilter: { layout: 'vertical' } }, ProQueryFilter, {
        layout: 'horizontal',
      }),
      /ant-form-horizontal/,
      '实例 layout 应优先于全局 queryFilter.layout',
    )
  })
})
