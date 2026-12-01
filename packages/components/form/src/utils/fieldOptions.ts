import { isObject, runFunction, set } from '@pro-design-vue/utils'
import type { Entity, NamePath } from '../type'
import covertFormName from './namePath'

export function shouldTrackDependencyValue(value: unknown): boolean {
  return value !== null && value !== undefined
}

export function setDependencyParam(query: Entity, namePath: NamePath, value: unknown): void {
  const path = covertFormName(namePath)
  if (!path || path.length === 0) return
  set(query, path, value)
}

export function resolveValueEnum(valueEnum: any, formData: Entity, rowData?: Entity): any {
  return runFunction(valueEnum, formData, rowData)
}

export function formatOptions(
  options: (string | number | Record<string, any>)[],
  fieldNames: { label: string; value: string; children: string },
): Record<string, any>[] {
  return options.map((option) => {
    if (!isObject(option)) {
      return { label: option, value: option }
    }
    const opt = option as Record<string, any>
    opt.label = opt[fieldNames.label]
    opt.value = opt[fieldNames.value]
    opt.children = opt[fieldNames.children]

    if (opt.text) {
      opt.label = opt.text
    }
    if (Array.isArray(opt.options) && opt.options.length) {
      opt.options = formatOptions(opt.options, fieldNames)
    }
    if (Array.isArray(opt.children) && opt.children.length) {
      opt.children = formatOptions(opt.children, fieldNames)
    }
    return opt
  })
}

export function normalizeFieldRequestResult(
  result: any,
  fieldNames: { label: string; value: string; children: string },
): { options: Record<string, any>[]; total: number } {
  if (Array.isArray(result)) {
    return { options: formatOptions(result, fieldNames), total: result.length }
  }
  if (
    result &&
    typeof result === 'object' &&
    result.success !== false &&
    Array.isArray(result.data)
  ) {
    return {
      options: formatOptions(result.data, fieldNames),
      total: typeof result.total === 'number' ? result.total : result.data.length,
    }
  }
  return { options: [], total: 0 }
}
