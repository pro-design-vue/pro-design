/**
 * 零测试组件的真实挂载行为基线（覆盖 button / counter / spinner / slot / config-provider）。
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { installPerfEnv } from '../table/__tests__/perf/perf-env'

installPerfEnv()

function mount(
  vue: any,
  component: any,
  props: Record<string, any> = {},
  slots: Record<string, any> = {},
) {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const app = vue.createApp({
    render: () => vue.h(component, props, slots),
  })
  app.mount(root)
  return {
    root,
    unmount: () => {
      app.unmount()
      root.remove()
    },
  }
}

describe('轻组件真实挂载行为', () => {
  it('ProButton 定义暴露标准 props 与默认 htmlType', async () => {
    const { ProButton } = await import('../button')
    assert.ok(ProButton.props)
    assert.equal((ProButton.props as any).htmlType.default, 'button')
    assert.ok((ProButton.props as any).accessCode)
  })

  it('ProCounter 按 startVal / prefix / suffix 格式化输出', async () => {
    const { ProCounter } = await import('../counter')
    const vue = await import('vue')
    const instance = mount(vue, ProCounter, {
      autoplay: false,
      startVal: 1234,
      prefix: '$',
      suffix: '元',
      separator: ',',
    })
    await vue.nextTick()
    assert.ok(instance.root.textContent?.includes('$1,234元'))
    instance.unmount()
  })

  it('ProSpinner 在 spinning 为 true 时渲染加载态', async () => {
    const { ProSpinner } = await import('../spinner')
    const vue = await import('vue')
    const instance = mount(vue, ProSpinner, { spinning: true, minLoadingTime: 0 })
    await vue.nextTick()
    assert.ok(instance.root.querySelector('.pro-spinner, [class*="spinner"]'))
    instance.unmount()
  })

  it('ProSlot 透传默认插槽内容', async () => {
    const { ProSlot } = await import('../slot')
    const vue = await import('vue')
    const instance = mount(vue, ProSlot, {}, { default: () => vue.h('span', 'slot-content') })
    await vue.nextTick()
    assert.ok(instance.root.textContent?.includes('slot-content'))
    instance.unmount()
  })

  it('ProConfigProvider 的 provide 链路正确下发全局 table 配置', async () => {
    const vue = await import('vue')
    const { useProConfigInject, useProConfigProvide } = await import('../config-provider')
    let observed: any
    const Probe = vue.defineComponent({
      setup() {
        observed = useProConfigInject()
        return () => vue.h('div', 'probe')
      },
    })
    const Parent = vue.defineComponent({
      setup() {
        useProConfigProvide({
          table: vue.computed(() => ({ sticky: false })),
          dark: vue.computed(() => false),
        } as any)
        return () => vue.h(Probe)
      },
    })
    const instance = mount(vue, Parent)
    assert.equal(observed.table.value.sticky, false)
    instance.unmount()
  })
})
