/*
 * @Description: 日期字段提交格式化（对齐 pro-components dateFormatter）
 */
import dayjs from 'dayjs'
import { runFunction } from '@pro-design-vue/utils'
import type { Entity, ProFormItemType, ProFormPropsType } from '../type'
import { ProFieldType } from '../fieldType'
import covertFormName from './namePath'

export type DateFormatterType = ProFormPropsType['dateFormatter']
export interface DateFieldMeta {
  fieldType: `${ProFieldType}`
  format: string
}
export type DateFormatterMap = Map<string, DateFieldMeta>

const DEFAULT_FORMAT: Partial<Record<`${ProFieldType}`, string>> = {
  [ProFieldType.DATE]: 'YYYY-MM-DD',
  [ProFieldType.DATE_RANGE]: 'YYYY-MM-DD',
  [ProFieldType.TIME]: 'HH:mm:ss',
  [ProFieldType.TIME_RANGE]: 'HH:mm:ss',
}

const isRange = (fieldType: string) =>
  fieldType === ProFieldType.DATE_RANGE || fieldType === ProFieldType.TIME_RANGE

function walkItems(items: ProFormItemType[], map: DateFormatterMap) {
  items.forEach((item) => {
    if (!item) return
    const fieldType = item.fieldType as `${ProFieldType}` | undefined
    const defaultFormat = fieldType ? DEFAULT_FORMAT[fieldType] : undefined
    if (fieldType && defaultFormat) {
      const fieldProps = item.fieldProps
      const customFormat =
        fieldProps && typeof fieldProps === 'object'
          ? (fieldProps.format as string | undefined) ||
            (fieldProps.valueFormat as string | undefined)
          : undefined
      const format = customFormat || defaultFormat
      const name = covertFormName(item.name)?.join('.')
      if (name) map.set(name, { fieldType, format })
    }
    const children = runFunction(item.children)
    if (children) walkItems(children, map)
  })
}

export function createDateFormatterMap(items: ProFormItemType[]): DateFormatterMap {
  const map: DateFormatterMap = new Map()
  walkItems(items ?? [], map)
  return map
}

const toDayjs = (value: any, format: string) => {
  if (dayjs.isDayjs(value)) return value
  if (value && typeof value === 'object' && value._isAMomentObject) return dayjs(value)
  return dayjs(value, format)
}

/** 按 dateFormatter 将日期字段值转换为 string/number/dayjs/自定义格式 */
export function conversionDateValue(
  values: Entity,
  dateFormatter: DateFormatterType,
  map: DateFormatterMap,
): Entity {
  if (dateFormatter === undefined || dateFormatter === null || map.size < 1) return values

  const formatOne = (value: any, meta: DateFieldMeta) => {
    if (value === undefined || value === null || value === '') return value
    if (typeof dateFormatter === 'function') {
      return dateFormatter(toDayjs(value, meta.format), meta.fieldType)
    }
    const dateValue = toDayjs(value, meta.format)
    if (!dateValue.isValid()) return value
    if (dateFormatter === false) return dateValue
    if (dateFormatter === 'number') return dateValue.valueOf()
    const format = dateFormatter === 'string' ? meta.format : dateFormatter
    return dateValue.format(format)
  }

  const walk = (source: Entity, prefix = '') => {
    Object.keys(source).forEach((key) => {
      const fullKey = prefix ? `${prefix}.${key}` : key
      const value = source[key]
      const meta = map.get(fullKey)
      if (meta) {
        source[key] =
          isRange(meta.fieldType) && Array.isArray(value)
            ? value.map((item) => formatOne(item, meta))
            : formatOne(value, meta)
      } else if (
        value &&
        typeof value === 'object' &&
        !dayjs.isDayjs(value) &&
        !Array.isArray(value)
      ) {
        walk(value, fullKey)
      }
    })
  }

  walk(values)
  return values
}
