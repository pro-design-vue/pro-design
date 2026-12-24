import assert from 'node:assert/strict'
import test from 'node:test'
import { EyeOutlined } from '@ant-design/icons-vue'
import { Image, Rate } from 'ant-design-vue'
import { enUSIntl } from '../../config-provider/src/intl'
import dayjs from 'dayjs'

import type { ProTableDateFormatter } from '../src/components/interface'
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
  const color = formatWithValueType('#1677ff', 'color')
  assert.equal(color.type, 'span')
  assert.equal(color.props?.style?.paddingInlineStart, '26px')
  assert.equal(color.children?.[0]?.props?.style?.position, 'absolute')
  assert.equal(color.children?.[0]?.props?.style?.width, '18px')
  assert.equal(color.children?.[0]?.props?.style?.height, '18px')
  assert.equal(color.children?.[0]?.props?.style?.border, '1px solid rgba(0, 0, 0, 0.18)')
  assert.equal(color.children?.[0]?.props?.style?.boxShadow, '0 1px 3px rgba(0, 0, 0, 0.18)')
  assert.equal(color.children?.[0]?.props?.style?.borderRadius, '4px')

  const rate = formatWithValueType(4.5, 'rate')
  assert.equal(rate.type, Rate)
  assert.equal(rate.props?.style?.fontSize, '16px')
  assert.equal(rate.props?.style?.lineHeight, 1)
  assert.equal(rate.props?.style?.margin, 0)
  assert.equal(rate.props?.style?.padding, 0)

  const slider = formatWithValueType(60, 'slider')
  assert.equal(slider.type, 'span')
  assert.equal(slider.props?.style?.display, 'inline-flex')
  assert.equal(slider.props?.style?.gap, '8px')
  assert.ok(Array.isArray(slider.children))
  assert.equal(slider.children?.[0]?.props?.style?.width, '96px')
  assert.equal(slider.children?.[0]?.props?.style?.height, '6px')
  assert.equal(slider.children?.[0]?.props?.style?.background, '#f5f5f5')
  assert.equal(slider.children?.[0]?.props?.style?.borderRadius, '3px')
  assert.equal(slider.children?.[0]?.props?.style?.overflow, 'hidden')
  assert.equal(slider.children?.[0]?.children?.[0]?.props?.style?.width, '60%')
  assert.equal(slider.children?.[0]?.children?.[0]?.props?.style?.height, '100%')
  assert.equal(slider.children?.[0]?.children?.[0]?.props?.style?.background, '#1677ff')
  assert.equal(slider.children?.[1]?.props?.style?.color, '#1677ff')
  assert.equal(slider.children?.[1]?.props?.style?.fontWeight, 600)
  assert.equal(slider.children?.[1]?.children, '60')
  assert.equal(formatWithValueType(150, 'slider').children[0].children[0].props.style.width, '100%')
  assert.equal(formatWithValueType(-10, 'slider').children[0].children[0].props.style.width, '0%')

  const image = formatWithValueType('/table.png', 'image')
  assert.equal(image.type, Image)
  const mask = image.props?.previewMask?.()
  assert.equal(mask?.type, 'span')
  assert.equal(mask?.children?.[0]?.type, EyeOutlined)
  assert.equal(mask?.props?.style?.display, 'inline-flex')
  assert.equal(mask?.props?.style?.color, '#fff')
  assert.equal(mask?.props?.style?.fontSize, '16px')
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
  assert.equal(bordered.props?.style?.minWidth, '28px')
  assert.equal(bordered.props?.style?.height, '24px')
  assert.equal(bordered.props?.style?.padding, '0 8px')
  assert.equal(bordered.props?.style?.border, '1px solid #91caff')
  assert.equal(bordered.props?.style?.background, '#e6f4ff')
  assert.equal(bordered.props?.style?.color, '#1677ff')
  assert.equal(bordered.props?.style?.borderRadius, '6px')
  assert.equal(bordered.props?.style?.fontWeight, 600)
  assert.equal(bordered.props?.style?.lineHeight, 1)
  assert.equal(bordered.children, '1')
})

test('formatWithValueType accepts string, Date and number as date/time input', () => {
  assert.equal(formatWithValueType('2026-12-08', 'date'), '2026-12-08')
  assert.equal(formatWithValueType(new Date('2026-12-08T10:11:12'), 'date'), '2026-12-08')
  assert.equal(formatWithValueType(new Date('2026-12-08T10:11:12').getTime(), 'date'), '2026-12-08')
  assert.equal(formatWithValueType('10:11:12', 'time'), '10:11:12')
  assert.equal(
    formatWithValueType(['2026-12-08', '2026-12-09'], 'dateRange'),
    '2026-12-08 ~ 2026-12-09',
  )
})

