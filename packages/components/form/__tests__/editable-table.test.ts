import assert from 'node:assert/strict'
import test from 'node:test'

import type { EditableColumnConfig } from '@pro-design-vue/components/table'

import {
  GENERATED_ROW_KEY_PREFIX,
  createEditableTableRules,
  generateRowKey,
  isGeneratedRowKey,
  normalizeEditableColumns,
  toFormValue,
  withRowKeys,
} from '../src/utils/editableTable'

test('withRowKeys generates a temporary key for rows without rowKey', () => {
  const rows = [{ id: 1, name: 'Tom' }, { name: 'Jerry' }]
  const result = withRowKeys(rows, 'id')

  assert.equal(result[0], rows[0])
  assert.ok(isGeneratedRowKey(result[1]!.id))
  assert.equal(rows[1]!.id, undefined)
})

test('withRowKeys keeps existing keys and handles empty input', () => {
  const keyed = [{ id: 'a' }, { id: 0 }]
  assert.deepEqual(
    withRowKeys(keyed, 'id').map((row) => row.id),
    ['a', 0],
  )
  assert.deepEqual(withRowKeys(undefined, 'id'), [])
  assert.deepEqual(
    withRowKeys<Record<string, any>>([{ name: 'Tom' }], (row) => row.name)[0]!.id,
    undefined,
  )
})

test('toFormValue strips generated keys and decouples row objects', () => {
  const rows = [
    { id: 1, name: 'Tom' },
    { id: generateRowKey(), name: 'Jerry' },
  ]
  const result = toFormValue(rows, 'id')

  assert.deepEqual(result, [{ id: 1, name: 'Tom' }, { name: 'Jerry' }])
  assert.notEqual(result[0], rows[0])
  assert.equal(GENERATED_ROW_KEY_PREFIX.length > 0, true)
})

test('normalizeEditableColumns keeps editable cells open by default', () => {
  const columns: any[] = [
    { dataIndex: 'name', editable: true },
    { dataIndex: 'age', editable: { defaultEdit: false, fieldProps: { min: 0 } } },
    { dataIndex: 'remark' },
  ]
  const result = normalizeEditableColumns(columns)

  assert.deepEqual(result[0]!.editable, { defaultEdit: true, fieldProps: undefined })
  const ageEditable = result[1]!.editable as EditableColumnConfig
  assert.equal(ageEditable.defaultEdit, false)
  assert.deepEqual(ageEditable.fieldProps, { min: 0 })
  assert.equal(result[2], columns[2])
})

test('normalizeEditableColumns supports readonly and disabled', () => {
  const columns: any[] = [
    { dataIndex: 'name', editable: { fieldProps: { allowClear: false } } },
    { dataIndex: 'age', editable: { fieldProps: (ctx: any) => ({ max: ctx.max }) } },
  ]

  const readonly = normalizeEditableColumns(columns, { readonly: true })
  assert.equal(readonly[0]!.editable, undefined)
  assert.equal(readonly[1]!.editable, undefined)

  const disabled = normalizeEditableColumns(columns, { disabled: true })
  assert.deepEqual((disabled[0]!.editable as EditableColumnConfig).fieldProps, {
    disabled: true,
    allowClear: false,
  })
  const disabledFieldProps = (disabled[1]!.editable as EditableColumnConfig).fieldProps as (
    context: Record<string, any>,
  ) => Record<string, any>
  assert.deepEqual(disabledFieldProps({ max: 10 }), { disabled: true, max: 10 })
})

test('editable table rules only validate on submit until validation fails', async () => {
  let errorCount = 0
  let validateCount = 0
  const rules = createEditableTableRules({
    validateAll: async () => {
      validateCount += 1
      return { errors: new Array(errorCount), errorMap: {} } as any
    },
    getErrorMessage: (count) => `表格中有 ${count} 项未通过校验`,
  })
  const submitRule = rules[0]!
  const changeRule = rules[1]!

  assert.equal(submitRule.trigger, 'submit')
  assert.equal(changeRule.trigger, 'change')

  // 提交校验失败之前，内容变化不触发校验
  await changeRule.validator!({} as any, [] as any, () => {})
  assert.equal(validateCount, 0)

  errorCount = 2
  await assert.rejects(
    async () => submitRule.validator!({} as any, [] as any, () => {}),
    /表格中有 2 项未通过校验/,
  )
  assert.equal(validateCount, 1)

  // 失败后内容变化会重新校验，未修复时保持错误
  await assert.rejects(
    async () => changeRule.validator!({} as any, [] as any, () => {}),
    /表格中有 2 项未通过校验/,
  )

  // 修复后校验通过
  errorCount = 0
  await changeRule.validator!({} as any, [] as any, () => {})
  assert.equal(validateCount, 3)
})

test('editable table rules do not validate twice while submitting', async () => {
  let errorCount = 1
  let validateCount = 0
  let releaseValidate: () => void = () => {}
  const rules = createEditableTableRules({
    validateAll: () => {
      validateCount += 1
      return new Promise((resolve) => {
        releaseValidate = () => resolve({ errors: new Array(errorCount), errorMap: {} } as any)
      })
    },
    getErrorMessage: (count) => `${count}`,
  })
  const submitRule = rules[0]!
  const changeRule = rules[1]!
  const noop = () => {}
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

  // 首次提交校验失败，后续内容变化才会触发重新校验
  const first = submitRule.validator!({} as any, [] as any, noop)
  await tick()
  releaseValidate()
  await assert.rejects(async () => first, /1/)
  assert.equal(validateCount, 1)

  // 全量校验会同时执行两条规则：变化规则直接跳过，不重复校验也不重复报错
  const submitValidation = submitRule.validator!({} as any, [] as any, noop)
  const changeValidation = changeRule.validator!({} as any, [] as any, noop)
  await tick()
  assert.equal(validateCount, 2)
  releaseValidate()
  await assert.rejects(async () => submitValidation, /1/)
  await changeValidation
  assert.equal(validateCount, 2)

  // 提交校验结束后，内容变化会重新校验并给出最新结果
  errorCount = 3
  const changeAfterSubmit = changeRule.validator!({} as any, [] as any, noop)
  await tick()
  assert.equal(validateCount, 3)
  releaseValidate()
  await assert.rejects(async () => changeAfterSubmit, /3/)
})
