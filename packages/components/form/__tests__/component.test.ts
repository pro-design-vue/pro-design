import assert from 'node:assert/strict'
import test from 'node:test'

import { installFormEnv, mountForm, wait } from './harness'

installFormEnv()

test('基础渲染、初始值、输入与提交链路', async () => {
  const finished: any[] = []
  const inited: any[] = []
  const form = await mountForm({
    props: {
      items: [
        { name: 'name', title: '姓名', key: 'name' },
        { name: 'age', title: '年龄', key: 'age' },
      ],
      initialValues: { name: 'Tom', age: 18 },
      onInit: (values: any) => inited.push(values),
      onFinish: async (values: any) => finished.push(values),
    },
  })

  try {
    await form.settle()
    assert.equal(inited.length, 1, 'onInit 应触发一次')
    assert.deepEqual(inited[0], { name: 'Tom', age: 18 })
    assert.ok(form.host.textContent?.includes('姓名'))
    assert.equal(form.host.querySelectorAll('input.ant-input').length, 2)

    const inputs = Array.from(form.host.querySelectorAll('input.ant-input')) as HTMLInputElement[]
    inputs[0]!.value = 'Jerry'
    inputs[0]!.dispatchEvent(new Event('input', { bubbles: true }))
    await form.settle()

    await form.clickButton('提交')
    await form.settle(10)
    assert.equal(finished.length, 1)
    assert.deepEqual(finished[0], { name: 'Jerry', age: 18 })
  } finally {
    form.unmount()
  }
})

test('提交时应用 transform、omitNil 与 convertValue 回显', async () => {
  const finished: any[] = []
  const form = await mountForm({
    props: {
      items: [
        {
          name: 'name',
          title: '姓名',
          convertValue: (v: string) => v.toUpperCase(),
          transform: (v: string) => v.trim(),
        },
        { name: 'empty' },
      ],
      initialValues: { name: ' tom ', empty: undefined },
      omitNil: true,
      onFinish: async (values: any) => finished.push(values),
    },
  })

  try {
    await form.settle()
    assert.equal(form.formRef.value.getFieldValue('name'), ' TOM ')
    await form.clickButton('提交')
    await form.settle(10)
    assert.deepEqual(finished[0], { name: 'TOM' }, 'transform 与 omitNil 应生效')
  } finally {
    form.unmount()
  }
})

test('必填校验失败阻止提交并触发 onFinishFailed，修复后提交成功', async () => {
  const finished: any[] = []
  const failed: any[] = []
  const form = await mountForm({
    props: {
      items: [{ name: 'name', title: '姓名', rules: [{ required: true, message: '请输入姓名' }] }],
      onFinish: async (values: any) => finished.push(values),
      onFinishFailed: (error: any) => failed.push(error),
    },
  })

  try {
    await form.settle()
    await form.clickButton('提交')
    await form.settle(30)
    assert.equal(finished.length, 0, '校验失败不应提交')
    assert.equal(failed.length, 1)
    assert.ok(form.host.textContent?.includes('请输入姓名'))

    const input = form.host.querySelector('input.ant-input') as HTMLInputElement
    input.value = 'Tom'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await form.settle()
    await form.clickButton('提交')
    await form.settle(10)
    assert.equal(finished.length, 1)
    assert.deepEqual(finished[0], { name: 'Tom' })
  } finally {
    form.unmount()
  }
})

