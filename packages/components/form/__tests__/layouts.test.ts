import assert from 'node:assert/strict'
import test from 'node:test'

import { installFormEnv, mountForm } from './harness'

installFormEnv()

test('FormList 增删与初始值、提交值聚合', async () => {
  const finished: any[] = []
  const form = await mountForm({
    props: {
      items: [
        {
          name: 'users',
          title: '用户',
          fieldType: 'formList',
          initialValue: [{ name: 'Tom' }],
          children: [{ name: 'name', title: '姓名' }],
          fieldProps: { creatorButtonProps: { creatorButtonText: '新增用户' } },
        },
      ],
      onFinish: async (values: any) => finished.push(values),
    },
  })

  try {
    await form.settle()
    assert.equal(form.host.querySelectorAll('input.ant-input').length, 1)
    await form.clickButton('新增用户')
    await form.settle()
    assert.equal(form.host.querySelectorAll('input.ant-input').length, 2)

    const inputs = Array.from(form.host.querySelectorAll('input.ant-input')) as HTMLInputElement[]
    inputs[1]!.value = 'Jerry'
    inputs[1]!.dispatchEvent(new Event('input', { bubbles: true }))
    await form.settle()

    await form.clickButton('提交')
    await form.settle(20)
    assert.deepEqual(finished[0], { users: [{ name: 'Tom' }, { name: 'Jerry' }] })
  } finally {
    form.unmount()
  }
})

test('FormList max 限制新增按钮、min 限制删除图标', async () => {
  const form = await mountForm({
    props: {
      items: [
        {
          name: 'users',
          fieldType: 'formList',
          initialValue: [{ name: 'A' }, { name: 'B' }],
          children: [{ name: 'name' }],
          fieldProps: { min: 2, max: 2 },
        },
      ],
    },
  })

  try {
    await form.settle()
    assert.equal(
      form.host.textContent?.includes('添加一行数据'),
      false,
      '达到 max 时不应显示新增按钮',
    )
    assert.equal(form.host.querySelectorAll('input.ant-input').length, 2)
  } finally {
    form.unmount()
  }
})

test('FormSet 将子项按顺序聚合为数组', async () => {
  const finished: any[] = []
  const form = await mountForm({
    props: {
      items: [
        {
          name: 'range',
          title: '范围',
          fieldType: 'formSet',
          children: [
            { name: 'start', title: '开始' },
            { name: 'end', title: '结束' },
          ],
        },
      ],
      initialValues: { range: ['2026-01-01', '2026-12-31'] },
      onFinish: async (values: any) => finished.push(values),
    },
  })

  try {
    await form.settle()
    assert.equal(form.host.querySelectorAll('input.ant-input').length, 2)
    await form.clickButton('提交')
    await form.settle(20)
    assert.deepEqual(finished[0], { range: ['2026-01-01', '2026-12-31'] })
  } finally {
    form.unmount()
  }
})

test('group 与 divider 按 fieldType 渲染分组标题与分隔线', async () => {
  const form = await mountForm({
    props: {
      items: [
        { fieldType: 'group', title: '基础信息', children: [{ name: 'name', title: '姓名' }] },
        { fieldType: 'divider', title: '补充信息' },
        { name: 'remark', title: '备注' },
      ],
    },
  })

  try {
    await form.settle()
    assert.ok(form.host.textContent?.includes('基础信息'))
    assert.ok(form.host.textContent?.includes('补充信息'))
    assert.equal(form.host.querySelectorAll('input.ant-input').length, 2)
    assert.equal(form.host.querySelectorAll('.ant-divider').length, 1)
  } finally {
    form.unmount()
  }
})

test('items 按 order 权重排序，hidden 项不渲染', async () => {
  const form = await mountForm({
    props: {
      items: [
        { name: 'a', title: 'A', order: 1 },
        { name: 'b', title: 'B', order: 10 },
        { name: 'c', title: 'C', hidden: true },
      ],
    },
  })

  try {
    await form.settle()
    const labels = Array.from(form.host.querySelectorAll('.pro-form-item-title-text')).map(
      (el) => el.textContent,
    )
    assert.deepEqual(labels, ['B', 'A'])
  } finally {
    form.unmount()
  }
})

