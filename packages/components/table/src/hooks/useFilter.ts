/*
 * @Author: shen
 * @Date: 2022-11-05 09:11:51
 * @LastEditors: shen
 * @LastEditTime: 2025-08-29 14:19:13
 * @Description:
 */

import type { ComputedRef, Ref } from 'vue'
import type { Dayjs, OpUnitType } from 'dayjs'
import type {
  ColumnsType,
  ProTableProps,
  ColumnFilterValue,
  FilterValue,
  TableFilters,
  FinallyColumnType,
  DefaultRecordType,
  ColumnFilterItem,
  DataIndex,
  FilterState,
  ProTableDateFormatter,
} from '../components/interface'

import { computed, watchEffect, ref } from 'vue'
import dayjs from 'dayjs'
import { isEqual } from '@pro-design-vue/utils'
import { normalizeFilterValue, resolveFilterFieldType } from '../utils/util'
import { getDefaultDateFormat } from '../utils/editableCore'

const DATE_FILTER_FIELD_TYPES = ['date', 'dateRange', 'time', 'timeRange']

/**
 * 日期类过滤值对外统一输出字符串或数字，不再泄漏 dayjs：
 * - 默认 string：按列 valueType 选格式（time → HH:mm:ss，dateTime → YYYY-MM-DD HH:mm:ss，其余 YYYY-MM-DD）
 * - number：时间戳
 * - false：保持原值（显式不格式化）
 * - 函数：交给调用方决定
 */
function formatFilterValueForOutput(
  value: any,
  column: { valueType?: unknown },
  dateFormatter: ProTableDateFormatter | undefined,
): any {
  const formatOne = (item: any) => {
    if (!dayjs.isDayjs(item)) return item
    if (dateFormatter === false) return item
    if (dateFormatter === 'number') return item.valueOf()
    if (typeof dateFormatter === 'function') {
      return dateFormatter(item, String(column.valueType ?? ''), undefined, column)
    }
    const valueType = String(column.valueType ?? '')
    const fmt =
      valueType === 'time' || valueType === 'timeRange'
        ? getDefaultDateFormat('time')
        : valueType === 'dateTime' || valueType === 'dateTimeRange'
          ? 'YYYY-MM-DD HH:mm:ss'
          : getDefaultDateFormat('date')
    return item.format(fmt)
  }
  return Array.isArray(value) ? value.map(formatOne) : formatOne(value)
}

export type { FilterState } from '../components/interface'

export function flattenKeys(filters?: ColumnFilterItem[]) {
  let keys: FilterValue = []
  ;(filters || []).forEach(({ value, children }) => {
    keys.push(value)
    if (children) {
      keys = [...keys, ...flattenKeys(children)]
    }
  })
  return keys
}

/**
 * 汇总各列过滤值，键为 columnKey：
 * - 新版 `filter` 配置 / 自定义 filterDropdown：控件原始值（单值为基础类型，区间 / 多选为数组）
 * - 旧版 `filters` 列表：选中 key 映射回原始 filter value 后的数组
 * - 未过滤或已清除：`null`
 */
export function generateFilterInfo<RecordType>(
  filterStates: FilterState<RecordType>[],
  dateFormatter?: ProTableDateFormatter,
): TableFilters {
  const currentFilters: TableFilters = {}

  filterStates.forEach(({ key, filteredKeys, column }) => {
    const hasFilterDropdown =
      column.filterDropdown || column?.slots?.filterDropdown || column.customFilterDropdown
    const { filters } = column
    let outputValue: ColumnFilterValue = null
    if (column.filter || hasFilterDropdown) {
      // `0` / `false` 也是合法的过滤值，不能用 `||` 判断
      const value = isEmptyFilterValue(filteredKeys) ? null : (filteredKeys ?? null)
      // 日期类过滤值对外统一转字符串/数字；内部过滤仍使用原始 dayjs 值
      const effectiveFormatter =
        (column as { dateFormatter?: ProTableDateFormatter }).dateFormatter ?? dateFormatter
      outputValue =
        value !== null && DATE_FILTER_FIELD_TYPES.includes(resolveFilterFieldType(column))
          ? formatFilterValueForOutput(value, column, effectiveFormatter)
          : value
    } else if (Array.isArray(filteredKeys)) {
      const keys = flattenKeys(filters)
      outputValue = keys.filter((originKey) => filteredKeys.includes(String(originKey)))
    } else {
      outputValue = null
    }
    currentFilters[key] = outputValue

    // 自定义输出字段：单值用单个名字；区间用 'start|end' 按位拆分。
    const field = typeof column.filter === 'object' ? column.filter?.field : undefined
    if (!field) return
    const splitAt = field.indexOf('|')
    const addField = (name: string, value: ColumnFilterValue) => {
      if (name && !(name in currentFilters)) currentFilters[name] = value
    }
    if (splitAt === -1) {
      addField(field, outputValue)
    } else if (Array.isArray(outputValue) && outputValue.length >= 2) {
      addField(field.slice(0, splitAt), outputValue[0])
      addField(field.slice(splitAt + 1), outputValue[1])
    }
  })

  return currentFilters
}
function getRecordValue(record: any, dataIndex?: DataIndex) {
  if (!dataIndex) return record
  if (Array.isArray(dataIndex)) {
    return dataIndex.reduce((acc, key) => acc?.[key], record)
  }
  return record[dataIndex as string | number]
}

