import type { EditableCellConfig, RowEditableConfig } from '../components/interface'

export function normalizeColumnEditable<T>(column: {
  edit?: EditableCellConfig<T>
  editable?: EditableCellConfig<T>
}): EditableCellConfig<T> | undefined {
  return column.edit ?? column.editable
}

export function normalizeTableEditable<T>(
  editable?: boolean | RowEditableConfig<T>,
): RowEditableConfig<T> | undefined {
  if (editable === true) return { type: 'multiple' }
  if (!editable) return undefined
  return editable
}
