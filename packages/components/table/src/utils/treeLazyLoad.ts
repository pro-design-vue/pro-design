import type { DefaultRecordType } from '../components/interface'

export type RowLoadState = 'leaf' | 'loaded' | 'loadable' | 'none'

export interface RowLoadOptions {
  loadData?: (record: any) => Promise<any>
  rowIsLeaf?: (record: any) => boolean
}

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

export function writeChildrenByIndexs<T = DefaultRecordType>(
  data: T[],
  indexs: number[],
  childrenColumnName: string,
  children: T[],
): T[] {
  if (indexs.length === 0) return data
  const index = indexs[0]!
  const rest = indexs.slice(1)
  const next = data.slice()
  const target = next[index]
  if (rest.length === 0) {
    next[index] = { ...target, [childrenColumnName]: children } as T
    return next
  }
  const parentChildren = Array.isArray((target as any)?.[childrenColumnName])
    ? (target as any)[childrenColumnName]
    : []
  next[index] = {
    ...target,
    [childrenColumnName]: writeChildrenByIndexs(parentChildren, rest, childrenColumnName, children),
  } as T
  return next
}
