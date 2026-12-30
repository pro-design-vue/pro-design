/**
 * 表单组件级测试基座。
 *
 * 复用表格 perf 的 `installPerfEnv()`：提供 jsdom、.vue 即时编译与手动 rAF 帧队列，
 * 因此无需引入 @vue/test-utils / Vitest，即可挂载真实的 ProForm 进行功能与性能验证。
 *
 * 注意：runtime-dom 在模块加载时捕获 document，调用 `installFormEnv()` 后再动态导入
 * vue / ant-design-vue / ProForm。
 */
import { flushFrames, installPerfEnv } from '../../table/__tests__/perf/perf-env'

export { flushFrames, installPerfEnv }

export function installFormEnv(): void {
  installPerfEnv()
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface MountedFormOptions {
  props?: Record<string, any>
  slots?: Record<string, any>
  /** 挂载到自定义父组件 setup 中（用于 ProConfigProvider 等场景） */
  wrapper?: (renderForm: () => any) => any
}

export interface MountedForm {
  host: HTMLElement
  app: any
  formRef: { value: any }
  nextTick: () => Promise<void>
  settle: (ms?: number) => Promise<void>
  unmount: () => void
  clickButton: (text: string) => Promise<void>
  input: (selector: string, value: string) => Promise<void>
}

export async function mountForm(options: MountedFormOptions = {}): Promise<MountedForm> {
  const { createApp, h, nextTick, ref } = await import('vue')
  const { default: ProForm } = await import('../src/Form')

  const formRef = ref<any>(null)
  const { props = {}, slots = {}, wrapper } = options
  const host = document.createElement('div')
  document.body.appendChild(host)

  const renderForm = () => h(ProForm, { ref: formRef, ...props }, slots)
  const app = createApp({
    setup() {
      return () => (wrapper ? wrapper(renderForm) : renderForm())
    },
  })
  app.mount(host)
  await nextTick()

  const settle = async (ms = 0) => {
    await nextTick()
    if (ms > 0) await wait(ms)
    flushFrames(2)
    await nextTick()
  }

  return {
    host,
    app,
    formRef,
    nextTick,
    settle,
    unmount() {
      app.unmount()
      host.remove()
    },
    async clickButton(text: string) {
      const normalize = (value: string) => value.replace(/\s+/g, '')
      // 浮层类组件（Modal/Drawer）通过 Teleport 挂载到 body，需全局查找
      const buttons = Array.from(document.body.querySelectorAll('button'))
      const target = buttons.find(
        (button) => normalize(button.textContent ?? '') === normalize(text),
      )
      if (!target) throw new Error(`未找到按钮: ${text}`)
      target.click()
      await settle()
    },
    async input(selector: string, value: string) {
      const el = host.querySelector(selector) as HTMLInputElement | null
      if (!el) throw new Error(`未找到输入框: ${selector}`)
      el.value = value
      el.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    },
  }
}
