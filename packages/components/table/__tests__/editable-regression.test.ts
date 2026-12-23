import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, nextTick, shallowRef, triggerRef } from 'vue'

import useCellProps from '../src/hooks/useCellProps'
import useKVMap from '../src/hooks/useKVMap'
import { shouldExitOnFocusOut } from '../src/utils/editable'

test('useKVMap exposes the latest row immediately after rawData is replaced', () => {
  const data = shallowRef<any[]>([{ id: 1, name: 'old' }])
  const childrenColumnName = computed(() => 'children')
  const getRowKey = computed(() => (record: any) => record.id)
  const { getRecordByKey } = useKVMap(data, childrenColumnName, getRowKey)

  data.value.splice(0, 1, { id: 1, name: 'new' })
  triggerRef(data)

  assert.equal(getRecordByKey(1).name, 'new')
})

test('useCellProps recomputes customRender when row editing state changes', async () => {
  const editingRowKeys = shallowRef<any[]>([])
  const editingCellKeys = shallowRef<string[]>([])
  const isEditing = (rowKey: any) => editingRowKeys.value.includes(rowKey)
  const column = {
    columnKey: 'action',
    dataIndex: 'name',
    columnIndex: 0,
    left: 0,
    customRender: ({ isEditing }: any) => (isEditing ? '保存' : '编辑'),
  }
  const columns = shallowRef([column] as any[])
  const rows = shallowRef([{ record: { id: 1, name: 'a' }, rowKey: 1, rowIndex: 0 }] as any[])
  const { allCellProps } = useCellProps({
    leftColumns: columns,
    rightColumns: shallowRef([] as any[]),
    visibleCenterColumns: shallowRef([] as any[]),
    allColumns: columns,
    data: rows,
    mergedRowHeights: shallowRef({}),
    startIndex: shallowRef(0),
    getColumnPosition: () => ({ width: 100, left: 0, minWidth: 0, maxWidth: 0 }),
    bodyWidth: shallowRef(100),
    leftWidth: shallowRef(100),
    centerWidth: shallowRef(0),
    getRowHeight: () => 40,
    customCell: shallowRef(undefined),
    startEdit: () => true,
    stopEdit: () => true,
    saveEdit: async () => [undefined, []],
    isEditing,
    editingRowKeys,
    editingCellKeys,
  } as any)

  assert.equal(allCellProps.value[1]!.action!.children, '编辑')

  editingRowKeys.value = [1]
  await nextTick()

  assert.equal(allCellProps.value[1]!.action!.children, '保存')
})

test('useCellProps recomputes customRender when row saving state changes', async () => {
  const editingRowKeys = shallowRef<any[]>([])
  const editingCellKeys = shallowRef<string[]>([])
  const savingRowKeys = shallowRef<any[]>([])
  const column = {
    columnKey: 'action',
    dataIndex: 'name',
    columnIndex: 0,
    left: 0,
    customRender: ({ saving }: any) => (saving ? '保存中' : '保存'),
  }
  const columns = shallowRef([column] as any[])
  const rows = shallowRef([{ record: { id: 1, name: 'a' }, rowKey: 1, rowIndex: 0 }] as any[])
  const { allCellProps } = useCellProps({
    leftColumns: columns,
    rightColumns: shallowRef([] as any[]),
    visibleCenterColumns: shallowRef([] as any[]),
    allColumns: columns,
    data: rows,
    mergedRowHeights: shallowRef({}),
    startIndex: shallowRef(0),
    getColumnPosition: () => ({ width: 100, left: 0, minWidth: 0, maxWidth: 0 }),
    bodyWidth: shallowRef(100),
    leftWidth: shallowRef(100),
    centerWidth: shallowRef(0),
    getRowHeight: () => 40,
    customCell: shallowRef(undefined),
    startEdit: () => true,
    stopEdit: () => true,
    saveEdit: async () => [undefined, []],
    isEditing: () => false,
    editingRowKeys,
    editingCellKeys,
    savingRowKeys,
  } as any)

  assert.equal(allCellProps.value[1]!.action!.children, '保存')

  savingRowKeys.value = [1]
  await nextTick()

  assert.equal(allCellProps.value[1]!.action!.children, '保存中')
})

test('focusout exits only when focus moves to a real outside target', () => {
  const innerTarget = { nodeType: 1, matches: () => false, parentElement: null }
  const outsideTarget = { nodeType: 1, matches: () => false, parentElement: null }
  const container: any = { contains: (target: any) => target === innerTarget }
  const ancestorTarget = {
    nodeType: 1,
    matches: () => false,
    parentElement: null,
    contains: (node: any) => node === container,
  }
  const withTarget = (relatedTarget: any) => ({ relatedTarget }) as FocusEvent

  // relatedTarget 为空时交由文档级外部点击判定，避免控件内部失焦误退出
  assert.equal(shouldExitOnFocusOut(withTarget(null), container as any), false)
  assert.equal(shouldExitOnFocusOut(withTarget(innerTarget), container as any), false)
  assert.equal(shouldExitOnFocusOut(withTarget(ancestorTarget), container as any), false)
  assert.equal(shouldExitOnFocusOut(withTarget(outsideTarget), container as any), true)
  // 弹层打开期间不退出
  assert.equal(
    shouldExitOnFocusOut(withTarget(outsideTarget), container as any, { isPopupOpen: true }),
    false,
  )
})
