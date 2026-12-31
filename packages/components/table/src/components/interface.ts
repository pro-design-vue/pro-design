import type { TooltipProps, SpinProps } from 'ant-design-vue'
import type {
  CSSProperties,
  ExtractPropTypes,
  HTMLAttributes,
  PropType,
  Ref,
  VNode,
  VNodeChild,
} from 'vue'
import type { INTERNAL_SELECTION_ITEM } from '../hooks/useRowSelection'
import type { DOWN, LEFT, RIGHT, UP } from './Drag/constant'
import type { TablePaginationConfig, TablePaginationPosition } from './PaginationConfig'
import type { InputProps } from 'ant-design-vue'
import type { UseFetchDataAction } from '../hooks/useFetchData'
import type { CardProps, PopoverProps } from 'ant-design-vue'
import type {
  ProFormActionType,
  ProFormItemType,
  ProQueryFilterProps,
} from '@pro-design-vue/components/form'
import type {
  EditableChange,
  EditableColumnConfig,
  EditableSaveError,
  EditableValidateScope,
  TableEditableConfig,
} from '../utils/editable'
import type { ValueType, ValueTypeResolver } from '../utils/valueType'
import type dayjs from 'dayjs'
export type DefaultRecordType = Record<string, any>
export interface TooltipAlignConfig {
  points?: [string, string]
  offset?: [number | string, number | string]
  targetOffset?: [number | string, number | string]
  overflow?: {
    adjustX: boolean
    adjustY: boolean
  }
  useCssRight?: boolean
  useCssBottom?: boolean
  useCssTransform?: boolean
}
export type RowType = 'left' | 'center' | 'right'
export type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | ((value: dayjs.Dayjs, valueType: string, record?: any, column?: any) => string | number)
export type ValueStatus = 'success' | 'processing' | 'error' | 'warning' | (string & {}) | undefined
export type Key = string | number
export interface Position {
  left?: number
  top?: number
  columnIndex?: number
  columnKey?: Key
  rowKey?: Key
}
export type { TablePaginationPosition, TablePaginationConfig }
export type DataIndex = string | number | readonly (string | number)[]
export type CellEllipsisType =
  | {
      showTitle?: boolean
      line?: number
    }
  | boolean
export type FixedType = 'left' | 'right' | boolean
export type RowHeight =
  ((p: Record<any, any>, isExpandRow: boolean, baseHeight: number) => number | undefined) | number
export type HeaderHeight = number[] | number
/** @internal 内部行引用缓存项 */
export interface RowsRefsItem {
  left?: any
  right?: any
  conter?: any
}
// const SpinSizes = ['small', 'default', 'large']
export type SpinSize = 'small' | 'default' | 'large'
// const TableActions = ['paginate', 'sort', 'filter', 'init']
export type TableAction = 'paginate' | 'sort' | 'filter' | 'init'
export interface StickyOffsets {
  left: readonly number[]
  right: readonly number[]
  isSticky?: boolean
}
export const checkboxProps = () => ({
  prefixCls: String as PropType<string>,
  disabled: Boolean as PropType<boolean>,
  tabindex: [String, Number],
  name: String as PropType<string>,
  id: String as PropType<string>,
  style: {
    type: Object as PropType<CSSProperties>,
    default: () => ({}),
  },
  class: String as PropType<string>,
  checked: Boolean as PropType<boolean>,
  indeterminate: Boolean as PropType<boolean>,
  ariaLabel: String as PropType<string>,
})

export type CheckboxProps = Partial<ExtractPropTypes<ReturnType<typeof checkboxProps>>>
export type RowSelectionType = 'checkbox' | 'radio'
export type GetRowKey<RecordType = DefaultRecordType> = (record: RecordType) => Key

/** 页面级吸附统一配置，统管表头、总结栏、分页、横向滚动条；false 全关，true / undefined 全开 */
export interface TableStickyConfig {
  /** 顶部基准偏移，默认 0 */
  offsetTop?: number
  /** 底部基准偏移，默认 0 */
  offsetBottom?: number
  /** 表头吸顶，默认 true */
  header?: boolean
  /** 总结栏吸附，默认 true；吸顶或吸底由 summaryPosition 决定，未设置 summaryPosition 时不吸附 */
  summary?: boolean
  /** 分页吸底，默认 true */
  pagination?: boolean
  /** 横向滚动条吸底，默认 true。位置由分页栈推导，不支持独立偏移 */
  scrollbar?: boolean
}

