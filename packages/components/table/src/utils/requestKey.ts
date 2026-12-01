import type { ComputedRef, WatchStopHandle } from 'vue'
import { watch } from 'vue'

export interface RequestKey {
  params: unknown
  innerParams: unknown
  formSearch: unknown
  sorters: unknown
  filter: unknown
}

export function createRequestKey(
  params: unknown,
  innerParams: unknown,
  formSearch: unknown,
  sorters: unknown,
  filter: unknown,
): RequestKey {
  return {
    params,
    innerParams,
    formSearch,
    sorters,
    filter,
  }
}

export function watchRequestKeyChange(
  requestKey: ComputedRef<RequestKey>,
  handler: () => void,
): WatchStopHandle {
  return watch(requestKey, handler, { deep: true, immediate: true })
}
