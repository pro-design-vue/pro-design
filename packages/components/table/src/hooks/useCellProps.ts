/*
 * @Author: shen
 * @Date: 2022-11-05 14:16:25
 * @LastEditors: shen
 * @LastEditTime: 2025-12-01 14:33:05
 * @Description:
 */
import type { Ref, CSSProperties } from 'vue'
import type {
  FinallyColumnType,
  FlatRecord,
  Key,
  RenderedCell,
  ProTableProps,
} from '../components/interface'
import type { EditableSaveError } from '../utils/editable'

import { shallowRef, watchEffect, isVNode } from 'vue'
import { ExpandColumnKey } from './useColumns'
import { getPathValue, parseStyleText } from '../utils/util'
import { isArray, isObject } from '@pro-design-vue/utils'

interface UseCellProps {
  leftColumns: Ref<FinallyColumnType[]>
  rightColumns: Ref<FinallyColumnType[]>
  visibleCenterColumns: Ref<FinallyColumnType[]>
  allColumns: Ref<FinallyColumnType[]>
  data: Ref<FlatRecord[]>
  mergedRowHeights: Ref<Record<Key, number>>
  startIndex: Ref<number>
  bodyWidth: Ref<number>
  leftWidth: Ref<number>
  centerWidth: Ref<number>
  startEdit: (rowKey: Key, columnKey?: Key) => boolean
  stopEdit: (rowKey: Key, columnKey?: Key) => boolean
  saveEdit: (rowKey?: Key) => Promise<[EditableSaveError | undefined, Record<string, any>[]]>
  isEditing: (rowKey: Key, columnKey?: Key) => boolean
  editingRowKeys?: Ref<Key[]>
  editingCellKeys?: Ref<string[]>
  savingRowKeys?: Ref<Key[]>
  getColumnPosition: (
    index: number,
    colSpan?: number,
  ) => {
    width: number
    left: number
    minWidth: number
    maxWidth: number
  }
  getRowHeight: (fromIndex: number, rowSpan?: number) => number
  customCell: Ref<ProTableProps['customCell']>
}
export type UseCellPropsRes = {
  allCellProps: Ref<Record<string, Record<string, RenderedCell>>>
  hasMultiRowSpanInfo: Ref<Record<string, boolean>>
  centerRowColumnsMap: Ref<Map<Key, FinallyColumnType[]>>
  /**
   * 非响应式地读取某个单元格的 RenderedCell 快照。
   *
   * 背景：`allCellProps` 是一个整体的 shallowRef，`useCellProps` 的 watchEffect 在每次滚动时都会
   * 重新构建并整体替换它。函数式组件（BodyTextCell）的渲染副作用一旦读取 `allCellProps.value`，
   * 就会订阅这个「整表」依赖，导致任意一行滚动都让窗口内全部单元格重新执行渲染（即使父级 BodyRow
   * 已经正确地按行 diff 跳过未变化的行）。
   *
   * 该 getter 从一个普通（非响应式）快照对象读取，函数式组件通过它取样式/children 时不会产生订阅，
   * 单元格只会在其父级 BodyRow 重新渲染时才重新执行——而 BodyRow 在 record/pos/列/行高/排序/分页/
   * 编辑等任何真实变化时都会重新渲染，因此功能保持一致。
   */
  getCellProps: (rowKey: Key, columnKey: Key) => RenderedCell | undefined
}
const useCellProps = ({
  leftColumns,
  rightColumns,
  visibleCenterColumns,
  allColumns,
  data,
  mergedRowHeights,
  getColumnPosition,
  bodyWidth,
  leftWidth,
  centerWidth,
  getRowHeight,
  startEdit,
  stopEdit,
  saveEdit,
  isEditing,
  editingRowKeys,
  editingCellKeys,
  savingRowKeys,
  customCell: contextCustomCell,
}: UseCellProps): UseCellPropsRes => {
  const allCellProps = shallowRef<Record<string, Record<string, RenderedCell>>>({})
  const hasMultiRowSpanInfo = shallowRef<Record<string, boolean>>({})
  const centerRowColumnsMap = shallowRef<Map<Key, FinallyColumnType[]>>(new Map())

  // 非响应式快照：与 allCellProps.value 指向同一份对象，但通过普通变量读取不会建立依赖订阅。
  // 供函数式组件（BodyTextCell）按需读取单元格样式/children，避免整表重渲染。
  let allCellPropsSnapshot: Record<string, Record<string, RenderedCell>> = {}
  const getCellProps = (rowKey: Key, columnKey: Key): RenderedCell | undefined =>
    allCellPropsSnapshot[rowKey as string | number]?.[columnKey as string | number]

  // 行级缓存：滚动时窗口内大部分行的 record/列/宽度都没有变化，却会被整体重新计算。
  // 按行缓存后，只有新进入窗口或依赖变化的行才真正重新生成 cellProps。
  // 缓存 key 包含所有可能影响 computedCellProps 结果的依赖，功能上保持与原来一致。
  interface RowCellPropsCacheEntry {
    record: any
    rowIndex: number
    overflow: string
    rowHeight: number | undefined
    leftColumns: FinallyColumnType[]
    visibleCenterColumns: FinallyColumnType[]
    rightColumns: FinallyColumnType[]
    allColumns: FinallyColumnType[]
    bodyWidth: number
    leftWidth: number
    centerWidth: number
    contextCustomCell: any
    editingRowKeys: Key[] | undefined
    editingCellKeys: string[] | undefined
    savingRowKeys: Key[] | undefined
    cellProps: Record<string, RenderedCell>
    centerColumns: FinallyColumnType[]
    hasRowSpan: boolean
  }
  const rowCellPropsCache = new Map<Key, RowCellPropsCacheEntry>()

  const computedCellProps = (
    offsetLeft: number,
    column: FinallyColumnType,
    rowIndex: number,
    rowKey: Key,
    record: any,
    overflow: string,
  ) => {
    const { customRender, originColumn, dataIndex, columnIndex, left, customCell } = column
    const cellProps: RenderedCell = {}
    const customCellProps: Record<string, any> =
      (customCell || contextCustomCell.value)?.({ record, rowIndex, column }) ?? {}
    const mergeCellStyles: CSSProperties = Object.assign(
      { overflow },
      parseStyleText(customCellProps.style || {}),
    )
    const copyCustomCellProps = Object.assign({}, customCellProps)

    if (customRender) {
      const value = getPathValue(record, dataIndex!)
      const editing = isEditing(rowKey) || isEditing(rowKey, column.columnKey)
      const customCellRender: any = customRender({
        text: value,
        value,
        record,
        index: rowIndex,
        startEdit,
        stopEdit,
        saveEdit,
        isEditing: editing,
        saving: savingRowKeys?.value.includes(rowKey) ?? false,
        column: originColumn as FinallyColumnType,
      })
      if (
        customCellRender &&
        isObject(customCellRender) &&
        !isArray(customCellRender) &&
        !isVNode(customCellRender)
      ) {
        Object.assign(copyCustomCellProps, (customCellRender as any).props || {})
        cellProps.children = (customCellRender as any).children
      } else {
        cellProps.children = customCellRender
      }
    }

    copyCustomCellProps.colSpan = copyCustomCellProps.colSpan ?? 1
    copyCustomCellProps.rowSpan = copyCustomCellProps.rowSpan ?? 1
    const { width } = getColumnPosition(columnIndex, copyCustomCellProps.colSpan)
    Object.assign(mergeCellStyles, { width: `${width}px`, left: left! - offsetLeft + 'px' })
    if (width === 0) {
      mergeCellStyles.display = 'none'
    }
    if (copyCustomCellProps.colSpan > 1) {
      mergeCellStyles.zIndex = 1
    }

    if (copyCustomCellProps.rowSpan > 1) {
      mergeCellStyles.height = `${getRowHeight(rowIndex, copyCustomCellProps.rowSpan) - 1}px`
    }
    cellProps.props = Object.assign({}, copyCustomCellProps, {
      style: { ...copyCustomCellProps.style, ...mergeCellStyles },
    })
    return cellProps
  }

  const genSectionCellProps = (
    offsetLeft: number,
    finallyColumns: FinallyColumnType[],
    rowIndex: number,
    rowKey: Key,
    record: any,
    overflow: string,
  ): {
    cellProps: Record<string, RenderedCell>
    hasRowSpan: boolean
    currentColumn?: FinallyColumnType
  } => {
    const cellProps: Record<string, RenderedCell> = {}
    let hasRowSpan = false
    let currentColumnIndex = 0
    let currentColumn: FinallyColumnType | undefined
    const collen = finallyColumns.length
    for (let i = 0; i < collen; i++) {
      const { columnIndex, columnKey } = finallyColumns[i]!
      const cp = computedCellProps(
        offsetLeft,
        finallyColumns[i]!,
        rowIndex,
        rowKey,
        record,
        overflow,
      )
      cellProps[columnKey] = cp
      if ((cp.props?.rowSpan || 0) > 1) {
        hasRowSpan = true
      }
      if (i === 0 && cp.props?.colSpan === 0) {
        currentColumnIndex = columnIndex
      }
    }

    if (currentColumnIndex !== 0) {
      for (let i = currentColumnIndex - 1; i > 0; i--) {
        const column = allColumns.value[i]!
        if (column.fixed) break
        const cp = computedCellProps(offsetLeft, column, rowIndex, rowKey, record, overflow)
        if (cp.props?.colSpan !== 0) {
          currentColumn = column
          cellProps[column.columnKey] = cp
          if ((cp.props?.rowSpan || 0) > 1) {
            hasRowSpan = true
          }
          break
        }
      }
    }

    return { cellProps, hasRowSpan, currentColumn }
  }

  watchEffect(() => {
    const rawAllCellProps: Record<string, Record<string, RenderedCell>> = {}
    const rawRowSpanInfo: Record<string, boolean> = {}
    const rowColumnsMap = new Map<Key, FinallyColumnType[]>()

    const leftColumnsValue = leftColumns.value
    const visibleCenterColumnsValue = visibleCenterColumns.value
    const rightColumnsValue = rightColumns.value
    const allColumnsValue = allColumns.value
    const bodyWidthValue = bodyWidth.value
    const leftWidthValue = leftWidth.value
    const centerWidthValue = centerWidth.value
    const contextCustomCellValue = contextCustomCell.value
    // customRender 可能通过 isEditing 读取编辑态；编辑状态变化时必须让行缓存失效。
    const editingRowKeysValue = editingRowKeys?.value
    const editingCellKeysValue = editingCellKeys?.value
    const savingRowKeysValue = savingRowKeys?.value

    const currentRowKeys = new Set<Key>()
    const len = data.value.length
    for (let i = 0; i < len; i++) {
      const rowData = data.value[i]
      if (!rowData) continue
      const { record, isExpandRow, rowKey, rowIndex } = rowData
      const rowHeight = mergedRowHeights.value[rowKey]
      const overflow: string = rowHeight ? 'hidden' : 'initial'
      currentRowKeys.add(rowKey)

      if (isExpandRow) {
        rawAllCellProps[rowKey] = {
          [ExpandColumnKey]: {
            props: {
              style: { left: '0px', width: `${bodyWidthValue}px`, zIndex: 1 },
            },
          },
        }
        continue
      }

      const cached = rowCellPropsCache.get(rowKey)
      // 跨行合并单元格的高度依赖本行及后续多行高度，缓存 key 难以覆盖全部依赖，
      // 因此有 rowSpan 的行走完整计算，其余行命中缓存。
      if (
        cached &&
        !cached.hasRowSpan &&
        cached.record === record &&
        cached.rowIndex === rowIndex &&
        cached.overflow === overflow &&
        cached.rowHeight === rowHeight &&
        cached.leftColumns === leftColumnsValue &&
        cached.visibleCenterColumns === visibleCenterColumnsValue &&
        cached.rightColumns === rightColumnsValue &&
        cached.allColumns === allColumnsValue &&
        cached.bodyWidth === bodyWidthValue &&
        cached.leftWidth === leftWidthValue &&
        cached.centerWidth === centerWidthValue &&
        cached.contextCustomCell === contextCustomCellValue &&
        cached.editingRowKeys === editingRowKeysValue &&
        cached.editingCellKeys === editingCellKeysValue &&
        cached.savingRowKeys === savingRowKeysValue
      ) {
        rawAllCellProps[rowKey] = cached.cellProps
        if (cached.hasRowSpan) {
          rawRowSpanInfo[rowKey] = true
        }
        rowColumnsMap.set(rowKey, cached.centerColumns)
        continue
      }

      const leftResult = genSectionCellProps(
        0,
        leftColumnsValue,
        rowIndex,
        rowKey,
        record,
        overflow,
      )
      const centerResult = genSectionCellProps(
        leftWidthValue,
        visibleCenterColumnsValue,
        rowIndex,
        rowKey,
        record,
        overflow,
      )
      const rightResult = genSectionCellProps(
        leftWidthValue + centerWidthValue,
        rightColumnsValue,
        rowIndex,
        rowKey,
        record,
        overflow,
      )

      const hasRowSpan = leftResult.hasRowSpan || centerResult.hasRowSpan || rightResult.hasRowSpan
      const cellProps: Record<string, RenderedCell> = {
        ...leftResult.cellProps,
        ...centerResult.cellProps,
        ...rightResult.cellProps,
      }

      const centerColumns = centerResult.currentColumn
        ? [...visibleCenterColumnsValue, centerResult.currentColumn]
        : visibleCenterColumnsValue

      rowCellPropsCache.set(rowKey, {
        record,
        rowIndex,
        overflow,
        rowHeight,
        leftColumns: leftColumnsValue,
        visibleCenterColumns: visibleCenterColumnsValue,
        rightColumns: rightColumnsValue,
        allColumns: allColumnsValue,
        bodyWidth: bodyWidthValue,
        leftWidth: leftWidthValue,
        centerWidth: centerWidthValue,
        contextCustomCell: contextCustomCellValue,
        editingRowKeys: editingRowKeysValue,
        editingCellKeys: editingCellKeysValue,
        savingRowKeys: savingRowKeysValue,
        cellProps,
        centerColumns,
        hasRowSpan,
      })

      rawAllCellProps[rowKey] = cellProps
      if (hasRowSpan) {
        rawRowSpanInfo[rowKey] = true
      }
      rowColumnsMap.set(rowKey, centerColumns)
    }

    // 清理已离开窗口的行的缓存，避免无限增长
    for (const key of rowCellPropsCache.keys()) {
      if (!currentRowKeys.has(key)) {
        rowCellPropsCache.delete(key)
      }
    }

    allCellProps.value = rawAllCellProps
    // 同步更新非响应式快照（与 shallowRef 指向同一对象），供 getCellProps 读取
    allCellPropsSnapshot = rawAllCellProps
    hasMultiRowSpanInfo.value = rawRowSpanInfo
    centerRowColumnsMap.value = rowColumnsMap
  })

  return { allCellProps, hasMultiRowSpanInfo, centerRowColumnsMap, getCellProps }
}
export default useCellProps