export type FlatRecord<T = DefaultRecordType> = {
  record: T
  indent: number
  rowKey: Key
  isExpandRow?: boolean
  rowIndex: number
  pos: string
  flattenIndex: number
  level: number
}
export type GetPopupContainer = (triggerNode: HTMLElement) => HTMLElement
/** @internal 内部排序信息结构，对外统一使用 Sorters */
export interface SorterResult<RecordType> {
  column?: ColumnType<RecordType>
  order?: SortOrder
  field?: Key | readonly Key[]
  columnKey?: Key
}
export interface TableCurrentDataSource<RecordType = DefaultRecordType> {
  currentDataSource: RecordType[]
  action: TableAction
}
export type ChangeEvent<RecordType> = (
  pagination: TablePaginationConfig,
  filters: TableFilters,
  sorters: Sorters,
  extra: TableCurrentDataSource<RecordType>,
) => void
export type Scroll = {
  x?: number | string
  y?: number | string
  scrollToFirstRowOnChange?: boolean
}
export type RowClassName<RecordType> = (
  record: RecordType,
  index: number,
  indent?: number,
) => string
export type ExpandType = null | 'row' | 'nest'
export type ExpandedRowRender<ValueType> = (opt: {
  record: ValueType
  index: number
  indent: number
  expanded: boolean
}) => any
export type TriggerEventHandler<RecordType> = (
  record: RecordType,
  key: Key,
  event: MouseEvent,
) => void
export interface RenderExpandIconProps<RecordType> {
  prefixCls: string
  expanded: boolean
  record: RecordType
  expandable: boolean
  onExpand: TriggerEventHandler<RecordType>
  loading?: boolean
}
export type RenderExpandIcon<RecordType> = (props: RenderExpandIconProps<RecordType>) => any
export type ExpandIconType = 'default' | 'arrow'
export type SelectionItemSelectFn = (currentRowKeys: Key[]) => void
export interface SelectionItem {
  key: string
  text: any
  onSelect?: SelectionItemSelectFn
}
export type SelectionSelectFn<T> = (
  record: T,
  selected: boolean,
  selectedRows: T[],
  nativeEvent: Event,
) => void
export interface TableRowSelection<T = DefaultRecordType> {
  /** Keep the selection keys in list even the key not exist in `dataSource` anymore */
  preserveSelectedRowKeys?: boolean
  type?: RowSelectionType
  allowCancelRadio?: boolean
  selectedRowKeys?: Key[]
  defaultSelectedRowKeys?: Key[]
  onChange?: (selectedRowKeys: Key[], selectedRows: T[]) => void
  getCheckboxProps?: (record: T) => Partial<Omit<CheckboxProps, 'checked' | 'defaultChecked'>>
  onSelect?: SelectionSelectFn<T>
  onSelectMultiple?: (selected: boolean, selectedRows: T[], changeRows: T[]) => void
  onSelectNone?: () => void
  selections?: INTERNAL_SELECTION_ITEM[] | boolean
  hideSelectAll?: boolean
  fixed?: boolean
  columnWidth?: string | number
  columnTitle?: any
  checkStrictly?: boolean
  /** 点击整行切换选中，默认不开启；可由 ConfigProvider.table.selectRowByClick 提供全局默认 */
  selectRowByClick?: boolean
  renderCell?: (value: boolean, record: T, index: number, originNode: any) => any
}
type GetComponentProps<DataType> = (
  data: DataType,
  index?: number,
) => Omit<HTMLAttributes, 'style'> & {
  style?: CSSProperties
}
export type ResizeActionType = 'start' | 'move' | 'end'

/** 仓库内无 VueNode 类型，用 vue 的 VNode 联合原始值 */
export type SummaryContent = VNode | string | number
export type SummaryMethod = 'sum' | 'avg' | 'count' | 'max' | 'min'
export type SummaryPosition = 'top' | 'bottom'

export interface SummaryCtx {
  column: FinallyColumnType
  /** 已按 method 算好的聚合值 */
  total: number
  /** 当前页数据 */
  data: DefaultRecordType[]
}

/** 表格级总结栏单元格配置 */
export interface TableSummaryCellConfig {
  /** 定位优先级 1 */
  columnKey?: Key
  /** 定位优先级 2 */
  dataIndex?: DataIndex
  /** 定位优先级 3。是可见列序号，列隐藏/排序后会错位，推荐 dataIndex */
  index?: number
  colSpan?: number
  align?: AlignType
  /** 静态文案。存在时直接展示，不再按 method 聚合 */
  text?: SummaryContent
  /** 聚合方式，默认 sum。无定位信息或该列无 dataIndex 时忽略，回退 text */
  method?: SummaryMethod
  /** 自定义计算，返回值再经 precision / prefix / suffix 格式化 */
  value?: (ctx: SummaryCtx) => number | string
  /** 自定义渲染，优先级最高 */
  render?: (ctx: SummaryCtx) => SummaryContent
  /** 小数位数，仅作用于数值结果 */
  precision?: number
  /** 前缀，如货币符号 */
  prefix?: string
  /** 后缀，如单位 */
  suffix?: string
}

/** 表格级总结栏行配置 */
export interface TableSummaryConfig {
  /** 行 key，多行时用于稳定 diff，缺省用行序号 */
  key?: Key
  cells: TableSummaryCellConfig[]
}

/** 列级配置：定位由列自身决定，故不含定位字段。仅支持单行 */
export type TableColumnSummaryConfig = Omit<
  TableSummaryCellConfig,
  'columnKey' | 'dataIndex' | 'index'
