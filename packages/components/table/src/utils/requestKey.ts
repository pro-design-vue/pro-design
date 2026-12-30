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

const SOURCE_KEYS = ['params', 'innerParams', 'formSearch', 'sorters', 'filters'] as const

export function watchRequestKeyChange(
  requestKey: ComputedRef<RequestKey>,
  handler: () => void,
): WatchStopHandle {
  // 按序列化内容监听：computed 重新计算会生成新对象引用，
  // 直接 deep watch 会在内容未变时（如前端/后端分页模式切换）误触发回调。
  // 每个请求源独立成 watch source：只有实际变化的源才做 JSON.stringify，
  // 避免任一源变更时全量序列化其余大对象；同一 tick 的多源变化由 Vue 合并为一次回调。
  return watch(
    SOURCE_KEYS.map((field) => () => JSON.stringify(requestKey.value[field])),
    () => handler(),
    { immediate: true },
  )
}
