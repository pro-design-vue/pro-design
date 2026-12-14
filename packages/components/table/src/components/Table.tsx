/*
 * @Author: shen
 * @Date: 2023-11-01 09:26:05
 * @LastEditors: shen
 * @LastEditTime: 2026-07-09 16:36:42
 * @Description:
 */

import {
  defineComponent,
  ref,
  shallowRef,
  triggerRef,
  computed,
  watch,
  unref,
  onMounted,
  nextTick,
} from 'vue'
import { Card } from 'ant-design-vue'
import { useProvideHover } from '../hooks/useHover'
import { useProvideLevel } from '../hooks/useLevel'
import { usePrefixCls, useState } from '@pro-design-vue/hooks'
import {
  convertChildrenToColumns,
  genColumnKey,
  getOptionSearchName,
  invokeOptionSearch,
  isBordered,
  pruneRecordMap,
} from '../utils/util'
import { tableProps } from './interface'
import { useFetchData } from '../hooks/useFetchData'
import { useContainer } from '../hooks/useContainer'
import { genProColumnToColumn } from '../utils/genProColumnToColumn'
import { columnSort } from '../utils/columnSort'
import { flatColumnsHandle } from '../utils/flatColumnsHandle'
import { isObject, merge, omit, omitKeysAndUndefined } from '@pro-design-vue/utils'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import { promiseTimeout } from '@vueuse/core'
import { isMacOsUserAgent, isIOSUserAgent } from '../utils/browser'
import useMergedState from '../hooks/useMergedState'
import InteralTable from './InteralTable.vue'
import ToolBar from './ToolBar/ToolBar.vue'
import Alert from './Alert.vue'
import FormRender from './Form/Form'
import { getEditableFieldTypeFromValueType } from '../utils/editable'

import type { ProFormItemType, ProFormActionType } from '@pro-design-vue/components/form'
import type {
  ColumnsType,
  DefaultRecordType,
  GetRowKey,
  Key,
  Position,
  RequestData,
  SorterResult,
  TableRowSelection,
} from './interface'
import type { EditableSaveError, EditableValidateScope } from '../utils/editable'
import type { CustomSlotsType } from '../utils/type'
import type { ContextSlots } from './context/TableSlotsContext'
import { OPERATION_COLUMN_KEY, SERIAL_NUMBER_COLUMN_KEY } from '@pro-design-vue/constants'

const INTERNAL_TABLE_OMIT_KEYS = [
  'onChange',
  'onUpdate:pagination',
  'onUpdate:selectedRowKeys',
  'onUpdate:columns',
] as const

