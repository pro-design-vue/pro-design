import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat.js'

import {
  AutoComplete,
  Cascader,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Input,
  InputNumber,
  RadioGroup,
  RangePicker,
  Rate,
  Select,
  Slider,
  Switch,
  TimePicker,
  TimeRangePicker,
  TreeSelect,
} from 'ant-design-vue'
import { kebabToCamelCase, set } from '@pro-design-vue/utils'

import type {
  ErrorListObjectType,
  TableErrorListMap,
  TablePromiseErrorData,
  DataIndex,
} from '../components/interface'
import EditableColor from '../components/Body/EditableColor'
import { noteOnce } from './warning'

dayjs.extend(customParseFormat)

export type EditableKey = string | number
export type EditableMode = 'cell' | 'row'
export type EditableTrigger = 'click' | 'dblclick'
export type EditErrorDisplay = 'inline' | 'tooltip'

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
  column: { key?: EditableKey; dataIndex?: DataIndex }
  updateValue: (value: any) => void
  updateRecord: (patch: Partial<T>) => void
  setFieldValue: (dataIndex: DataIndex, value: any) => void
}

export type EditableFieldType =
  | 'text'
  | 'digit'
  | 'textarea'
  | 'password'
  | 'select'
  | 'treeSelect'
  | 'cascader'
  | 'autoComplete'
  | 'checkbox'
  | 'checkboxGroup'
  | 'radioGroup'
  | 'switch'
  | 'slider'
  | 'rate'
  | 'color'
  | 'date'
  | 'dateRange'
  | 'time'
  | 'timeRange'

export const EDITABLE_FIELD_COMPONENT_MAP: Record<EditableFieldType, any> = {
  text: Input,
  digit: InputNumber,
  textarea: Input.TextArea,
  password: Input.Password,
  select: Select,
  treeSelect: TreeSelect,
  cascader: Cascader,
  autoComplete: AutoComplete,
  checkbox: Checkbox,
  checkboxGroup: CheckboxGroup,
  radioGroup: RadioGroup,
  switch: Switch,
  slider: Slider,
  rate: Rate,
  color: EditableColor,
  date: DatePicker,
  dateRange: RangePicker,
  time: TimePicker,
  timeRange: TimeRangePicker,
}

const EDITABLE_FIELD_TYPE_SET = new Set<string>(Object.keys(EDITABLE_FIELD_COMPONENT_MAP))
const BUILTIN_EDITABLE_COMPONENTS = new Set<any>(Object.values(EDITABLE_FIELD_COMPONENT_MAP))

export function normalizeEditableFieldType(fieldType?: string): EditableFieldType {
  if (!fieldType) return 'text'
  const normalized = fieldType.includes('-') ? kebabToCamelCase(fieldType) : fieldType
  if (EDITABLE_FIELD_TYPE_SET.has(normalized)) return normalized as EditableFieldType

  noteOnce(
    false,
    `[pro-design-vue] Unsupported editable fieldType "${fieldType}", falling back to "text".`,
  )
  return 'text'
}

export function getEditableFieldTypeFromValueType(
  valueType?: string | ((...args: any[]) => string),
): EditableFieldType | undefined {
  if (!valueType || typeof valueType === 'function') return undefined
  const normalized = (valueType as string).includes('-')
    ? kebabToCamelCase(valueType as string)
    : (valueType as string)
  if (EDITABLE_FIELD_TYPE_SET.has(normalized)) return normalized as EditableFieldType
  if (['money', 'percent', 'second'].includes(normalized)) return 'digit'
  if (['dateTime', 'dateTimeRange', 'fromNow'].includes(normalized)) {
    return normalized === 'dateTimeRange' ? 'dateRange' : 'date'
  }
  return undefined
}

