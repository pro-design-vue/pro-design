/*
 * 域 Context：将宽 TableContextProps 按消费域拆分为窄契约。
 * 兼容期与 TableContextKey 并存，由 useProvideTableDomains 一次性派生 provide，
 * 消费者可按目录渐进迁移到 useInjectTableXxx，全部完成后再移除聚合器。
 */
import { inject, provide } from 'vue'
import type { InjectionKey } from 'vue'
import type { TableContextProps } from './TableContext'

export type TableDataContext = Pick<
  TableContextProps,
  | 'rawData'
  | 'data'
  | 'pageData'
  | 'flattenData'
  | 'dataRowPosition'
  | 'rowPosition'
  | 'startIndex'
  | 'endIndex'
  | 'rowHeights'
  | 'mergedRowHeights'
  | 'viewportHeight'
  | 'getRowHeight'
  | 'getRowPositionByKey'
  | 'keyEntities'
  | 'pageDataRowKeys'
  | 'pageDataEnableRowKeys'
  | 'checkboxPropsMap'
  | 'getRowFlattenIndexByKey'
  | 'isMyChildren'
  | 'getRowByFlattenIndex'
  | 'getRecordByKey'
  | 'getIndexsByKey'
  | 'getRowKey'
  | 'expandedRowKeys'
  | 'childrenColumnName'
>

export type TableColumnsContext = Pick<
  TableContextProps,
  | 'rawColumns'
  | 'leftColumns'
  | 'rightColumns'
  | 'centerColumns'
  | 'allColumns'
  | 'visibleCenterColumns'
  | 'visibleCenterHeaderColumns'
  | 'leftHeaderColumns'
  | 'rightHeaderColumns'
  | 'centerHeaderColumns'
  | 'leftWidth'
  | 'centerWidth'
  | 'rightWidth'
  | 'bodyMaxWidth'
  | 'maxRowSpan'
  | 'headerHeight'
  | 'maxHeaderHeight'
  | 'getColumnPosition'
  | 'getColumnPositionByKey'
  | 'prefixCls'
  | 'columnDrag'
  | 'columnResizable'
  | 'draggingColumnKey'
  | 'dragColumnsHandle'
>

export type TableLayoutContext = Pick<
  TableContextProps,
  | 'bodyMaxWidth'
  | 'viewportHeight'
  | 'bodyWidth'
  | 'bodyHeight'
  | 'bodyScrollWidth'
  | 'scrollLeft'
  | 'scrollTop'
  | 'scrollBarSize'
  | 'baseHeight'
  | 'realHeaderHeight'
  | 'bottomPaginationHeight'
  | 'resolvedSticky'
  | 'sticky'
  | 'hasScrollY'
  | 'pos'
  | 'scrollTo'
  | 'showVerticalScrollbar'
  | 'showHorizontalScrollbar'
  | 'supportSticky'
  | 'prefixCls'
>

export type TableSelectionContext = Pick<
  TableContextProps,
  'selection' | 'mergedRowSelection' | 'updateSelectedRowKeys'
>

export type TableActionsContext = Pick<
  TableContextProps,
  | 'onResizeColumn'
  | 'onRowDragEnd'
  | 'onColumnDragEnd'
  | 'onColumnDrag'
  | 'onTriggerExpand'
  | 'changeSorter'
  | 'changeFilter'
  | 'sorterStates'
  | 'filterStates'
  | 'locale'
>

export const TableDataContextKey: InjectionKey<TableDataContext> = Symbol('TableDataContext')
export const TableColumnsContextKey: InjectionKey<TableColumnsContext> =
  Symbol('TableColumnsContext')
export const TableLayoutContextKey: InjectionKey<TableLayoutContext> =
  Symbol('TableLayoutContext')
export const TableSelectionContextKey: InjectionKey<TableSelectionContext> =
  Symbol('TableSelectionContext')
export const TableActionsContextKey: InjectionKey<TableActionsContext> =
  Symbol('TableActionsContext')

/** 从聚合上下文一次性派生 5 个域 Context（编辑域复用既有 EditableKey） */
export const useProvideTableDomains = (ctx: TableContextProps) => {
  provide(TableDataContextKey, ctx)
  provide(TableColumnsContextKey, ctx)
  provide(TableLayoutContextKey, ctx)
  provide(TableSelectionContextKey, ctx)
  provide(TableActionsContextKey, ctx)
}

export const useInjectTableData = () => inject(TableDataContextKey, {} as TableDataContext)
export const useInjectTableColumns = () =>
  inject(TableColumnsContextKey, {} as TableColumnsContext)
export const useInjectTableLayout = () => inject(TableLayoutContextKey, {} as TableLayoutContext)
export const useInjectTableSelection = () =>
  inject(TableSelectionContextKey, {} as TableSelectionContext)
export const useInjectTableActions = () =>
  inject(TableActionsContextKey, {} as TableActionsContext)
