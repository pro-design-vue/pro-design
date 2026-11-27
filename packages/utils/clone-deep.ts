/*
 * @Author: shen
 * @Date: 2026-10-16 11:00:00
 * @LastEditors: shen
 * @LastEditTime: 2026-11-27 10:00:00
 * @Description: Deep clone with a fast path for plain data and lodash fallback
 */
import { cloneDeep as _cloneDeep } from 'lodash-unified'

const hasStructuredClone = typeof structuredClone === 'function'

function isStructuredCloneable(value: unknown, seen: WeakSet<object>): boolean {
  if (value === null || typeof value !== 'object') {
    return typeof value !== 'function' && typeof value !== 'symbol'
  }

  if (seen.has(value)) return true
  seen.add(value)

  const prototype = Object.getPrototypeOf(value)

  if (Array.isArray(value)) {
    return value.every((item) => isStructuredCloneable(item, seen))
  }

  if (prototype === Object.prototype) {
    if (Object.getOwnPropertySymbols(value).length > 0) return false
    return Object.values(value).every((item) => isStructuredCloneable(item, seen))
  }

  if (value instanceof Date || value instanceof RegExp) return true

  if (value instanceof Map) {
    return [...value].every(
      ([key, item]) => isStructuredCloneable(key, seen) && isStructuredCloneable(item, seen),
    )
  }

  if (value instanceof Set) {
    return [...value].every((item) => isStructuredCloneable(item, seen))
  }

  return false
}

/**
 * Deep clone an object.
 *
 * Uses native `structuredClone` for plain data (objects, arrays, Date, RegExp,
 * Map, Set). Falls back to lodash's `cloneDeep` for class instances, functions,
 * symbols, DOM nodes, Vue reactive proxies, and other values whose prototype
 * or identity must be preserved.
 */
export function cloneDeep<T>(value: T): T {
  if (!hasStructuredClone || value === null || typeof value !== 'object') {
    return _cloneDeep(value)
  }

  if (!isStructuredCloneable(value, new WeakSet())) {
    return _cloneDeep(value)
  }

  try {
    return structuredClone(value)
  } catch {
    return _cloneDeep(value)
  }
}