>
export const baseTableProps = <T = DefaultRecordType>() => ({
  ignoreCellKey: Boolean,
  showHeaderScrollbar: Boolean,
  deepWatchDataSource: Boolean,
  deepWatchColumns: Boolean,
  prefixCls: String,
  columnDrag: {
    type: Boolean,
    default: undefined,
  },
  columnResizable: {
    type: Boolean,
    default: undefined,
  },
  animateRows: {
    type: Boolean,
    default: undefined,
  },
  columns: {
    type: Array as PropType<ColumnsType<T>>,
    default: () => [],
  },
  dataSource: {
    type: Array as PropType<T[]>,
    default: () => [],
  },
  virtual: {
    type: Boolean,
    default: undefined,
  },
  xVirtual: {
    type: Boolean,
    default: undefined,
  },
  rowHeight: {
    type: [Number, Function] as PropType<RowHeight>,
    default: undefined,
  },
  autoHeaderHeight: {
    type: Boolean,
    default: false,
  },
  headerHeight: {
    type: [Number, Array] as PropType<HeaderHeight>,
  },
  height: {
    type: [Number, String],
  },
  maxHeight: {
    type: [Number, String],
  },
  minHeight: {
    type: [Number, String],
  },
  size: {
    type: String as PropType<DensitySize>,
    default: undefined,
  },
  bordered: {
    type: Boolean,
    default: undefined,
  },
  wrapText: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: [Boolean, Object] as PropType<boolean | SpinProps>,
    default: undefined,
  },
  pagination: {
    // 默认 undefined 以让 ConfigProvider 全局 pagination 生效；false 为显式关闭。
    // 实际渲染用的分页配置由 useFetchData 兜底为默认 PageInfo 后下传。
    type: [Boolean, Object] as PropType<false | TablePaginationConfig>,
    default: undefined,
  },
  direction: {
    type: String as PropType<'rtl'>,
    default: undefined,
  },
  stripe: {
    type: Boolean,
    default: false,
  },
  rowClassName: {
    type: [String, Function] as PropType<string | RowClassName<T>>,
    default: undefined,
  },
  sticky: {
    // 默认 undefined：让 ConfigProvider 全局 sticky 生效；normalizeSticky 仍将 undefined 视为默认开启
    type: [Boolean, Object] as PropType<boolean | TableStickyConfig>,
    default: undefined,
  },
  selectedRowKeys: {
    type: Array as PropType<Key[]>,
    default: undefined,
  },
  expandFixed: {
    type: [Boolean, String] as PropType<FixedType>,
    default: undefined,
  },
  expandColumnWidth: {
    type: Number,
    default: undefined,
  },
  expandedRowKeys: {
    type: Array as PropType<Key[]>,
    default: undefined,
  },
  defaultExpandedRowKeys: {
    type: Array as PropType<Key[]>,
    default: undefined,
  },
  expandedRowRender: {
    type: Function as PropType<ExpandedRowRender<T>>,
    default: undefined,
  },
  expandRowByClick: {
    type: Boolean,
    default: undefined,
  },
  expandIcon: {
    type: Function as PropType<RenderExpandIcon<T>>,
    default: undefined,
  },
  expandIconType: {
    type: String as PropType<ExpandIconType>,
    default: undefined,
  },
  onExpand: {
    type: Function as PropType<(expanded: boolean, record: T) => void>,
    default: undefined,
  },
  onExpandedRowsChange: {
    type: Function as PropType<(expandedKeys: Key[]) => void>,
    default: undefined,
  },
  defaultExpandAllRows: {
    type: Boolean,
    default: undefined,
  },
  indentSize: Number,
  expandIconColumnIndex: Number,
  childrenColumnName: {
    type: String,
    default: undefined,
  },
  rowExpandable: {
    type: Function as PropType<(record: T) => boolean>,
    default: () => true,
  },
  loadData: {
    type: Function as PropType<(record: T) => Promise<T[]>>,
    default: undefined,
  },
  onLoadError: {
    type: Function as PropType<(error: Error, record: T) => void>,
    default: undefined,
  },
  rowIsLeaf: {
    type: Function as PropType<(record: T) => boolean>,
    default: undefined,
  },
  rowSelection: {
    type: Object as PropType<TableRowSelection<DefaultRecordType>>,
    default: undefined,
  },
  rowHoverDelay: {
    type: Number,
    default: 59,
  },
  rowHover: {
    type: Boolean,
    default: undefined,
  },
  rowKey: {
    type: [Function, String] as PropType<string | GetRowKey<T>>,
    default: undefined,
  },
  customRow: {
    type: Function as PropType<GetComponentProps<T>>,
    default: () => ({}),
  },
  customCell: {
    type: Function as PropType<
      (obj: { record: T; rowIndex: number; column: ColumnType<T> }) => Record<string, any>
    >,
    default: () => ({}),
  },
  customHeaderCell: {
    type: Function as PropType<(column: ColumnType<T>) => Record<string, any>>,
    default: () => ({}),
  },
  editable: {
    type: [Boolean, Object] as PropType<boolean | TableEditableConfig<T>>,
    default: undefined,
  },
  showHeader: {
    type: Boolean,
    default: true,
  },
  showSorterTooltip: {
    type: [Boolean, Object] as PropType<boolean | TooltipProps>,
    default: true,
  },
  getPopupContainer: {
    type: Function as PropType<GetPopupContainer>,
  },
  locale: {
    type: Object as PropType<TableLocale>,
    default: undefined,
  },
  scroll: {
    type: Object as PropType<Scroll>,
    default: undefined,
  },
  autoHeight: {
    type: [Boolean, Function] as PropType<boolean | ((autoHeight: number) => number)>,
    default: false,
  },
  onChange: {
    type: Function as PropType<ChangeEvent<T>>,
  },
  filters: {
    type: Object as PropType<TableFilters>,
    default: undefined,
  },
  defaultFilters: {
    type: Object as PropType<TableFilters>,
    default: undefined,
  },
  'onUpdate:filters': {
    type: Function as PropType<(filters: TableFilters) => void>,
  },
  onFiltersChange: {
    type: Function as PropType<
      (
        filters: TableFilters,
        filterStates: FilterState<T>[],
        changed?: { columnKey: string; value: ColumnFilterValue },
      ) => void
    >,
  },
  sorters: {
    type: Object as PropType<Sorters>,
    default: undefined,
  },
  defaultSorters: {
    type: Object as PropType<Sorters>,
    default: undefined,
  },
  'onUpdate:sorters': {
    type: Function as PropType<(sorters: Sorters) => void>,
  },
  onSortersChange: {
    type: Function as PropType<
      (
        sorters: Sorters,
        sortStates: SortState<T>[],
        changed?: { columnKey: string; sortOrder: SortOrder },
      ) => void
    >,
  },
  /** 总结栏在表体内的位置。不设置时总结栏位于表体内部，不吸顶/吸底 */
  summaryPosition: {
    type: String as PropType<SummaryPosition>,
    default: undefined,
  },
  /** 表格级总结栏声明式配置，数组元素恒为行对象 */
  summary: {
    type: [Object, Array] as PropType<TableSummaryConfig | TableSummaryConfig[]>,
    default: undefined,
  },
  /** @internal 由门面按 contextmenuPopup 插槽自动注入，不作为公开 prop */
  hasContextmenuPopup: Boolean,
  columnEmptyText: {
    type: [String, Boolean] as PropType<string | false>,
    default: undefined,
  },
  toolBar: { type: Boolean, default: undefined },
  options: { type: [Object, Boolean] as PropType<OptionConfig | false>, default: undefined },
  alwaysShowAlert: { type: Boolean, default: undefined },
  showAlert: { type: Boolean, default: undefined },
  dateFormatter: {
    type: [String, Boolean, Function] as PropType<ProTableDateFormatter>,
    default: undefined,
  },
  // request 相关配置
  request: Function as PropType<Request>,
  /**
   * 分页、过滤、排序是否由外部（服务端）处理。
   * 未设置时默认随 request 推导：有 request 为 true，仅 dataSource 时为 false。
   * 为 true 时 request 携带 current/pageSize、sorters、filters，且表格不做本地过滤/排序/分页切片；
   * 为 false 时请求只取数据，分页、过滤、排序全部在本地管线执行。
   */
  remoteQuery: {
    type: Boolean,
    default: undefined,
  },
  params: Object as PropType<Record<string, any>>,
  defaultData: Array as PropType<T[]>,
  manual: Boolean,
  polling: [Number, Function] as PropType<number | ((dataSource: any[]) => number)>,
  debounceTime: Number,
  onLoad: {
    type: Function as PropType<(dataSource: T[], extra: any) => void>,
    default: undefined,
  },
  onLoadingChange: {
    type: Function as PropType<(loading: boolean | SpinProps | undefined) => void>,
    default: undefined,
  },
  onRequestError: {
    type: Function as PropType<(e: Error) => void>,
    default: undefined,
  },
  onSizeChange: {
    type: Function as PropType<(size: DensitySize) => void>,
    default: undefined,
  },
  onSubmit: {
    type: Function as PropType<ProQueryFilterProps['onFinish']>,
    default: undefined,
  },
  onReset: {
    type: Function as PropType<ProQueryFilterProps['onReset']>,
    default: undefined,
  },
  /** @name 列状态的配置，可以用来操作列功能 */
  columnsState: {
    type: Object as PropType<ColumnStateType>,
    default: undefined,
  },
  /** @name 是否要高亮选择行	 */
  highlightSelectRow: {
    type: Boolean,
    default: undefined,
  },
  'onUpdate:selectedRowKeys': {
    type: Function as PropType<(selectedRowKeys: Key[], selectedRows: T[]) => void>,
  },
  onScroll: {
    type: Function as PropType<(e: UIEvent) => void>,
  },
  'onUpdate:expandedRowKeys': {
    type: Function as PropType<(info: Key[]) => void>,
  },
  onResizeColumn: {
    type: Function as PropType<
      (w: number, col: ColumnType, action: ResizeActionType) => boolean | void
    >,
    default: undefined,
  },
  onRowDragEnd: {
    type: Function as PropType<(opt: DragRowEventInfo) => boolean | Promise<any> | void>,
    default: undefined,
  },
  onColumnDragEnd: {
    type: Function as PropType<(opt: DragColumnEventInfo) => boolean | Promise<any> | void>,
    default: undefined,
  },
  onCellClick: {
    type: Function as PropType<(e: MouseEvent, opt: CellRenderArgs) => void>,
    default: undefined,
  },
  'onUpdate:pagination': {
    type: Function as PropType<(info: TablePaginationConfig) => void>,
  },
  'onUpdate:dataSource': {
    type: Function as PropType<(dataSource: T[]) => void>,
  },
  onDataChange: {
    type: Function as PropType<(dataSource: T[]) => void>,
  },
  'onUpdate:columns': {
    type: Function as PropType<(columns: ColumnsType<T>, action: 'resize' | 'drag') => void>,
  },
  'onUpdate:showAlert': {
    type: Function as PropType<(show: boolean) => void>,
  },
})

