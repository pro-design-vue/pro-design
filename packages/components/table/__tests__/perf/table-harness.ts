/**
 * ProTable 单元格渲染链路基准装置（harness）。
 *
 * 它**不做任何 mock**：直接调用真实的 `useFlattenRecords / useColumns / useCal / useData /
 * useCellProps / useKVMap`，把它们的产物按 `InteralTable.vue` 的方式组装成 TableContext，
 * 再渲染真实的 `BodyRows.vue → BodyRow.vue → BodyTextCell.ts`。
 * 渲染器换成 `null-renderer`（无 DOM），这样测到的是纯 JS 渲染成本，
 * 不含 jsdom 的 DOM 操作噪声。
 *
 * 唯一被替换的是「几何测量」：bodyWidth / bodyHeight / rowHeight 由参数给定，
 * 因为 jsdom 没有布局引擎，offsetWidth 恒为 0，虚拟窗口会算不出来。
 */
import { installPerfEnv, flushFrames } from './perf-env'
import { makeRows, fillFields, makeColumns } from './fixtures'
import type { NullRenderer } from './null-renderer'
import type { Counter } from './bench'

export interface HarnessOptions {
  /** 总行数 */
  rowCount?: number
  /** 列数 */
  columnCount?: number
  /** 自定义列（优先于 columnCount） */
  columns?: any[]
  /** 自定义数据（优先于 rowCount） */
  data?: any[]
  /** 视口可见行数 */
  windowRows?: number
  /** 行高 */
  rowHeight?: number
  /** 表格容器宽度 */
  bodyWidth?: number
  /** 列宽 */
  columnWidth?: number
  virtual?: boolean
  xVirtual?: boolean
  /** 是否渲染真实 BodyRows（false 时只装配 hooks，用于纯逻辑基准） */
  render?: boolean
  /** 传给 ProTable 的额外 props */
  tableProps?: Record<string, any>
  /** 带 customRender 的列数（仅在使用 columnCount 生成列时生效） */
  customRenderColumns?: number
  /** 带 valueEnum 的列数 */
  valueEnumColumns?: number
  /** 是否接入纵向合并锚点回补（useMergeSpan），用于合并单元格性能基准 */
  mergeSpan?: boolean
}

export interface TableHarness {
  api: Record<string, any>
  ctx: any
  renderer: NullRenderer
  /** 滚动到指定像素位置并推进所有异步批次，返回渲染耗时(ms) */
  scrollTo: (top: number) => Promise<number>
  /** 手动推帧 + 等待微任务 */
  settle: () => Promise<void>
  unmount: () => void
  options: Required<Pick<HarnessOptions, 'rowCount' | 'columnCount' | 'windowRows' | 'rowHeight'>>
}

let vueApi: any
let modules: any

async function loadModules() {
  if (modules) return modules
  vueApi = await import('vue')
  const [
    useFlattenRecords,
    useColumns,
    useCal,
    useData,
    useCellProps,
    useMergeSpan,
    useKVMap,
    tableContext,
    bodyContext,
    slotsContext,
    useHover,
    useLevel,
    BodyRows,
    nullRendererMod,
  ] = await Promise.all([
    import('../../src/hooks/useFlattenRecords'),
    import('../../src/hooks/useColumns'),
    import('../../src/hooks/useCal'),
    import('../../src/hooks/useData'),
    import('../../src/hooks/useCellProps'),
    import('../../src/hooks/useMergeSpan'),
    import('../../src/hooks/useKVMap'),
    import('../../src/components/context/TableContext'),
    import('../../src/components/context/BodyContext'),
    import('../../src/components/context/TableSlotsContext'),
    import('../../src/hooks/useHover'),
    import('../../src/hooks/useLevel'),
    import('../../src/components/Body/BodyRows.vue'),
    import('./null-renderer'),
  ])
  modules = {
    useFlattenRecords: useFlattenRecords.default,
    useColumns: useColumns.default,
    useCal: useCal.default,
    useData: useData.default,
    useCellProps: useCellProps.default,
    useMergeSpan: useMergeSpan.default,
    useKVMap: useKVMap.default,
    useProvideTable: tableContext.useProvideTable,
    useProvideBody: bodyContext.useProvideBody,
    slotsContextKey: slotsContext.ContextKey,
    useProvideHover: useHover.useProvideHover,
    useProvideLevel: useLevel.useProvideLevel,
    BodyRows: BodyRows.default,
    createNullRenderer: nullRendererMod.createNullRenderer,
  }
  return modules
}

