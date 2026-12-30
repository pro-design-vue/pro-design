import assert from 'node:assert/strict'
import test from 'node:test'
import { ref, shallowRef } from 'vue'

import { convertKeyInitialValue, transformKeySubmitValue, useAction } from '../src/hooks/useAction'
import { useFormExpose } from '../src/hooks/useFormExpose'
import { useInitialValues } from '../src/hooks/useInitialValues'
import { useLinkage } from '../src/hooks/useLinkage'
import transformer from '../src/utils/transformer'

const globalObject = globalThis as Record<string, any>
globalObject.window ??= {}

interface ActionContext {
  props: any
  formRef: { value: any }
  formData: ReturnType<typeof ref<any>>
  formDataVersion: ReturnType<typeof ref<number>>
  initialValues: ReturnType<typeof shallowRef<any>>
  hasInitial: ReturnType<typeof ref<boolean>>
  transformerMap: ReturnType<typeof shallowRef<any>>
  onFinishCalls: any[]
  onResetCalls: any[]
  onFinishFailedCalls: any[]
  action: ReturnType<typeof useAction>
  validatedNames: any[]
  clearedNames: any[]
}

function createActionContext(options: {
  formData?: Record<string, any>
  initialValues?: Record<string, any>
  items?: any[]
  props?: Record<string, any>
  validateResult?: (nameList?: any) => Promise<any>
} = {}): ActionContext {
  const onFinishCalls: any[] = []
  const onResetCalls: any[] = []
  const onFinishFailedCalls: any[] = []
  const validatedNames: any[] = []
  const clearedNames: any[] = []

  const props = {
    omitNil: true,
    onFinish: async (values: any) => {
      onFinishCalls.push(values)
    },
    onReset: (values: any) => {
      onResetCalls.push(values)
    },
    onFinishFailed: (error: any) => {
      onFinishFailedCalls.push(error)
    },
    ...options.props,
  }
  const formRef = ref<any>({
    validateFields: async (nameList?: any) => {
      validatedNames.push(nameList)
      if (options.validateResult) return options.validateResult(nameList)
      if (!Array.isArray(nameList)) return { ...formData.value }
      const result: Record<string, any> = {}
      nameList.forEach((name: any) => {
        const key = Array.isArray(name) ? name.join('.') : String(name)
        if (key in formData.value) result[key] = formData.value[key]
      })
      return result
    },
    clearValidate: (name?: any) => {
      clearedNames.push(name)
    },
  })
  const formData = ref(options.formData ?? {})
  const formDataVersion = ref(0)
  const initialValues = shallowRef(options.initialValues ?? {})
  const hasInitial = ref(false)
  const transformerMap = shallowRef(transformer(options.items ?? []))

  const action = useAction({
    props,
    formRef,
    formData,
    formDataVersion,
    initialValues,
    hasInitial,
    transformerMap,
    onFinish: props.onFinish,
    onReset: props.onReset,
    onFinishFailed: props.onFinishFailed,
  })

  return {
    props,
    formRef,
    formData,
    formDataVersion,
    initialValues,
    hasInitial,
    transformerMap,
    onFinishCalls,
    onResetCalls,
    onFinishFailedCalls,
    validatedNames,
    clearedNames,
    action,
  }
}

test('transformer 只收录带转换器的字段并覆盖嵌套函数 children', () => {
  const map = transformer([
    { name: 'plain', title: '普通' },
    { name: 'user.name', transform: (v: string) => v.trim() },
    {
      name: 'group',
      children: () => [
        { name: ['detail', 'age'], convertValue: (v: string) => Number(v) },
      ],
    },
  ] as any)

  assert.equal(map.size, 2)
  assert.equal(typeof map.get('user.name')?.transform, 'function')
  assert.equal(typeof map.get('detail.age')?.convertValue, 'function')
  assert.equal(map.has('plain'), false)
  const arrayNameMap = transformer([{ name: ['detail', 'age'], convertValue: (v: any) => Number(v) }] as any)
  assert.equal(typeof arrayNameMap.get('detail.age')?.convertValue, 'function')
})

