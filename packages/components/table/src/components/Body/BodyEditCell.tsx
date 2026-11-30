/*
 * @Author: shen
 * @Date: 2026-11-27 16:00:00
 * @LastEditors: shen
 * @LastEditTime: 2026-11-27 16:00:00
 * @Description: Editable table cell renderer
 */
import type { PropType } from 'vue'
import type { AllValidateResult, FinallyColumnType, Key, ValueEnumType } from '../interface'

import { defineComponent, ref, computed, watch, triggerRef, onMounted, onUnmounted } from 'vue'
import { set, isFunction, get, runFunction, isEqual, debounce } from '@pro-design-vue/utils'
import { Input, Popover } from 'ant-design-vue'
import { useInjectTable } from '../context/TableContext'
import { useInjectEditable } from '../../hooks/useEditable'
import { validate } from '../../utils/form-model'
import { getEditableRequestOptions } from '../../utils/editable-request'
import { getColumnDefaultEdit, getColumnEditable, withFullWidthStyle } from '../../utils/editable'

export const parsingValueEnumToArray = (
  valueEnum: Record<string, ValueEnumType>,
): ValueEnumType[] | undefined => {
  const enumArray: ValueEnumType[] = []
  const valueKeys = Object.keys(valueEnum ?? {})
  if (!valueKeys?.length) return undefined
  valueKeys.forEach((key) => {
    const value = valueEnum[key] as { text: string; disabled?: boolean }
    if (!value) return
    if (typeof value === 'object' && value?.text) {
      enumArray.push({
        text: value.text as unknown as string,
        value: key,
        label: value.text as unknown as string,
        disabled: value.disabled,
      })
      return
    }
    enumArray.push({
      text: value as unknown as string,
      value: key,
      label: value as unknown as string,
    })
  })
  return enumArray
}