function getTimeSeconds(value: any): number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'string') {
    const parts = value.split(':').map(Number)
    if (parts.length >= 2 && parts.every((n) => !Number.isNaN(n))) {
      return parts[0]! * 3600 + parts[1]! * 60 + (parts[2] || 0)
    }
  }
  const date = new Date(value)
  if (!Number.isNaN(date.getTime())) {
    return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()
  }
  return null
}

/** 过滤值为空（undefined / null / '' 或全为空值的数组）时视为未过滤 */
function isEmptyFilterValue(value: any): boolean {
  if (value === undefined || value === null || value === '') return true
  if (Array.isArray(value)) return value.every((item) => isEmptyFilterValue(item))
  return false
}

/** 空值记录不参与任何默认过滤，避免 `String(null)` === 'null'、`Number('')` === 0 造成的误命中 */
function isEmptyRecordValue(value: any): boolean {
  return value === undefined || value === null || value === ''
}

/**
 * 日期类过滤值统一按本地时区解析。
 * 原实现使用 `new Date()`：'YYYY-MM-DD' 按 UTC 解析、'YYYY-MM-DD HH:mm:ss' 按本地时区解析，
 * 在非 UTC 时区下同一天的记录会因时间部分被排除。
 */
function toFilterDayjs(value: any) {
  if (value === undefined || value === null || value === '') return undefined
  const parsed = dayjs(value as any)
  return parsed.isValid() ? parsed : undefined
}

const DATE_FILTER_UNITS: Record<string, string> = {
  date: 'day',
  dateWeek: 'week',
  dateMonth: 'month',
  dateQuarter: 'quarter',
  dateYear: 'year',
}

function matchesOptionValue(recordValue: any, filterValue: any): boolean {
  // 多选类列的记录值可能是数组，只要包含任一选中项即命中
  if (Array.isArray(recordValue)) {
    return recordValue.some((item) => String(item) === String(filterValue))
  }
  return String(recordValue) === String(filterValue)
}

type DateParts = [number, number, number, number, number, number, number]

/** dayjs 按本地时区解析的常规格式：YYYY-MM-DD[ HH:mm[:ss[.SSS]]] */
const PLAIN_DATE_STRING_RE =
  /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\.(\d{1,3}))?)?$/

function parsePlainDateParts(value: string): DateParts | null {
  const matched = PLAIN_DATE_STRING_RE.exec(value)
  if (!matched) return null
  return [
    +matched[1]!,
    +matched[2]! - 1,
    +matched[3]!,
    +(matched[4] ?? 0),
    +(matched[5] ?? 0),
    +(matched[6] ?? 0),
    +(matched[7] ?? 0),
  ]
}

const dayStartValue = (day: Dayjs) => day.startOf('day').valueOf()
const timeValue = (day: Dayjs) => day.valueOf()
// 与 dayjs 解析同一字符串后的 startOf('day') / valueOf() 结果一致
const dayStartFromParts = ([year, month, day]: DateParts) => new Date(year, month, day).getTime()
const timeFromParts = ([year, month, day, hour, minute, second, ms]: DateParts) =>
  new Date(year, month, day, hour, minute, second, ms).getTime()

/**
 * 按原始字符串缓存日期的派生值（如当天零点的时间戳）。
 * 同一次过滤中记录的日期值往往大量重复，而解析与换算结果只取决于值本身；
 * 常规格式字符串直接按本地时间换算，避免逐值构造 dayjs
 */
