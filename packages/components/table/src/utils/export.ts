import { get } from 'lodash-es'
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
  if (/^[=+\-@]/.test(text)) {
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

const toTextValueEnum = (valueEnum: any): Record<string, any> | undefined => {
  if (!valueEnum) return undefined
  if (typeof valueEnum === 'function') return undefined
  if (Array.isArray(valueEnum)) {
    const map: Record<string, any> = {}
    for (const item of valueEnum) {
      if (item && item.value !== undefined) map[String(item.value)] = item.label ?? item.text
    }
    return map
  }
  const map: Record<string, any> = {}
  for (const [key, item] of Object.entries(valueEnum)) {
    const entry: any = item
    map[key] = typeof entry === 'object' && entry !== null ? (entry.label ?? entry.text) : entry
  }
  return map
}

const resolveCell = (
  row: Record<string, any>,
  column: ColumnType,
  getCell?: ExportBuildOptions['getCell'],
): any => {
  const raw = column.dataIndex !== undefined ? get(row, column.dataIndex as any) : undefined
  const valueEnum =
    typeof column.valueEnum === 'function' ? column.valueEnum(row) : column.valueEnum
  const enumMap = toTextValueEnum(valueEnum)
  const mapped = enumMap && raw !== undefined ? enumMap[String(raw)] : undefined
  const base = mapped !== undefined ? mapped : raw
  if (getCell) return getCell(base, row, column)
  if (column.renderText) {
    return column.renderText(base, row, 0, 0)
  }
  return base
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
  const rows = (data ?? []).map((row) =>
    exportable.map((column) => resolveCell(row, column, getCell)),
  )
  return { headers, rows, columns: exportable, data: data ?? [], fileName }
}

export function triggerCsvDownload(csv: string, fileName: string): void {
  const normalized = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = normalized
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
