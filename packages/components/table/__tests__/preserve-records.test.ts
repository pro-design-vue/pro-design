import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, nextTick, ref, shallowRef, triggerRef } from 'vue'

import { pruneRecordMap } from '../src/utils/util'

interface Row {
  id: number
  name: string
}

const page = (start: number, size: number): Row[] =>
  Array.from({ length: size }, (_, i) => ({ id: start + i, name: `row-${start + i}` }))

/**
 * 复刻 Table.tsx 中跨分页选中的响应式结构：
 * shallowRef(Map) + triggerRef + selectedRows computed + pruneRecordMap
 */
function createSelectionStore() {
  const records = shallowRef(new Map<number, Row>())
  const dataSource = ref<Row[]>([])
  const selectedRowKeys = ref<number[]>([])

  const selectedRows = computed(() => selectedRowKeys.value.map((key) => records.value.get(key)))

  const prune = (extraData?: Row[]) => {
    const keepKeys = new Set<number>(selectedRowKeys.value)
    dataSource.value.forEach((row) => keepKeys.add(row.id))
    extraData?.forEach((row) => keepKeys.add(row.id))
    pruneRecordMap(records.value, keepKeys)
    triggerRef(records)
  }

  const applyPage = (rows: Row[]) => {
    dataSource.value = rows
    if (rows.length) {
      rows.forEach((row) => records.value.set(row.id, row))
      prune()
    } else {
      selectedRowKeys.value = []
      records.value.clear()
      triggerRef(records)
    }
  }

  const select = (keys: number[]) => {
    selectedRowKeys.value = keys
    prune()
  }

  return { records, dataSource, selectedRowKeys, selectedRows, applyPage, select, prune }
}

test('pruneRecordMap deletes only keys outside keepKeys', () => {
  const map = new Map([
    [1, 'a'],
    [2, 'b'],
    [3, 'c'],
  ])
  pruneRecordMap(map, new Set([2]))
  assert.deepEqual([...map.keys()], [2])
})

test('selected rows survive page changes, unselected rows are dropped', () => {
  const store = createSelectionStore()
  store.applyPage(page(1, 5))
  store.select([1, 2])

  store.applyPage(page(6, 5))
  // 保留：选中的 1、2 + 当前页 6~10
  assert.deepEqual(
    [...store.records.value.keys()].sort((a, b) => a - b),
    [1, 2, 6, 7, 8, 9, 10],
  )
  assert.deepEqual(
    store.selectedRows.value.map((row) => row?.id),
    [1, 2],
  )
  assert.equal(store.selectedRows.value[0]!.name, 'row-1')
})

test('deselecting a cross-page key drops its record', () => {
  const store = createSelectionStore()
  store.applyPage(page(1, 5))
  store.select([1, 2])
  store.applyPage(page(6, 5))

  store.select([2])
  assert.equal(store.records.value.has(1), false)
  assert.equal(store.records.value.has(2), true)
})

test('clearing selection keeps only the current page', () => {
  const store = createSelectionStore()
  store.applyPage(page(1, 5))
  store.select([1, 2])
  store.applyPage(page(6, 5))

  store.select([])
  assert.deepEqual(
    [...store.records.value.keys()].sort((a, b) => a - b),
    [6, 7, 8, 9, 10],
  )
})

test('empty data clears records and selection', () => {
  const store = createSelectionStore()
  store.applyPage(page(1, 5))
  store.select([1])
  store.applyPage([])
  assert.equal(store.records.value.size, 0)
  assert.deepEqual(store.selectedRowKeys.value, [])
})

test('records refreshed by a new page are visible to selectedRows', async () => {
  const store = createSelectionStore()
  store.applyPage(page(1, 5))
  store.select([1])
  const before = store.selectedRows.value[0]

  store.applyPage([{ id: 1, name: 'updated' }, ...page(2, 4)])
  await nextTick()
  assert.equal(store.selectedRows.value[0]!.name, 'updated')
  assert.notEqual(store.selectedRows.value[0], before)
})

test('externally provided rows (setRowSelected) are kept for controlled keys', () => {
  const store = createSelectionStore()
  store.applyPage(page(1, 5))
  // 模拟 setRowSelected(keys, rows)：外部补入从未出现在当前页的记录
  const external = [{ id: 999, name: 'external' }]
  external.forEach((row) => store.records.value.set(row.id, row))
  store.select([999])
  store.applyPage(page(6, 5))
  assert.equal(store.selectedRows.value[0]!.name, 'external')
})

test('memory stays bounded across many pages (selected + current page only)', () => {
  const store = createSelectionStore()
  const pageSize = 50
  const pages = 2000
  const selected: number[] = []
  for (let p = 0; p < pages; p++) {
    const rows = page(p * pageSize + 1, pageSize)
    store.applyPage(rows)
    // 每页选中第一行，模拟跨页累积选中
    selected.push(rows[0]!.id)
    store.select([...selected])
    // 期望值 = 选中 key ∪ 当前页 key（最新选中行与当前页重叠，需去重）
    const expectedKeys = new Set<number>([...selected, ...rows.map((row) => row.id)])
    assert.equal(store.records.value.size, expectedKeys.size)
  }
  // 10 万行流经后，Map 中只有 2000 选中 + 当前页去重后的 49 行
  assert.equal(store.records.value.size, pages + pageSize - 1)

  // 全部取消选中后只剩当前页
  store.select([])
  assert.equal(store.records.value.size, pageSize)
})

test('memory stays bounded when nothing is selected', () => {
  const store = createSelectionStore()
  const pageSize = 100
  for (let p = 0; p < 1000; p++) {
    store.applyPage(page(p * pageSize + 1, pageSize))
    assert.equal(store.records.value.size, pageSize)
  }
})
