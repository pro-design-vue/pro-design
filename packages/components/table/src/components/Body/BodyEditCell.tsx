/*
 * @Author: shen
 * @Date: 2026-11-27 16:00:00
 * @LastEditors: shen
 * @LastEditTime: 2026-11-27 16:00:00
 * @Description: Editable table cell renderer
 */
import type { PropType } from 'vue'
import type {
  AllValidateResult,
  DataIndex,
  FinallyColumnType,
  Key,
  ValueEnumType,
} from '../interface'
import type { EditablePopupOptions, EditableValidateScope } from '../../utils/editable'

import {
  defineComponent,
  ref,
  computed,
  watch,
  onMounted,
  onUnmounted,
  nextTick,
  withDirectives,
} from 'vue'
import { cellResize } from '@pro-design-vue/directives'
import {
  set,
  isFunction,
  get,
  runFunction,
  isEqual,
  debounce,
  cloneDeep,
} from '@pro-design-vue/utils'
import { Input, Tooltip } from 'ant-design-vue'
import { useIntl } from '@pro-design-vue/components/config-provider'
import { useInjectTable } from '../context/TableContext'
import { useInjectEditable } from '../../hooks/useEditable'
import { isValueEmpty, validate } from '../../utils/form-model'
import { getEditableRequestOptions } from '../../utils/editable-request'
import { getCellKey } from '../../utils/util'
import { stableComputed } from '../../utils/stableComputed'
import onClickOutside from '../../utils/onClickOutside'
import {
  extractChangeValue,
  fromEditorDateValue,
  getColumnKeepEdit,
  getColumnDisabled,
  getColumnEditable,
  getComponentName,
  getDateValueKind,
  getEditErrorDisplay,
  getEditorValueProps,
  getEditPlaceholderKind,
  isEventInsideEditorPopup,
  matchesValidateScope,
  resolveEditableEditor,
  shouldExitOnFocusOut,
  shouldKeepEditing,
  withDefaultEditProps,
  withFullWidthStyle,
  writeEditRowValue,
} from '../../utils/editable'

/** 标记编辑缓存没有待忽略的自身写入 */
const SELF_WRITE_NONE = Symbol('self-write-none')

