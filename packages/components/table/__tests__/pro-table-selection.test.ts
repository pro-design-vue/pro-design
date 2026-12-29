import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, nextTick, ref } from 'vue'

import { useProTableSelection } from '../src/hooks/pro/useProTableSelection'

const createOptions = (props: any, rows: any[]) => ({
  props: { rowSelection: {}, ...props },
  dataSource: ref(rows),
  getRowKey: computed(() => (row: any) => row.id),
})

test('initial selectedRowKeys resolve to selectedRows on first render', () => {
  const rows = [
    { id: 1, name: '张三' },
    { id: 2, name: '李四' },
  ]
  const { selectedRows } = useProTableSelection(createOptions({ selectedRowKeys: [1, 2] }, rows))
  assert.deepEqual(
    selectedRows.value?.map((row) => row?.name),
    ['张三', '李四'],
  )
})

test('defaultSelectedRowKeys resolve to selectedRows on first render', () => {
  const rows = [
    { id: 1, name: '张三' },
    { id: 2, name: '李四' },
  ]
  const { selectedRows } = useProTableSelection(
    createOptions({ rowSelection: { defaultSelectedRowKeys: [2] } }, rows),
  )
  assert.deepEqual(
    selectedRows.value?.map((row) => row?.name),
    ['李四'],
  )
})

test('selectedRows never contains undefined for keys missing from the cache', () => {
  const rows = [{ id: 1, name: '张三' }]
  const { selectedRows } = useProTableSelection(createOptions({ selectedRowKeys: [1, 999] }, rows))
  assert.deepEqual(
    selectedRows.value?.map((row) => row?.name),
    ['张三'],
  )
})

test('selected rows survive a data source page switch', async () => {
  const options = createOptions({ selectedRowKeys: [1] }, [
    { id: 1, name: '张三' },
    { id: 2, name: '李四' },
  ])
  const { selectedRows } = useProTableSelection(options)
  assert.deepEqual(
    selectedRows.value?.map((row) => row?.name),
    ['张三'],
  )

  options.dataSource.value = [{ id: 3, name: '王五' }]
  await nextTick()
  assert.deepEqual(
    selectedRows.value?.map((row) => row?.name),
    ['张三'],
  )
})

test('setSelectedRowKeys with external rows and cleanSelected releases the extra cache', async () => {
  const options = createOptions({}, [{ id: 1, name: '张三' }])
  const { selectedRows, setSelectedRowKeys, onCleanSelected, preserveRecordsRef } =
    useProTableSelection(options)

  setSelectedRowKeys([9], [{ id: 9, name: '跨页行' }])
  await nextTick()
  assert.deepEqual(
    selectedRows.value?.map((row) => row?.name),
    ['跨页行'],
  )
  assert.equal(preserveRecordsRef.value.has(9), true)

  onCleanSelected()
  await nextTick()
  assert.equal(preserveRecordsRef.value.has(9), false)
})

test('onDataSourceChange refreshes cached rows', () => {
  const options = createOptions({ selectedRowKeys: [1] }, [{ id: 1, name: '张三' }])
  const { selectedRows, onDataSourceChange } = useProTableSelection(options)
  onDataSourceChange([{ id: 1, name: '张三（更新）' }])
  assert.deepEqual(
    selectedRows.value?.map((row) => row?.name),
    ['张三（更新）'],
  )
})
