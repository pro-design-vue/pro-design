export type EditableRequest = (params: Record<string, any>, index?: number) => Promise<any>

const MAX_CACHE_SIZE = 100

let requestCache = new WeakMap<EditableRequest, Map<string, Promise<any>>>()

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? String(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`
  }
  const object = value as Record<string, unknown>
  const keys = Object.keys(object).sort()
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(object[key])}`)
    .join(',')}}`
}

export function getEditableRequestOptions(
  request: EditableRequest,
  params: Record<string, any>,
  index?: number,
): Promise<any> {
  let cache = requestCache.get(request)
  if (!cache) {
    cache = new Map<string, Promise<any>>()
    requestCache.set(request, cache)
  }

  const key = `${stableStringify(params)}::${stableStringify(index)}`
  const cached = cache.get(key)
  if (cached) return cached

  let promise: Promise<any>
  try {
    promise = Promise.resolve(request(params, index))
  } catch (error) {
    return Promise.reject(error)
  }

  cache.set(key, promise)
  if (cache.size > MAX_CACHE_SIZE) {
    const oldestKey = cache.keys().next().value
    if (oldestKey !== undefined) cache.delete(oldestKey)
  }

  promise.catch(() => {
    if (cache!.get(key) === promise) cache!.delete(key)
  })

  return promise
}

export function clearEditableRequestCache(request?: EditableRequest): void {
  if (request) requestCache.delete(request)
  else requestCache = new WeakMap<EditableRequest, Map<string, Promise<any>>>()
}
