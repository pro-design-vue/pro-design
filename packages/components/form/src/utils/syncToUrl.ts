/*
 * @Description: 表单值与 URL 查询参数双向同步（轻量实现，不依赖路由库）
 */
import type { Entity } from '../type'

export type SyncToUrlType = boolean | ((values: Entity, type: 'get' | 'set') => Entity)

const isBrowser = () => typeof window !== 'undefined'

function parseSearch(): Entity {
  if (!isBrowser()) return {}
  const params = new URLSearchParams(window.location.search)
  const values: Entity = {}
  params.forEach((value, key) => {
    values[key] = value
  })
  return values
}

export function readUrlValues(syncToUrl: SyncToUrlType | undefined): Entity {
  if (!syncToUrl || !isBrowser()) return {}
  const values = parseSearch()
  return typeof syncToUrl === 'function' ? (syncToUrl(values, 'get') ?? {}) : values
}

export function writeUrlValues(
  syncToUrl: SyncToUrlType | undefined,
  values: Entity,
  extraUrlParams?: Entity,
): void {
  if (!syncToUrl || !isBrowser()) return
  const merged =
    typeof syncToUrl === 'function'
      ? (syncToUrl({ ...extraUrlParams, ...values }, 'set') ?? {})
      : { ...extraUrlParams, ...values }
  const params = new URLSearchParams()
  Object.keys(merged).forEach((key) => {
    const value = merged[key]
    if (value === undefined || value === null || value === '') return
    params.set(key, Array.isArray(value) ? value.join(',') : String(value))
  })
  const query = params.toString()
  const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
  window.history.replaceState(window.history.state, '', url)
}
