import { genColumnKey } from './util'

export type ColumnKeyItem = { key?: any; dataIndex?: any }

export function countDataIndex(columns?: ColumnKeyItem[]): Map<string, number> {
  const counts = new Map<string, number>()
  columns?.forEach((column) => {
    const { key, dataIndex } = column
    if (key || !dataIndex) return
    const rawKey = dataIndex.toString()
    counts.set(rawKey, (counts.get(rawKey) ?? 0) + 1)
  })
  return counts
}

export function resolveAmbiguousColumnKey(
  item: ColumnKeyItem,
  index: number,
  counts: Map<string, number>,
  parentKey?: string,
): string {
  const { key, dataIndex } = item
  const rawKey = (key || dataIndex)?.toString()
  const isAmbiguous = !key && !!rawKey && (counts.get(rawKey) ?? 0) > 1
  return genColumnKey(
    isAmbiguous
      ? [parentKey, rawKey, index]
          .filter((item) => item !== undefined && item !== '')
          .join('-')
      : rawKey,
    [parentKey, index].filter((item) => item !== undefined && item !== '').join('-'),
  )
}