export interface EditableColumnConfig<T = Record<string, any>> {
  component?: any | ((context: EditableContext<T>) => any)
  fieldType?: EditableFieldType | `${EditableFieldType}`
  fieldProps?: Record<string, any> | ((context: EditableContext<T>) => Record<string, any>)
  onChange?: (value: any, ...args: [...any[], context: EditableContext<T>]) => void
  trigger?: EditableTrigger | EditableTrigger[]
  defaultEdit?: boolean | ((context: EditableContext<T>) => boolean)
  keepEdit?: boolean
  inlineError?: boolean
  required?: boolean
  editErrorDisplay?: EditErrorDisplay
  editable?: (context: EditableContext<T>) => boolean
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
  singleActive?: boolean
  onOnlyOneReject?: (keys: EditableKey[]) => void
  onChange?: (keys: EditableKey[]) => void
  onSave?: (
    record: T,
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

/** 表格未开启 editable 时，只要任意层级（含列分组 children）的列开启了 editable 即启用编辑能力 */
export function hasEditableColumn(column: unknown): boolean {
  const target = column as { editable?: unknown; children?: unknown[] } | undefined
  if (!target) return false
  if (target.editable) return true
  return Array.isArray(target.children) && target.children.some((child) => hasEditableColumn(child))
}

/**
 * 将编辑值同步到编辑态行数据。
 * 只写入字段本身，不附加任何内部展示字段，避免通过 getEditData / onSave / saveEdit 泄漏到业务数据。
 */
export function writeEditRowValue(
  row: Record<string, any>,
  dataIndex: string | number | readonly (string | number)[],
  value: any,
): void {
  set(row, dataIndex as string | string[], value)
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
  return value ?? tableConfig ?? globalConfig ?? 'tooltip'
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

/**
 * Whether a cell should stay in edit mode because of its static configuration.
 *
 * Under `singleActive` only an explicit `keepEdit` keeps the editor open:
 * `defaultEdit` merely decides the initial render and must not make the cell
 * persistent, otherwise it would block the single-active hand-off. Without
 * `singleActive`, either `keepEdit` or `defaultEdit` keeps the editor open.
 */
export function shouldKeepEditing({
  singleActive,
  keepEdit,
  defaultEdit,
}: {
  singleActive: boolean
  keepEdit?: boolean
  defaultEdit: boolean
}): boolean {
  if (singleActive) return !!keepEdit
  return !!keepEdit || !!defaultEdit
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
    singleActive: false,
    ...config,
    editKeys: config.onlyOne ? editKeys.slice(0, 1) : editKeys,
  }
}

const FULL_FILL_STYLE = {
  width: 'calc(100% - 2px)',
  height: 'calc(100% - 2px)',
  margin: '1px',
}

const WIDTH_ONLY_FILL_STYLE = {
  width: 'calc(100% - 2px)',
  margin: '1px',
}

export function getComponentName(component?: any): string | undefined {
  if (!component) return undefined
  return (
    component.displayName ??
    component.name ??
    (typeof component === 'string' ? component : undefined)
  )
}

export type DateValueKind = 'date' | 'time' | 'range-date' | 'range-time'

const DATE_COMPONENT_KINDS: Record<string, DateValueKind> = {
  ADatePicker: 'date',
  DatePicker: 'date',
  datePicker: 'date',
  ATimePicker: 'time',
  TimePicker: 'time',
  timePicker: 'time',
  ARangePicker: 'range-date',
  RangePicker: 'range-date',
  rangePicker: 'range-date',
  ATimeRangePicker: 'range-time',
  TimeRangePicker: 'range-time',
  timeRangePicker: 'range-time',
}

export function getDateValueKind(component?: any): DateValueKind | undefined {
  const name = getComponentName(component)
  return name ? DATE_COMPONENT_KINDS[name] : undefined
}

export function getDefaultDateFormat(kind: DateValueKind): string {
  return kind === 'time' || kind === 'range-time' ? 'HH:mm:ss' : 'YYYY-MM-DD'
}

export function normalizeDateFormat(format?: any, fallback?: string): string {
  if (typeof format === 'string') return format
  if (Array.isArray(format) && typeof format[0] === 'string') return format[0]
  return fallback ?? 'YYYY-MM-DD'
}

export function toEditorDateValue(value: any, kind: DateValueKind, format?: any): any {
  const fmt = normalizeDateFormat(format, getDefaultDateFormat(kind))
  const parse = (item: any) => {
    if (typeof item !== 'string' || !item) return item
    const parsed = dayjs(item, fmt, true)
    // dayjs strict parsing still rollovers out-of-range parts (e.g. 2026-13-99),
    // so also verify the formatted value matches the original input.
    return parsed.isValid() && parsed.format(fmt) === item ? parsed : item
  }
  if (kind === 'range-date' || kind === 'range-time') {
    return Array.isArray(value) ? value.map((item) => (item === '' ? null : parse(item))) : value
  }
  return parse(value)
}

export function fromEditorDateValue(value: any, kind: DateValueKind, format?: any): any {
  const fmt = normalizeDateFormat(format, getDefaultDateFormat(kind))
  const formatOne = (item: any) =>
    dayjs.isDayjs(item) ? (item.isValid() ? item.format(fmt) : item) : item
  if (kind === 'range-date' || kind === 'range-time') {
    return Array.isArray(value) ? value.map(formatOne) : value
  }
  return formatOne(value)
}

function getValueEnumOption(valueEnum: Record<string, any> | undefined, value: any): any {
  if (!valueEnum) return undefined
  const direct = valueEnum[value] ?? valueEnum[String(value)]
  if (direct != null) return direct

  const entry = Object.entries(valueEnum).find(([, option]) => {
    if (!option || typeof option !== 'object') return false
    const candidate = (option as any).value
    return candidate !== null && candidate !== undefined && String(candidate) === String(value)
  })
  return entry?.[1]
}

export function formatDisplayValue(
  value: any,
  valueEnum?: Record<string, any>,
  format?: string,
): any {
  if (value === null || value === undefined) return value
  if (Array.isArray(value)) {
    if (value.length === 0) return ''
    return value
      .map((item) => {
        const option = getValueEnumOption(valueEnum, item)
        if (option != null) {
          const label = typeof option === 'object' ? option.text : option
          return label != null ? String(label) : String(item)
        }
        const formatted = formatDisplayValue(item, undefined, format)
        if (typeof formatted === 'object' && formatted !== null) {
          return String(formatted.label ?? formatted.text ?? formatted.value ?? '')
        }
        return String(formatted)
      })
      .join('、')
  }
  const singleOption = getValueEnumOption(valueEnum, value)
  if (singleOption != null) {
    const label = typeof singleOption === 'object' ? singleOption.text : singleOption
    return label ?? value
  }
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (dayjs.isDayjs(value)) {
    if (!value.isValid()) return value
    return value.format(normalizeDateFormat(format, getDefaultDateFormat('date')))
  }
  return value
}

function findOptionNode(options: any[], target: string): any | undefined {
  for (const option of options ?? []) {
    if (!option || typeof option !== 'object') {
      if (String(option) === target) return { label: String(option) }
      continue
    }
    if (String(option.value ?? option.key ?? '') === target) return option
    const children = option.children ?? option.options ?? option.treeData
    if (Array.isArray(children)) {
      const child = findOptionNode(children, target)
      if (child) return child
    }
  }
  return undefined
}

function findCascaderPath(options: any[], target: string): any[] | undefined {
  for (const option of options ?? []) {
    if (!option || typeof option !== 'object') continue
    const children = option.children ?? option.options
    if (String(option.value ?? option.key ?? '') === target) return [option]
    if (Array.isArray(children)) {
      const childPath = findCascaderPath(children, target)
      if (childPath) return [option, ...childPath]
    }
  }
  return undefined
}

function findOptionText(value: any, options: any[], kind?: EditableFieldType): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'object') {
    return value.label ?? value.text ?? value.title ?? undefined
  }