test('formatWithValueType supports dateTime, dateTimeRange, fromNow and money', () => {
  const start = dayjs('2026-12-08T10:11:12')
  const end = dayjs('2026-12-09T11:12:13')
  assert.equal(formatWithValueType(start, 'dateTime'), '2026-12-08 10:11:12')
  assert.equal(
    formatWithValueType([start, end], 'dateTimeRange'),
    '2026-12-08 10:11:12 ~ 2026-12-09 11:12:13',
  )
  assert.equal(
    formatWithValueType(start, 'dateTime', undefined, { dateFormatter: 'number' }),
    start.valueOf(),
  )
  assert.equal(formatWithValueType(dayjs().subtract(3, 'minute'), 'fromNow'), '3分钟前')
  assert.equal(formatWithValueType(dayjs().add(2, 'hour'), 'fromNow'), '2小时后')
  assert.equal(formatWithValueType(dayjs().subtract(10, 'second'), 'fromNow'), '刚刚')
  assert.equal(formatWithValueType(dayjs().subtract(3599, 'second'), 'fromNow'), '1小时前')
  assert.equal(formatWithValueType('invalid', 'fromNow'), 'invalid')
  assert.equal(formatWithValueType(12345.6, 'money'), '¥12,345.60')
  assert.equal(formatWithValueType('abc', 'money'), 'abc')
})

test('formatWithValueType localizes Chinese display strings via intl context', () => {
  const en = { locale: enUSIntl.locale, getMessage: enUSIntl.getMessage }
  assert.equal(formatWithValueType(true, 'switch', undefined, en), 'Yes')
  assert.equal(formatWithValueType(0, 'switch', undefined, en), 'No')
  assert.equal(formatWithValueType(3661, 'second', undefined, en), '1h1min1s')
  assert.equal(formatWithValueType(12345.6, 'money', undefined, en), '$12,345.60')
  assert.equal(formatWithValueType(12345.6, 'digit', undefined, en), '12,345.6')
  assert.equal(
    formatWithValueType(dayjs().subtract(3, 'minute'), 'fromNow', undefined, en),
    '3 minutes ago',
  )
  assert.equal(formatWithValueType(dayjs().add(2, 'hour'), 'fromNow', undefined, en), 'in 2 hours')
  assert.equal(
    formatWithValueType(dayjs().subtract(10, 'second'), 'fromNow', undefined, en),
    'just now',
  )
})

test('formatWithValueType keeps index values bound to their row context', () => {
  assert.equal(formatWithValueType(undefined, 'index', undefined, { index: 0 }), 1)
  assert.equal(formatWithValueType(undefined, 'index', undefined, { index: 9 }), 10)
  const first = formatWithValueType(undefined, 'indexBorder', undefined, { index: 0 })
  const second = formatWithValueType(undefined, 'indexBorder', undefined, { index: 1 })
  assert.notEqual(first, second)
})

test('formatWithValueType never shares VNode results between cells', () => {
  const first = formatWithValueType(50, 'progress')
  const second = formatWithValueType(50, 'progress')
  assert.notEqual(first, second)
  assert.notEqual(formatWithValueType('#fff', 'color'), formatWithValueType('#fff', 'color'))
  assert.notEqual(formatWithValueType('a', 'code'), formatWithValueType('a', 'code'))
})

test('formatWithValueType distinguishes value types and value enums in the cache', () => {
  assert.equal(formatWithValueType(0, 'switch'), '否')
  assert.equal(formatWithValueType('0', 'switch'), '是')
  const genderEnum = { 1: { text: '男' } }
  const statusEnum = { 1: { text: '启用' } }
  assert.equal(formatWithValueType(1, 'select', genderEnum), '男')
  assert.equal(formatWithValueType(1, 'select', statusEnum), '启用')
  assert.equal(formatWithValueType(1, 'select', undefined, { valueEnum: statusEnum }), '启用')
  assert.equal(formatWithValueType(1, 'select', undefined, { valueEnum: genderEnum }), '男')
})

test('formatWithValueType resolves treeSelect labels recursively', () => {
  const treeData = [
    {
      title: '华东',
      value: 'east',
      children: [
        { title: '上海', value: 'shanghai' },
        { title: '杭州', value: 'hangzhou' },
      ],
    },
    { title: '华北', value: 'north', children: [{ title: '北京', value: 'beijing' }] },
  ]
  assert.equal(formatWithValueType('shanghai', 'treeSelect', treeData), '上海')
  assert.equal(formatWithValueType('beijing', 'treeSelect', treeData), '北京')
  assert.equal(formatWithValueType(['shanghai', 'hangzhou'], 'treeSelect', treeData), '上海、杭州')
  // unknown value falls back to raw value
  assert.equal(formatWithValueType('unknown', 'treeSelect', treeData), 'unknown')
})

