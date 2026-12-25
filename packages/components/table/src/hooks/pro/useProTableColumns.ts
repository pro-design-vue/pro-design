/*
 * 门面列域：ProColumn 转换、列显隐过滤、列宽/拖拽回写与查询表单项派生。
 */
import type { ProFormItemType } from '@pro-design-vue/components/form'
import type { ColumnsType, ProTableProps } from '../../components/interface'
import type { ContainerContextProps } from '../useContainer'

import { computed, watch } from 'vue'
import { OPERATION_COLUMN_KEY, SERIAL_NUMBER_COLUMN_KEY } from '@pro-design-vue/constants'
import { genProColumnToColumn } from '../../utils/genProColumnToColumn'
import { columnSort } from '../../utils/columnSort'
import { flatColumnsHandle } from '../../utils/flatColumnsHandle'
import { getEditableFieldTypeFromValueType } from '../../utils/editableCore'
import { genColumnKey } from '../../utils/util'
import { merge, omitKeysAndUndefined } from '@pro-design-vue/utils'

export interface UseProTableColumnsOptions {
  props: ProTableProps
  counter: ContainerContextProps
}

export const useProTableColumns = ({ props, counter }: UseProTableColumnsOptions) => {
  const tableColumn = computed(() =>
    genProColumnToColumn({ columns: props.columns ?? [], counter }).sort(
      columnSort(counter.columnsMap.value),
    ),
  )

  watch(
    tableColumn,
    () => {
      if (tableColumn.value && tableColumn.value.length > 0) {
        const columnKeys = tableColumn.value.map((item) => genColumnKey(item.key, item.index))
        counter.setSortKeyColumns(columnKeys)
      }
    },
    { immediate: true },
  )

  /** 递归过滤隐藏列，支持嵌套表格 */
  const columns = computed(() => {
    const loopFilter = (column: any[]): any[] =>
      column
        .map((item) => {
          const columnKey = genColumnKey(item.key, item.index)
          const config = counter.columnsMap.value[columnKey]
          if (config && config.show === false) return false
          if (item.children) return { ...item, children: loopFilter(item.children) }
          return item
        })
        .filter(Boolean)
    return loopFilter(tableColumn.value)
  })

  const onColumnsChange = (rawColumns: any[], action: 'resize' | 'drag') => {
    const newMap = { ...counter.columnsMap.value }
    const newColumns = rawColumns.map((item) => genColumnKey(item.key, item.index))
    if (action === 'resize') {
      const loopSetWidth = (list: any[]) => {
        list.forEach((item) => {
          const key = genColumnKey(item.key, item.index)
          const newSetting = { ...newMap[key] }
          if (item.children?.length) {
            loopSetWidth(item.children)
          } else if (item.__initialAutoWidth__ === false) {
            newSetting.width = item.width
            newMap[key] = newSetting
          }
        })
      }
      loopSetWidth(rawColumns)
    } else {
      newColumns.forEach((key, order) => {
        newMap[key] = { ...(newMap[key] || {}), order }
      })
    }
    counter.setColumnsMap(newMap)
    counter.setSortKeyColumns(newColumns)
    props['onUpdate:columns']?.(rawColumns as ColumnsType, action)
  }

  const formItems = computed<ProFormItemType[]>(() => {
    if (props.search === false) return []
    if (props.search?.items?.length) return props.search?.items
    return flatColumnsHandle(props.columns ?? [])
      .filter((item) => {
        if (item.hideInSearch) return false
        if (item.key === SERIAL_NUMBER_COLUMN_KEY || item.key === OPERATION_COLUMN_KEY) return false
        return true
      })
      .map((item) => {
        const valueType = typeof item.valueType === 'function' ? undefined : item.valueType
        const searchFieldType =
          item.search?.fieldType ?? getEditableFieldTypeFromValueType(valueType)
        const mergeItem = merge(
          {
            ...item,
            width: undefined,
            tooltip: item.headerTooltip,
            name: item.dataIndex,
            fieldType: searchFieldType,
          },
          item.search,
        )
        return omitKeysAndUndefined(mergeItem, [
          'dataIndex',
          'width',
          'headerTooltip',
          'search',
        ]) as ProFormItemType
      })
  })

  return { tableColumn, columns, formItems, onColumnsChange }
}
