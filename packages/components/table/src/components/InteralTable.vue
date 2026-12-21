<!--
 * @Author: shen
 * @Date: 2023-11-01 09:29:27
 * @LastEditors: shen
 * @LastEditTime: 2026-07-09 16:15:34
 * @Description:
-->
<script lang="ts">
import type { CSSProperties, Ref, WatchStopHandle, DefineComponent, ComputedRef } from 'vue'
import {
  computed,
  defineComponent,
  h,
  shallowRef,
  ref,
  watchEffect,
  inject,
  watch,
  toRaw,
  triggerRef,
  onActivated,
  onBeforeUnmount,
  onMounted,
  isReactive,
  toRef,
} from 'vue'
import { Spin, Pagination } from 'ant-design-vue'
import { baseTableProps } from './interface'
import { DOWN, LEFT, UP } from './Drag/constant'
import { addNestItemData, deleteNestItemData } from '../utils/util'
import { useProvideEditable } from '../hooks/useEditable'
import { useProvidePopup } from './context/PopupContext'
import { useHScrollSyncProvide } from '../hooks/useHScrollSync'
import { useVScrollSyncProvide } from '../hooks/useVScrollSync'
import { useProvideTable } from './context/TableContext'
import { usePrefixCls } from '@pro-design-vue/hooks'
import { resize } from '@pro-design-vue/directives'
import { omit, debounce, isPromise, cloneDeep } from '@pro-design-vue/utils'
import { useResizeObserver } from '@vueuse/core'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import { DEFAULT_LOCALE } from '@pro-design-vue/constants'
import { useInjectContainer } from '../hooks/useContainer'
import useKVMap from '../hooks/useKVMap'
import useLicense from '../hooks/useLicense'
import devWarning from '../utils/devWarning'
import eagerComputed from '../utils/eagerComputed'
import getScrollBarSize from '../utils/getScrollBarSize'
import { clampColumnResizeWidth } from '../utils/columnWidth'
import useColumns from '../hooks/useColumns'
import useSorter from '../hooks/useSorter'
import useFilter from '../hooks/useFilter'
import useCal from '../hooks/useCal'
import useFlattenRecords from '../hooks/useFlattenRecords'
import useSelection from '../hooks/useRowSelection'
import usePagination, { getPaginationParam } from '../hooks/usePagination'
import raf from '../utils/raf'
import easeoutScroll from '../utils/easeoutScroll'
import useData from '../hooks/useData'
import supportSticky from '../utils/supportSticky'
import { resolveSticky, findStickyBlockerIndex } from '../utils/resolveSticky'
import classNames from '../utils/classNames'
import useCellProps from '../hooks/useCellProps'
import TableSlotsContextProvider from './context/TableSlotsContext'
import MeasureWidth from './MeasureWidth.vue'
import PopupContainer from './PopupContainer.vue'
import AutoHeightHeader from './AutoHeightHeader/Header.vue'
import Header from './Header/Header.vue'
import Body from './Body/Body.vue'
import XScroll from './Scrollbar/XScroll'
import SummaryDeclarative from './Summary/Declarative'
import {
  collectColumnSummary,
  hasColumnSummary,
  normalizeSummaryRows,
  pickSummarySource,
} from '../utils/resolveSummary'

import type { SpinProps } from 'ant-design-vue/es/spin'
import type {
  GetRowKey,
  Key,
  Sorters,
  TableLocale,
  TableSummaryConfig,
  ColumnType,
  ResizeActionType,
  DragRowEventInfo,
  DragColumnEventInfo,
  DefaultRecordType,
  TableAction,
  ProTableProps,
} from './interface'
import type { CustomSlotsType } from '../utils/type'
import type { SortState } from './interface'
import type { FilterState, TableFilters } from './interface'
import type { ContextSlots } from './context/TableSlotsContext'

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

