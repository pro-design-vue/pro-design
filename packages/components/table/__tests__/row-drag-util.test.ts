import assert from 'node:assert/strict'
import test from 'node:test'

import { addNestItemData, deleteNestItemData } from '../src/utils/util'

function buildRows() {
  return [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]
}

test('row drag DOWN: moving an item after a target that is before it does not duplicate keys', () => {
  const rawData = buildRows()

  const fromIndexs = [3]
  const preTargetInfo = { indexs: [1] } as { indexs: number[] }
  const rawRecord = rawData[3]
  const childrenColumnName = 'children'

  deleteNestItemData(rawData, fromIndexs, childrenColumnName)
  addNestItemData(rawData, preTargetInfo.indexs, childrenColumnName, rawRecord)

  const ids = rawData.map((item) => item.id)
  assert.deepEqual(ids, [1, 2, 4, 3])
})

test('row drag DOWN: moving an item after a target that is after it keeps correct order', () => {
  const rawData = buildRows()

  const fromIndexs = [0]
  const preTargetInfo = { indexs: [2] } as { indexs: number[] }
  const rawRecord = rawData[0]
  const childrenColumnName = 'children'

  const fromIndex = fromIndexs[0]!
  const targetIndex = preTargetInfo.indexs[0]!
  deleteNestItemData(rawData, fromIndexs, childrenColumnName)
  addNestItemData(
    rawData,
    [fromIndex < targetIndex ? targetIndex - 1 : targetIndex],
    childrenColumnName,
    rawRecord,
  )

  const ids = rawData.map((item) => item.id)
  assert.deepEqual(ids, [2, 3, 1, 4])
})

test('row drag UP: moving an item before a target keeps correct order', () => {
  const rawData = buildRows()

  const fromIndexs = [2]
  const preTargetInfo = { indexs: [0] } as { indexs: number[] }
  const rawRecord = rawData[2]
  const childrenColumnName = 'children'

  deleteNestItemData(rawData, fromIndexs, childrenColumnName)
  addNestItemData(rawData, preTargetInfo.indexs, childrenColumnName, rawRecord)

  const ids = rawData.map((item) => item.id)
  assert.deepEqual(ids, [1, 3, 2, 4])
})

test('row drag UP: moving an earlier item before a target adjusts insertion index', () => {
  const rawData = buildRows()

  const fromIndexs = [0]
  const preTargetInfo = { indexs: [1] } as { indexs: number[] }
  const rawRecord = rawData[0]
  const childrenColumnName = 'children'

  const fromIndex = fromIndexs[0]!
  const preIndex = preTargetInfo.indexs[0]!
  const insertIndex = fromIndex <= preIndex ? preIndex - 1 : preIndex
  deleteNestItemData(rawData, fromIndexs, childrenColumnName)
  addNestItemData(rawData, [insertIndex], childrenColumnName, rawRecord)

  const ids = rawData.map((item) => item.id)
  assert.deepEqual(ids, [2, 1, 3, 4])
})

test('nested row drag DOWN: moving a child after a target that is after it keeps correct order', () => {
  const rawData = [
    {
      id: 1,
      children: buildRows(),
    },
  ]

  const fromIndexs = [0, 0]
  const preTargetInfo = { indexs: [0, 2] } as { indexs: number[] }
  const rawRecord = rawData[0]!.children![0]!
  const childrenColumnName = 'children'

  const fromLastIndex = fromIndexs[fromIndexs.length - 1]!
  const targetLastIndex = preTargetInfo.indexs[preTargetInfo.indexs.length - 1]!
  const insertIndexs = [...preTargetInfo.indexs]
  insertIndexs[insertIndexs.length - 1] =
    fromLastIndex < targetLastIndex ? targetLastIndex - 1 : targetLastIndex
  deleteNestItemData(rawData, fromIndexs, childrenColumnName)
  addNestItemData(rawData, insertIndexs, childrenColumnName, rawRecord)

  const ids = rawData[0]!.children!.map((item) => item.id)
  assert.deepEqual(ids, [2, 3, 1, 4])
})

test('nested row drag UP: moving an earlier child before a target adjusts insertion index', () => {
  const rawData = [
    {
      id: 1,
      children: buildRows(),
    },
  ]

  const fromIndexs = [0, 0]
  const preTargetInfo = { indexs: [0, 1] } as { indexs: number[] }
  const rawRecord = rawData[0]!.children![0]!
  const childrenColumnName = 'children'

  const fromLastIndex = fromIndexs[fromIndexs.length - 1]!
  const preLastIndex = preTargetInfo.indexs[preTargetInfo.indexs.length - 1]!
  const insertIndexs = [...preTargetInfo.indexs]
  insertIndexs[insertIndexs.length - 1] =
    fromLastIndex <= preLastIndex ? preLastIndex - 1 : preLastIndex
  deleteNestItemData(rawData, fromIndexs, childrenColumnName)
  addNestItemData(rawData, insertIndexs, childrenColumnName, rawRecord)

  const ids = rawData[0]!.children!.map((item) => item.id)
  assert.deepEqual(ids, [2, 1, 3, 4])
})
