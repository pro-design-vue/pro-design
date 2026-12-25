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
})