function createDateValueCache(
  derive: (day: Dayjs) => number,
  deriveFast?: (parts: DateParts) => number,
) {
  const cache = new Map<string, number | null>()
  return (value: any): number | null => {
    if (typeof value !== 'string') {
      const day = toFilterDayjs(value)
      return day ? derive(day) : null
    }
    if (!cache.has(value)) {
      const parts = deriveFast ? parsePlainDateParts(value) : null
      let result: number | null
      if (parts) {
        result = deriveFast!(parts)
      } else {
        const day = toFilterDayjs(value)
        result = day ? derive(day) : null
      }
      cache.set(value, result)
    }
    return cache.get(value)!
  }
}

/** 与 dayjs `isSame(unit)` 等价：单位起点的时间戳相同 */
function dayUnitValue(unit: string) {
  // quarter 粒度按年份 + 季度换算，避免依赖 quarterOfYear 插件
  if (unit === 'quarter') return (day: Dayjs) => day.year() * 4 + Math.floor(day.month() / 3)
  return (day: Dayjs) => day.startOf(unit as OpUnitType).valueOf()
}

/**
 * 把过滤值预编译为针对单条记录的判断函数。
 * 过滤值相关的解析（大小写转换、日期解析、区间边界）与记录无关，只执行一次；
 * 空值记录不参与任何默认过滤，避免 `String(null)` === 'null'、`Number('')` === 0 造成的误命中
 */
function compileDefaultFilter(fieldType: string, value: any): (recordValue: any) => boolean {
  if (isEmptyFilterValue(value)) return () => true
  let match: (recordValue: any) => boolean

  switch (fieldType) {
    case 'text':
    case 'textarea':
    case 'password': {
      const keyword = String(value).toLowerCase()
      match = (recordValue) => String(recordValue).toLowerCase().includes(keyword)
      break
    }
    case 'digit':
    case 'rate':
    case 'progress':
    case 'money': {
      const target = Number(value)
      match = (recordValue) => Number(recordValue) === target
      break
    }
    case 'digitRange': {
      if (!Array.isArray(value) || value.length < 2) {
        match = () => true
        break
      }
      const min = Number(value[0])
      const max = Number(value[1])
      match = (recordValue) => Number(recordValue) >= min && Number(recordValue) <= max
      break
    }
    case 'date':
    case 'dateWeek':
    case 'dateMonth':
    case 'dateQuarter':
    case 'dateYear': {
      const unit = DATE_FILTER_UNITS[fieldType]!
      const filterDay = toFilterDayjs(value)
      const filterUnitValue = filterDay ? dayUnitValue(unit)(filterDay) : null
      const recordUnitValue = createDateValueCache(
        dayUnitValue(unit),
        unit === 'day' ? dayStartFromParts : undefined,
      )
      const fallback = new Date(value).getTime()
      match = (recordValue) => {
        const recordStart = recordUnitValue(recordValue)
        if (recordStart === null || filterUnitValue === null) {
          return new Date(recordValue).getTime() === fallback
        }
        return recordStart === filterUnitValue
      }
      break
    }
    case 'dateTime': {
      const filterDay = toFilterDayjs(value)
      const filterTime = filterDay?.valueOf() ?? null
      const recordTime = createDateValueCache(timeValue, timeFromParts)
      const fallback = new Date(value).getTime()
      match = (recordValue) => {
        const time = recordTime(recordValue)
        if (time === null || filterTime === null) {
          return new Date(recordValue).getTime() === fallback
        }
        return time === filterTime
      }
      break
    }
    case 'time': {
      const target = getTimeSeconds(value)
      match = (recordValue) => getTimeSeconds(recordValue) === target
      break
    }
    case 'dateRange':
    case 'dateTimeRange': {
      if (!Array.isArray(value) || value.length < 2) {
        match = () => true
        break
      }
      // 日期区间按天包含边界；日期时间区间按时间点包含边界
      const byDay = fieldType === 'dateRange'
      const start = toFilterDayjs(value[0])
      const end = toFilterDayjs(value[1])
      const startCompare =
        byDay && start ? start.startOf('day').valueOf() : (start?.valueOf() ?? null)
      const endCompare = byDay && end ? end.startOf('day').valueOf() : (end?.valueOf() ?? null)
      const recordValueOf = byDay
        ? createDateValueCache(dayStartValue, dayStartFromParts)
        : createDateValueCache(timeValue, timeFromParts)
      const [rawStart, rawEnd] = value
      match = (recordValue) => {
        const time = recordValueOf(recordValue)
        if (time === null || startCompare === null || endCompare === null) {
          const rawTime = new Date(recordValue).getTime()
          return rawTime >= new Date(rawStart).getTime() && rawTime <= new Date(rawEnd).getTime()
        }
        return time >= startCompare && time <= endCompare
      }
      break
    }
    case 'timeRange': {
      if (!Array.isArray(value) || value.length < 2) {
        match = () => true
        break
      }
      const startSeconds = getTimeSeconds(value[0])
      const endSeconds = getTimeSeconds(value[1])
      match = (recordValue) => {
        const recordSeconds = getTimeSeconds(recordValue)
        if (recordSeconds === null || startSeconds === null || endSeconds === null) return false
        return recordSeconds >= startSeconds && recordSeconds <= endSeconds
      }
      break
    }
    case 'select':
    case 'radioGroup':
    case 'switch':
    case 'checkboxGroup':
    case 'treeSelect': {
      // 多选类列的记录值可能是数组，只要包含任一选中项即命中
      const options = Array.isArray(value) ? value : [value]
      match = (recordValue) => options.some((option) => matchesOptionValue(recordValue, option))
      break
    }
    case 'cascader': {
      // 单选级联的值为一条路径（如 ['zhejiang', 'hangzhou']），多选为路径数组
      const paths = Array.isArray(value[0]) ? value : [value]
      match = (recordValue) =>
        paths.some((path: any[]) =>
          Array.isArray(recordValue)
            ? path.length === recordValue.length &&
              path.every((v, i) => String(v) === String(recordValue[i]))
            : String(path[path.length - 1]) === String(recordValue),
        )
      break
    }
    default:
      match = () => true
  }

  return (recordValue) => !isEmptyRecordValue(recordValue) && match(recordValue)
}

