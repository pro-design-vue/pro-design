/*
 * @Author: shen
 * @Date: 2023-08-14 09:25:30
 * @LastEditors: shen
 * @LastEditTime: 2025-08-29 13:46:42
 * @Description:
 */
import type { ShallowRef, ComputedRef } from 'vue'

import { computed, shallowRef } from 'vue'

export type Linkage = {
  hiddenKeys: ShallowRef<string[]>
  allHiddenKeys: ComputedRef<(string | undefined)[]>
  disabledKeys: ShallowRef<string[]>
  allDisabledKeys: ComputedRef<(string | undefined)[]>
  refreshTokens: ShallowRef<Record<string, number>>
  updateHiddenKeys: (fieldKey: string, keys: string | string[]) => void
  updateDisabledKeys: (fieldKey: string, keys: string | string[]) => void
  updateRequestKeys: (keys: string | string[]) => void
}

export const useLinkage = (): Linkage => {
  const hiddenKeys = shallowRef<string[]>([])
  const disabledKeys = shallowRef<string[]>([])
  const refreshTokens = shallowRef<Record<string, number>>({})

  const hiddenExcludeSet = computed(() => {
    const set = new Set<string>()
    for (const key of hiddenKeys.value) {
      const target = key.split(':')[1]
      if (target) set.add(target)
    }
    return set
  })

  const genNewKeys = (originKeys: string[], fieldKey: string, keys: string | string[]) => {
    if (!Array.isArray(keys)) {
      keys = [keys]
    }
    const filterKeys = originKeys.filter((key) => !key.startsWith(fieldKey + ':'))
    filterKeys.push(...keys.map((key) => `${fieldKey}:${key}`))
    return Array.from(new Set(filterKeys))
  }

  const updateHiddenKeys = (fieldKey: string, keys: string | string[]) => {
    hiddenKeys.value = genNewKeys(hiddenKeys.value, fieldKey, keys)
  }

  const updateDisabledKeys = (fieldKey: string, keys: string | string[]) => {
    disabledKeys.value = genNewKeys(disabledKeys.value, fieldKey, keys)
  }

  const updateRequestKeys = (keys: string | string[]) => {
    const targets = Array.isArray(keys) ? keys : [keys]
    const next = { ...refreshTokens.value }
    targets.forEach((key) => {
      if (key) next[key] = (next[key] ?? 0) + 1
    })
    refreshTokens.value = next
  }

  const allHiddenKeys = computed(() => {
    const excludeSet = hiddenExcludeSet.value
    const result: string[] = []
    for (const key of hiddenKeys.value) {
      const idx = key.indexOf(':')
      const source = key.substring(0, idx)
      const target = key.substring(idx + 1)
      if (!excludeSet.has(source)) {
        result.push(target)
      }
    }
    return result
  })

  const allDisabledKeys = computed(() => {
    const excludeSet = hiddenExcludeSet.value
    const result: string[] = []
    for (const key of disabledKeys.value) {
      const idx = key.indexOf(':')
      const source = key.substring(0, idx)
      const target = key.substring(idx + 1)
      if (!excludeSet.has(source)) {
        result.push(target)
      }
    }
    return result
  })

  return {
    allHiddenKeys,
    hiddenKeys,
    allDisabledKeys,
    disabledKeys,
    refreshTokens,
    updateHiddenKeys,
    updateDisabledKeys,
    updateRequestKeys,
  }
}
