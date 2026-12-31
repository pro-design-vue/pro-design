/*
 * @Author: shen
 * @Date: 2023-11-01 09:26:05
 * @LastEditors: shen
 * @LastEditTime: 2026-07-09 16:36:42
 * @Description:
 */

import { defineComponent, ref, computed, watch, unref } from 'vue'
import { Card } from 'ant-design-vue'
import { useProvideHover } from '../hooks/useHover'
import { useProvideLevel } from '../hooks/useLevel'
import { usePrefixCls, useState } from '@pro-design-vue/hooks'
import {
  convertChildrenToColumns,
  getOptionSearchName,
  invokeOptionSearch,
  isBordered,
} from '../utils/util'
import { tableProps } from './interface'
import { useFetchData } from '../hooks/useFetchData'
import { useContainer } from '../hooks/useContainer'
import { isObject, omit } from '@pro-design-vue/utils'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import ProTableCore from './ProTableCore.vue'
import ToolBar from './ToolBar/ToolBar.vue'
import Alert from './Alert.vue'
import FormRender from './Form/Form'
import { useProTableColumns } from '../hooks/pro/useProTableColumns'
import { useProTableSelection } from '../hooks/pro/useProTableSelection'
import { useProTableHeight } from '../hooks/pro/useProTableHeight'
import { useExport } from '../hooks/useExport'
import { resolveCoreHeightConstraints } from '../utils/autoHeight'

import type { ProFormActionType } from '@pro-design-vue/components/form'
import type { GetRowKey, Key, Position, RequestData, Sorters, TableFilters } from './interface'
import type { EditableSaveError, EditableValidateScope } from '../utils/editable'
import type { CustomSlotsType } from '../utils/type'
import type { ContextSlots } from './context/TableSlotsContext'

const INTERNAL_TABLE_OMIT_KEYS = [
  'onChange',
  'onDataChange',
  'onUpdate:pagination',
  'onUpdate:selectedRowKeys',
  'onUpdate:columns',
  'showAlert',
  'alwaysShowAlert',
  'onUpdate:showAlert',
  'scroll',
  'maxHeight',
] as const

export default defineComponent({
  name: 'ProTable',
  inheritAttrs: false,
  props: tableProps(),
  slots: {} as CustomSlotsType<ContextSlots>,
  emits: ['keydown', 'data-change'],
  setup(props, { expose, slots, attrs, emit }) {
    const tableRef = ref()
    const { table, dark } = useProConfigInject()
    const prefixCls = usePrefixCls('table')
    const { hoverRowKey } = useProvideHover({
      rowHoverDelay: computed(() => props.rowHoverDelay),
      rowHover: computed(() => props.rowHover ?? table?.value?.rowHover),
    })

    const mergedPrefixCls = computed(() => props.prefixCls ?? prefixCls)
    // 统一合并规则：实例显式值 > 全局 > 默认值。options 及其 search 子对象均做浅合并。
    const mergeOptions = computed(() => {
      if (props.options === false) {
        return false
      }
      const globalOptions = table?.value?.options
      if (globalOptions === false) {
        return props.options === undefined ? false : props.options
      }
      if (props.options === undefined) {
        return globalOptions
      }
      const merged = { ...globalOptions, ...props.options }
      const globalSearch = globalOptions?.search
      const instSearch = props.options?.search
      if (
        globalSearch &&
        instSearch &&
        typeof globalSearch === 'object' &&
        typeof instSearch === 'object'
      ) {
        merged.search = { ...globalSearch, ...instSearch }
      }
      return merged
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
        sorters?: Sorters,
        filters?: TableFilters,
        abort?: AbortController,
      ) => {
        const actionParams = {
          ...(params || {}),
          ...(props.params || {}),
        }
        const response = await props.request!(actionParams, sorters, filters, abort)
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

    const { tableColumn, columns, formItems, onColumnsChange } = useProTableColumns({
      props,
      counter,
    })

    const getRowKey = computed<GetRowKey>(() => {
      const key = props.rowKey ?? table?.value?.rowKey ?? 'id'
      return typeof key === 'function'
        ? key
        : (record: Record<string, any>) => record?.[key as string]
    })

    const {
      selectedRowKeys,
      rowSelection,
      selectedRows,
      onCleanSelected,
      onDataSourceChange,
      setSelectedRowKeys,
      mergeShowAlert,
    } = useProTableSelection({ props, dataSource, getRowKey })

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

    const coreHeightConstraints = computed(() =>
      resolveCoreHeightConstraints({
        scroll: props.scroll,
        maxHeight: props.maxHeight,
        autoFillHeight: !!props.autoHeight || !!counter.hasFullScreen.value,
      }),
    )

    const computedCardProps = computed(() => (isObject(props.cardProps) ? props.cardProps : {}))

    const [formAction, setFormAction] = useState<ProFormActionType>()

    const { tableHeight, calcTableHeight } = useProTableHeight({ props, counter, tableRef })

    /** 稳定的 actions 引用，避免每次 render 生成新对象导致工具栏及其插槽整体重渲染 */
    const toolbarActions = {
      ...actions,
      fullScreen: () => {
        counter.hasFullScreen.value = !counter.hasFullScreen.value
        calcTableHeight()
      },
    }

    const { exportLoading, exportData, getExportContext, triggerExport } = useExport({
      props,
      actionsRef: toolbarActions,
      columns,
      selectedRowKeys,
      selectedRows,
      mergedOptions: mergeOptions,
    })

    expose({
      scrollTo: (pos: Position | number, behavior: 'auto' | 'smooth' = 'auto') => {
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
      setSelectedRowKeys,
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
        return actions.searchParams.value
      },
      exportData,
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
              exportLoading={exportLoading.value}
              triggerExport={triggerExport}
              exportData={exportData}
              getExportContext={getExportContext}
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
          <ProTableCore
            ref={tableRef}
            {...interalTableProps.value}
            height={tableHeight.value}
            scroll={coreHeightConstraints.value.scroll}
            maxHeight={coreHeightConstraints.value.maxHeight}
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
            onDataChange={(data: any) => {
              onDataSourceChange(data)
              emit('data-change', data)
            }}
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
              props.cardBordered ?? table?.value?.cardBordered ?? dark?.value ?? false,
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
              cardBordered={
                props.cardBordered ?? table?.value?.cardBordered ?? dark?.value ?? false
              }
              search={props.search}
              tableShowCard={showTableCard.value}
              loading={formSubmitLoading.value}
              beforeSearchSubmit={props.beforeSearchSubmit}
              setFormAction={setFormAction}
              manual={props.manual}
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
