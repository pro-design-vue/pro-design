/*
 * 内核交互域：列宽调整、行拖拽、列拖拽、展开、选择键回写。
 * 从 InteralTable.vue 的 useProvideTable 巨型装配中抽离，保持逐行等价的既有行为。
 */
import type { ComputedRef, Ref, ShallowRef } from 'vue'
import type { ColumnType } from '../../components/interface'
import type {
  DragColumnEventInfo,
  DragRowEventInfo,
  ResizeActionType,
} from '../../components/interface'

import { toRaw, triggerRef } from 'vue'
import { DOWN, LEFT, UP } from '../../components/Drag/constant'
import { clampColumnResizeWidth } from '../../utils/columnWidth'
import { addNestItemData, deleteNestItemData } from '../../utils/util'
import { isPromise } from '@pro-design-vue/utils'

export interface UseTableInteractionsOptions {
  props: any
  emit: any
  rawColumns: ShallowRef<ColumnType[]>
  rawData: ShallowRef<any[]>
  childrenColumnName: ComputedRef<string>
  getRecordByKey: (key: any) => any
  isMyChildren: (key: any, targetKey: any) => boolean
  expandedRowKeys: Ref<Set<any>>
  defaultExpandedRowKeys: Ref<any[]>
  emitDataSourceChange: (data: any[]) => void
  loadChildren: (record: any, key: any) => void
}

export const useTableInteractions = (options: UseTableInteractionsOptions) => {
  const {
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
  } = options

  const onResizeColumn = (w: number, col: ColumnType, action: ResizeActionType) => {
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
  }

  const onRowDragEnd = (opt: DragRowEventInfo) => {
    const { insertToRowKey, record, fromIndexs, rowKey, dir, preTargetInfo, nextTargetInfo } = opt
    const rawRecord = toRaw(record)
    const dragEnd = props.onRowDragEnd?.({ ...opt, record: rawRecord, fromIndexs })
    if (dragEnd === false) {
      return
    }

    const handler = () => {
      if (!isMyChildren(rowKey, preTargetInfo?.rowKey as any) && insertToRowKey !== rowKey) {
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
  }

  const onColumnDragEnd = (arg: DragColumnEventInfo) => {
    const { dir, column, targetColumn } = arg
    const dragEnd = props.onColumnDragEnd?.(arg)
    if (dragEnd === false) {
      return
    }

    const handler = () => {
      if (column === targetColumn || column.key === targetColumn.key) return
      const index = rawColumns.value.findIndex((col) => col === column || col.key === column.key)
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
  }

  const onTriggerExpand = (record: any, key: any) => {
    let keys: any[]
    const hasKey = expandedRowKeys.value.has(key)
    if (hasKey) {
      expandedRowKeys.value.delete(key)
      keys = [...expandedRowKeys.value]
    } else {
      keys = [...expandedRowKeys.value, key]
      loadChildren(record, key)
    }
    // 受控模式下不改写内部默认态，由父组件通过 expandedRowKeys 回写
    if (props.expandedRowKeys === undefined) {
      defaultExpandedRowKeys.value = keys
    }
    emit('update:expandedRowKeys', keys)
    emit('expand', !hasKey, record)
    emit('expandedRowsChange', keys)
  }

  return {
    onResizeColumn,
    onRowDragEnd,
    onColumnDragEnd,
    onTriggerExpand,
  }
}
