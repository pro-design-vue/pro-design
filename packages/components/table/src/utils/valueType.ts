import { createVNode } from 'vue'
import { Avatar, Image, Progress } from 'ant-design-vue'
import type { ProFieldType } from '@pro-design-vue/components/form'
import { kebabToCamelCase } from '@pro-design-vue/utils'
import dayjs from 'dayjs'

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

function formatDateValue(value: any, format?: string): any {
  if (!dayjs.isDayjs(value)) return value
  if (!value.isValid()) return value
  return value.format(format ?? 'YYYY-MM-DD')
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

export function formatWithValueType(
  value: any,
  valueType: string,
  options?: any,
  format?: string,
  context: { index?: number; valueEnum?: Record<string, any> } = {},
): any {
  if (value === null || value === undefined || value === '') return value

  const normalized = normalizeValueType(valueType)
  const valueEnum = normalizeDisplayOptions(options) ?? context.valueEnum
  const textValueEnum = toTextValueEnum(valueEnum)

  if (normalized === 'date') return formatDateValue(value, format)
  if (normalized === 'dateRange') return formatRangeValue(value, format ?? 'YYYY-MM-DD')
  if (normalized === 'time') return formatDateValue(value, format ?? getDefaultDateFormat('time'))
  if (normalized === 'timeRange')
    return formatRangeValue(value, format ?? getDefaultDateFormat('time'))

  if (normalized === 'password') return '••••••'
  if (normalized === 'switch') return value ? '是' : '否'
  if (normalized === 'percent') {
    const number = Number(value)
    return Number.isFinite(number) ? `${Math.round(number * 10000) / 100}%` : value
  }
  if (normalized === 'second') return formatSeconds(value)
  if (normalized === 'index' || normalized === 'indexBorder') return (context.index ?? 0) + 1

  if (normalized === 'cascader' && Array.isArray(options)) {
    return extractOptionText(value, options, 'cascader') ?? value
  }
  if (['select', 'checkboxGroup', 'radioGroup', 'treeSelect', 'cascader'].includes(normalized)) {
    return formatDisplayValue(value, textValueEnum, format)
  }

  if (normalized === 'avatar') {
    return createVNode(Avatar, { src: value, size: 22, shape: 'circle' })
  }
  if (normalized === 'image') {
    return createVNode(Image, { src: value, width: 32, height: 32, preview: { src: value } })
  }
  if (normalized === 'progress') {
    return createVNode(Progress, { percent: Number(value) || 0, size: 'small' })
  }

  return formatDisplayValue(value, textValueEnum, format)
}
