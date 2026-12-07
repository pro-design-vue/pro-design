/*
 * @Author: shen
 * @Date: 2026-11-27 16:00:00
 * @LastEditors: shen
 * @LastEditTime: 2026-11-27 16:00:00
 * @Description: Editable table cell renderer
 */
import type { PropType } from 'vue'
import type { AllValidateResult, FinallyColumnType, Key, ValueEnumType } from '../interface'
import type { EditableValidateScope } from '../../utils/editable'

import { defineComponent, ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { set, isFunction, get, runFunction, isEqual, debounce } from '@pro-design-vue/utils'
import { Input, Tooltip } from 'ant-design-vue'
import { useIntl } from '@pro-design-vue/components/config-provider'
import { useInjectTable } from '../context/TableContext'
import { useInjectEditable } from '../../hooks/useEditable'
import { isValueEmpty, validate } from '../../utils/form-model'
import { getEditableRequestOptions } from '../../utils/editable-request'
import { getCellKey } from '../../utils/util'
import {
  extractChangeValue,
  fromEditorDateValue,
  getColumnDefaultEdit,
  getColumnEditable,
  getComponentName,
  getDateValueKind,
  getEditErrorDisplay,
  getEditorValueProps,
  getEditPlaceholderKind,
  isFocusOutsideEditor,
  matchesValidateScope,
  resolveEditComponent,
  shouldKeepEditing,
  shouldSkipFocusOutExit,
  withDefaultEditProps,
  withFullWidthStyle,
} from '../../utils/editable'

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
    const intl = useIntl()
    const tableContext = useInjectTable()
    const editableCtx = useInjectEditable()
    const config = computed(() => getColumnEditable(props.column?.editable))
    const errorList = ref<AllValidateResult[]>()
    const cellKey = computed(() => getCellKey(props.rowKey!, props.column!.columnKey))
    const errorMessage = computed(() => errorList.value?.[0]?.message)
    const errorDisplay = computed(() =>
      getEditErrorDisplay(config.value, editableCtx.errorDisplay.value),
    )
    const isInlineError = computed(() => errorDisplay.value === 'inline')
    watch(
      () => [editableCtx.clearValidateToken.value, editableCtx.clearValidateScope.value] as const,
      ([, scope]) => {
        const target = {
          rowKey: props.rowKey,
          columnKey: props.column.columnKey,
        }
        if (!matchesValidateScope(scope as EditableValidateScope | undefined, target)) return
        errorList.value = []
      },
    )
    const isRowEdit = computed(() => editableCtx.mode.value === 'row')
    const columnKey = computed(() => props.column!.columnKey)
    const recordIndexs = computed(() => tableContext.getIndexsByKey(props.rowKey!))
    const editRow = computed(() => editableCtx.editRowsMap.value[props.rowKey!] ?? props.item)
    const originValue = get(props.item, props.column!.dataIndex!)
    const fetchOptions = ref<any>()
    const loading = ref(false)
    const requestVersion = ref(0)
    const validateVersion = ref(0)
    const editValue = ref<any>()
    const editorRef = ref<any>()
    const editorContainerRef = ref<HTMLElement>()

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
      updateRecord: () => {},
      setFieldValue: () => {},
    }))

    const component = computed(() =>
      resolveEditComponent(config.value?.component, cellParams.value, Input),
    )
    const persistent = computed(() =>
      shouldKeepEditing({
        singleActive: editableCtx.singleActive.value,
        keepEdit: config.value?.keepEdit,
        defaultEdit: getColumnDefaultEdit(config.value, cellParams.value),
      }),
    )
    // `setEditingCell` snapshots `persistent` on mount. Keep the registered
    // cell in sync when `singleActive` (or the config) changes at runtime.
    watch(persistent, (value) => {
      editableCtx.updateCellPersistent(props.rowKey!, props.column.columnKey!, value)
    })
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

      const placeholderKind = getEditPlaceholderKind(component.value)
      let defaultPlaceholder: string | string[] | undefined
      if (placeholderKind === 'input') {
        defaultPlaceholder = intl.getMessage('form.inputPlaceholder', '请输入')
      } else if (placeholderKind === 'select') {
        defaultPlaceholder = intl.getMessage('form.selectPlaceholder', '请选择')
      } else if (placeholderKind === 'range') {
        const selectPlaceholder = intl.getMessage('form.selectPlaceholder', '请选择')
        defaultPlaceholder = [selectPlaceholder, selectPlaceholder]
      }

      return withFullWidthStyle(
        withDefaultEditProps(component.value, tmpProps, defaultPlaceholder),
        component.value,
      )
    })

    const updateEditRow = () => {
      const row = editableCtx.editRowsMap.value[props.rowKey!]
      if (row) {
        set(row, props.column.dataIndex!, editValue.value)
        return
      }
      const nextRow = { ...editRow.value }
      set(nextRow, props.column.dataIndex!, editValue.value)
      editableCtx.editRowsMap.value[props.rowKey!] = nextRow
    }

    const validateEdit = async (version?: number): Promise<true | AllValidateResult[]> => {
      const submittedValue = editValue.value
      if (!validateEnabled.value) {
        errorList.value = []
        return true
      }
      if (isEqual(originValue, submittedValue) && !isValueEmpty(originValue)) {
        errorList.value = []
        return true
      }
      const result = await validate(submittedValue, rules.value)
      const list = result?.filter((item) => !item.result)
      if (version === undefined || version === validateVersion.value) {
        errorList.value = list?.length ? list : []
      }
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

    const commitCurrentValue = (value: any) => {
      if (isRowEdit.value) return
      editableCtx.commitCellEdit(props.rowKey!, props.column.dataIndex!, value)
    }

    const onEditChange = async (val: any, ...args: any[]) => {
      if (
        getComponentName(component.value) === 'ASlider' &&
        typeof val === 'number' &&
        editValue.value !== val
      ) {
        editValue.value = val
        updateEditRow()
      }

      const valueSetter = config.value?.valueSetter
      if (valueSetter) {
        valueSetter(cellParams.value)
      } else {
        const kind = getDateValueKind(component.value)
        const resolvedVal = kind
          ? fromEditorDateValue(val, kind, editProps.value?.format)
          : extractChangeValue(component.value, val)
        editProps.value?.onChange?.(resolvedVal, ...args, cellParams.value)
        editOnListeners.value?.onChange?.(cellParams.value)
        updateEditRow()
      }

      const submittedValue = editValue.value
      const version = ++validateVersion.value
      const valid = await validateEdit(version)
      if (version !== validateVersion.value) return
      if (valid === true) commitCurrentValue(submittedValue)
    }

    watch(
      () => get(editRow.value, props.column!.dataIndex!),
      (value) => {
        editValue.value = config.value?.valueGetter?.(cellParams.value) ?? value
      },
      { immediate: true },
    )

    watch(
      () => (config.value?.dependencies ?? []).map((dataIndex) => get(editRow.value, dataIndex)),
      (newDeps, oldDeps) => {
        if (!config.value?.request || !newDeps.length) return
        const changed = newDeps.some((value, index) => !isEqual(value, oldDeps[index]))
        if (!changed) return
        editValue.value = undefined
        errorList.value = []
        fetchOptions.value = undefined
        updateEditRow()
        requestOptions(editRow.value)
      },
    )

    let editorDisposed = false

    const focusEditor = async () => {
      await nextTick()
      if (editorDisposed) return
      const instance = editorRef.value
      if (instance && typeof instance.focus === 'function') {
        instance.focus()
        return
      }
      const container = editorContainerRef.value
      const focusable = container?.querySelector<HTMLElement>(
        'input, textarea, button, [contenteditable="true"], [tabindex]:not([tabindex="-1"])',
      )
      focusable?.focus()
    }

    const handleFocusIn = () => {
      if (editableCtx.singleActive.value) validateVersion.value += 1
    }

    const handleFocusOut = async (event: FocusEvent) => {
      if (!editableCtx.singleActive.value) return
      if (shouldSkipFocusOutExit(component.value)) return
      if (persistent.value) return
      if (!isFocusOutsideEditor(event, editorContainerRef.value ?? null)) return
      const submittedValue = editValue.value
      const version = ++validateVersion.value
      const valid = await validateEdit(version)
      if (version !== validateVersion.value) return
      if (valid === true) {
        commitCurrentValue(submittedValue)
        editableCtx.exitCellEdit(props.rowKey!, props.column.columnKey!)
      }
    }

    onMounted(() => {
      if (!isRowEdit.value && !editableCtx.editRowsMap.value[props.rowKey!]) {
        editableCtx.editRowsMap.value[props.rowKey!] = { ...props.item }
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
      if (editableCtx.singleActive.value) focusEditor()
    })

    onUnmounted(() => {
      editorDisposed = true
      config.value?.onEdited?.(cellParams.value)
    })

    return () => {
      const Component = component.value
      const tmpListeners = { ...editOnListeners.value }
      delete tmpListeners.onChange

      const errorTriangle =
        !isInlineError.value && errorMessage.value ? (
          <Tooltip
            color="red"
            title={errorMessage.value}
            placement="topLeft"
            overlayClassName={`${props.prefixCls}-cell-error-tooltip`}
          >
            <span class={`${props.prefixCls}-cell-error-triangle`} />
          </Tooltip>
        ) : null

      const editor = (
        <div
          ref={editorContainerRef}
          onFocusin={handleFocusIn}
          onFocusout={handleFocusOut}
          class={{
            [`${props.prefixCls}-cell-inner`]: true,
            [`${props.prefixCls}-cell-editing`]: true,
            [`${props.prefixCls}-cell-with-inline-error`]:
              isInlineError.value && !!errorMessage.value,
          }}
          title={isInlineError.value ? errorMessage.value : undefined}
        >
          {errorTriangle}
          <Component
            ref={editorRef}
            {...getEditorValueProps(
              Component,
              editValue.value,
              (value: any) => {
                editValue.value = value
                updateEditRow()
              },
              editProps.value?.format,
            )}
            onChange={onEditChange}
            {...componentProps.value}
            {...tmpListeners}
            options={options.value}
            loading={loading.value}
            status={errorMessage.value ? 'error' : undefined}
          />
          {isInlineError.value && errorMessage.value ? (
            <span class={`${props.prefixCls}-cell-error-inline`} title={errorMessage.value}>
              {errorMessage.value}
            </span>
          ) : null}
        </div>
      )

      return (
        <div
          {...cellProps.value}
          class={cellClass.value}
          tabindex="-1"
          role="cell"
          data-cell-key={cellKey.value}
          data-column-key={columnKey.value}
        >
          {editor}
        </div>
      )
    }
  },
})
