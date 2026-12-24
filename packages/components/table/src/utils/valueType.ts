import { createVNode } from 'vue'
import { EyeOutlined } from '@ant-design/icons-vue'
import { Avatar, Image, Progress, Rate } from 'ant-design-vue'
import type { ProFieldType } from '@pro-design-vue/components/form'
import type { IntlType } from '@pro-design-vue/components/config-provider'
import { kebabToCamelCase } from '@pro-design-vue/utils'
import dayjs from 'dayjs'

import type { ProTableDateFormatter } from '../components/interface'
import { LRUCache } from './lruCache'
import { extractOptionText, formatDisplayValue, getDefaultDateFormat } from './editableCore'

export interface FormatValueTypeContext {
  index?: number
  valueEnum?: Record<string, any>
  dateFormatter?: ProTableDateFormatter
  record?: any
  column?: any
  /** BCP47 或下划线形式的语言标识，用于相对时间、数字与货币的本地化 */
  locale?: string
  /** 国际化文案读取函数，来自 ProConfigProvider 的 intl */
  getMessage?: IntlType['getMessage']
}

function toIntlLocale(locale?: string): string {
  if (!locale) return 'zh-CN'
  const normalized = locale.replace(/_/g, '-').replace(/-$/, '')
  try {
    new Intl.NumberFormat(normalized)
    return normalized
  } catch {
    return 'zh-CN'
  }
}

function getMessage(context: FormatValueTypeContext, id: string, defaultMessage: string): string {
  return context.getMessage?.(id, defaultMessage) ?? defaultMessage
}

export type ValueType =
  | `${ProFieldType}`
  | 'percent'
  | 'second'
  | 'money'
  | 'dateTime'
  | 'dateTimeRange'
  | 'fromNow'
  | 'code'
  | 'jsonCode'
  | 'index'
  | 'indexBorder'
  | 'avatar'
  | 'image'
  | 'progress'

export type ValueTypeResolver = (
  record: any,
  type: string,
) => ValueType | `${ValueType}` | undefined

export function normalizeValueType(valueType?: string | ValueTypeResolver): string {
  if (!valueType || typeof valueType === 'function') return 'text'
  return valueType.includes('-') ? kebabToCamelCase(valueType) : valueType
}

export function resolveValueType(
  valueType: ValueType | ValueTypeResolver | undefined,
  record: any,
  type = 'table',
): string {
  if (typeof valueType === 'function') {
    return normalizeValueType(valueType(record, type))
  }
  return normalizeValueType(valueType)
}

const normalizedOptionsCache = new WeakMap<any[], Record<string, any>>()

export function normalizeDisplayOptions(options: any): Record<string, any> | undefined {
  if (!options) return undefined
  if (Array.isArray(options)) {
    let result = normalizedOptionsCache.get(options)
    if (!result) {
      result = {}
      options.forEach((option) => {
        if (option === null || option === undefined) return
        if (typeof option !== 'object') {
          result![String(option)] = String(option)
          return
        }
        const value = option.value ?? option.key
        if (value === null || value === undefined) return
        result![String(value)] = option.label ?? option.text ?? option.title ?? option
      })
      normalizedOptionsCache.set(options, result)
    }
    return result
  }
  return options
}

function toDayjs(value: any): dayjs.Dayjs | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (dayjs.isDayjs(value)) return value.isValid() ? value : undefined
  if (value instanceof Date || typeof value === 'string' || typeof value === 'number') {
    const d = dayjs(value)
    return d.isValid() ? d : undefined
  }
  return undefined
}

function formatDateValue(
  value: any,
  valueType: string,
  dateFormatter: ProTableDateFormatter = 'string',
  record?: any,
  column?: any,
): any {
  const d = toDayjs(value)
  if (!d) return value
  if (dateFormatter === false) return value
  if (dateFormatter === 'number') return d.valueOf()
  if (typeof dateFormatter === 'function') {
    return dateFormatter(d, valueType, record, column)
  }
  const defaultFormat =
    valueType === 'time' || valueType === 'timeRange'
      ? getDefaultDateFormat('time')
      : valueType === 'dateTime' || valueType === 'dateTimeRange'
        ? 'YYYY-MM-DD HH:mm:ss'
        : getDefaultDateFormat('date')
  return d.format(defaultFormat)
}