  const target = String(value)
  if (kind === 'cascader') {
    const path = findCascaderPath(options, target)
    return (
      path
        ?.map((node) => node.label ?? node.text ?? node.title)
        .filter(Boolean)
        .join(' / ') || undefined
    )
  }

  const option = findOptionNode(options, target)
  return option ? (option.label ?? option.text ?? option.title) : undefined
}

export function extractOptionText(
  value: any,
  options: any[] = [],
  kind?: EditableFieldType,
): string | undefined {
  if (kind === 'cascader' && Array.isArray(value)) {
    const leaf = value[value.length - 1]
    if (leaf === null || leaf === undefined) return undefined
    const path = findCascaderPath(options, String(leaf))
    const text = path
      ?.map((node) => node.label ?? node.text ?? node.title)
      .filter(Boolean)
      .join(' / ')
    return text || undefined
  }

  const isArray = Array.isArray(value)
  const values = isArray ? value : [value]
  const texts = values
    .map((item) => {
      const found = findOptionText(item, options, kind)
      if (found) return found
      if (isArray && (typeof item === 'string' || typeof item === 'number')) return String(item)
      return undefined
    })
    .filter((text): text is string => !!text)
  return texts.length ? texts.join('、') : undefined
}

const NON_FILL_COMPONENTS = [
  'ASwitch',
  'Switch',
  'switch',
  'ACheckbox',
  'Checkbox',
  'checkbox',
  'ACheckboxGroup',
  'CheckboxGroup',
  'checkboxGroup',
  'ARadioGroup',
  'RadioGroup',
  'radioGroup',
  'ARate',
  'Rate',
  'rate',
  'AMentions',
  'Mentions',
  'mentions',
]

