import type { NamePath } from '../type'

export interface FormListRenderOptions {
  canAdd?: boolean
  hasSlot?: boolean
}

export function shouldRenderFormList(
  name: NamePath | undefined,
  items: unknown[],
  options: FormListRenderOptions = {},
): boolean {
  if (name === undefined || name === null) return false
  if (Array.isArray(name) && name.length === 0) return false
  if (items.length > 0) return true
  return Boolean(options.canAdd || options.hasSlot)
}

export function canRemoveRow(count: number, min?: number): boolean {
  return count > (min ?? 0)
}

export function canCopyRow(count: number, max?: number): boolean {
  return max === undefined || count < max
}
