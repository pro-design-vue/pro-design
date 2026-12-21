import type { ComputedRef, WatchStopHandle } from 'vue'
import { watch } from 'vue'

export interface RequestKey {
  params: unknown
  innerParams: unknown
  formSearch: unknown
  sorters: unknown
  filters: unknown
}

export function createRequestKey(
  params: unknown,
  innerParams: unknown,
  formSearch: unknown,
  sorters: unknown,
  filters: unknown,
): RequestKey {
  return {
    params,
    innerParams,
    formSearch,
    sorters,
    filters,
  }
}

export function watchRequestKeyChange(
  requestKey: ComputedRef<RequestKey>,
  handler: () => void,
): WatchStopHandle {
  // 按序列化内容监听：computed 重新计算会生成新对象引用，
  // 直接 deep watch 会在内容未变时（如前端/后端分页模式切换）误触发回调
  return watch(() => JSON.stringify(requestKey.value), handler, { immediate: true })
}