export const tableProps = <T = DefaultRecordType>() => ({
  ...baseTableProps<T>(),
  title: String,
  subTitle: String,
  footer: Function,
  tooltip: String,
  cardProps: {
    type: [Object, Boolean] as PropType<CardProps | boolean>,
    default: undefined,
  },
  search: {
    type: [Object, Boolean] as PropType<SearchConfig | false>,
    default: undefined,
  },
  beforeSearchSubmit: {
    type: Function as PropType<(params: Partial<T>) => any>,
    default: undefined,
  },
  cardBordered: {
    type: [Boolean, Object] as PropType<Bordered>,
    default: undefined,
  },
})
class Helper<T extends DefaultRecordType> {
  Return = tableProps<T>()
}
export type ProTableProps<T extends DefaultRecordType = DefaultRecordType> = Partial<
  ExtractPropTypes<Helper<T>['Return']>
>
export interface TableLocale {
  filterTitle?: string
  filterConfirm?: any
  filterReset?: any
  filterEmptyText?: any
  emptyText?: any | (() => any)
  selectAll?: any
  selectNone?: any
  selectInvert?: any
  selectionAll?: any
  sortTitle?: string
  expand?: string
  collapse?: string
  triggerDesc?: string
  triggerAsc?: string
  cancelSort?: string
}
export interface ColumnTitleProps<RecordType> {
  column: ColumnType<RecordType>
  sortColumns?: {
    column: ColumnType<RecordType>
    order: SortOrder
  }[]
  filters?: TableFilters
}
export type ColumnTitle<RecordType = DefaultRecordType> =
  string | number | object | ((props: ColumnTitleProps<RecordType>) => any)
interface ColumnSharedType {
  title?: ColumnTitle
  key?: Key
  className?: string
  class?: string
  fixed?: FixedType
  ellipsis?: CellEllipsisType
  align?: AlignType
  wrapText?: boolean
  dataIndex?: DataIndex
}
export interface FilterConfirmProps {
  closeDropdown: boolean
}
export type AlignType = 'left' | 'center' | 'right'
export type FilterFieldType =
  | 'text'
  | 'textarea'
  | 'password'
  | 'digit'
  | 'digitRange'
  | 'date'
  | 'dateRange'
  | 'time'
  | 'timeRange'
  | 'select'
  | 'radioGroup'
  | 'checkboxGroup'
  | 'switch'
  | 'treeSelect'
  | 'cascader'