test('onValuesChange 防抖与 expose 方法在组件上可用', async () => {
  const changes: any[] = []
  const form = await mountForm({
    props: {
      items: [
        { name: 'name', title: '姓名' },
        { name: 'age', title: '年龄' },
      ],
      initialValues: { name: 'Tom', age: 18 },
      onValuesChange: (changedValues: any, values: any) => changes.push([changedValues, values]),
    },
  })

  try {
    await form.settle()
    assert.equal(changes.length, 0, '初始化不应触发 onValuesChange')

    const input = form.host.querySelector('input.ant-input') as HTMLInputElement
    input.value = 'A'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.value = 'AB'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await form.settle(260)
    assert.equal(changes.length, 1, '连续输入应合并为一次防抖回调')
    assert.deepEqual(changes[0], [{ name: 'AB' }, { name: 'AB', age: 18 }], '仅返回变更字段')

    form.formRef.value.setFieldValue('name', 'Jerry')
    assert.equal(form.formRef.value.getFieldValue('name'), 'Jerry')
    assert.equal(form.formRef.value.getFieldFormatValue('name'), 'Jerry')
    await form.clickButton('重置')
    await form.settle(20)
    assert.equal(form.formRef.value.getFieldValue('name'), 'Tom')
  } finally {
    form.unmount()
  }
})

test('linkage hidden / disabled / clear 四类联动生效', async () => {
  const form = await mountForm({
    props: {
      items: [
        {
          name: 'type',
          title: '类型',
          key: 'type',
          linkage: {
            hidden: (v: string) => (v === 'a' ? ['secret'] : []),
            disabled: (v: string) => (v === 'b' ? ['name'] : []),
            clear: (v: string) => (v === 'c' ? ['name'] : []),
          },
        },
        { name: 'secret', title: '密钥', key: 'secret' },
        { name: 'name', title: '名称', key: 'name' },
      ],
      initialValues: { type: 'x', secret: 's', name: 'n' },
    },
  })

  try {
    await form.settle()
    const typeInput = () => form.host.querySelectorAll('input.ant-input')[0] as HTMLInputElement
    const changeType = async (value: string) => {
      typeInput().value = value
      typeInput().dispatchEvent(new Event('input', { bubbles: true }))
      await form.settle()
      await wait(20)
      await form.settle()
    }
    assert.equal(form.host.querySelectorAll('input').length, 3)

    await changeType('a')
    assert.equal(form.host.querySelectorAll('input').length, 2, 'hidden 应移除目标字段 DOM')

    await changeType('b')
    assert.equal(form.host.querySelectorAll('input').length, 3)
    const nameInput = form.host.querySelectorAll('input.ant-input')[2] as HTMLInputElement
    assert.equal(nameInput.disabled, true, 'disabled 应作用于目标字段')

    await changeType('c')
    assert.equal(form.formRef.value.getFieldValue('name'), undefined, 'clear 应清空目标字段')
  } finally {
    form.unmount()
  }
})

test('readonly 模式隐藏 submitter 且移除 name 绑定', async () => {
  const form = await mountForm({
    props: {
      readonly: true,
      items: [{ name: 'name', title: '姓名', rules: [{ required: true }] }],
      initialValues: { name: 'Tom' },
    },
  })

  try {
    await form.settle()
    assert.equal(form.host.querySelector('button'), null, '只读模式不渲染提交按钮')
    assert.ok(form.host.textContent?.includes('Tom'))
    assert.ok(form.host.querySelectorAll('input.ant-input').length === 0)
  } finally {
    form.unmount()
  }
})

test('onFinish 异步 Promise 与 submitOnLoading 状态联动', async () => {
  let resolveFinish: (() => void) | undefined
  const loadingChanges: boolean[] = []
  const form = await mountForm({
    props: {
      submitOnLoading: true,
      items: [{ name: 'name', title: '姓名' }],
      initialValues: { name: 'Tom' },
      onLoadingChange: (v: boolean) => loadingChanges.push(v),
      onFinish: () =>
        new Promise<void>((resolve) => {
          resolveFinish = resolve
        }),
    },
  })

  try {
    await form.settle()
    await form.clickButton('提交')
    await wait(50)
    await form.settle()
    assert.deepEqual(loadingChanges, [true], '提交中应加载')
    const submitBtn = Array.from(form.host.querySelectorAll('button')).find((b) =>
      b.textContent?.replace(/\s+/g, '').includes('提交'),
    ) as HTMLButtonElement
    assert.ok(submitBtn.classList.contains('ant-btn-loading'), '加载中提交按钮应处于 loading 态')
    submitBtn.click()
    await form.settle()
    assert.equal(loadingChanges.length, 1, 'loading 期间重复点击不应重复提交')
    resolveFinish?.()
    await wait(20)
    await form.settle()
    assert.equal(loadingChanges[loadingChanges.length - 1], false)
  } finally {
    form.unmount()
  }
})

