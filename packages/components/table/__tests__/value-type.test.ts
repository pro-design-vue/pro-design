import assert from 'node:assert/strict'
import test from 'node:test'
import { Rate, Slider } from 'ant-design-vue'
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
  assert.equal(formatWithValueType(dayjs('2026-12-08T10:11:12'), 'date'), '2026-12-08')
  assert.equal(formatWithValueType(dayjs('2026-12-08T10:11:12'), 'time'), '10:11:12')
  assert.equal(
    formatWithValueType([dayjs('2026-12-01'), dayjs('2026-12-08')], 'dateRange'),
    '2026-12-01 ~ 2026-12-08',
  )
  assert.equal(
    formatWithValueType([dayjs('2026-12-08T10:11:12'), dayjs('2026-12-09T11:12:13')], 'timeRange'),
    '10:11:12 ~ 11:12:13',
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
  assert.equal(formatWithValueType(12345, 'digit'), '12,345')
  assert.equal(formatWithValueType([1000, 2000], 'digitRange'), '1,000 ~ 2,000')
  assert.equal(formatWithValueType('const a = 1', 'code').type, 'code')
  assert.equal(formatWithValueType({ a: 1 }, 'jsonCode').type, 'pre')
  assert.equal(formatWithValueType('#1677ff', 'color').type, 'span')
  assert.equal(formatWithValueType(4.5, 'rate').type, Rate)
  assert.equal(formatWithValueType(60, 'slider').type, Slider)
})

test('formatWithValueType handles index valueTypes before empty values', () => {
  assert.equal(formatWithValueType(undefined, 'index', undefined, { index: 0 }), 1)
  assert.equal(formatWithValueType(null, 'index', undefined, { index: 9 }), 10)
  assert.equal(formatWithValueType('ignored', 'index', undefined, { index: 2 }), 3)
  assert.equal(formatWithValueType(undefined, 'text'), undefined)

  const bordered = formatWithValueType(undefined, 'indexBorder', undefined, { index: 0 })
  assert.equal(bordered.type, 'span')
  assert.equal(bordered.props?.style?.display, 'inline-flex')
  assert.equal(bordered.props?.style?.alignItems, 'center')
  assert.equal(bordered.props?.style?.justifyContent, 'center')
  assert.equal(bordered.props?.style?.minWidth, 24)
  assert.equal(bordered.props?.style?.height, 22)
  assert.equal(bordered.props?.style?.lineHeight, 1)
  assert.equal(bordered.children, '1')
})
