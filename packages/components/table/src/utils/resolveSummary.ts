import type { DataIndex, DefaultRecordType, SummaryMethod } from '../components/interface'

/**
 * 只有真正的数值与数字字符串参与聚合。
 * Number(null) / Number('') / Number([]) 都是 0，故必须先按类型筛，不能只判 isFinite。
 */
export const toFiniteNumber = (v: unknown): number | undefined => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  return undefined
}

/** 五种聚合。非数值跳过而非中断，无有效值时统一返回 0 */
export const aggregate = (method: SummaryMethod, values: readonly unknown[]): number => {
  const nums: number[] = []
  for (const v of values) {
    const n = toFiniteNumber(v)
    if (n !== undefined) nums.push(n)
  }
  if (!nums.length) return 0
  switch (method) {
    case 'count':
      return nums.length
    case 'avg':
      return nums.reduce((a, b) => a + b, 0) / nums.length
    case 'max':
      return Math.max(...nums)
    case 'min':
      return Math.min(...nums)
    case 'sum':
    default:
      return nums.reduce((a, b) => a + b, 0)
  }
}

/** precision 只作用于数值；prefix / suffix 始终拼接 */
export const formatSummaryValue = (
  value: number | string,
  cfg: { precision?: number; prefix?: string; suffix?: string },
): string => {
  const text =
    typeof value === 'number' && cfg.precision !== undefined
      ? value.toFixed(cfg.precision)
      : String(value)
  return `${cfg.prefix ?? ''}${text}${cfg.suffix ?? ''}`
}

/** 支持字符串与数组路径两种 dataIndex */
export const getRecordValue = (record: DefaultRecordType, dataIndex?: DataIndex): unknown => {
  if (dataIndex === undefined || dataIndex === null) return undefined
  const path = Array.isArray(dataIndex) ? dataIndex : [dataIndex]
  let cur: any = record
  for (const k of path) {
    if (cur === null || cur === undefined) return undefined
    cur = cur[k]
  }
  return cur
}