export function getFilterData<RecordType>(
  data: RecordType[],
  filterStates: FilterState<RecordType>[],
): RecordType[] {
  return filterStates.reduce((currentData, filterState) => {
    const { column, filteredKeys } = filterState
    const { onFilter, filters, filter: columnFilter, dataIndex } = column
    // 旧版 filters 列表 + onFilter：按选中的每个 key 调用，与 antd 行为一致
    if (!columnFilter && onFilter && Array.isArray(filteredKeys) && filteredKeys.length) {
      // 选中 key 到原始 filter value 的映射与记录无关，只解析一次，避免每条记录重复查找
      const keys = flattenKeys(filters)
      const realKeys = filteredKeys.map((key) => {
        const keyIndex = keys.findIndex((k) => String(k) === String(key))
        return keyIndex !== -1 ? keys[keyIndex] : key
      })
      return currentData.filter((record) => realKeys.some((realKey) => onFilter(realKey!, record)))
    }
    // filter: true 与 filter 对象配置均走前端默认过滤规则，过滤值为控件原始值
    if (columnFilter) {
      if (isEmptyFilterValue(filteredKeys)) return currentData
      const customOnFilter =
        typeof columnFilter === 'function'
          ? columnFilter
          : typeof columnFilter === 'object'
            ? columnFilter.onFilter
            : undefined
      if (customOnFilter) {
        return currentData.filter((record) => customOnFilter(filteredKeys, record))
      }
      const matches = compileDefaultFilter(resolveFilterFieldType(column), filteredKeys)
      return currentData.filter((record) => matches(getRecordValue(record, dataIndex)))
    }
    return currentData
  }, data)
}

export declare function getNewColumnsByFilters<RecordType>(
  columns: ColumnsType<RecordType>,
  filterStates: FilterState<RecordType>[],
  pos?: string,
): ColumnsType<RecordType>

function collectFilterStates<RecordType = DefaultRecordType>(
  columns: FinallyColumnType<RecordType>[],
  init: boolean,
  defaultFilters?: TableFilters,
): FilterState<RecordType>[] {
  let filterStates: FilterState<RecordType>[] = []

  ;(columns || []).forEach((column) => {
    const hasFilterDropdown =
      column.filterDropdown || column?.slots?.filterDropdown || column.customFilterDropdown
    if (column.filters || hasFilterDropdown || 'onFilter' in column || column.filter) {
      // 新版 filter 配置的过滤值统一归一为控件原始值
      let filteredKeys: ColumnFilterValue | undefined = undefined
      if (init && defaultFilters && column.columnKey in defaultFilters) {
        filteredKeys = normalizeFilterValue(column, defaultFilters[column.columnKey])
      }
      if (
        filteredKeys === undefined &&
        init &&
        column.filter &&
        typeof column.filter === 'object' &&
        column.filter.defaultValue !== undefined
      ) {
        filteredKeys = normalizeFilterValue(column, column.filter.defaultValue)
      }
      filterStates.push({
        column,
        key: column.columnKey,
        filteredKeys,
      })
    }
    if ('children' in column) {
      filterStates = [
        ...filterStates,
        ...collectFilterStates(column.children || [], init, defaultFilters),
      ]
    }
  })

  return filterStates
}

