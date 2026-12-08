import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'

import {
  formatWithValueType,
  normalizeDisplayOptions,
  normalizeValueType,
  resolveValueType,
} from '../src/utils/valueType'

test('normalizeValueType supports kebab-case and defaults to text', () => {
  assert.equal(normalizeValueType('tree-select'), 'treeSelect')
  assert.equal(normalizeValueType('date-range'), 'dateRange')
  assert.equal(normalizeValueType(undefined), 'text')
  assert.equal(
    normalizeValueType(() => 'date'),
    'text',
  )
})

test('resolveValueType supports static and function forms', () => {
  assert.equal(resolveValueType('date', {}), 'date')
  assert.equal(
    resolveValueType((record: any) => (record.kind === 'time' ? 'time' : 'text'), {
      kind: 'time',
    }),
    'time',
  )
})

test('normalizeDisplayOptions supports arrays and maps', () => {
  assert.deepEqual(
    normalizeDisplayOptions([
      { label: '甲', value: 'a' },
      { title: '乙', value: 'b' },
    ]),
    { a: '甲', b: '乙' },
  )
  assert.deepEqual(normalizeDisplayOptions({ a: { text: '甲' } }), { a: { text: '甲' } })
})

test('formatWithValueType formats display values', () => {
  assert.equal(formatWithValueType(dayjs('2026-12-08'), 'date'), '2026-12-08')
  assert.equal(
    formatWithValueType([dayjs('2026-12-01'), dayjs('2026-12-08')], 'dateRange'),
    '2026-12-01 ~ 2026-12-08',
  )
  assert.equal(formatWithValueType(0.25, 'percent'), '25%')
  assert.equal(formatWithValueType(true, 'switch'), '是')
  assert.equal(formatWithValueType('secret', 'password'), '••••••')
  assert.equal(formatWithValueType('a', 'select', { a: { text: '甲' } }), '甲')
  assert.equal(formatWithValueType('a', 'select', { a: { label: '甲', value: 'a' } }), '甲')
  assert.equal(formatWithValueType('b', 'select', { b: { title: '乙', value: 'b' } }), '乙')
  assert.equal(formatWithValueType(3661, 'second'), '1小时1分1秒')
  assert.equal(formatWithValueType(dayjs('2026-12-08'), 'dateRange'), '2026-12-08')
  assert.equal(formatWithValueType(undefined, 'date'), undefined)
})
