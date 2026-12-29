import type { DefaultRecordType } from '../components/interface'

export type RowLoadState = 'leaf' | 'loaded' | 'loadable' | 'none'

export interface RowLoadOptions {
  loadData?: (record: any) => Promise<any>
  rowIsLeaf?: (record: any) => boolean
}

/**
 * 判定行的懒加载状态，优先级：isLeaf / rowIsLeaf > children 数组 > loadData 配置
 * 显式叶子或空 children 数组为 leaf，非空 children 为 loaded；配置 loadData 且 children 缺失为 loadable，其余为 none
 */
export function getRowLoadState(
  record: any,
  childrenColumnName: string,
  options: RowLoadOptions = {},
): RowLoadState {
  if (!record || typeof record !== 'object') return 'none'
  if (options.rowIsLeaf?.(record) === true || record.isLeaf === true) return 'leaf'
  const children = record[childrenColumnName]
  if (Array.isArray(children)) {
    return children.length > 0 ? 'loaded' : 'leaf'
  }
  if (options.loadData && (children === undefined || children === null)) {
    return 'loadable'
  }
  return 'none'
}

/**
 * 不可变地按索引路径回写子级，仅替换目标分支，不修改入参 data
 * indexs 须为有效路径（非负整数且不越界），空路径或无效索引原样返回 data
 */
export function writeChildrenByIndexs<T = DefaultRecordType>(
  data: T[],
  indexs: number[],
  childrenColumnName: string,
  children: T[],
): T[] {
  if (indexs.length === 0) return data
  const [index, ...rest] = indexs
  if (index === undefined || !Number.isInteger(index) || index < 0 || index >= data.length) {
    return data
  }
  const next = data.slice()
  const target = next[index]
  if (rest.length === 0) {
    next[index] = { ...target, [childrenColumnName]: children } as T
    return next
  }
  const targetChildren = (target as any)?.[childrenColumnName]
  const parentChildren = Array.isArray(targetChildren) ? targetChildren : []
  next[index] = {
    ...target,
    [childrenColumnName]: writeChildrenByIndexs(parentChildren, rest, childrenColumnName, children),
  } as T
  return next
}
