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
import EditableDigitRange from '../components/Body/EditableDigitRange'
import { noteOnce } from './warning'

dayjs.extend(customParseFormat)

export type EditableKey = string | number
export type EditableMode = 'cell' | 'row'
export type EditableTrigger = 'click' | 'dblclick'
export type EditableEditMode = 'active' | 'always'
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
  | 'digitRange'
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
  digitRange: EditableDigitRange,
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
  keepEdit?: boolean | ((context: EditableContext<T>) => boolean)
  inlineError?: boolean
  required?: boolean
  disabled?: boolean | ((context: EditableContext<T>) => boolean)
  editErrorDisplay?: EditErrorDisplay
  editable?: boolean | ((context: EditableContext<T>) => boolean)
  popupSelector?: string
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
  editMode?: EditableEditMode
  trigger?: EditableTrigger
  editErrorDisplay?: EditErrorDisplay
  editKeys?: EditableKey[]
  defaultEditKeys?: EditableKey[]
  onlyOne?: boolean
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

/** 列配置对象内 editable 解析；未配置返回 undefined，表示允许编辑 */
export function getColumnEditableFlag<T extends Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
): boolean | undefined {
  const value = (config as EditableColumnConfig<T> | undefined)?.editable
  if (typeof value === 'function') return !!value(context)
  return typeof value === 'boolean' ? value : undefined
}

/** 列级 keepEdit 解析；未配置返回 undefined，表示跟随表格级 editMode */
export function getColumnKeepEdit<T extends Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
): boolean | undefined {
  const value = (config as EditableColumnConfig<T> | undefined)?.keepEdit
  if (typeof value === 'function') return !!value(context)
  return typeof value === 'boolean' ? value : undefined
}

/** 列级 disabled 解析；未配置时返回 undefined，保留 fieldProps.disabled 的行为 */
export function getColumnDisabled<T extends Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
): boolean | undefined {
  const value = (config as EditableColumnConfig<T> | undefined)?.disabled
  if (typeof value === 'function') return !!value(context)
  return typeof value === 'boolean' ? value : undefined
}

/**
 * Whether a cell should stay in edit mode because of its static configuration.
 *
 * Global `editMode: 'always'` keeps every editable cell open; column-level
 * `keepEdit` overrides that per column (so `'always'` + `keepEdit: false` makes
 * a single column activate on demand). Under `editMode: 'active'` only an
 * explicit `keepEdit: true` keeps the editor open.
 */
export function shouldKeepEditing({
  editMode,
  keepEdit,
}: {
  editMode: EditableEditMode
  keepEdit?: boolean
}): boolean {
  if (keepEdit !== undefined) return keepEdit
  return editMode === 'always'
}

