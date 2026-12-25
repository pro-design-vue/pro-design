import type { ComputedRef, InjectionKey, Ref, ShallowRef } from 'vue'
import type {
  DefaultRecordType,
  ErrorListObjectType,
  GetRowKey,
  Key,
  ProTableProps,
  TableEditingCell,
  TableErrorListMap,
  TablePromiseErrorData,
} from '../components/interface'
import type {
  EditErrorDisplay,
  EditableChange,
  EditableEditMode,
  EditableMode,
  EditableSaveError,
  EditableTrigger,
  EditableValidateScope,
} from '../utils/editableCore'

import { computed, inject, nextTick, provide, reactive, shallowRef, triggerRef, watch } from 'vue'
import { message } from 'ant-design-vue'
import { cloneDeep, get, isEqual, set } from '@pro-design-vue/utils'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import {
  collectOtherEditingCells,
  getTableEditable,
  hasEditableColumn,
  insertRecord,
  matchesValidateScope,
} from '../utils/editableCore'
import { getCellKey } from '../utils/util'

function deleteEditValue(
  target: Record<string, any>,
  dataIndex: string | number | readonly (string | number)[],
): void {
  const keys = Array.isArray(dataIndex) ? dataIndex : String(dataIndex).split('.')
  let current: any = target
  for (let i = 0; i < keys.length - 1; i += 1) {
    current = current?.[keys[i]!]
    if (!current || typeof current !== 'object') return
  }
  delete current[keys[keys.length - 1]!]
}

export interface EditableContextProps {
  enabled: ComputedRef<boolean>
  mode: ComputedRef<EditableMode>
  editMode: ComputedRef<EditableEditMode>
  trigger: ComputedRef<EditableTrigger>
  editCellKeys: Ref<string[]>
  editKeys: Ref<Key[]>
  editRowsMap: ShallowRef<Record<Key, Record<string, any>>>
  errorDisplay: ComputedRef<EditErrorDisplay>
  activeErrorCellKey: Ref<string | undefined>
  setActiveErrorCell: (cellKey?: string) => void
  clearValidateToken: Ref<number>
  clearValidateScope: Ref<EditableValidateScope | undefined>
  commitCellEdit: (
    rowKey: Key,
    dataIndex: string | number | readonly (string | number)[],
    value: any,
  ) => void
  openEditor: (cellKey: string) => void
  closeEditor: (cellKey: string) => void
  setEditingCell: (cell: TableEditingCell, isEdit?: boolean) => void
  updateCellPersistent: (rowKey: Key, columnKey: Key, persistent: boolean) => void
  isEditing: (rowKey: Key, columnKey?: Key) => boolean
  startEdit: (rowKey: Key, columnKey?: Key) => boolean
  activeCellMode: ComputedRef<boolean>
  exitCellEdit: (rowKey: Key, columnKey: Key) => void
}

const EditableKey: InjectionKey<EditableContextProps> = Symbol('editable-table')

