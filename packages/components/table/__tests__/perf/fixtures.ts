/**
 * 性能基准用的数据 / 列生成器。
 *
 * 规模取自 `docs/examples/table/virtual-large.vue` 的真实压测配置：
 * 10w 行 × 12 列，可视窗口约 20 行，列宽均为数值型（避免触发 DOM 测宽）。
 */

export interface PerfRow {
  id: number
  name: string
  age: number
  amount: number
  status: number
  date: string
  remark: string
  [key: string]: any
}

export const STATUS_VALUE_ENUM = [
  { label: '进行中', value: 0 },
  { label: '已完成', value: 1 },
  { label: '已关闭', value: 2 },
  { label: '异常', value: 3 },
]

export function makeRows(count: number, offset = 0): PerfRow[] {
  const rows: PerfRow[] = new Array(count)
  for (let i = 0; i < count; i++) {
    const id = offset + i
    rows[i] = {
      id,
      name: `用户-${id}`,
      age: 18 + (id % 50),
      amount: (id % 1000) * 3.75,
      status: id % 4,
      date: `2024-${String((id % 12) + 1).padStart(2, '0')}-${String((id % 28) + 1).padStart(2, '0')}`,
      remark: `备注内容-${id}`,
    }
  }
  return rows
}

export interface PerfColumnOptions {
  /** 带 customRender 的列数量（会真实调用用户渲染函数） */
  customRenderColumns?: number
  /** 带 valueEnum 的列数量 */
  valueEnumColumns?: number
  /** 带 ellipsis 的列数量 */
  ellipsisColumns?: number
  /** 左侧固定列数量 */
  fixedLeft?: number
  /** 右侧固定列数量 */
  fixedRight?: number
  /** 列宽 */
  width?: number
}

/** 生成 n 列普通列，字段名 field0..fieldN-1 */
export function makeColumns(count: number, options: PerfColumnOptions = {}): any[] {
  const {
    customRenderColumns = 0,
    valueEnumColumns = 0,
    ellipsisColumns = 0,
    fixedLeft = 0,
    fixedRight = 0,
    width = 150,
  } = options

  const columns: any[] = []
  for (let i = 0; i < count; i++) {
    const dataIndex = `field${i}`
    const column: any = {
      title: `列${i}`,
      dataIndex,
      key: dataIndex,
      width,
    }
    if (i < fixedLeft) column.fixed = 'left'
    if (i >= count - fixedRight) column.fixed = 'right'
    if (i < ellipsisColumns) column.ellipsis = true
    if (i < valueEnumColumns) {
      column.valueType = 'select'
      column.valueEnum = STATUS_VALUE_ENUM
    }
    if (i < customRenderColumns) {
      column.customRender = ({ text }: any) => `#${text}`
    }
    columns.push(column)
  }
  return columns
}

/** 给行数据补齐 fieldN 字段 */
export function fillFields(rows: PerfRow[], columnCount: number): void {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r]!
    for (let c = 0; c < columnCount; c++) {
      row[`field${c}`] = `${row.id}-${c}`
    }
  }
}

/** 常用规模：10w 行 × 12 列（与 virtual-large 示例一致） */
export const LARGE_ROW_COUNT = 100_000
export const COLUMN_COUNT = 12
/** 20 行/页、每行 55px 时的可视窗口行数（含 Y_BUFF 缓冲） */
export const WINDOW_ROWS = 24

/** 生成一份完整的压测数据集 */
export function makeLargeDataset(rows = LARGE_ROW_COUNT, columns = COLUMN_COUNT) {
  const data = makeRows(rows)
  fillFields(data, columns)
  return { data, columns: makeColumns(columns) }
}