export const parsingValueEnumToArray = (
  valueEnum: Record<string, ValueEnumType> | ValueEnumType[] | undefined,
): ValueEnumType[] | undefined => {
  if (!valueEnum) return undefined
  if (Array.isArray(valueEnum)) {
    if (!valueEnum.length) return undefined
    // 数组形式的 valueEnum 可以只配置 text，这里补充 label 供下拉框展示
    return valueEnum.map((item) =>
      item && item.label == null && item.text != null ? { ...item, label: item.text } : item,
    )
  }
  const enumArray: ValueEnumType[] = []
  const valueKeys = Object.keys(valueEnum)
  if (!valueKeys?.length) return undefined
  valueKeys.forEach((key) => {
    const value = valueEnum[key] as { text: string; disabled?: boolean }
    if (!value) return
    if (typeof value === 'object' && value?.text) {
      const enumValue =
        typeof (value as any).value === 'string' || typeof (value as any).value === 'number'
          ? (value as any).value
          : key
      enumArray.push({
        text: value.text as unknown as string,
        value: enumValue,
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
    resizeObserver: { type: Object as PropType<ResizeObserver> },
    calMaxHeight: Function,
  },
  setup(props) {
    const intl = useIntl()
    const tableContext = useInjectTable()
    const editableCtx = useInjectEditable()
    const config = computed(() => getColumnEditable(props.column?.editable))
    const autoHeight = computed(() => !!props.column?.autoHeight)
    const errorList = ref<AllValidateResult[]>()
    const cellKey = computed(() => getCellKey(props.rowKey!, props.column!.columnKey))
    const errorLevel = computed<'error' | 'warning'>(() =>
      errorList.value?.some((err) => err.type !== 'warning') ? 'error' : 'warning',
    )
    const errorMessage = computed(() => {
      const list = errorList.value
      if (!list?.length) return undefined
      return (list.find((err) => err.type !== 'warning') ?? list[0]!).message
    })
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
    // 行索引数组内容不随 rawData 引用替换而变，稳定引用避免无关单元格重算
    const recordIndexs = stableComputed(() => tableContext.getIndexsByKey(props.rowKey!))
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

    // 使用非响应式快照，避免订阅整表 allCellProps（每帧整体替换）导致无意义重渲染。
    const cellRender = computed(
      () => tableContext.getCellProps(props.rowKey!, props.column!.columnKey) || {},
    )
    const cellProps: any = computed(() => cellRender.value.props || {})
    const cellClass = computed(() => ({
      [`${props.prefixCls}-cell`]: true,
      [`${props.prefixCls}-first-cell`]: props.column!.columnIndex === 0,
      [`${props.prefixCls}-body-cell`]: true,
      [`${props.prefixCls}-cell-multi`]: cellProps.value.rowSpan > 1,
      [`${props.prefixCls}-cell-hidden`]: cellProps.value.rowSpan === 0,
    }))

    const ensureEditRow = (): Record<string, any> => {
      let row = editableCtx.editRowsMap.value[props.rowKey!]
      if (!row) {
        row = { ...editRow.value }
        editableCtx.editRowsMap.value[props.rowKey!] = row!
      }
      return row!
    }

    const updateValue = (value: any) => {
      editValue.value = value
    }
    const updateRecord = (patch: Partial<any>) => {
      const row = ensureEditRow()
      Object.entries(patch ?? {}).forEach(([key, value]) => set(row, key, value))
    }
    const setFieldValue = (dataIndex: DataIndex, value: any) => {
      set(ensureEditRow(), dataIndex as string | string[], value)
    }

    const cellParams = stableComputed(() => ({
      column: props.column,
      record: editRow.value,
      recordIndexs: recordIndexs.value,
      value: editValue.value,
      updateValue,
      updateRecord,
      setFieldValue,
    }))

    const editor = computed(() =>
      resolveEditableEditor(
        config.value as any,
        cellParams.value,
        Input,
        props.column?.valueType as string | undefined,
      ),
    )
    const persistent = computed(() =>
      shouldKeepEditing({
        editMode: editableCtx.editMode.value,
        keepEdit: getColumnKeepEdit(config.value, cellParams.value),
      }),
    )
    // `setEditingCell` snapshots `persistent` on mount. Keep the registered
    // cell in sync when `editMode` (or the column config) changes at runtime.
    watch(persistent, (value) => {
      editableCtx.updateCellPersistent(props.rowKey!, props.column.columnKey!, value)
    })
    const rules = computed(() => runFunction(config.value?.rules, cellParams.value) ?? [])
    const validateEnabled = computed(() => rules.value.length > 0)
    const editProps = computed(() => {
      const propsConfig = config.value?.fieldProps
      return isFunction(propsConfig) ? propsConfig(cellParams.value) : { ...(propsConfig ?? {}) }
    })
    const disabled = computed(() => getColumnDisabled(config.value, cellParams.value))
    const options = computed(() => fetchOptions.value ?? editProps.value.options ?? valueEnum.value)
    const componentProps = computed(() => {
      const tmpProps = { ...editProps.value }
      delete tmpProps.onChange
      delete tmpProps.value
      delete tmpProps.options

      const placeholderKind = getEditPlaceholderKind(editor.value.Component)
      let defaultPlaceholder: string | string[] | undefined
      if (placeholderKind === 'input') {
        defaultPlaceholder = intl.getMessage('form.inputPlaceholder', '请输入')
      } else if (placeholderKind === 'select') {
        defaultPlaceholder = intl.getMessage('form.selectPlaceholder', '请选择')
      } else if (placeholderKind === 'range') {
        const isDigitRange = getComponentName(editor.value.Component) === 'EditableDigitRange'
        const text = isDigitRange
          ? intl.getMessage('form.inputPlaceholder', '请输入')
          : intl.getMessage('form.selectPlaceholder', '请选择')
        defaultPlaceholder = [text, text]
      }

      const mergedProps = withFullWidthStyle(
        withDefaultEditProps(editor.value.Component, tmpProps, defaultPlaceholder),
        editor.value.Component,
        editor.value.isCustom,
        autoHeight.value,
      )
      // 列级 editable.disabled 优先于 fieldProps.disabled；未配置时保留 fieldProps 的行为
      if (disabled.value !== undefined) mergedProps.disabled = disabled.value
      return mergedProps
    })

    // 编辑器自身写入编辑缓存的值：watch 监听到相同值时不再经过 valueGetter 反向推导，
    // 避免刚输入的值被二次转换
    let selfWrittenValue: any = SELF_WRITE_NONE

    const updateEditRow = () => {
      const dataIndex = props.column.dataIndex!
      const row = editableCtx.editRowsMap.value[props.rowKey!]
      selfWrittenValue = editValue.value
      if (row) {
        writeEditRowValue(row, dataIndex, editValue.value)
        return
      }
      const nextRow = { ...editRow.value }
      writeEditRowValue(nextRow, dataIndex, editValue.value)
      editableCtx.editRowsMap.value[props.rowKey!] = nextRow
    }

    const isSubmitting = ref(false)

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

    let inflightSubmit: Promise<boolean> | null = null
    let trailingSubmit: Promise<boolean> | null = null
    let queuedVersion: number | undefined

    const runSubmit = async (version?: number) => {
      isSubmitting.value = true
      try {
        const valid = await validateEdit(version)
        if (valid !== true) return false
        commitCurrentValue(editValue.value)
        return true
      } finally {
        isSubmitting.value = false
        inflightSubmit = null
      }
    }

    const submitEdit = (version?: number): Promise<boolean> => {
      const inflight = inflightSubmit
      if (inflight) {
        // A submission is already validating (e.g. an async rule). Collapse every follow-up
        // request into one trailing re-run for the latest value, so fast typing does not queue
        // a full submission (and remote validation) per keystroke.
        queuedVersion = version
        if (!trailingSubmit) {
          trailingSubmit = inflight.then(() => {
            trailingSubmit = null
            const latest = queuedVersion
            queuedVersion = undefined
            return submitEdit(latest)
          })
        }
        return trailingSubmit
      }
      const task = runSubmit(version)
      inflightSubmit = task
      return task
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
      const Component = editor.value.Component
      if (
        getComponentName(Component) === 'ASlider' &&
        typeof val === 'number' &&
        editValue.value !== val
      ) {
        editValue.value = val
      }

      const kind = getDateValueKind(Component)
      const resolvedVal = kind
        ? fromEditorDateValue(val, kind, editProps.value?.format)
        : extractChangeValue(Component, val)
      if (editValue.value !== resolvedVal) editValue.value = resolvedVal

      const valueSetter = config.value?.valueSetter
      if (valueSetter) {
        await valueSetter(cellParams.value)
        // valueSetter 内通过 updateValue 修改的值需同步到编辑缓存，
        // 否则 saveEdit / getEditData 仍会拿到旧值
        updateEditRow()
      } else {
        updateEditRow()
      }

      const changeHandler = editProps.value?.onChange ?? config.value?.onChange
      if (changeHandler) changeHandler(resolvedVal, ...args, cellParams.value)

      const version = ++validateVersion.value
      await submitEdit(version)
      if (version !== validateVersion.value) return
    }

    watch(
      () => get(editRow.value, props.column!.dataIndex!),
      (value) => {
        // 编辑器自身写入的值不再反向推导，避免 valueGetter 覆盖刚输入的值
        const isSelfWritten =
          selfWrittenValue !== SELF_WRITE_NONE && isEqual(selfWrittenValue, value)
        selfWrittenValue = SELF_WRITE_NONE
        if (isSelfWritten) return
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
      if (editableCtx.activeCellMode.value) validateVersion.value += 1
    }

    // 自定义编辑器可通过 expose 声明弹层 DOM 或打开状态；列级 popupSelector 兜底
    const getPopupOptions = (): EditablePopupOptions => {
      const instance = editorRef.value as any
      const popupElements =
        typeof instance?.getPopupElement === 'function' ? instance.getPopupElement() : undefined
      const isPopupOpen =
        typeof instance?.isPopupOpen === 'function' ? !!instance.isPopupOpen() : undefined
      return {
        popupElements,
        isPopupOpen,
        popupSelector: config.value?.popupSelector,
      }
    }

    const submitAndExit = async () => {
      if (!editableCtx.activeCellMode.value) return
      if (persistent.value) return
      const version = ++validateVersion.value
      const success = await submitEdit(version)
      if (!success) return
      if (version !== validateVersion.value) return
      if (editorDisposed) return
      editableCtx.exitCellEdit(props.rowKey!, props.column.columnKey!)
    }

    const handleFocusOut = (event: FocusEvent) => {
      if (!shouldExitOnFocusOut(event, editorContainerRef.value ?? null, getPopupOptions())) return
      void submitAndExit()
    }

    let stopOutsideClick: (() => void) | undefined

    onMounted(() => {
      // 行模式通过 defaultEditKeys / 受控 editKeys 初始进入编辑态时，编辑缓存尚未创建
      if (!editableCtx.editRowsMap.value[props.rowKey!]) {
        editableCtx.editRowsMap.value[props.rowKey!] = isRowEdit.value
          ? cloneDeep(props.item)
          : { ...props.item }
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
        submitEdit,
        submitting: isSubmitting,
      })
      if (config.value?.request && !(config.value.dependencies ?? []).length) {
        requestOptions(editRow.value)
      }
      // 仅用户激活（startEdit 写入 editCellKeys）的单元格才自动聚焦；
      // keepEdit / editMode: 'always' 常驻单元格随页面挂载时不抢占焦点，
      // 否则浏览器会把视口外的输入框滚动进视口，导致页面加载即跳位
      if (
        editableCtx.activeCellMode.value &&
        editableCtx.isEditing(props.rowKey!, props.column.columnKey!)
      ) {
        focusEditor()
      }
      // 点击编辑容器及弹出层之外的任意区域都提交并退出，覆盖 Switch / CheckboxGroup /
      // RadioGroup 等无法可靠聚焦的控件，以及 relatedTarget 为空的页面空白点击
      stopOutsideClick = onClickOutside(editorContainerRef, () => void submitAndExit(), {
        ignore: (event) =>
          !editableCtx.activeCellMode.value ||
          persistent.value ||
          isEventInsideEditorPopup(event, editorContainerRef.value ?? null, getPopupOptions()),
      })
    })

    onUnmounted(() => {
      editorDisposed = true
      stopOutsideClick?.()
      config.value?.onEdited?.(cellParams.value)
    })

    return () => {
      const Component = editor.value.Component
      const groupDisabled =
        loading.value && ['checkboxGroup', 'radioGroup'].includes(editor.value.fieldType as string)
          ? { disabled: true }
          : {}

      const errorTriangle =
        !isInlineError.value && errorMessage.value ? (
          <Tooltip
            color={errorLevel.value === 'warning' ? 'orange' : 'red'}
            title={errorMessage.value}
            placement="topLeft"
            overlayClassName={`${props.prefixCls}-cell-error-tooltip ${props.prefixCls}-cell-error-tooltip-${errorLevel.value}`}
          >
            <span
              class={`${props.prefixCls}-cell-error-triangle ${props.prefixCls}-cell-error-triangle-${errorLevel.value}`}
            />
          </Tooltip>
        ) : null

      const editorNode = (
        <div
          ref={editorContainerRef}
          onFocusin={handleFocusIn}
          onFocusout={handleFocusOut}
          data-cell-auto={autoHeight.value ? 'true' : undefined}
          class={{
            [`${props.prefixCls}-cell-inner`]: true,
            [`${props.prefixCls}-cell-editing`]: true,
            [`${props.prefixCls}-cell-editing-auto-height`]: autoHeight.value,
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
              editor.value.isCustom,
            )}
            onChange={onEditChange}
            {...componentProps.value}
            options={options.value}
            loading={loading.value}
            {...groupDisabled}
            status={errorMessage.value ? errorLevel.value : undefined}
          />
          {isInlineError.value && errorMessage.value ? (
            <span
              class={`${props.prefixCls}-cell-error-inline ${props.prefixCls}-cell-error-inline-${errorLevel.value}`}
              title={errorMessage.value}
            >
              {errorMessage.value}
            </span>
          ) : null}
        </div>
      )

      const measuredEditorNode = autoHeight.value
        ? withDirectives(editorNode, [
            [
              cellResize,
              { resizeObserver: props.resizeObserver, calMaxHeight: props.calMaxHeight },
            ],
          ])
        : editorNode

      return (
        <div
          {...cellProps.value}
          class={cellClass.value}
          tabindex="-1"
          role="cell"
          data-cell-key={cellKey.value}
          data-column-key={columnKey.value}
        >
          {measuredEditorNode}
        </div>
      )
    }
  },
})