export type FilterFn<RecordType = DefaultRecordType> = (value: any, record: RecordType) => boolean

export interface FilterConfig<RecordType = DefaultRecordType> {
  /** 过滤控件类型，默认从 valueType 推导，推导不出默认 text */
  fieldType?: FilterFieldType
  /** 透传给过滤控件的 props */
  fieldProps?: Record<string, any>
  /** 值枚举，用于 select / radioGroup / checkboxGroup / treeSelect / cascader */
  valueEnum?:
    | ((row: RecordType) => Record<string, ValueEnumType>)
    | Record<string, ValueEnumType>
    | ValueEnumType[]
  /** 默认值 */
  defaultValue?: any
  /** 自定义前端过滤函数 */
  onFilter?: FilterFn<RecordType>
  /** 自定义对外输出字段名：单值为单个字段名；区间用 'start|end' 形式拆成两个字段 */
  field?: string
}

export type SortOrder = 'desc' | 'asc' | null
/** 表格级排序状态：键为 columnKey，值为排序方向 */
export type Sorters = Record<string, SortOrder>
export type CompareFn<T> = (a: T, b: T, sortOrder?: SortOrder) => number
/**
 * 单列过滤值为控件原始值：
 * - 单值控件为基础类型（日期类为 Dayjs），区间为 `[start, end]`，多选为数组，清除后为 `null`
 */
export type ColumnFilterValue = string | number | boolean | object | null
/** 表格级过滤值，键为 `columnKey` */
export type TableFilters = Record<string, ColumnFilterValue>
export interface SortState<RecordType = DefaultRecordType> {
  column: FinallyColumnType<RecordType>
  key: Key
  sortOrder: SortOrder | null
  multiplePriority: number | false
}
export interface FilterState<RecordType = DefaultRecordType> {
  column: ColumnType<RecordType>
  key: Key
  filteredKeys?: ColumnFilterValue
}
export interface FilterDropdownProps {
  prefixCls: string
  confirm: (param?: FilterConfirmProps) => void
  clearFilters?: () => void
  open: boolean
}
export interface CellType {
  key?: Key
  class?: string
  style?: CSSProperties
  colSpan?: number
  rowSpan?: number
}
export interface HeaderCellType {
  key?: Key
  class?: string
  style?: CSSProperties
  column?: FinallyColumnType
  colSpan?: number
  rowSpan?: number
  hasSubColumns?: boolean
  colStart?: number
  colEnd?: number
}
export interface RenderedCell {
  props?: CellType
  children?: any
}
export type CellRenderArgs = {
  record: any
  column: ColumnType<DefaultRecordType> | ColumnGroupType<DefaultRecordType>
  text: any
  value: any
  index: number
  oldValue?: any
  recordIndexs: number[]
  key?: string | number
  valueStatus?: any
  startEdit: (rowKey: string | number, columnKey?: string | number) => boolean
  stopEdit: (rowKey: string | number, columnKey?: string | number) => boolean
  saveEdit: (rowKey?: string | number) => Promise<[any, Record<string, any>[]]>
  isEditing: boolean
  saving: boolean
}
export interface ContextmenuPopupArg<RecordT, ColumnT> extends Omit<
  Partial<CellRenderArgs>,
  'column' | 'record'
> {
  column?: ColumnT
  record?: RecordT
  event: MouseEvent
  isExpand?: boolean
  hidePopup: () => void
}
/** @internal 内部筛选键集合，对外统一使用 TableFilters */
export type FilterKey = any[] | null
export type MenuFilterProps = {
  prefixCls: string
  setSelectedKeys: (selectedKeys: Key[]) => void
  selectedKeysRef: Ref<Key[]>
  confirm: () => void
  clearFilters: () => void
}
export interface MenuPopupArg<ColumnT> {
  column: ColumnT
  event: MouseEvent
  hidePopup: () => void
  filter: MenuFilterProps
}
export interface CellTooltip {
  placement?:
    | 'top'
    | 'left'
    | 'right'
    | 'bottom'
    | 'topLeft'
    | 'topRight'
    | 'bottomLeft'
    | 'bottomRight'
    | 'leftTop'
    | 'leftBottom'
    | 'rightTop'
    | 'rightBottom'
  color?: string
  overlayStyle?: CSSProperties
  overlayInnerStyle?: CSSProperties
  overlayClassName?: string
  openClassName?: string
  title?: (args: CellRenderArgs) => any
  align?: TooltipAlignConfig
  shouldOpen?: (isEllipsis: boolean, args: CellRenderArgs) => boolean
  allowEnter?: boolean
}

export interface ProColumnCopyConfig<RecordType = DefaultRecordType> {
  /** 是否显示复制图标；true 时通过图标触发复制，false/undefined 时点击单元格复制 */
  icon?: boolean
  /** 自定义复制内容；字符串直接复制，函数接收单元格原始值、行记录、行索引后返回复制内容 */
  text?: string | ((text: any, record: RecordType, rowIndex: number) => string)
}