export default defineComponent({
  name: 'ProTable',
  inheritAttrs: false,
  directives: { resize },
  components: {
    TableSlotsContextProvider,
    Spin,
    MeasureWidth,
    Pagination,
    PopupContainer,
    AutoHeightHeader,
    ProHeader: Header,
    ProBody: Body,
    HorizontalScroll: XScroll,
  },
  props: baseTableProps(),
  emits: [
    'update:pagination',
    'scroll',
    'update:selectedRowKeys',
    'update:expandedRowKeys',
    'update:columns',
    'update:filters',
    'update:sorters',
    'expand',
    'expandedRowsChange',
    'resizeColumn',
    'update:dataSource',
    'data-change',
  ],
  slots: {} as CustomSlotsType<ContextSlots>,
  setup(props, { expose, emit, slots }) {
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
    const mergedSummaryPosition = computed(() => {
      const raw =
        props.summaryPosition ??
        props.summaryFixed ??
        table?.value?.summaryPosition ??
        table?.value?.summaryFixed
      return raw === true || raw === ('' as any) ? 'bottom' : (raw ?? false)
    })
    const realHeaderHeight = ref(0)

    watchEffect(() => {
      devWarning(
        !(typeof rowKey.value == 'function' && rowKey.value.length > 1),
        'table',
        '`index` parameter of `rowKey` function is deprecated. There is no guarantee that it will work as expected.',
      )
    })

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

    const mergedScrollX = eagerComputed(() => props.scrollX ?? props.scroll?.x)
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

    const emitDataSourceChange = (data: DefaultRecordType[]) => {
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
              triggerRef(rawData)
              return
            }
            rawData.value = cloneDeep(source || EMPTY_LIST)
            triggerRef(rawData)
            clearEditableState.current?.()
          },
          { immediate: true, deep: !!props.deepWatchDataSource },
        )
      },
      { immediate: true, deep: true },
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

    const expandedRowKeys = computed(
      () => new Set(props.expandedRowKeys || defaultExpandedRowKeys.value || []),
    )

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

    const scrollBarSize = shallowRef(getScrollBarSize())
    const baseHeight = computed(() =>
      props.size === 'small' ? 39 : props.size === 'middle' ? 47 : 55,
    )
    const expandedRowRender = computed(() => props.expandedRowRender)
    const expandType = eagerComputed(() =>
      rawData.value.some((column) => column?.[childrenColumnName.value]?.length)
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
      const mergeOptions = typeof options == 'number' ? { top: options } : options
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

    useHScrollSyncProvide({ scrollLeft, maxScrollLeft, onScroll, bodyWidth })
    useVScrollSyncProvide({ scrollTop, maxScrollTop, onScroll, updateAnimate, bodyWidth })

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
        centerWidth.value - (bodyWidth.value - leftWidth.value - rightWidth.value) >
          scrollLeft.value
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
      return omit(mergedPagination.value, [
        'position',
        'onChange',
        'onShowSizeChange',
        'fieldNames',
      ])
    })

    const paginationClass = computed(() => {
      return {
        [`${props.prefixCls}-pagination`]: true,
        [`${props.prefixCls}-pagination-${pos.value.bottom}`]: true,
        [`${customUiCls}`]: true,
      }
    })
    const bottomPaginationHeight = ref(0)
    // 底部总结栏高度，由 Body 通过 bottomSummaryResize 事件上报。
    // 底部栈只含底部总结栏，不能用 Body 的 summaryHeight（顶/底共用同一个 ref）
    const bottomSummaryHeight = ref(0)
    // 可视高，接入真实测量前恒为 0；为 0 时纯函数不降级
    const stickyViewportHeight = ref(0)

    // container 与其他新字段一样遵循「实例 > 全局」优先级（spec 7）
    const stickyContainer = computed(() => {
      const inst =
        typeof props.sticky === 'object' && props.sticky !== null
          ? props.sticky.container
          : undefined
      const glob =
        typeof table?.value?.sticky === 'object' && table?.value?.sticky !== null
          ? table?.value?.sticky.container
          : undefined
      return inst ?? glob
    })

    const getStickyContainerEl = (): HTMLElement | undefined => {
      const c = stickyContainer.value
      if (!c) return undefined
      if (typeof c === 'string') return (document.querySelector(c) as HTMLElement) ?? undefined
      if (typeof c === 'function') return c()
      if (c instanceof HTMLElement) return c
      return (c as Ref<HTMLElement | undefined>).value
    }

    const measureStickyViewport = () => {
      const el = getStickyContainerEl()
      stickyViewportHeight.value = el ? el.clientHeight : window.innerHeight
    }

    // container 仅用于校验：声明它是可滚动容器，但不改变 position: sticky 的实现。
    // 祖先链上的 overflow: hidden / clip 会静默使吸附失效，这里显式告警。
    const checkStickyContainer = () => {
      const el = getStickyContainerEl()
      if (!el) return
      const overflows: string[] = []
      let node: HTMLElement | null = rootRef.value ?? null
      while (node && node !== document.body) {
        overflows.push(getComputedStyle(node).overflowY)
        if (node === el) break
        node = node.parentElement
      }
      const idx = findStickyBlockerIndex(overflows)
      devWarning(
        idx === -1,
        'ProTable',
        `sticky.container 到表格的祖先链上第 ${idx + 1} 层为 overflow: ${overflows[idx]}，页面级吸附不会生效。请移除该层 overflow 或改用可滚动容器。`,
      )
    }

    let stopStickyObserve: (() => void) | undefined
    onMounted(() => {
      measureStickyViewport()
      checkStickyContainer()
      window.addEventListener('resize', measureStickyViewport)
      const el = getStickyContainerEl()
      if (el) stopStickyObserve = useResizeObserver(el, measureStickyViewport).stop
    })
    onBeforeUnmount(() => {
      window.removeEventListener('resize', measureStickyViewport)
      stopStickyObserve?.()
    })

    const resolvedSticky = computed(() =>
      resolveSticky(
        {
          sticky: props.sticky,
          paginationSticky: props.paginationSticky,
          horizontalScrollSticky: props.horizontalScrollSticky,
          globalSticky: table?.value?.sticky,
        },
        {
          hasScrollY: !!hasScrollY.value,
          hasFullScreen: counter.hasFullScreen.value,
          isEmpty: !pageData.value?.length,
          hasBottomPagination: !!(props.pagination && pos.value.bottom),
          headerHeight: realHeaderHeight.value,
          paginationHeight: bottomPaginationHeight.value,
          scrollBarHeight: scrollBarSize.value,
          summaryHeight: bottomSummaryHeight.value,
          viewportHeight: stickyViewportHeight.value,
        },
      ),
    )

    // 对外仍只暴露布尔：Header 的 sticky prop 类型是 boolean | HeaderSticky，
    // context 的 sticky 字段类型不变，避免波及未改造的消费方
    const mergedSticky = computed(() => resolvedSticky.value.header.enabled)

    const bottomPaginationStyle = computed<CSSProperties>(() => {
      if (!props.pagination || !pos.value.bottom) return {}
      const layer = resolvedSticky.value.pagination
      if (!layer.enabled) return {}
      return {
        position: 'sticky',
        bottom: `${layer.bottom}px`,
        zIndex: 9,
      }
    })

    const summarySource = computed(() =>
      pickSummarySource(
        !!slots.summary,
        !!props.summary,
        hasColumnSummary(columns.allColumns.value),
      ),
    )

    const summaryRows = computed<TableSummaryConfig[]>(() => {
      if (summarySource.value === 'prop') return normalizeSummaryRows(props.summary)
      if (summarySource.value === 'column') {
        const { cells, skipped } = collectColumnSummary(columns.allColumns.value)
        devWarning(
          !skipped.length,
          'ProTable',
          `列级 summary 中序号 ${skipped.join(', ')} 的列被前序 colSpan 覆盖，其配置已忽略。`,
        )
        return cells.length ? [{ cells }] : []
      }
      return []
    })

    const mergedSummarySlot = computed(() => {
      if (summarySource.value === 'slot') return slots.summary
      if (!summaryRows.value.length) return undefined
      return () =>
        h(SummaryDeclarative, {
          rows: summaryRows.value,
        })
    })

    // 低优先级配置被忽略时显式告警，避免静默丢弃难以排查
    watchEffect(() => {
      const src = summarySource.value
      const hasProp = !!props.summary
      const hasCol = hasColumnSummary(columns.allColumns.value)
      if (src === 'slot') {
        devWarning(
          !hasProp,
          'ProTable',
          '#summary 插槽已生效，表格级 summary prop 被忽略。三者只能用一个。',
        )
        devWarning(
          !hasCol,
          'ProTable',
          '#summary 插槽已生效，列级 column.summary 被忽略。三者只能用一个。',
        )
      } else if (src === 'prop') {
        devWarning(
          !hasCol,
          'ProTable',
          '表格级 summary prop 已生效，列级 column.summary 被忽略。三者只能用一个。',
        )
      }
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

    useProvideTable({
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
      onResizeColumn: (w: number, col: ColumnType, action: ResizeActionType) => {
        if (action !== 'end') {
          props.onResizeColumn?.(w, col, action)
          return
        }
        const previousWidth = col.width
        const width = clampColumnResizeWidth(w, col.minWidth, col.maxWidth)
        const result = props.onResizeColumn?.(width, col, action)
        if (result !== false) {
          if (!(previousWidth === width && col.width === width)) {
            col.width = width
            col.__initialAutoWidth__ = false
            triggerRef(rawColumns)
          }
          emit('update:columns', rawColumns.value, 'resize')
        }
      },
      onRowDragEnd: (opt: DragRowEventInfo) => {
        const { insertToRowKey, record, fromIndexs, rowKey, dir, preTargetInfo, nextTargetInfo } =
          opt
        const rawRecord = toRaw(record)
        const dragEnd = props.onRowDragEnd?.({ ...opt, record: rawRecord, fromIndexs })
        if (dragEnd === false) {
          return
        }

        const handler = () => {
          if (!isMyChildren(rowKey, preTargetInfo?.rowKey as Key) && insertToRowKey !== rowKey) {
            if (insertToRowKey !== null) {
              const parentRecord = getRecordByKey(insertToRowKey)
              if (
                insertToRowKey === preTargetInfo?.rowKey ||
                insertToRowKey === nextTargetInfo?.rowKey
              ) {
                if (dir === DOWN) {
                  deleteNestItemData(rawData.value, fromIndexs, childrenColumnName.value)
                  addNestItemData(
                    parentRecord[childrenColumnName.value],
                    [],
                    childrenColumnName.value,
                    rawRecord,
                  )
                } else {
                  deleteNestItemData(rawData.value, fromIndexs, childrenColumnName.value)
                  addNestItemData(
                    parentRecord[childrenColumnName.value],
                    [],
                    childrenColumnName.value,
                    rawRecord,
                  )
                }
              } else {
                if (dir === DOWN) {
                  const fromLastIndex = fromIndexs[fromIndexs.length - 1]!
                  const targetLastIndex = preTargetInfo!.indexs[preTargetInfo!.indexs.length - 1]!
                  const insertIndexs = [...preTargetInfo!.indexs]
                  insertIndexs[insertIndexs.length - 1] =
                    fromLastIndex < targetLastIndex ? targetLastIndex - 1 : targetLastIndex
                  deleteNestItemData(rawData.value, fromIndexs, childrenColumnName.value)
                  addNestItemData(rawData.value, insertIndexs, childrenColumnName.value, rawRecord)
                } else {
                  const fromLastIndex = fromIndexs[fromIndexs.length - 1]!
                  const preLastIndex = preTargetInfo!.indexs[preTargetInfo!.indexs.length - 1]!
                  const insertIndexs = [...preTargetInfo!.indexs]
                  insertIndexs[insertIndexs.length - 1] =
                    fromLastIndex <= preLastIndex ? preLastIndex - 1 : preLastIndex
                  deleteNestItemData(rawData.value, fromIndexs, childrenColumnName.value)
                  addNestItemData(rawData.value, insertIndexs, childrenColumnName.value, rawRecord)
                }
              }
            } else {
              if (dir === DOWN && preTargetInfo) {
                const fromIndex = fromIndexs[0]!
                const targetIndex = preTargetInfo.indexs[0]!
                deleteNestItemData(rawData.value, fromIndexs, childrenColumnName.value)
                addNestItemData(
                  rawData.value,
                  [fromIndex < targetIndex ? targetIndex - 1 : targetIndex],
                  childrenColumnName.value,
                  rawRecord,
                )
              } else if (dir === UP && nextTargetInfo) {
                const fromIndex = fromIndexs[0]!
                const preIndex = preTargetInfo?.indexs?.[0]
                const insertIndex =
                  preIndex === undefined ? -1 : fromIndex <= preIndex ? preIndex - 1 : preIndex
                deleteNestItemData(rawData.value, fromIndexs, childrenColumnName.value)
                addNestItemData(
                  rawData.value,
                  insertIndex === -1 ? [] : [insertIndex],
                  childrenColumnName.value,
                  rawRecord,
                )
              }
            }
            rawData.value = rawData.value.slice()
            emitDataSourceChange(rawData.value)
          }
        }
        if (isPromise(dragEnd)) {
          dragEnd
            .then(() => {
              handler()
            })
            .catch(() => {})
        } else {
          handler()
        }
      },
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
      getRowKey,
      selection,
      updateSelectedRowKeys: (keys: Key[]) => {
        emit('update:selectedRowKeys', keys)
      },
      locale,
      sorterStates,
      changeSorter,
      changeFilter,
      filterStates,
      onTriggerExpand: (record, key: Key) => {
        let keys: Key[]
        const hasKey = expandedRowKeys.value.has(key)
        if (hasKey) {
          expandedRowKeys.value.delete(key)
          keys = [...expandedRowKeys.value]
        } else {
          keys = [...expandedRowKeys.value, key]
        }
        defaultExpandedRowKeys.value = keys
        emit('update:expandedRowKeys', keys)
        emit('expand', !hasKey, record)
        emit('expandedRowsChange', keys)
      },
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
      onColumnDragEnd: (arg: DragColumnEventInfo) => {
        const { dir, column, targetColumn } = arg
        const dragEnd = props.onColumnDragEnd?.(arg)
        if (dragEnd === false) {
          return
        }

        const handler = () => {
          if (column === targetColumn || column.key === targetColumn.key) return
          const index = rawColumns.value.findIndex(
            (col) => col === column || col.key === column.key,
          )
          const targetIndex = rawColumns.value.findIndex(
            (col) => col === targetColumn || col.key === targetColumn.key,
          )
          if (dir === LEFT) {
            rawColumns.value.splice(index, 1)
            rawColumns.value.splice(targetIndex, 0, column)
          } else {
            rawColumns.value.splice(targetIndex + 1, 0, column)
            rawColumns.value.splice(index, 1)
          }
          triggerRef(rawColumns)
          emit('update:columns', rawColumns.value, 'drag')
        }

        if (isPromise(dragEnd)) {
          dragEnd
            .then(() => {
              handler()
            })
            .catch(() => {})
        } else {
          handler()
        }
      },
      onColumnDrag: () => {},
      columnDrag: computed(() => props.columnDrag ?? table?.value?.columnDrag),
      columnResizable: computed(() => props.columnResizable ?? table?.value?.columnResizable),
      summaryFixed: mergedSummaryPosition,
      realHeaderHeight,
      bottomPaginationHeight,
      pos,
      paginationInfo: paginationProps,
    })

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
      handleBottomSummaryResize: (e: CustomEvent) => {
        bottomSummaryHeight.value = e.detail.height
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
  },
  // 显式标注导出类型：组件 props/setup 推断类型过大，超出 TS 声明序列化上限（TS7056）。
  // 以命名的 DefineComponent 类型替代匿名推断类型；RawBindings 中对模板里做展开/属性访问的
  // 绑定给出类型，其余绑定仍由 setup 推断类型参与模板校验。
  // 该断言为有意为之的类型收窄，按 TS 建议经 unknown 中转，避免 TS2352 重叠性误报。
}) as unknown as DefineComponent<
  ProTableProps,
  {
    pos: ComputedRef<{ top?: 'left' | 'right'; bottom?: 'left' | 'right' }>
    spinProps: ComputedRef<SpinProps>
    paginationProps: ComputedRef<Record<string, any>>
    slots: Readonly<Record<string, any>>
    [key: string]: any
  }