export const useProvideEditable = (
  props: ProTableProps,
  {
    rawData,
    allColumns,
    getRowKey,
    getIndexsByKey,
    getRecordByKey,
    emitDataSourceChange,
  }: {
    rawData: ShallowRef<DefaultRecordType[]>
    allColumns: Ref<Array<{ editable?: unknown }>>
    rootRef?: Ref<HTMLDivElement | undefined>
    getRowKey: ComputedRef<GetRowKey>
    getIndexsByKey: (key: Key) => number[]
    getRecordByKey: (key: Key) => DefaultRecordType
    emitDataSourceChange: (data: DefaultRecordType[]) => void
  },
) => {
  const config = computed(() => getTableEditable(props.editable))
  const { table: globalTableConfig } = useProConfigInject()
  // 合并规则：实例 editable.editErrorDisplay > 全局 table.editErrorDisplay > 'tooltip'
  const errorDisplay = computed<EditErrorDisplay>(
    () => config.value?.editErrorDisplay ?? globalTableConfig?.value?.editErrorDisplay ?? 'tooltip',
  )
  const activeErrorCellKey = shallowRef<string>()
  const setActiveErrorCell = (cellKey?: string) => {
    activeErrorCellKey.value = cellKey
  }
  const clearValidateToken = shallowRef(0)
  const clearValidateScope = shallowRef<EditableValidateScope | undefined>(undefined)
  // 列分组（children）内的列开启 editable 时同样启用编辑能力
  const enabled = computed(
    () => !!props.editable || allColumns.value.some((column) => hasEditableColumn(column)),
  )
  const mode = computed<EditableMode>(() => config.value?.mode ?? 'cell')
  const editMode = computed<EditableEditMode>(() => config.value?.editMode ?? 'active')
  const trigger = computed<EditableTrigger>(() => config.value?.trigger ?? 'click')
  const isRowEdit = computed(() => mode.value === 'row')
  // editMode:'active'（默认）即单单元格激活模式；'always' 为全表常驻编辑
  const activeCellMode = computed(
    () => !isRowEdit.value && (config.value?.editMode ?? 'active') === 'active',
  )

  const editCellKeys = shallowRef<string[]>([])
  const savingRowKeys = shallowRef<Key[]>([])
  const editKeys = shallowRef<Key[]>([
    ...(config.value?.editKeys ?? config.value?.defaultEditKeys ?? []),
  ])
  const editRowsMap = shallowRef<Record<Key, Record<string, any>>>(reactive({}))
  const editingCells = shallowRef<Record<string, TableEditingCell>>({})
  const activeCellToken = shallowRef(0)

  const editCellKeySet = shallowRef(new Set<string>())
  const editKeySet = shallowRef(new Set<Key>(editKeys.value))

  const syncEditKeySets = () => {
    editCellKeySet.value = new Set(editCellKeys.value)
    editKeySet.value = new Set(editKeys.value)
  }

  const emitKeysChange = () => config.value?.onChange?.(editKeys.value)

  const isEditing = (rowKey: Key, columnKey?: Key) => {
    if (columnKey !== undefined) {
      return editCellKeySet.value.has(getCellKey(rowKey, columnKey))
    }
    return editKeySet.value.has(rowKey)
  }

  const openEditor = (cellKey: string) => {
    if (!editCellKeySet.value.has(cellKey)) {
      editCellKeys.value = [...editCellKeys.value, cellKey]
      syncEditKeySets()
    }
  }

  const closeEditor = (cellKey: string) => {
    editCellKeys.value = editCellKeys.value.filter((key) => key !== cellKey)
    syncEditKeySets()
    if (activeErrorCellKey.value === cellKey) {
      activeErrorCellKey.value = undefined
    }
    if (editingCells.value[cellKey] && !editingCells.value[cellKey]!.persistent) {
      delete editingCells.value[cellKey]
      triggerRef(editingCells)
    }
  }

  const exitCellEdit = (rowKey: Key, columnKey: Key) => {
    const cellKey = getCellKey(rowKey, columnKey)
    if (editingCells.value[cellKey]?.persistent) return
    closeEditor(cellKey)
    if (editingCells.value[cellKey]) {
      delete editingCells.value[cellKey]
      triggerRef(editingCells)
    }
  }

  const setEditingCell = (cell: TableEditingCell) => {
    const cellKey = getCellKey(cell.rowKey, cell.columnKey)
    editingCells.value[cellKey] = cell
    triggerRef(editingCells)
  }

  const updateCellPersistent = (rowKey: Key, columnKey: Key, persistent: boolean) => {
    const cellKey = getCellKey(rowKey, columnKey)
    const cell = editingCells.value[cellKey]
    if (!cell || cell.persistent === persistent) return
    cell.persistent = persistent
    triggerRef(editingCells)
  }

  const getErrorListMapByErrors = (errors: ErrorListObjectType[]): TableErrorListMap => {
    const errorMap: TableErrorListMap = {}
    errors.forEach(({ rowKey, columnKey, errorList }) => {
      const key = getCellKey(rowKey!, columnKey!)
      if (errorList?.length) {
        errorMap[key] = errorList
      } else {
        delete errorMap[key]
      }
    })
    return errorMap
  }

  const validateCells = async (scope?: EditableValidateScope): Promise<TablePromiseErrorData> => {
    const cellKeys = Object.keys(editingCells.value).filter((cellKey) => {
      const cell = editingCells.value[cellKey]!
      return matchesValidateScope(scope, {
        rowKey: cell.rowKey,
        columnKey: cell.columnKey,
      })
    })
    const errors = await Promise.all(
      cellKeys.map(async (cellKey) => {
        const cell = editingCells.value[cellKey]!
        const result = await cell.validateEdit()
        return {
          ...cell,
          errorList: result === true ? [] : result,
        } as ErrorListObjectType
      }),
    )
    const errorList = errors.filter((item) => item.errorList?.length)
    return {
      errors: errorList,
      errorMap: getErrorListMapByErrors(errors),
    }
  }

  const validateEdit = async (scope?: EditableValidateScope): Promise<TablePromiseErrorData> => {
    const result = await validateCells(scope)
    config.value?.onValidate?.(result)
    return result
  }

  const validateAll = () => validateEdit()

  const clearValidate = (scope?: EditableValidateScope) => {
    clearValidateScope.value = scope
    clearValidateToken.value += 1

    const activeKey = activeErrorCellKey.value
    const activeCell = activeKey ? editingCells.value[activeKey] : undefined
    if (
      activeKey &&
      (!activeCell ||
        matchesValidateScope(scope, {
          rowKey: activeCell.rowKey,
          columnKey: activeCell.columnKey,
        }))
    ) {
      activeErrorCellKey.value = undefined
    }
  }

  const getAffectedRowKeys = (rowKey?: Key): Key[] => {
    if (rowKey !== undefined) return [rowKey]
    const keys = new Set<Key>(editKeys.value)
    Object.values(editingCells.value).forEach((cell) => keys.add(cell.rowKey))
    return [...keys]
  }

  const getFirstErrorKey = (errors: ErrorListObjectType[]): string | undefined => {
    const first = errors[0]
    return first ? getCellKey(first.rowKey!, first.columnKey!) : undefined
  }

  const getEditData = (rowKey?: Key, changedOnly = false): EditableChange[] => {
    const keys = getAffectedRowKeys(rowKey)
    const changes: EditableChange[] = []
    keys.forEach((key) => {
      const editRow = editRowsMap.value[key]
      if (!editRow) return
      const originRecord = getRecordByKey(key)
      Object.keys(editRow).forEach((dataIndex) => {
        if (changedOnly && isEqual(editRow[dataIndex], originRecord?.[dataIndex])) return
        changes.push({
          rowKey: key,
          columnKey: dataIndex,
          value: editRow[dataIndex],
          record: editRow,
          originRecord,
        })
      })
    })
    return changes
  }

  const updateRowData = (rowKey: Key, nextRow?: DefaultRecordType) => {
    const editRow = nextRow ?? editRowsMap.value[rowKey]
    if (!editRow) return
    const indexs = getIndexsByKey(rowKey)
    // 必须替换数组引用：过滤/排序/分页链路依赖 computed，原地 splice 不会触发下游刷新。
    const nextData = [...rawData.value]
    if (!indexs || !indexs.length) {
      nextData.push(editRow)
    } else if (indexs.length === 1) {
      nextData[indexs[0]!] = editRow
    } else {
      let current = nextData
      for (let i = 0; i < indexs.length - 1; i += 1) {
        const index = indexs[i]!
        if (i === indexs.length - 2) {
          current[index] = editRow
          break
        }
        const parent = { ...current[index]! }
        parent.children = [...((parent.children ?? []) as DefaultRecordType[])]
        current[index] = parent
        current = parent.children as DefaultRecordType[]
      }
    }
    rawData.value = nextData
    triggerRef(rawData)
  }

  const finishEdit = (rowKey: Key, columnKey?: Key) => {
    if (columnKey !== undefined) {
      closeEditor(getCellKey(rowKey, columnKey))
      return
    }
    editKeys.value = editKeys.value.filter((key) => key !== rowKey)
    syncEditKeySets()
    const cellKeys = Object.keys(editingCells.value).filter(
      (cellKey) => editingCells.value[cellKey]!.rowKey === rowKey,
    )
    cellKeys.forEach(closeEditor)
    delete editRowsMap.value[rowKey]
    emitKeysChange()
  }

  const commitCellEdit = (
    rowKey: Key,
    dataIndex: string | number | readonly (string | number)[],
    value: any,
  ) => {
    const originRecord = getRecordByKey(rowKey)
    if (!originRecord) return
    const originValue = get(originRecord, dataIndex as string)
    if (isEqual(originValue, value)) return
    const nextRow = cloneDeep(originRecord)
    set(nextRow, dataIndex as string, value)
    updateRowData(rowKey, nextRow)
    emitDataSourceChange(rawData.value)
  }

  const stopEdit = (rowKey: Key, columnKey?: Key) => {
    if (columnKey !== undefined) {
      const cell = editingCells.value[getCellKey(rowKey, columnKey)]
      closeEditor(getCellKey(rowKey, columnKey))
      const row = editRowsMap.value[rowKey]
      const dataIndex = cell?.column?.dataIndex
      if (!cell || !row || dataIndex === undefined) return true
      // cell 模式校验通过后会立即写回数据，退出编辑态时编辑缓存需与当前记录保持一致，
      // 否则后续 saveEdit 写回整行缓存时会用挂载时的旧值覆盖已提交的值
      const currentRecord = getRecordByKey(rowKey)
      const originValue = currentRecord
        ? get(currentRecord, dataIndex)
        : get(cell.originRecord, dataIndex)
      if (originValue === undefined) deleteEditValue(row, dataIndex)
      else set(row, dataIndex, originValue)
      if (Object.keys(row).length === 0) delete editRowsMap.value[rowKey]
      return true
    }
    const wasRowEditing = editKeys.value.includes(rowKey)
    if (wasRowEditing) {
      editKeys.value = editKeys.value.filter((key) => key !== rowKey)
      syncEditKeySets()
    }
    const cellKeys = Object.keys(editingCells.value).filter(
      (cellKey) => editingCells.value[cellKey]!.rowKey === rowKey,
    )
    cellKeys.forEach(closeEditor)
    const hasEditRow = editRowsMap.value[rowKey] !== undefined
    if (hasEditRow) {
      delete editRowsMap.value[rowKey]
    }
    if (!wasRowEditing && !cellKeys.length && !hasEditRow) return false
    if (wasRowEditing) {
      config.value?.onCancel?.(editKeys.value)
      emitKeysChange()
    }
    return true
  }

  const shouldBlockEdit = () =>
    isRowEdit.value && !!config.value?.onlyOne && editKeys.value.length > 0

  const rejectOnlyOne = () => {
    const keys = [...editKeys.value]
    if (config.value?.onOnlyOneReject) {
      config.value.onOnlyOneReject(keys)
    } else {
      message.warning('同一时间只能编辑一行')
    }
  }

  const startEdit = (rowKey: Key, columnKey?: Key) => {
    if (!enabled.value) return false
    if (columnKey !== undefined) {
      const cellKey = getCellKey(rowKey, columnKey)
      if (activeCellMode.value) {
        const token = ++activeCellToken.value
        collectOtherEditingCells(editingCells.value, cellKey, { excludePersistent: true }).forEach(
          (cell) => {
            if (cell.submitting?.value) return
            const submit = cell.submitEdit ?? (async () => (await cell.validateEdit()) === true)
            void submit()
              .then((success) => {
                if (token !== activeCellToken.value) return
                if (!success) return
                exitCellEdit(cell.rowKey, cell.columnKey)
              })
              .catch(() => {})
          },
        )
      }
      openEditor(cellKey)
      return true
    }
    if (isRowEdit.value && !editKeys.value.includes(rowKey)) {
      if (shouldBlockEdit()) {
        rejectOnlyOne()
        return false
      }
      editKeys.value = [...editKeys.value, rowKey]
      syncEditKeySets()
      if (!editRowsMap.value[rowKey]) {
        editRowsMap.value[rowKey] = cloneDeep(getRecordByKey(rowKey) ?? {})
      }
      emitKeysChange()
    }
    return true
  }

  const saveEdit = async (
    rowKey?: Key,
  ): Promise<[EditableSaveError | undefined, DefaultRecordType[]]> => {
    if (!enabled.value) return [undefined, rawData.value]

    const keys = getAffectedRowKeys(rowKey)
    if (keys.length) {
      savingRowKeys.value = [...new Set([...savingRowKeys.value, ...keys])]
    }
    try {
      const scope = rowKey === undefined ? undefined : { rowKey }
      const result = await validateEdit(scope)

      // 仅有 warning 级提示（type: 'warning'）时仍允许保存，仅 error 级错误阻断保存
      const blockingErrors = result.errors.filter((item) =>
        item.errorList.some((err) => err.type !== 'warning'),
      )
      if (blockingErrors.length) {
        return [
          {
            type: 'validate',
            errors: blockingErrors,
            errorMap: result.errorMap,
            firstErrorKey: getFirstErrorKey(blockingErrors),
          },
          rawData.value,
        ]
      }

      if (!keys.length) return [undefined, rawData.value]

      const changes = getEditData(rowKey, true)
      const changesByRow = new Map<Key, EditableChange[]>()
      changes.forEach((item) => {
        const rowChanges = changesByRow.get(item.rowKey) ?? []
        rowChanges.push(item)
        changesByRow.set(item.rowKey, rowChanges)
      })
      for (const rowChanges of changesByRow.values()) {
        const first = rowChanges[0]!
        const saveResult = await config.value?.onSave?.(first.record, rowChanges)
        if (
          saveResult === false ||
          (saveResult &&
            typeof saveResult === 'object' &&
            (saveResult as { success?: boolean }).success === false)
        ) {
          return [{ type: 'save', reason: saveResult }, rawData.value]
        }
      }

      keys.forEach((key) => updateRowData(key))
      keys.forEach((key) => finishEdit(key))
      emitDataSourceChange(rawData.value)
      return [undefined, rawData.value]
    } finally {
      if (keys.length) {
        savingRowKeys.value = savingRowKeys.value.filter((key) => !keys.includes(key))
      }
    }
  }

  const startEditRow = (rowKey: Key): boolean => {
    if (!isRowEdit.value) return false
    return startEdit(rowKey)
  }

  const stopEditRow = (rowKey: Key): boolean => {
    if (!isRowEdit.value) return false
    return stopEdit(rowKey)
  }

  const saveEditRow = async (
    rowKey: Key,
  ): Promise<[EditableSaveError | undefined, DefaultRecordType]> => {
    const currentRow = getRecordByKey(rowKey)
    if (!isRowEdit.value) return [undefined, (currentRow ?? {}) as DefaultRecordType]

    const [err] = await saveEdit(rowKey)
    const row = getRecordByKey(rowKey)
    if (!row) return [{ type: 'row', reason: 'not-found' }, {} as DefaultRecordType]
    return [err, row]
  }

  const clearEdit = () => {
    editCellKeys.value = []
    editKeys.value = []
    savingRowKeys.value = []
    editRowsMap.value = reactive({})
    editingCells.value = {}
    syncEditKeySets()
    triggerRef(editingCells)
    activeErrorCellKey.value = undefined
    clearValidateScope.value = undefined
    clearValidateToken.value += 1
    emitKeysChange()
  }

  const addEditRow = (record: DefaultRecordType, position: 'top' | 'bottom' = 'bottom') => {
    if (shouldBlockEdit()) {
      rejectOnlyOne()
      return false
    }
    const rowKey = getRowKey.value(record)
    if (rowKey === undefined || rowKey === null) return false

    const nextRecord = cloneDeep(record)
    editRowsMap.value[rowKey] = cloneDeep(record)
    rawData.value = insertRecord(rawData.value, nextRecord, position)
    triggerRef(rawData)
    emitDataSourceChange(rawData.value)
    void nextTick(() => startEdit(rowKey))
    return true
  }

  const removeEditRow = (rowKey: Key): boolean => {
    const indexs = getIndexsByKey(rowKey)
    if (!indexs || !indexs.length) return false

    // 必须替换数组引用：过滤/排序/分页链路依赖 computed，原地 splice 不会触发下游刷新
    const nextData = [...rawData.value]
    if (indexs.length === 1) {
      nextData.splice(indexs[0]!, 1)
    } else {
      let current = nextData
      for (let i = 0; i < indexs.length - 1; i += 1) {
        const index = indexs[i]!
        const parent = { ...current[index]! }
        parent.children = [...((parent.children ?? []) as DefaultRecordType[])]
        if (i === indexs.length - 2) {
          parent.children.splice(indexs[indexs.length - 1]!, 1)
          current[index] = parent
          break
        }
        current[index] = parent
        current = parent.children as DefaultRecordType[]
      }
    }

    delete editRowsMap.value[rowKey]
    finishEdit(rowKey)
    // 常驻编辑的单元格（editMode:'always' / keepEdit）不会随行关闭，需要随行一并注销，
    // 否则已删除的行仍会参与校验
    disposeRowEditors(rowKey)
    rawData.value = nextData
    triggerRef(rawData)
    emitDataSourceChange(rawData.value)
    return true
  }

  /** 关闭某一行的全部编辑器（含常驻编辑）并清理编辑缓存，不触发 onChange */
  const disposeRowEditors = (rowKey: Key) => {
    const cellKeys = Object.keys(editingCells.value).filter(
      (cellKey) => editingCells.value[cellKey]!.rowKey === rowKey,
    )
    cellKeys.forEach((cellKey) => {
      delete editingCells.value[cellKey]
    })
    if (cellKeys.length) {
      editCellKeys.value = editCellKeys.value.filter((key) => !cellKeys.includes(key))
      if (activeErrorCellKey.value && cellKeys.includes(activeErrorCellKey.value)) {
        activeErrorCellKey.value = undefined
      }
      triggerRef(editingCells)
    }
    syncEditKeySets()
    delete editRowsMap.value[rowKey]
  }

  // 受控 editKeys：外部增删编辑行时同步内部状态与编辑缓存
  watch(
    () => config.value?.editKeys,
    (keys) => {
      if (keys === undefined) return
      const nextKeys = [...keys]
      editKeys.value.filter((key) => !nextKeys.includes(key)).forEach(disposeRowEditors)
      if (isRowEdit.value) {
        nextKeys.forEach((key) => {
          if (editRowsMap.value[key] === undefined) {
            editRowsMap.value[key] = cloneDeep(getRecordByKey(key) ?? {})
          }
        })
      }
      if (!isEqual(nextKeys, editKeys.value)) {
        editKeys.value = nextKeys
        syncEditKeySets()
      }
    },
    { deep: true },
  )

  provide(EditableKey, {
    enabled,
    mode,
    editMode,
    trigger,
    editCellKeys,
    editKeys,
    editRowsMap,
    errorDisplay,
    activeErrorCellKey,
    setActiveErrorCell,
    clearValidateToken,
    clearValidateScope,
    commitCellEdit,
    openEditor,
    closeEditor,
    setEditingCell,
    updateCellPersistent,
    isEditing,
    startEdit,
    activeCellMode,
    exitCellEdit,
  })

  return {
    enabled,
    mode,
    editMode,
    isRowEdit,
    activeCellMode,
    exitCellEdit,
    editCellKeys,
    editKeys,
    savingRowKeys,
    editRowsMap,
    openEditor,
    closeEditor,
    setEditingCell,
    isEditing,
    startEdit,
    stopEdit,
    startEditRow,
    stopEditRow,
    saveEdit,
    saveEditRow,
    validateEdit,
    validateAll,
    clearValidate,
    getEditData,
    clearEdit,
    addEditRow,
    removeEditRow,
  }
}

function createDefaultEditableContext(): EditableContextProps {
  return {
    enabled: computed(() => false),
    mode: computed<EditableMode>(() => 'cell'),
    editMode: computed<EditableEditMode>(() => 'active'),
    trigger: computed<EditableTrigger>(() => 'click'),
    editCellKeys: shallowRef<string[]>([]),
    editKeys: shallowRef<Key[]>([]),
    editRowsMap: shallowRef<Record<Key, Record<string, any>>>(reactive({})),
    errorDisplay: computed<EditErrorDisplay>(() => 'tooltip'),
    activeErrorCellKey: shallowRef<string>(),
    setActiveErrorCell: () => {},
    clearValidateToken: shallowRef(0),
    clearValidateScope: shallowRef<EditableValidateScope | undefined>(undefined),
    commitCellEdit: () => {},
    openEditor: () => {},
    closeEditor: () => {},
    setEditingCell: () => {},
    updateCellPersistent: () => {},
    isEditing: () => false,
    startEdit: () => false,
    activeCellMode: computed(() => false),
    exitCellEdit: () => {},
  }
}

export const useInjectEditable = () => {
  return inject<EditableContextProps | null>(EditableKey, null) ?? createDefaultEditableContext()
}
