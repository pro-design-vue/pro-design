export type EditableKey = string | number
export type EditableMode = 'cell' | 'row'
export type EditableTrigger = 'click' | 'dblclick'

export interface EditableSaveResult {
  success?: boolean
}

export interface EditableContext<T = Record<string, any>> {
  value: any
  record: T
  recordIndexs: number[]
  column: { key?: EditableKey; dataIndex?: string | number | readonly (string | number)[] }
  updateValue: (value: any) => void
}

export interface EditableColumnConfig<T = Record<string, any>> {
  component?: any
  trigger?: EditableTrigger | EditableTrigger[]
  defaultEdit?: boolean
  keepEdit?: boolean
  inlineError?: boolean
  editable?: (context: EditableContext<T>) => boolean
  props?: Record<string, any> | ((context: EditableContext<T>) => Record<string, any>)
  on?: (context: EditableContext<T>) => Record<string, (...args: any[]) => void>
  rules?: any[] | ((context: EditableContext<T>) => any[])
  onEdited?: (context: EditableContext<T>) => void
  valueGetter?: (context: EditableContext<T>) => any
  valueSetter?: (context: EditableContext<T>) => boolean | Promise<any>
  request?: (params: Record<string, any>) => Promise<Record<string, any>[]>
  dependencies?: (string | number | readonly (string | number)[])[]
}

export interface EditableChange<T = Record<string, any>> {
  rowKey: EditableKey
  columnKey?: EditableKey
  value: any
  record: T
  originRecord: T
}

export interface TableEditableConfig<T = Record<string, any>> {
  mode?: EditableMode
  trigger?: EditableTrigger
  editKeys?: EditableKey[]
  defaultEditKeys?: EditableKey[]
  applyOnSave?: boolean
  onChange?: (keys: EditableKey[]) => void
  onSave?: (
    changes: EditableChange<T>[],
  ) => void | boolean | EditableSaveResult | Promise<void | boolean | EditableSaveResult>
  onCancel?: (keys: EditableKey[]) => void
  onValidate?: (result: unknown) => void
}

export function getColumnEditable<T extends Record<string, any>>(
  editable?: boolean | EditableColumnConfig<T>,
): EditableColumnConfig<T> | Record<string, never> | undefined {
  if (editable === true) return {}
  if (!editable) return undefined
  return editable
}

export function getTableEditable<T>(
  editable?: boolean | TableEditableConfig<T>,
): TableEditableConfig<T> | undefined {
  if (!editable) return undefined
  const config = editable === true ? {} : editable
  return {
    mode: 'cell',
    trigger: 'click',
    applyOnSave: true,
    ...config,
    editKeys: config.editKeys ?? config.defaultEditKeys ?? [],
  }
}

export function withFullWidthStyle(props: Record<string, any> = {}) {
  const { style, ...rest } = props
  const objectStyle = style && typeof style === 'object' && !Array.isArray(style) ? style : {}
  return {
    ...rest,
    style: { width: '100%', ...objectStyle },
  }
}