const INTERACTIVE_NON_FILL_COMPONENTS = [
  'ASwitch',
  'Switch',
  'switch',
  'ACheckbox',
  'Checkbox',
  'checkbox',
  'ACheckboxGroup',
  'CheckboxGroup',
  'checkboxGroup',
  'ARadioGroup',
  'RadioGroup',
  'radioGroup',
  'ARate',
  'Rate',
  'rate',
]

export function shouldSkipFocusOutExit(component?: any): boolean {
  const name = getComponentName(component)
  return !!name && INTERACTIVE_NON_FILL_COMPONENTS.includes(name)
}

export function extractChangeValue(component: any, value: any): any {
  const name = getComponentName(component)
  if (!name) return value
  if (['ACheckbox', 'Checkbox', 'checkbox'].includes(name)) {
    return value?.target?.checked ?? value
  }
  if (['ARadioGroup', 'RadioGroup', 'radioGroup'].includes(name)) {
    return value?.target?.value ?? value
  }
  if (
    ['ASwitch', 'Switch', 'switch'].includes(name) &&
    typeof value === 'object' &&
    value !== null
  ) {
    return value?.target?.checked ?? value
  }
  if (typeof value === 'object' && value !== null && 'target' in value) {
    const target = (value as any).target
    if (target && typeof target === 'object') {
      if ('value' in target) return target.value
      if ('checked' in target) return target.checked
    }
  }
  return value
}

function isNonFillComponent(component?: any): boolean {
  const name = getComponentName(component)
  return !!name && NON_FILL_COMPONENTS.includes(name)
}

function isWidthOnlyFillComponent(component?: any): boolean {
  const name = getComponentName(component)
  return !!name && ['ASlider', 'Slider', 'slider'].includes(name)
}