export default defineComponent({
  name: 'ProTable',
  inheritAttrs: false,
  props: tableProps(),
  slots: {} as CustomSlotsType<ContextSlots>,
  emits: ['keydown'],
  setup(props, { expose, slots, attrs, emit }) {
    const tableRef = ref()
    const { table, dark } = useProConfigInject()
    const prefixCls = usePrefixCls('table')
    const isApple = isMacOsUserAgent() || isIOSUserAgent()
    const { hoverRowKey } = useProvideHover({
      rowHoverDelay: computed(() => props.rowHoverDelay),
      rowHover: computed(() => props.rowHover ?? table?.value?.rowHover),
    })

    const mergedPrefixCls = computed(() => props.prefixCls ?? prefixCls)
    const mergeOptions = computed(() => {
      if (props.options === false) {
        return false
      }
      if (props.options === undefined) {
        return table?.value?.options
      }
      return { ...table?.value?.options, ...props.options }
    })

    useProvideLevel()

    watch(
      hoverRowKey,
      (newValue, oldValue) => {
        if (counter.rootDomRef.value) {
          counter.rootDomRef.value.style.removeProperty(
            `--${mergedPrefixCls.value}-row-bg-${oldValue}`,
          )
          counter.rootDomRef.value.style.setProperty(
            `--${mergedPrefixCls.value}-row-bg-${newValue}`,
            `hsl(var(--pro-accent))`,
          )
        }
      },
      { flush: 'post' },
    )

    const onKeydown = (ev: KeyboardEvent) => {
      ev.stopPropagation()
      emit('keydown', ev)
    }

    const fetchData = computed(() => {
      if (!props.request) return undefined

      return async (
        params?: Record<string, any>,
        sorters?: SorterResult<any>[],
        filter?: Record<string, (string | number)[] | null>,
        abort?: AbortController,
      ) => {
        const actionParams = {
          ...(params || {}),
          ...(props.params || {}),
        }
        const response = await props.request!(actionParams, sorters, filter, abort)
        return response as RequestData
      }
    })

    const actions = useFetchData(fetchData, props)
    const { dataSource, loading, pagination, pollingLoading, onTableChange, reload, reset } =
      actions
    const mergePagination = computed(() => {
      if (props.pagination === false) {
        return false
      }
      return pagination.value
    })

    const formSubmitLoading = computed(() => {
      if (typeof loading.value === 'boolean') {
        return loading.value
      } else if (typeof loading.value === 'object') {
        return loading.value.spinning
      } else {
        return undefined
      }
    })

    const onFormSearchSubmit = (values: any) => {
      // 判断search.onSearch返回值决定是否更新formSearch
      if (mergeOptions.value && mergeOptions.value.search) {
        const name = getOptionSearchName(mergeOptions.value.search)

        /** 如果传入的 onSearch 返回值为 false，则不要把options.search.name对应的值set到formSearch */
        if (invokeOptionSearch(mergeOptions.value.search, actions.keyword.value!)) {
          actions.setFormSearch({
            ...values,
            [name]: actions.keyword.value,
          })
          return
        }
      }

      actions.setFormSearch({ ...values })
    }

    /** 合并当前 formSearch 与新值，供工具栏搜索、查询表单 Tab 切换、外部提交共用 */
    const mergeFormSearch = (newValues: Record<string, any>) => {
      actions.setFormSearch({
        ...actions.formSearch.value,
        ...newValues,
      })
    }

    const counter = useContainer(props)

    // ---------- 列计算相关 start  -----------------
    const tableColumn = computed(() => {
      return genProColumnToColumn({
        columns: props.columns,
        counter,
      }).sort(columnSort(counter.columnsMap.value))
    })

    watch(
      tableColumn,
      () => {
        if (tableColumn.value && tableColumn.value.length > 0) {
          // 重新生成key的字符串用于排序
          const columnKeys = tableColumn.value.map((item) => genColumnKey(item.key, item.index))
          counter.setSortKeyColumns(columnKeys)
        }
      },
      {
        immediate: true,
      },
    )

    /** 需要遍历一下，不然不支持嵌套表格 */
    const columns = computed(() => {
      const loopFilter = (column: any[]): any[] => {
        return column
          .map((item) => {
            // 删掉不应该显示的
            const columnKey = genColumnKey(item.key, item.index)
            const config = counter.columnsMap.value[columnKey]
            if (config && config.show === false) {
              return false
            }
            if (item.children) {
              return {
                ...item,
                children: loopFilter(item.children),
              }
            }
            return item
          })
          .filter(Boolean)
      }
      return loopFilter(tableColumn.value)
    })

    const onColumnsChange = (rawColumns, action: 'resize' | 'drag') => {
      const newMap = { ...counter.columnsMap.value }
      const newColumns = rawColumns.map((item) => genColumnKey(item.key, item.index))
      if (action === 'resize') {
        const loopSetWidth = (rawColumns) => {
          rawColumns.forEach((item) => {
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
    const formItems = computed(() => {
      if (props.search === false) {
        return []
      }
      if (props.search?.items?.length) {
        return props.search?.items
      }
      return flatColumnsHandle(props.columns)
        .filter((item) => {
          if (item.hideInSearch) {
            return false
          }
          if (item.key === SERIAL_NUMBER_COLUMN_KEY || item.key === OPERATION_COLUMN_KEY) {
            return false
          }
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

    /** SelectedRowKeys受控处理selectRows（浅层响应，避免大数据量下记录被深度代理） */
    const preserveRecordsRef = shallowRef(new Map<any, any>())
    // ============================ RowKey ============================
    const getRowKey = computed<GetRowKey>(() =>
      typeof props.rowKey == 'function'
        ? props.rowKey
        : (record: Record<string, any>) => {
            return record?.[(props.rowKey ?? (table?.value?.rowKey || 'id')) as string]
          },
    )

    watch([() => dataSource.value, getRowKey], () => {
      if (dataSource.value?.length) {
        dataSource.value.forEach((data) => {
          const dataRowKey = getRowKey.value(data, -1)
          preserveRecordsRef.value.set(dataRowKey, data)
        })
        prunePreserveRecords()
      } else {
        onCleanSelected()
        preserveRecordsRef.value.clear()
        triggerRef(preserveRecordsRef)
      }
    })

    const onDataSourceChange = (data: DefaultRecordType[]) => {
      if (data.length) {
        data.forEach((record) => {
          preserveRecordsRef.value.set(getRowKey.value(record, -1), record)
        })
        prunePreserveRecords(data)
      } else {
        preserveRecordsRef.value.clear()
        triggerRef(preserveRecordsRef)
      }
      props.onDataChange?.(data as any)
    }

    /** 单选多选的相关逻辑 */
    const [selectedRowKeys, setSelectedRowKeys] = useMergedState<(string | number)[] | undefined>(
      props.selectedRowKeys ||
        (props.rowSelection ? props.rowSelection?.defaultSelectedRowKeys || [] : undefined),
      {
        value: computed(
          () =>
            props.selectedRowKeys ||
            (props.rowSelection ? props.rowSelection.selectedRowKeys : undefined),
        ),
      },
    )

    /** 仅保留选中 key 与当前数据对应的记录，避免跨分页累积导致内存无限增长 */
    const prunePreserveRecords = (extraData?: DefaultRecordType[]) => {
      const keepKeys = new Set<any>(selectedRowKeys.value ?? [])
      dataSource.value?.forEach((data) => keepKeys.add(getRowKey.value(data, -1)))
      extraData?.forEach((data) => keepKeys.add(getRowKey.value(data, -1)))
      pruneRecordMap(preserveRecordsRef.value, keepKeys)
      triggerRef(preserveRecordsRef)
    }

    const rowSelection = computed<TableRowSelection>(() => ({
      selectedRowKeys: selectedRowKeys.value,
      preserveSelectedRowKeys: true,
      ...props.rowSelection,
      onChange: (selectedRowKeys: Key[], selectedRows: any[]) => {
        if (props.rowSelection && props.rowSelection.onChange) {
          props.rowSelection.onChange(selectedRowKeys, selectedRows)
        }
        props['onUpdate:selectedRowKeys']?.(selectedRowKeys, selectedRows)
        setSelectedRowKeys(selectedRowKeys)
      },
    }))

    const selectedRows = computed(() =>
      selectedRowKeys.value?.map((key) => preserveRecordsRef.value?.get(key)),
    )

    const onCleanSelected = (keys?: Key[]) => {
      let newSelectedRowKeys: Key[] = []
      if (keys?.length) {
        newSelectedRowKeys = selectedRowKeys.value?.filter((key) => !keys.includes(key)) ?? []
      }
      if (props.rowSelection && props.rowSelection.onChange) {
        props.rowSelection.onChange(newSelectedRowKeys, selectedRows.value ?? [])
      }
      props['onUpdate:selectedRowKeys']?.(newSelectedRowKeys, selectedRows.value ?? [])
      setSelectedRowKeys(newSelectedRowKeys)
    }

    const setRowSelected = (keys: Key[], rows?: []) => {
      if (keys?.length) {
        if (rows?.length) {
          rows.forEach((data) => {
            const dataRowKey = getRowKey.value(data, -1)
            preserveRecordsRef.value.set(dataRowKey, data)
          })
        }
        const newKeys = Array.from(new Set([...(selectedRowKeys.value ?? []), ...keys]))
        const newRows = newKeys.map((key) => preserveRecordsRef.value?.get(key))
        props.rowSelection?.onChange?.(newKeys, newRows)
        props['onUpdate:selectedRowKeys']?.(newKeys, newRows)
        setSelectedRowKeys(newKeys)
      }
    }

    const virtual = computed(() =>
      props.virtual !== undefined
        ? props.virtual
        : !!props.autoHeight || !!counter.hasFullScreen.value,
    )

    const hideToolbar = computed(
      () =>
        mergeOptions.value === false &&
        !props.title &&
        !slots.title &&
        !slots.toolbar &&
        !slots.searchExtra &&
        !slots.toolbarActions,
    )

    /**
     * 是否需要 card 来包裹
     */
    const notNeedCardDom = computed(() => {
      if ((props.search === false || !formItems.value?.length) && props.toolBar === false) {
        return true
      }
      return false
    })

    const showTableCard = computed(() => {
      if (counter.hasFullScreen.value) {
        return false
      }
      return !!(props.cardProps ?? table?.value?.cardProps ?? true) && !notNeedCardDom.value
    })

    const cardBodyStyle = computed(() => {
      if (!showTableCard.value) return {}

      if (hideToolbar.value) {
        return {
          padding: 0,
        }
      }

      // if (props.toolBar) {
      //   return {
      //     paddingBlockStart: 0,
      //   }
      // }

      // if (props.toolBar && props.pagination === false) {
      //   return {
      //     paddingBlockStart: 0,
      //   }
      // }
      if (props.pagination !== false) {
        return {
          paddingBlockEnd: 0,
        }
      }
      return {}
    })

    const interalTableProps = computed(() => omit(props, INTERNAL_TABLE_OMIT_KEYS))

    const computedCardProps = computed(() => (isObject(props.cardProps) ? props.cardProps : {}))

    const [formAction, setFormAction] = useState<ProFormActionType>()

    const [mergeShowAlert, setMergeShowAlert] = useMergedState<boolean>(
      !!selectedRowKeys.value?.length,
      {
        value: computed(() => props.showAlert!),
        onChange(val) {
          props['onUpdate:showAlert']?.(val)
        },
      },
    )

    watch(selectedRowKeys, (selectedKeys) => {
      if (selectedKeys?.length) {
        setMergeShowAlert(true)
      } else {
        setMergeShowAlert(false)
      }
      prunePreserveRecords()
    })

    const tableHeight = ref<number | undefined | string>(props.height)
    const calcTableHeight = async () => {
      if (props.autoHeight || counter.hasFullScreen.value) {
        await nextTick()
        const height =
          window.innerHeight -
          (tableRef.value?.rootRef?.getBoundingClientRect()?.top || 0) -
          (tableRef.value?.paginationRef?.getBoundingClientRect()?.height || 0) -
          (!isApple ? counter.scrollViewportHeight.value : 0)

        tableHeight.value =
          typeof props.autoHeight === 'function' && !counter.hasFullScreen.value
            ? props.autoHeight?.(height)
            : height
      } else {
        tableHeight.value = props.height
      }
    }

    watch(
      [counter.tableSize, counter.scrollViewportHeight, () => props.height, () => props.autoHeight],
      () => {
        calcTableHeight()
      },
    )

    onMounted(async () => {
      await promiseTimeout(0)
      calcTableHeight()
    })

    /** 稳定的 actions 引用，避免每次 render 生成新对象导致工具栏及其插槽整体重渲染 */
    const toolbarActions = {
      ...actions,
      fullScreen: () => {
        counter.hasFullScreen.value = !counter.hasFullScreen.value
        calcTableHeight()
      },
    }

    expose({
      scrollTo: (pos: string | Position, behavior: 'auto' | 'smooth') => {
        tableRef.value?.scrollTo(pos, behavior)
      },
      startEdit: (rowKey: Key, columnKey?: Key) => {
        return tableRef.value?.startEdit(rowKey, columnKey)
      },
      stopEdit: (rowKey: Key, columnKey?: Key) => {
        return tableRef.value?.stopEdit(rowKey, columnKey)
      },
      startEditRow: (rowKey: Key) => {
        return tableRef.value?.startEditRow(rowKey)
      },
      stopEditRow: (rowKey: Key) => {
        return tableRef.value?.stopEditRow(rowKey)
      },
      saveEdit: (rowKey?: Key) => {
        return tableRef.value?.saveEdit(rowKey) as Promise<
          [EditableSaveError | undefined, Record<string, any>[]]
        >
      },
      saveEditRow: (rowKey: Key) => {
        return tableRef.value?.saveEditRow(rowKey) as Promise<
          [EditableSaveError | undefined, Record<string, any>]
        >
      },
      validateEdit: (scope?: EditableValidateScope) => {
        return tableRef.value?.validateEdit(scope)
      },
      validateAll: () => {
        return tableRef.value?.validateAll()
      },
      clearValidate: (scope?: EditableValidateScope) => {
        return tableRef.value?.clearValidate(scope)
      },
      getEditData: (rowKey?: Key) => {
        return tableRef.value?.getEditData(rowKey)
      },
      clearEdit: () => {
        return tableRef.value?.clearEdit()
      },
      addEditRow: (record: Record<string, any>, position?: 'top' | 'bottom') => {
        return tableRef.value?.addEditRow(record, position)
      },
      removeEditRow: (rowKey: Key) => {
        return tableRef.value?.removeEditRow(rowKey)
      },
      scrollLeft: computed(() => {
        return unref(tableRef.value?.scrollLeft)
      }),
      scrollTop: computed(() => {
        return unref(tableRef.value?.scrollTop)
      }),

      bodyRef: computed(() => {
        return unref(tableRef.value?.bodyRef)
      }),
      rootRef: computed(() => {
        return unref(tableRef.value?.rootRef)
      }),
      paginationRef: computed(() => {
        return unref(tableRef.value?.paginationRef)
      }),
      clearDataSource: () => {
        dataSource.value = []
      },
      cleanSelected: onCleanSelected,
      setSelected: setRowSelected,
      reload,
      reset: () => {
        reset()
        formAction.value?.reset()
      },
      calcTableHeight,
      formAction: computed(() => {
        return unref(formAction.value)
      }),
      formSearchSubmit: () => {
        mergeFormSearch(formAction.value?.getFieldsValue() ?? {})
      },
      getSearchParams: () => {
        return actions.searchParams.value ?? {}
      },
    })

    return () => {
      const { expandIcon = slots.expandIcon, expandedRowRender = slots.expandedRowRender } = props
      const mergeColumns = columns.value.length
        ? columns.value
        : convertChildrenToColumns(slots.default?.()) || []
      let tableDom = (
        <>
          {props.toolBar !== false && !hideToolbar.value && (
            <ToolBar
              title={props.title}
              subTitle={props.subTitle}
              tooltip={props.tooltip}
              prefixCls={mergedPrefixCls.value}
              options={mergeOptions.value}
              actionsRef={toolbarActions}
              tableColumn={tableColumn.value}
              selectedRowKeys={selectedRowKeys.value!}
              selectedRows={selectedRows.value}
              v-slots={{
                toolbar: slots.toolbar,
                title: slots.title,
                searchExtra: slots.searchExtra,
                actions: slots.toolbarActions,
                bottom: slots.toolbarBottom,
                top: slots.toolbarTop,
              }}
              onCleanSelected={onCleanSelected}
              onFormSearchSubmit={mergeFormSearch}
            />
          )}
          {!!props.rowSelection &&
            props.rowSelection?.type !== 'radio' &&
            props.alwaysShowAlert !== false &&
            mergeShowAlert.value && (
              <Alert
                prefixCls={mergedPrefixCls.value}
                selectedRowKeys={selectedRowKeys.value!}
                selectedRows={selectedRows.value}
                onCleanSelected={onCleanSelected}
                actionsRef={actions}
                v-slots={{ info: slots.alertInfo, actions: slots.alertActions, alert: slots.alert }}
                onToggle={calcTableHeight}
              />
            )}
          <InteralTable
            ref={tableRef}
            {...interalTableProps.value}
            height={tableHeight.value}
            virtual={virtual.value}
            prefixCls={mergedPrefixCls.value}
            columns={mergeColumns || []}
            size={counter.tableSize.value}
            dataSource={dataSource.value}
            loading={loading.value}
            rowSelection={props.rowSelection ? rowSelection.value : undefined}
            pagination={mergePagination.value}
            expandIcon={expandIcon}
            expandedRowRender={expandedRowRender}
            hasContextmenuPopup={!!slots.contextmenuPopup}
            onChange={onTableChange}
            onDataChange={onDataSourceChange}
            onUpdate:columns={onColumnsChange}
            v-slots={{
              ...slots,
              footer: props.footer || slots.footer,
            }}
          />
        </>
      )

      if (showTableCard.value) {
        const cardProps = computedCardProps.value
        tableDom = (
          <Card
            bordered={isBordered(
              'table',
              props.cardBordered ?? table?.value?.cardBordered ?? dark?.value,
            )}
            bodyStyle={cardBodyStyle.value}
            {...cardProps}
          >
            {tableDom}
          </Card>
        )
      }

      return (
        <div
          ref={counter.rootDomRef}
          {...attrs}
          class={[
            `${mergedPrefixCls.value}-wrapper ${props.bordered ? mergedPrefixCls.value + '-wrapper-bordered' : ''} ${pollingLoading.value ? mergedPrefixCls.value + '-wrapper-polling' : ''}`,
            {
              [`${mergedPrefixCls.value}-maximize`]: counter.hasFullScreen.value,
            },
            attrs.class,
          ]}
          onKeydown={onKeydown}
        >
          {props.search !== false && !!formItems.value?.length && (
            <FormRender
              prefixCls={mergedPrefixCls.value}
              items={formItems.value}
              cardBordered={props.cardBordered ?? table?.value?.cardBordered ?? dark?.value}
              search={props.search}
              tableShowCard={showTableCard.value}
              loading={formSubmitLoading.value}
              beforeSearchSubmit={props.beforeSearchSubmit}
              setFormAction={setFormAction}
              manual={props.manual || props.manualRequest}
              v-slots={slots}
              onReset={props.onReset}
              onSubmit={props.onSubmit}
              onFormSearchSubmit={onFormSearchSubmit}
              onSearchTabChange={mergeFormSearch}
              onCollapse={calcTableHeight}
            />
          )}
          {tableDom}
        </div>
      )
    }
  },
})
