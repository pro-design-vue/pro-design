import assert from 'node:assert/strict'
import test from 'node:test'

import type { TablePromiseErrorData } from '../src/components/interface'
import type { ProTableValidationError } from '../src/utils/formValidator'
import { createProTableValidator } from '../src/utils/formValidator'

test('createProTableValidator passes when table has no errors', async () => {
  let calls = 0
  const tableRef = {
    value: {
      validateAll: async () => {
        calls += 1
        return { errors: [], errorMap: {} }
      },
    },
  }

  await createProTableValidator(tableRef)()
  assert.equal(calls, 1)
})

test('createProTableValidator throws first validation message', async () => {
  const errors = [
    {
      rowKey: 1,
      columnKey: 'name',
      errorList: [{ message: '请输入姓名' }],
    },
  ]
  const errorMap = { '1_name': errors[0]!.errorList }
  const result = { errors, errorMap } as unknown as TablePromiseErrorData
  let calls = 0
  const tableRef = {
    value: {
      validateAll: async () => {
        calls += 1
        return result
      },
    },
  }

  await assert.rejects(createProTableValidator(tableRef)(), (error: unknown) => {
    const validationError = error as ProTableValidationError
    assert.equal(calls, 1)
    assert.equal(validationError.message, '请输入姓名')
    assert.equal(validationError.errors, errors)
    assert.equal(validationError.errorMap, errorMap)
    return true
  })
})

test('createProTableValidator passes when table ref is empty', async () => {
  await createProTableValidator({})()
})
