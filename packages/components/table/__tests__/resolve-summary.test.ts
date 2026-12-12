import assert from 'node:assert/strict'
import test from 'node:test'

import {
  toFiniteNumber,
  aggregate,
  formatSummaryValue,
  getRecordValue,
} from '../src/utils/resolveSummary'

test('合法数值与数字字符串被接受', () => {
  assert.equal(toFiniteNumber(12), 12)
  assert.equal(toFiniteNumber('12.5'), 12.5)
  assert.equal(toFiniteNumber(0), 0)
  assert.equal(toFiniteNumber(-3), -3)
})

test('空值与非数值被拒绝而非当作 0', () => {
  for (const v of [null, undefined, '', '  ', 'abc', true, false, {}, [], NaN, Infinity]) {
    assert.equal(toFiniteNumber(v), undefined, `应拒绝 ${JSON.stringify(v)}`)
  }
})

test('sum 跳过非数值且不中断后续累加', () => {
  assert.equal(aggregate('sum', [10, 'abc', 20, null, 30]), 60)
})

test('sum 接受数字字符串', () => {
  assert.equal(aggregate('sum', ['1.5', 2, '2.5']), 6)
})

test('avg 按有效数值个数求均值', () => {
  assert.equal(aggregate('avg', [10, 'abc', 20, null]), 15)
})

test('count 只计有效数值', () => {
  assert.equal(aggregate('count', [10, 'abc', 20, null, '30']), 3)
})

test('max 与 min 忽略非数值', () => {
  assert.equal(aggregate('max', [10, 'abc', 99, null, 30]), 99)
  assert.equal(aggregate('min', [10, 'abc', 99, null, 30]), 10)
})

test('无有效数值时各聚合返回 0', () => {
  for (const m of ['sum', 'avg', 'count', 'max', 'min'] as const) {
    assert.equal(aggregate(m, ['abc', null, undefined]), 0)
    assert.equal(aggregate(m, []), 0)
  }
})

test('precision 保留小数位', () => {
  assert.equal(formatSummaryValue(12.3456, { precision: 2 }), '12.35')
  assert.equal(formatSummaryValue(12, { precision: 2 }), '12.00')
})

test('precision 不作用于字符串', () => {
  assert.equal(formatSummaryValue('合计', { precision: 2 }), '合计')
})

test('prefix 与 suffix 拼接', () => {
  assert.equal(formatSummaryValue(12.5, { precision: 1, prefix: '￥', suffix: ' 元' }), '￥12.5 元')
  assert.equal(formatSummaryValue(8, {}), '8')
})

test('按 dataIndex 取值', () => {
  assert.equal(getRecordValue({ age: 18 }, 'age'), 18)
  assert.equal(getRecordValue({ age: 18 }, 'missing'), undefined)
  assert.equal(getRecordValue({ age: 18 }, undefined), undefined)
})

test('按数组路径取值', () => {
  assert.equal(getRecordValue({ user: { age: 18 } }, ['user', 'age']), 18)
  assert.equal(getRecordValue({ user: null }, ['user', 'age']), undefined)
})
