/*
 * @Author: shen
 * @Date: 2022-11-05 08:20:29
 * @LastEditors: shen
 * @LastEditTime: 2025-08-29 14:27:38
 * @Description:
 */
import { isEqual } from '@pro-design-vue/utils'
import type {
  ColumnsType,
  ColumnType,
  SortOrder,
  ProTableProps,
  SorterResult,
  DefaultRecordType,
  FinallyColumnType,
  CompareFn,
  SortState,
} from '../components/interface'
import type { ComputedRef, Ref } from 'vue'
import { shallowRef, watchEffect, computed } from 'vue'

export type { SortState } from '../components/interface'
export const ASCEND = 'asc'
export const DESCEND = 'desc'

/**
 * 统一排序方向：内部状态、sorter.order、compareFn 入参以及 update:sortOrder 均使用 'asc' | 'desc'，
 * 'ascend' | 'descend' 仅作为兼容 antd 的输入写法
 */
export function normalizeSortOrder(order: SortOrder | undefined | null): SortOrder {
  if (order === 'ascend') return ASCEND
  if (order === 'descend') return DESCEND
  return order ?? null
}

export function getMultiplePriority<RecordType>(column: ColumnType<RecordType>): number | false {
  if (typeof column.sorter === 'object' && typeof column.sorter.multiple === 'number') {
    return column.sorter.multiple
  }
  return false
}
export function nextSortDirection(
  sortDirections: SortOrder[],
  current: SortOrder | null,
): SortOrder {
  if (!current) {
    return sortDirections[0]!
  }

  return sortDirections[sortDirections.indexOf(current) + 1]!
}

export declare function getNewColumnsBySorter<RecordType>(
  columns: ColumnsType<RecordType>,
  sorterStates: SortState<RecordType>[],
  pos?: string,
): ColumnsType<RecordType>

function collectSortStates<RecordType = DefaultRecordType>(
  columns: FinallyColumnType<RecordType>[],
  init: boolean,
  defaultSortOrder?: Record<string, SortOrder>,
  forceAll?: boolean,
): SortState<RecordType>[] {
  let sortStates: SortState<RecordType>[] = []

  columns.forEach((column) => {
    if (column.children) {
      sortStates = [
        ...sortStates,
        ...collectSortStates(column.children || [], init, defaultSortOrder, forceAll),
      ]
    } else if (column.sorter) {
      const tableDefaultOrder = defaultSortOrder?.[column.columnKey]
      if (init && tableDefaultOrder) {
        sortStates.push({
          column,
          key: column.columnKey,
          multiplePriority: getMultiplePriority(column),
          sortOrder: normalizeSortOrder(tableDefaultOrder),
        })
      } else if (forceAll) {
        sortStates.push({
          column,
          key: column.columnKey,
          multiplePriority: getMultiplePriority(column),
          sortOrder: null,
        })
      }
    }
  })

  return sortStates
}

function getSortFunction<RecordType>(
  sorter: ColumnType<RecordType>['sorter'],
): CompareFn<RecordType> | false {
  if (typeof sorter === 'function') {
    return sorter
  }
  if (sorter && typeof sorter === 'object' && sorter.compare) {
    return sorter.compare
  }
  return false
}

function getSortData<RecordType>(
  data: readonly RecordType[],
  sortStates: SortState<RecordType>[],
  childrenColumnName: string,
): RecordType[] {
  const innerSorterStates = sortStates
    .slice()
    .sort((a, b) => (b.multiplePriority as number) - (a.multiplePriority as number))

  const cloneData = data.slice()

  // 比较函数与方向只解析一次，避免在 O(n log n) 次比较中重复读取 sorter 配置
  const runningSorters = innerSorterStates
    .map((state) => {
      const compareFn = getSortFunction(state.column.sorter)
      const direction = state.sortOrder === DESCEND ? -1 : 1
      return compareFn && state.sortOrder ? { compareFn, direction } : false
    })
    .filter(Boolean) as { compareFn: CompareFn<RecordType>; direction: number }[]

  if (!runningSorters.length) {
    return cloneData
  }
  return cloneData
    .sort((record1, record2) => {
      for (let i = 0; i < runningSorters.length; i += 1) {
        const { compareFn, direction } = runningSorters[i]!
        const compareResult = compareFn(record1, record2, direction === 1 ? ASCEND : DESCEND)

        if (compareResult !== 0) {
          return direction * compareResult
        }
      }

      return 0
    })
    .map<RecordType>((record) => {
      const subRecords = (record as any)[childrenColumnName]
      if (subRecords) {
        return {
          ...record,
          [childrenColumnName]: getSortData(subRecords, sortStates, childrenColumnName),
        }
      }
      return record
    })
}