export interface ColumnType<RecordType = DefaultRecordType>
  extends
    ColumnSharedType,
    Omit<
      ProFormItemType,
      | 'key'
      | 'originKey'
      | 'tooltip'
      | 'hidden'
      | 'grid'
      | 'title'
      | 'spaceProps'
      | 'children'
      | 'width'
      | 'ignoreWidth'
      | 'name'
      | 'originName'
      | 'rowProps'
      | 'colProps'
      | 'valueEnum'
    > {
  search?: ProFormItemType
  valueType?: ValueType | ValueTypeResolver
  copy?: boolean | ProColumnCopyConfig<RecordType>
  dateFormatter?: ProTableDateFormatter
  colSpan?: number
  dataIndex?: DataIndex
  key?: Key
  rowSpan?: number
  width?: number
  minWidth?: number
  maxWidth?: number
  resizable?: boolean
  /** @internal 初始是否参与自动列宽分配，避免首次拖拽时分配池成员变化 */
  __initialAutoWidth__?: boolean
  flex?: number
  autoHeight?: boolean
  tooltip?: true | CellTooltip
  headerTooltip?: string | true
  hidden?: boolean
  sorter?:
    | boolean
    | CompareFn<RecordType>
    | {
        compare?: CompareFn<RecordType>
        /** Config multiple sorter order priority */
        multiple?: number
        /** 排序方向循环顺序，默认 ['asc', 'desc'] */
        directions?: SortOrder[]
        /** 表头排序提示，覆盖表格级 showSorterTooltip */
        showTooltip?: boolean | TooltipProps
      }
  showCellPopover?: boolean | PopoverProps
  /** 表头过滤配置，函数写法等价于 { onFilter: fn }，其余属性取默认值 */
  filter?: boolean | FilterFn<RecordType> | FilterConfig<RecordType>
  filterIcon?: (opt: { filtered: boolean; column?: ColumnType<RecordType> }) => VNodeChild
  showFilter?: boolean
  showMenu?: boolean | 'hover'
  filterDropdownOpen?: boolean
  onFilterDropdownOpenChange?: (open: boolean) => void
  customFilterDropdown?: boolean
  getPopupContainer?: GetPopupContainer
  customCell?: (obj: {
    record: any
    rowIndex: number
    column: ColumnType<RecordType>
  }) => Record<string, any>
  customHeaderCell?: (column: ColumnType<RecordType>) => Record<string, any>
  customRender?: (opt: {
    value: any
    text: any
    record: RecordType
    index: number
    column: ColumnType<RecordType>
    startEdit: (rowKey: Key, columnKey?: Key) => boolean
    stopEdit: (rowKey: Key, columnKey?: Key) => boolean
    saveEdit: (rowKey?: Key) => Promise<[EditableSaveError | undefined, DefaultRecordType[]]>
    isEditing: boolean
    saving: boolean
  }) => VNodeChild | RenderedCell
  /** 可编辑单元格配置，布尔值表示使用默认编辑器 */
  editable?: boolean | EditableColumnConfig<RecordType>

  rowDrag?: boolean | ((arg: { record: RecordType; column: ColumnType<RecordType> }) => boolean)
  drag?: boolean
  valueEnum?:
    | ((row: RecordType) => Record<string, ValueEnumType>)
    | Record<string, ValueEnumType>
    | ValueEnumType[]
  valueStatus?:
    ((value: any, row: RecordType, valueEnum?: ValueEnumType) => ValueStatus) | ValueStatus
  renderText?: (
    text: any,
    record: RecordType,
    rowIndex: number,
    pageIndex: number,
  ) => string | number
  /** @name 列设置的 disabled */
  disable?:
    | boolean
    | {
        checkbox: boolean
      }
  /** @name 在 table 中隐藏 */
  hideInTable?: boolean

  /** @name 在 search 中隐藏 */
  hideInSearch?: boolean

  /** @name 不在配置工具中显示 */
  hideInSetting?: boolean

  /**
   * @name 列级总结栏配置，仅支持单行。
   * `true` 等价 `{ method: 'sum' }`，聚合取本列 dataIndex。
   * 与表格级 `summary`、`#summary` 插槽互斥，优先级：插槽 > 表格 prop > 列级。
   */
  summary?: boolean | TableColumnSummaryConfig

  /** 是否允许被导出，默认 true */
  allowExport?: boolean

  children?: ColumnType<RecordType>[]
}
export interface ColumnGroupType<RecordType = DefaultRecordType> extends ColumnType<RecordType> {
  children?: ColumnsType<RecordType>
}
export type ColumnsType<RecordType = DefaultRecordType> = (
  ColumnGroupType<RecordType> | ColumnType<RecordType>
)[]
/** @internal 内部归一化列结构，对外统一使用 ColumnType */
export interface FinallyColumnType<RecordType = DefaultRecordType> extends ColumnType<RecordType> {
  finallyWidth?: number
  rowSpan?: number
  height?: number
  left?: number
  top?: number
  type?: 'checkbox' | 'expand' | 'rowIndex' | 'draggable'
  columnKey: Key
  columnIndex: number
  children?: FinallyColumnType<RecordType>[]
  originColumn?: ColumnsType[number]
  __Internal__Column__?: boolean
  showTitle: boolean
  fixed?: 'left' | 'right'
}
export interface TableSearchParams {
  params: Record<string, any>
  sorters?: Sorters
  filters?: TableFilters
}
export interface TableExposeType {
  scrollTo: (pos: Position | number, behavior?: 'auto' | 'smooth') => void
  scrollLeft?: number
  scrollTop?: number
  bodyRef?: HTMLDivElement
  rootRef?: HTMLDivElement
  paginationRef?: HTMLDivElement
  formAction?: ProFormActionType
  clearDataSource: () => void
  reload: (resetPageIndex?: boolean) => Promise<void>
  reset: () => void
  calcTableHeight: () => Promise<void>
  formSearchSubmit: () => void
  getSearchParams: () => TableSearchParams
  exportData: (params?: ExportDataParams) => void | Promise<void>
  startEdit: (rowKey: Key, columnKey?: Key) => boolean
  stopEdit: (rowKey: Key, columnKey?: Key) => boolean
  startEditRow: (rowKey: Key) => boolean
  stopEditRow: (rowKey: Key) => boolean
  saveEdit: (rowKey?: Key) => Promise<[EditableSaveError | undefined, DefaultRecordType[]]>
  saveEditRow: (rowKey: Key) => Promise<[EditableSaveError | undefined, DefaultRecordType]>
  validateEdit: (scope?: EditableValidateScope) => Promise<TablePromiseErrorData>
  validateAll: () => Promise<TablePromiseErrorData>
  clearValidate: (scope?: EditableValidateScope) => void
  getEditData: (rowKey?: Key) => EditableChange[]
  clearEdit: () => void
  addEditRow: (record: DefaultRecordType, position?: 'top' | 'bottom') => boolean
  removeEditRow: (rowKey: Key) => boolean
  cleanSelected: (keys?: Key[]) => void
  setSelectedRowKeys: (keys: Key[], rows?: Record<string, any>[]) => void
}
export interface DragRowsHandleInfo {
  y: number
  top: number
  height: number
  rowKey: Key
  centerY: number
  record: DefaultRecordType
  indexs: number[]
}
export interface DragColumnHandleInfo {
  x: number
  left: number
  width: number
  columnKey: Key
  centerX: number
  indexs: number[]
}
export interface DragRowEventInfo {
  top: number
  height: number
  dir: typeof DOWN | typeof UP
  rowKey: Key
  record: DefaultRecordType
  event: MouseEvent | Touch
  column: ColumnType
  preTargetInfo: DragRowsHandleInfo | null
  nextTargetInfo: DragRowsHandleInfo | null
  fromIndexs: number[]
  insertToRowKey: Key
}
export interface RowDragGhostArg<RecordT, ColumnT> {
  record: RecordT
  column: ColumnT
  icon: VNode
  allowed: boolean
  dragging: boolean
  event: MouseEvent | Touch
  preTargetInfo: DragRowsHandleInfo | null
  nextTargetInfo: DragRowsHandleInfo | null
}
export interface DragColumnEventInfo {
  event: MouseEvent | Touch
  column: ColumnType
  targetColumn: ColumnType
  dir: typeof LEFT | typeof RIGHT
}
export interface ColumnDragGhostArg<ColumnT> {
  column: ColumnT
  icon: VNode
  allowed: boolean
  dragging: boolean
  event: MouseEvent | Touch
  targetColumn: ColumnT
}