function formatRangeValue(
  value: any,
  valueType: string,
  dateFormatter: ProTableDateFormatter = 'string',
  record?: any,
  column?: any,
): any {
  if (!Array.isArray(value)) return formatDateValue(value, valueType, dateFormatter, record, column)
  return value
    .map((item) => formatDateValue(item, valueType, dateFormatter, record, column))
    .join(' ~ ')
}

function formatSeconds(value: any, context: FormatValueTypeContext): any {
  const total = Number(value)
  if (!Number.isFinite(total)) return value
  const second = getMessage(context, 'valueType.second', '秒')
  const minute = getMessage(context, 'valueType.minute', '分')
  const hour = getMessage(context, 'valueType.hour', '小时')
  if (total < 60) return `${total}${second}`
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  if (minutes < 60)
    return seconds ? `${minutes}${minute}${seconds}${second}` : `${minutes}${minute}`
  const hours = Math.floor(minutes / 60)
  const restMinutes = minutes % 60
  return restMinutes || seconds
    ? `${hours}${hour}${restMinutes ? `${restMinutes}${minute}` : ''}${
        seconds ? `${seconds}${second}` : ''
      }`
    : `${hours}${hour}`
}

function toFiniteNumber(value: any): number | undefined {
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

function formatNumber(value: any, context: FormatValueTypeContext): any {
  const number = toFiniteNumber(value)
  return number === undefined ? value : number.toLocaleString(toIntlLocale(context.locale))
}

function formatNumberRange(value: any, context: FormatValueTypeContext): any {
  if (!Array.isArray(value)) return formatNumber(value, context)
  return value.map((item) => formatNumber(item, context)).join(' ~ ')
}

function formatMoney(value: any, context: FormatValueTypeContext): any {
  const number = toFiniteNumber(value)
  if (number === undefined) return value
  const symbol = getMessage(context, 'moneySymbol', '¥')
  return `${symbol}${number.toLocaleString(toIntlLocale(context.locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const FROM_NOW_UNITS: Array<[number, Intl.RelativeTimeFormatUnit]> = [
  [60, 'minute'],
  [3600, 'hour'],
  [86400, 'day'],
  [2592000, 'month'],
  [31536000, 'year'],
]

function formatFromNow(value: any, context: FormatValueTypeContext): any {
  const d = toDayjs(value)
  if (!d) return value
  const diff = d.valueOf() - Date.now()
  const future = diff > 0
  const seconds = Math.abs(diff) / 1000
  if (seconds < 60) {
    return getMessage(
      context,
      future ? 'valueType.soon' : 'valueType.justNow',
      future ? '即将' : '刚刚',
    )
  }
  let unit = FROM_NOW_UNITS[0]!
  for (const item of FROM_NOW_UNITS) {
    if (Math.round(seconds / item[0]) >= 1) unit = item
  }
  const amount = Math.round(seconds / unit[0])
  return new Intl.RelativeTimeFormat(toIntlLocale(context.locale), {
    numeric: 'auto',
  }).format(future ? amount : -amount, unit[1])
}

function stringifyJson(value: any): string {
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2) ?? String(value)
  } catch {
    return String(value)
  }
}

function toTextValueEnum(valueEnum: Record<string, any> | undefined) {
  if (!valueEnum) return undefined
  return Object.fromEntries(
    Object.entries(valueEnum).map(([key, option]) => {
      if (option && typeof option === 'object') {
        const label = option.text ?? option.label ?? option.title
        return [key, label ?? option]
      }
      return [key, option]
    }),
  )
}

const formatResultCache = new LRUCache<string, any>(500)

// VNode results are shared between cells when cached, and index values depend on the row context,
// so these value types must always be formatted per cell.
const UNCACHEABLE_VALUE_TYPES = new Set([
  'index',
  'indexBorder',
  'code',
  'jsonCode',
  'color',
  'rate',
  'slider',
  'avatar',
  'image',
  'progress',
  'fromNow',
])

const OPTION_VALUE_TYPES = new Set([
  'select',
  'checkboxGroup',
  'radioGroup',
  'treeSelect',
  'cascader',
])

const DATE_VALUE_TYPES = new Set([
  'date',
  'dateRange',
  'time',
  'timeRange',
  'dateTime',
  'dateTimeRange',
])

const optionsKeyMap = new WeakMap<object, string>()

function getOptionsCacheKey(options: any): string | undefined {
  if (options === undefined) return ''
  if (options === null || typeof options !== 'object') {
    return typeof options === 'function' ? undefined : JSON.stringify(options)
  }
  const cachedKey = optionsKeyMap.get(options)
  if (cachedKey) return cachedKey
  let key: string | undefined
  try {
    key = JSON.stringify(options)
  } catch {
    key = undefined
  }
  if (key !== undefined) optionsKeyMap.set(options, key)
  return key
}

function toCacheKeyPart(item: any): string | undefined {
  if (dayjs.isDayjs(item)) return `dayjs:${item.valueOf()}`
  if (item === null || item === undefined) return String(item)
  if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
    return `${typeof item}:${String(item)}`
  }
  return undefined
}

function getFormatCacheKey(
  value: any,
  valueType: string,
  options?: any,
  context: FormatValueTypeContext = {},
): string | undefined {
  if (UNCACHEABLE_VALUE_TYPES.has(valueType)) return undefined
  // context.valueEnum is only a fallback for missing options, so options alone cannot identify the result.
  if (!options && context.valueEnum !== undefined) return undefined
  const optionsKey = getOptionsCacheKey(options)
  if (optionsKey === undefined) return undefined
  let suffix = `:${valueType}:${optionsKey}`
  if (context.locale) suffix += `:${context.locale}`
  if (typeof context.dateFormatter === 'function') return undefined
  if (DATE_VALUE_TYPES.has(valueType) && context.dateFormatter !== undefined) {
    suffix += `:${context.dateFormatter}`
  }

  if (Array.isArray(value)) {
    const parts: string[] = []
    for (const item of value) {
      const part = toCacheKeyPart(item)
      if (part === undefined) return undefined
      parts.push(part)
    }
    return `array:${parts.join('|')}${suffix}`
  }
  const part = toCacheKeyPart(value)
  return part === undefined ? undefined : `value:${part}${suffix}`
}

function formatWithValueTypeInternal(
  value: any,
  valueType: string,
  options?: any,
  context: FormatValueTypeContext = {},
): any {
  const normalized = normalizeValueType(valueType)

  if (normalized === 'index') return (context.index ?? 0) + 1
  if (normalized === 'indexBorder') {
    return createVNode(
      'span',
      {
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '28px',
          height: '24px',
          padding: '0 8px',
          border: '1px solid #91caff',
          background: '#e6f4ff',
          color: '#1677ff',
          borderRadius: '6px',
          fontWeight: 600,
          lineHeight: 1,
        },
      },
      String((context.index ?? 0) + 1),
    )
  }

  if (value === null || value === undefined || value === '') return value

  // Resolved lazily: option text maps are only needed by the option based value types.
  const valueEnum = normalizeDisplayOptions(options) ?? context.valueEnum

  if (normalized === 'date')
    return formatDateValue(value, 'date', context.dateFormatter, context.record, context.column)
  if (normalized === 'dateRange')
    return formatRangeValue(
      value,
      'dateRange',
      context.dateFormatter,
      context.record,
      context.column,
    )
  if (normalized === 'time')
    return formatDateValue(value, 'time', context.dateFormatter, context.record, context.column)
  if (normalized === 'timeRange')
    return formatRangeValue(
      value,
      'timeRange',
      context.dateFormatter,
      context.record,
      context.column,
    )
  if (normalized === 'dateTime')
    return formatDateValue(value, 'dateTime', context.dateFormatter, context.record, context.column)
  if (normalized === 'dateTimeRange')
    return formatRangeValue(
      value,
      'dateTimeRange',
      context.dateFormatter,
      context.record,
      context.column,
    )
  if (normalized === 'fromNow') return formatFromNow(value, context)

  if (normalized === 'password') return '••••••'
  if (normalized === 'switch') {
    return value
      ? getMessage(context, 'valueType.yes', '是')
      : getMessage(context, 'valueType.no', '否')
  }
  if (normalized === 'digit') return formatNumber(value, context)
  if (normalized === 'digitRange') return formatNumberRange(value, context)
  if (normalized === 'money') return formatMoney(value, context)
  if (normalized === 'percent') {
    const number = Number(value)
    return Number.isFinite(number) ? `${Math.round(number * 10000) / 100}%` : value
  }
  if (normalized === 'second') return formatSeconds(value, context)

  if ((normalized === 'cascader' || normalized === 'treeSelect') && Array.isArray(options)) {
    return extractOptionText(value, options, normalized) ?? value
  }
  if (OPTION_VALUE_TYPES.has(normalized)) {
    return formatDisplayValue(value, toTextValueEnum(valueEnum))
  }

  if (normalized === 'code') {
    return createVNode(
      'code',
      { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-all' } },
      String(value),
    )
  }
  if (normalized === 'jsonCode') {
    return createVNode(
      'pre',
      { style: { margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' } },
      stringifyJson(value),
    )
  }
  if (normalized === 'color') {
    return createVNode(
      'span',
      { style: { position: 'relative', display: 'inline-block', paddingInlineStart: '26px' } },
      [
        createVNode('span', {
          style: {
            position: 'absolute',
            insetInlineStart: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'inline-block',
            width: '18px',
            height: '18px',
            borderRadius: '4px',
            backgroundColor: String(value),
            border: '1px solid rgba(0, 0, 0, 0.18)',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.18)',
          },
        }),
        createVNode('span', null, String(value)),
      ],
    )
  }
  if (normalized === 'rate') {
    const number = toFiniteNumber(value)
    if (number === undefined) return value
    return createVNode(Rate, {
      value: number,
      allowHalf: true,
      disabled: true,
      style: { fontSize: '16px', lineHeight: 1, margin: 0, padding: 0 },
    })
  }
  if (normalized === 'slider') {
    const number = toFiniteNumber(value)
    if (number === undefined) return value
    const percent = Math.min(100, Math.max(0, number))
    return createVNode(
      'span',
      { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
      [
        createVNode(
          'span',
          {
            style: {
              display: 'inline-block',
              width: '96px',
              height: '6px',
              background: '#f5f5f5',
              borderRadius: '3px',
              overflow: 'hidden',
            },
          },
          [
            createVNode('span', {
              style: {
                display: 'block',
                width: `${percent}%`,
                height: '100%',
                background: '#1677ff',
              },
            }),
          ],
        ),
        createVNode('span', { style: { color: '#1677ff', fontWeight: 600 } }, String(number)),
      ],
    )
  }
  if (normalized === 'avatar') {
    return createVNode(Avatar, { src: value, size: 22, shape: 'circle' })
  }
  if (normalized === 'image') {
    return createVNode(Image, {
      src: value,
      width: 32,
      height: 32,
      preview: { src: value },
      previewMask: () =>
        createVNode(
          'span',
          {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: '16px',
            },
          },
          [createVNode(EyeOutlined)],
        ),
    })
  }
  if (normalized === 'progress') {
    const number = toFiniteNumber(value)
    return createVNode(Progress, { percent: number ?? 0, size: 'small' })
  }

  return formatDisplayValue(value, toTextValueEnum(valueEnum))
}

export function formatWithValueType(
  value: any,
  valueType: string,
  options?: any,
  context: FormatValueTypeContext = {},
): any {
  const normalized = normalizeValueType(valueType)
  const normalizedContext = {
    ...context,
    dateFormatter: context.dateFormatter ?? 'string',
  }
  const cacheKey = getFormatCacheKey(value, normalized, options, normalizedContext)
  if (cacheKey !== undefined) {
    const cached = formatResultCache.get(cacheKey)
    if (cached !== undefined) return cached
  }
  const result = formatWithValueTypeInternal(value, normalized, options, normalizedContext)
  // Only primitives are safe to share between cells.
  if (cacheKey !== undefined && (result === null || typeof result !== 'object')) {
    formatResultCache.set(cacheKey, result)
  }
  return result
}