test('formatWithValueType resolves cascader path labels', () => {
  const options = [
    {
      label: '广东',
      value: 'gd',
      children: [
        { label: '广州', value: 'gz' },
        { label: '深圳', value: 'sz' },
      ],
    },
  ]
  assert.equal(formatWithValueType(['gd', 'gz'], 'cascader', options), '广东 / 广州')
  assert.equal(formatWithValueType('gz', 'cascader', options), '广东 / 广州')
})

test('formatWithValueType dateFormatter supports string/number/false and function', () => {
  const d = dayjs('2026-12-08')
  const d2 = dayjs('2026-12-09')

  // 'string' default format
  assert.equal(formatWithValueType(d, 'date', undefined, { dateFormatter: 'string' }), '2026-12-08')
  assert.equal(
    formatWithValueType('10:11:12', 'time', undefined, { dateFormatter: 'string' }),
    '10:11:12',
  )

  // 'number' returns timestamp
  assert.equal(formatWithValueType(d, 'date', undefined, { dateFormatter: 'number' }), d.valueOf())

  // false returns original value
  assert.equal(formatWithValueType(d, 'date', undefined, { dateFormatter: false }), d)

  // function returns custom string and receives record/column
  const record = { id: 1 }
  const column = { dataIndex: 'createdAt' }
  assert.equal(
    formatWithValueType(d, 'date', undefined, {
      dateFormatter: (dayjsValue, valueType, rec, col) =>
        `${valueType}-${col.dataIndex}-${dayjsValue.format('YYYY/MM/DD')}-${rec.id}`,
      record,
      column,
    }),
    'date-createdAt-2026/12/08-1',
  )

  // dateRange/timeRange behavior
  assert.equal(
    formatWithValueType([d, d2], 'dateRange', undefined, { dateFormatter: 'string' }),
    '2026-12-08 ~ 2026-12-09',
  )
  assert.equal(
    formatWithValueType([d, d2], 'dateRange', undefined, { dateFormatter: 'number' }),
    `${d.valueOf()} ~ ${d2.valueOf()}`,
  )
  const t1 = dayjs('2026-12-08T10:11:12')
  const t2 = dayjs('2026-12-08T11:12:13')
  assert.equal(
    formatWithValueType([t1, t2], 'timeRange', undefined, { dateFormatter: 'number' }),
    `${t1.valueOf()} ~ ${t2.valueOf()}`,
  )

  // non-date valueType ignores dateFormatter
  assert.equal(
    formatWithValueType('hello', 'text', undefined, { dateFormatter: 'number' }),
    'hello',
  )
})

test('formatWithValueType applies function dateFormatter element-wise for dateRange', () => {
  const d = dayjs('2026-12-08')
  const d2 = dayjs('2026-12-09')
  assert.equal(
    formatWithValueType([d, d2], 'dateRange', undefined, {
      dateFormatter: (dayjsValue) => dayjsValue.format('YYYY/MM/DD'),
    }),
    '2026/12/08 ~ 2026/12/09',
  )
})

test('formatWithValueType applies function dateFormatter element-wise for timeRange', () => {
  const t1 = dayjs('2026-12-08T10:11:12')
  const t2 = dayjs('2026-12-08T11:12:13')
  assert.equal(
    formatWithValueType([t1, t2], 'timeRange', undefined, {
      dateFormatter: (dayjsValue) => dayjsValue.format('HH:mm'),
    }),
    '10:11 ~ 11:12',
  )
})

test('formatWithValueType does not cache function dateFormatter but caches string dateFormatter', () => {
  const d = dayjs('2026-12-08')

  const fnFormatter = ((dayjsValue: dayjs.Dayjs) =>
    dayjsValue.clone()) as unknown as ProTableDateFormatter
  const fnFirst = formatWithValueType(d, 'date', undefined, { dateFormatter: fnFormatter })
  const fnSecond = formatWithValueType(d, 'date', undefined, { dateFormatter: fnFormatter })
  assert.notEqual(fnFirst, fnSecond)
  assert.equal(fnFirst.valueOf(), fnSecond.valueOf())

  const strFirst = formatWithValueType(d, 'date', undefined, { dateFormatter: 'string' })
  const strSecond = formatWithValueType(d, 'date', undefined, { dateFormatter: 'string' })
  assert.equal(strFirst, strSecond)
})
