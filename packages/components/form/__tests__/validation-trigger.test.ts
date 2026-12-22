import assert from 'node:assert/strict'
import test from 'node:test'

import { installPerfEnv } from '../../table/__tests__/perf/perf-env'

installPerfEnv()

;(globalThis as any).window.matchMedia ??= (query: string) => ({
  matches: false,
  media: query,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
})

/**
 * 复现 ProFormItem 的校验触发链路：组件自身渲染 <Form.Item>，
 * 因此从外层 inject 到的 FormItemContext 是 defaultContext（空函数），
 * 必须调用 <Form.Item> 实例暴露的 onFieldChange 才能触发校验。
 */
test('field change must call the Form.Item instance onFieldChange to trigger validation', async () => {
  const { createApp, defineComponent, h, nextTick, ref } = await import('vue')
  const { Form, FormItem } = await import('ant-design-vue')

  let triggerFromInjectedContext: () => void = () => {}
  let triggerFromFormItemRef: () => void = () => {}

  const Wrapper = defineComponent({
    setup() {
      const formItemRef = ref()
      const injectedContext = Form.useInjectFormItemContext()
      triggerFromInjectedContext = () => injectedContext.onFieldChange()
      triggerFromFormItemRef = () => formItemRef.value?.onFieldChange?.()
      return () =>
        h(
          FormItem,
          {
            ref: formItemRef,
            name: 'hobby',
            rules: [{ required: true, message: '请选择' }],
          },
          { default: () => h('div', 'field') },
        )
    },
  })

  const model = ref({ hobby: [] as string[] })
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({
    setup() {
      return () => h(Form, { model: model.value }, { default: () => h(Wrapper) })
    },
  })
  app.mount(host)
  await nextTick()

  triggerFromInjectedContext()
  await nextTick()
  assert.equal(host.textContent?.includes('请选择'), false, '外层注入的空 context 不应触发校验')

  triggerFromFormItemRef()
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.equal(host.textContent?.includes('请选择'), true, 'Form.Item 实例应触发校验并显示错误')

  app.unmount()
  host.remove()
})