test('ModalForm 受控 open 与提交成功自动关闭', async () => {
  const openChanges: boolean[] = []
  const finished: any[] = []
  const form = await mountForm({
    props: {
      layoutType: 'ModalForm',
      open: true,
      title: '编辑用户',
      items: [{ name: 'name', title: '姓名' }],
      initialValues: { name: 'Tom' },
      'onUpdate:open': (v: boolean) => openChanges.push(v),
      onFinish: async (values: any) => {
        finished.push(values)
        return true
      },
    },
  })

  try {
    await form.settle()
    assert.ok(document.body.textContent?.includes('编辑用户'))
    assert.equal(document.body.querySelectorAll('input.ant-input').length, 1)
    const confirm = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.replace(/\s+/g, '').includes('确认'),
    ) as HTMLButtonElement
    assert.ok(confirm, 'ModalForm 应渲染确认按钮')
    confirm.click()
    await form.settle(30)
    assert.deepEqual(finished, [{ name: 'Tom' }])
    assert.deepEqual(openChanges, [false], 'onFinish 返回真值应通知关闭浮层')
  } finally {
    form.unmount()
  }
})

test('QueryFilter 折叠与展开', async () => {
  const form = await mountForm({
    props: {
      layoutType: 'QueryFilter',
      defaultCollapsed: true,
      defaultColsNumber: 1,
      items: [
        { name: 'a', title: 'A' },
        { name: 'b', title: 'B' },
        { name: 'c', title: 'C' },
      ],
    },
  })

  try {
    await form.settle()
    const collapsedCount = form.host.querySelectorAll('input.ant-input').length
    assert.equal(collapsedCount, 1, '折叠态只显示指定列数')
    const toggle = form.host.querySelector('.pro-query-filter-collapse-button') as HTMLElement
    assert.ok(toggle, '折叠态应提供展开入口')
    toggle.click()
    await form.settle()
    assert.equal(form.host.querySelectorAll('input.ant-input').length, 3, '展开后应显示所有字段')
  } finally {
    form.unmount()
  }
})

test('StepsForm 分步填写并聚合各步数据提交', async () => {
  const finished: any[] = []
  const form = await mountForm({
    props: {
      layoutType: 'StepForm',
      steps: [{ title: '第一步' }, { title: '第二步' }],
      items: [[{ name: 'name', title: '姓名' }], [{ name: 'age', title: '年龄' }]],
      initialValues: { name: 'Tom', age: 18 },
      onFinish: async (values: any) => {
        finished.push(values)
        return true
      },
    },
  })

  try {
    await form.settle()
    const activeInputs = () =>
      form.host.querySelectorAll('.pro-steps-form-step-active input.ant-input')
    assert.equal(activeInputs().length, 1)
    assert.equal((activeInputs()[0] as HTMLInputElement).value, 'Tom')
    await form.clickButton('下一步')
    await form.settle()
    assert.equal(activeInputs().length, 1)
    assert.equal((activeInputs()[0] as HTMLInputElement).value, '18')
    await form.clickButton('提交')
    await form.settle(30)
    assert.deepEqual(finished[0], { name: 'Tom', age: 18 })
  } finally {
    form.unmount()
  }
})

test('DrawerForm 受控 open 与提交', async () => {
  const finished: any[] = []
  const form = await mountForm({
    props: {
      layoutType: 'DrawerForm',
      open: true,
      title: '抽屉表单',
      items: [{ name: 'name', title: '姓名' }],
      initialValues: { name: 'Tom' },
      onFinish: async (values: any) => {
        finished.push(values)
        return true
      },
    },
  })

  try {
    await form.settle()
    assert.ok(document.body.textContent?.includes('抽屉表单'))
    await form.clickButton('确认')
    await form.settle(30)
    assert.deepEqual(finished, [{ name: 'Tom' }])
  } finally {
    form.unmount()
  }
})

