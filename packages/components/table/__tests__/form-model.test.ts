import assert from 'node:assert/strict'
import test from 'node:test'

import { isValueEmpty, validate } from '../src/utils/form-model'

test('isValueEmpty treats empty arrays as empty', () => {
  assert.equal(isValueEmpty([]), true)
  assert.equal(isValueEmpty(['x']), false)
  assert.equal(isValueEmpty(undefined), true)
  assert.equal(isValueEmpty(''), true)
  assert.equal(isValueEmpty({ a: 1 }), false)
})

test('required rule fails for empty arrays used by cascader and range pickers', async () => {
  const result = await validate([], [{ required: true, message: '请选择' }])

  assert.equal(result[0]?.result, false)
})

test('min rule fails for empty arrays used by checkbox groups', async () => {
  const result = await validate([], [{ type: 'array', min: 1, message: '请至少选择一项' }])

  assert.equal(result[0]?.result, false)
})
