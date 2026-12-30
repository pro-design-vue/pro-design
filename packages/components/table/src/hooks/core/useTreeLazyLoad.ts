/*
 * 树形懒加载域：按 key 管理加载状态、展开未加载节点时拉取子节点并写回原始数据，含卸载竞态保护。
 */
import { shallowRef, onBeforeUnmount } from 'vue'
import type { ComputedRef, ShallowRef } from 'vue'
import type { DefaultRecordType, Key, ProTableProps } from '../../components/interface'
import devWarning from '../../utils/devWarning'
import { getRowLoadState, writeChildrenByIndexs } from '../../utils/treeLazyLoad'

export interface UseTreeLazyLoadOptions {
  props: ProTableProps
  rawData: ShallowRef<DefaultRecordType[]>
  childrenColumnName: ComputedRef<string>
  getIndexsByKey: (key: Key) => number[] | undefined
  emitDataSourceChange: (data: DefaultRecordType[], skipSelfTrigger?: boolean) => void
  onLoadFailed?: (key: Key, record: DefaultRecordType) => void
}

export const useTreeLazyLoad = (options: UseTreeLazyLoadOptions) => {
  const { props, rawData, childrenColumnName, getIndexsByKey, emitDataSourceChange } = options
  const loadingKeys = shallowRef<Set<Key>>(new Set())
  let unmounted = false
  onBeforeUnmount(() => {
    unmounted = true
  })

  const isLazyLoading = (key: Key) => loadingKeys.value.has(key)

  const setLoading = (key: Key, loading: boolean) => {
    const next = new Set(loadingKeys.value)
    if (loading) next.add(key)
    else next.delete(key)
    loadingKeys.value = next
  }

  const loadChildren = async (record: DefaultRecordType, key: Key) => {
    if (!props.loadData || isLazyLoading(key)) return
    if (getRowLoadState(record, childrenColumnName.value, props) !== 'loadable') return
    setLoading(key, true)
    let children: unknown
    try {
      children = await props.loadData(record)
    } catch (error) {
      const normalizedError = error instanceof Error ? error : new Error(String(error))
      if (!unmounted) {
        try {
          props.onLoadError?.(normalizedError, record)
        } catch {
          // 隔离用户回调异常，避免阻断展开态回滚
        } finally {
          options.onLoadFailed?.(key, record)
        }
      }
      return
    } finally {
      if (!unmounted) setLoading(key, false)
    }
    if (unmounted) return
    if (children === undefined) {
      devWarning(
        false,
        'loadData',
        '`loadData` 必须返回子节点数组；返回 undefined 会被视为加载失败并回滚展开态。',
      )
      try {
        props.onLoadError?.(new Error('`loadData` must return an array of children'), record)
      } catch {
        // 隔离用户回调异常，避免阻断展开态回滚
      } finally {
        options.onLoadFailed?.(key, record)
      }
      return
    }
    if (!Array.isArray(children)) {
      devWarning(
        false,
        'loadData',
        '`loadData` 必须返回子节点数组，非数组返回值已按空数组处理。',
      )
    }
    const indexs = getIndexsByKey(key)
    if (!indexs || indexs.length === 0) return
    const nextData = writeChildrenByIndexs(
      rawData.value,
      indexs,
      childrenColumnName.value,
      Array.isArray(children) ? children : [],
    )
    if (nextData === rawData.value) return
    rawData.value = nextData
    emitDataSourceChange(nextData, true)
  }

  return { loadingKeys, isLazyLoading, loadChildren }
}
