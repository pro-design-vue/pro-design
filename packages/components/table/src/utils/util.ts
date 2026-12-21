import { isVNode, camelize, Fragment, Comment } from 'vue'
import { isEmptyElement } from '@pro-design-vue/utils'

import type { CSSProperties, VNodeChild, VNodeNormalizedChildren, VNode } from 'vue'
import type {
  Bordered,
  BorderedType,
  ColumnsType,
  ColumnType,
  DataIndex,
  FilterFieldType,
  Key,
  OptionConfig,
} from '../components/interface'

export function is(val: unknown, type: string) {
  return toString.call(val) === `[object ${type}]`
}

export function isFunction(val: unknown): val is Function {
  return typeof val === 'function'
}

export function isArray(val: any): val is Array<any> {
  return val && Array.isArray(val)
}

export function isString(val: unknown): val is string {
  return is(val, 'String')
}

export declare const isSymbol: (val: any) => boolean

export function isObject(val: any): val is Record<any, any> {
  return val !== null && is(val, 'Object')
}

export declare function getColumnKey<RecordType>(
  column: ColumnType<RecordType>,
  defaultKey: string,
): Key

/**
 * 根据 key 和 dataIndex 生成唯一 id
 *
 * @param key 用户设置的 key
 * @param dataIndex 在对象中的数据
 * @param index 序列号，理论上唯一
 */
export const genColumnKey = (key?: string | number, index?: number | string): string => {
  if (key) {
    return Array.isArray(key) ? key.join('-') : key.toString()
  }
  return `${index}`
}

/**
 * 解析 options.search 的关键字字段名，默认 keyword
 * 统一 Table / ToolBar / useFetchData 三处的解析逻辑
 */
export const getOptionSearchName = (search: OptionConfig['search']): string =>
  (search && search !== true && search.name) || 'keyword'

/**
 * 调用 options.search.onSearch 钩子
 * 返回 false 表示拦截本次搜索（与 Promise 返回值兼容，保持同步判断语义）
 */
export const invokeOptionSearch = (search: OptionConfig['search'], keyword: string): boolean => {
  if (!search || search === true) {
    return true
  }
  return search.onSearch?.(keyword) !== false
}

/**
 * 裁剪记录 Map：仅保留 keepKeys 中的 key
 * 用于跨分页选中场景，避免未选中记录随翻页无限累积
 */
export const pruneRecordMap = <T>(records: Map<any, T>, keepKeys: Set<any>): void => {
  records.forEach((_, key) => {
    if (!keepKeys.has(key)) {
      records.delete(key)
    }
  })
}

export function getColumnPos(index: number, pos?: string) {
  return pos ? `${pos}-${index}` : `${index}`
}

export function getCellKey(rowKey: Key, colKey: Key) {
  return [rowKey, colKey].join('_')
}

export declare function getNewColumnsByWidth<RecordType>(
  columns: ColumnsType<RecordType>,
  newWidths: Record<string, number>,
  pos?: string,
): ColumnsType<RecordType>
export declare type SortOrder = 'desc' | 'asc' | 'descend' | 'ascend' | null
export interface ColumnTitleProps<RecordType> {
  /** @deprecated Please use `sorterColumns` instead. */
  sortOrder?: SortOrder
  /** @deprecated Please use `sorterColumns` instead. */
  sortColumn?: ColumnType<RecordType>
  sortColumns?: {
    column: ColumnType<RecordType>
    order: SortOrder
  }[]
  filters?: Record<string, string[]>
}
export declare function renderColumnTitle<RecordType>(
  title: any,
  props: ColumnTitleProps<RecordType>,
): any
export function objectToEmpty(obj: Record<string, any>): void {
  for (const key in obj) Object.prototype.hasOwnProperty.call(obj, key) && delete obj[key]
}

function toArray<T>(arr: T | readonly T[]): T[] {
  if (arr === undefined || arr === null) {
    return []
  }
  return (Array.isArray(arr) ? arr : [arr]) as T[]
}

export function getPathValue<ValueType, ObjectType extends object>(
  record: ObjectType,
  path: DataIndex,
): ValueType | null {
  // Skip if path is empty
  if (!path && typeof path !== 'number') {
    return record as unknown as ValueType
  }

  const pathList = toArray(path)

  let current: ValueType | ObjectType = record

  for (let i = 0; i < pathList.length; i += 1) {
    if (!current) {
      return null
    }

    const prop = pathList[i]!
    current = current[prop]
  }

  return current as ValueType
}

export declare function setPathValue<ValueType, ObjectType extends object>(
  record: ObjectType,
  path: DataIndex,
  value: ValueType,
): ValueType

