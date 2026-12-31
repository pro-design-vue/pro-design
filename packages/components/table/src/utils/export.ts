import { get } from 'lodash-es'
import { formatDisplayValue } from './editableCore'
import { normalizeDisplayOptions } from './valueType'
import type { ColumnType } from '../components/interface'
import type { ExportPayload } from '../components/interface'

type ExportBuildOptions = {
  columns: ColumnType[]
  data: Record<string, any>[]
  fileName?: string
  getHeader?: (column: ColumnType) => string
  getCell?: (value: any, row: Record<string, any>, column: ColumnType) => any
}

const NON_DATA_COLUMN_TYPES = new Set(['index', 'indexBorder', 'selection', 'expand'])

/** 按 RFC 4180 转义并对公式注入做防护 */
export function escapeCsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) return ''
  let text = String(raw)
  // Excel 会忽略前导 tab/CR/换行/空格后再解析公式，因此需连带前导空白一起判定；
  // 但保留原始文本不被裁剪（仅前置 '），避免数据失真。
  // 取舍：'-' 前缀防护会让负数（如 -42）导出为文本 "'-42"，以换来公式注入（如 -1+1）防护。
  if (/^[\t\r\n ]*[=+\-@]/.test(text)) {
    text = `'${text}`
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function serializeCsv(headers: string[], rows: any[][]): string {
  const lines = [headers.map(escapeCsvCell).join(',')]
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','))
  }
  return `\uFEFF${lines.join('\n')}`
}

const resolveHeader = (column: ColumnType, getHeader?: ExportBuildOptions['getHeader']): string => {
  if (getHeader) return String(getHeader(column) ?? '')
  if (typeof column.title === 'string') return column.title
  const dataIndex = column.dataIndex
  if (Array.isArray(dataIndex)) return dataIndex.join('.')
  if (typeof dataIndex === 'string' || typeof dataIndex === 'number') return String(dataIndex)
  return ''
}

/**
 * 复用展示层的 normalizeDisplayOptions 解析 valueEnum，并按 toTextValueEnum
 * 的标签优先级（text > label > title）生成「导出即所见」的查找表。
 * 使用无原型对象，避免 raw 为 'toString'/'constructor' 等时命中 Object.prototype。
 */
const toExportValueEnum = (valueEnum: any): Record<string, any> | undefined => {
  if (!valueEnum || typeof valueEnum === 'function') return undefined
  const normalized = normalizeDisplayOptions(valueEnum)
  if (!normalized || typeof normalized !== 'object') return undefined
  const map: Record<string, any> = Object.create(null)
  for (const [key, option] of Object.entries(normalized)) {
    const entry: any = option
    const label =
      entry && typeof entry === 'object' ? (entry.text ?? entry.label ?? entry.title) : entry
    if (label === undefined || label === null) continue
    map[key] = label
    // 对齐 getValueEnumOption：支持显式 entry.value（如 { active: { text: '启用', value: 1 } }）
    if (entry && typeof entry === 'object' && entry.value !== undefined && entry.value !== null) {
      const valueKey = String(entry.value)
      if (!Object.prototype.hasOwnProperty.call(map, valueKey)) map[valueKey] = label
    }
  }
  return map
}

const resolveCell = (
  row: Record<string, any>,
  column: ColumnType,
  getCell?: ExportBuildOptions['getCell'],
  rowIndex = 0,
): any => {
  const raw = column.dataIndex !== undefined ? get(row, column.dataIndex as any) : undefined
  if (getCell) return getCell(raw, row, column)
  if (column.renderText) {
    // 第 4 参 pageIndex 保持 0：导出按整批数据遍历，不存在分页上下文
    return column.renderText(raw, row, rowIndex, 0)
  }
  const valueEnum =
    typeof column.valueEnum === 'function' ? column.valueEnum(row) : column.valueEnum
  const enumMap = toExportValueEnum(valueEnum)
  if (!enumMap) return raw
  // formatDisplayValue 内部同样通过 Object.entries 与下标读取，传入无原型 map 可避免原型链命中，
  // 并支持数组值（多选以 '、' 连接）
  return formatDisplayValue(raw, enumMap)
}

export function buildExportPayload(options: ExportBuildOptions): ExportPayload {
  const { columns, data, fileName = 'export', getHeader, getCell } = options
  const exportable = (columns ?? []).filter(
    (column: any) =>
      column?.allowExport !== false &&
      !NON_DATA_COLUMN_TYPES.has(column?.type) &&
      !(column as any).hideInTable,
  )
  const headers = exportable.map((column) => resolveHeader(column, getHeader))
  const rows = (data ?? []).map((row, index) =>
    exportable.map((column) => resolveCell(row, column, getCell, index)),
  )
  return { headers, rows, columns: exportable, data: data ?? [], fileName }
}

export function triggerCsvDownload(csv: string, fileName: string): void {
  const normalized = fileName.toLowerCase().endsWith('.csv') ? fileName : `${fileName}.csv`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = normalized
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  try {
    anchor.click()
  } finally {
    document.body.removeChild(anchor)
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}