const NOOP = () => {}
const FALSE = () => false
const SAVE_EDIT = async (): Promise<[any, any[]]> => [undefined, []]

/**
 * 构造 TableContext：已知字段用真实值，未知字段回落为 `ref(undefined)`，
 * 避免为了跑基准去手工维护上百个字段。
 */
function wrapContext(base: Record<string, any>) {
  const fallback = new Map<string | symbol, any>()
  return new Proxy(base, {
    get(target, key) {
      if (key in target) return (target as any)[key]
      if (!fallback.has(key)) fallback.set(key, vueApi.ref(undefined))
      return fallback.get(key)
    },
    has: () => true,
  })
}

export async function createTableHarness(options: HarnessOptions = {}): Promise<TableHarness> {
  installPerfEnv()
  const m = await loadModules()
  const { ref, shallowRef, computed, reactive, toRef, defineComponent, h, provide, nextTick } =
    vueApi

  const rowCount = options.rowCount ?? 1000
  const columnCount = options.columnCount ?? 12
  const windowRows = options.windowRows ?? 24
  const rowHeight = options.rowHeight ?? 55
  const bodyWidth = options.bodyWidth ?? 1200
  const virtual = options.virtual ?? true
  const xVirtual = options.xVirtual ?? false

  const columns =
    options.columns ??
    makeColumns(columnCount, {
      width: options.columnWidth ?? 150,
      customRenderColumns: options.customRenderColumns ?? 0,
      valueEnumColumns: options.valueEnumColumns ?? 0,
    })
  const data =
    options.data ??
    (() => {
      const rows = makeRows(rowCount)
      fillFields(rows, columns.length)
      return rows
    })()

  const renderer = m.createNullRenderer()

  let api: Record<string, any> = {}

  const Harness = defineComponent({
    name: 'PerfTableHarness',
    setup() {
      const props = reactive({
        prefixCls: 'pro-table',
        rowKey: 'id',
        size: undefined,
        rowHeight,
        virtual,
        xVirtual,
        indentSize: 15,
        expandType: 'nest',
        childrenColumnName: 'children',
        expandIconColumnIndex: 0,
        columnEmptyText: '-',
        dateFormatter: 'string',
        ignoreCellKey: false,
        hasContextmenuPopup: false,
        highlightSelectRow: false,
        expandRowByClick: false,
        autoHeight: false,
        autoHeaderHeight: false,
        ...(options.tableProps ?? {}),
      }) as any

      const rawColumns = shallowRef(columns)
      const pageData = shallowRef(data)
      const childrenColumnName = computed(() => props.childrenColumnName)
      const expandedRowKeys = shallowRef(new Set<any>())
      const getRowKey = computed(() => (record: any) => record[props.rowKey ?? 'id'])
      const mergedRowSelection = computed(() => ({}) as any)
      const expandable = computed(() => false)
      const expandType = computed(() => 'nest' as const)
      const baseHeight = ref(rowHeight)
      // 从 0 起步、挂载后再赋值：useColumns 里 visibleCenterColumns 的 watch 没有
      // immediate，真实组件靠 ResizeObserver 量到容器宽度后才触发，这里复刻这个时序。
      const bodyWidthRef = ref(0)
      const bodyHeightRef = ref(windowRows * rowHeight)
      const scrollTopRef = ref(0)
      const scrollLeftRef = ref(0)
      const virtualRef = ref(virtual)
      const xVirtualRef = ref(xVirtual)
      // useColumns 在 measureWidthRef 为空时会直接 return（列宽全部算不出来），
      // 这里给一个最小 DOM 桩；列宽用数值型，columnWidthByString 会直接返回数字，不触达 DOM。
      const measureWidthRef = ref({
        style: {} as Record<string, string>,
        appendChild: () => {},
        removeChild: () => {},
      })
      const draggingColumnKey = ref(null as any)
      const draggingRowKey = ref(null as any)
      const insertToRowKey = ref(null as any)
      const useAnimate = ref(false)
      const animateRows = ref(false)
      const bodyScrollWidth = computed(() =>
        columns.reduce((sum: number, c: any) => sum + (c.width ?? 0), 0),
      )

      const flatten = m.useFlattenRecords(
        pageData,
        childrenColumnName,
        expandedRowKeys,
        getRowKey,
        expandType,
        mergedRowSelection,
      )
      const cols = m.useColumns({
        props,
        rawColumns,
        bodyScrollWidth,
        baseHeight,
        measureWidthRef,
        expandable,
        expandType,
        scrollLeft: scrollLeftRef,
        bodyWidth: bodyWidthRef,
        xVirtual: xVirtualRef,
        draggingColumnKey,
      })
      const mergeSpan = options.mergeSpan
        ? m.useMergeSpan(flatten.flattenData, cols.allColumns, toRef(props, 'customCell'))
        : undefined
      const cal = m.useCal(
        props,
        flatten.flattenData,
        bodyHeightRef,
        scrollTopRef,
        virtualRef,
        flatten.keyEntities,
        mergeSpan,
      )
      const { data: windowData, pos: dataRowPosition } = m.useData(
        props,
        cal.rowPosition,
        flatten.flattenData,
        cal.startIndex,
        cal.endIndex,
        draggingRowKey,
        useAnimate,
        flatten.getRowFlattenIndexByKey,
      )
      const kv = m.useKVMap(pageData, childrenColumnName, getRowKey)
      const cellProps = m.useCellProps({
        leftColumns: cols.leftColumns,
        rightColumns: cols.rightColumns,
        visibleCenterColumns: cols.visibleCenterColumns,
        allColumns: cols.allColumns,
        data: windowData,
        mergedRowHeights: cal.mergedRowHeights,
        startIndex: cal.startIndex,
        getColumnPosition: cols.getColumnPosition,
        bodyWidth: bodyWidthRef,
        leftWidth: cols.leftWidth,
        centerWidth: cols.centerWidth,
        getRowHeight: cal.getRowHeight,
        customCell: toRef(props, 'customCell'),
        startEdit: FALSE,
        stopEdit: FALSE,
        saveEdit: SAVE_EDIT,
        isEditing: FALSE,
      })

      const contextBase = {
        ...cal,
        ...cols,
        ...cellProps,
        ...kv,
        props,
        data: windowData,
        dataRowPosition,
        rawColumns,
        pageData,
        flattenData: flatten.flattenData,
        keyEntities: flatten.keyEntities,
        getRowFlattenIndexByKey: flatten.getRowFlattenIndexByKey,
        getRowByFlattenIndex: flatten.getRowByFlattenIndex,
        isMyChildren: flatten.isMyChildren,
        checkboxPropsMap: flatten.checkboxPropsMap,
        pageDataRowKeys: flatten.pageDataRowKeys,
        pageDataEnableRowKeys: flatten.pageDataEnableRowKeys,
        bodyWidth: bodyWidthRef,
        bodyHeight: bodyHeightRef,
        bodyScrollWidth,
        baseHeight,
        scrollTop: scrollTopRef,
        scrollLeft: scrollLeftRef,
        virtual: virtualRef,
        xVirtual: xVirtualRef,
        expandedRowKeys,
        childrenColumnName,
        expandType,
        expandIconType: computed(() => 'default'),
        indentSize: computed(() => props.indentSize),
        draggingRowKey,
        insertToRowKey,
        draggingColumnKey,
        useAnimate,
        animateRows,
        prefixCls: computed(() => props.prefixCls),
        startEdit: FALSE,
        stopEdit: FALSE,
        saveEdit: SAVE_EDIT,
        isEditing: FALSE,
        // 与生产 TableContext 保持一致：savingRowKeys 为 Ref<Key[]>，.value 恒为数组。
        // 缺失时 wrapContext 会回落到 ref(undefined)，令 BodyTextCell 的
        // `savingRowKeys?.value.includes(...)` 在 undefined 上调用 includes 而抛错。
        savingRowKeys: shallowRef([]),
        sorterStates: computed(() => []),
        filterStates: computed(() => ({})),
        paginationInfo: computed(() => ({})),
        selection: {
          derivedSelectedKeySet: computed(() => new Set()),
          toggleRowSelectionByClick: NOOP,
        },
        mergedRowSelection,
        isLazyLoading: FALSE,
        onTriggerExpand: NOOP,
        scrollTo: NOOP,
        changeSorter: NOOP,
        changeFilter: NOOP,
        getPopupContainer: () => undefined,
        locale: computed(() => ({})),
        rootRef: ref(null),
        hasScrollY: computed(() => true),
        supportSticky: false,
        showVerticalScrollbar: computed(() => true),
        showHorizontalScrollbar: computed(() => false),
        scrollBarSize: ref(0),
        onResizeColumn: NOOP,
        onRowDragEnd: NOOP,
        onColumnDragEnd: NOOP,
        updateSelectedRowKeys: NOOP,
        sticky: computed(() => false),
        resolvedSticky: computed(() => ({})),
        dragRowsHandle: NOOP,
        dragColumnsHandle: NOOP,
      }
      const ctx = wrapContext(contextBase)
      m.useProvideTable(ctx)

      m.useProvideHover({ rowHover: ref(false) })
      m.useProvideLevel()
      provide(m.slotsContextKey, reactive({}))
      m.useProvideBody({
        tooltipOpen: ref(false),
        leftPopupContainer: ref(null),
        centerPopupContainer: ref(null),
        rightPopupContainer: ref(null),
        onBodyCellContextmenu: NOOP,
      })

      api = {
        props,
        pageData,
        rawColumns,
        scrollTop: scrollTopRef,
        scrollLeft: scrollLeftRef,
        bodyHeight: bodyHeightRef,
        bodyWidth: bodyWidthRef,
        flattenData: flatten.flattenData,
        keyEntities: flatten.keyEntities,
        startIndex: cal.startIndex,
        endIndex: cal.endIndex,
        rowPosition: cal.rowPosition,
        mergedRowHeights: cal.mergedRowHeights,
        rowHeights: cal.rowHeights,
        viewportHeight: cal.viewportHeight,
        windowData,
        dataRowPosition,
        allCellProps: cellProps.allCellProps,
        centerRowColumnsMap: cellProps.centerRowColumnsMap,
        leftColumns: cols.leftColumns,
        centerColumns: cols.centerColumns,
        rightColumns: cols.rightColumns,
        visibleCenterColumns: cols.visibleCenterColumns,
        allColumns: cols.allColumns,
        leftWidth: cols.leftWidth,
        centerWidth: cols.centerWidth,
        getColumnPosition: cols.getColumnPosition,
        mergeSpan,
        ctx,
        getColumnKeyIndex: (key: any) => cols.columnKeyIndexMap.value[key],
      }

      if (options.render === false) return () => null

      const prefixCls = props.prefixCls
      return () => [
        h(m.BodyRows, { prefixCls, type: 'left', wrapText: false }),
        h(m.BodyRows, { prefixCls, type: 'center', wrapText: false }),
        h(m.BodyRows, { prefixCls, type: 'right', wrapText: false }),
      ]
    },
  })

  const app = renderer.createApp(Harness)
  app.config.warnHandler = () => {}
  app.mount(renderer.createRoot())
  await settle()
  // 模拟容器量宽完成：触发 visibleCenterColumns / centerWidth 等下游计算
  api.bodyWidth.value = bodyWidth
  await settle()

  async function settle() {
    await nextTick()
    flushFrames(3)
    await nextTick()
    flushFrames(3)
    await nextTick()
  }

  async function scrollTo(top: number): Promise<number> {
    await settle()
    const start = performance.now()
    api.scrollTop.value = top
    await nextTick()
    flushFrames(2)
    await nextTick()
    const ms = performance.now() - start
    return ms
  }

  return {
    api,
    ctx: api.ctx,
    renderer,
    scrollTo,
    settle,
    unmount: () => app.unmount(),
    options: { rowCount, columnCount, windowRows, rowHeight },
  }
}

export type { Counter }