export function isValidElement(element: VNode | VNode[]) {
  if (Array.isArray(element) && element.length === 1) {
    element = element[0]!
  }
  return element && isVNode(element) && typeof element.type !== 'symbol' // remove text node
}

export const parseStyleText = (cssText: string | CSSProperties, camel?: boolean) => {
  const res = {}
  const listDelimiter = /;(?![^(]*\))/g
  const propertyDelimiter = /:(.+)/
  if (typeof cssText === 'object') return cssText
  cssText.split(listDelimiter).forEach(function (item) {
    if (item) {
      const tmp = item.split(propertyDelimiter)
      if (tmp.length > 1) {
        const k = camel ? camelize(tmp[0]!.trim()) : tmp[0]!.trim()
        res[k] = tmp[1]!.trim()
      }
    }
  })
  return res
}

export function setPromise(fn: any): {
  promise: Promise<void>
  cancel: () => void
} {
  let rejectFn: (reason?: any) => void
  let isCancel = false
  return {
    promise: new Promise((resolve, reject) => {
      rejectFn = reject
      Promise.resolve().then(() => {
        resolve('')
      })
    })
      .then(() => {
        if (!isCancel) {
          fn()
        }
      })
      .catch(() => {}),
    cancel: () => {
      isCancel = true
      rejectFn && rejectFn()
    },
  }
}

export function arrDel(list: Key[], value: Key) {
  if (!list) return []
  const clone = list.slice()
  const index = clone.indexOf(value)
  if (index >= 0) {
    clone.splice(index, 1)
  }
  return clone
}

export function arrAdd(list: Key[], value: Key) {
  const clone = (list || []).slice()
  if (clone.indexOf(value) === -1) {
    clone.push(value)
  }
  return clone
}
const isValid = (value: any): boolean => {
  return value !== undefined && value !== null && value !== ''
}
export default isValid

export type VNodeChildAtom = Exclude<VNodeChild, Array<any>>
export type RawSlots = Exclude<VNodeNormalizedChildren, Array<any> | null | string>

export type FlattenVNodes = Array<VNodeChildAtom | RawSlots>
const flattenChildren = (
  children: FlattenVNodes | VNode | VNodeNormalizedChildren,
  filterEmpty = true,
): FlattenVNodes => {
  const vNodes = isArray(children) ? children : [children]
  const result: FlattenVNodes = []
  vNodes.forEach((child: any) => {
    if (isArray(child)) {
      result.push(...flattenChildren(child, filterEmpty))
    } else if (child && child.type === Fragment) {
      result.push(...flattenChildren(child.children, filterEmpty))
    } else if (child && isVNode(child)) {
      if (filterEmpty && !isEmptyElement(child)) {
        result.push(child)
      } else if (!filterEmpty) {
        result.push(child)
      }
    } else if (isValid(child)) {
      result.push(child)
    }
  })
  return result
}
export function convertChildrenToColumns<RecordType>(
  elements: any[] = [],
): ColumnsType<RecordType> {
  const flattenElements = flattenChildren(elements)
  const columns: any[] = []
  flattenElements.forEach((element: any) => {
    if (!element) {
      return
    }
    const key = element.key
    const style = element.props?.style || {}
    const cls = element.props?.class || ''
    const props = element.props || {}
    for (const [k, v] of Object.entries(props)) {
      props[camelize(k)] = v
    }
    const { default: children, ...restSlots } = element.children || {}
    const column = { ...restSlots, ...props, style, class: cls }
    if (key) {
      column.key = key
    }
    if (element.type?.__S_TABLE_COLUMN_GROUP) {
      column.children = convertChildrenToColumns(
        typeof children === 'function' ? children() : children,
      )
    } else {
      const customRender = element.children?.default
      column.customRender = column.customRender || customRender
    }
    columns.push(column)
  })
  return columns
}

export const eventsClose = (e1: MouseEvent | Touch, e2: MouseEvent | Touch, diff: number) => {
  return (
    diff !== 0 &&
    Math.max(Math.abs(e1.clientX - e2.clientX), Math.abs(e1.clientY - e2.clientY)) <= diff
  )
}
export declare function getNestItemData<T>(
  data: T[],
  indexs: number[],
  childrenColumnName: string,
): T
export function addNestItemData<T>(
  data: T[],
  indexs: number[],
  childrenColumnName: string,
  itemData: T,
): any[] {
  let item: T
  let copyData: T[] = data
  let currentData: T[] = []
  const indexsLen = indexs.length
  if (indexsLen === 0) {
    data.splice(0, 0, itemData)
    return data
  }
  for (let i = 0; i < indexsLen; i++) {
    item = copyData[indexs[i]!]!
    if (i === indexsLen - 1) {
      currentData = copyData
    }
    copyData = item?.[childrenColumnName] || []
  }
  currentData.splice(indexs[indexsLen - 1]! + 1, 0, itemData)
  return currentData
}

