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

test('min rule compares array length without throwing for selected checkbox groups', async () => {
  const tooFew = await validate(['a'], [{ type: 'array', min: 2, message: '请至少选择两项' }])
  assert.equal(tooFew[0]?.result, false)

  const enough = await validate(['a', 'b'], [{ type: 'array', min: 2, message: '请至少选择两项' }])
  assert.equal(enough[0]?.result, true)
})

test('max rule compares array length without throwing for selected checkbox groups', async () => {
  const tooMany = await validate(['a', 'b', 'c'], [{ type: 'array', max: 2 }])
  assert.equal(tooMany[0]?.result, false)

  const enough = await validate(['a', 'b'], [{ type: 'array', max: 2 }])
  assert.equal(enough[0]?.result, true)
})
