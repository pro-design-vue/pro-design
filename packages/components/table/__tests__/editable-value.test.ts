import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'

import {
  collectOtherEditingCells,
  extractChangeValue,
  extractOptionText,
  formatDisplayValue,
  fromEditorDateValue,
  getDateValueKind,
  getDefaultDateFormat,
  normalizeDateFormat,
  shouldSkipFocusOutExit,
  toEditorDateValue,
} from '../src/utils/editable'
import { formatWithValueType } from '../src/utils/valueType'

test('getDateValueKind classifies date/time/range components', () => {
  assert.equal(getDateValueKind({ name: 'ADatePicker' }), 'date')
  assert.equal(getDateValueKind({ name: 'TimePicker' }), 'time')
  assert.equal(getDateValueKind({ name: 'ARangePicker' }), 'range-date')
  assert.equal(getDateValueKind({ name: 'TimeRangePicker' }), 'range-time')
  assert.equal(getDateValueKind({ name: 'ASelect' }), undefined)
})

test('getDefaultDateFormat per kind', () => {
  assert.equal(getDefaultDateFormat('date'), 'YYYY-MM-DD')
  assert.equal(getDefaultDateFormat('time'), 'HH:mm:ss')
  assert.equal(getDefaultDateFormat('range-date'), 'YYYY-MM-DD')
  assert.equal(getDefaultDateFormat('range-time'), 'HH:mm:ss')
})

test('normalizeDateFormat uses string and first array format', () => {
  assert.equal(normalizeDateFormat('YYYY/MM/DD', 'YYYY-MM-DD'), 'YYYY/MM/DD')
  assert.equal(normalizeDateFormat(['YYYY/MM/DD', 'YYYY-MM-DD'], 'YYYY-MM-DD'), 'YYYY/MM/DD')
})

test('normalizeDateFormat falls back for invalid formats', () => {
  assert.equal(normalizeDateFormat(undefined, 'HH:mm:ss'), 'HH:mm:ss')
  assert.equal(normalizeDateFormat({ format: () => '' }, 'HH:mm:ss'), 'HH:mm:ss')
  assert.equal(
    normalizeDateFormat(() => '', 'HH:mm:ss'),
    'HH:mm:ss',
  )
  assert.equal(normalizeDateFormat([{}], 'HH:mm:ss'), 'HH:mm:ss')
})

test('toEditorDateValue parses string to dayjs and keeps dayjs', () => {
  const parsed = toEditorDateValue('2026-12-05', 'date')
  assert.equal(dayjs.isDayjs(parsed), true)
  assert.equal(parsed.format('YYYY-MM-DD'), '2026-12-05')

  const existing = dayjs('2026-12-05')
  assert.equal(toEditorDateValue(existing, 'date'), existing)
})

test('toEditorDateValue handles range arrays', () => {
  const parsed = toEditorDateValue(['2026-12-01', '2026-12-05'], 'range-date')
  assert.equal(parsed.length, 2)
  assert.equal(dayjs.isDayjs(parsed[0]), true)
  assert.equal(parsed[1].format('YYYY-MM-DD'), '2026-12-05')
})

test('fromEditorDateValue formats dayjs back to string with format override', () => {
  assert.equal(fromEditorDateValue(dayjs('2026-12-05'), 'date'), '2026-12-05')
  assert.equal(
    fromEditorDateValue(dayjs('2026-12-05 10:30:00'), 'date', 'YYYY/MM/DD HH:mm'),
    '2026/12/05 10:30',
  )
  assert.deepEqual(fromEditorDateValue([dayjs('2026-12-01'), dayjs('2026-12-05')], 'range-date'), [
    '2026-12-01',
    '2026-12-05',
  ])
  assert.equal(fromEditorDateValue('', 'date'), '')
})

test('toEditorDateValue honors custom format on input', () => {
  const parsed = toEditorDateValue('05/12/2026', 'date', 'DD/MM/YYYY')
  assert.equal(dayjs.isDayjs(parsed), true)
  assert.equal(parsed.format('YYYY-MM-DD'), '2026-12-05')
})