const CLEARABLE_COMPONENTS = [
  'ASelect',
  'Select',
  'select',
  'ATreeSelect',
  'TreeSelect',
  'treeSelect',
  'ACascader',
  'Cascader',
  'cascader',
  'ADatePicker',
  'DatePicker',
  'datePicker',
  'ARangePicker',
  'RangePicker',
  'rangePicker',
  'ATimePicker',
  'TimePicker',
  'timePicker',
  'ATimeRangePicker',
  'TimeRangePicker',
  'timeRangePicker',
  'AInput',
  'Input',
  'input',
  'ATextarea',
  'Textarea',
  'textarea',
  'AInputPassword',
  'InputPassword',
  'inputPassword',
  'AInputNumber',
  'InputNumber',
  'inputNumber',
  'AMentions',
  'Mentions',
  'mentions',
]

export type EditPlaceholderKind = 'input' | 'select' | 'range'

const INPUT_PLACEHOLDER_COMPONENTS = [
  'AInput',
  'Input',
  'input',
  'ATextarea',
  'Textarea',
  'textarea',
  'AInputPassword',
  'InputPassword',
  'inputPassword',
  'AInputNumber',
  'InputNumber',
  'inputNumber',
  'AMentions',
  'Mentions',
  'mentions',
]

const SELECT_PLACEHOLDER_COMPONENTS = [
  'ASelect',
  'Select',
  'select',
  'ATreeSelect',
  'TreeSelect',
  'treeSelect',
  'ACascader',
  'Cascader',
  'cascader',
  'AAutoComplete',
  'AutoComplete',
  'autoComplete',
  'ADatePicker',
  'DatePicker',
  'datePicker',
  'ATimePicker',
  'TimePicker',
  'timePicker',
]

const RANGE_PLACEHOLDER_COMPONENTS = [
  'ARangePicker',
  'RangePicker',
  'rangePicker',
  'ATimeRangePicker',
  'TimeRangePicker',
  'timeRangePicker',
]

export function resolveEditComponent<T = Record<string, any>>(
  component: any | ((context: EditableContext<T>) => any) | undefined,
  context: EditableContext<T>,
  fallback: any,
): any {
  if (typeof component === 'function') return component(context)
  return component ?? fallback
}

export interface ResolvedEditableEditor {
  Component: any
  fieldType?: EditableFieldType
  isCustom: boolean
}

export function resolveEditableEditor<T = Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
  fallback: any,
  valueType?: string | ((...args: any[]) => string),
): ResolvedEditableEditor {
  if (config?.component) {
    const Component = resolveEditComponent(config.component, context, fallback)
    return {
      Component,
      isCustom: !BUILTIN_EDITABLE_COMPONENTS.has(Component),
    }
  }

  const fieldType = config?.fieldType || getEditableFieldTypeFromValueType(valueType)
  const normalizedFieldType = normalizeEditableFieldType(fieldType)
  return {
    Component: EDITABLE_FIELD_COMPONENT_MAP[normalizedFieldType] ?? fallback,
    fieldType: normalizedFieldType,
    isCustom: false,
  }
}

export function getEditPlaceholderKind(component?: any): EditPlaceholderKind | undefined {
  const name = getComponentName(component)
  if (!name) return undefined
  if (RANGE_PLACEHOLDER_COMPONENTS.includes(name)) return 'range'
  if (INPUT_PLACEHOLDER_COMPONENTS.includes(name)) return 'input'
  if (SELECT_PLACEHOLDER_COMPONENTS.includes(name)) return 'select'
  return undefined
}

export function withDefaultEditProps(
  component: any,
  props: Record<string, any> = {},
  defaultPlaceholder?: string | string[],
) {
  const name = getComponentName(component)
  const nextProps = { ...props }
  if (name && CLEARABLE_COMPONENTS.includes(name) && nextProps.allowClear === undefined) {
    nextProps.allowClear = true
  }
  if (nextProps.placeholder === undefined && defaultPlaceholder !== undefined) {
    nextProps.placeholder = defaultPlaceholder
  }
  return nextProps
}

