import assert from 'node:assert/strict'
import test from 'node:test'
import { effect, isReactive, nextTick, reactive, ref } from 'vue'

import { convertKeyInitialValue, transformKeySubmitValue } from '../src/hooks/useAction'
import { FETCH_ABORTED, useFetchData } from '../src/hooks/useFetchData'
import { normalizeFieldRequestResult } from '../src/utils/fieldOptions'
import { useLinkage } from '../src/hooks/useLinkage'
import transformer from '../src/utils/transformer'
import { normalizeFieldType } from '../src/utils/fieldType'
import { createFieldModelValue } from '../src/utils/fieldValue'
import { canCopyRow, canRemoveRow, shouldRenderFormList } from '../src/utils/formList'
import {
  resolveValueEnum,
  setDependencyParam,
  shouldTrackDependencyValue,
} from '../src/utils/fieldOptions'
import { getLinkageTargetKeys, shouldApplyLinkageDisabled } from '../src/utils/formLinkage'
import dayjs from 'dayjs'
import { cloneFormValues, diffFormValues } from '../src/utils/formValues'
import { conversionDateValue, createDateFormatterMap } from '../src/utils/dateFormatter'

async function withWindow<T>(fn: () => T): Promise<T> {
  const globalObject = globalThis as Record<string, any>
  const original = globalObject.window
  globalObject.window = {}
  try {
    return fn()
  } finally {
    if (original === undefined) delete globalObject.window
    else globalObject.window = original
  }
}

test('transformKeySubmitValue does not emit undefined transform keys', async () => {
  await withWindow(() => {
    const transformerMap = new Map<any, any>([['name', { transform: () => undefined }]])

    const result = transformKeySubmitValue({ name: 'Tom' }, transformerMap, true)

    assert.deepEqual(result, {})
  })
})

test('transformKeySubmitValue applies transform by normalized array name path', async () => {
  await withWindow(() => {
    const transformerMap = transformer([
      {
        name: ['user', 'nick'],
        transform: (value: any) => String(value).trim().toUpperCase(),
      } as any,
    ])

    const result = transformKeySubmitValue({ user: { nick: ' tom ' } }, transformerMap, true)

    assert.deepEqual(result, { user: { nick: 'TOM' } })
  })
})

test('convertKeyInitialValue applies convertValue by normalized array name path', () => {
  const transformerMap = transformer([
    {
      name: ['user', 'age'],
      convertValue: (value: any) => Number(value),
    } as any,
  ])

  const result = convertKeyInitialValue({ user: { age: '18' } }, transformerMap)

  assert.deepEqual(result, { user: { age: 18 } })
})

test('normalizeFieldType maps camelCase and kebab-case to the same key', () => {
  assert.equal(normalizeFieldType('myField'), 'myField')
  assert.equal(normalizeFieldType('my-field'), 'myField')
  assert.equal(normalizeFieldType('dateRange'), 'dateRange')
})

test('createFieldModelValue only recomputes when its own path changes', async () => {
  const formData = ref<any>({ a: 1, b: 2 })
  const namePath = ref<any>(['a'])
  const modelValue = createFieldModelValue<any>(formData, namePath)
  const values: any[] = []

  const stop = effect(() => {
    values.push(modelValue.value)
  })

  formData.value.b = 3
  await nextTick()
  assert.equal(values.length, 1)

  formData.value.a = 2
  await nextTick()
  assert.equal(values.length, 2)
  assert.equal(values[1], 2)

  stop()
})

test('shouldRenderFormList handles empty items and zero-valued names', () => {
  assert.equal(shouldRenderFormList(['users'], []), false)
  assert.equal(shouldRenderFormList(['users'], [], { canAdd: true }), true)
  assert.equal(shouldRenderFormList(['users'], [], { hasSlot: true }), true)
  assert.equal(shouldRenderFormList(['users'], [{}]), true)
  assert.equal(shouldRenderFormList([], []), false)
  assert.equal(shouldRenderFormList(0 as any, [], { canAdd: true }), true)
})

test('shouldTrackDependencyValue only skips null and undefined', () => {
  assert.equal(shouldTrackDependencyValue(0), true)
  assert.equal(shouldTrackDependencyValue(false), true)
  assert.equal(shouldTrackDependencyValue(''), true)
  assert.equal(shouldTrackDependencyValue(null), false)
  assert.equal(shouldTrackDependencyValue(undefined), false)
})

test('field model values only recompute the changed field across many fields', async () => {
  const formData = ref<Record<string, number>>({})
  for (let index = 0; index < 200; index += 1) {
    formData.value[`field${index}`] = index
  }

  const namePaths = Array.from({ length: 200 }, (_, index) => ref<any>(`field${index}`))
  const models = namePaths.map((namePath) => createFieldModelValue<number>(formData, namePath))
  let recomputes = 0
  const stops = models.map((model) =>
    effect(() => {
      void model.value
      recomputes += 1
    }),
  )

  assert.equal(recomputes, 200)
  formData.value.field7 = 700
  await nextTick()
  assert.equal(recomputes, 201)

  stops.forEach((stop) => stop())
})

