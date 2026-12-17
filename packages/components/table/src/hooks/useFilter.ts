/*
 * @Author: shen
 * @Date: 2022-11-05 09:11:51
 * @LastEditors: shen
 * @LastEditTime: 2025-08-29 14:19:13
 * @Description:
 */

import type { ComputedRef, Ref } from 'vue'
import type {
  ColumnsType,
  ProTableProps,
  FilterKey,
  FilterValue,
  FinallyColumnType,
  DefaultRecordType,
  ColumnFilterItem,
  DataIndex,
  FilterState,
} from '../components/interface'

import { computed, watchEffect, ref } from 'vue'
import { isEqual } from '@pro-design-vue/utils'
import { resolveFilterFieldType } from '../utils/util'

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

export function generateFilterInfo<RecordType>(
  filterStates: FilterState<RecordType>[],
): Record<string, FilterValue | null> {
  const currentFilters: Record<string, FilterValue | null> = {}

  filterStates.forEach(({ key, filteredKeys, column }) => {
    const hasFilterDropdown =
      column.filterDropdown || column?.slots?.filterDropdown || column.customFilterDropdown
    const { filters } = column
    if (hasFilterDropdown) {
      currentFilters[key] = filteredKeys || null
    } else if (column.filter) {
      // 新 filter 对象配置，直接使用过滤值
      currentFilters[key] = filteredKeys || null
    } else if (Array.isArray(filteredKeys)) {
      const keys = flattenKeys(filters)
      currentFilters[key] = keys.filter((originKey) => filteredKeys.includes(String(originKey)))
    } else {
      currentFilters[key] = null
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

function normalizeFilterValue(fieldType: string, value: any): any {
  if (!Array.isArray(value)) return value
  if (['digitRange', 'dateRange', 'timeRange', 'dateTimeRange'].includes(fieldType)) {
    if (value.length && Array.isArray(value[0])) {
      return value[0]
    }
  }
  if (['select', 'radioGroup', 'checkboxGroup', 'treeSelect', 'switch'].includes(fieldType)) {
    if (value.length === 1 && Array.isArray(value[0])) {
      return value[0]
    }
  }
  return value
}

function runDefaultFilter(fieldType: string, value: any, recordValue: any): boolean {
  if (value === undefined || value === null || value === '') return true

  switch (fieldType) {
    case 'text':
    case 'textarea':
    case 'password':
      return String(recordValue).toLowerCase().includes(String(value).toLowerCase())
    case 'digit':
    case 'rate':
    case 'progress':
    case 'money':
      return Number(recordValue) === Number(value)
    case 'digitRange':
      if (!Array.isArray(value) || value.length < 2) return true
      return Number(recordValue) >= Number(value[0]) && Number(recordValue) <= Number(value[1])
    case 'date':
    case 'dateTime':
    case 'dateWeek':
    case 'dateMonth':
    case 'dateQuarter':
    case 'dateYear':
      return new Date(recordValue).getTime() === new Date(value).getTime()
    case 'time':
      return getTimeSeconds(recordValue) === getTimeSeconds(value)
    case 'dateRange':
    case 'dateTimeRange':
      if (!Array.isArray(value) || value.length < 2) return true
      return (
        new Date(recordValue).getTime() >= new Date(value[0]).getTime() &&
        new Date(recordValue).getTime() <= new Date(value[1]).getTime()
      )
    case 'timeRange':
      if (!Array.isArray(value) || value.length < 2) return true
      return (
        getTimeSeconds(recordValue)! >= getTimeSeconds(value[0])! &&
        getTimeSeconds(recordValue)! <= getTimeSeconds(value[1])!
      )
    case 'select':
    case 'radioGroup':
    case 'switch':
      return Array.isArray(value)
        ? value.some((v) => String(v) === String(recordValue))
        : String(recordValue) === String(value)
    case 'checkboxGroup':
    case 'treeSelect':
      return Array.isArray(value)
        ? value.some((v) => String(v) === String(recordValue))
        : String(recordValue) === String(value)
    case 'cascader':
      if (Array.isArray(value[0])) {
        return value.some((path: any[]) =>
          Array.isArray(recordValue)
            ? path.length === recordValue.length &&
              path.every((v, i) => String(v) === String(recordValue[i]))
            : String(path[path.length - 1]) === String(recordValue),
        )
      }
      return Array.isArray(value)
        ? value.some((v) => String(v) === String(recordValue))
        : String(recordValue) === String(value)
    default:
      return true
  }
}

export function getFilterData<RecordType>(
  data: RecordType[],
  filterStates: FilterState<RecordType>[],
): RecordType[] {
  return filterStates.reduce((currentData, filterState) => {
    const {
      column: { onFilter, filters, filter: columnFilter, dataIndex },
      column,
      filteredKeys,
    } = filterState
    if (onFilter && filteredKeys && filteredKeys.length) {
      return currentData.filter((record) =>
        filteredKeys.some((key) => {
          const keys = flattenKeys(filters)
          const keyIndex = keys.findIndex((k) => String(k) === String(key))
          const realKey = keyIndex !== -1 ? keys[keyIndex] : key
          return onFilter(realKey!, record)
        }),
      )
    }
    // filter: true 与 filter 对象配置均走前端默认过滤规则
    if (columnFilter && filteredKeys) {
      const fieldType = resolveFilterFieldType(column)
      const customOnFilter = typeof columnFilter === 'object' ? columnFilter.onFilter : undefined
      return currentData.filter((record) => {
        const recordValue = getRecordValue(record, dataIndex)
        if (customOnFilter) {
          return filteredKeys.some((key) => customOnFilter(key, record))
        }
        return runDefaultFilter(
          fieldType,
          normalizeFilterValue(fieldType, filteredKeys),
          recordValue,
        )
      })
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
  defaultFilters?: Record<string, FilterValue | null>,
): FilterState<RecordType>[] {
  let filterStates: FilterState<RecordType>[] = []

  ;(columns || []).forEach((column) => {
    const hasFilterDropdown =
      column.filterDropdown || column?.slots?.filterDropdown || column.customFilterDropdown
    if (column.filters || hasFilterDropdown || 'onFilter' in column || column.filter) {
      let filteredKeys: FilterKey | undefined = undefined
      if (init && defaultFilters && column.columnKey in defaultFilters) {
        filteredKeys = defaultFilters[column.columnKey] as FilterKey
      }
      if (
        filteredKeys === undefined &&
        init &&
        column.filter &&
        typeof column.filter === 'object' &&
        column.filter.defaultValue !== undefined
      ) {
        filteredKeys = [column.filter.defaultValue] as FilterKey
      }
      filterStates.push({
        column,
        key: column.columnKey,
        filteredKeys,
        forceFiltered: column.filtered,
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
  sortedData: ComputedRef<RecordType[]>,
  allColumns: Ref<FinallyColumnType<RecordType>[]>,
  onFilterChange: (
    filters: Record<string, FilterValue | null>,
    filterStates: FilterState<RecordType>[],
  ) => void,
): {
  filterStates: Ref<FilterState<RecordType>[]>
  filters: ComputedRef<Record<string, FilterValue | null>>
  filterData: ComputedRef<RecordType[]>
  getFilters: (newFilterStates: FilterState<RecordType>[]) => RecordType[]
  changeFilter: (filterState: FilterState<RecordType>) => void
} {
  const filtStates = ref<FilterState<RecordType>[]>(
    collectFilterStates<RecordType>(allColumns.value, true, props.defaultFilters),
  )
  const filterStates = ref<FilterState<RecordType>[]>([])

  watchEffect(() => {
    const tableFilters = props.filters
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
          return { ...state, filteredKeys: tableFilteredKeys as FilterKey }
        }
        return state
      })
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
  })

  const filters = computed(() => generateFilterInfo(filterStates.value))
  const filterData = computed(() => getFilterData(sortedData.value, filterStates.value))

  return {
    filterStates,
    filters,
    filterData,
    getFilters: (newFilterStates: FilterState<RecordType>[]) =>
      getFilterData(sortedData.value, newFilterStates),
    changeFilter: (filterState: FilterState<RecordType>) => {
      const newFilterStates = filterStates.value.filter(({ key }) => key !== filterState.key)
      newFilterStates.push(filterState)
      filtStates.value = newFilterStates
      onFilterChange(generateFilterInfo(newFilterStates), newFilterStates)
    },
  }
}