export function getTableEditable<T>(
  editable?: boolean | TableEditableConfig<T>,
): TableEditableConfig<T> | undefined {
  if (!editable) return undefined
  const config = editable === true ? {} : editable
  const editKeys = config.editKeys ?? config.defaultEditKeys ?? []
  return {
    mode: 'cell',
    editMode: 'active',
    trigger: 'click',
    onlyOne: false,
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
]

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
  'EditableDigitRange',
  'digitRange',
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

export function withFullWidthStyle(
  props: Record<string, any> = {},
  component?: any,
  isCustom = false,
  autoHeight = false,
) {
  const { style, ...rest } = props
  const objectStyle = style && typeof style === 'object' && !Array.isArray(style) ? style : {}
  if (isNonFillComponent(component)) {
    return Object.keys(objectStyle).length ? { ...rest, style: objectStyle } : rest
  }
  // 列级开启自动行高时不注入固定高度，由编辑器内容自然撑开单元格
  if (autoHeight) {
    return {
      ...rest,
      style: { ...objectStyle, ...WIDTH_ONLY_FILL_STYLE },
    }
  }
  // 自定义编辑器根节点结构未知，只撑满宽度，由单元格容器负责垂直居中；
  // 注入固定高度会让根节点撑满单元格，导致其内部内容贴顶。
  if (isCustom || isWidthOnlyFillComponent(component)) {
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

/** antd 弹出层选择器：弹出层挂在 body，与编辑容器无 DOM 父子关系 */
export const POPUP_SELECTOR = [
  '.ant-select-dropdown',
  '.ant-cascader-dropdown',
  '.ant-cascader-menu',
  '.ant-picker-dropdown',
  '.ant-dropdown',
  '.ant-popover',
  '.ant-modal',
  '.ant-drawer',
  '.ant-mentions-dropdown',
  '.ant-auto-complete-dropdown',
].join(',')

export interface EditablePopupOptions {
  /** 自定义编辑器 expose 的弹层 DOM，支持单个或多个 */
  popupElements?: HTMLElement | HTMLElement[] | null
  /** 自定义编辑器 expose 的弹层打开状态，弹层无法提供 DOM 时的兜底 */
  isPopupOpen?: boolean
  /** 列级 popupSelector，用于无法修改第三方组件源码的场景 */
  popupSelector?: string
}

function toElementArray(elements?: HTMLElement | HTMLElement[] | null): HTMLElement[] {
  if (!elements) return []
  return Array.isArray(elements) ? elements : [elements]
}

function isNodeTarget(target: any): boolean {
  if (!target || typeof target !== 'object') return false
  return typeof Node !== 'undefined' ? target instanceof Node : typeof target?.nodeType === 'number'
}

function matchesPopupSelector(node: any, selector: string): boolean {
  if (!selector || typeof node?.matches !== 'function') return false
  try {
    return node.matches(selector)
  } catch {
    return false
  }
}

/**
 * 判断点击落点（或其所属弹出层）是否属于编辑器内部，命中则不应失活。
 * allowAncestorTarget 仅用于 focusout 的 relatedTarget：点击 RadioGroup/CheckboxGroup
 * 文本时焦点可能交给包含编辑容器的外层单元格；鼠标点击的 event.target 不应走此兜底，
 * 否则点击 body 等包含表格的页面祖先会被误判为编辑器内部而失活失败。
 */
export function isEventInsideEditorPopup(
  event: Event,
  container: HTMLElement | null,
  options: EditablePopupOptions = {},
  allowAncestorTarget = false,
): boolean {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : []
  const target = event.target as any
  const containsTarget = (node: HTMLElement | null | undefined) =>
    !!node &&
    (path.includes(node) ||
      (isNodeTarget(target) && typeof node.contains === 'function' && node.contains(target)))
  // 表格本身可能位于 Modal / Drawer 中，这类祖先节点不是编辑器的弹出层
  const isEditorAncestor = (node: any) =>
    !!container &&
    node !== container &&
    typeof node?.contains === 'function' &&
    node.contains(container)

  // 点击落在编辑容器内部
  if (containsTarget(container)) return true

  // 自定义组件 expose 的弹层 DOM
  if (toElementArray(options.popupElements).some((el) => containsTarget(el))) return true
  // 弹层无法提供 DOM 时，由组件声明打开状态
  if (options.isPopupOpen) return true

  const selector = options.popupSelector
    ? `${POPUP_SELECTOR},${options.popupSelector}`
    : POPUP_SELECTOR
  if (path.some((node) => !isEditorAncestor(node) && matchesPopupSelector(node, selector))) {
    return true
  }
  // focusout 的 relatedTarget 没有 composedPath，沿祖先链查找弹出层（排除编辑器祖先）
  if (isNodeTarget(target)) {
    let node: any = target
    while (node && typeof node.matches === 'function') {
      if (!isEditorAncestor(node) && matchesPopupSelector(node, selector)) return true
      node = node.parentElement
    }
  }
  // 仅 focusout 的 relatedTarget 可能落到包含编辑容器的外层单元格
  if (
    allowAncestorTarget &&
    container &&
    isNodeTarget(target) &&
    target !== container &&
    typeof target.contains === 'function' &&
    target.contains(container)
  ) {
    return true
  }
  return false
}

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

/**
 * 判断 focusout 的焦点是否移到了编辑器及弹出层之外的真实节点。
 * relatedTarget 为空时不视为外部失焦，交由文档级外部点击判定真实落点。
 */
export function isFocusOutsideEditor(
  event: FocusEvent,
  container: HTMLElement | null,
  options: EditablePopupOptions = {},
): boolean {
  const target = event.relatedTarget as any
  if (!target) return false
  if (!isNodeTarget(target)) return true
  if (container && typeof container.contains === 'function' && container.contains(target)) {
    return false
  }
  return !isEventInsideEditorPopup(
    { target, composedPath: () => [] } as unknown as Event,
    container,
    options,
    true,
  )
}

export function shouldExitOnFocusOut(
  event: FocusEvent,
  container: HTMLElement | null,
  options: EditablePopupOptions = {},
): boolean {
  return isFocusOutsideEditor(event, container, options)
}