export function getEditorValueProps(
  component: any,
  value: any,
  onChange: (value: any) => void,
  format?: any,
  forceValue = false,
) {
  const name = getComponentName(component)
  if (
    !forceValue &&
    name &&
    ['ASwitch', 'Switch', 'switch', 'ACheckbox', 'Checkbox', 'checkbox'].includes(name)
  ) {
    return {
      checked: value,
      'onUpdate:checked': onChange,
    }
  }
  const normalizedValue =
    value === '' && name && SELECT_PLACEHOLDER_COMPONENTS.includes(name) ? undefined : value
  const kind = getDateValueKind(component)
  if (kind) {
    return {
      value: toEditorDateValue(normalizedValue, kind, format),
      'onUpdate:value': (next: any) => onChange(fromEditorDateValue(next, kind, format)),
    }
  }
  return {
    value: normalizedValue,
    'onUpdate:value': onChange,
  }
}

export function insertRecord<T>(
  source: T[],
  record: T,
  position: 'top' | 'bottom' = 'bottom',
): T[] {
  if (position === 'top') return [record, ...source]
  return [...source, record]
}

export function withFullWidthStyle(props: Record<string, any> = {}, component?: any) {
  const { style, ...rest } = props
  const objectStyle = style && typeof style === 'object' && !Array.isArray(style) ? style : {}
  if (isNonFillComponent(component)) {
    return Object.keys(objectStyle).length ? { ...rest, style: objectStyle } : rest
  }
  if (isWidthOnlyFillComponent(component)) {
    return {
      ...rest,
      style: { ...objectStyle, ...WIDTH_ONLY_FILL_STYLE },
    }
  }
  return {
    ...rest,
    style: { ...objectStyle, ...FULL_FILL_STYLE },
  }
}

const POPUP_SELECTOR = [
  '[class*="-dropdown"]',
  '[class*="-popup"]',
  '[class*="-popover"]',
  '[class*="-tooltip"]',
  '.ant-cascader-menu',
].join(',')

export function collectOtherEditingCells<T extends object>(
  editingCells: Record<string, T>,
  activeCellKey: string,
  options?: { excludePersistent?: boolean },
): T[] {
  return Object.entries(editingCells)
    .filter(([key, cell]) => {
      if (key === activeCellKey) return false
      if (options?.excludePersistent && (cell as { persistent?: boolean }).persistent) return false
      return true
    })
    .map(([, cell]) => cell)
}

export function isFocusOutsideEditor(event: FocusEvent, container: HTMLElement | null): boolean {
  const target = event.relatedTarget as any
  if (!target || typeof target !== 'object') return true
  const isNode =
    typeof Node !== 'undefined' ? target instanceof Node : typeof target?.nodeType === 'number'
  if (!isNode) return true
  if (container && typeof container.contains === 'function' && container.contains(target))
    return false
  // 点击 RadioGroup/CheckboxGroup 文本时，浏览器可能把焦点交给外层单元格。
  // 外层节点包含编辑器，仍属于编辑器内部，不能当作外部失焦。
  if (
    container &&
    target !== container &&
    typeof target.contains === 'function' &&
    target.contains(container)
  ) {
    return false
  }
  if (typeof target.closest === 'function' && target.closest(POPUP_SELECTOR)) return false
  return true
}

/**
 * 判断 singleActive 失焦时是否应提交并退出编辑。
 *
 * Switch / Checkbox / RadioGroup 等交互控件在点击时可能触发 relatedTarget 为空的
 * 内部失焦，这种情况不能退出；只有当焦点移动到编辑器外的真实目标时才退出。
 */
export function shouldExitOnFocusOut(
  component: any,
  event: FocusEvent,
  container: HTMLElement | null,
): boolean {
  const focusOutside = isFocusOutsideEditor(event, container)
  if (!shouldSkipFocusOutExit(component)) return focusOutside
  if (!event.relatedTarget) return false
  return focusOutside
}
