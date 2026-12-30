import type { WatchStopHandle } from 'vue'
import {
  computed,
  shallowRef,
  ref,
  watchEffect,
  inject,
  watch,
  toRaw,
  triggerRef,
  onActivated,
  onBeforeUnmount,
  isReactive,
  toRef,
  nextTick,
} from 'vue'

import { useProvideEditable } from '../../hooks/useEditable'
import { useProvidePopup } from '../../components/context/PopupContext'
import { useHScrollSyncProvide } from '../../hooks/useHScrollSync'
import { useVScrollSyncProvide } from '../../hooks/useVScrollSync'
import { useProvideTable } from '../../components/context/TableContext'
import { useProvideTableDomains } from '../../components/context/domains'
import type { TableContextProps } from '../../components/context/TableContext'
import { usePrefixCls } from '@pro-design-vue/hooks'

import { omit, debounce } from '@pro-design-vue/utils'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import { DEFAULT_LOCALE } from '@pro-design-vue/constants'
import { useInjectContainer } from '../../hooks/useContainer'
import useKVMap from '../../hooks/useKVMap'
import useLicense from '../../hooks/useLicense'
import eagerComputed from '../../utils/eagerComputed'
import useColumns from '../../hooks/useColumns'
import useSorter from '../../hooks/useSorter'
import useFilter from '../../hooks/useFilter'
import useCal from '../../hooks/useCal'
import useFlattenRecords from '../../hooks/useFlattenRecords'
import useSelection from '../../hooks/useRowSelection'
import usePagination, { getPaginationParam } from '../../hooks/usePagination'
import raf from '../../utils/raf'
import easeoutScroll from '../../utils/easeoutScroll'
import useData from '../../hooks/useData'
import supportSticky from '../../utils/supportSticky'
import classNames from '../../utils/classNames'
import useCellProps from '../../hooks/useCellProps'
import { useTreeLazyLoad } from './useTreeLazyLoad'

import type { SpinProps } from 'ant-design-vue'
import type {
  GetRowKey,
  Key,
  Sorters,
  TableLocale,
  ColumnType,
  DefaultRecordType,
  TableAction,
} from '../../components/interface'

import type { SortState } from '../../components/interface'
import type { FilterState, TableFilters } from '../../components/interface'