>
</script>

<template>
  <TableSlotsContextProvider :value="{ ...slots }">
    <Spin v-bind="spinProps">
      <Pagination
        v-if="pos.top"
        :class="`${prefixCls}-pagination ${prefixCls}-pagination-${pos.top} ${customUiCls}`"
        v-bind="paginationProps"
        @change="onPaginationChange"
        @show-size-change="onShowSizeChange"
      />
      <div
        ref="tabGuardTopRef"
        role="presentation"
        tabindex="0"
        :style="{ position: 'absolute', width: '0', height: '0' }"
      ></div>
      <div key="content" ref="rootRef" :class="rootClass" :style="rootStyle">
        <template v-if="showHeader">
          <AutoHeightHeader
            v-if="autoHeaderHeight"
            :prefix-cls="prefixCls"
            :sticky="mergedSticky"
            @resizeheight="handleResize"
          />
          <ProHeader
            v-else
            :prefix-cls="prefixCls"
            :sticky="mergedSticky"
            @resizeheight="handleResize"
          />
        </template>
        <ProBody
          ref="bodyRef"
          v-model:bodyScrollWidth="bodyScrollWidth"
          v-model:bodyWidth="bodyWidth"
          v-model:bodyHeight="bodyHeight"
          :prefix-cls="prefixCls"
          :wrap-text="wrapText"
          :scroll-x="mergedScrollX"
          :height="mergedScrollY"
          :summary-fixed="mergedSummaryPosition"
          :summary="mergedSummarySlot"
          :empty-text="$slots.emptyText"
          @bottom-summary-resize="handleBottomSummaryResize"
        />
      </div>
      <HorizontalScroll />
      <div
        ref="tabGuardBottomRef"
        role="presentation"
        tabindex="0"
        :style="{ position: 'absolute', width: '0', height: '0' }"
      ></div>
      <div v-if="$slots.footer" key="footer" :class="`${prefixCls}-footer`">
        <slot name="footer" />
      </div>
      <PopupContainer ref="popupContainer" :prefix-cls="prefixCls" />
      <div
        v-if="pos.bottom"
        v-resize:height
        ref="paginationRef"
        :style="bottomPaginationStyle"
        :class="`${prefixCls}-pagination-wrap ${prefixCls}-pagination-wrap-${size}`"
        @resizeheight="handlePaginationResize"
      >
        <Pagination
          :class="paginationClass"
          v-bind="paginationProps"
          @change="onPaginationChange"
          @show-size-change="onShowSizeChange"
        />
      </div>
    </Spin>
    <MeasureWidth ref="measureWidthRef" />
  </TableSlotsContextProvider>
</template>