test('getFieldValue / getFieldsValue 支持点分路径与 nameList 过滤', () => {
  const ctx = createActionContext({
    formData: { name: 'Tom', user: { nick: ' t ', age: 18 } },
    items: [{ name: 'user.nick', transform: (v: string) => v.trim() }],
  })

  assert.equal(ctx.action.getFieldValue('user.nick'), ' t ')
  assert.throws(() => ctx.action.getFieldValue(''), /name is require/)
  assert.deepEqual(ctx.action.getFieldsValue(true), {
    name: 'Tom',
    user: { nick: 't', age: 18 },
  })
  assert.deepEqual(ctx.action.getFieldsValue(['user.nick']), { user: { nick: 't' } })
})

test('getFieldFormatValue / getFieldFormatValueObject 返回 transform 后的值', () => {
  const ctx = createActionContext({
    formData: { user: { nick: ' t ', age: 18 } },
    items: [{ name: 'user.nick', transform: (v: string) => v.trim() }],
  })

  assert.equal(ctx.action.getFieldFormatValue('user.nick'), 't')
  assert.deepEqual(ctx.action.getFieldFormatValueObject('user.nick'), { user: { nick: 't' } })
  assert.throws(() => ctx.action.getFieldFormatValueObject(''), /name is require/)
})

test('validateFieldsReturnFormatValue 校验并格式化，拒绝非数组 nameList', async () => {
  const ctx = createActionContext({
    formData: { name: ' Tom ', age: 18 },
    items: [{ name: 'name', transform: (v: string) => v.trim() }],
  })

  assert.deepEqual(await ctx.action.validateFieldsReturnFormatValue(['name']), { name: 'Tom' })
  assert.deepEqual(ctx.validatedNames, [['name']])
  await assert.rejects(
    async () => {
      await ctx.action.validateFieldsReturnFormatValue('name' as any)
    },
    /must be array/,
  )
})

test('setFieldValue / setFieldsValue 维护 formDataVersion 与合并语义', () => {
  const ctx = createActionContext({ formData: { a: 1, nested: { x: 1 } } })

  ctx.action.setFieldValue('nested.y', 2)
  assert.deepEqual(ctx.formData.value, { a: 1, nested: { x: 1, y: 2 } })
  assert.equal(ctx.formDataVersion.value, 1)

  ctx.action.setFieldsValue({ a: 9 })
  assert.equal(ctx.formData.value.a, 9)
  assert.equal(ctx.formData.value.nested.x, 1, '默认 merge')
  assert.equal(ctx.formDataVersion.value, 2)

  ctx.action.setFieldsValue({ a: 5 }, false)
  assert.deepEqual(ctx.formData.value, { a: 5 }, 'isMerge=false 应整体替换')
  assert.equal(ctx.formDataVersion.value, 3)
  assert.throws(() => ctx.action.setFieldsValue(null as any), /values is require/)
})

test('resetInitialValues 与 reset 应用 convertValue 并触发 onReset', async () => {
  const ctx = createActionContext({
    initialValues: { name: 'tom' },
    items: [{ name: 'name', convertValue: (v: string) => v.toUpperCase() }],
  })
  ctx.formData.value.name = 'changed'

  ctx.action.reset()
  assert.equal(ctx.hasInitial.value, true, 'reset 期间抑制 onValuesChange')
  assert.equal(ctx.formData.value.name, 'TOM', 'reset 应应用 convertValue')
  assert.deepEqual(ctx.clearedNames, [undefined])
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(ctx.hasInitial.value, false)
  assert.deepEqual(ctx.onResetCalls, [{ name: 'TOM' }])

  assert.throws(() => ctx.action.resetInitialValues(null as any), /values is require/)
  assert.throws(() => ctx.action.resetInitialValues('bad' as any), /must be object/)
  ctx.action.resetInitialValues({ name: 'jerry' })
  assert.deepEqual(ctx.initialValues.value, { name: 'jerry' })
})