function stateToInfo<RecordType>(sorterStates: SortState<RecordType>) {
  const { column, sortOrder } = sorterStates
  return {
    column: column.originColumn,
    order: sortOrder,
    field: column.dataIndex,
    columnKey: column.columnKey,
  }
}

function generateSorterInfo<RecordType>(
  sorterStates: SortState<RecordType>[],
): SorterResult<RecordType> | SorterResult<RecordType>[] {
  const list = sorterStates.filter(({ sortOrder }) => sortOrder).map(stateToInfo)
  if (list.length === 0 && sorterStates.length) {
    return {
      ...stateToInfo(sorterStates[sorterStates.length - 1]!),
      column: undefined,
    }
  }

  if (list.length <= 1) {
    return (list[0] || {}) as SorterResult<RecordType>
  }

  return list as SorterResult<RecordType>[]
}

export default function useSorter<RecordType = DefaultRecordType>(
  props: ProTableProps,
  allData: Ref<any[]>,
  allColumns: Ref<FinallyColumnType[]>,
  onSorterChange: (
    sorterResult: SorterResult<RecordType> | SorterResult<RecordType>[],
    sortStates: SortState<RecordType>[],
  ) => void,
): {
  sortedData: ComputedRef<any[]>
  sorterStates: Ref<SortState<RecordType>[]>
  sorter: ComputedRef<SorterResult<RecordType> | SorterResult<RecordType>[]>
  getSorters: (
    newSorterStates: SortState<RecordType>[],
  ) => SorterResult<RecordType> | SorterResult<RecordType>[]
  changeSorter: (sortState: SortState<RecordType>) => void
} {
  const sortStates = shallowRef<SortState<RecordType>[]>(
    collectSortStates<RecordType>(
      (allColumns.value || []) as FinallyColumnType<RecordType>[],
      true,
      props.defaultSortOrder,
      props.sortOrder !== undefined,
    ),
  )
  const sorterStates = shallowRef<SortState<RecordType>[]>([])
  let sorterTouched = false

  watchEffect(() => {
    const tableSortOrder = props.sortOrder
    const hasTableSort = tableSortOrder !== undefined
    // 始终读取内部排序状态：用户点击表头（changeSorter）后需要重新计算，
    // 否则已应用 defaultSortOrder 时首次点击不会更新排序
    const internalStates = sortStates.value
    let validate = true
    const collectedStates = collectSortStates(
      allColumns.value,
      !sorterTouched || hasTableSort,
      props.defaultSortOrder,
      hasTableSort,
    ) as SortState<RecordType>[]
    let validateStates: SortState<RecordType>[] = []
    const patchStates = (state: SortState<RecordType>) => {
      if (validate) {
        validateStates.push(state)
      } else {
        validateStates.push({
          ...state,
          sortOrder: null,
        })
      }
    }
    if (hasTableSort) {
      collectedStates.forEach((state: SortState<RecordType>) => {
        const order = tableSortOrder?.[state.key]
        patchStates({
          ...state,
          sortOrder: order !== undefined ? normalizeSortOrder(order) : null,
        })
      })
    } else if (collectedStates.length) {
      let multipleMode: boolean | null = null
      collectedStates.forEach((state: SortState<RecordType>) => {
        if (multipleMode === null) {
          patchStates(state)
          if (state.sortOrder) {
            if (state.multiplePriority === false) {
              validate = false
            } else {
              multipleMode = true
            }
          }
        } else if (multipleMode && state.multiplePriority !== false) {
          patchStates(state)
        } else {
          validate = false
          patchStates(state)
        }
      })
    } else {
      validateStates = internalStates
    }
    if (!(sorterStates.value === validateStates || isEqual(sorterStates.value, validateStates))) {
      sorterStates.value = validateStates
    }
  })

  const sortedData = computed(() => getSortData(allData.value, sorterStates.value, 'children'))
  const sorter = computed<SorterResult<RecordType> | SorterResult<RecordType>[]>(() =>
    generateSorterInfo(sorterStates.value),
  )

  return {
    sortedData,
    sorterStates,
    sorter,
    getSorters: (newSorterStates: SortState<RecordType>[]) => generateSorterInfo(newSorterStates),
    changeSorter: function (sortState: SortState<RecordType>) {
      const normalizedState = {
        ...sortState,
        sortOrder: normalizeSortOrder(sortState.sortOrder),
      }
      let newSorterStates: SortState<RecordType>[]
      if (
        normalizedState.multiplePriority !== false &&
        sorterStates.value.length &&
        sorterStates.value[0]?.multiplePriority !== false
      ) {
        newSorterStates = [
          ...sorterStates.value.filter(({ key }) => key !== normalizedState.key),
          normalizedState,
        ]
      } else {
        newSorterStates = [normalizedState]
      }
      sorterTouched = true
      sortStates.value = newSorterStates!
      onSorterChange(generateSorterInfo(newSorterStates), newSorterStates)
    },
  }
}
