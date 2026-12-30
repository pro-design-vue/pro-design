/**
 * ProForm 组件级渲染性能基准。
 *
 * 与 form-core.perf.test.ts（纯逻辑）互补：基于真实挂载的 ProForm 测量首屏、
 * 单字段输入、联动切换、长列表操作的渲染成本，并用调用计数断言「改一个字段
 * 只重渲染该字段」的 O(1) 不变量，拦截函数式 props / renderFormItem 误触发全表重绘。
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { assertWithinBudget, bench, createCounter } from '../../../table/__tests__/perf/bench'
import { installFormEnv } from '../harness'

installFormEnv()

type Runtime = Awaited<ReturnType<typeof loadRuntime>>

async function loadRuntime() {
  const { createApp, h, nextTick } = await import('vue')
  const { default: ProForm } = await import('../../src/Form')
  return { createApp, h, nextTick, ProForm }
}

function mountSync(rt: Runtime, props: Record<string, any>) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = rt.createApp({
    render: () => rt.h(rt.ProForm, { ...props, submitter: false }),
  })
  app.mount(host)
  return {
    app,
    host,
    dispose() {
      app.unmount()
      host.remove()
    },
  }
}

function makeItems(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    name: `field${index}`,
    title: `字段${index}`,
    key: `field${index}`,
  }))
}

test('ProForm 首屏挂载：字段数与耗时近似线性', async () => {
  const rt = await loadRuntime()
  for (const count of [50, 200, 500]) {
    const items = makeItems(count)
    const result = bench(
      `挂载 ${count} 字段`,
      () => {
        const mounted = mountSync(rt, { items })
        const inputs = mounted.host.querySelectorAll('input.ant-input').length
        mounted.dispose()
        return inputs
      },
      { warmup: 1, runs: 3 },
    )
    assert.equal(result.last, count, `${count} 字段应全部渲染`)
    assertWithinBudget('form-render-mount', result, count * 12, `${count} 字段`)
  }
})

test('ProForm 单字段输入：重渲染次数与总字段数无关', async () => {
  const rt = await loadRuntime()
  for (const count of [200, 500, 1000]) {
    const counter = createCounter()
    const items = makeItems(count).map((item) => ({
      ...item,
      renderFormItem: ({ defaultDom }: any) => {
        counter.hit(item.name)
        return defaultDom
      },
    }))
    const mounted = mountSync(rt, { items, initialValues: { field7: 1 } })
    try {
      counter.reset()
      const input = mounted.host.querySelectorAll('input.ant-input')[7] as HTMLInputElement
      input.value = '2'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await rt.nextTick()
      const renders = counter.snapshot()
      assert.equal(renders.field7, 1, '改一个字段只应重渲染该字段')
      assert.equal(
        Object.keys(renders).length,
        1,
        `${count} 字段下不应波及其他字段（实际重渲染 ${Object.keys(renders).length} 个）`,
      )

      const update = bench(
        `${count} 字段改一个值`,
        () => {
          input.value = String(Math.random())
          input.dispatchEvent(new Event('input', { bubbles: true }))
        },
        { warmup: 1, runs: 3 },
      )
      assertWithinBudget('form-render-input', update, 10, `${count} 字段`)
      await rt.nextTick()
    } finally {
      mounted.dispose()
    }
  }
})

test('ProForm 联动切换：隐藏一批字段的 DOM 更新成本', async () => {
  const rt = await loadRuntime()
  const items = [
    {
      name: 'source',
      title: '来源',
      key: 'source',
      linkage: {
        hidden: (v: string) =>
          v === 'hide' ? Array.from({ length: 200 }, (_, i) => `target${i}`) : [],
      },
    },
    ...Array.from({ length: 200 }, (_, i) => ({
      name: `target${i}`,
      title: `T${i}`,
      key: `target${i}`,
    })),
  ]
  const mounted = mountSync(rt, { items, initialValues: { source: 'show' } })
  try {
    const input = mounted.host.querySelectorAll('input.ant-input')[0] as HTMLInputElement
    const change = (v: string) => {
      input.value = v
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    change('hide')
    await rt.nextTick()
    assert.equal(mounted.host.querySelectorAll('input.ant-input').length, 1)

    const update = bench(
      '隐藏 200 个目标字段',
      () => {
        change('show')
        change('hide')
      },
      { warmup: 1, runs: 3 },
    )
    assertWithinBudget('form-render-linkage', update, 80, '200 目标字段')
    await rt.nextTick()
  } finally {
    mounted.dispose()
  }
})

test('ProForm FormList 100 行增删成本', async () => {
  const rt = await loadRuntime()
  const items = [
    {
      name: 'users',
      fieldType: 'formList',
      initialValue: Array.from({ length: 100 }, (_, i) => ({ name: `u${i}` })),
      children: [{ name: 'name', title: '姓名' }],
      fieldProps: { creatorButtonProps: { creatorButtonText: '添加一行' } },
    },
  ]
  const mounted = mountSync(rt, { items })
  try {
    assert.equal(mounted.host.querySelectorAll('input.ant-input').length, 100)
    const addButton = Array.from(mounted.host.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('添加一行'),
    ) as HTMLButtonElement
    const add = bench(
      'FormList 100 行新增一行',
      () => {
        addButton.click()
      },
      { warmup: 1, runs: 3 },
    )
    assertWithinBudget('form-render-list', add, 60, '100 行')
    await rt.nextTick()
  } finally {
    mounted.dispose()
  }
})
