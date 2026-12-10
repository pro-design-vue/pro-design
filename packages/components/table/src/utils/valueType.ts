import { createVNode } from 'vue'
import { EyeOutlined } from '@ant-design/icons-vue'
import { Avatar, Image, Progress, Rate } from 'ant-design-vue'
import type { ProFieldType } from '@pro-design-vue/components/form'
import { kebabToCamelCase } from '@pro-design-vue/utils'
import dayjs from 'dayjs'

import { LRUCache } from './lruCache'
import { extractOptionText, formatDisplayValue, getDefaultDateFormat } from './editable'

export type ValueType =
  | `${ProFieldType}`
  | 'percent'
  | 'second'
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

export function normalizeDisplayOptions(options: any): Record<string, any> | undefined {
  if (!options) return undefined
  if (Array.isArray(options)) {
    const result: Record<string, any> = {}
    options.forEach((option) => {
      if (option === null || option === undefined) return
      if (typeof option !== 'object') {
        result[String(option)] = String(option)
        return
      }
      const value = option.value ?? option.key
      if (value === null || value === undefined) return
      result[String(value)] = option.label ?? option.text ?? option.title ?? option
    })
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

function formatDateValue(value: any, format?: string): any {
  const d = toDayjs(value)
  if (!d) return value
  return d.format(format ?? 'YYYY-MM-DD')
}

function formatRangeValue(value: any, format?: string): any {
  if (!Array.isArray(value)) return formatDateValue(value, format)
  return value.map((item) => formatDateValue(item, format)).join(' ~ ')
}

function formatSeconds(value: any): any {
  const total = Number(value)
  if (!Number.isFinite(total)) return value
  if (total < 60) return `${total}秒`
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  if (minutes < 60) return seconds ? `${minutes}分${seconds}秒` : `${minutes}分`
  const hours = Math.floor(minutes / 60)
  const restMinutes = minutes % 60
  return restMinutes || seconds
    ? `${hours}小时${restMinutes ? `${restMinutes}分` : ''}${seconds ? `${seconds}秒` : ''}`
    : `${hours}小时`
}

function toFiniteNumber(value: any): number | undefined {
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

function formatNumber(value: any): any {
  const number = toFiniteNumber(value)
  return number === undefined ? value : number.toLocaleString('zh-CN')
}

function formatNumberRange(value: any): any {
  if (!Array.isArray(value)) return formatNumber(value)
  return value.map(formatNumber).join(' ~ ')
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

function getFormatCacheKey(
  value: any,
  valueType: string,
  options?: any,
): string | undefined {
  if (dayjs.isDayjs(value)) {
    return `dayjs:${value.format()}:${valueType}:${JSON.stringify(options)}`
  }
  if (Array.isArray(value)) {
    const serializable = value.every(
      (v) =>
        v === null ||
        v === undefined ||
        typeof v === 'string' ||
        typeof v === 'number' ||
        typeof v === 'boolean' ||
        dayjs.isDayjs(v),
    )
    if (!serializable) return undefined
    return `array:${JSON.stringify(value)}:${valueType}:${JSON.stringify(options)}`
  }
  if (
    value !== null &&
    value !== undefined &&
    typeof value !== 'string' &&
    typeof value !== 'number' &&
    typeof value !== 'boolean'
  ) {
    return undefined
  }
  return `prim:${String(value)}:${valueType}:${JSON.stringify(options)}`
}

function formatWithValueTypeInternal(
  value: any,
  valueType: string,
  options?: any,
  context: { index?: number; valueEnum?: Record<string, any> } = {},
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

  const valueEnum = normalizeDisplayOptions(options) ?? context.valueEnum
  const textValueEnum = toTextValueEnum(valueEnum)

  if (normalized === 'date') return formatDateValue(value)
  if (normalized === 'dateRange') return formatRangeValue(value)
  if (normalized === 'time') return formatDateValue(value, getDefaultDateFormat('time'))
  if (normalized === 'timeRange') return formatRangeValue(value, getDefaultDateFormat('time'))

  if (normalized === 'password') return '••••••'
  if (normalized === 'switch') return value ? '是' : '否'
  if (normalized === 'digit') return formatNumber(value)
  if (normalized === 'digitRange') return formatNumberRange(value)
  if (normalized === 'percent') {
    const number = Number(value)
    return Number.isFinite(number) ? `${Math.round(number * 10000) / 100}%` : value
  }
  if (normalized === 'second') return formatSeconds(value)

  if (normalized === 'cascader' && Array.isArray(options)) {
    return extractOptionText(value, options, 'cascader') ?? value
  }
  if (['select', 'checkboxGroup', 'radioGroup', 'treeSelect', 'cascader'].includes(normalized)) {
    return formatDisplayValue(value, textValueEnum)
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
      { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
      [
        createVNode('span', {
          style: {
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

  return formatDisplayValue(value, textValueEnum)
}

export function formatWithValueType(
  value: any,
  valueType: string,
  options?: any,
  context: { index?: number; valueEnum?: Record<string, any> } = {},
): any {
  const normalized = normalizeValueType(valueType)
  const cacheKey = getFormatCacheKey(value, normalized, options)
  if (cacheKey) {
    if (formatResultCache.has(cacheKey)) {
      return formatResultCache.get(cacheKey)
    }
  }
  const result = formatWithValueTypeInternal(value, normalized, options, context)
  if (cacheKey) {
    formatResultCache.set(cacheKey, result)
  }
  return result
}
