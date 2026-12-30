/*
 * @Author: shen
 * @Date: 2023-11-05 12:12:38
 * @LastEditors: shen
 * @LastEditTime: 2026-07-09 16:06:41
 * @Description:
 */
import { inject, provide } from 'vue'

import type { ComputedRef, InjectionKey, Ref, ShallowRef } from 'vue'
import type { CalType } from '../../hooks/useCal'
import type { UseCellPropsRes } from '../../hooks/useCellProps'
import type { UseColumnsType } from '../../hooks/useColumns'
import type { FilterState } from '../interface'
import type { FlattenRecordsType } from '../../hooks/useFlattenRecords'
import type { FlattenAllRecordsType } from '../../hooks/useKVMap'
import type { SelectionsRes } from '../../hooks/useRowSelection'
import type { SortState } from '../interface'
import type { EditableSaveError } from '../../utils/editable'
import type { ResolvedSticky } from '../../utils/resolveSticky'
import type {
  ColumnsType,
  DragColumnEventInfo,
  DragRowEventInfo,
  ExpandType,
  GetPopupContainer,
  GetRowKey,
  Key,
  Position,
  SummaryPosition,
  ProTableProps,
  TableLocale,
  TableRowSelection,
  TriggerEventHandler,
  ExpandIconType,
  TablePaginationConfig,
} from '../interface'

type PaginationPos = {
  bottom?: 'left' | 'right'
  top?: 'left' | 'right'
}

export interface TableContextProps
  extends CalType, UseColumnsType, FlattenRecordsType, FlattenAllRecordsType, UseCellPropsRes {
  rawColumns: Ref<ColumnsType>
  bodyHeight: Ref<number>
  scrollTop: Ref<number>
  scrollLeft: Ref<number>
  rowPosition: Ref<number[]>
  dataRowPosition: Ref<number[]>
  startIndex: Ref<number>
  data: Ref<any[]>
  rawData: ShallowRef<any[]>
  pageData: Ref<any[]>
  props: ProTableProps
  /** 存在内部纵向滚动（固定表头）时为 true，此时页面级吸顶/吸底不生效 */
  hasScrollY: ComputedRef<boolean>
  /** 合并后的表头吸顶状态，固定表头时为 false */
  sticky: ComputedRef<boolean>
  /** 页面级吸附唯一计算源，五个元素的启用状态与偏移都已算好 */
  resolvedSticky: ComputedRef<ResolvedSticky>
  bodyWidth: Ref<number>
  bodyScrollWidth: Ref<number>
  scrollBarSize: Ref<number>
  scrollTo: (pos: number | Position, behavior?: 'auto' | 'smooth', skipAnimate?: boolean) => void
  leftWidth: Ref<number>
  centerWidth: Ref<number>
  rightWidth: Ref<number>
  showVerticalScrollbar: ComputedRef<boolean>
  showHorizontalScrollbar: Ref<boolean>
  /** 鼠标是否悬停在表格内容区，用于控制悬浮滚动条显现 */
  isTableHover?: Ref<boolean>
  getRowKey: ComputedRef<GetRowKey<any>>
  selection: SelectionsRes
  locale: ComputedRef<TableLocale>
  sorterStates: Ref<SortState<any>[]>
  changeSorter: (sortState: SortState<any>) => void
  changeFilter: (filterState: FilterState<any>) => void
  filterStates: Ref<FilterState<any>[]>
  baseHeight: Ref<number>
  expandedRowKeys: Ref<Set<Key>>
  indentSize: Ref<number>
  onTriggerExpand: TriggerEventHandler<any>
  childrenColumnName: Ref<string>
  expandType: Ref<ExpandType>
  loadingKeys: Ref<Set<Key>>
  isLazyLoading: (key: Key) => boolean
  expandIconType: ComputedRef<ExpandIconType>
  supportSticky: boolean
  mergedRowSelection: Ref<TableRowSelection>
  getPopupContainer: Ref<GetPopupContainer>
  virtual: Ref<boolean>
  xVirtual: Ref<boolean>
  onResizeColumn: ProTableProps['onResizeColumn']
  onRowDragEnd: (opt: DragRowEventInfo) => void
  status: Ref<{
    code: number
  }>
  watermarkMsg: Ref<string>
  useAnimate: Ref<boolean>
  animateRows: ComputedRef<boolean>
  dragRowsHandle: Map<Key, Set<HTMLSpanElement>>
  draggingRowKey: Ref<Key | null>
  insertToRowKey: Ref<Key | null>
  dragColumnsHandle: Map<Key, Set<HTMLDivElement>>
  draggingColumnKey: Ref<Key>
  onColumnDragEnd: (arg: DragColumnEventInfo) => void
  onColumnDrag: (arg: DragColumnEventInfo) => void
  prefixCls: ComputedRef<string>
  columnDrag: ComputedRef<boolean | undefined>
  columnResizable: ComputedRef<boolean | undefined>
  summaryFixed: ComputedRef<SummaryPosition | false>
  realHeaderHeight: Ref<number>
  bottomPaginationHeight: Ref<number>
  pos: ComputedRef<PaginationPos>
  rootRef: Ref<HTMLDivElement | undefined>
  startEdit: (rowKey: Key, columnKey?: Key) => boolean
  stopEdit: (rowKey: Key, columnKey?: Key) => boolean
  saveEdit: (rowKey?: Key) => Promise<[EditableSaveError | undefined, Record<string, any>[]]>
  isEditing: (rowKey: Key, columnKey?: Key) => boolean
  savingRowKeys: Ref<Key[]>
  paginationInfo: ComputedRef<
    Omit<TablePaginationConfig, 'onChange' | 'onShowSizeChange' | 'position' | 'fieldNames'>
  >
}

export const TableContextKey: InjectionKey<TableContextProps> = Symbol('TableContextProps')

export const useProvideTable = (props: TableContextProps) => {
  provide(TableContextKey, props)
}

export const useInjectTable = () => {
  return inject(TableContextKey, {} as TableContextProps)
}