export default function useFilter<RecordType = DefaultRecordType>(
  props: ProTableProps,
  // 过滤作用于原始数据，排序在其后进行（见 InteralTable 的接线）
  sourceData: Ref<RecordType[]>,
  allColumns: Ref<FinallyColumnType<RecordType>[]>,
  onFilterChange: (
    filters: TableFilters,
    filterStates: FilterState<RecordType>[],
    changed?: { columnKey: string; value: ColumnFilterValue },
  ) => void,
): {
  filterStates: Ref<FilterState<RecordType>[]>
  filters: ComputedRef<TableFilters>
  filterData: ComputedRef<RecordType[]>
  getFilters: (newFilterStates: FilterState<RecordType>[]) => RecordType[]
  changeFilter: (filterState: FilterState<RecordType>) => void
} {
  const filtStates = ref<FilterState<RecordType>[]>(
    collectFilterStates<RecordType>(allColumns.value, true, props.defaultFilters),
  )
  const filterStates = ref<FilterState<RecordType>[]>([])
  let lastFilters: TableFilters = {}
  // 上一次读取到的受控 props，用于区分"外部改值"与"用户操作"；
  // 初始化不算外部改值（首次生效值由 defaultFilters / 空状态决定）
  let propsInitialized = false

  watchEffect(() => {
    const tableFilters = props.filters
    // 初始化只记录基线，不算变化；之后任何来源导致的生效值变化都在这里 emit
    const isInitial = !propsInitialized
    propsInitialized = true
    const hasTableFilters = tableFilters !== undefined
    const collectedStates = collectFilterStates<RecordType>(
      allColumns.value,
      !hasTableFilters,
      props.defaultFilters,
    )
    let newFilterStates: FilterState<RecordType>[] = []

    if (hasTableFilters) {
      newFilterStates = collectedStates.map((state) => {
        const tableFilteredKeys = tableFilters?.[state.key]
        if (tableFilteredKeys !== undefined) {
          return { ...state, filteredKeys: normalizeFilterValue(state.column, tableFilteredKeys) }
        }
        return state
      })
      // 受控时同步内部状态：changeFilter 以内部状态为基准生成 update:filters，
      // 否则其他列已生效的受控值会在事件载荷中丢失
      if (!(filtStates.value === newFilterStates || isEqual(filtStates.value, newFilterStates))) {
        filtStates.value = newFilterStates
      }
    } else {
      // 非表格级受控时保留内部状态，同时为新增列应用默认值
      const stateMap = new Map(filtStates.value.map((s) => [s.key, s]))
      newFilterStates = collectedStates.map((state) => {
        const existing = stateMap.get(state.key)
        return existing ? existing : state
      })
    }
    if (!(filterStates.value === newFilterStates || isEqual(filterStates.value, newFilterStates))) {
      filterStates.value = newFilterStates
    }

    // 生效值变化（外部改值 / 列配置变化等）触发，changed 为 undefined（没有单一操作列）
    const nextFilters = generateFilterInfo(newFilterStates, props.dateFormatter)
    if (isInitial) {
      lastFilters = nextFilters
    } else if (!isEqual(lastFilters, nextFilters)) {
      lastFilters = nextFilters
      onFilterChange(nextFilters, newFilterStates, undefined)
    }
  })

  const filters = computed(() => generateFilterInfo(filterStates.value, props.dateFormatter))
  const filterData = computed(() => getFilterData(sourceData.value, filterStates.value))

  return {
    filterStates,
    filters,
    filterData,
    getFilters: (newFilterStates: FilterState<RecordType>[]) =>
      getFilterData(sourceData.value, newFilterStates),
    changeFilter: (filterState: FilterState<RecordType>) => {
      // 以最新的内部状态为基准，避免同一 tick 内连续调用时相互覆盖
      const newFilterStates = filtStates.value.filter(({ key }) => key !== filterState.key)
      newFilterStates.push({
        ...filterState,
        filteredKeys: normalizeFilterValue(filterState.column, filterState.filteredKeys),
      })
      filtStates.value = newFilterStates
      const nextFilters = generateFilterInfo(newFilterStates, props.dateFormatter)
      lastFilters = nextFilters
      onFilterChange(nextFilters, newFilterStates, {
        columnKey: String(filterState.key),
        value: nextFilters[filterState.key] ?? null,
      })
    },
  }
}