import { useTableInteractions } from '../../hooks/core/useTableInteractions'
import { useTableSticky } from '../../hooks/core/useTableSticky'
import { useTableSummary } from '../../hooks/core/useTableSummary'
export interface ChangeEventInfo<RecordType> {
  pagination: {
    current?: number
    pageSize?: number
    total?: number
  }
  filters: TableFilters
  sorters: Sorters
  filterStates: FilterState<RecordType>[]
  sorterStates: SortState<RecordType>[]
  currentDataSource: RecordType[]
  action: TableAction
}
const EMPTY_LIST: any[] = []
const buildProTableCore = (props: any, { expose, emit, slots }: any) => {
  const { table } = useProConfigInject()
  const counter = useInjectContainer()
  const rowKey = computed(() => props.rowKey ?? table?.value?.rowKey ?? 'id')
  const popupContainer = shallowRef<any>(null)
  const customUiCls = usePrefixCls('custom-ui')
  useProvidePopup()
  const getPopupContainer = computed(() => props.getPopupContainer!)
  const { status, watermarkMsg } = useLicense()

  const dragRowsHandle = new Map<Key, Set<HTMLSpanElement>>()
  const draggingRowKey = ref<Key | null>(null)
  const insertToRowKey = ref<Key | null>(null)
  const dragColumnsHandle = new Map<Key, Set<HTMLDivElement>>()
  const draggingColumnKey = ref<Key>('')
  const mergedSummaryPosition = computed(
    () => props.summaryPosition ?? table?.value?.summaryPosition ?? false,
  )
  const realHeaderHeight = ref(0)

  const localeData: any = inject('localeData', {
    antLocale: {
      Table: {
        triggerDesc: 'Click to sort descending',
        triggerAsc: 'Click to sort ascending',
        cancelSort: 'Click to cancel sorting',
      },
    },
  })

  const locale = computed<TableLocale>(() => {
    const antLocale = localeData?.antLocale || {}
    return {
      ...(antLocale.locale === DEFAULT_LOCALE.toLocaleLowerCase()
        ? {
            triggerDesc: '\u70B9\u51FB\u964D\u5E8F',
            triggerAsc: '\u70B9\u51FB\u5347\u5E8F',
            cancelSort: '\u53D6\u6D88\u6392\u5E8F',
          }
        : {}),
      ...(antLocale.Table || {}),
      ...(props.locale || {}),
    }
  })

  const scrollTop = ref(0)
  const scrollLeft = ref(0)
  const bodyWidth = ref(0)
  const bodyHeight = ref(0)
  const rootRef = ref<HTMLDivElement>()
  const paginationRef = ref<HTMLDivElement>()
  const measureWidthRef = shallowRef<HTMLDivElement>()

  const mergedScrollX = eagerComputed(() => props.scroll?.x)
  const mergedScrollY = eagerComputed(() => props.scroll?.y ?? props.height ?? props.maxHeight)
  // 固定表头（表体内部纵向滚动）时，表头本身已常驻，页面级吸顶会让表头脱离表体，需禁用
  const hasScrollY = eagerComputed(() => !!mergedScrollY.value)
  const bodyScrollWidth = ref(typeof mergedScrollX.value == 'number' ? mergedScrollX.value : 0)

  watch(mergedScrollX, () => {
    bodyScrollWidth.value = typeof mergedScrollX.value == 'number' ? mergedScrollX.value : 0
  })

  const virtual = eagerComputed<boolean>(() => !(props.virtual === false || !mergedScrollY.value))
  const xVirtual = eagerComputed<boolean>(
    () => props.xVirtual || (props.virtual !== false && props.xVirtual !== false),
  )

  const getRowKey = computed<GetRowKey>(() =>
    typeof rowKey.value == 'function'
      ? rowKey.value
      : (record: Record<string, any>) => {
          return record?.[rowKey.value as string]
        },
  )

  const rawData = shallowRef<DefaultRecordType[]>([])
  const rawColumns = shallowRef<ColumnType[]>([])

  // 树懒加载等已替换 rawData.value 的场景，v-model:dataSource 回流同一数组时无需再次
  // triggerRef（否则会重复触发全量 useKVMap/useFlattenRecords/useCal 重建）；
  // 编辑保存原地修改行对象仍走 triggerRef 契约。
  let selfTriggerSkippedData: DefaultRecordType[] | undefined
  const emitDataSourceChange = (data: DefaultRecordType[], skipSelfTrigger = false) => {
    if (skipSelfTrigger) {
      selfTriggerSkippedData = data
      nextTick(() => {
        if (selfTriggerSkippedData === data) selfTriggerSkippedData = undefined
      })
    } else {
      selfTriggerSkippedData = undefined
    }
    emit('data-change', data)
    emit('update:dataSource', data)
  }

  let dataSourceWatchStopHandle: WatchStopHandle
  let columnsWatchStopHandle: WatchStopHandle
  const clearEditableState: { current?: () => void } = {}
  watch(
    () => props.deepWatchDataSource,
    () => {
      dataSourceWatchStopHandle && dataSourceWatchStopHandle()
      dataSourceWatchStopHandle = watch(
        () => props.dataSource,
        (source) => {
          // The table emits its internal data through v-model:dataSource. Writing that same
          // array back is not an external change, so the editing state has to be kept.
          if (toRaw(source) === rawData.value) {
            if (source !== selfTriggerSkippedData) {
              triggerRef(rawData)
            }
            selfTriggerSkippedData = undefined
            return
          }
          // 浅拷贝数组以隔离外部增删行；行对象在编辑链路中始终按行不可变替换，
          // 无需全表 cloneDeep（大数据场景下深拷贝成本随行数线性放大）。
          rawData.value = Array.from(source || EMPTY_LIST)
          triggerRef(rawData)
          clearEditableState.current?.()
        },
        { immediate: true, deep: !!props.deepWatchDataSource },
      )
    },
    { immediate: true },
  )

  watch(
    () => props.deepWatchColumns,
    () => {
      columnsWatchStopHandle && columnsWatchStopHandle()
      columnsWatchStopHandle = watch(
        () => props.columns,
        () => {
          rawColumns.value = toRaw(props.columns) || EMPTY_LIST
          triggerRef(rawColumns)
        },
        { immediate: true, deep: !!props.deepWatchColumns },
      )
    },
    { immediate: true, deep: !!props.deepWatchColumns },
  )

  onBeforeUnmount(() => {
    dataSourceWatchStopHandle && dataSourceWatchStopHandle()
    columnsWatchStopHandle && columnsWatchStopHandle()
    clearTimeout(timer)
    raf.cancel(leftRaf)
    raf.cancel(topRaf)
  })

  const childrenColumnName = computed(
    () => props.childrenColumnName ?? table?.value?.childrenColumnName ?? 'children',
  )

  const expandIconType = computed(
    () => props.expandIconType ?? table?.value?.expandIconType ?? 'default',
  )

  const { getRecordByKey, getIndexsByKey, getKeyByIndexs, allDataRowKeys, allDataRootRowKeys } =
    useKVMap(rawData, childrenColumnName, getRowKey)

  const defaultExpandedRowKeys = shallowRef<Key[]>([])
  watchEffect(() => {
    props.defaultExpandedRowKeys && (defaultExpandedRowKeys.value = props.defaultExpandedRowKeys)
    props.defaultExpandAllRows && (defaultExpandedRowKeys.value = allDataRowKeys.value)
  })

  const mergedRowSelection = computed(() => {
    const rowSelection = props.rowSelection || {}
    const { checkStrictly = true } = rowSelection
    return { ...rowSelection, checkStrictly }
  })

  const expandedRowKeys = computed<Set<Key>>(
    () => new Set<Key>(props.expandedRowKeys || defaultExpandedRowKeys.value || []),
  )

  const { loadingKeys, isLazyLoading, loadChildren } = useTreeLazyLoad({
    props,
    rawData,
    childrenColumnName,
    getIndexsByKey,
    emitDataSourceChange,
    onLoadFailed: (key, record) => {
      if (!expandedRowKeys.value.has(key)) return
      if (props.expandedRowKeys === undefined) {
        defaultExpandedRowKeys.value = defaultExpandedRowKeys.value.filter((k) => k !== key)
      }
      const keys = [...expandedRowKeys.value].filter((k) => k !== key)
      emit('update:expandedRowKeys', keys)
      emit('expand', false, record)
      emit('expandedRowsChange', keys)
    },
  })

  const spinProps = computed<SpinProps>(() => {
    if (typeof props.loading === 'boolean') {
      return { spinning: props.loading }
    } else if (typeof props.loading === 'object') {
      return { spinning: true, ...props.loading }
    } else {
      return { spinning: false }
    }
  })

  const {
    openEditor,
    closeEditor,
    editKeys,
    editCellKeys,
    savingRowKeys,
    startEdit,
    stopEdit,
    startEditRow,
    stopEditRow,
    saveEdit,
    saveEditRow,
    validateEdit,
    validateAll,
    clearValidate,
    getEditData,
    clearEdit,
    addEditRow,
    removeEditRow,
    isEditing,
  } = useProvideEditable(props, {
    allColumns: rawColumns,
    getIndexsByKey,
    getRecordByKey,
    rawData,
    getRowKey,
    rootRef,
    emitDataSourceChange,
  })

  clearEditableState.current = clearEdit

  onActivated(() => {
    scrollTo({ left: 0, top: 0 })
  })

  let triggerOnChange: any = () => {}
  let userInteractedBeforeInit = false

  // 原生滚动条全平台已隐藏、改用不占布局的 6px 悬浮自绘滚动条，
  // 因此不再读取系统原生滚动条宽度（Win 15 / Mac 0），否则表体视口、表头占位、
  // 右侧固定列会按系统宽度产生补偿差异而错位。悬浮轨道尺寸由 XScroll/YScroll 固定提供。
  const scrollBarSize = shallowRef(0)
  const baseHeight = computed(() =>
    props.size === 'small' ? 39 : props.size === 'middle' ? 47 : 55,
  )
  const expandedRowRender = computed(() => props.expandedRowRender)
  const expandType = eagerComputed(() =>
    props.loadData
      ? 'nest'
      : rawData.value.some((column) => column?.[childrenColumnName.value]?.length)
        ? 'nest'
        : expandedRowRender.value
          ? 'row'
          : null,
  )
  const expandable = eagerComputed(() => !!props.expandedRowRender)

  const columns = useColumns({
    props,
    rawColumns,
    bodyScrollWidth,
    baseHeight,
    measureWidthRef,
    expandable,
    expandType,
    scrollLeft,
    bodyWidth,
    xVirtual,
    draggingColumnKey,
  })

  // 先过滤再排序：排序只作用于过滤后保留的行，切换排序时无需重排被过滤掉的记录
  const { filterData, filterStates, filters, changeFilter } = useFilter(
    props,
    rawData,
    columns.allColumns,
    (filters, filterStates, changed) => {
      userInteractedBeforeInit = true
      props['onUpdate:filters']?.(filters)
      props.onFiltersChange?.(filters, filterStates, changed)
      triggerOnChange({ filters, filterStates }, 'filter', true)
    },
  )

  const { sortedData, sorterStates, sorters, changeSorter } = useSorter(
    props,
    filterData,
    columns.allColumns,
    (sorters, sorterStates, changed) => {
      userInteractedBeforeInit = true
      scrollTop.value > bodyHeight.value && updateAnimate()
      props['onUpdate:sorters']?.(sorters)
      props.onSortersChange?.(sorters, sorterStates, changed)
      triggerOnChange({ sorters, sorterStates }, 'sort', false)
    },
  )

  const total = eagerComputed(() => sortedData.value.length)
  const paginationParam = computed(() => {
    if (props.pagination === false) {
      return {}
    }
    return getPaginationParam(props.pagination, mergedPagination.value)
  })

  const triggeronPaginationChange = (current: number, pageSize: number) => {
    const pagination = { ...paginationParam.value, current, pageSize }
    props['onUpdate:pagination'] &&
      emit(
        'update:pagination',
        isReactive(props.pagination)
          ? Object.assign(props.pagination || {}, pagination)
          : pagination,
      )
  }

  const {
    mergedPagination,
    pos,
    refreshPagination,
    onChange: onPaginationChange,
    onShowSizeChange,
    pageData,
  } = usePagination(total, props, sortedData, (current, pageSize) => {
    const pagination = { ...paginationParam.value, current, pageSize }
    triggeronPaginationChange(current, pageSize)
    updateAnimate()
    triggerOnChange({ pagination }, 'paginate')
  })

  const {
    flattenData,
    keyEntities,
    pageDataRowKeys,
    pageDataEnableRowKeys,
    checkboxPropsMap,
    getRowFlattenIndexByKey,
    isMyChildren,
    getRowByFlattenIndex,
  } = useFlattenRecords(
    pageData,
    childrenColumnName,
    expandedRowKeys,
    getRowKey,
    expandType,
    mergedRowSelection,
  )

  const cal = useCal(props, flattenData, bodyHeight, scrollTop, virtual, keyEntities)

  const { rowPosition, viewportHeight, startIndex, endIndex } = cal
  const { leftWidth, rightWidth, centerWidth, bodyMaxWidth } = columns

  const selection = useSelection(props, mergedRowSelection, rawData, {
    prefixCls: computed(() => props.prefixCls!),
    pageData,
    getRowKey,
    getRecordByKey,
    childrenColumnName,
    locale,
    flattenData,
    keyEntities,
    checkboxPropsMap,
    allDataRowKeys,
    allDataRootRowKeys,
    pageDataRowKeys,
    pageDataEnableRowKeys,
  })

  const bodyRef = ref<HTMLDivElement>()
  let leftRaf: any, topRaf: any

  const scrollTo = (options: any = {}, type = 'auto', isAnimate = false) => {
    if (!isAnimate) {
      updateAnimate()
    }
    const mergeOptions =
      typeof options === 'number'
        ? { top: options }
        : typeof options === 'object' && options !== null
          ? options
          : {}
    let left, top
    if ('left' in mergeOptions) {
      left = mergeOptions.left || 0
    } else if ('columnIndex' in mergeOptions) {
      const position = columns.getColumnPosition(mergeOptions.columnIndex!)
      if (position) {
        left = position.left - leftWidth.value
      }
    } else if ('columnKey' in mergeOptions) {
      const position = columns.getColumnPositionByKey(mergeOptions.columnKey!)
      if (position) {
        left = position.left - leftWidth.value
      }
    }
    if ('top' in mergeOptions) {
      top = Math.min(Math.max(mergeOptions.top || 0, 0), maxScrollTop.value)
    } else if ('rowKey' in mergeOptions) {
      const pos = cal.getRowPositionByKey(mergeOptions.rowKey!)
      if (pos) {
        top = pos
      }
    }

    left = Math.max(Math.min(maxScrollLeft.value, left || 0), 0)
    if (!showVerticalScrollbar.value) {
      top = 0
    }
    if (type === 'smooth') {
      if (left !== undefined) {
        raf.cancel(leftRaf)
        leftRaf = easeoutScroll(scrollLeft.value, left, (val: number) => {
          scrollLeft.value = val
        })
      }
      if (top !== undefined) {
        raf.cancel(topRaf)
        topRaf = easeoutScroll(scrollTop.value, top, (val: number) => {
          scrollTop.value = val
        })
      }
    } else {
      if (left !== undefined) {
        scrollLeft.value = left
      }
      if (top !== undefined) {
        scrollTop.value = top
      }
    }
  }

  const useAnimate = ref(false)
  const animateRows = computed(() => {
    return !!(props.animateRows ?? table?.value?.animateRows)
  })

  let timer: any
  watch(
    animateRows,
    (newVal) => {
      useAnimate.value = newVal
    },
    { immediate: true },
  )

  const updateAnimate = () => {
    useAnimate.value = false
    clearTimeout(timer)
    timer = setTimeout(() => {
      useAnimate.value = animateRows.value
    }, 100)
  }

  const maxScrollLeft = computed(() => bodyMaxWidth.value - bodyWidth.value)
  const maxScrollTop = computed(() => viewportHeight.value - bodyHeight.value)
  const onScroll = (e) => {
    emit('scroll', e)
  }

  const hScrollSync = useHScrollSyncProvide({ scrollLeft, maxScrollLeft, onScroll, bodyWidth })
  const vScrollSync = useVScrollSyncProvide({
    scrollTop,
    maxScrollTop,
    onScroll,
    updateAnimate,
    bodyWidth,
  })
  // Mac 触摸板 momentum 滚动时合成器先滚源容器、主线程 scroll 事件异步滞后，造成表头错位
  // 与竖向露白。在表格根节点 capture 接管 wheel，同帧写入全部参与同步的滚动容器。
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return
    const handledH = hScrollSync.handleWheel(e)
    const handledV = vScrollSync.handleWheel(e)
    if (handledH || handledV) {
      e.preventDefault()
    }
  }
  // 鼠标进入表格内容区即显示悬浮滚动条（不等到实际滚动），离开后隐藏
  const isTableHover = ref(false)
  const onTableEnter = () => {
    isTableHover.value = true
  }
  const onTableLeave = () => {
    isTableHover.value = false
  }
  let wheelRoot: HTMLElement | undefined
  const bindWheel = (dom?: HTMLElement) => {
    if (wheelRoot === dom) return
    wheelRoot?.removeEventListener('wheel', onWheel, { capture: true })
    wheelRoot?.removeEventListener('mouseenter', onTableEnter)
    wheelRoot?.removeEventListener('mouseleave', onTableLeave)
    wheelRoot = dom
    wheelRoot?.addEventListener('wheel', onWheel, { capture: true, passive: false })
    wheelRoot?.addEventListener('mouseenter', onTableEnter)
    wheelRoot?.addEventListener('mouseleave', onTableLeave)
  }
  watch(rootRef, (dom) => bindWheel(dom), { immediate: true, flush: 'post' })
  onBeforeUnmount(() => bindWheel(undefined))

  const { data, pos: dataRowPosition } = useData(
    props,
    rowPosition,
    flattenData,
    startIndex,
    endIndex,
    draggingRowKey,
    useAnimate,
    getRowFlattenIndexByKey,
  )

  const pingedLeft = ref(false)
  const pingedRight = ref(false)
  const noPinged = ref(false)

  watchEffect(() => {
    pingedLeft.value = supportSticky && !!scrollLeft.value
    pingedRight.value =
      supportSticky &&
      centerWidth.value - (bodyWidth.value - leftWidth.value - rightWidth.value) > scrollLeft.value
    noPinged.value = !pingedLeft.value && !pingedRight.value
  })

  const rootClass = computed(() =>
    classNames({
      [`${props.prefixCls}`]: true,
      [`${props.prefixCls}-support-sticky`]: supportSticky,
      [`${props.prefixCls}-stripe`]: props.stripe,
      [`${props.prefixCls}-bordered`]: props.bordered ?? table?.value?.bordered,
      [`${props.prefixCls}-${props.size}`]: true,
      [`${props.prefixCls}-ping-left`]: pingedLeft.value,
      [`${props.prefixCls}-ping-right`]: pingedRight.value,
      [`${props.prefixCls}-no-ping`]: noPinged.value,
      [`${props.prefixCls}-has-animate`]: animateRows.value,
    }),
  )
  const rootStyle = computed(() => ({
    height: typeof props.height == 'number' ? `${props.height}px` : props.height,
    maxHeight: typeof props.maxHeight == 'number' ? `${props.maxHeight}px` : props.maxHeight,
    minHeight: typeof props.minHeight == 'number' ? `${props.minHeight}px` : props.minHeight,
  }))

  const showHorizontalScrollbar = ref(false)
  const debounceFn = debounce(() => {
    showHorizontalScrollbar.value = bodyMaxWidth.value > bodyWidth.value
    if (bodyWidth.value > bodyScrollWidth.value) {
      bodyScrollWidth.value = bodyWidth.value
    }
  }, 100)

  watch([bodyMaxWidth, bodyWidth], () => {
    debounceFn()
  })
  onBeforeUnmount(() => {
    debounceFn.cancel()
  })

  const showVerticalScrollbar = eagerComputed(
    () => !!mergedScrollY.value && bodyHeight.value + 0.9 < viewportHeight.value,
  )
  const scrollToFirstRow = eagerComputed(
    () => !props.scroll || (props.scroll && props.scroll.scrollToFirstRowOnChange !== false),
  )

  triggerOnChange = (
    info: Partial<ChangeEventInfo<DefaultRecordType>>,
    action: TableAction,
    reset = false,
  ) => {
    if (reset) {
      refreshPagination()
      triggeronPaginationChange(1, mergedPagination.value.pageSize!)
      if (props.pagination) {
        props.pagination.onChange?.(1, mergedPagination.value.pageSize)
      }
    }
    if (scrollToFirstRow.value) {
      scrollTop.value = 0
    }
    props.onChange?.(
      info.pagination || mergedPagination.value,
      info.filters || filters.value,
      info.sorters || sorters.value,
      {
        currentDataSource: info.currentDataSource || sortedData.value,
        action,
      },
    )
  }

  const hasEffectiveValue = (value: Record<string, any> | undefined) =>
    !!value && Object.values(value).some((item) => item !== null && item !== undefined)

  let initialChangeTriggered = false
  watch(
    [filters, sorters],
    () => {
      if (
        initialChangeTriggered ||
        userInteractedBeforeInit ||
        (!hasEffectiveValue(filters.value) && !hasEffectiveValue(sorters.value))
      ) {
        return
      }
      initialChangeTriggered = true
      triggerOnChange({ filters: filters.value, sorters: sorters.value }, 'init')
    },
    { immediate: true, flush: 'post' },
  )

  const paginationProps = computed(() => {
    return omit(mergedPagination.value, ['position', 'onChange', 'onShowSizeChange', 'fieldNames'])
  })

  const paginationClass = computed(() => {
    return {
      [`${props.prefixCls}-pagination`]: true,
      [`${props.prefixCls}-pagination-${pos.value.bottom}`]: true,
      [`${customUiCls}`]: true,
    }
  })
  const { bottomPaginationHeight, resolvedSticky, mergedSticky, bottomPaginationStyle } =
    useTableSticky({
      props,
      globalTable: computed(() => table?.value),
      hasFullScreen: computed(() => counter.hasFullScreen.value),
      hasScrollY: computed(() => !!hasScrollY.value),
      pageData,
      pos,
      realHeaderHeight,
      scrollBarSize,
    })

  const { mergedSummarySlot } = useTableSummary({
    props,
    slots,
    allColumns: columns.allColumns,
  })

  const indentSize = computed(() => (typeof props.indentSize == 'number' ? props.indentSize : 15))

  const cellProps = useCellProps({
    leftColumns: columns.leftColumns,
    rightColumns: columns.rightColumns,
    visibleCenterColumns: columns.visibleCenterColumns,
    allColumns: columns.allColumns,
    data,
    mergedRowHeights: cal.mergedRowHeights,
    startIndex,
    getColumnPosition: columns.getColumnPosition,
    bodyWidth,
    leftWidth,
    centerWidth,
    getRowHeight: cal.getRowHeight,
    customCell: toRef(props, 'customCell'),
    startEdit,
    stopEdit,
    saveEdit,
    isEditing: (rowKey: Key, columnKey?: Key) => isEditing(rowKey, columnKey),
    editingRowKeys: editKeys,
    editingCellKeys: editCellKeys,
    savingRowKeys,
  })

  watch(
    [realHeaderHeight, scrollLeft],
    () => {
      popupContainer.value?.alignPopup?.()
    },
    { flush: 'post' },
  )

  const interactions = useTableInteractions({
    props,
    emit,
    rawColumns,
    rawData,
    childrenColumnName,
    getRecordByKey,
    isMyChildren,
    expandedRowKeys,
    defaultExpandedRowKeys,
    emitDataSourceChange,
    loadChildren,
  })

  const tableContext: TableContextProps = {
    ...interactions,
    ...cal,
    ...columns,
    ...cellProps,
    startEdit,
    stopEdit,
    saveEdit,
    isEditing: (rowKey: Key, columnKey?: Key) => isEditing(rowKey, columnKey),
    savingRowKeys,
    rootRef,
    rawData,
    getRowFlattenIndexByKey,
    prefixCls: computed(() => props.prefixCls!),
    draggingRowKey,
    insertToRowKey,
    status,
    useAnimate,
    animateRows,
    expandIconType,
    watermarkMsg,
    virtual,
    xVirtual,
    dataRowPosition,
    rawColumns,
    bodyHeight,
    scrollTop,
    scrollLeft,
    supportSticky,
    childrenColumnName,
    bodyScrollWidth,
    baseHeight,
    startIndex,
    data,
    pageData,
    getRecordByKey,
    getIndexsByKey,
    expandType,
    loadingKeys,
    isLazyLoading,
    flattenData,
    expandedRowKeys,
    indentSize,
    props,
    hasScrollY,
    sticky: mergedSticky,
    resolvedSticky,
    bodyWidth,
    scrollTo,
    scrollBarSize,
    leftWidth,
    rightWidth,
    centerWidth,
    showVerticalScrollbar,
    showHorizontalScrollbar,
    isTableHover,
    getRowKey,
    selection,
    locale,
    sorterStates,
    changeSorter,
    changeFilter,
    filterStates,
    keyEntities,
    pageDataRowKeys,
    pageDataEnableRowKeys,
    checkboxPropsMap,
    mergedRowSelection,
    getPopupContainer,
    allDataRowKeys,
    allDataRootRowKeys,
    dragRowsHandle,
    isMyChildren,
    getKeyByIndexs,
    getRowByFlattenIndex,
    draggingColumnKey,
    dragColumnsHandle,
    onColumnDrag: () => {},
    columnDrag: computed(() => props.columnDrag ?? table?.value?.columnDrag),
    columnResizable: computed(() => props.columnResizable ?? table?.value?.columnResizable),
    summaryFixed: mergedSummaryPosition,
    realHeaderHeight,
    bottomPaginationHeight,
    pos,
    paginationInfo: paginationProps,
  }
  useProvideTable(tableContext)
  // 域 Context 与聚合 Context 指向同一响应式对象，消费者可渐进迁移至窄契约
  useProvideTableDomains(tableContext)

  const tabGuardTopRef = ref()
  const tabGuardBottomRef = ref()

  expose({
    scrollTo,
    scrollLeft,
    scrollTop,
    rootRef,
    paginationRef,
    startEdit,
    stopEdit,
    startEditRow,
    stopEditRow,
    saveEdit,
    saveEditRow,
    validateEdit,
    validateAll,
    clearValidate,
    getEditData,
    clearEdit,
    addEditRow,
    removeEditRow,
    openEditor,
    closeEditor,
    bodyRef: computed(() => {
      return (bodyRef.value as any)?.bodyRef
    }),
  })

  return {
    bodyRef,
    spinProps,
    rowPosition,
    viewportHeight,
    startIndex,
    data,
    watermarkMsg,
    rootStyle,
    rootClass,
    watermarkStyle: computed<any>(() => ({
      minWidth: '100px!important',
      minHeight: '40px!important',
      position: 'absolute!important',
      fontSize: '20px!important',
      opacity: '0.8!important',
      bottom: '40px!important',
      right: '40px!important',
      pointerEvents: 'none',
      display: 'block!important',
      zIndex: '999999!important',
      color: '#000000!important',
      margin: '0px!important',
      padding: '0px!important',
      transform: 'unset!important',
    })),
    mergedPagination,
    pos,
    onPaginationChange,
    scrollBarSize,
    scrollTop,
    bodyScrollWidth,
    bodyWidth,
    scrollLeft,
    cal,
    selection,
    locale,
    paginationProps,
    slots,
    mergedScrollX,
    mergedScrollY,
    bodyHeight,
    measureWidthRef,
    flattenData,
    rootRef,
    paginationRef,
    mergedSummaryPosition,
    mergedSummarySlot,
    handleResize: (e: CustomEvent) => {
      realHeaderHeight.value = e.detail.height
    },
    handlePaginationResize: (e: CustomEvent) => {
      bottomPaginationHeight.value = e.detail.height
    },
    popupContainer,
    tabGuardTopRef,
    tabGuardBottomRef,
    onShowSizeChange,
    customUiCls,
    paginationClass,
    bottomPaginationStyle,
    mergedSticky,
  }
}

/** 命名的模板绑定类型：避免 SFC 声明序列化触发 TS7056 */
export type ProTableCoreBindings = ReturnType<typeof buildProTableCore>

export const useProTableCore = (props: any, ctx: any): ProTableCoreBindings =>
  buildProTableCore(props, ctx)
