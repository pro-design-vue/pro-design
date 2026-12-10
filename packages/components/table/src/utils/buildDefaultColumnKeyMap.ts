import type { ColumnsState } from '../components/interface'
import { countDataIndex, resolveAmbiguousColumnKey } from './resolveColumnKey'

function buildDefaultColumnKeyMapInternal(
  columns?: any[],
  defaultValue?: Record<string, ColumnsState>,
  parents?: any,
): Record<string, ColumnsState> {
  const dataIndexCounts = countDataIndex(columns)

  const hasDefaultValue = !!defaultValue
  const columnKeyMap: Record<string, ColumnsState> = {}

  columns?.forEach((item, index) => {
    const { fixed, disable, children } = item
    const columnKey = resolveAmbiguousColumnKey(item, index, dataIndexCounts, parents?.key)

    if (columnKey) {
      if (hasDefaultValue) {
        if (fixed || disable) {
          columnKeyMap[columnKey] = {
            fixed,
            disable,
            show: true,
          }
        }
      } else {
        columnKeyMap[columnKey] = {
          show: true,
          fixed,
          disable,
        }
      }
    }

    if (children?.length) {
      Object.assign(
        columnKeyMap,
        buildDefaultColumnKeyMapInternal(children, defaultValue, { ...item, key: columnKey }),
      )
    }
  })

  if (hasDefaultValue) {
    return { ...columnKeyMap, ...defaultValue }
  }
  return columnKeyMap
}

/**
 * 生成默认列状态 map，对重复 dataIndex 的列用 `<dataIndex>-<index>` 做消歧，
 * 与 genProColumnToColumn 的 key 生成规则保持一致。
 */
export function buildDefaultColumnKeyMap(
  columns?: any[],
  defaultValue?: Record<string, ColumnsState>,
): Record<string, ColumnsState> {
  return buildDefaultColumnKeyMapInternal(columns, defaultValue, undefined)
}
