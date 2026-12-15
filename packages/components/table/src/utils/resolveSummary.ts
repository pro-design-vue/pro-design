import type {
  DataIndex,
  DefaultRecordType,
  FinallyColumnType,
  SummaryContent,
  SummaryCtx,
  SummaryMethod,
  TableColumnSummaryConfig,
  TableSummaryCellConfig,
  TableSummaryConfig,
} from '../components/interface'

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

/** 渲染单个总结栏单元格内容。优先级：render > value > text > method */
export const renderSummaryCellContent = (
  cfg: TableSummaryCellConfig,
  ctx: SummaryCtx,
): SummaryContent => {
  if (cfg.render) return cfg.render(ctx)
  if (cfg.value) return formatSummaryValue(cfg.value(ctx), cfg)
  const dataIndex = ctx.column?.dataIndex
  // 显式提供 text 时直接展示文案，不再按 method 聚合（例如 `text: '合计'`）
  if (dataIndex !== undefined && cfg.text === undefined) {
    const method = cfg.method ?? 'sum'
    // sum 已由 Cell 算好，直接复用，避免重复遍历
    const total =
      method === 'sum'
        ? ctx.total
        : aggregate(
            method,
            ctx.data.map((r) => getRecordValue(r, dataIndex)),
          )
    return formatSummaryValue(total, cfg)
  }
  return cfg.text ?? ''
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

export type SummarySource = 'slot' | 'prop' | 'column' | 'none'

/** 三入口互斥，只生效优先级最高的一个，不合并 */
export const pickSummarySource = (
  hasSlot: boolean,
  hasProp: boolean,
  hasColumn: boolean,
): SummarySource => {
  if (hasSlot) return 'slot'
  if (hasProp) return 'prop'
  if (hasColumn) return 'column'
  return 'none'
}

/** 数组元素恒为行对象；单行可省略数组 */
export const normalizeSummaryRows = (
  summary?: TableSummaryConfig | TableSummaryConfig[],
): TableSummaryConfig[] => {
  if (!summary) return []
  return Array.isArray(summary) ? summary : [summary]
}

/** 定位优先级 columnKey > dataIndex > index；找不到或三者皆缺返回 -1 */
export const resolveCellIndex = (
  cell: TableSummaryCellConfig,
  columns: readonly FinallyColumnType[],
): number => {
  if (cell.columnKey !== undefined) {
    return columns.findIndex((c) => c.columnKey === cell.columnKey)
  }
  if (cell.dataIndex !== undefined) {
    const key = JSON.stringify(cell.dataIndex)
    return columns.findIndex((c) => JSON.stringify(c.dataIndex) === key)
  }
  // index 必须校验越界：SummaryCtx.column 对外承诺非空，
  // 若放行越界序号，Cell.vue 取到 undefined 列会让用户回调崩溃
  if (cell.index !== undefined) {
    return cell.index >= 0 && cell.index < columns.length ? cell.index : -1
  }
  return -1
}

export interface ColumnSummaryInput {
  columnIndex: number
  summary?: boolean | TableColumnSummaryConfig
}

const hasSummaryConfig = (c: ColumnSummaryInput): boolean =>
  c.summary !== undefined && c.summary !== false

export const hasColumnSummary = (columns: readonly ColumnSummaryInput[]): boolean =>
  columns.some(hasSummaryConfig)

/**
 * 收集列级配置并按 columnIndex 升序生成单元格。
 * 被前序 colSpan 覆盖的列必须剔除：Row.vue 不会自动去重，两个格子同时进入布局会宽度重叠。
 * 返回 skipped 供调用方告警。
 */
export const collectColumnSummary = (
  columns: readonly ColumnSummaryInput[],
): { cells: TableSummaryCellConfig[]; skipped: number[] } => {
  const sorted = columns.filter(hasSummaryConfig).sort((a, b) => a.columnIndex - b.columnIndex)
  const cells: TableSummaryCellConfig[] = []
  const skipped: number[] = []
  let covered = -1
  for (const c of sorted) {
    if (c.columnIndex <= covered) {
      skipped.push(c.columnIndex)
      continue
    }
    const cfg: TableColumnSummaryConfig =
      c.summary === true ? {} : (c.summary as TableColumnSummaryConfig)
    const colSpan = Math.max(1, cfg.colSpan ?? 1)
    cells.push({ ...cfg, index: c.columnIndex, colSpan })
    covered = c.columnIndex + colSpan - 1
  }
  return { cells, skipped }
}