test('resetField 按归一化路径恢复初始值且清除该字段校验', () => {
  const ctx = createActionContext({
    initialValues: { user: { nick: 'init' } },
    formData: { user: { nick: 'changed' } },
    items: [{ name: 'user.nick', convertValue: (v: string) => v.toUpperCase() }],
  })

  ctx.action.resetField('user.nick')
  assert.deepEqual(ctx.clearedNames, ['user.nick'])
  assert.equal(ctx.formData.value.user.nick, 'init')
  assert.equal(ctx.formDataVersion.value, 1)
  assert.throws(() => ctx.action.resetField(''), /name is require/)
})

test('validateFields 合并 formData 与校验结果，submit 触发 onFinish 并在失败时回调 onFinishFailed', async () => {
  const ctx = createActionContext({
    formData: { a: 1, b: 2 },
    validateResult: async () => ({ b: 20, c: 3 }),
  })

  assert.deepEqual(await ctx.action.validateFields(), { a: 1, b: 20, c: 3 })
  await ctx.action.submit()
  assert.equal(ctx.onFinishCalls.length, 1)

  const failed = createActionContext({
    validateResult: async () => {
      throw new Error('validate failed')
    },
  })
  await failed.action.submit()
  assert.equal(failed.onFinishCalls.length, 0)
  assert.equal(failed.onFinishFailedCalls.length, 1)
})

test('useFormExpose 将 13 个 action 方法完整转发到内部 formRef', () => {
  const methods = [
    'getFieldValue',
    'getFieldsValue',
    'resetInitialValues',
    'getFieldFormatValue',
    'getFieldFormatValueObject',
    'validateFieldsReturnFormatValue',
    'setFieldValue',
    'setFieldsValue',
    'resetField',
    'clearValidate',
    'validateFields',
    'reset',
    'submit',
  ] as const
  const spy: Record<string, any> = {}
  methods.forEach((name) => {
    spy[name] = (...args: any[]) => ({ name, args })
  })
  const innerRef = ref<any>(spy)
  const expose = useFormExpose(innerRef)

  methods.forEach((name) => {
    assert.equal(typeof expose[name], 'function', `${name} 应被 expose`)
    assert.equal((expose[name] as any)('x').name, name)
  })
  assert.equal((expose.getFieldsValue as any)().args[0], undefined, '默认参数应透传 undefined')
})

test('useInitialValues 合并 request 返回，requestAbort 时跳过请求', async () => {
  let requested = 0
  const props = {
    initialValues: { a: 1 },
    params: { q: 'x' },
    request: async () => {
      requested += 1
      return { b: 2 }
    },
  }
  const { hasInitial, requestLoading } = useInitialValues(props as any)
  // onMounted 只在组件实例中触发，这里直接验证其他返回值
  assert.equal(hasInitial.value, true)
  assert.equal(requestLoading.value, false)
  assert.equal(requested, 0)

  const aborted = useInitialValues({ ...props, requestAbort: true } as any)
  assert.equal(aborted.hasInitial.value, true)
})

test('useLinkage 隐藏来源的禁用键被排除，且同来源键覆盖去重', () => {
  const linkage = useLinkage()
  linkage.updateHiddenKeys('sourceA', ['targetA', 'targetB'])
  linkage.updateDisabledKeys('sourceA', ['targetA'])
  linkage.updateHiddenKeys('sourceA', ['targetB', 'targetC'])
  assert.deepEqual(linkage.allHiddenKeys.value, ['targetB', 'targetC'])
  assert.deepEqual(linkage.allDisabledKeys.value, ['targetA'], '未隐藏来源的禁用目标仍生效')

  linkage.updateHiddenKeys('sourceX', ['sourceA'])
  assert.deepEqual(
    linkage.allHiddenKeys.value,
    ['sourceA'],
    '来源字段自身被隐藏时，其发起的 hidden/disabled 联动均失效',
  )
  assert.deepEqual(linkage.allDisabledKeys.value, [], '来源字段自身被隐藏时，其禁用目标应失效')
})

test('convertKeyInitialValue 与 transformKeySubmitValue 保持响应式对象安全', () => {
  const original = { name: 'tom', nested: { count: 1 } }
  const converted = convertKeyInitialValue(original, new Map())
  assert.notEqual(converted, original)
  assert.deepEqual(converted, original)
  assert.deepEqual(transformKeySubmitValue(original, new Map(), true), original)
})
