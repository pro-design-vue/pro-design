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

test('min and max constraints in the same rule both apply to numbers', async () => {
  const rule = [{ required: true, type: 'number', min: 0, max: 120, message: '0-120' }]
  assert.equal((await validate(200, rule))[0]?.result, false)
  assert.equal((await validate(-1, rule))[0]?.result, false)
  assert.equal((await validate(28, rule))[0]?.result, true)
  assert.equal((await validate(0, rule))[0]?.result, true)
  assert.equal((await validate(undefined, rule))[0]?.result, false)
})

test('all constraints in a single rule are checked without short-circuiting', async () => {
  const rule = [{ number: true, min: 10, max: 20, message: '10-20' }]
  assert.equal((await validate('abc', rule))[0]?.result, false)
  assert.equal((await validate(5, rule))[0]?.result, false)
  assert.equal((await validate(25, rule))[0]?.result, false)
  assert.equal((await validate(15, rule))[0]?.result, true)
})

test('validator returning custom result works alongside standard constraints', async () => {
  const rule = [
    {
      min: 1,
      validator: (value: number) => ({ result: value !== 13, type: 'warning', message: '不吉利' }),
    },
  ]
  assert.deepEqual(await validate(13, rule), [
    { result: false, type: 'warning', message: '不吉利' },
  ])
  assert.deepEqual(await validate(14, rule), [{ result: true, type: 'warning', message: '不吉利' }])
})

test('required accepts 0 and false but rejects empty values', async () => {
  const rule = [{ required: true, message: '必填' }]
  assert.equal((await validate(0, rule))[0]?.result, true)
  assert.equal((await validate(false, rule))[0]?.result, true)
  assert.equal((await validate('', rule))[0]?.result, false)
  assert.equal((await validate(null, rule))[0]?.result, false)
  assert.equal((await validate(undefined, rule))[0]?.result, false)
})

test('whitespace rule rejects blank strings and allows normal text', async () => {
  const rule = [{ whitespace: true, message: '不能全空格' }]
  assert.equal((await validate('   ', rule))[0]?.result, false)
  assert.equal((await validate('', rule))[0]?.result, true) // 非必填空值跳过
  assert.equal((await validate(' a ', rule))[0]?.result, true)
  const combined = [
    { required: true, message: '必填' },
    { whitespace: true, message: '不能全空格' },
  ]
  assert.equal(
    (await validate('', combined)).some((r) => !r.result),
    true,
  )
  assert.equal(
    (await validate('   ', combined)).some((r) => !r.result),
    true,
  )
  assert.equal(
    (await validate(' a ', combined)).every((r) => r.result),
    true,
  )
})

test('boolean rule only accepts booleans', async () => {
  const rule = [{ boolean: true, message: '布尔' }]
  assert.equal((await validate(true, rule))[0]?.result, true)
  assert.equal((await validate(false, rule))[0]?.result, true)
  assert.equal((await validate('true', rule))[0]?.result, false)
  assert.equal((await validate(1, rule))[0]?.result, false)
})

test('number rule only accepts numbers', async () => {
  const rule = [{ number: true, message: '数字' }]
  assert.equal((await validate(12, rule))[0]?.result, true)
  assert.equal((await validate(0, rule))[0]?.result, true)
  assert.equal((await validate('12', rule))[0]?.result, false)
})

test('len rule compares character length with Chinese counted as two', async () => {
  assert.equal((await validate('中国', [{ len: 4, message: 'len' }]))[0]?.result, true)
  assert.equal((await validate('abc', [{ len: 6, message: 'len' }]))[0]?.result, false)
  assert.equal((await validate(['a', 'b'], [{ len: 2, message: 'len' }]))[0]?.result, true)
})

test('enum rule checks membership', async () => {
  const rule = [{ enum: ['gz', 'sz'], message: '枚举' }]
  assert.equal((await validate('gz', rule))[0]?.result, true)
  assert.equal((await validate('bj', rule))[0]?.result, false)
})

test('telnumber and idcard rules validate formats', async () => {
  const tel = [{ telnumber: true, message: '手机号' }]
  assert.equal((await validate('13800138000', tel))[0]?.result, true)
  assert.equal((await validate('12345', tel))[0]?.result, false)

  const idcard = [{ idcard: true, message: '身份证' }]
  assert.equal((await validate('110101199001011234', idcard))[0]?.result, true)
  assert.equal((await validate('11010119900101123x', idcard))[0]?.result, true)
  assert.equal((await validate('123', idcard))[0]?.result, false)
})

test('pattern rule matches regular expressions and keeps rule type', async () => {
  const email = [{ pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, type: 'warning', message: '邮箱' }]
  assert.equal((await validate('a@b.com', email))[0]?.result, true)
  assert.equal((await validate('bad', email))[0]?.result, false)
  assert.equal((await validate('bad', email))[0]?.type, 'warning')
})

test('validator supports sync, async and custom message results', async () => {
  const sync = [{ validator: (v: string) => v === 'ok', message: 'm' }]
  assert.equal((await validate('ok', sync))[0]?.result, true)
  assert.equal((await validate('no', sync))[0]?.result, false)

  const asyncRule = [{ validator: async (v: string) => v !== 'taken', message: '已被占用' }]
  assert.equal((await validate('free', asyncRule))[0]?.result, true)
  assert.equal((await validate('taken', asyncRule))[0]?.result, false)
  assert.equal((await validate('taken', asyncRule))[0]?.message, '已被占用')
})

test('empty values skip non-required rules except array min > 0', async () => {
  assert.equal((await validate('', [{ number: true, min: 10, message: 'm' }]))[0]?.result, true)
  assert.equal(
    (await validate(undefined, [{ email: true, pattern: /@/, message: 'm' }]))[0]?.result,
    true,
  )
  assert.equal(
    (await validate([], [{ required: true, type: 'array', message: 'm' }]))[0]?.result,
    false,
  )
  assert.equal((await validate([], [{ type: 'array', min: 1, message: 'm' }]))[0]?.result, false)
})
