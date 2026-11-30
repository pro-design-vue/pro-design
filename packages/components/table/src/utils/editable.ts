import type {
  ErrorListObjectType,
  TableErrorListMap,
  TablePromiseErrorData,
} from '../components/interface'

export type EditableKey = string | number
export type EditableMode = 'cell' | 'row'
export type EditableTrigger = 'click' | 'dblclick'
export type EditErrorDisplay = 'inline' | 'focused'

export type EditableValidateScope = {
  rowKey?: EditableKey
  columnKey?: EditableKey
}

export type EditableSaveError =
  | {
      type: 'validate'
      errors: ErrorListObjectType[]
      errorMap: TableErrorListMap
      firstErrorKey?: string
    }
  | { type: 'save'; reason: unknown }
  | { type: 'row'; reason: 'not-found' }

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
  defaultEdit?: boolean | ((context: EditableContext<T>) => boolean)
  keepEdit?: boolean
  inlineError?: boolean
  required?: boolean
  editErrorDisplay?: EditErrorDisplay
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
  editErrorDisplay?: EditErrorDisplay
  editKeys?: EditableKey[]
  defaultEditKeys?: EditableKey[]
  onlyOne?: boolean
  onOnlyOneReject?: (keys: EditableKey[]) => void
  onChange?: (keys: EditableKey[]) => void
  onSave?: (
    changes: EditableChange<T>[],
  ) => void | boolean | EditableSaveResult | Promise<void | boolean | EditableSaveResult>
  onCancel?: (keys: EditableKey[]) => void
  onValidate?: (result: TablePromiseErrorData) => void
}

export function getColumnEditable<T extends Record<string, any>>(
  editable?: boolean | EditableColumnConfig<T>,
): EditableColumnConfig<T> | Record<string, never> | undefined {
  if (editable === true) return {}
  if (!editable) return undefined
  return editable
}

export function matchesValidateScope(
  scope: EditableValidateScope | undefined,
  target: { rowKey?: EditableKey; columnKey?: EditableKey },
): boolean {
  if (!scope) return true
  if (scope.rowKey === undefined || target.rowKey === undefined) return false
  if (scope.rowKey !== target.rowKey) return false
  if (scope.columnKey === undefined) return true
  return target.columnKey !== undefined && scope.columnKey === target.columnKey
}

export function getEditErrorDisplay(
  columnConfig?: EditableColumnConfig<any> | Record<string, never>,
  tableConfig?: EditErrorDisplay,
  globalConfig?: EditErrorDisplay,
): EditErrorDisplay {
  const value = (columnConfig as EditableColumnConfig<any> | undefined)?.editErrorDisplay
  return value ?? tableConfig ?? globalConfig ?? 'inline'
}

export function isColumnRequired(column?: {
  editable?: boolean | EditableColumnConfig<any>
}): boolean {
  const config = getColumnEditable(column?.editable)
  if (!config) return false

  if (typeof config.required === 'boolean') return config.required

  const rules = config.rules
  if (Array.isArray(rules)) {
    return rules.some((rule: any) => rule?.required === true)
  }

  return false
}

export function getColumnDefaultEdit<T extends Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
): boolean {
  const value = (config as EditableColumnConfig<T> | undefined)?.defaultEdit
  return typeof value === 'function' ? value(context) : !!value
}

export function getTableEditable<T>(
  editable?: boolean | TableEditableConfig<T>,
): TableEditableConfig<T> | undefined {
  if (!editable) return undefined
  const config = editable === true ? {} : editable
  const editKeys = config.editKeys ?? config.defaultEditKeys ?? []
  return {
    mode: 'cell',
    trigger: 'click',
    onlyOne: false,
    ...config,
    editKeys: config.onlyOne ? editKeys.slice(0, 1) : editKeys,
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