test('linkage.request 与 dependencies 触发远程选项刷新', async () => {
  const requests: any[] = []
  const form = await mountForm({
    props: {
      items: [
        {
          name: 'type',
          title: '类型',
          key: 'type',
          linkage: { request: (v: string) => (v ? ['city'] : []) },
        },
        {
          name: 'city',
          title: '城市',
          key: 'city',
          fieldType: 'select',
          dependencies: ['type'],
          request: async (params: any) => {
            requests.push(params)
            return params.type === 'a'
              ? [{ label: '北京', value: 'bj' }]
              : [{ label: '上海', value: 'sh' }]
          },
        },
      ],
      initialValues: { type: 'a' },
    },
  })

  const openSelect = async () => {
    const selector = form.host.querySelector('.ant-select-selector') as HTMLElement
    selector.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await form.settle()
  }

  try {
    await form.settle(260)
    assert.ok(requests.length >= 1, '初始应请求一次远程选项')
    assert.deepEqual(requests[requests.length - 1], { type: 'a' })
    await openSelect()
    assert.ok(document.body.textContent?.includes('北京'), '应渲染远程选项')

    const typeInput = form.host.querySelectorAll('input.ant-input')[0] as HTMLInputElement
    typeInput.value = 'b'
    typeInput.dispatchEvent(new Event('input', { bubbles: true }))
    await form.settle(260)
    assert.deepEqual(requests[requests.length - 1], { type: 'b' }, '依赖项变化应重新请求')
    await openSelect()
    assert.ok(document.body.textContent?.includes('上海'), '应刷新为新的远程选项')
  } finally {
    form.unmount()
  }
})

test('isKeyPressSubmit 回车触发表单提交', async () => {
  const finished: any[] = []
  const form = await mountForm({
    props: {
      isKeyPressSubmit: true,
      items: [{ name: 'name', title: '姓名' }],
      initialValues: { name: 'Tom' },
      onFinish: async (values: any) => finished.push(values),
    },
  })

  try {
    await form.settle()
    const input = form.host.querySelector('input.ant-input') as HTMLInputElement
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await form.settle(30)
    assert.deepEqual(finished, [{ name: 'Tom' }])
  } finally {
    form.unmount()
  }
})

test('autoFocusFirstInput 自动聚焦第一个可输入字段', async () => {
  const form = await mountForm({
    props: {
      autoFocusFirstInput: true,
      items: [
        { name: 'name', title: '姓名' },
        { name: 'age', title: '年龄' },
      ],
    },
  })

  try {
    await form.settle()
    const inputs = Array.from(form.host.querySelectorAll('input.ant-input'))
    assert.equal(document.activeElement, inputs[0], '应聚焦第一个输入框')
  } finally {
    form.unmount()
  }
})

test('FormList actionRef 支持 get/getList/add/remove/move', async () => {
  let callbackAction: any
  const tagsActionRef: { current?: any } = {}
  const form = await mountForm({
    props: {
      items: [
        {
          name: 'users',
          fieldType: 'formList',
          initialValue: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
          children: [{ name: 'name', title: '姓名' }],
          fieldProps: {
            actionRef: (action: any) => {
              callbackAction = action
            },
          },
        },
        {
          name: 'tags',
          fieldType: 'formList',
          initialValue: [{ name: 'X' }],
          children: [{ name: 'name' }],
          fieldProps: { actionRef: tagsActionRef },
        },
      ],
    },
  })

  try {
    await form.settle()
    assert.ok(callbackAction, '回调形式应注入 action')
    assert.ok(tagsActionRef.current, '对象形式应注入 action')
    assert.deepEqual(callbackAction.getList(), [{ name: 'A' }, { name: 'B' }, { name: 'C' }])
    assert.deepEqual(callbackAction.get(1), { name: 'B' })

    await callbackAction.move(0, 2)
    await form.settle()
    assert.deepEqual(callbackAction.getList(), [{ name: 'B' }, { name: 'C' }, { name: 'A' }])

    await callbackAction.add({ name: 'D' })
    await form.settle()
    assert.deepEqual(callbackAction.getList(), [
      { name: 'B' },
      { name: 'C' },
      { name: 'A' },
      { name: 'D' },
    ])

    await callbackAction.remove([1, 3])
    await form.settle()
    assert.deepEqual(callbackAction.getList(), [{ name: 'B' }, { name: 'A' }])

    assert.equal(await callbackAction.move(0, 9), false, '越界 move 应返回 false')
    assert.deepEqual(tagsActionRef.current.getList(), [{ name: 'X' }], '各列表 action 应相互独立')
  } finally {
    form.unmount()
  }
  assert.equal(tagsActionRef.current, undefined, '卸载后应清理对象引用')
})