test('toEditorDateValue keeps invalid date strings unchanged', () => {
  const value = '2026-13-99'
  const parsed = toEditorDateValue(value, 'date')
  assert.equal(parsed, value)
  assert.equal(dayjs.isDayjs(parsed), false)
})

test('fromEditorDateValue keeps invalid dayjs unchanged', () => {
  const invalid = dayjs('bad-input')
  assert.equal(invalid.isValid(), false)
  assert.notEqual(fromEditorDateValue(invalid, 'date'), 'Invalid Date')
})

test('toEditorDateValue preserves empty and null values', () => {
  assert.equal(toEditorDateValue('', 'date'), '')
  assert.deepEqual(toEditorDateValue([], 'range-date'), [])
  assert.equal(toEditorDateValue(null, 'date'), null)
})

test('toEditorDateValue normalizes empty strings in range arrays to null', () => {
  const parsed = toEditorDateValue(['', '2026-12-05'], 'range-date')
  assert.equal(parsed.length, 2)
  assert.equal(parsed[0], null)
  assert.equal(dayjs.isDayjs(parsed[1]), true)
  assert.equal(parsed[1].format('YYYY-MM-DD'), '2026-12-05')
})

test('date conversion normalizes array and custom formats', () => {
  const parsed = toEditorDateValue('2026/12/05', 'date', ['YYYY/MM/DD', 'YYYY-MM-DD'] as any)
  assert.equal(dayjs.isDayjs(parsed), true)
  assert.equal(parsed.format('YYYY-MM-DD'), '2026-12-05')

  const fallbackArrayValue = toEditorDateValue('2026-12-05', 'date', [{}] as any)
  assert.equal(dayjs.isDayjs(fallbackArrayValue), true)
  assert.equal(fallbackArrayValue.format('YYYY-MM-DD'), '2026-12-05')

  const customFormat = { format: () => '2026-12-05', parse: () => undefined }
  assert.equal(fromEditorDateValue(dayjs('2026-12-05'), 'date', customFormat as any), '2026-12-05')
  assert.equal(fromEditorDateValue(dayjs('2026-12-05'), 'date', (() => '') as any), '2026-12-05')
})

test('formatDisplayValue renders arrays via valueEnum then join', () => {
  assert.equal(formatDisplayValue(['a', 'b'], { a: { text: '甲' } }), '甲、b')
  assert.equal(formatDisplayValue([1, 2], { '1': { text: '一' } }), '一、2')
})

test('formatDisplayValue maps string valueEnum entries', () => {
  assert.equal(formatDisplayValue(['a', 'b'], { a: '甲' }), '甲、b')
})

test('formatDisplayValue renders empty array as empty string', () => {
  assert.equal(formatDisplayValue([]), '')
})

test('formatDisplayValue renders boolean as 是/否', () => {
  assert.equal(formatDisplayValue(true), '是')
  assert.equal(formatDisplayValue(false), '否')
})

test('formatDisplayValue renders dayjs as string', () => {
  assert.equal(formatDisplayValue(dayjs('2026-12-05')), '2026-12-05')
  assert.equal(formatDisplayValue(dayjs('2026-12-05 10:30:00'), undefined, 'HH:mm:ss'), '10:30:00')
})

test('formatDisplayValue keeps invalid dayjs unchanged', () => {
  const invalid = dayjs('bad-input')
  assert.equal(invalid.isValid(), false)
  const display = formatDisplayValue(invalid)
  assert.notStrictEqual(display, 'Invalid Date')
  assert.strictEqual(dayjs.isDayjs(display), true)
})

test('formatDisplayValue renders object array items via label or text', () => {
  assert.equal(formatDisplayValue([{ label: 'x', value: 1 }]), 'x')
  assert.equal(formatDisplayValue([{ text: 'y' }]), 'y')
})

test('formatDisplayValue renders boolean array items as 是/否', () => {
  assert.equal(formatDisplayValue([true, false]), '是、否')
})