export function deleteNestItemData<T>(
  data: T[],
  indexs: number[],
  childrenColumnName: string,
): any[] {
  let item: T
  let copyData: T[] = data
  let currentData: T[] = []
  const indexsLen = indexs.length
  for (let i = 0; i < indexsLen; i++) {
    item = copyData[indexs[i]!]!
    if (i === indexsLen - 1) {
      currentData = copyData
    }
    copyData = item?.[childrenColumnName] || []
  }
  currentData.splice(indexs[indexsLen - 1]!, 1)
  return currentData
}

export function isPromise<T = any>(val: any): val is Promise<T> {
  return is(val, 'Promise') && isFunction(val.then) && isFunction(val.catch)
}

export function ensureValidVNode(vnodes: any): any {
  return vnodes.some(
    (vnode: any) =>
      !isVNode(vnode) ||
      (vnode.type !== Comment && !(vnode.type === Fragment && !ensureValidVNode(vnode.children))),
  )
    ? vnodes
    : null
}

export const isBordered = (borderType: BorderedType, border?: Bordered) => {
  if (border === undefined) {
    return false
  }
  if (typeof border === 'boolean') {
    return border
  }
  return border[borderType]
}

/** valueType 到过滤控件类型的映射，用于 filter 未显式指定 fieldType 时推导 */
export const VALUE_TYPE_TO_FIELD_TYPE: Record<string, FilterFieldType> = {
  text: 'text',
  textarea: 'text',
  password: 'text',
  code: 'text',
  jsonCode: 'text',
  digit: 'digit',
  digitRange: 'digitRange',
  percent: 'digit',
  second: 'digit',
  money: 'digit',
  date: 'date',
  dateRange: 'dateRange',
  dateTime: 'date',
  dateTimeRange: 'dateRange',
  fromNow: 'date',
  time: 'time',
  timeRange: 'timeRange',
  select: 'select',
  radioGroup: 'radioGroup',
  checkboxGroup: 'checkboxGroup',
  switch: 'switch',
  treeSelect: 'treeSelect',
  cascader: 'cascader',
}

/**
 * 解析列过滤的实际控件类型：
 * filter.fieldType > valueType 推导 > 'text'，`filter: true` 与对象配置保持一致
 */
export function resolveFilterFieldType(column: {
  valueType?: unknown
  filter?: unknown
}): FilterFieldType {
  const filterConfig = column.filter
  const configured =
    filterConfig && typeof filterConfig === 'object'
      ? (filterConfig as { fieldType?: FilterFieldType }).fieldType
      : undefined
  return configured ?? VALUE_TYPE_TO_FIELD_TYPE[column.valueType as string] ?? 'text'
}

const RANGE_FILTER_FIELD_TYPES = ['digitRange', 'dateRange', 'timeRange', 'dateTimeRange']

/** 过滤值本身即为数组的控件：多选、级联、多选模式下的 select / treeSelect */
function isMultiValueFilterField(column: { filter?: unknown }, fieldType: FilterFieldType) {
  if (fieldType === 'checkboxGroup' || fieldType === 'cascader') return true
  const filterConfig = typeof column.filter === 'object' ? column.filter : undefined
  const fieldProps = (filterConfig as { fieldProps?: Record<string, any> } | undefined)?.fieldProps
  if (!fieldProps) return false
  if (fieldType === 'select') return fieldProps.mode === 'multiple' || fieldProps.mode === 'tags'
  if (fieldType === 'treeSelect') return !!fieldProps.multiple || !!fieldProps.treeCheckable
  return false
}

/**
 * 新版 `filter` 配置的过滤值统一使用控件原始值：单值控件为基础类型（日期类为 Dayjs），
 * 区间控件为 `[start, end]`，多选控件为数组。`defaultValue`、受控 `filters`、`onFilter`、
 * `onChange` / `request` 中的过滤值均为同一形态。
 * 兼容旧的包裹写法：`[value]`、`[[start, end]]` 会被解包。
 * 旧版 `filters` 列表 / `filterDropdown` 的值保持 key 数组不变，与 antd 一致。
 */
export function normalizeFilterValue(column: { filter?: unknown }, value: any): any {
  if (!Array.isArray(value)) return value
  if (!column.filter) return value
  const fieldType = resolveFilterFieldType(column)
  if (RANGE_FILTER_FIELD_TYPES.includes(fieldType)) {
    return value.length === 1 && Array.isArray(value[0]) ? value[0] : value
  }
  if (
    !isMultiValueFilterField(column, fieldType) &&
    value.length === 1 &&
    !Array.isArray(value[0])
  ) {
    return value[0]
  }
  return value
}
