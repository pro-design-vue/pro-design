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
import type { EditableChange, EditableMode, EditableTrigger } from '../utils/editable'

import { computed, inject, provide, ref, shallowRef, triggerRef, watch } from 'vue'
import { cloneDeep } from '@pro-design-vue/utils'
import { getTableEditable } from '../utils/editable'
import { getCellKey } from '../utils/util'

export interface EditableContextProps {
  enabled: ComputedRef<boolean>
  mode: ComputedRef<EditableMode>
  trigger: ComputedRef<EditableTrigger>
  editCellKeys: Ref<string[]>
  editKeys: Ref<Key[]>
  editRowsMap: ShallowRef<Record<Key, Record<string, any>>>
  openEditor: (cellKey: string) => void
  closeEditor: (cellKey: string) => void
  setEditingCell: (cell: TableEditingCell, isEdit: boolean) => void
  isEditing: (rowKey: Key, columnKey?: Key) => boolean
  startEdit: (rowKey: Key, columnKey?: Key) => boolean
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
  }: {
    rawData: ShallowRef<DefaultRecordType[]>
    allColumns: Ref<Array<{ editable?: unknown }>>
    getRowKey: ComputedRef<GetRowKey>
    getIndexsByKey: (key: Key) => number[]
    getRecordByKey: (key: Key) => DefaultRecordType
  },
) => {
  const config = computed(() => getTableEditable(props.editable))
  const enabled = computed(
    () => !!props.editable || allColumns.value.some((column) => !!column.editable),
  )
  const mode = computed<EditableMode>(() => config.value?.mode ?? 'cell')
  const trigger = computed<EditableTrigger>(() => config.value?.trigger ?? 'click')
  const isRowEdit = computed(() => mode.value === 'row')

  const editCellKeys = shallowRef<string[]>([])
  const editKeys = shallowRef<Key[]>([
    ...(config.value?.editKeys ?? config.value?.defaultEditKeys ?? []),
  ])
  const editRowsMap = shallowRef<Record<Key, Record<string, any>>>({})
  const editingCells = ref<Record<string, TableEditingCell>>({})

  watch(
    () => props.editable,
    () => {
      editKeys.value = [...(config.value?.editKeys ?? config.value?.defaultEditKeys ?? [])]
      editCellKeys.value = []
      editRowsMap.value = {}
      editingCells.value = {}
    },
  )

  const emitKeysChange = () => config.value?.onChange?.(editKeys.value)
  const isEditing = (rowKey: Key, columnKey?: Key) => {
    if (columnKey !== undefined) {
      return editCellKeys.value.includes(getCellKey(rowKey, columnKey))
    }
    return editKeys.value.includes(rowKey)
  }

  const openEditor = (cellKey: string) => {
    if (!editCellKeys.value.includes(cellKey)) {
      editCellKeys.value = [...editCellKeys.value, cellKey]
    }
  }

  const closeEditor = (cellKey: string) => {
    editCellKeys.value = editCellKeys.value.filter((key) => key !== cellKey)
    delete editingCells.value[cellKey]
  }

  const setEditingCell = (cell: TableEditingCell, isEdit: boolean) => {
    const cellKey = getCellKey(cell.rowKey, cell.columnKey)
    if (isEdit) {
      editingCells.value[cellKey] = cell
    } else {
      delete editingCells.value[cellKey]
    }
  }

  const getErrorListMapByErrors = (errors: ErrorListObjectType[]): TableErrorListMap => {
    const errorMap: TableErrorListMap = {}
    errors.forEach(({ rowKey, columnKey, errorList }) => {
      const key = [rowKey, columnKey].join('__')
      if (errorList?.length) {
        errorMap[key] = errorList
      } else {
        delete errorMap[key]
      }
    })
    return errorMap
  }

  const validateCells = async (rowKey?: Key): Promise<TablePromiseErrorData> => {
    const cellKeys = Object.keys(editingCells.value).filter((key) =>
      rowKey === undefined ? true : key.startsWith(`${rowKey}_`),
    )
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
    return {
      errors: errors.filter((item) => item.errorList?.length),
      errorMap: getErrorListMapByErrors(errors),
    }
  }

  const validateEdit = async (rowKey?: Key): Promise<TablePromiseErrorData> => {
    const result = await validateCells(rowKey)
    config.value?.onValidate?.(result)
    return result
  }

  const getAffectedRowKeys = (rowKey?: Key): Key[] => {
    if (rowKey !== undefined) return [rowKey]
    const keys = new Set<Key>(editKeys.value)
    Object.values(editingCells.value).forEach((cell) => keys.add(cell.rowKey))
    return [...keys]
  }

  const getEditData = (rowKey?: Key): EditableChange[] => {
    const keys = getAffectedRowKeys(rowKey)
    const changes: EditableChange[] = []
    keys.forEach((key) => {
      const editRow = editRowsMap.value[key]
      if (!editRow) return
      const originRecord = getRecordByKey(key)
      Object.keys(editRow).forEach((dataIndex) => {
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

  const updateRowData = (rowKey: Key) => {
    const editRow = editRowsMap.value[rowKey]
    if (!editRow) return
    const indexs = getIndexsByKey(rowKey)
    if (indexs.length === 1) {
      rawData.value.splice(indexs[0]!, 1, editRow)
    } else if (indexs.length > 1) {
      let current = rawData.value
      for (let i = 0; i < indexs.length - 1; i++) {
        const index = indexs[i]!
        if (i === indexs.length - 2) {
          current[index] = editRow
          break
        }
        current = (current[index]?.children ?? []) as DefaultRecordType[]
      }
    }
    triggerRef(rawData)
  }

  const stopEdit = (rowKey: Key, columnKey?: Key) => {
    if (columnKey !== undefined) {
      closeEditor(getCellKey(rowKey, columnKey))
      return true
    }
    const wasRowEditing = editKeys.value.includes(rowKey)
    if (wasRowEditing) {
      editKeys.value = editKeys.value.filter((key) => key !== rowKey)
    }
    const cellKeys = Object.keys(editingCells.value).filter(
      (cellKey) => editingCells.value[cellKey]!.rowKey === rowKey,
    )
    cellKeys.forEach(closeEditor)
    const hasEditRow = editRowsMap.value[rowKey] !== undefined
    if (hasEditRow) {
      delete editRowsMap.value[rowKey]
      triggerRef(editRowsMap)
    }
    if (!wasRowEditing && !cellKeys.length && !hasEditRow) return false
    if (wasRowEditing) {
      config.value?.onCancel?.(editKeys.value)
      emitKeysChange()
    }
    return true
  }

  const startEdit = (rowKey: Key, columnKey?: Key) => {
    if (!enabled.value) return false
    if (columnKey !== undefined) {
      openEditor(getCellKey(rowKey, columnKey))
      return true
    }
    if (isRowEdit.value && !editKeys.value.includes(rowKey)) {
      editKeys.value = [...editKeys.value, rowKey]
      editRowsMap.value[rowKey] = cloneDeep(getRecordByKey(rowKey))
      triggerRef(editRowsMap)
      emitKeysChange()
    }
    return true
  }

  const saveEdit = async (rowKey?: Key) => {
    if (!enabled.value) return false
    const result = await validateEdit(rowKey)
    if (result.errors.length) return false
    const keys = getAffectedRowKeys(rowKey)
    if (!keys.length) return false
    const changes = getEditData(rowKey)
    const saveResult = await config.value?.onSave?.(changes)
    if (
      saveResult === false ||
      (saveResult &&
        typeof saveResult === 'object' &&
        (saveResult as { success?: boolean }).success === false)
    ) {
      return false
    }
    if (config.value?.applyOnSave !== false) {
      keys.forEach(updateRowData)
    }
    keys.forEach((key) => stopEdit(key))
    return true
  }

  const clearEdit = () => {
    editCellKeys.value = []
    editKeys.value = []
    editRowsMap.value = {}
    editingCells.value = {}
    emitKeysChange()
  }

  const addEditRow = (record: DefaultRecordType, position: 'top' | 'bottom' = 'bottom') => {
    const rowKey = getRowKey.value(record, -1)
    if (rowKey === undefined || rowKey === null) return false
    if (position === 'top') rawData.value.unshift(record)
    else rawData.value.push(record)
    triggerRef(rawData)
    startEdit(rowKey)
    return true
  }

  provide(EditableKey, {
    enabled,
    mode,
    trigger,
    editCellKeys,
    editKeys,
    editRowsMap,
    openEditor,
    closeEditor,
    setEditingCell,
    isEditing,
    startEdit,
  })

  return {
    enabled,
    mode,
    isRowEdit,
    editCellKeys,
    editKeys,
    editRowsMap,
    openEditor,
    closeEditor,
    setEditingCell,
    isEditing,
    startEdit,
    stopEdit,
    saveEdit,
    validateEdit,
    getEditData,
    clearEdit,
    addEditRow,
  }
}

export const useInjectEditable = () => {
  return inject(EditableKey, {
    enabled: computed(() => false),
    mode: computed<EditableMode>(() => 'cell'),
    trigger: computed<EditableTrigger>(() => 'click'),
    editCellKeys: shallowRef<string[]>([]),
    editKeys: shallowRef<Key[]>([]),
    editRowsMap: shallowRef<Record<Key, Record<string, any>>>({}),
    openEditor: () => {},
    closeEditor: () => {},
    setEditingCell: () => {},
    isEditing: () => false,
    startEdit: () => false,
  })
}