export type DensitySize = 'small' | 'middle' | 'large' | undefined
export type Request<T = DefaultRecordType, U = Record<string, any>> = (
  params: U & {
    pageSize?: number
    current?: number
    keyword?: string
  },
  sorters?: Sorters,
  filters?: TableFilters,
  abort?: AbortController,
) => Promise<Partial<RequestData<T>>>

export type RequestData<T = DefaultRecordType> = {
  data: T[] | undefined
  success?: boolean
  total?: number
} & Record<string, any>

export type OptionsFunctionType = (e: any, action?: UseFetchDataAction<any>) => void
export type OptionsType = OptionsFunctionType | boolean

export type SettingOptionType = {
  draggable?: boolean
  checkable?: boolean
  checkedReset?: boolean
  listsHeight?: number
}

export type OptionSearchProps = Omit<InputProps, 'onSearch'> & {
  loading?: boolean
  enterButton?: boolean
  /** 如果 onSearch 返回一个false，直接拦截请求 */
  onSearch?: (keyword: string) => Promise<boolean | undefined> | boolean | undefined
}

export interface ExportDataParams {
  /** 导出文件名（不含扩展名），默认 'export'，自动补 .csv */
  fileName?: string
  /** 行范围：'all' 为表格当前 dataSource，'selected' 为选中行；默认 'all' */
  scope?: 'all' | 'selected'
  /** 自定义数据源，优先级高于 scope；用于服务端分页导出全量 */
  data?: Record<string, any>[]
  /** 自定义导出列，优先级高于表格可见列 */
  columns?: ColumnType[]
  /** 自定义表头文本，用于 title 为渲染函数的场景 */
  getHeader?: (column: ColumnType) => string
  /** 自定义单元格文本，用于 customRender / 格式化场景 */
  getCell?: (value: any, row: Record<string, any>, column: ColumnType) => any
  /** 自定义导出实现；返回 false 时阻止默认 CSV 下载 */
  handler?: (payload: ExportPayload, context: ExportContext) => any | false
}

export interface ExportPayload {
  headers: string[]
  rows: any[][]
  columns: ColumnType[]
  data: Record<string, any>[]
  /** 不含扩展名的文件名（与入参一致，默认 'export'）；默认 CSV 下载时追加 .csv */
  fileName: string
}

export interface ExportContext {
  /** 当前查询参数快照，与 request 第 1 参同源 */
  searchParams: Record<string, any>
  /** 外部静态参数 props.params */
  params: Record<string, any>
  /** 当前排序参数，与 request 第 2 参同结构 */
  sorters: Sorters | undefined
  /** 当前筛选参数，与 request 第 3 参同结构 */
  filters: TableFilters | undefined
  /** 当前分页信息 */
  pagination: { current: number; pageSize: number; total: number }
  /** 当前表格数据（remoteQuery 模式下为当前页） */
  dataSource: Record<string, any>[]
  /** 当前选中行 */
  selectedRowKeys: Key[]
  selectedRows: Record<string, any>[]
  /** 触发点击的原生事件（实例方法调用时为 undefined） */
  event?: MouseEvent
  /** 内置导出方法，便于在自定义按钮中复用 */
  exportData: (params?: ExportDataParams) => void | Promise<void>
}

export type ExportOptions = Omit<ExportDataParams, 'data' | 'columns'> & {
  /** 完全接管导出按钮点击（典型场景：透传查询/排序参数调用服务端导出接口） */
  onClick?: (context: ExportContext) => void | Promise<void>
  /** 显式控制加载动画；未提供时由组件根据 Promise 自动管理 */
  loading?: boolean
  /** 自定义导出图标 */
  exportIcon?: VNode | (() => VNode)
}

export type OptionConfig = {
  density?: boolean
  filter?: boolean
  fullScreen?: OptionsType
  reload?: OptionsType
  setting?: boolean | SettingOptionType
  search?: (OptionSearchProps & { name?: string }) | boolean
  export?: boolean | ExportOptions
}

export type ValueEnumType = {
  text: string | number
  label?: string | number
  status?: string
  color?: string
  disabled?: boolean
  value?: string | number | boolean
  children?: ValueEnumType[]
}