test('dateFormatter 决定提交值中的日期格式', async () => {
  const dayjs = (await import('dayjs')).default
  const cases: Array<{
    formatter: any
    assert: (value: any) => void
  }> = [
    { formatter: 'string', assert: (v) => assert.equal(v, '2026-12-11') },
    { formatter: 'number', assert: (v) => assert.equal(v, dayjs('2026-12-11').valueOf()) },
    {
      formatter: false,
      assert: (v) => {
        assert.ok(dayjs.isDayjs(v), 'false 应保留 dayjs 对象')
        assert.equal(v.format('YYYY-MM-DD'), '2026-12-11')
      },
    },
    { formatter: 'YYYY/MM/DD', assert: (v) => assert.equal(v, '2026/12/11') },
  ]

  for (const { formatter, assert: check } of cases) {
    const finished: any[] = []
    const form = await mountForm({
      props: {
        items: [{ name: 'date', title: '日期', fieldType: 'date' }],
        initialValues: { date: '2026-12-11' },
        dateFormatter: formatter,
        onFinish: async (values: any) => finished.push(values),
      },
    })
    try {
      await form.settle()
      await form.clickButton('提交')
      await form.settle(20)
      assert.equal(finished.length, 1, `dateFormatter=${formatter} 应完成提交`)
      check(finished[0].date)
    } finally {
      form.unmount()
    }
  }
})

test('syncToUrl 从 URL 回显并在提交时写回查询参数', async () => {
  const setUrl = (search: string) => window.history.replaceState({}, '', `/${search}`)
  try {
    setUrl('?name=Tom')
    const finished: any[] = []
    const form = await mountForm({
      props: {
        syncToUrl: true,
        items: [
          { name: 'name', title: '姓名' },
          { name: 'age', title: '年龄' },
        ],
        initialValues: { name: 'Default', age: 18 },
        onFinish: async (values: any) => finished.push(values),
      },
    })
    try {
      await form.settle()
      assert.equal(
        form.formRef.value.getFieldValue('name'),
        'Default',
        '默认 initialValues 优先于 URL 参数',
      )
      const input = form.host.querySelector('input.ant-input') as HTMLInputElement
      input.value = 'Jerry'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await form.settle(260)
      assert.equal(new URLSearchParams(window.location.search).get('name'), 'Jerry')
      await form.clickButton('提交')
      await form.settle(20)
      assert.deepEqual(finished[0], { name: 'Jerry', age: 18 })
    } finally {
      form.unmount()
    }
  } finally {
    setUrl('')
  }
})

test('syncToUrl 函数形式与 syncToUrlAsImportant 优先级', async () => {
  const setUrl = (search: string) => window.history.replaceState({}, '', `/${search}`)
  try {
    setUrl('?age=30')
    const form = await mountForm({
      props: {
        syncToUrl: (values: any, type: 'get' | 'set') => ({
          ...values,
          age: type === 'get' ? Number(values.age) : String(values.age),
        }),
        syncToUrlAsImportant: true,
        extraUrlParams: { page: 1 },
        items: [{ name: 'age', title: '年龄' }],
        initialValues: { age: 18 },
      },
    })
    try {
      await form.settle()
      assert.equal(form.formRef.value.getFieldValue('age'), 30, 'URL 参数应优先且转换为数字')
      await form.clickButton('提交')
      await form.settle(20)
      const params = new URLSearchParams(window.location.search)
      assert.equal(params.get('age'), '30')
      assert.equal(params.get('page'), '1')
    } finally {
      form.unmount()
    }
  } finally {
    setUrl('')
  }
})