test('formatDisplayValue renders dayjs array items with custom format', () => {
  assert.equal(
    formatDisplayValue([dayjs('2026-12-05 10:30:00')], undefined, 'HH:mm:ss'),
    '10:30:00',
  )
})

test('formatDisplayValue passes through primitives', () => {
  assert.equal(formatDisplayValue('abc'), 'abc')
  assert.equal(formatDisplayValue(123), 123)
  assert.equal(formatDisplayValue(null), null)
  assert.equal(formatDisplayValue(undefined), undefined)
})

test('extractOptionText resolves option labels and joins arrays', () => {
  assert.equal(extractOptionText('a', [{ label: '甲', value: 'a' }], 'select'), '甲')
  assert.equal(
    extractOptionText(['a', 'b'], [{ label: '甲', value: 'a' }], 'checkboxGroup'),
    '甲、b',
  )
  assert.equal(extractOptionText('x', [{ label: '甲', value: 'a' }], 'radioGroup'), undefined)
})

test('extractOptionText resolves cascader paths and tree labels', () => {
  assert.equal(
    extractOptionText(
      'gz',
      [{ label: '广东', value: 'gd', children: [{ label: '广州', value: 'gz' }] }],
      'cascader',
    ),
    '广东 / 广州',
  )
  assert.equal(extractOptionText('gz', [{ title: '广州', value: 'gz' }], 'treeSelect'), '广州')
  assert.equal(
    extractOptionText(
      ['gd', 'gz'],
      [{ label: '广东', value: 'gd', children: [{ label: '广州', value: 'gz' }] }],
      'cascader',
    ),
    '广东 / 广州',
  )
})

test('formatDisplayValue falls back to valueEnum value field', () => {
  assert.equal(formatDisplayValue('a', { a: null as any }), 'a')
  assert.equal(formatDisplayValue('a', { first: { value: 'a', text: '甲' } }), '甲')
})

test('shouldSkipFocusOutExit for interactive non-fill components', () => {
  assert.equal(shouldSkipFocusOutExit({ name: 'ASwitch' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'Checkbox' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'RadioGroup' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'ARate' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'AInput' }), false)
})

test('extractChangeValue unwraps checkbox/radio events', () => {
  assert.equal(extractChangeValue({ name: 'Checkbox' }, { target: { checked: true } }), true)
  assert.equal(extractChangeValue({ name: 'RadioGroup' }, { target: { value: 'b' } }), 'b')
  assert.equal(extractChangeValue({ name: 'ASwitch' }, true), true)
  assert.equal(extractChangeValue({ name: 'AInput' }, 'text'), 'text')
})

test('extractChangeValue unwraps native input events', () => {
  assert.equal(
    extractChangeValue({ name: 'AInput' }, { target: { value: '复现测试' } }),
    '复现测试',
  )
  assert.equal(
    extractChangeValue({ name: 'AInput' }, { target: { checked: false, value: '文本优先' } }),
    '文本优先',
  )
})

test('collectOtherEditingCells excludes persistent cells when requested', () => {
  const cells = {
    '1_name': { rowKey: 1, columnKey: 'name', persistent: false },
    '1_locked': { rowKey: 1, columnKey: 'locked', persistent: true },
    '2_name': { rowKey: 2, columnKey: 'name', persistent: false },
  }
  const others = collectOtherEditingCells(cells, '1_name', { excludePersistent: true })
  assert.equal(others.length, 1)
  assert.equal(others[0]!.rowKey, 2)
})

test('formatWithValueType resolves option labels from options array', () => {
  const options = [
    { label: '选项一', value: 'a' },
    { label: '选项二', value: 'b' },
  ]
  assert.equal(formatWithValueType('a', 'select', options), '选项一')
  assert.equal(formatWithValueType(['a', 'b'], 'checkboxGroup', options), '选项一、选项二')
})

test('formatWithValueType resolves cascader path labels', () => {
  const options = [{ label: '广东', value: 'gd', children: [{ label: '广州', value: 'gz' }] }]
  assert.equal(formatWithValueType(['gd', 'gz'], 'cascader', options), '广东 / 广州')
})