export default defineComponent({
  inheritAttrs: false,
  props: {
    prefixCls: String as PropType<string>,
    rowIndex: { type: Number as PropType<number>, required: true },
    flattenRowIndex: { type: Number, required: true },
    rowKey: { type: [Number, String] as PropType<Key> },
    column: { type: Object as PropType<FinallyColumnType>, default: () => ({}) },
    item: { type: Object as PropType<any>, default: () => ({}) },
  },
  setup(props) {
    const tableContext = useInjectTable()
    const editableCtx = useInjectEditable()
    const config = computed(() => getColumnEditable(props.column?.editable))
    const isRowEdit = computed(() => editableCtx.mode.value === 'row')
    const columnKey = computed(() => props.column!.columnKey)
    const recordIndexs = computed(() => tableContext.getIndexsByKey(props.rowKey!))
    const editRow = computed(() => editableCtx.editRowsMap.value[props.rowKey!] ?? props.item)
    const originValue = get(props.item, props.column!.dataIndex!)
    const errorList = ref<AllValidateResult[]>()
    const fetchOptions = ref<any>()
    const loading = ref(false)
    const requestVersion = ref(0)
    const editValue = ref<any>()

    const valueEnum = computed(() =>
      parsingValueEnumToArray(runFunction(props.column?.valueEnum, props.item)),
    )

    const cellRender = computed(
      () => tableContext.allCellProps.value?.[props.rowKey!]?.[props.column!.columnKey] || {},
    )
    const cellProps: any = computed(() => cellRender.value.props || {})
    const cellClass = computed(() => ({
      [`${props.prefixCls}-cell`]: true,
      [`${props.prefixCls}-first-cell`]: props.column!.columnIndex === 0,
      [`${props.prefixCls}-body-cell`]: true,
      [`${props.prefixCls}-cell-multi`]: cellProps.value.rowSpan > 1,
      [`${props.prefixCls}-cell-hidden`]: cellProps.value.rowSpan === 0,
    }))

    const cellParams = computed(() => ({
      column: props.column,
      record: editRow.value,
      recordIndexs: recordIndexs.value,
      value: editValue.value,
      updateValue: (value: any) => {
        editValue.value = value
      },
    }))

    const persistent = computed(
      () => !!config.value?.keepEdit || getColumnDefaultEdit(config.value, cellParams.value),
    )
    const rules = computed(() => runFunction(config.value?.rules, cellParams.value) ?? [])
    const validateEnabled = computed(() => rules.value.length > 0)
    const editProps = computed(() => {
      const propsConfig = config.value?.props
      return isFunction(propsConfig) ? propsConfig(cellParams.value) : { ...(propsConfig ?? {}) }
    })
    const editOnListeners = computed(() => config.value?.on?.(cellParams.value) ?? {})
    const options = computed(() => fetchOptions.value ?? editProps.value.options ?? valueEnum.value)
    const componentProps = computed(() => {
      const tmpProps = { ...editProps.value }
      delete tmpProps.onChange
      delete tmpProps.value
      delete tmpProps.options
      return withFullWidthStyle(tmpProps)
    })

    const updateEditRow = () => {
      const row = { ...editRow.value }
      set(row, props.column.dataIndex!, editValue.value)
      editableCtx.editRowsMap.value[props.rowKey!] = row
      triggerRef(editableCtx.editRowsMap)
    }

    const validateEdit = async (): Promise<true | AllValidateResult[]> => {
      if (!validateEnabled.value) return true
      if (
        isEqual(originValue, editValue.value) &&
        !(originValue === undefined || originValue === null || originValue === '')
      ) {
        return true
      }
      const result = await validate(editValue.value, rules.value)
      const list = result?.filter((item) => !item.result)
      errorList.value = list?.length ? list : []
      return list?.length ? list : true
    }

    const requestOptions = debounce(async (newRow: any) => {
      const request = config.value?.request
      if (!request) return
      const params: Record<string, any> = { rowKey: props.rowKey }
      config.value?.dependencies?.forEach((dataIndex) => {
        set(params, dataIndex as string, get(newRow, dataIndex))
      })
      const version = ++requestVersion.value
      loading.value = true
      try {
        const result = await getEditableRequestOptions(request, params)
        if (version === requestVersion.value) fetchOptions.value = result
      } catch {
        if (version === requestVersion.value) fetchOptions.value = undefined
      } finally {
        if (version === requestVersion.value) loading.value = false
      }
    }, 200)

    const onEditChange = (val: any, ...args: any[]) => {
      const valueSetter = config.value?.valueSetter
      if (valueSetter) {
        valueSetter(cellParams.value)
      } else {
        editProps.value?.onChange?.(val, ...args, cellParams.value)
        editOnListeners.value?.onChange?.(cellParams.value)
        updateEditRow()
      }
      validateEdit()
    }

    watch(
      () => get(editRow.value, props.column!.dataIndex!),
      (value) => {
        editValue.value = config.value?.valueGetter?.(cellParams.value) ?? value
      },
      { immediate: true },
    )

    watch(editRow, (newRow, oldRow) => {
      if (!config.value?.request || !config.value?.dependencies?.length) return
      const changed = config.value.dependencies.some((dataIndex) => {
        return !isEqual(get(newRow, dataIndex), get(oldRow, dataIndex))
      })
      if (!changed) return
      editValue.value = undefined
      errorList.value = []
      fetchOptions.value = undefined
      updateEditRow()
      requestOptions(newRow)
    })

    onMounted(() => {
      if (!isRowEdit.value && !editableCtx.editRowsMap.value[props.rowKey!]) {
        editableCtx.editRowsMap.value[props.rowKey!] = { ...props.item }
        triggerRef(editableCtx.editRowsMap)
      }
      editableCtx.setEditingCell({
        recordIndexs: recordIndexs.value,
        column: props.column,
        rowKey: props.rowKey!,
        originRecord: props.item,
        rowIndex: props.rowIndex,
        columnKey: props.column.columnKey!,
        persistent: persistent.value,
        validateEdit,
      })
    })

    onUnmounted(() => {
      config.value?.onEdited?.(cellParams.value)
    })

    return () => {
      const Component = config.value?.component ?? Input
      const errorMessage = errorList.value?.[0]?.message
      const tmpListeners = { ...editOnListeners.value }
      delete tmpListeners.onChange
      return (
        <div
          {...cellProps.value}
          class={cellClass.value}
          tabindex="-1"
          role="cell"
          data-column-key={columnKey.value}
        >
          <Popover
            open={!!errorMessage}
            trigger="focus"
            placement="bottomLeft"
            overlayClassName={`${props.prefixCls}-cell-error`}
            content={errorMessage}
          >
            <div class={`${props.prefixCls}-cell-inner`}>
              <Component
                value={editValue.value}
                onUpdate:value={(value: any) => {
                  editValue.value = value
                  updateEditRow()
                }}
                onChange={onEditChange}
                {...componentProps.value}
                {...tmpListeners}
                options={options.value}
                loading={loading.value}
                status={errorMessage ? 'error' : undefined}
              />
            </div>
          </Popover>
        </div>
      )
    }
  },
})
