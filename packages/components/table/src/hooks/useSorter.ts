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
  DefaultRecordType,
  FinallyColumnType,
  CompareFn,
  SortState,
  Sorters,
} from '../components/interface'
import type { ComputedRef, Ref } from 'vue'
import { shallowRef, watchEffect, computed } from 'vue'

export type { SortState } from '../components/interface'
export const ASCEND = 'asc'
export const DESCEND = 'desc'

/** 统一排序方向：内部状态、sorter.order、compareFn 入参以及 update:sortOrder 均使用 'asc' | 'desc' */
export function normalizeSortOrder(order: SortOrder | undefined | null): SortOrder {
  return order ?? null
}

export function getMultiplePriority<RecordType>(column: ColumnType<RecordType>): number | false {
  if (typeof column.sorter === 'object' && typeof column.sorter.multiple === 'number') {
    return column.sorter.multiple
  }
  return false
}

export interface SorterConfig<RecordType> {
  compare?: CompareFn<RecordType>
  multiple?: number
  directions?: SortOrder[]
  showTooltip?: boolean | import('ant-design-vue').TooltipProps
}

export function getSorterConfig<RecordType>(
  column: ColumnType<RecordType>,
): SorterConfig<RecordType> | undefined {
  return typeof column.sorter === 'object' ? column.sorter : undefined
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
  defaultSorters?: Sorters,
  forceAll?: boolean,
): SortState<RecordType>[] {
  let sortStates: SortState<RecordType>[] = []

  columns.forEach((column) => {
    if (column.children) {
      sortStates = [
        ...sortStates,
        ...collectSortStates(column.children || [], init, defaultSorters, forceAll),
      ]
    } else if (column.sorter) {
      const tableDefaultOrder = defaultSorters?.[column.columnKey]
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

export function getSortData<RecordType>(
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

function generateSorters<RecordType>(sorterStates: SortState<RecordType>[]): Sorters {
  // 按 multiplePriority 降序输出，使 onSortersChange / onChange / request 的 map 键顺序
  // 与前端实际生效的排序优先级一致（数字越大越优先）。
  return [...sorterStates]
    .sort((a, b) => (b.multiplePriority as number) - (a.multiplePriority as number))
    .reduce<Sorters>((acc, state) => {
      if (state.sortOrder) {
        acc[state.key] = state.sortOrder
      }
      return acc
    }, {})
}

export default function useSorter<RecordType = DefaultRecordType>(
  props: ProTableProps,
  allData: Ref<any[]>,
  allColumns: Ref<FinallyColumnType[]>,
  onSortersChange: (
    sorters: Sorters,
    sortStates: SortState<RecordType>[],
    changed?: { columnKey: string; sortOrder: SortOrder },
  ) => void,
): {
  sortedData: ComputedRef<any[]>
  sorterStates: Ref<SortState<RecordType>[]>
  sorters: ComputedRef<Sorters>
  changeSorter: (sortState: SortState<RecordType>) => void
} {
  const sortStates = shallowRef<SortState<RecordType>[]>(
    collectSortStates<RecordType>(
      (allColumns.value || []) as FinallyColumnType<RecordType>[],
      true,
      props.defaultSorters,
      props.sorters !== undefined,
    ),
  )
  const sorterStates = shallowRef<SortState<RecordType>[]>([])
  let sorterTouched = false
  let lastSorters: Sorters = {}
  let propsInitialized = false

  watchEffect(() => {
    const tableSorters = props.sorters
    // 初始化只记录基线，不算变化；之后任何来源导致的生效值变化都在这里 emit
    const isInitial = !propsInitialized
    propsInitialized = true
    const hasTableSorters = tableSorters !== undefined
    // 始终读取内部排序状态：用户点击表头（changeSorter）后需要重新计算，
    // 否则已应用 defaultSorters 时首次点击不会更新排序
    const internalStates = sortStates.value
    const collectedStates = collectSortStates(
      allColumns.value,
      !sorterTouched || hasTableSorters,
      props.defaultSorters,
      hasTableSorters,
    ) as SortState<RecordType>[]

    // 受控时先把每列的排序方向用 props.sorters 覆盖，再统一走下面的 multiple 校验。
    // 方案 2：配置了 sorter.multiple 才允许多列，否则只认第一个有排序的列。
    const sourceStates: SortState<RecordType>[] = hasTableSorters
      ? collectedStates.map((state) => {
          const order = tableSorters?.[state.key]
          return {
            ...state,
            sortOrder: order !== undefined ? normalizeSortOrder(order) : null,
          }
        })
      : collectedStates

    let validateStates: SortState<RecordType>[] = []
    if (sourceStates.length) {
      let validate = true
      let multipleMode: boolean | null = null
      const patchStates = (state: SortState<RecordType>) => {
        if (validate) {
          validateStates.push(state)
        } else {
          validateStates.push({ ...state, sortOrder: null })
        }
      }
      sourceStates.forEach((state) => {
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

    // 生效值变化（外部改值 / 列配置变化等）触发，changed 为 undefined（没有单一操作列）
    const nextSorters = generateSorters(validateStates)
    if (isInitial) {
      lastSorters = nextSorters
    } else if (!isEqual(lastSorters, nextSorters)) {
      lastSorters = nextSorters
      onSortersChange(nextSorters, validateStates, undefined)
    }
  })

  // 服务端查询模式下不做本地排序，数据保持服务端返回顺序
  const localQuery = computed(() => !(props.remoteQuery ?? !!props.request))
  const sortedData = computed(() =>
    localQuery.value
      ? getSortData(allData.value, sorterStates.value, props.childrenColumnName || 'children')
      : allData.value,
  )
  const sorters = computed<Sorters>(() => generateSorters(sorterStates.value))

  return {
    sortedData,
    sorterStates,
    sorters,
    changeSorter: function (sortState: SortState<RecordType>) {
      const normalizedState = {
        ...sortState,
        sortOrder: normalizeSortOrder(sortState.sortOrder),
      }
      let newSorterStates: SortState<RecordType>[]
      if (normalizedState.multiplePriority !== false) {
        // 被点击列支持多列：保留其他支持多列的列，替换同 key 的列。
        // 不再依赖 sorterStates[0]，避免受控重建后首列恰好是单列 sorter 时误降级。
        newSorterStates = [
          ...sorterStates.value.filter(
            ({ key, multiplePriority }) =>
              key !== normalizedState.key && multiplePriority !== false,
          ),
          normalizedState,
        ]
      } else {
        newSorterStates = [normalizedState]
      }
      sorterTouched = true
      sortStates.value = newSorterStates!
      const nextSorters = generateSorters(newSorterStates)
      lastSorters = nextSorters
      onSortersChange(nextSorters, newSorterStates, {
        columnKey: String(normalizedState.key),
        sortOrder: normalizedState.sortOrder,
      })
    },
  }
}