export type ColumnsState = {
  show?: boolean
  fixed?: true | 'right' | 'left' | undefined
  order?: number
  width?: number
  disable?:
    | boolean
    | {
        checkbox: boolean
      }
}

export type ColumnStateType = {
  /**
   * 持久化的类型，支持 localStorage 和 sessionStorage
   *
   * @param localStorage 设置在关闭浏览器后也是存在的
   * @param sessionStorage 关闭浏览器后会丢失
   */
  persistenceType?: 'localStorage' | 'sessionStorage'
  /** 持久化的key，用于存储到 storage 中 */
  persistenceKey?: string
  /** ColumnsState 的值 */
  defaultValue?: Record<string, ColumnsState>
  /** ColumnsState 的值 */
  value?: Record<string, ColumnsState>
  onChange?: (map: Record<string, ColumnsState>) => void
}

export type SearchConfig = ProQueryFilterProps & {
  cardProps?: CardProps | boolean
  tabName?: string
  style?: CSSProperties
}

export type BorderedType = 'search' | 'table'

export type Bordered =
  | boolean
  | {
      search?: boolean
      table?: boolean
    }

export interface IsDateOptions {
  format: string
  strictMode: boolean
  delimiters: string[]
}

export type CustomValidator = (
  val: any,
) => CustomValidateResolveType | Promise<CustomValidateResolveType>

export type CustomValidateResolveType = boolean | CustomValidateObj

export interface CustomValidateObj {
  result: boolean
  message: string
  type?: 'error' | 'warning' | 'success'
}

export type TableEditingCell<RecordType = DefaultRecordType> = {
  recordIndexs: number[]
  column: ColumnType<RecordType>
  rowKey: Key
  originRecord: RecordType
  rowIndex: number
  columnKey: Key
  persistent?: boolean
  validateEdit: () => Promise<true | AllValidateResult[]>
  submitEdit?: () => Promise<boolean>
  submitting?: Ref<boolean>
}
export type AllValidateResult = CustomValidateObj | ValidateResultType

export type TableErrorListMap = { [key: string]: AllValidateResult[] }
export type ErrorListObjectType = TableEditingCell & { errorList: AllValidateResult[] }

export interface TablePromiseErrorData {
  errors: ErrorListObjectType[]
  errorMap: TableErrorListMap
  data?: DefaultRecordType[]
}
export interface ValidateResultType extends EditRule {
  result: boolean
}
export interface EditRule {
  /**
   * 内置校验方法，校验值类型是否为布尔类型，示例：`{ boolean: true, message: '数据类型必须是布尔类型' }`
   */
  boolean?: boolean
  /**
   * 内置校验方法，校验值是否属于枚举值中的值。示例：`{ enum: ['primary', 'info', 'warning'], message: '值只能是 primary/info/warning 中的一种' }`
   */
  enum?: Array<string>
  /**
   * 内置校验方法，校验值是否为身份证号码，组件校验正则为 `/^(\\d{18,18}|\\d{15,15}|\\d{17,17}x)$/i`，示例：`{ idcard: true, message: '请输入正确的身份证号码' }`
   */
  idcard?: boolean
  /**
   * 内置校验方法，校验值固定长度，如：len: 10 表示值的字符长度只能等于 10 ，中文表示 2 个字符，英文为 1 个字符。示例：`{ len: 10, message: '内容长度不对' }`。<br />如果希望字母和中文都是同样的长度，示例：`{ validator: (val) => val.length === 10, message: '内容文本长度只能是 10 个字' }`
   */
  len?: number | boolean
  /**
   * 内置校验方法，校验值最大长度，如：max: 100 表示值最多不能超过 100 个字符，中文表示 2 个字符，英文为 1 个字符。示例：`{ max: 10, message: '内容超出' }`。<br />如果希望字母和中文都是同样的长度，示例：`{ validator: (val) => val.length <= 10, message: '内容文本长度不能超过 10 个字' }`<br />如果数据类型数字（Number），则自动变为数字大小的比对
   */
  max?: number | boolean
  /**
   * 校验未通过时呈现的错误信息，值为空则不显示
   * @default ''
   */
  message?: string
  /**
   * 内置校验方法，校验值最小长度，如：min: 10 表示值最多不能少于 10 个字符，中文表示 2 个字符，英文为 1 个字符。示例：`{ min: 10, message: '内容长度不够' }`。<br />如果希望字母和中文都是同样的长度，示例：`{ validator: (val) => val.length >= 10, message: '内容文本长度至少为 10 个字' }`。<br />如果数据类型数字（Number），则自动变为数字大小的比对
   */
  min?: number | boolean
  /**
   * 内置校验方法，校验值是否为数字（1.2 、 1e5  都算数字），示例：`{ number: true, message: '请输入数字' }`
   */
  number?: boolean
  /**
   * 内置校验方法，校验值是否符合正则表达式匹配结果，示例：`{ pattern: /@qq.com/, message: '请输入 QQ 邮箱' }`
   */
  pattern?: RegExp
  /**
   * 内置校验方法，校验值是否已经填写。该值为 true，默认显示必填标记，可通过设置 `requiredMark: false` 隐藏必填标记
   */
  required?: boolean
  /**
   * 内置校验方法，校验值是否为手机号码，校验正则为 `/^1[3-9]\d{9}$/`，示例：`{ telnumber: true, message: '请输入正确的手机号码' }`
   */
  telnumber?: boolean
  /**
   * 校验未通过时呈现的错误信息类型，有 告警信息提示 和 错误信息提示 等两种
   * @default error
   */
  type?: 'error' | 'warning'
  /**
   * 自定义校验规则，示例：`{ validator: (val) => val.length > 0, message: '请输入内容'}`
   */
  validator?: CustomValidator
  /**
   * 内置校验方法，校验值是否为空格。示例：`{ whitespace: true, message: '值不能为空' }`
   */
  whitespace?: boolean
}