test('useFetchData cancel rejects with FETCH_ABORTED sentinel', async () => {
  const fetchData = useFetchData({
    request: () => new Promise(() => {}),
  })

  const pending = fetchData({})
  fetchData.cancel()

  await assert.rejects(pending, (error) => error === FETCH_ABORTED)
})

test('setDependencyParam writes array namePath as nested query params', () => {
  const query: Record<string, any> = {}

  setDependencyParam(query, ['users', 0, 'status'], 'enabled')

  assert.deepEqual(query, { users: [{ status: 'enabled' }] })
})

test('resolveValueEnum passes rowData to function valueEnum', () => {
  const rowData = { id: 1 }
  const valueEnum = (_formData: any, row?: any) => ({ label: String(row?.id) })

  assert.deepEqual(resolveValueEnum(valueEnum, {}, rowData), { label: '1' })
})

test('shouldApplyLinkageDisabled keeps linkage disabled when explicit disabled is false', () => {
  assert.equal(shouldApplyLinkageDisabled(undefined, true), true)
  assert.equal(shouldApplyLinkageDisabled(false, true), true)
  assert.equal(shouldApplyLinkageDisabled(true, false), true)
  assert.equal(shouldApplyLinkageDisabled(false, false), false)
})

test('getLinkageTargetKeys only returns keys owned by fieldKey', () => {
  const keys = ['status:name', 'status:age', 'other:status']

  assert.deepEqual(getLinkageTargetKeys(keys, 'status'), ['name', 'age'])
})

test('canRemoveRow and canCopyRow respect min and max', () => {
  assert.equal(canRemoveRow(1, 0), true)
  assert.equal(canRemoveRow(1, 1), false)
  assert.equal(canCopyRow(3, 3), false)
  assert.equal(canCopyRow(3, undefined), true)
})

test('cloneFormValues returns a plain detached copy of reactive form data', () => {
  const source = reactive({ users: [{ name: 'Tom' }] })

  const result = cloneFormValues(source)

  assert.equal(isReactive(result), false)
  assert.deepEqual(result, { users: [{ name: 'Tom' }] })
  assert.notEqual(result.users, source.users)
})

test('normalizeFieldRequestResult reads total from object responses', () => {
  const fieldNames = { label: 'label', value: 'value', children: 'children' }

  assert.deepEqual(normalizeFieldRequestResult([{ label: 'A', value: 'a' }], fieldNames), {
    options: [{ label: 'A', value: 'a', children: undefined }],
    total: 1,
  })
  assert.deepEqual(
    normalizeFieldRequestResult(
      { success: true, total: 42, data: [{ label: 'B', value: 'b' }] },
      fieldNames,
    ),
    {
      options: [{ label: 'B', value: 'b', children: undefined }],
      total: 42,
    },
  )
  assert.deepEqual(
    normalizeFieldRequestResult(
      { success: false, total: 42, data: [{ label: 'B', value: 'b' }] },
      fieldNames,
    ),
    { options: [], total: 0 },
  )
})

test('linkage request updates refresh tokens for each target field', () => {
  const linkage = useLinkage()

  linkage.updateRequestKeys(['city', 'district'])
  linkage.updateRequestKeys('city')

  assert.equal(linkage.refreshTokens.value.city, 2)
  assert.equal(linkage.refreshTokens.value.district, 1)
})

test('diffFormValues returns only changed paths including nested objects and arrays', () => {
  const prev = { name: 'Tom', nested: { a: 1, b: 2 }, users: [{ name: 'A' }] }
  const next = { name: 'Jerry', nested: { a: 1, b: 3 }, users: [{ name: 'A' }, { name: 'B' }] }
  assert.deepEqual(diffFormValues(prev, next), {
    name: 'Jerry',
    nested: { b: 3 },
    users: [{ name: 'A' }, { name: 'B' }],
  })
  assert.deepEqual(diffFormValues(prev, { ...prev }), {})
})

test('dateFormatter 转换 string / number / false / 自定义格式 / 函数', () => {
  const items = [
    { name: 'date', fieldType: 'date' },
    { name: 'range', fieldType: 'dateRange' },
  ]
  const map = createDateFormatterMap(items)
  const base = () => ({ date: '2026-12-11', range: ['2026-01-01', '2026-12-31'] })

  assert.deepEqual(conversionDateValue(base(), 'string', map), base())
  assert.deepEqual(conversionDateValue(base(), 'number', map), {
    date: dayjs('2026-12-11').valueOf(),
    range: [dayjs('2026-01-01').valueOf(), dayjs('2026-12-31').valueOf()],
  })
  const raw = conversionDateValue(base(), false, map)
  assert.ok(dayjs.isDayjs(raw.date), 'false 应保留 dayjs 对象')
  assert.ok(dayjs.isDayjs(raw.range[0]))
  assert.deepEqual(conversionDateValue(base(), 'YYYY/MM/DD', map), {
    date: '2026/12/11',
    range: ['2026/01/01', '2026/12/31'],
  })
  assert.deepEqual(
    conversionDateValue(base(), (value: any) => value.format('YYYY'), map),
    { date: '2026', range: ['2026', '2026'] },
  )
})
