import assert from 'node:assert/strict'
import test from 'node:test'

import type { TablePromiseErrorData } from '../src/components/interface'
import { createProTableValidator } from '../src/utils/formValidator'

test('createProTableValidator passes when table has no errors', async () => {
  const tableRef = {
    value: {
      validateAll: async () => ({ errors: [], errorMap: {} }),
    },
  }

  await createProTableValidator(tableRef)()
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
  const tableRef = {
    value: {
      validateAll: async () => result,
    },
  }

  await assert.rejects(createProTableValidator(tableRef)(), /请输入姓名/)
})

test('createProTableValidator passes when table ref is empty', async () => {
  await createProTableValidator({})()
})
